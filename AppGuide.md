# 🎓 StudentWork — Guide Complet de Recréation

> Ce fichier contient TOUTES les informations nécessaires pour recréer l'application StudentWork de zéro.
> Il décrit l'architecture, chaque composant, la logique métier, les structures de données, et le design system.

---

## 📌 Contexte

- **Étudiant** : BUT RT2 (Réseaux & Télécommunications), Parcours CYBER, Formation Initiale
- **Université** : IUT de La Réunion (fuseau UTC+4)
- **Semestre** : S4 (2ème année, 2nd semestre)
- **Calendrier** : Export ADE au format ICS
- **Coefficients** : Extraits du PDF officiel `MATIERE&COEF_BUT_RT1-2-3_FI-FA.pdf` (page 4 = CYBER FI)

---

## 🏗️ Architecture Technique

### Stack
```
Vite 6 + React 19 + React Router 7
Vanilla CSS (Custom Properties)
Lucide React (icônes)
ical.js 2 (parsing ICS)
localStorage (persistence)
```

### Flux de données
```
ADECal.ics → parseICSFile() → saveEvents() → localStorage
                                                    ↓
           Pages ← getEvents() / getGrades() ← localStorage
```

### Initialisation de l'app (`App.jsx`)
```jsx
// Vérifie si l'onboarding a été fait
const isOnboarded = getPreferences().onboarded

if (!isOnboarded) → <Welcome onComplete={...} />
else → <BrowserRouter> <Sidebar /> <Routes>...</Routes> </BrowserRouter>

// Le tout est wrappé dans <ToastProvider> pour les notifications
```

---

## 📁 Composants Détaillés

### 1. `src/main.jsx` — Point d'Entrée
```jsx
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import App from './App'
import './index.css'

createRoot(document.getElementById('root')).render(
    <StrictMode><App /></StrictMode>
)
```

### 2. `src/App.jsx` — Layout Principal
- **Imports** : useState, useEffect, BrowserRouter, Routes, Route, Navigate
- **État** : `isOnboarded` — lu depuis `getPreferences().onboarded`
- **Rendu conditionnel** :
    - Non onboardé → `<Welcome onComplete={...}>`
    - Onboardé → Layout avec `<Sidebar>` + `<Routes>` :
        - `/` → Dashboard
        - `/planning` → Planning
        - `/notes` → Notes
        - `/travaux` → Travaux
        - `/ressources` → Ressources
        - `/settings` → Settings
        - `*` → Redirect vers `/`

### 3. `src/components/Sidebar.jsx`
- **État** : `collapsed` (boolean)
- **Navigation** : 6 items avec `<NavLink>` de react-router-dom :
    - `/` — Home — "Tableau de Bord"
    - `/planning` — Calendar — "Planning"
    - `/notes` — BarChart3 — "Notes"
    - `/travaux` — CheckSquare — "Travaux"
    - `/ressources` — BookOpen — "Ressources"
    - `/settings` — Settings — "Paramètres"
- **Header** : Logo GraduationCap + "StudentWork"
- **Footer** : "v1.0 — BUT RT2 S4"
- **Collapse** : Bouton toggle ChevronLeft/ChevronRight, sidebar passe de 260px à 72px
- **Active item** : Classe `sidebar-link-active` (bordure émeraude gauche + fond subtil)

### 4. `src/components/Toast.jsx`
- **Contexte React** : `ToastContext` via `createContext()`
- **Hook** : `useToast()` retourne `addToast(message, type, duration)`
- **Types** : `success` (CheckCircle), `error` (XCircle), `info` (Info)
- **Position** : Fixed bottom-right
- **Auto-dismiss** : 3500ms par défaut
- **Animation** : `slideInRight`

### 5. `src/pages/Welcome.jsx` — Onboarding
- **3 étapes** :
    1. Numéro étudiant (input texte, ≥ 3 caractères)
    2. Domaine d'étude (grille de 7 BUT IUT : RT, INFO, MMI, GEII, GCCD, MT2E, STID)
    3. Année d'étude (BUT1 disabled, **BUT2** actif, BUT3 disabled)
- **Dots de progression** : 3 dots en haut
- **À la fin** : Sauvegarde les prefs + `onboarded: true`
- **Design** : Carte centrée avec glassmorphism, logo graduation cap

