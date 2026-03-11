# 🤖 AI Prompts — Recréer StudentWork de A à Z

> Prompts à copier-coller dans l'ordre pour recréer l'application.
> Chaque prompt s'appuie sur le résultat du précédent.
> Tous les détails métier et techniques sont inclus — pas besoin de fichier supplémentaire.

---

## 🏗️ Prompt 1 — Scaffolding Projet + Design System

```
Crée un projet Vite + React pour une app étudiant nommée "StudentWork".

Tech stack :
- Vite 6 + React 19
- react-router-dom v7
- lucide-react (icônes)
- ical.js (npm - parsing ICS)
- Vanilla CSS avec CSS Custom Properties (PAS de Tailwind)

Structure :
/src
  /components      — Sidebar, Toast
  /pages           — Dashboard, Planning, Notes, Travaux, Ressources, Settings, Welcome
  /utils           — icsParser.js, groupHierarchy.js, layout.js, storage.js
  /data            — subjects.js
  App.jsx          — App principale avec router + onboarding conditionnel
  main.jsx         — Point d'entrée
  index.css        — Design system global

Crée le Design System Dark Mode dans index.css :
- Variables CSS :
  --bg-primary: #0f172a (navy profond)
  --bg-secondary: #1e293b (slate)
  --bg-tertiary: #334155
  --bg-hover: #2a3a50
  --text-primary: #f8fafc, --text-secondary: #94a3b8, --text-muted: #64748b
  --accent-emerald: #10b981, --accent-teal: #14b8a6
  --accent-gradient: linear-gradient(135deg, #10b981, #14b8a6)
- Domain colors :
  --domain-network: #10b981, --domain-cyber: #3b82f6, --domain-telecom: #8b5cf6,
  --domain-admin: #f59e0b, --domain-language: #ef4444, --domain-professional: #06b6d4,
  --domain-exam: #ef4444, --domain-vacation: #64748b, --domain-sport: #22c55e
- Glassmorphism : glass-bg rgba(30,41,59,0.7), glass-border rgba(255,255,255,0.08), blur(12px)
- border-radius cartes : 16px, petits : 10px
- Font : Inter de Google Fonts (400, 600, 700)
- Transitions : fast 0.15s, base 0.25s, slow 0.4s ease
- Animations : fadeIn, fadeInUp, scaleIn, slideInRight, shimmer
- Sidebar : 260px, collapsible à 72px
- Composants CSS globaux :
  .card (glassmorphism), .btn (primary/secondary/ghost/sm), .tag-{domain},
  .input, .select, .modal-backdrop + .modal, .toast-container + .toast,
  .empty-state, .skeleton, .segmented-control + .segment

Crée la Sidebar (src/components/Sidebar.jsx + Sidebar.css) :
- 6 liens de navigation avec NavLink de react-router-dom :
  / → Home → "Tableau de Bord"
  /planning → Calendar → "Planning"
  /notes → BarChart3 → "Notes"
  /travaux → CheckSquare → "Travaux"
  /ressources → BookOpen → "Ressources"
  /settings → Settings → "Paramètres"
- Header : GraduationCap + "StudentWork"
- Footer : "v1.0 — BUT RT2 S4"
- Collapsible avec toggle ChevronLeft/ChevronRight
- Item actif : bordure émeraude gauche + fond subtil

Crée le Toast Provider (src/components/Toast.jsx) :
- Context React avec addToast(message, type='success', duration=3500)
- Types : success (CheckCircle), error (XCircle), info (Info)
- Position fixed bottom-right, animation slideInRight, auto-dismiss

Crée App.jsx :
- Onboarding conditionnel : vérifie getPreferences().onboarded
  - Si non → affiche <Welcome onComplete={...}>
  - Si oui → <BrowserRouter><Sidebar /><Routes>...<Route path="*" → Navigate to="/" /></Routes></BrowserRouter>
- Wrappé dans <ToastProvider>

index.html : lang="fr", Google Fonts Inter, titre "StudentWork — Le Compagnon Étudiant"
vite.config.js : port 5173, open: true

Responsive :
- @media (max-width: 768px) → sidebar collapsed, padding réduit
- @media (max-width: 480px) → sidebar masquée, padding minimal

Tout le texte est en français.
```

---

## 📦 Prompt 2 — Data Layer (Storage + Subjects)

