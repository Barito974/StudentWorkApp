// ============================================================================
// icsParser.js — Parser ICS pour les exports calendrier ADE
// ============================================================================
//
// Ce fichier est le cœur du système de calendrier. Il transforme un fichier
// .ics brut (exporté depuis ADE, le logiciel de gestion d'emploi du temps
// universitaire) en un tableau d'objets événements structurés et enrichis.
//
// Le pipeline de parsing :
//   1. Dépliage RFC 5545 (lignes continuées)
//   2. Extraction des VEVENTs bruts
//   3. Pour chaque VEVENT : processEvent() → enrichissement
//   4. Fusion post-parse des blocs identiques consécutifs
//
// Particularités ADE gérées :
//   - Le champ DESCRIPTION contient le nom du prof, le groupe (TP/TD/CM),
//     les flags "CONTROLE" et "distanciel", et parfois les vrais horaires
//   - ADE fusionne parfois des créneaux matin + après-midi en un seul bloc
//     (ex: 11h30-14h30 pour un cours de 11h-12h et 13h15-15h15)
//   - Les dates sont en UTC, à convertir en local (UTC+4 pour La Réunion)
//
// ============================================================================

import { classifyDomain } from '../data/subjects'

// ============================================================================
// FONCTION PRINCIPALE — parseICSFile
// ============================================================================

/**
 * Parse le contenu d'un fichier ICS en un tableau d'événements structurés.
 * 
 * @param {string} fileContent - Contenu brut du fichier .ics
 * @returns {Array} Tableau d'événements parsés, fusionnés et triés par date
 * 
 * Étapes :
 * 1. Dépliage des lignes continuées (RFC 5545 : espace/tab en début = continuation)
 * 2. Extraction des blocs BEGIN:VEVENT...END:VEVENT
 * 3. Pour chaque bloc : processEvent() (peut retourner 1 ou 2 événements si split)
 * 4. Fusion intelligente : les événements consécutifs identiques (même cours, salle,
 *    prof, groupes, jour, gap ≤ 15 min) sont fusionnés en un seul bloc
 */
export function parseICSFile(fileContent) {
    // === Étape 1 : Dépliage RFC 5545 ===
    // Les lignes ICS longues sont coupées avec un \n suivi d'un espace/tab.
    // On reconstitue la ligne complète en supprimant ces coupures.
    const unfolded = fileContent.replace(/\r?\n[ \t]/g, '')
    const lines = unfolded.split(/\r?\n/)

    // === Étape 2 : Extraction des VEVENTs ===
    const events = []
    let currentEvent = null

    for (const line of lines) {
        if (line === 'BEGIN:VEVENT') {
            currentEvent = {}
            continue
        }

        if (line === 'END:VEVENT' && currentEvent) {
            const parsed = processEvent(currentEvent)
            if (parsed) {
                // processEvent() peut retourner un array quand l'événement
                // est splitté (contient des horaires réels dans la description)
                if (Array.isArray(parsed)) {
                    events.push(...parsed)
                } else {
                    events.push(parsed)
                }
            }
            currentEvent = null
            continue
        }

        // Accumulation des champs key:value de l'événement courant
        if (currentEvent) {
            const colonIndex = line.indexOf(':')
            if (colonIndex > 0) {
                // Les params ICS (;TZID=...) sont attachés à la clé, on les stripe
                // Ex: "DTSTART;TZID=Indian/Reunion:20260210T080000" → key="DTSTART", value="20260210T080000"
                const key = line.substring(0, colonIndex).split(';')[0]
                const value = line.substring(colonIndex + 1)
                currentEvent[key] = value
            }
        }
    }

    // === Étape 3 : Fusion intelligente des blocs consécutifs ===
    // ADE crée parfois des événements séparés pour ce qui est en réalité
    // un seul créneau (ex: 2h de TP découpées en 2×1h). On les refusionne.
    const mergedEvents = []
    const sorted = events.sort((a, b) => a.startTime - b.startTime)

    for (const evt of sorted) {
        if (mergedEvents.length === 0) {
            mergedEvents.push(evt)
            continue
        }

        const last = mergedEvents[mergedEvents.length - 1]
        const gap = (evt.startTime - last.endTime) / 60000 // Écart en minutes

        // Critères de fusion — les 5 doivent être vrais :
        const isSameCourse = last.courseCode === evt.courseCode && last.courseName === evt.courseName
        const isSamePlace = last.location === evt.location
        const isSameDay = last.startTime.toDateString() === evt.startTime.toDateString()
        const isSameProf = last.professor === evt.professor
        // Les groupes doivent correspondre exactement (ex: TD1 RT2 ≠ TD2 RT2)
        const lastGroups = [...last.groups].sort().join(',')
        const evtGroups = [...evt.groups].sort().join(',')
        const isSameGroups = lastGroups === evtGroups

        if (isSameCourse && isSamePlace && isSameDay && isSameProf && isSameGroups && gap <= 15) {
            // Fusion : on étend l'heure de fin du premier bloc
            last.endTime = evt.endTime
            // Si l'un des deux est un contrôle, le bloc fusionné l'est aussi
            if (evt.isControle) last.isControle = true
        } else {
            mergedEvents.push(evt)
        }
    }

    return mergedEvents.sort((a, b) => a.startTime - b.startTime)
}