### 6. `src/pages/Dashboard.jsx` — Tableau de Bord
**Données chargées** : events, tasks, grades, preferences
**Filtrage** : `isEventVisible()` appliqué avec le groupFilter

**Widgets** :
- **Widget Next Class** (pleine largeur en haut) :
    - Recherche le prochain cours (startTime > now) ou le cours en cours (start ≤ now ≤ end)
    - Si en cours → "En cours !" avec dot pulsant vert
    - Si à venir → compte à rebours "Dans Xh Xmin"
    - Si plus de cours → "Pas de cours restant" + premier cours du lendemain
    - Infos affichées : code, nom, salle, prof, horaires
    - Bordure gauche colorée par domaine

- **Widget Today** (timeline verticale) :
    - Liste des cours du jour filtrés par groupe
    - Cours passé : opacité réduite
    - Cours actuel : bordure gauche émeraude, fond subtil
    - Format : "HH:MM • Nom du cours • Salle"

- **4 Stats Cards** (grille 4 colonnes) :
    - 📊 Moyenne Générale (ou "--" si pas de notes) — couleur adaptative
    - ✅ Tâches en cours (compteur)
    - 📅 Heures cette semaine (total heures de cours de la semaine)
    - ⚠️ Prochain examen (nom + date, ou "Aucun")

- **Widget Travaux** :
    - 5 prochaines deadlines (tâches todo/in_progress triées par date)
    - Tag matière coloré + titre + jours restants
    - Couleur urgence : vert (>3j), orange (1-3j), rouge (passé)

- **Widget Résumé Semaine** :
    - Barres horizontales heures par domaine
    - Couleurs domaine

### 7. `src/pages/Planning.jsx` — Calendrier
**Constantes** :
```js
const DAYS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI']
const HOURS = [8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18]
```

**Logique** :
- **Semaine** : Calculée à partir de weekOffset (0 = semaine courante), getMonday() donne le lundi
- **Import ICS** : Input file → FileReader → parseICSFile() → saveEvents() → toast
- **Filtrage** : isEventVisible(evt.groups, groupFilter)
- **Événements par jour** : Filtrés par date, puis passés à `calculateEventColumns()` pour les colonnes
- **Group filter** : Dropdown alimenté par `extractGroups(events)` + option "BUT RT2" pour tout voir

**Rendu** :
- Grille CSS : Y-axis heures (8h-18h), X-axis jours
- Chaque événement : positionné absolutement via top/height calculés depuis startTime/endTime
- Largeur : `(1 / totalCols) × 100%`, position : `colIndex × largeur`
- Colonne du jour : classe `today` avec fond émeraude subtil
- Ligne du temps : div rouge positionnée selon l'heure courante

**Style événement** :
```css
background: domainColor avec 0.12 opacité
border-left: 3px solid domainColor
```
Badge type (TP/TD/CM/SAÉ) affiché en bas de la carte
Exams : icône AlertTriangle + bordure rouge
Distanciel : icône Wifi

### 8. `src/pages/Notes.jsx` — Suivi des Notes
**Le plus gros composant** (~613 lignes)

**Sections** :
1. **Header** : Titre "Mes Notes" + moyenne générale en gros + bouton "Ajouter une note"
2. **UE Cards** : 5 cartes UE4.1 à UE4.5
    - Moyenne avec couleur adaptative (≥14 vert, ≥10 vert clair, ≥8 orange, <8 rouge)
    - Vue détaillée par UE : pôle Ressources + pôle SAÉ avec matières
3. **Blocs de Compétences** : Section dépliable BC1 à BC5
    - Barre de synthèse avec statut (validé/à risque/critique)
    - UEs contributrices avec moyennes par semestre
4. **Moyennes Passées** : Section dépliable pour S1, S2, S3
    - Inputs pour entrer les moyennes UE manuellement
5. **Accordéon Matières** : Chaque matière avec :
    - Code, nom, tag domaine
    - Moyenne actuelle, nombre de notes
    - Expanded : liste des notes + bouton supprimer
6. **Barre de recherche** pour filtrer les matières