```
Dans mon app StudentWork (Vite+React), crée la couche données.

=== src/utils/storage.js ===
Clés localStorage :
  sw_events, sw_grades, sw_tasks, sw_notes, sw_preferences, sw_import_meta, sw_semester_grades

Helper interne safeGet(key, fallback) et safeSet(key, value) avec try/catch JSON.parse/stringify.

Fonctions exportées :
// Events
saveEvents(events)       → sauve events + metadata { count, importedAt }
getEvents()              → restaure les Date objects (startTime, endTime)
getImportMeta()

// Grades
saveGrades(grades), getGrades()
addGrade(grade)          → auto-génère id "grade-{timestamp}-{random6}", createdAt
deleteGrade(id)

// Tasks
saveTasks(tasks), getTasks()
addTask(task)            → auto-génère id "task-{timestamp}-{random6}", createdAt, completedAt: null
updateTask(id, updates)
deleteTask(id)

// Notes
saveNotes(notes), getNotes() → Object { [subjectCode]: { content, lastEdited } }
saveSubjectNote(subjectCode, content) → auto-set lastEdited

// Semester Grades (moyennes UE des semestres passés)
getSemesterGrades() → { 'S1': { 'UE1.1': 12.5 }, ... }
saveSemesterGrades(semesterGrades)
saveSemesterUEGrade(semester, ueKey, average) → delete si null, sinon parseFloat

// Preferences
savePreferences(prefs)
getPreferences() → defaults { groupFilter:'', theme:'dark', calendarStartHour:8, firstDayOfWeek:1, compactMode:false }

// Data Management
exportAllData() → { events, grades, tasks, notes, preferences, importMeta, semesterGrades, exportedAt }
importAllData(data)
clearAllData() → supprime toutes les clés
getStorageSize() → somme des tailles UTF-16 (× 2)

=== src/data/subjects.js ===
Ceci contient TOUTES les données métier du BUT RT2 S4 Parcours CYBER FI.
(Voir AppGuide.md pour les tableaux complets de matières, coefficients, UE, etc.)

Exports :
- DOMAINS : 10 domaines avec label, color, bg
  { network, cyber, telecom, admin, language, professional, exam, vacation, sport, other }
- UE_DEFINITIONS : 5 UEs (UE4.1 à UE4.5) avec nom, shortName, competence, ects, color, parcours?
- SEMESTERS : S1→S4 avec label, year, ues[]
- PAST_UE_INFO : infos minimales pour UE1.1 → UE4.5
- BLOC_COMPETENCES : 5 blocs (BC1→BC5) avec ues contributices
- SUBJECTS : 15 matières avec code, name, domain, ueCoefs:{UE:coef}, quota, type(ressource/sae/stage/portfolio), parcours?, pole?
  (voir README.md ou AppGuide.md pour la liste complète)
- calculateBlocValidation(semGrades, s4UEAverages) → validation des blocs de compétences
- calculateUEAverages(grades) → moyennes UE avec système 50/50 (pôle SAÉ + pôle Ressources)
- getDomainInfo, getSubjectByCode, classifyDomain, getMainUE, getTotalCoef

Le calcul des moyennes UE suit le BUT:
  UE average = (pôle SAÉ weighted avg + pôle Ressources weighted avg) / 2
  Chaque pôle = Σ(moy_matière × coef_ue_de_la_matière) / Σ(coefs)
  Pôle SAÉ = matières avec pole:'sae' (SAÉ, Stage, Portfolio)
  Pôle Ressources = les autres
```

---

## 📅 Prompt 3 — Parser ICS + Groupe Hierarchy + Layout