// ============================================================================
// TRAITEMENT D'UN ÉVÉNEMENT INDIVIDUEL
// ============================================================================

/**
 * Transforme un événement ICS brut (champs key/value) en objet structuré.
 * 
 * @param {Object} raw - Champs bruts du VEVENT { SUMMARY, DESCRIPTION, LOCATION, DTSTART, DTEND, UID }
 * @returns {Object|Array|null} Un événement, un tableau de 2 événements (split), ou null si invalide
 * 
 * Le split se produit quand la description ADE contient les vrais horaires :
 * Ex: L'ICS dit 11h30-14h30, mais la description dit "11h00 à 12h00 et 13h15 à 15h15"
 * → On crée 2 événements avec les bons horaires au lieu d'un seul bloc incorrect.
 */
function processEvent(raw) {
    if (!raw.DTSTART || !raw.DTEND || !raw.SUMMARY) return null

    const summary = raw.SUMMARY || ''
    // Unescape les caractères ICS dans la description et le lieu
    const description = (raw.DESCRIPTION || '').replace(/\\n/g, '\n').replace(/\\\\/g, '\\')
    const location = (raw.LOCATION || '').replace(/\\,/g, ', ')

    // Extraction des métadonnées depuis la description ADE
    const { professor, groups, isDistanciel, descriptionControle, realSchedule } = parseDescription(description)

    // Détection du type d'événement (TP, TD, CM, SAÉ, CONTROLE, etc.)
    const eventType = detectEventType(summary, description, groups)

    // Détection d'examen : combine les indices du titre ET de la description
    const isControle = descriptionControle ||
        summary.toUpperCase().includes('CONTROLE') ||
        summary.toUpperCase().includes('EXAMEN') ||
        summary.toUpperCase().includes('EVALUATION') ||
        summary.toUpperCase().includes('DS ') ||
        summary.toUpperCase().startsWith('DS')

    // Classification du domaine (network, cyber, telecom, etc.)
    const domain = classifyDomain(summary)

    // Extraction du code matière (R4.01, SAÉ 4.CYBER.01, etc.)
    const courseCode = extractCourseCode(summary)

    // Extraction du nom du cours (ce qui reste après le code dans le SUMMARY)
    const courseName = extractCourseName(summary, courseCode)

    let startTime = parseICSDate(raw.DTSTART)
    let endTime = parseICSDate(raw.DTEND)

    // === CAS SPÉCIAL : Split d'événement ===
    // Si la description contient des horaires réels (ex: "11h à 11h50 et 13h20 à 15h10"),
    // c'est que ADE a fusionné un cours du matin et de l'après-midi en un seul bloc.
    // On split en 2 événements distincts avec les vrais horaires.
    if (realSchedule && realSchedule.length > 0) {
        return realSchedule.map((slot, idx) => {
            const slotStart = new Date(startTime)
            slotStart.setHours(slot.startH, slot.startM, 0, 0)
            const slotEnd = new Date(startTime)
            slotEnd.setHours(slot.endH, slot.endM, 0, 0)

            return {
                id: (raw.UID || `evt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`) + `-split${idx}`,
                courseCode,
                courseName,
                summary,
                startTime: slotStart,
                endTime: slotEnd,
                location,
                professor,
                groups: [...groups],
                eventType,
                domain,
                isDistanciel,
                isControle,
            }
        })
    }

    // Cas normal : un seul événement
    return {
        id: raw.UID || `evt-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        courseCode,
        courseName,
        summary,
        startTime,
        endTime,
        location,
        professor,
        groups,
        eventType,
        domain,
        isDistanciel,
        isControle,
    }
}

// ============================================================================
// PARSING DE LA DESCRIPTION ADE
// ============================================================================

/**
 * Parse le champ DESCRIPTION d'un événement ADE.
 * 
 * Formats typiques de description ADE :
 * 
 * Format standard :
 *   "\n\nTP3 RT2\nDUVAL Laurent\n(Exporté le:10/03/2026 07:22)"
 * 
 * Avec contrôle :
 *   "\nCONTROLE\nTD1 RT2\nFAUCON Jean-Pierre\n(Exporté le:...)"
 * 
 * Avec horaires réels (quand ADE fusionne des créneaux) :
 *   "\n11h00 à 12h00 et 13h15 à 15h15\nTP1 RT2\nMURAD Nour\n(Exporté le:...)"
 * 
 * @param {string} desc - Description déjà unescapée (\n → vrai newline)
 * @returns {{ professor, groups[], isDistanciel, descriptionControle, realSchedule }}
 */
function parseDescription(desc) {
    const lines = desc.split('\n').filter(l => l.trim())
    let professor = ''
    const groups = []
    let isDistanciel = false
    let descriptionControle = false
    let realSchedule = null

    for (const line of lines) {
        const trimmed = line.trim()

        // Skip la ligne de métadonnées d'export ADE
        if (trimmed.startsWith('(Exporté')) continue

        // Flag distanciel (cours à distance)
        if (trimmed.toLowerCase().includes('distanciel')) {
            isDistanciel = true
            continue
        }

        // Flag contrôle/examen dans la description
        if (trimmed === 'CONTROLE' || trimmed === 'EXAMEN' || trimmed === 'EVALUATION') {
            descriptionControle = true
            continue
        }

        // Détection des vrais horaires dans la description.
        // Pattern : "11h00 à 12h00 et 13h15 à 15h15"
        // ADE met ces horaires quand un cours traverse le midi et est "fusionné"
        // visuellement → on récupère les 2 vrais créneaux.
        const scheduleMatch = trimmed.match(
            /(\d{1,2})h(\d{0,2})\s*[àa]\s*(\d{1,2})h(\d{0,2})\s*et\s*(\d{1,2})h(\d{0,2})\s*[àa]\s*(\d{1,2})h(\d{0,2})/i
        )
        if (scheduleMatch) {
            realSchedule = [
                {
                    startH: parseInt(scheduleMatch[1]),
                    startM: parseInt(scheduleMatch[2] || '0'),
                    endH: parseInt(scheduleMatch[3]),
                    endM: parseInt(scheduleMatch[4] || '0'),
                },
                {
                    startH: parseInt(scheduleMatch[5]),
                    startM: parseInt(scheduleMatch[6] || '0'),
                    endH: parseInt(scheduleMatch[7]),
                    endM: parseInt(scheduleMatch[8] || '0'),
                },
            ]
            continue
        }

        // Détection des groupes : "TP1 RT2", "TD2 RT2", "BUT RT2", "CM RT2"
        if (/^(TP|TD|CM|BUT)\d?\s*RT\d?$/i.test(trimmed)) {
            if (!groups.includes(trimmed)) groups.push(trimmed)
            continue
        }

        // Le reste : tentative de détection du nom du professeur.
        // Les noms de profs ADE sont en MAJUSCULES avec accents français.
        // On vérifie que ça ressemble à un nom (contient un espace, assez long,
        // ne commence pas par R ou SAÉ pour éviter les faux positifs).
        if (/^[A-ZÀÂÄÉÈÊËÏÎÔÙÛÜŸÇ\s-]+$/i.test(trimmed) && trimmed.length > 3 && !trimmed.startsWith('R') && !trimmed.startsWith('SAÉ')) {
            // Format ALL CAPS : "DUVAL LAURENT" ou "FAUCON JEAN-PIERRE"
            if (trimmed.includes(' ') && trimmed === trimmed.toUpperCase()) {
                professor = trimmed
                // Format Title Case : "Duval LAURENT" (moins fréquent)
            } else if (/^[A-ZÀÂÄÉÈÊËÏÎÔÙÛÜŸÇ][a-zàâäéèêëïîôùûüÿç]+\s[A-ZÀÂÄÉÈÊËÏÎÔÙÛÜŸÇ]+/.test(trimmed) || trimmed === trimmed.toUpperCase()) {
                professor = trimmed
            }
        }
    }

    return { professor, groups, isDistanciel, descriptionControle, realSchedule }
}

// ============================================================================
// DÉTECTION DU TYPE D'ÉVÉNEMENT
// ============================================================================

/**
 * Détermine le type d'un événement à partir du titre, de la description et des groupes.
 * 
 * Ordre de priorité (le premier match gagne) :
 * 1. VACANCES — "Vacance" dans le titre
 * 2. SPORT — "Sport" ou "Activités facultatives"
 * 3. PORTFOLIO — "Portfolio" dans le titre
 * 4. CONTROLE — "CONTROLE" dans la description
 * 5. SAÉ — "SAÉ"/"SAE" dans le titre (+ sous-types projet encadré/autonomie)
 * 6. TP/TD/CM — Déduit du groupe associé
 * 7. CM — Défaut
 * 
 * @returns {string} "TP"|"TD"|"CM"|"SAE"|"SAE_ENCADRE"|"SAE_AUTONOMIE"|"CONTROLE"|"SPORT"|"VACANCES"|"PORTFOLIO"
 */
function detectEventType(summary, description, groups) {
    const s = summary.toUpperCase()
    if (s.includes('VACANCE')) return 'VACANCES'
    if (s.includes('SPORT') || s.includes('ACTIVITÉS FACULTATIVES')) return 'SPORT'
    if (s.includes('PORTFOLIO')) return 'PORTFOLIO'
    if (description.includes('CONTROLE')) return 'CONTROLE'
    if (s.includes('SAÉ') || s.includes('SAE')) {
        if (s.includes('PROJET ENCADRE')) return 'SAE_ENCADRE'
        if (s.includes('PROJET EN AUTONOMIE')) return 'SAE_AUTONOMIE'
        return 'SAE'
    }

    // Déduction du type à partir des groupes assignés
    for (const g of groups) {
        if (g.startsWith('TP')) return 'TP'
        if (g.startsWith('TD')) return 'TD'
        if (g.startsWith('CM') || g.startsWith('BUT')) return 'CM'
    }

    return 'CM' // Défaut : Cours Magistral
}

// ============================================================================
// EXTRACTION DU CODE MATIÈRE
// ============================================================================

/**
 * Extrait le code matière du SUMMARY de l'événement.
 * 
 * Patterns reconnus :
 * - "R4.01" → R suivi d'un numéro.numéro
 * - "R4.ROM.09" → R suivi d'un numéro.texte.numéro (parcours ROM)
 * - "R4.CYBER.10" → Idem pour parcours CYBER
 * - "R3.IOM.16" → Ressource d'un autre semestre (IoT)
 * - "SAÉ 4.ROM.01" → SAÉ suivi d'un numéro.texte.numéro
 * - "PORTFOLIO", "VACANCES", "SPORT" → Cas spéciaux sans code réel
 * 
 * @param {string} summary - Le SUMMARY de l'événement ICS
 * @returns {string} Le code extrait ou '' si non trouvé
 */
function extractCourseCode(summary) {
    const match = summary.match(/((?:SAÉ|SAE)\s*\d+\.\w+\.\d+|R\d+\.\w+\.\d+|R\d+\.\d+)/)
    if (match) return match[1]

    if (summary.toUpperCase().includes('PORTFOLIO')) return 'PORTFOLIO'
    if (summary.toUpperCase().includes('VACANCE')) return 'VACANCES'
    if (summary.toUpperCase().includes('SPORT')) return 'SPORT'

    return ''
}

// ============================================================================
// EXTRACTION DU NOM DU COURS
// ============================================================================

/**
 * Extrait le nom du cours : tout ce qui suit le code dans le SUMMARY.
 * Ex: "R4.01 INFRASTRUCTURES DE SÉCURITÉ" → "INFRASTRUCTURES DE SÉCURITÉ"
 * 
 * Pour les cas spéciaux (VACANCES, SPORT, PORTFOLIO), retourne le SUMMARY entier.
 */
function extractCourseName(summary, code) {
    if (!code || code === 'VACANCES' || code === 'SPORT' || code === 'PORTFOLIO') {
        return summary
    }
    const idx = summary.indexOf(code)
    if (idx >= 0) {
        let name = summary.substring(idx + code.length).trim()
        // Nettoyer les séparateurs courants (tirets, deux-points, espaces)
        name = name.replace(/^[\s\-:]+/, '').trim()
        return name || summary
    }
    return summary
}

// ============================================================================
// PARSING DES DATES ICS
// ============================================================================

/**
 * Convertit une date ICS (format compact) en objet Date JavaScript.
 * 
 * Formats ICS :
 * - "20260210T040000Z" → 10 février 2026 à 04:00:00 UTC
 * - "20260210T040000"  → Idem (on traite comme UTC)
 * 
 * ⚠️ ADE exporte en UTC. Le navigateur convertit automatiquement en heure
 * locale à l'affichage. Pour La Réunion (UTC+4), 04:00 UTC = 08:00 local.
 * 
 * On utilise Date.UTC() pour créer la date en UTC.
 * Le navigateur fait la conversion locale au rendu.
 */
function parseICSDate(dateStr) {
    if (!dateStr) return new Date()
    const clean = dateStr.replace('Z', '')
    const year = parseInt(clean.substr(0, 4))
    const month = parseInt(clean.substr(4, 2)) - 1 // Les mois JS sont 0-indexés
    const day = parseInt(clean.substr(6, 2))
    const hour = parseInt(clean.substr(9, 2))
    const min = parseInt(clean.substr(11, 2))
    const sec = parseInt(clean.substr(13, 2)) || 0

    return new Date(Date.UTC(year, month, day, hour, min, sec))
}

// ============================================================================
// EXTRACTEURS DE MÉTADONNÉES (pour la page Ressources)
// ============================================================================

/**
 * Construit l'annuaire des professeurs à partir des événements parsés.
 * Utilisé par la page Ressources → onglet "Professeurs".
 * 
 * @param {Array} events - Événements parsés
 * @returns {Array} [{ name, subjects: string[], rooms: string[] }] trié par nom
 */
export function extractProfessors(events) {
    const profMap = {}
    for (const evt of events) {
        if (evt.professor && evt.courseCode) {
            if (!profMap[evt.professor]) {
                profMap[evt.professor] = { name: evt.professor, subjects: new Set(), rooms: new Set() }
            }
            profMap[evt.professor].subjects.add(evt.courseCode)
            if (evt.location) profMap[evt.professor].rooms.add(evt.location)
        }
    }
    // Convertir les Sets en Arrays pour la sérialisation
    return Object.values(profMap).map(p => ({
        ...p,
        subjects: [...p.subjects],
        rooms: [...p.rooms],
    })).sort((a, b) => a.name.localeCompare(b.name))
}

/**
 * Construit le répertoire des salles à partir des événements parsés.
 * Utilisé par la page Ressources → onglet "Salles".
 * 
 * La location peut contenir plusieurs salles séparées par ", " (quand ADE
 * assigne un cours à plusieurs lieux). On les sépare individuellement.
 * 
 * @param {Array} events - Événements parsés
 * @returns {Array} [{ name, count, subjects: string[] }] trié par count desc
 */
export function extractRooms(events) {
    const roomMap = {}
    for (const evt of events) {
        if (evt.location) {
            const rooms = evt.location.split(', ')
            for (const room of rooms) {
                const r = room.trim()
                if (!r) continue
                if (!roomMap[r]) roomMap[r] = { name: r, count: 0, subjects: new Set() }
                roomMap[r].count++
                if (evt.courseCode) roomMap[r].subjects.add(evt.courseCode)
            }
        }
    }
    return Object.values(roomMap).map(r => ({
        ...r,
        subjects: [...r.subjects],
    })).sort((a, b) => b.count - a.count)
}

/**
 * Extrait la liste des groupes uniques (TP1 RT2, TD2 RT2, etc.) présents
 * dans les événements. Utilisé pour alimenter le dropdown de filtre groupe
 * dans Planning.jsx et Settings.jsx.
 * 
 * @param {Array} events - Événements parsés
 * @returns {string[]} Groupes uniques triés
 */
export function extractGroups(events) {
    const groups = new Set()
    for (const evt of events) {
        for (const g of evt.groups) {
            groups.add(g)
        }
    }
    return [...groups].sort()
}
