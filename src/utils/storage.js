// ============================================================================
// storage.js — Couche de persistance LocalStorage pour StudentWork
// ============================================================================
//
// Toutes les données de l'application sont stockées dans le localStorage
// du navigateur. Aucun serveur ni API — 100% client-side.
//
// Chaque "domaine" de données (events, grades, tasks, notes, preferences)
// a ses propres fonctions CRUD. Les clés localStorage sont préfixées "sw_"
// pour éviter les conflits avec d'autres applications.
//
// ⚠️ IMPORTANT :
// - Les dates (startTime/endTime) sont sérialisées en ISO string dans le
//   localStorage, et restaurées en objets Date par getEvents().
// - Les IDs sont auto-générés avec timestamp + random pour éviter les
//   collisions sans nécessiter de serveur.
// - safeGet/safeSet encapsulent les erreurs JSON (quota dépassé, données
//   corrompues) pour que l'app ne crash jamais.
// ============================================================================

/**
 * Clés localStorage utilisées par l'application.
 * Préfixe "sw_" = StudentWork pour éviter les collisions.
 */
const KEYS = {
    EVENTS: 'sw_events',                 // Array d'événements ICS parsés
    GRADES: 'sw_grades',                 // Array de notes individuelles
    TASKS: 'sw_tasks',                   // Array de tâches (kanban)
    NOTES: 'sw_notes',                   // Object { [subjectCode]: { content, lastEdited } }
    PREFERENCES: 'sw_preferences',       // Object de préférences utilisateur
    IMPORT_META: 'sw_import_meta',       // Métadonnées du dernier import ICS
    SEMESTER_GRADES: 'sw_semester_grades', // Moyennes UE des semestres passés (S1, S2, S3)
}

/**
 * Lecture sécurisée depuis localStorage.
 * Retourne le fallback si la clé n'existe pas ou si le JSON est invalide.
 * @param {string} key - Clé localStorage
 * @param {*} fallback - Valeur par défaut si absent/invalide
 */
function safeGet(key, fallback = null) {
    try {
        const data = localStorage.getItem(key)
        return data ? JSON.parse(data) : fallback
    } catch {
        return fallback
    }
}

/**
 * Écriture sécurisée dans localStorage.
 * Retourne false si l'écriture échoue (quota dépassé par exemple).
 * @param {string} key - Clé localStorage
 * @param {*} value - Valeur à sérialiser en JSON
 */
function safeSet(key, value) {
    try {
        localStorage.setItem(key, JSON.stringify(value))
        return true
    } catch {
        return false
    }
}

// ============================================================================
// EVENTS — Événements du calendrier (parsés depuis le fichier ICS)
// ============================================================================
// Structure d'un événement :
// {
//     id: string,           // UID de l'ICS ou auto-généré
//     courseCode: string,    // "R4.01", "SAÉ 4.CYBER.01", "PORTFOLIO", ""
//     courseName: string,   // "INFRASTRUCTURES DE SÉCURITÉ"
//     summary: string,      // SUMMARY brut de l'ICS
//     startTime: Date,      // ⚠️ Sérialisé en ISO string, restauré par getEvents()
//     endTime: Date,        // ⚠️ Idem
//     location: string,     // Salle(s) : "RT-CABL-RES"
//     professor: string,    // "DUVAL Laurent"
//     groups: string[],     // ["TP3 RT2", "TD2 RT2"]
//     eventType: string,    // "TP" | "TD" | "CM" | "SAE" | "CONTROLE" | ...
//     domain: string,       // "cyber" | "network" | "telecom" | ...
//     isDistanciel: boolean,
//     isControle: boolean,
// }

/**
 * Sauvegarde les événements parsés + met à jour les métadonnées d'import.
 * Appelé après parseICSFile() dans Planning.jsx et Settings.jsx.
 */
export function saveEvents(events) {
    safeSet(KEYS.IMPORT_META, {
        count: events.length,
        importedAt: new Date().toISOString(),
    })
    return safeSet(KEYS.EVENTS, events)
}

/**
 * Récupère les événements et restaure les objets Date.
 * Les dates sont stockées en ISO string dans le JSON, il faut les
 * reconvertir en Date pour les comparaisons temporelles.
 */
export function getEvents() {
    const events = safeGet(KEYS.EVENTS, [])
    return events.map(e => ({
        ...e,
        startTime: new Date(e.startTime),
        endTime: new Date(e.endTime),
    }))
}

/**
 * Récupère les métadonnées du dernier import ICS.
 * @returns {{ count: number, importedAt: string } | null}
 */