```
Dans mon app StudentWork, crée les utilitaires de parsing et d'affichage.

=== src/utils/icsParser.js ===
Import { classifyDomain } from '../data/subjects'

parseICSFile(fileContent) → Event[] :
1. Unfold RFC 5545 : replace /\r?\n[ \t]/g → ''
2. Split lignes, boucle BEGIN:VEVENT → END:VEVENT
3. Pour chaque event brut : processEvent(raw) qui peut retourner un event OU un array (split)
4. Fusion post-parse : trier par startTime, fusionner les événements consécutifs identiques :
   - Même courseCode, courseName, location, professor, groups (exact sorted join)
   - Même jour, gap ≤ 15 minutes → étendre endTime

processEvent(raw) :
- Parse DESCRIPTION (unescape \\n → \n, \\\\ → \\)
- Parse LOCATION (unescape \\, → ", ")
- parseDescription(desc) → { professor, groups[], isDistanciel, descriptionControle, realSchedule }
  * Parcourir les lignes, skip "(Exporté..."
  * Détecter "distanciel", "CONTROLE"/"EXAMEN"/"EVALUATION"
  * Regex horaires réels : /(\d{1,2})h(\d{0,2})\s*[àa]\s*(\d{1,2})h(\d{0,2})\s*et\s*(\d{1,2})h(\d{0,2})\s*[àa]\s*(\d{1,2})h(\d{0,2})/i → realSchedule (2 slots)
  * Regex groupes : /^(TP|TD|CM|BUT)\d?\s*RT\d?$/i → push to groups
  * Reste = noms profs (ALL CAPS avec accents, contient un espace)
- detectEventType(summary, description, groups) :
  * Priorité : VACANCE→SPORT→PORTFOLIO→CONTROLE→SAÉ→TP→TD→CM→CM (default)
  * SAÉ sous-types : SAE_ENCADRE, SAE_AUTONOMIE, SAE
- classifyDomain(summary) : voir subjects.js
- extractCourseCode(summary) : regex /(SAÉ|SAE)\s*\d+\.\w+\.\d+|R\d+\.\w+\.\d+|R\d+\.\d+/
  + cas spéciaux PORTFOLIO, VACANCES, SPORT
- extractCourseName(summary, code) : summary après le code
- parseICSDate(dateStr) : format 20260210T040000Z → Date.UTC() (ADE exporte UTC, affichage local UTC+4 Réunion)
- Si realSchedule : retourner ARRAY de 2 events avec ID suffixé "-split0", "-split1", horaires corrigés
- Sinon : retourner 1 event

isControle = description controle OU summary contient CONTROLE/EXAMEN/EVALUATION/DS

Extracteurs complémentaires (exportés) :
- extractProfessors(events) → [{ name, subjects[], rooms[] }] sorted by name
- extractRooms(events) → [{ name, count, subjects[] }] sorted by count desc
- extractGroups(events) → string[] sorted (groupes uniques)

=== src/utils/groupHierarchy.js ===
Structure groupes BUT RT2 :
  BUT RT2 → TD1(TP1,TP2), TD2(TP3,TP4)
  tdNum = Math.ceil(tpNum / 2)
  TD vers child TPs : firstTP = (tdNum-1)*2 + 1, secondTP = firstTP + 1

getVisibleGroups(userGroup) → string[] :
  Parse TP/TD number, compute hierarchy, add CM variants

normalizeGroup(g) → trim + toUpperCase + collapse spaces

isEventVisible(eventGroups, userGroup) → boolean :
  No filter / no groups on event → true
  BUT/CM level → true (whole promo)
  Sinon → check intersection with visible groups

=== src/utils/layout.js ===
calculateEventColumns(events) → EventWithColumn[] :
  1. Sort by startTime, then by duration desc
  2. Group into collision clusters (events that overlap transitively)
  3. For each cluster: greedy column assignment (first-fit)
  4. Return events with colIndex and totalCols
```

---

## 🏠 Prompt 4 — Page Welcome (Onboarding)

```
Dans mon app StudentWork, crée la page d'onboarding (src/pages/Welcome.jsx + Welcome.css).

Composant Welcome({ onComplete }) :
- 3 étapes (state step) avec dots de progression
- Step 1 : Input "Numéro Étudiant" (texte, validation ≥ 3 chars), bouton "Commencer"
- Step 2 : Grille de 7 BUT IUT (RT, INFO, MMI, GEII, GCCD, MT2E, STID), sélection via cards cliquables, bouton "Continuer"
- Step 3 : 3 options verticales (BUT1 disabled "Bientôt disponible", BUT2 actif, BUT3 disabled), bouton "Terminer la configuration"
- À la fin : sauvegarder preferences avec formData + onboarded:true, appeler onComplete()
- Design : Carte centrée en glassmorphism, logo GraduationCap, step dots animés
- Animation fade-in sur chaque step-content
```

---

## 📅 Prompt 5 — Page Planning (Calendrier)

