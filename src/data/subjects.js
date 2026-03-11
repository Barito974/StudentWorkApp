// ============================================================================
// subjects.js — Données métier du BUT RT (toutes années)
// ============================================================================
//
// Source : MATIERE&COEF_BUT_RT1-2-3_FI-FA.pdf
//
// Ce fichier contient TOUTES les données de structure du BUT RT :
//   - Domaines (couleurs, labels)
//   - UE definitions par semestre
//   - Matières par semestre (avec coefficients UE)
//   - Blocs de compétences (validation diplôme)
//   - Fonctions de calcul (moyennes UE, validation BC)
//   - Helpers contextuels (matières actives selon année/semestre)
//
// Architecture multi-année :
//   - BUT1 (S1+S2) : 3 UEs (Administrer, Connecter, Propulser)
//   - BUT2 (S3+S4) : 5 UEs (+Sécuriser, +Surveiller pour CYBER)
//   - BUT3 (S5+S6) : 5 UEs (idem, parcours confirmé)
//
// Le semestre actif détermine quelles matières/UEs sont utilisées.
// ============================================================================

// ============================================================================
// DOMAINES — Classification des matières par thème (couleur dans l'UI)
// ============================================================================

export const DOMAINS = {
    network: { label: 'Réseaux', color: '#10b981', bg: 'rgba(16, 185, 129, 0.15)' },
    cyber: { label: 'Cybersécurité', color: '#3b82f6', bg: 'rgba(59, 130, 246, 0.15)' },
    telecom: { label: 'Télécoms', color: '#8b5cf6', bg: 'rgba(139, 92, 246, 0.15)' },
    admin: { label: 'Administration', color: '#f59e0b', bg: 'rgba(245, 158, 11, 0.15)' },
    language: { label: 'Langues', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
    professional: { label: 'Professionnel', color: '#06b6d4', bg: 'rgba(6, 182, 212, 0.15)' },
    exam: { label: 'Évaluation', color: '#ef4444', bg: 'rgba(239, 68, 68, 0.15)' },
    vacation: { label: 'Vacances', color: '#64748b', bg: 'rgba(100, 116, 139, 0.15)' },
    sport: { label: 'Sport', color: '#22c55e', bg: 'rgba(34, 197, 94, 0.15)' },
    other: { label: 'Autre', color: '#94a3b8', bg: 'rgba(148, 163, 184, 0.15)' },
}

// ============================================================================
// STRUCTURE DES SEMESTRES — Quelles UEs par semestre, par année
// ============================================================================
// Le numéro de compétence (.1, .2, .3, etc.) est le même à travers les semestres :
//   Compétence 1 = Administrer, 2 = Connecter, 3 = Propulser,
//   4 = Sécuriser (CYBER) / Piloter (ROM), 5 = Surveiller (CYBER) / Déployer (ROM)
// ============================================================================

export const SEMESTERS = {
    S1: { label: 'Semestre 1 (BUT1)', year: 1, ues: ['UE1.1', 'UE1.2', 'UE1.3'] },
    S2: { label: 'Semestre 2 (BUT1)', year: 1, ues: ['UE2.1', 'UE2.2', 'UE2.3'] },
    S3: { label: 'Semestre 3 (BUT2)', year: 2, ues: ['UE3.1', 'UE3.2', 'UE3.3', 'UE3.4', 'UE3.5'] },
    S4: { label: 'Semestre 4 (BUT2)', year: 2, ues: ['UE4.1', 'UE4.2', 'UE4.3', 'UE4.4', 'UE4.5'] },
    S5: { label: 'Semestre 5 (BUT3)', year: 3, ues: ['UE5.1', 'UE5.2', 'UE5.3', 'UE5.4', 'UE5.5'] },
    S6: { label: 'Semestre 6 (BUT3)', year: 3, ues: ['UE6.1', 'UE6.2', 'UE6.3', 'UE6.4', 'UE6.5'] },
}

// ============================================================================
// MAPPING ANNÉE → SEMESTRES
// ============================================================================

export const YEAR_SEMESTERS = {
    BUT1: ['S1', 'S2'],
    BUT2: ['S3', 'S4'],
    BUT3: ['S5', 'S6'],
}

// ============================================================================
// UE DEFINITIONS — Par semestre (nom, ECTS, compétence, couleur)
// ============================================================================
// Les 3 premières compétences sont communes à tous les semestres.
// Les compétences 4 et 5 apparaissent à partir du S3 (choix de parcours).
// ============================================================================

export const UE_DEFINITIONS_ALL = {
    // === S1 (BUT1) ===
    'UE1.1': { name: 'Administrer les réseaux et l\'Internet', shortName: 'Administrer', competence: 1, ects: 10, color: '#10b981' },
    'UE1.2': { name: 'Connecter les entreprises et les usagers', shortName: 'Connecter', competence: 2, ects: 10, color: '#8b5cf6' },
    'UE1.3': { name: 'Créer des outils et applications informatiques pour les R&T', shortName: 'Propulser', competence: 3, ects: 10, color: '#06b6d4' },

    // === S2 (BUT1) ===
    'UE2.1': { name: 'Administrer les réseaux et l\'Internet', shortName: 'Administrer', competence: 1, ects: 10, color: '#10b981' },
    'UE2.2': { name: 'Connecter les entreprises et les usagers', shortName: 'Connecter', competence: 2, ects: 10, color: '#8b5cf6' },
    'UE2.3': { name: 'Créer des outils et applications informatiques pour les R&T', shortName: 'Propulser', competence: 3, ects: 10, color: '#06b6d4' },

    // === S3 (BUT2) — Début du parcours CYBER ===
    'UE3.1': { name: 'Administrer les réseaux et l\'Internet', shortName: 'Administrer', competence: 1, ects: 5, color: '#10b981' },
    'UE3.2': { name: 'Connecter les entreprises et les usagers', shortName: 'Connecter', competence: 2, ects: 8, color: '#8b5cf6' },
    'UE3.3': { name: 'Créer des outils et applications informatiques pour les R&T', shortName: 'Propulser', competence: 3, ects: 5, color: '#06b6d4' },
    'UE3.4': { name: 'Sécuriser le Système d\'Information', shortName: 'Sécuriser', competence: 4, ects: 9, color: '#3b82f6', parcours: 'CYBER' },
    'UE3.5': { name: 'Surveiller le Système d\'Information', shortName: 'Surveiller', competence: 5, ects: 3, color: '#f59e0b', parcours: 'CYBER' },

    // === S4 (BUT2) ===
    'UE4.1': { name: 'Administrer les réseaux et l\'Internet', shortName: 'Administrer', competence: 1, ects: 5, color: '#10b981' },
    'UE4.2': { name: 'Connecter les entreprises et les usagers', shortName: 'Connecter', competence: 2, ects: 8, color: '#8b5cf6' },
    'UE4.3': { name: 'Créer des outils et applications informatiques pour les R&T', shortName: 'Propulser', competence: 3, ects: 5, color: '#06b6d4' },
    'UE4.4': { name: 'Sécuriser le Système d\'Information', shortName: 'Sécuriser', competence: 4, ects: 9, color: '#3b82f6', parcours: 'CYBER' },
    'UE4.5': { name: 'Surveiller le Système d\'Information', shortName: 'Surveiller', competence: 5, ects: 3, color: '#f59e0b', parcours: 'CYBER' },

    // === S5 (BUT3) ===
    'UE5.1': { name: 'Administrer les réseaux et l\'Internet', shortName: 'Administrer', competence: 1, ects: 5, color: '#10b981' },
    'UE5.2': { name: 'Connecter les entreprises et les usagers', shortName: 'Connecter', competence: 2, ects: 5, color: '#8b5cf6' },
    'UE5.3': { name: 'Créer des outils et applications informatiques pour les R&T', shortName: 'Propulser', competence: 3, ects: 5, color: '#06b6d4' },
    'UE5.4': { name: 'Sécuriser le Système d\'Information', shortName: 'Sécuriser', competence: 4, ects: 10, color: '#3b82f6', parcours: 'CYBER' },
    'UE5.5': { name: 'Surveiller le Système d\'Information', shortName: 'Surveiller', competence: 5, ects: 5, color: '#f59e0b', parcours: 'CYBER' },

    // === S6 (BUT3) ===
    'UE6.1': { name: 'Administrer les réseaux et l\'Internet', shortName: 'Administrer', competence: 1, ects: 5, color: '#10b981' },
    'UE6.2': { name: 'Connecter les entreprises et les usagers', shortName: 'Connecter', competence: 2, ects: 5, color: '#8b5cf6' },
    'UE6.3': { name: 'Créer des outils et applications informatiques pour les R&T', shortName: 'Propulser', competence: 3, ects: 5, color: '#06b6d4' },
    'UE6.4': { name: 'Sécuriser le Système d\'Information', shortName: 'Sécuriser', competence: 4, ects: 10, color: '#3b82f6', parcours: 'CYBER' },
    'UE6.5': { name: 'Surveiller le Système d\'Information', shortName: 'Surveiller', competence: 5, ects: 5, color: '#f59e0b', parcours: 'CYBER' },
}

// Rétro-compatibilité : UE_DEFINITIONS = celles de S4
export const UE_DEFINITIONS = Object.fromEntries(
    Object.entries(UE_DEFINITIONS_ALL).filter(([key]) => key.startsWith('UE4.'))
)

// ============================================================================
// PAST_UE_INFO — Infos minimales pour l'affichage des UE passées
// Toutes les UEs, tous semestres confondus
// ============================================================================

export const PAST_UE_INFO = Object.fromEntries(
    Object.entries(UE_DEFINITIONS_ALL).map(([k, v]) => [k, {
        shortName: v.shortName,
        competence: v.competence,
        color: v.color,
    }])
)

// ============================================================================
// BLOCS DE COMPÉTENCES — Validation du diplôme
// ============================================================================
// Un BC regroupe les UEs de même compétence à travers TOUS les semestres.
// BC validé si la moyenne des UEs contributrices ≥ 10.
//
// BUT1 : 3 BCs (Administrer, Connecter, Propulser)
// BUT2+ : 5 BCs (+Sécuriser, +Surveiller pour parcours CYBER)
//
// Les UEs contributrices dépendent de l'année courante de l'étudiant :
// - Un BUT1 ne voit que S1-S2
// - Un BUT2 voit S1-S4
// - Un BUT3 voit S1-S6
// ============================================================================

export const BLOC_COMPETENCES = [
    {
        id: 'BC1', name: 'Administrer', competence: 1, color: '#10b981',
        ues: ['UE1.1', 'UE2.1', 'UE3.1', 'UE4.1', 'UE5.1', 'UE6.1'],
        description: 'Administrer les réseaux et l\'Internet'
    },
    {
        id: 'BC2', name: 'Connecter', competence: 2, color: '#8b5cf6',
        ues: ['UE1.2', 'UE2.2', 'UE3.2', 'UE4.2', 'UE5.2', 'UE6.2'],
        description: 'Connecter les entreprises et les usagers'
    },
    {
        id: 'BC3', name: 'Propulser', competence: 3, color: '#06b6d4',
        ues: ['UE1.3', 'UE2.3', 'UE3.3', 'UE4.3', 'UE5.3', 'UE6.3'],
        description: 'Créer des outils et applications'
    },
    {
        id: 'BC4', name: 'Sécuriser', competence: 4, color: '#3b82f6',
        ues: ['UE3.4', 'UE4.4', 'UE5.4', 'UE6.4'],
        description: 'Sécuriser le SI (CYBER)', parcours: 'CYBER', fromYear: 2,
    },
    {
        id: 'BC5', name: 'Surveiller', competence: 5, color: '#f59e0b',
        ues: ['UE3.5', 'UE4.5', 'UE5.5', 'UE6.5'],
        description: 'Surveiller le SI (CYBER)', parcours: 'CYBER', fromYear: 2,
    },
]

// ============================================================================
// MATIÈRES PAR SEMESTRE — Organisées par semestre
// ============================================================================
// Pour l'instant, seul S4 est entièrement rempli.
// Les autres semestres pourront être ajoutés progressivement.
// Quand un semestre n'a pas de matières définies, l'app propose une saisie
// directe des moyennes UE (comme pour les "semestres passés" actuels).
// ============================================================================

export const SUBJECTS_BY_SEMESTER = {
    // =========================================================================
    // S4 — BUT2 Semestre 4 — PARCOURS CYBER FI
    // Source : MATIERE&COEF_BUT_RT1-2-3_FI-FA.pdf (page 4 = CYBER FI)
    // =========================================================================
    S4: [
        // === Ressources tronc commun ===
        {
            code: 'R4.01', name: 'Infrastructures de Sécurité', domain: 'cyber',
            ueCoefs: { 'UE4.1': 8, 'UE4.2': 8 },
            quota: 48, type: 'ressource'
        },
        {
            code: 'R4.02', name: 'Transmissions Avancées', domain: 'telecom',
            ueCoefs: { 'UE4.2': 11 },
            quota: 36, type: 'ressource'
        },
        {
            code: 'R4.03', name: 'Physique des Télécoms', domain: 'telecom',
            ueCoefs: { 'UE4.2': 14 },
            quota: 42, type: 'ressource'
        },
        {
            code: 'R4.04', name: 'Réseaux Cellulaires et Mobilité', domain: 'network',
            ueCoefs: { 'UE4.2': 15 },
            quota: 40, type: 'ressource'
        },
        {
            code: 'R4.05', name: 'Automatisation des Tâches d\'Administration', domain: 'admin',
            ueCoefs: { 'UE4.3': 14 },
            quota: 44, type: 'ressource'
        },
        {
            code: 'R4.06', name: 'Anglais Professionnel 2', domain: 'language',
            ueCoefs: { 'UE4.1': 4, 'UE4.2': 2, 'UE4.3': 2 },
            quota: 30, type: 'ressource'
        },
        {
            code: 'R4.07', name: 'Expression-Culture-Communication Professionnelles', domain: 'language',
            ueCoefs: { 'UE4.1': 3, 'UE4.2': 3, 'UE4.3': 3 },
            quota: 24, type: 'ressource'
        },
        {
            code: 'R4.08', name: 'Projet Personnel et Professionnel', domain: 'professional',
            ueCoefs: { 'UE4.1': 1, 'UE4.2': 1, 'UE4.3': 1, 'UE4.4': 1, 'UE4.5': 1 },
            quota: 15, type: 'ressource'
        },
        // === Ressources parcours CYBER ===
        {
            code: 'R4.CYBER.09', name: 'Sécurité des Réseaux LAN', domain: 'cyber',
            ueCoefs: { 'UE4.4': 8, 'UE4.5': 2 },
            quota: 40, type: 'ressource', parcours: 'CYBER'
        },
        {
            code: 'R4.CYBER.10', name: 'Cryptographie', domain: 'cyber',
            ueCoefs: { 'UE4.4': 8 },
            quota: 36, type: 'ressource', parcours: 'CYBER'
        },
        {
            code: 'R4.CYBER.11', name: 'Sécurisation de Services Réseaux', domain: 'cyber',
            ueCoefs: { 'UE4.4': 8, 'UE4.5': 4 },
            quota: 32, type: 'ressource', parcours: 'CYBER'
        },
        // === Ressources hors parcours ===
        {
            code: 'R3.IOM.16', name: 'Introduction à l\'Internet des Objets', domain: 'network',
            ueCoefs: { 'UE4.1': 2, 'UE4.2': 2 },
            quota: 24, type: 'ressource'
        },
        // === SAÉ (Pôle SAÉ) ===
        {
            code: 'SAÉ 4.CYBER.01', name: 'Sécuriser un Système d\'Information', domain: 'cyber',
            ueCoefs: { 'UE4.1': 23, 'UE4.2': 23, 'UE4.3': 21, 'UE4.4': 46, 'UE4.5': 15 },
            quota: 60, type: 'sae', parcours: 'CYBER', pole: 'sae'
        },
        // === Stage ===
        {
            code: 'STAGE', name: 'Stage S4', domain: 'professional',
            ueCoefs: { 'UE4.1': 23, 'UE4.2': 23, 'UE4.3': 25, 'UE4.4': 12, 'UE4.5': 12 },
            quota: 0, type: 'stage', pole: 'sae'
        },
        // === Portfolio ===
        {
            code: 'PORTFOLIO', name: 'Portfolio S4', domain: 'professional',
            ueCoefs: { 'UE4.1': 4, 'UE4.2': 4, 'UE4.3': 4, 'UE4.4': 4, 'UE4.5': 4 },
            quota: 20, type: 'portfolio', pole: 'sae'
        },
    ],

    // =========================================================================
    // Autres semestres — À remplir avec les données du PDF
    // En attendant, l'app utilisera la saisie directe de moyennes UE
    // =========================================================================
    // S1: [], S2: [], S3: [], S5: [], S6: [],
}

// ============================================================================
// RÉTRO-COMPATIBILITÉ
// ============================================================================
// SUBJECTS pointe vers les matières du S4 par défaut.
// Les pages qui importent SUBJECTS continuent de fonctionner.
// Les nouvelles pages utilisent getActiveSubjects() à la place.
// ============================================================================

export const SUBJECTS = SUBJECTS_BY_SEMESTER.S4

// ============================================================================
// HELPERS — Enrichissement des matières (coef total, UE principale)
// ============================================================================

/**
 * Trouve l'UE principale d'une matière (celle avec le plus gros coefficient).
 */
export function getMainUE(subject) {
    if (!subject.ueCoefs) return null
    return Object.entries(subject.ueCoefs)
        .sort((a, b) => b[1] - a[1])[0][0]
}

/**
 * Calcule le coefficient total d'une matière (somme de tous ses coefs UE).
 */
export function getTotalCoef(subject) {
    if (!subject.ueCoefs) return 1
    return Object.values(subject.ueCoefs).reduce((sum, c) => sum + c, 0)
}

// Enrichir TOUTES les matières (tous semestres) avec coef et ue
Object.values(SUBJECTS_BY_SEMESTER).forEach(subjects => {
    if (!subjects) return
    subjects.forEach(s => {
        s.coef = getTotalCoef(s)
        s.ue = getMainUE(s)
    })
})

// ============================================================================
// HELPERS CONTEXTUELS — Fonctions pour adapter l'app à l'année/semestre
// ============================================================================

/**
 * Détermine le semestre actuel en fonction de l'année et de la date.
 * Convention : semestre impair (S1, S3, S5) = septembre-janvier
 *              semestre pair (S2, S4, S6)   = février-juin
 * 
 * @param {string} year - "BUT1", "BUT2", "BUT3"
 * @param {Date} [now] - Date de référence (défaut: aujourd'hui)
 * @returns {string} Le semestre actif (ex: "S4")
 */
export function getCurrentSemester(year, now = new Date()) {
    const semesters = YEAR_SEMESTERS[year]
    if (!semesters) return 'S4' // fallback

    const month = now.getMonth() // 0-indexed: 0=jan, 7=août
    // Septembre (8) → Janvier (0) = premier semestre de l'année
    // Février (1) → Août (7) = deuxième semestre
    if (month >= 1 && month <= 7) {
        return semesters[1] // S2, S4, ou S6
    }
    return semesters[0] // S1, S3, ou S5
}

/**
 * Retourne les matières du semestre actif.
 * Si le semestre n'a pas de matières définies, retourne un tableau vide.
 * 
 * @param {string} semester - "S1" à "S6"
 * @returns {Array} Matières du semestre
 */
export function getActiveSubjects(semester) {
    return SUBJECTS_BY_SEMESTER[semester] || []
}

/**
 * Retourne les UE definitions pour un semestre donné.
 * 
 * @param {string} semester - "S1" à "S6"
 * @returns {Object} { [ueKey]: { name, shortName, competence, ects, color } }
 */
export function getActiveUEs(semester) {
    const semInfo = SEMESTERS[semester]
    if (!semInfo) return {}
    const result = {}
    semInfo.ues.forEach(ueKey => {
        if (UE_DEFINITIONS_ALL[ueKey]) {
            result[ueKey] = UE_DEFINITIONS_ALL[ueKey]
        }
    })
    return result
}

/**
 * Retourne les semestres de l'année choisie.
 * 
 * @param {string} year - "BUT1", "BUT2", "BUT3"
 * @returns {string[]} Ex: ["S3", "S4"]
 */
export function getYearSemesters(year) {
    return YEAR_SEMESTERS[year] || ['S3', 'S4']
}

/**
 * Retourne les semestres "passés" (avant l'année courante).
 * Pour un BUT2, les semestres passés sont S1, S2.
 * Pour un BUT3, les semestres passés sont S1, S2, S3, S4.
 * 
 * @param {string} year - "BUT1", "BUT2", "BUT3"
 * @returns {string[]} Ex: ["S1", "S2"] pour un BUT2
 */
export function getPastSemesters(year) {
    const allSemesters = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6']
    const currentSemesters = YEAR_SEMESTERS[year] || []
    const firstIndex = allSemesters.indexOf(currentSemesters[0])
    if (firstIndex <= 0) return []
    return allSemesters.slice(0, firstIndex)
}

/**
 * Retourne les BCs pertinents pour une année donnée.
 * BUT1 : seulement BC1-BC3 (pas de parcours)
 * BUT2/BUT3 : BC1-BC5 (avec parcours CYBER)
 * 
 * @param {string} year - "BUT1", "BUT2", "BUT3"
 * @returns {Array} Blocs de compétences pertinents
 */
export function getActiveBlocCompetences(year) {
    const yearNum = parseInt(year.replace('BUT', '')) || 2
    return BLOC_COMPETENCES.filter(bc => !bc.fromYear || yearNum >= bc.fromYear)
}

/**
 * Retourne les UEs d'un BC filtrées par l'année courante.
 * Seules les UEs des semestres ≤ année courante sont considérées.
 * 
 * @param {Object} bc - Un bloc de compétences
 * @param {string} year - "BUT1", "BUT2", "BUT3"
 * @returns {string[]} UEs filtrées
 */
export function getBCUEsForYear(bc, year) {
    const yearNum = parseInt(year.replace('BUT', '')) || 2
    const maxSemester = yearNum * 2
    return bc.ues.filter(ueKey => {
        const semNum = parseInt(ueKey.match(/UE(\d)\./)?.[1]) || 0
        return semNum <= maxSemester
    })
}

/**
 * Vérifie si un semestre a des matières détaillées (coefficients) définies.
 * Sinon, l'app proposera la saisie directe de moyennes UE.
 * 
 * @param {string} semester - "S1" à "S6"
 * @returns {boolean}
 */
export function hasDetailedSubjects(semester) {
    const subjects = SUBJECTS_BY_SEMESTER[semester]
    return subjects && subjects.length > 0
}

/**
 * Retourne le label affiché pour l'année (footer sidebar, header, etc.)
 * @param {string} year - "BUT1", "BUT2", "BUT3"
 * @param {string} semester - "S1" à "S6"
 * @returns {string} Ex: "BUT RT2 S4"
 */
export function getYearLabel(year, semester) {
    const yearNum = year.replace('BUT', '')
    return `BUT RT${yearNum} ${semester}`
}

// ============================================================================
// CALCULS DE MOYENNES
// ============================================================================

/**
 * Calcul de validation des blocs de compétences, adapté à l'année.
 * 
 * @param {Object} semesterGrades - Moyennes UE saisies manuellement: { 'S1': { 'UE1.1': 12.5 }, ... }
 * @param {Object} currentUEAverages - Moyennes UE calculées du semestre actif: { 'UE4.1': { average: 13.2 }, ... }
 * @param {string} year - "BUT1", "BUT2", "BUT3"
 * @param {string} currentSemester - Le semestre actif ("S4")
 * @returns {Array} [{ id, name, average, status, ueData }]
 */
export function calculateBlocValidation(semesterGrades, currentUEAverages, year, currentSemester) {
    // Si appelé avec l'ancienne signature (2 args), fallback
    if (!year) year = 'BUT2'
    if (!currentSemester) currentSemester = 'S4'

    const activeBCs = getActiveBlocCompetences(year)

    return activeBCs.map(bc => {
        const relevantUEs = getBCUEsForYear(bc, year)
        const ueData = []
        let totalGrade = 0
        let count = 0

        relevantUEs.forEach(ueKey => {
            const semNum = ueKey.match(/UE(\d)\./)?.[1]
            const semester = semNum ? `S${semNum}` : null

            let grade = null

            // Le semestre actif : utiliser les moyennes calculées
            if (semester === currentSemester && currentUEAverages?.[ueKey]?.average !== null) {
                grade = currentUEAverages[ueKey]?.average ?? null
            }
            // Les autres semestres : utiliser les moyennes saisies manuellement
            else if (semester && semesterGrades?.[semester]?.[ueKey] !== undefined) {
                grade = semesterGrades[semester][ueKey]
            }

            ueData.push({
                ue: ueKey,
                semester,
                grade,
                shortName: PAST_UE_INFO[ueKey]?.shortName || ueKey,
            })

            if (grade !== null && !isNaN(grade)) {
                totalGrade += grade
                count++
            }
        })

        const average = count > 0 ? totalGrade / count : null
        let status = 'no-data'
        if (average !== null) {
            if (average >= 10) status = 'validated'
            else if (average >= 8) status = 'at-risk'
            else status = 'critical'
        }

        return {
            ...bc,
            ues: relevantUEs, // Override avec les UEs filtrées
            average,
            status,
            ueData,
        }
    })
}

/**
 * Calcule les moyennes par UE selon le système officiel du BUT.
 * Version paramétrique qui accepte le semestre pour trouver les bonnes UEs/matières.
 * 
 * @param {Array} grades - Tableau de { subjectCode, grade, coefficient }
 * @param {string} [semester='S4'] - Semestre pour lequel calculer
 * @returns {Object} { [ueKey]: { average, saeAverage, resourceAverage, subjects } }
 */
export function calculateUEAverages(grades, semester = 'S4') {
    const ues = getActiveUEs(semester)
    const subjects = getActiveSubjects(semester)
    const result = {}

    // Initialize UEs du semestre
    Object.keys(ues).forEach(ue => {
        result[ue] = {
            average: null,
            saeAverage: null,
            resourceAverage: null,
            saeTotal: 0, saeCoefSum: 0,
            resTotal: 0, resCoefSum: 0,
            subjects: {}
        }
    })

    // Si pas de matières définies pour ce semestre, retourner les UEs vides
    if (subjects.length === 0) return result

    // Étape 1 : Moyenne par matière (pondérée par coef d'évaluation)
    const subjectAvgs = {}
    grades.forEach(g => {
        if (!subjectAvgs[g.subjectCode]) subjectAvgs[g.subjectCode] = { total: 0, coefSum: 0 }
        subjectAvgs[g.subjectCode].total += g.grade * (g.coefficient || 1)
        subjectAvgs[g.subjectCode].coefSum += (g.coefficient || 1)
    })

    // Étape 2 : Injection dans les UEs avec les coefficients officiels
    Object.entries(subjectAvgs).forEach(([code, data]) => {
        if (data.coefSum === 0) return
        const avg = data.total / data.coefSum

        // Chercher dans les matières du semestre (priorité) puis dans TOUS les semestres
        let subject = subjects.find(s => s.code === code)
        if (!subject) {
            // Fallback : chercher dans tous les semestres (cas d'une matière hors-semestre)
            for (const subs of Object.values(SUBJECTS_BY_SEMESTER)) {
                if (!subs) continue
                subject = subs.find(s => s.code === code)
                if (subject) break
            }
        }
        if (!subject || !subject.ueCoefs) return

        const isSaePole = subject.pole === 'sae'

        Object.entries(subject.ueCoefs).forEach(([ue, ueCoef]) => {
            if (!result[ue]) return

            if (isSaePole) {
                result[ue].saeTotal += avg * ueCoef
                result[ue].saeCoefSum += ueCoef
            } else {
                result[ue].resTotal += avg * ueCoef
                result[ue].resCoefSum += ueCoef
            }
            result[ue].subjects[code] = { average: avg, ueCoef, pole: isSaePole ? 'sae' : 'ressource' }
        })
    })

    // Étape 3 : Moyenne finale UE = (pôle SAÉ + pôle Ressources) / 2
    Object.keys(result).forEach(ue => {
        const d = result[ue]
        const hasSae = d.saeCoefSum > 0
        const hasRes = d.resCoefSum > 0

        if (hasSae) d.saeAverage = d.saeTotal / d.saeCoefSum
        if (hasRes) d.resourceAverage = d.resTotal / d.resCoefSum

        if (hasSae && hasRes) {
            d.average = (d.saeAverage + d.resourceAverage) / 2
        } else if (hasSae) {
            d.average = d.saeAverage
        } else if (hasRes) {
            d.average = d.resourceAverage
        }
    })

    return result
}

// ============================================================================
// HELPERS VISUELS
// ============================================================================

/**
 * Retourne les infos visuelles d'un domaine (label, couleur, fond).
 */
export function getDomainInfo(domain) {
    return DOMAINS[domain] || DOMAINS.other
}

/**
 * Recherche une matière par son code dans tous les semestres.
 */
export function getSubjectByCode(code) {
    for (const subs of Object.values(SUBJECTS_BY_SEMESTER)) {
        if (!subs) continue
        const found = subs.find(s => code.startsWith(s.code))
        if (found) return found
    }
    return null
}

/**
 * Classifie le domaine d'un événement à partir de son SUMMARY ICS.
 * 
 * ⚠️ L'ORDRE EST IMPORTANT — le premier match gagne.
 */
export function classifyDomain(summary) {
    const s = summary.toUpperCase()
    // Cas spéciaux
    if (s.includes('VACANCE')) return 'vacation'
    if (s.includes('SPORT') || s.includes('ACTIVITÉS FACULTATIVES')) return 'sport'
    if (s.includes('PORTFOLIO')) return 'professional'
    // SAÉ
    if (s.includes('SAÉ 4.ROM') || s.includes('SAE 4.ROM')) return 'network'
    if (s.includes('SAÉ 4.CYBER') || s.includes('SAE 4.CYBER')) return 'cyber'
    // Parcours
    if (s.startsWith('R4.CYBER') || s.includes('R4.CYBER')) return 'cyber'
    if (s.startsWith('R4.ROM') || s.includes('R4.ROM')) return 'admin'
    // Tronc commun
    if (s.includes('R4.01')) return 'cyber'
    if (s.includes('R4.02') || s.includes('R4.03')) return 'telecom'
    if (s.includes('R4.04') || s.includes('R3.IOM')) return 'network'
    if (s.includes('R4.05')) return 'admin'
    if (s.includes('R4.06') || s.includes('R4.07')) return 'language'
    if (s.includes('R4.08')) return 'professional'
    if (s.includes('R4.ROM.10')) return 'network'
    return 'other'
}