**Composant SubjectPicker** : Dropdown custom pour sélectionner la matière (readable en dark mode)

**Modal Ajout Note** :
- Sélecteur matière (SubjectPicker — dropdown groupé par type)
- Note /20 (number, step 0.5)
- Coefficient (number, default 1)
- Description (text)
- Date (date, default today)

### 9. `src/pages/Travaux.jsx` — Kanban
**Priorités** :
```js
[
    { value: 'basse', label: 'Basse', color: 'var(--domain-network)' },
    { value: 'moyenne', label: 'Moyenne', color: 'var(--domain-admin)' },
    { value: 'haute', label: 'Haute', color: 'var(--domain-telecom)' },
    { value: 'urgente', label: 'Urgente', color: 'var(--domain-language)' },
]
```

**3 Colonnes** : `todo` "À Faire", `in_progress` "En Cours", `done` "Terminé"

**Logique** :
- `handleAdd()` → modal avec subject, title, description, dueDate, priority → `addTask()`
- `handleStatusChange(id, newStatus)` → `updateTask(id, { status, completedAt })`
- `handleDeleteTask(id)` → `deleteTask(id)`
- `getDaysLeft(dueDate)` → calcul jours restants
- `getPriorityInfo(p)` → lookup dans le tableau PRIORITIES

**Carte de tâche** :
- Tag matière (colored pill par domaine)
- Titre (bold)
- Due date + badge jours restants (couleur verte/orange/rouge)
- Priority badge (emoji + label)
- Dropdown status change
- Bouton supprimer

### 10. `src/pages/Ressources.jsx` — Ressources & Notes
**3 onglets** (segmented control) :
1. **"Matières"** : Grille de cartes par matière
    - Chaque carte : header coloré par domaine, code + nom
    - Barre de progression : heures perso (seulement les TP de votre groupe) vs quota semestre
    - Coef total affiché
    - Textarea pour notes — sauvegarde auto (debounce via useRef + setTimeout 500ms)
    - Timestamp dernière édition

2. **"Professeurs"** : Liste filtrable
    - Extraction auto depuis le ICS (`extractProfessors()`)
    - Chaque prof : nom, matières en tags colorés, salles habituelles
    - Barre de recherche

3. **"Salles"** : Liste des salles
    - Extraction auto depuis le ICS (`extractRooms()`)
    - Chaque salle : nom, nombre de cours, matières associées
    - Triées par nombre d'utilisation décroissant

### 11. `src/pages/Settings.jsx` — Paramètres
**Sections** :
1. **Import Calendrier** :
    - Zone drag-and-drop pour fichier .ics
    - Bouton "Réimporter" si déjà importé
    - Statut : "X événements importés le ..."
    - Sélecteur de groupe (alimenté par extractGroups()) → sauvé dans prefs

2. **Gestion des Données** :
    - Export JSON : `exportAllData()` → download blob
    - Import JSON : input file → `importAllData(data)` → reload
    - Effacer : `clearAllData()` avec modal de confirmation
    - Indicateur taille : `getStorageSize()` en octets formatés

3. **À Propos** : Version, lien, crédits "BUT RT"

---

## 🔧 Utilitaires — Détails de Recréation

### `src/utils/icsParser.js`

#### `parseICSFile(fileContent) → Event[]`
1. Unfold RFC 5545 : `fileContent.replace(/\r?\n[ \t]/g, '')`
2. Split en lignes : `unfolded.split(/\r?\n/)`
3. Pour chaque BEGIN:VEVENT...END:VEVENT :
    - Extraire les champs `key:value` (SUMMARY, DESCRIPTION, LOCATION, DTSTART, DTEND, UID)
    - Les params (`;TZID=...`) sont stripés du key
4. `processEvent(raw)` :
    - Skip si pas DTSTART/DTEND/SUMMARY
    - Unescape description : `\\n` → `\n`, `\\\\` → `\\`
    - Unescape location : `\\,` → `, `
    - `parseDescription()` → { professor, groups[], isDistanciel, descriptionControle, realSchedule }
    - `detectEventType()` → 'TP'|'TD'|'CM'|'SAE'|'CONTROLE'|'SPORT'|'VACANCES'|'PORTFOLIO'
    - `classifyDomain(summary)` → 'network'|'cyber'|'telecom'|'admin'|'language'|'professional'|'vacation'|'sport'|'other'
    - `extractCourseCode(summary)` → regex pour SAÉ/R codes
    - `extractCourseName(summary, code)` → le reste du summary
    - `parseICSDate(dateStr)` → `new Date(Date.UTC(...))` — ADE exporte en UTC
    - **Si realSchedule** : retourne ARRAY de 2 événements split
    - Sinon : retourne 1 événement