```
Dans mon app StudentWork, crée la page Planning (src/pages/Planning.jsx + Planning.css).

Constantes :
DAYS = ['LUNDI', 'MARDI', ..., 'SAMEDI']
HOURS = [8, 9, ..., 18]

Header :
- "Planning" title
- Bouton import .ics → FileReader → parseICSFile() → saveEvents() → extractGroups() → toast
- Dropdown filtre groupe (extractGroups du ICS + option "BUT RT2" pour tout voir)
  → sauvegarder dans preferences.groupFilter
- Navigation semaine : ← | "Semaine du X au Y Mois" | → | Bouton "Aujourd'hui"

Grille :
- Y-axis : heures 8h-18h, labels chaque heure
- X-axis : LUNDI à SAMEDI, chaque jour = colonne
- Colonne du jour courant : fond émeraude subtil (classe 'today')
- Ligne rouge horizontale pour l'heure actuelle

Événements :
- Filtrés par groupe : isEventVisible(evt.groups, groupFilter)
- Regroupés par jour
- Passés à calculateEventColumns() pour les colonnes
- Positionnement : top = (startHour - 8) * hauteurHeure, height = durée en heures * hauteurHeure
- Largeur : 100% / totalCols, left : colIndex * largeur
- Style :
  - Background : couleur domaine à 0.12 opacité
  - Border-left : 3px solid couleur domaine
  - Badge type (TP/TD/CM/SAÉ) en bas de la carte
  - Icône AlertTriangle + rouge pour CONTROLE
  - Icône Wifi pour distanciel
- Contenu : code cours (bold) + nom + MapPin salle + Clock horaire + User prof

Empty state : icône Calendar + "Importez votre emploi du temps ADE"
```

---

## 🏠 Prompt 6 — Page Dashboard

```
Dans mon app StudentWork, crée le Dashboard (src/pages/Dashboard.jsx + Dashboard.css).

Widgets avec animation fadeInUp décalée :

1. Widget "Prochain Cours" (full width, en haut) :
   - Trouver le cours en cours (start ≤ now ≤ end) ou le prochain (start > now)
   - En cours : "En cours !" + dot vert pulsant + infos complètes
   - À venir : compte à rebours "Dans Xh Xmin" + infos
   - Aucun cours restant : "Pas de cours restant 🎉" + montre le 1er cours du lendemain
   - Bordure gauche = couleur domaine
   - Infos : code, nom complet, salle, prof, horaires

2. Widget "Aujourd'hui" (timeline verticale) :
   - Cours du jour filtrés par groupe
   - Format : "HH:MM • Nom du cours • Salle"
   - Passé → opacité réduite, Actuel → bordure émeraude, À venir → normal
   - "Jour libre" si aucun cours

3. 4 Stats Cards (grille) :
   - 📊 Moyenne Générale (ou "--") — couleur selon valeur
   - ✅ Tâches en cours (compteur todo + in_progress)
   - 📅 Heures cette semaine (total heures de cours)
   - ⚠️ Prochain examen (nom + date ou "Aucun prévu")

4. Widget "Travaux à Rendre" :
   - 5 prochaines tâches (todo/in_progress triées par dueDate)
   - Tag matière + titre + jours restants (vert/orange/rouge)

5. Widget "Résumé Semaine" :
   - Barres horizontales heures par domaine cette semaine
   - Couleurs domaine

Données : getEvents(), getTasks(), getGrades(), getPreferences()
Filtrage : isEventVisible(evt.groups, prefs.groupFilter)
Rafraîchissement : toutes les 60 secondes pour le compte à rebours
```

---

## 📊 Prompt 7 — Page Notes (Suivi des Notes)

```
Dans mon app StudentWork, crée la page Notes (src/pages/Notes.jsx + Notes.css).
C'est le composant le plus complexe (~600 lignes).

Header :
- "Mes Notes" + moyenne générale en grand avec gradient
- Bouton "Ajouter une note" → ouvre modal

UE Cards (5 cartes UE4.1 à UE4.5) :
- Moyenne avec couleur adaptative (≥14 vert foncé, ≥10 vert, ≥8 orange, <8 rouge)
- Pôle SAÉ et Pôle Ressources affichés séparément
- ECTS + shortName
- Expandable : détail des matières contributrices avec leurs coefs

Blocs de Compétences (section dépliable) :
- BC1 à BC5 avec statut (validated/at-risk/critical/no-data)
- UEs contributrices avec moyenne par semestre
- Barre colorée selon statut

Moyennes Semestres Passés (section dépliable) :
- S1, S2, S3 : inputs pour entrer les moyennes UE manuellement
- saveSemesterUEGrade() à chaque changement

Accordéon Matières :
- Groupées par type (tronc commun, parcours, SAÉ/Stage/Portfolio)
- Chaque matière : code, nom, tag domaine, moyenne, nombre de notes
- Expanded : liste des notes (date, description, note/20, coef) + bouton supprimer
- Barre de recherche par nom ou code

SubjectPicker : dropdown custom groupé par type, readable en dark mode
  Sections : "Ressources — Tronc commun", "Ressources — Parcours CYBER", etc.

Modal Ajout Note :
- SubjectPicker (dropdown matière)
- Note /20 (number, step 0.5, 0-20)
- Coefficient (number, default 1)
- Description (text)
- Date (date, default today)
- Validation + addGrade() + toast

Calcul : calculateUEAverages(grades) pour les moyennes UE
         calculateBlocValidation(semesterGrades, s4UEAverages) pour les BCs
```

