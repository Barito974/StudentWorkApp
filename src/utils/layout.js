// ============================================================================
// layout.js — Algorithme de placement d'événements superposés
// ============================================================================
//
// Quand plusieurs événements occupent le même créneau horaire dans le
// calendrier, ils doivent s'afficher côte à côte en colonnes.
//
// Exemple visuel :
//   ┌──────┬──────┐
//   │ R4.01│ R4.05│  ← Deux cours en même temps = 2 colonnes
//   │  TP  │  TD  │     Chacun prend 50% de la largeur
//   └──────┴──────┘
//
// L'algorithme :
// 1. Trier les événements par heure de début (puis durée décroissante)
// 2. Regrouper en "clusters de collision" (événements qui se chevauchent)
// 3. Pour chaque cluster : assigner une colonne (greedy first-fit)
// 4. Chaque événement reçoit colIndex (sa colonne) et totalCols (nombre total)
//
// Utilisé par Planning.jsx pour le positionnement CSS :
//   width = 100% / totalCols
//   left  = colIndex * width
//
// ============================================================================

/**
 * Calcule les colonnes pour un ensemble d'événements potentiellement superposés.
 * 
 * @param {Array} events - Événements d'une journée (avec startTime/endTime)
 * @returns {Array} Les mêmes événements enrichis de { colIndex, totalCols }
 *   - colIndex : numéro de colonne (0-based)
 *   - totalCols : nombre total de colonnes dans son groupe de collision
 */
export function calculateEventColumns(events) {
    if (!events || events.length === 0) return []

    // Étape 1 : Tri par heure de début, puis par durée décroissante
    // Les événements les plus longs sont placés en premier pour un meilleur rendu
    const sorted = [...events].sort((a, b) => {
        if (a.startTime.getTime() !== b.startTime.getTime()) {
            return a.startTime - b.startTime
        }
        return b.endTime - a.endTime // Plus long d'abord
    })

    // Étape 2 : Identification des groupes de collision
    // Un groupe = ensemble d'événements qui se chevauchent transitivement
    // (A chevauche B, B chevauche C → A, B, C sont dans le même groupe)
    const groups = []
    let currentGroup = []
    let maxEnd = 0

    for (const evt of sorted) {
        if (currentGroup.length > 0 && evt.startTime >= maxEnd) {
            // Ce nouvel événement commence après la fin de tous les précédents
            // → nouveau groupe de collision
            groups.push(processGroup(currentGroup))
            currentGroup = []
            maxEnd = 0
        }
        currentGroup.push(evt)
        maxEnd = Math.max(maxEnd, evt.endTime.getTime())
    }
    if (currentGroup.length > 0) {
        groups.push(processGroup(currentGroup))
    }

    return groups.flat()
}

/**
 * Assigne une colonne à chaque événement dans un groupe de collision.
 * 
 * Algorithme greedy "first-fit" :
 * Pour chaque événement, on essaie de le placer dans la première colonne
 * où il n'y a pas de conflit (pas de chevauchement temporel).
 * Si aucune colonne ne convient, on en crée une nouvelle.
 * 
 * @param {Array} group - Événements d'un même cluster de collision
 * @returns {Array} Événements avec colIndex et totalCols
 */
function processGroup(group) {
    const columns = []   // columns[i] = liste des événements dans la colonne i
    const results = []

    for (const evt of group) {
        let placed = false
        for (let i = 0; i < columns.length; i++) {
            // Vérifie si cet événement chevauche un des événements de cette colonne
            const hasConflict = columns[i].some(colEvt =>
                (evt.startTime < colEvt.endTime && evt.endTime > colEvt.startTime)
            )

            if (!hasConflict) {
                // Pas de conflit → on place dans cette colonne
                columns[i].push(evt)
                results.push({ ...evt, colIndex: i })
                placed = true
                break
            }
        }

        if (!placed) {
            // Aucune colonne disponible → on en crée une nouvelle
            results.push({ ...evt, colIndex: columns.length })
            columns.push([evt])
        }
    }

    // On assigne totalCols à tous les événements du groupe
    // pour qu'ils sachent combien de colonnes il y a au total
    return results.map(evt => ({
        ...evt,
        totalCols: columns.length
    }))
}