export function getImportMeta() {
    return safeGet(KEYS.IMPORT_META, null)
}

// ============================================================================
// GRADES — Notes individuelles par matière
// ============================================================================
// Structure d'une note :
// {
//     id: string,           // Auto-généré "grade-{timestamp}-{random}"
//     subjectCode: string,  // "R4.01", "R4.CYBER.10", ...
//     grade: number,        // Note sur 20 (ex: 14.5)
//     coefficient: number,  // Coefficient donné par le prof pour cette éval
//     description: string,  // "TP Pare-feu", "DS n°2", ...
//     date: string,         // Date de l'évaluation "2026-03-05"
//     createdAt: string,    // ISO timestamp de saisie
// }

export function saveGrades(grades) {
    return safeSet(KEYS.GRADES, grades)
}

export function getGrades() {
    return safeGet(KEYS.GRADES, [])
}

/**
 * Ajoute une note avec ID auto-généré.
 * L'ID combine timestamp + 6 chars aléatoires pour être unique côté client.
 * @param {Object} grade - { subjectCode, grade, coefficient, description, date }
 * @returns {Array} La liste mise à jour
 */
export function addGrade(grade) {
    const grades = getGrades()
    grades.push({
        ...grade,
        id: `grade-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        createdAt: new Date().toISOString(),
    })
    saveGrades(grades)
    return grades
}

/**
 * Supprime une note par son ID.
 * @returns {Array} La liste filtrée
 */
export function deleteGrade(id) {
    const grades = getGrades().filter(g => g.id !== id)
    saveGrades(grades)
    return grades
}

// ============================================================================
// TASKS — Tâches / Travaux (Kanban)
// ============================================================================
// Structure d'une tâche :
// {
//     id: string,           // Auto-généré "task-{timestamp}-{random}"
//     subjectCode: string,  // Matière liée
//     title: string,        // Titre de la tâche
//     description: string,  // Description détaillée
//     dueDate: string,      // Date d'échéance "2026-03-15"
//     priority: string,     // "basse" | "moyenne" | "haute" | "urgente"
//     status: string,       // "todo" | "in_progress" | "done"
//     createdAt: string,    // ISO timestamp de création
//     completedAt: string|null, // ISO timestamp de complétion ou null
// }

export function saveTasks(tasks) {
    return safeSet(KEYS.TASKS, tasks)
}

export function getTasks() {
    return safeGet(KEYS.TASKS, [])
}

/**
 * Crée une tâche avec ID auto-généré et timestamps.
 * completedAt est null à la création, mis à jour quand status → "done".
 */
export function addTask(task) {
    const tasks = getTasks()
    tasks.push({
        ...task,
        id: `task-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`,
        createdAt: new Date().toISOString(),
        completedAt: null,
    })
    saveTasks(tasks)
    return tasks
}

/**
 * Met à jour partiellement une tâche (merge des champs).
 * Utilisé pour changer le status ou ajouter completedAt.
 */
export function updateTask(id, updates) {
    const tasks = getTasks().map(t =>
        t.id === id ? { ...t, ...updates } : t
    )
    saveTasks(tasks)
    return tasks
}

export function deleteTask(id) {
    const tasks = getTasks().filter(t => t.id !== id)
    saveTasks(tasks)
    return tasks
}

// ============================================================================
// NOTES — Notes de cours par matière (texte libre)
// ============================================================================
// Format : { [subjectCode]: { content: string, lastEdited: string } }
// Chaque matière a une seule note (textarea). Sauvegarde auto avec debounce.

export function saveNotes(notes) {
    return safeSet(KEYS.NOTES, notes)
}

export function getNotes() {
    return safeGet(KEYS.NOTES, {})
}

/**
 * Sauvegarde le contenu d'une note pour une matière donnée.
 * Met à jour automatiquement le timestamp lastEdited.
 * Appelé par la page Ressources avec un debounce de 500ms.
 */
export function saveSubjectNote(subjectCode, content) {
    const notes = getNotes()
    notes[subjectCode] = {
        content,
        lastEdited: new Date().toISOString(),
    }
    saveNotes(notes)
    return notes
}

// ============================================================================
// SEMESTER GRADES — Moyennes UE des semestres passés (S1, S2, S3)
// ============================================================================
// L'étudiant entre manuellement ses moyennes UE des semestres précédents.
// Elles sont utilisées pour calculer la validation des Blocs de Compétences.
//
// Format : { 'S1': { 'UE1.1': 12.5, 'UE1.2': 11.0 }, 'S3': { 'UE3.1': 14 } }

export function getSemesterGrades() {
    return safeGet(KEYS.SEMESTER_GRADES, {})
}

export function saveSemesterGrades(semesterGrades) {
    return safeSet(KEYS.SEMESTER_GRADES, semesterGrades)
}

/**
 * Sauvegarde ou supprime la moyenne d'une UE d'un semestre passé.
 * Si average est null ou '', la clé est supprimée (l'UE n'a plus de note).
 * @param {string} semester - "S1", "S2", "S3"
 * @param {string} ueKey - "UE1.1", "UE3.4", ...
 * @param {number|null|string} average - La moyenne ou null/'' pour supprimer
 */
export function saveSemesterUEGrade(semester, ueKey, average) {
    const all = getSemesterGrades()
    if (!all[semester]) all[semester] = {}
    if (average === null || average === '') {
        delete all[semester][ueKey]
    } else {
        all[semester][ueKey] = parseFloat(average)
    }
    saveSemesterGrades(all)
    return all
}

// ============================================================================
// PREFERENCES — Paramètres utilisateur
// ============================================================================
// Contient à la fois les réglages de l'app ET les infos d'onboarding :
// - groupFilter: string      — Filtre de groupe ("TP1 RT2", "", ...)
// - theme: string            — "dark" (seul supporté pour l'instant)
// - calendarStartHour: number — Heure de début du calendrier (défaut 8)
// - firstDayOfWeek: number   — 1 = Lundi
// - compactMode: boolean     — Mode compact calendrier
// - onboarded: boolean       — Flag d'onboarding passé (ajouté par Welcome.jsx)
// - userNumber: string       — Numéro étudiant (ajouté par Welcome.jsx)
// - domain: string           — "RT", "INFO", ... (ajouté par Welcome.jsx)
// - year: string             — "BUT2", ... (ajouté par Welcome.jsx)

export function savePreferences(prefs) {
    return safeSet(KEYS.PREFERENCES, prefs)
}

export function getPreferences() {
    return safeGet(KEYS.PREFERENCES, {
        groupFilter: '',
        theme: 'dark',
        calendarStartHour: 8,
        firstDayOfWeek: 1, // Monday
        compactMode: false,
    })
}

// ============================================================================
// DATA MANAGEMENT — Export / Import / Reset
// ============================================================================

/**
 * Exporte TOUTES les données de l'application en un objet JSON.
 * Utilisé par la page Settings pour le backup.
 */
export function exportAllData() {
    return {
        events: safeGet(KEYS.EVENTS, []),
        grades: safeGet(KEYS.GRADES, []),
        tasks: safeGet(KEYS.TASKS, []),
        notes: safeGet(KEYS.NOTES, {}),
        preferences: safeGet(KEYS.PREFERENCES, {}),
        importMeta: safeGet(KEYS.IMPORT_META, null),
        semesterGrades: safeGet(KEYS.SEMESTER_GRADES, {}),
        exportedAt: new Date().toISOString(),
    }
}

/**
 * Importe des données depuis un export JSON.
 * Chaque clé est optionnelle — seules les clés présentes sont écrasées.
 */
export function importAllData(data) {
    if (data.events) safeSet(KEYS.EVENTS, data.events)
    if (data.grades) safeSet(KEYS.GRADES, data.grades)
    if (data.tasks) safeSet(KEYS.TASKS, data.tasks)
    if (data.notes) safeSet(KEYS.NOTES, data.notes)
    if (data.preferences) safeSet(KEYS.PREFERENCES, data.preferences)
    if (data.importMeta) safeSet(KEYS.IMPORT_META, data.importMeta)
    if (data.semesterGrades) safeSet(KEYS.SEMESTER_GRADES, data.semesterGrades)
}

/**
 * Supprime TOUTES les données de l'application.
 * Utilisé par le bouton "Effacer tout" dans Settings (avec confirmation).
 */
export function clearAllData() {
    Object.values(KEYS).forEach(key => localStorage.removeItem(key))
}

/**
 * Calcule la taille totale occupée dans le localStorage par l'app.
 * JavaScript stocke les strings en UTF-16, chaque caractère = 2 octets.
 * @returns {number} Taille en octets
 */
export function getStorageSize() {
    let total = 0
    Object.values(KEYS).forEach(key => {
        const val = localStorage.getItem(key)
        if (val) total += val.length * 2 // UTF-16 = 2 bytes per char
    })
    return total
}