5. **Fusion post-parse** : Sort par startTime, puis merge consécutifs si :
    - Même courseCode + courseName + location + professor + groups (exact match)
    - Même jour
    - Gap ≤ 15 minutes
    - → endTime du premier étendu à endTime du second

#### Structure d'un événement parsé
```js
{
    id: string,           // UID de l'ICS (ou généré)
    courseCode: string,    // "R4.01", "SAÉ 4.CYBER.01", "PORTFOLIO", ""
    courseName: string,   // "INFRASTRUCTURES DE SÉCURITÉ"
    summary: string,      // SUMMARY original brut
    startTime: Date,
    endTime: Date,
    location: string,     // "RT-CABL-RES", "AMPHI-1"
    professor: string,    // "DUVAL Laurent"
    groups: string[],     // ["TP3 RT2", "TD2 RT2"]
    eventType: string,    // "TP", "TD", "CM", "SAE", "CONTROLE", ...
    domain: string,       // "cyber", "network", ...
    isDistanciel: boolean,
    isControle: boolean,
}
```

#### `parseDescription(desc)` — Logic détaillée
```
Ligne par ligne :
- Skip "(Exporté..."
- "distanciel" → isDistanciel = true
- "CONTROLE"/"EXAMEN"/"EVALUATION" → descriptionControle = true
- Regex horaires "11h00 à 12h00 et 13h15 à 15h15" → realSchedule = [{startH,startM,endH,endM}, ...]
- Regex /^(TP|TD|CM|BUT)\d?\s*RT\d?$/i → groups.push(trimmed)
- Reste = noms profs (ALL CAPS avec accents, contient un espace)
```

#### `detectEventType(summary, description, groups)`
```
Priority order:
1. VACANCE dans summary → 'VACANCES'
2. SPORT ou ACTIVITÉS FACULTATIVES → 'SPORT'
3. PORTFOLIO → 'PORTFOLIO'
4. CONTROLE dans description → 'CONTROLE'
5. SAÉ/SAE → 'SAE' (+ sous-types PROJET ENCADRE, PROJET EN AUTONOMIE)
6. Groupe starts with TP → 'TP'
7. Groupe starts with TD → 'TD'
8. Groupe starts with CM/BUT → 'CM'
9. Default → 'CM'
```

#### `classifyDomain(summary)` — Ordre de priorité
```
1. VACANCE → 'vacation'
2. SPORT/ACTIVITÉS FACULTATIVES → 'sport'
3. PORTFOLIO → 'professional'
4. SAÉ 4.ROM → 'network'
5. SAÉ 4.CYBER → 'cyber'
6. R4.CYBER → 'cyber'
7. R4.ROM → 'admin'
8. R4.01 → 'cyber'
9. R4.02/R4.03 → 'telecom'
10. R4.04/R3.IOM → 'network'
11. R4.05 → 'admin'
12. R4.06/R4.07 → 'language'
13. R4.08 → 'professional'
14. R4.ROM.10 → 'network'
15. Default → 'other'
```

#### Extracteurs complémentaires
- `extractProfessors(events)` → `{ name, subjects[], rooms[] }[]` trié par nom
- `extractRooms(events)` → `{ name, count, subjects[] }[]` trié par count desc
- `extractGroups(events)` → `string[]` trié (groupes uniques)

### `src/utils/groupHierarchy.js`

#### `getVisibleGroups(userGroup) → string[]`
```
"TP1 RT2" → ["TP1 RT2", "TD1 RT2", "BUT RT2", "CM RT2", "CM1 RT2"]
"TP3 RT2" → ["TP3 RT2", "TD2 RT2", "BUT RT2", "CM RT2", "CM2 RT2"]
"TD1 RT2" → ["TD1 RT2", "TP1 RT2", "TP2 RT2", "BUT RT2", "CM RT2"]
```
Formule : `tdNum = Math.ceil(tpNum / 2)` — TP1,TP2 → TD1 ; TP3,TP4 → TD2