---

## ✅ Prompt 8 — Page Travaux (Kanban)

```
Dans mon app StudentWork, crée la page Travaux (src/pages/Travaux.jsx + Travaux.css).

Kanban 3 colonnes :
- "À Faire" (todo), "En Cours" (in_progress), "Terminé" (done)

Priorités :
- basse (vert), moyenne (jaune), haute (violet), urgente (rouge)

Carte de tâche :
- Tag matière (pill colorée par domaine via getDomainInfo)
- Titre bold
- Due date + badge jours restants (vert >3j, orange 1-3j, rouge overdue)
- Priority badge
- Dropdown changement de status → updateTask(id, { status, completedAt })
- Bouton supprimer → deleteTask(id)

Bouton "Nouvelle tâche" → modal :
- Subject selector (dropdown des SUBJECTS)
- Titre (input)
- Description (textarea)
- Due date (date picker)
- Priority selector (4 options visuelles)
- Bouton "Créer" → addTask() → toast

Compteur par colonne dans le header
```

---

## 📚 Prompt 9 — Page Ressources

```
Dans mon app StudentWork, crée la page Ressources (src/pages/Ressources.jsx + Ressources.css).

Interface avec 3 onglets (segmented control) :

Tab 1 — "Matières" :
- Grille de cartes, une par matière (SUBJECTS[])
- Header coloré par domaine : code + nom
- Barre de progression : heures perso (cours TP de votre groupe via isEventVisible) vs quota semestre
- Coef total affiché
- Textarea pour notes de cours — sauvegarde auto (useRef timer debounce 500ms) → saveSubjectNote()
- Timestamp dernière édition

Tab 2 — "Professeurs" :
- extractProfessors(events) → liste
- Barre de recherche
- Chaque prof : nom, matières en tags colorés (getDomainInfo), salles habituelles

Tab 3 — "Salles" :
- extractRooms(events) → liste triée par count desc
- Chaque salle : nom, nombre de cours, matières en tags
```

---

## ⚙️ Prompt 10 — Page Settings + Polish Final

```
Dans mon app StudentWork, crée la page Settings (src/pages/Settings.jsx + Settings.css) et polish l'app.

Settings :
1. Section "Calendrier" :
   - Zone drag-and-drop + bouton pour fichier .ics
   - Si déjà importé : statut "X événements importés le ..." + bouton "Réimporter"
   - Dropdown groupe filter → sauvé dans preferences

2. Section "Données" :
   - Export JSON : exportAllData() → créer blob → download
   - Import JSON : input file → JSON.parse → importAllData() → reload
   - Effacer tout : bouton rouge + modal confirmation "Êtes-vous sûr ?" → clearAllData() → reload
   - Indicateur taille : getStorageSize() formaté en KB/MB

3. Section "À Propos" :
   - Version 1.0
   - "Conçu avec ❤️ pour les étudiants BUT RT"

Polish global :
- Toutes les pages ont un state vide avec icône + message + CTA
- Skeleton loaders pour les données async
- Animations fadeInUp décalées par nth-child
- Meta description et titre corrects
```

---

## 🎯 Bonus — Améliorations Futures

### Notifications Navigateur
```
Ajouter un système de notification à StudentWork :
- Notifications navigateur pour cours dans 15 minutes
- Badge compteur sur la sidebar pour deadlines proches
- Toast au chargement : "Vous avez X cours aujourd'hui"
- Toggle "Ne pas déranger" dans Settings
```

### Analytics
```
Ajouter une page analytics à StudentWork :
- Courbe d'évolution des notes dans le temps
- Heatmap de présence (calendrier)
- Radar chart des moyennes par domaine
- "Meilleure matière" / "À améliorer"
- Barre de progression du semestre
```

### PWA & Offline
```
Faire de StudentWork une PWA :
- Service worker pour le offline
- manifest.json avec icônes
- Installable sur mobile
- Cache du shell de l'app
- Indicateur offline
```

### Thème Clair
```
Ajouter le Light Mode à StudentWork :
- Variables CSS alternatives dans :root[data-theme="light"]
- Toggle dans Settings
- Persistence dans preferences.theme
```
