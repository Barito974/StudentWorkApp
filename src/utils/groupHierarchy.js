// ============================================================================
// groupHierarchy.js — Gestion de la hiérarchie des groupes étudiants
// ============================================================================
//
// Le BUT RT2 organise les étudiants en groupes hiérarchiques :
//
//   BUT RT2 (toute la promotion — cours magistraux CM)
//   ├── TD1 RT2 (demi-promo — travaux dirigés)
//   │   ├── TP1 RT2 (quart de promo — travaux pratiques)
//   │   └── TP2 RT2
//   └── TD2 RT2 (demi-promo)
//       ├── TP3 RT2
//       └── TP4 RT2
//
// Règle : un étudiant en TP1 doit voir :
//   - Ses cours TP1 (son groupe de TP)
//   - Les cours TD1 (son demi-groupe de TD)
//   - Les cours BUT/CM (toute la promo)
//   - Les événements sans groupe (vacances, sport, etc.)
//
// Cette logique est utilisée par Planning.jsx, Dashboard.jsx et Ressources.jsx
// pour filtrer les événements pertinents pour l'étudiant.
//
// ============================================================================

/**
 * Calcule l'ensemble des groupes visibles pour un filtre utilisateur donné.
 * 
 * Exemples :
 *   "TP1 RT2" → ["TP1 RT2", "TD1 RT2", "BUT RT2", "CM RT2", "CM1 RT2"]
 *   "TP3 RT2" → ["TP3 RT2", "TD2 RT2", "BUT RT2", "CM RT2", "CM2 RT2"]
 *   "TD1 RT2" → ["TD1 RT2", "TP1 RT2", "TP2 RT2", "BUT RT2", "CM RT2"]
 * 
 * Formules :
 *   TP → TD : tdNum = Math.ceil(tpNum / 2)
 *     → TP1,TP2 appartiennent à TD1
 *     → TP3,TP4 appartiennent à TD2
 *   TD → TPs : firstTP = (tdNum - 1) * 2 + 1, secondTP = firstTP + 1
 *     → TD1 contient TP1,TP2
 *     → TD2 contient TP3,TP4
 * 
 * @param {string} userGroup - Le groupe sélectionné (ex: "TP1 RT2")
 * @returns {string[]} Tableau de tous les groupes que l'utilisateur doit voir
 */
export function getVisibleGroups(userGroup) {
    if (!userGroup) return []

    const normalized = userGroup.trim().toUpperCase()
    const visible = new Set()
    visible.add(normalized)

    // Parse le numéro de TP si c'est un groupe TP
    const tpMatch = normalized.match(/^TP(\d+)\s+RT(\d+)$/i)
    const tdMatch = normalized.match(/^TD(\d+)\s+RT(\d+)$/i)

    if (tpMatch) {
        // L'utilisateur est dans un groupe TP → il voit aussi son TD parent + CM/BUT
        const tpNum = parseInt(tpMatch[1])
        const rtNum = tpMatch[2]
        const tdNum = Math.ceil(tpNum / 2) // TP1,2→TD1 ; TP3,4→TD2

        visible.add(`TP${tpNum} RT${rtNum}`)
        visible.add(`TD${tdNum} RT${rtNum}`)
        visible.add(`BUT RT${rtNum}`)
        visible.add(`CM RT${rtNum}`)
        visible.add(`CM${tdNum} RT${rtNum}`) // Certains CM sont assignés par demi-promo
    } else if (tdMatch) {
        // L'utilisateur est au niveau TD → il voit aussi ses TPs enfants + CM/BUT
        const tdNum = parseInt(tdMatch[1])
        const rtNum = tdMatch[2]

        // TD1 contient TP1,TP2 — TD2 contient TP3,TP4
        const firstTP = (tdNum - 1) * 2 + 1
        const secondTP = firstTP + 1

        visible.add(`TD${tdNum} RT${rtNum}`)
        visible.add(`TP${firstTP} RT${rtNum}`)
        visible.add(`TP${secondTP} RT${rtNum}`)
        visible.add(`BUT RT${rtNum}`)
        visible.add(`CM RT${rtNum}`)
    }

    return [...visible]
}

/**
 * Normalise un nom de groupe pour la comparaison.
 * Gère les variations d'espacement : "TP1 RT2", "TP1RT2", "TP1  RT2"
 * → tous deviennent "TP1 RT2" en majuscules.
 */
function normalizeGroup(g) {
    return g.trim().toUpperCase().replace(/\s+/g, ' ')
}

/**
 * Détermine si un événement doit être visible pour l'utilisateur actuel.
 * 
 * Règles de visibilité :
 * 1. Pas de filtre activé → tout est visible
 * 2. L'événement n'a aucun groupe assigné → toujours visible (vacances, sport, etc.)
 * 3. Le filtre est BUT/CM → tout est visible (l'utilisateur veut voir la promo entière)
 * 4. Sinon → vérifier si au moins un groupe de l'événement est dans les groupes visibles
 * 
 * @param {string[]} eventGroups - Groupes assignés à l'événement (ex: ["TP3 RT2"])
 * @param {string} userGroup - Le filtre groupe de l'utilisateur (ex: "TP1 RT2")
 * @returns {boolean} true si l'événement doit être affiché
 */
export function isEventVisible(eventGroups, userGroup) {
    // Pas de filtre → tout montrer
    if (!userGroup) return true
    // Événement sans groupe (vacances, sport) → toujours visible
    if (!eventGroups || eventGroups.length === 0) return true

    const norm = userGroup.trim().toUpperCase()

    // Filtre au niveau BUT/CM → tout est visible (promo complète)
    if (norm.startsWith('BUT') || norm.startsWith('CM')) return true

    // Calcul des groupes visibles et vérification d'intersection
    const visibleGroups = getVisibleGroups(userGroup)
    const visibleNormalized = visibleGroups.map(normalizeGroup)

    return eventGroups.some(eg => {
        const egNorm = normalizeGroup(eg)
        return visibleNormalized.some(vg => egNorm === vg)
    })
}