#### `isEventVisible(eventGroups, userGroup) → boolean`
- Pas de filtre → true
- Pas de groupes sur l'événement → true
- BUT/CM level → true (tout voir)
- Sinon → vérifier intersection entre groupes de l'événement et groupes visibles

### `src/utils/layout.js`

#### `calculateEventColumns(events) → EventWithColumn[]`
Algorithme de placement en colonnes pour événements superposés :
1. Trier par startTime, puis par durée décroissante
2. Identifier les "groupes de collision" : un groupe est une suite d'événements qui se chevauchent
3. Pour chaque groupe : assigner une colonne à chaque événement (première colonne libre)
4. Retourner les événements avec `colIndex` et `totalCols`

### `src/utils/storage.js`

Toutes les fonctions utilisent `safeGet(key, fallback)` et `safeSet(key, value)` qui wrappent JSON.parse/stringify dans des try/catch.

#### Fonctions exportées
```
// Events
saveEvents(events)          → sauve events + import metadata
getEvents()                 → restaure les Date objects
getImportMeta()             → { count, importedAt }

// Grades
saveGrades(grades), getGrades()
addGrade(grade)             → auto-génère id + createdAt
deleteGrade(id)

// Tasks
saveTasks(tasks), getTasks()
addTask(task)               → auto-génère id + createdAt + completedAt: null
updateTask(id, updates)
deleteTask(id)

// Notes
saveNotes(notes), getNotes()
saveSubjectNote(code, content) → auto-set lastEdited

// Semester Grades
getSemesterGrades(), saveSemesterGrades()
saveSemesterUEGrade(semester, ueKey, average)

// Preferences
savePreferences(prefs)
getPreferences()            → defaults: { groupFilter:'', theme:'dark', calendarStartHour:8, firstDayOfWeek:1, compactMode:false }

// Data Management
exportAllData()             → { events, grades, tasks, notes, preferences, importMeta, semesterGrades, exportedAt }
importAllData(data)
clearAllData()
getStorageSize()            → taille en octets (UTF-16 × 2)
```

### `src/data/subjects.js`

#### Exports
```js
DOMAINS                     // { network: { label, color, bg }, cyber: ..., telecom, admin, language, professional, exam, vacation, sport, other }
UE_DEFINITIONS              // { 'UE4.1': { name, shortName, competence, ects, color }, ... }
SEMESTERS                   // { S1: { label, year, ues[] }, S2, S3, S4 }
PAST_UE_INFO                // { 'UE1.1': { shortName, competence, color }, ... }
BLOC_COMPETENCES            // [{ id, name, competence, color, ues[], description, parcours? }]
SUBJECTS                    // [{ code, name, domain, ueCoefs:{}, quota, type, parcours?, pole? }]
                            // + computed: coef (total), ue (main)

// Functions
calculateUEAverages(grades)              → { [ue]: { average, saeAverage, resourceAverage, subjects } }
calculateBlocValidation(sem, s4)         → [{ ...bc, average, status, ueData }]
getDomainInfo(domain)                    → { label, color, bg }
getSubjectByCode(code)                   → SUBJECTS.find(...)
classifyDomain(summary)                  → domain string
getMainUE(subject)                       → UE with highest coef
getTotalCoef(subject)                    → sum of all ueCoefs
```

---

## 🎨 Design System CSS (`src/index.css`)

### Variables CSS (`:root`)
```css
/* Backgrounds */
--bg-primary: #0f172a;    --bg-secondary: #1e293b;    --bg-tertiary: #334155;    --bg-hover: #2a3a50;

/* Text */
--text-primary: #f8fafc;    --text-secondary: #94a3b8;    --text-muted: #64748b;    --text-inverse: #0f172a;

/* Accent */
--accent-emerald: #10b981;    --accent-teal: #14b8a6;
--accent-gradient: linear-gradient(135deg, #10b981, #14b8a6);

/* Domain Colors */
--domain-network: #10b981;    --domain-cyber: #3b82f6;    --domain-telecom: #8b5cf6;
--domain-admin: #f59e0b;      --domain-language: #ef4444;   --domain-professional: #06b6d4;
--domain-exam: #ef4444;       --domain-vacation: #64748b;   --domain-sport: #22c55e;

/* Borders */
--border-subtle: rgba(255,255,255,0.06);    --border-light: rgba(255,255,255,0.1);
--border-accent: rgba(16,185,129,0.3);

/* Glass */
--glass-bg: rgba(30,41,59,0.7);    --glass-border: rgba(255,255,255,0.08);    --glass-blur: blur(12px);

/* Shadows */
--shadow-sm: 0 1px 3px rgba(0,0,0,0.3);    --shadow-md: 0 4px 12px rgba(0,0,0,0.3);
--shadow-lg: 0 8px 32px rgba(0,0,0,0.4);   --shadow-glow-emerald: 0 0 20px rgba(16,185,129,0.15);

/* Spacing */
--sidebar-width: 260px;    --sidebar-collapsed: 72px;    --content-padding: 28px;
--card-radius: 16px;        --card-radius-sm: 10px;

/* Transitions */
--transition-fast: 0.15s ease;    --transition-base: 0.25s ease;    --transition-slow: 0.4s ease;

/* Typography */
--font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
--font-size-xs: 0.75rem;    --font-size-sm: 0.8125rem;    --font-size-base: 0.9375rem;
--font-size-lg: 1.125rem;   --font-size-xl: 1.375rem;     --font-size-2xl: 1.75rem;
```

### Classes Utilitaires Globales
```
.card / .card-sm          → Glassmorphism card
.btn / .btn-primary / .btn-secondary / .btn-ghost / .btn-sm → Boutons
.tag / .tag-{domain}      → Tags colorés par domaine
.input / .select          → Inputs formulaire dark mode
.page-header / .page-title / .page-subtitle → En-tête de page
.segmented-control / .segment → Tabs/toggles
.modal-backdrop / .modal  → Dialog modal
.toast-container / .toast → Notifications
.empty-state              → État vide
.skeleton                 → Loading placeholder (shimmer)
.fade-in / .fade-in-up    → Animations d'entrée
```

### Responsive Breakpoints
```css
@media (max-width: 768px)  → Sidebar collapsed, padding réduit
@media (max-width: 480px)  → Sidebar masquée, padding minimal, padding-bottom pour nav mobile
```

### Google Fonts (dans `index.html`)
```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
```

---

## ⚙️ Configuration

### `vite.config.js`
```js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
    plugins: [react()],
    server: {
        port: 5173,
        open: true
    }
})
```

### `index.html`
```html
<!DOCTYPE html>
<html lang="fr">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>StudentWork — Le Compagnon Étudiant</title>
    <!-- Google Fonts Inter -->
    <link rel="preconnect" href="https://fonts.googleapis.com">
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
    <link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap" rel="stylesheet">
</head>
<body>
    <div id="root"></div>
    <script type="module" src="/src/main.jsx"></script>
</body>
</html>
```

---

## 🔑 Points Clés de Recréation

### Ce qui ne doit PAS être oublié

1. **Le fuseau horaire UTC+4** : Le parser ICS convertit les dates UTC en `Date.UTC()`, le navigateur affiche en local
2. **Le split d'événements** : Quand la description contient des horaires réels, l'événement est splitté en 2
3. **La fusion post-parse** : Les blocs consécutifs identiques sont fusionnés
4. **Le système 50/50** : Chaque UE = 50% Pôle SAÉ + 50% Pôle Ressources
5. **La hiérarchie des groupes** : TP1 voit TD1+CM, TP3 voit TD2+CM
6. **Les coefficients UE croisés** : Une matière peut contribuer à PLUSIEURS UEs avec des coefs différents
7. **L'onboarding conditionnel** : L'app ne montre les routes qu'après l'onboarding
8. **Le flag `pole: 'sae'`** : Distingue SAÉ/Stage/Portfolio des Ressources dans le calcul
9. **Les descriptions ADE** : Format spécifique avec `\\n` comme séparateur
10. **La regex des groupes** : `/^(TP|TD|CM|BUT)\d?\s*RT\d?$/i`
