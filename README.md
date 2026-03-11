# StudentWorkApp
# 🎓 StudentWork — Le Compagnon Ultime BUT RT2

> Une application web premium, conçue pour un étudiant en BUT RT2 (Réseaux & Télécommunications) — Parcours **CYBER**, **Formation Initiale**.
> Gère les horaires (import ADE/ICS), les notes avec coefficients officiels, les travaux en Kanban et les ressources — **Rapidement et Sans fioritures.**
> Hébergé à **La Réunion (UTC+4)** — fuseau horaire pris en compte dans le parser ICS.

---

## 🌟 Pourquoi StudentWork ?

L'application transforme la charge cognitive de la vie universitaire en un centre de commande fluide. Importez votre calendrier ADE, suivez vos moyennes par UE, et voyez vos prochaines échéances en un coup d'œil, le tout dans une interface **Dark Mode** optimisée pour la vitesse.

**Pas de backend, pas de compte, pas de cloud** : vos données restent dans le `localStorage` de votre navigateur.

---

## 📋 Fonctionnalités Implémentées

### 1. 🚀 Onboarding (Welcome)
- **Écran d'accueil** en 3 étapes au premier lancement :
    1. Numéro étudiant
    2. Domaine d'étude (RT, INFO, MMI, GEII, GCCD, MT2E, STID)
    3. Année d'étude (BUT 1 / **BUT 2** / BUT 3) — seul BUT 2 est activé
- Les préférences sont stockées en `localStorage` (flag `onboarded`)
- L'onboarding n'apparaît qu'une seule fois

### 2. 📅 Planning Intelligent (Calendrier)
- **Import ICS** : Importez votre fichier `.ics` directement depuis ADE (aussi disponible dans Settings)
- **Vue hebdomadaire** : Grille du lundi au samedi, 8h–18h
- **Coloration par Domaine** :
    - 🟢 **Réseaux** (R4.ROM, R4.04, R3.IOM, SAÉ ROM) → Vert Émeraude `#10b981`
    - 🔵 **Cybersécurité** (R4.01, R4.CYBER, SAÉ CYBER) → Bleu Électrique `#3b82f6`
    - 🟣 **Télécom/Physique** (R4.02, R4.03) → Violet `#8b5cf6`
    - 🟠 **Admin/DevOps** (R4.05, R4.ROM.09) → Orange `#f59e0b`
    - 🔴 **Langues** (R4.06, R4.07) → Rouge Coral `#ef4444`
    - 🩵 **Professionnel** (R4.08, PORTFOLIO) → Cyan `#06b6d4`
    - ⬜ **Vacances** → Gris sourd `#64748b`
    - 💚 **Sport** → Vert `#22c55e`
- **Filtrage Hiérarchique** : Dropdown par groupe (TP1/TP2/TP3/TP4, TD1/TD2, BUT RT2). Les groupes sont extraits automatiquement du fichier ICS.
- **Hiérarchie des groupes** : Un étudiant TP1 voit les cours TP1 + TD1 + BUT/CM. Un étudiant TD2 voit TD2 + TP3 + TP4 + BUT/CM.
- **Affichage Superposé** : Les cours qui se chevauchent s'affichent côte à côte (algorithme de colonnes)
- **Détails sur chaque bloc** : Code du cours (bold), Nom complet, Salle (icône MapPin), Horaire (icône Clock), Professeur (icône User), Type (badge TP/TD/CM/SAÉ)
- **Navigation** : ← Semaine précédente | "Semaine du 10 au 14 Mars" | Semaine suivante → | Bouton "Aujourd'hui"
- **Marqueur jour courant** : Colonne du jour en surbrillance émeraude
- **Ligne de temps actuel** : Ligne rouge horizontale indiquant l'heure courante
- **Correction Horaire ADE** : Quand la description contient des horaires réels (ex: "11h à 11h50 et 13h20 à 15h10"), le parser **split l'événement** en deux blocs séparés avec les bons horaires. Ceci gère les cas où ADE fusionne artificiellement le matin et l'après-midi.
- **Fusion Intelligente** : Les blocs consécutifs identiques (même code, même salle, même prof, même groupes, gap < 15 min) sont fusionnés en un seul bloc.

### 3. 🏠 Tableau de Bord (Dashboard)
- **Widget "Prochain Cours"** : Carte proéminente avec nom, code, salle, prof, horaire et **compte à rebours en temps réel** ("Dans 2h 34min" ou "En cours !" avec point vert pulsant). Fallback sur le prochain jour si fini.
- **Widget "Aujourd'hui"** : Timeline verticale des cours du jour, les cours passés sont grisés, le cours actuel est en surbrillance émeraude.
- **4 Stats Rapides** : Moyenne Générale, Tâches en cours, Heures cours cette semaine, Prochain examen.
- **Widget "Travaux à Rendre"** : 5 prochaines échéances avec indicateur d'urgence.
- **Résumé Semaine** : Barres horizontales d'heures par domaine.
- **Animations** : Animation d'entrée fade-in-up décalée sur tous les widgets.

### 4. 📊 Suivi des Notes (Notes)
- **Moyenne Générale** affichée en grand avec gradient.
- **Vue par UE** : 5 cartes UE (UE4.1 à UE4.5) avec :
    - Moyenne UE
    - Pôle SAÉ et Pôle Ressources affichés séparément (système 50/50 du BUT)
    - ECTS crédits
    - Code couleur selon seuil (≥14 vert, ≥10 jaune, ≥8 orange, <8 rouge)
- **Système de notation officiel BUT** :
    - Chaque UE = 50% Pôle SAÉ + 50% Pôle Ressources
    - Moyenne par matière = notes pondérées par coefficient d'évaluation
    - Injection dans chaque UE via les coefficients officiels du PDF
- **Accordéon par matière** : Code, nom, domaine, moyenne, nombre de notes
- **Ajout de note** via modal : Note /20, Coefficient, Description, Date, Sélecteur de matière
- **Suppression de note** avec confirmation
- **Blocs de Compétences** (BC1–BC5) :
    - Calcul de moyenne inter-semestres pour validation
    - BC validé si moyenne ≥ 10
    - Statuts : validé (vert), à risque (orange), critique (rouge), pas de données (gris)
- **Moyennes semestres passés** : Section pliable pour entrer les moyennes UE des S1, S2, S3
- **Recherche** de matière par nom ou code

### 5. ✅ Gestion des Travaux (Kanban)
- **3 colonnes** : "À Faire" → "En Cours" → "Terminé"
- **Cartes de tâches** : Tag matière (couleur domaine), titre, date d'échéance, priorité
- **4 niveaux de priorité** : Basse (vert), Moyenne (jaune), Haute (orange), Urgente (rouge)
- **Indicateur d'échéance** : Jours restants, couleur selon urgence
- **Changement de statut** via dropdown sur chaque carte
- **Suppression** de tâche
- **Création** via modal : Matière, Titre, Description, Date, Priorité

### 6. 📝 Ressources & Notes
- **Onglet "Notes de Cours"** : Grille de cartes par matière, éditeur texte avec sauvegarde auto (debounce 500ms), timestamp dernière édition
- **Onglet "Annuaire"** :
    - **Professeurs** : Liste searchable, auto-extrait du ICS, matières enseignées en tags colorés, salles
    - **Salles** : Liste des salles uniques, nombre de cours par salle, matières associées
- **Suivi heures par matière** : Barres de progression heures suivies (perso selon votre TP) vs quota officiel du semestre

### 7. ⚙️ Paramètres (Settings)
- **Calendrier** : Import/Réimport ICS avec drag-and-drop, statut d'import, sélecteur de groupe
- **Données** : Export JSON, Import JSON, Suppression totale (avec confirmation), indicateur d'utilisation localStorage
- **À Propos** : Version, crédits

### 8. 🔔 Système de Toast
- Notifications en bas à droite : succès (vert), erreur (rouge), info (bleu)
- Auto-dismiss après 3.5s
- Icônes Lucide

---

## 🧠 Parser ICS — Fonctionnement Détaillé

Le parser (`src/utils/icsParser.js`) gère les fichiers ICS exportés depuis ADE avec plusieurs couches d'intelligence :

### Pipeline de Parsing

1. **Dépliage RFC 5545** : Les lignes commençant par un espace/tab sont des continuations → concaténées.
2. **Extraction VEVENT** : Boucle sur les paires `BEGIN:VEVENT` / `END:VEVENT`, extrait les champs clés (SUMMARY, DESCRIPTION, LOCATION, DTSTART, DTEND, UID).
3. **Processeur d'événement** (`processEvent`) :
    - Parse la description pour extraire prof, groupes, flag distanciel, flag contrôle, horaires réels
    - Détecte le type (TP/TD/CM/SAÉ/CONTROLE/SPORT/VACANCES/PORTFOLIO)
    - Classifie le domaine via `classifyDomain()`
    - Extrait le code cours (regex SAÉ + R + numéros)
    - Extrait le nom du cours (ce qui reste après le code)

4. **Split d'événements** : Si la description contient des horaires réels (format `11h à 11h50 et 13h20 à 15h10`), l'événement est **split en deux événements** avec les bons horaires. Cela gère les cas où ADE affiche un seul bloc 11h30-14h30 mais l'étudiant a cours de 11h à 12h puis de 13h15 à 15h15.

5. **Fusion Automatique** : Après parsing, les événements consécutifs identiques (même code, même salle, même prof, même groupes, même jour, gap ≤ 15 min) sont fusionnés en un seul bloc avec l'heure de fin étendue.

### Description ADE — Format Parse

La description ADE a ce format typique :
```
\n\n
TP3 RT2
DUVAL Laurent
(Exporté le:10/03/2026 07:22)
```
Ou avec flag contrôle :
```
\n
CONTROLE
TD1 RT2
FAUCON Jean-Pierre
(Exporté le:...)
```
Ou avec horaires réels :
```
\n
11h00 à 12h00 et 13h15 à 15h15
TP1 RT2
MURAD Nour
(Exporté le:...)
```

### Parsing des dates (Fuseau horaire)
- Les dates ICS sont en format `20260210T040000Z` (UTC)
- Le parser utilise `Date.UTC()` pour créer l'objet Date
- Le navigateur affiche ensuite en heure locale (Réunion = UTC+4)

---

## 📊 Système de Notes — Détail du Calcul

### Structure de notation BUT RT2 S4 (Parcours CYBER FI)

Chaque UE est composée de deux pôles (source: `MATIERE&COEF_BUT_RT1-2-3_FI-FA.pdf` page 4 CYBER FI) :

| UE | Nom | ECTS | Pôle SAÉ (50 pts) | Pôle Ressources (50 pts) |
|----|-----|------|--------------------|--------------------------|
| UE4.1 | Administrer | 5 | SAÉ CYBER(23) + Stage(23) + Portfolio(4) | R4.01(8) + R4.06(4) + R4.07(3) + R4.08(1) + R3.IOM.16(2) |
| UE4.2 | Connecter | 8 | SAÉ CYBER(23) + Stage(23) + Portfolio(4) | R4.01(8) + R4.02(11) + R4.03(14) + R4.04(15) + R4.06(2) + R4.07(3) + R4.08(1) + R3.IOM.16(2) |
| UE4.3 | Propulser | 5 | SAÉ CYBER(21) + Stage(25) + Portfolio(4) | R4.05(14) + R4.06(2) + R4.07(3) + R4.08(1) |
| UE4.4 | Sécuriser (CYBER) | 9 | SAÉ CYBER(46) + Stage(12) + Portfolio(4) | R4.CYBER.09(8) + R4.CYBER.10(8) + R4.CYBER.11(8) + R4.08(1) |
| UE4.5 | Surveiller (CYBER) | 3 | SAÉ CYBER(15) + Stage(12) + Portfolio(4) | R4.CYBER.09(2) + R4.CYBER.11(4) + R4.08(1) |

### Algorithme de calcul

```
1. Pour chaque matière : moyenne = Σ(note × coef_eval) / Σ(coef_eval)
2. Pour chaque UE, Pôle Ressources : moyenne_res = Σ(moy_matière × coef_ue) / Σ(coef_ue)
3. Pour chaque UE, Pôle SAÉ : moyenne_sae = Σ(moy_sae × coef_ue) / Σ(coef_ue)
4. Moyenne UE = (moyenne_sae + moyenne_res) / 2
```

### Blocs de Compétences (validation diplôme)

| Bloc | Compétence | UEs contributrices |
|------|------------|-------------------|
| BC1 | Administrer | UE1.1, UE2.1, UE3.1, UE4.1 |
| BC2 | Connecter | UE1.2, UE2.2, UE3.2, UE4.2 |
| BC3 | Propulser | UE1.3, UE2.3, UE3.3, UE4.3 |
| BC4 | Sécuriser (CYBER) | UE3.4, UE4.4 |
| BC5 | Surveiller (CYBER) | UE3.5, UE4.5 |

Un BC est validé si la moyenne des UEs contributrices ≥ 10.

---

## 🗺 Hiérarchie des Groupes

```
BUT RT2 (toute la promo — CM)
├── TD1 RT2 (demi-promo — TD)
│   ├── TP1 RT2 (quart de promo — TP)
│   └── TP2 RT2
└── TD2 RT2 (demi-promo — TD)
    ├── TP3 RT2
    └── TP4 RT2
```

**Règles de visibilité** (`src/utils/groupHierarchy.js`) :
- **TP1** → voit TP1 + TD1 + BUT/CM
- **TD2** → voit TD2 + TP3 + TP4 + BUT/CM
- **BUT/CM** → voit TOUT
- **Événement sans groupe** → visible par TOUS

---

## 🗂 Matières du Semestre 4

### Ressources Tronc Commun
| Code | Matière | Domaine | Quota h | Coefs UE |
|------|---------|---------|---------|----------|
| R4.01 | Infrastructures de Sécurité | Cyber | 48h | UE4.1(8) UE4.2(8) |
| R4.02 | Transmissions Avancées | Télécom | 36h | UE4.2(11) |
| R4.03 | Physique des Télécoms | Télécom | 42h | UE4.2(14) |
| R4.04 | Réseaux Cellulaires et Mobilité | Réseaux | 40h | UE4.2(15) |
| R4.05 | Automatisation des Tâches d'Administration | Admin | 44h | UE4.3(14) |
| R4.06 | Anglais Professionnel 2 | Langues | 30h | UE4.1(4) UE4.2(2) UE4.3(2) |
| R4.07 | Expression-Culture-Communication | Langues | 24h | UE4.1(3) UE4.2(3) UE4.3(3) |
| R4.08 | Projet Personnel et Professionnel | Pro | 15h | UE4.1-5(1 chaque) |

### Ressources Parcours CYBER
| Code | Matière | Domaine | Quota h | Coefs UE |
|------|---------|---------|---------|----------|
| R4.CYBER.09 | Sécurité des Réseaux LAN | Cyber | 40h | UE4.4(8) UE4.5(2) |
| R4.CYBER.10 | Cryptographie | Cyber | 36h | UE4.4(8) |
| R4.CYBER.11 | Sécurisation de Services Réseaux | Cyber | 32h | UE4.4(8) UE4.5(4) |

### Ressource Hors Parcours
| Code | Matière | Domaine | Quota h | Coefs UE |
|------|---------|---------|---------|----------|
| R3.IOM.16 | Introduction à l'Internet des Objets | Réseaux | 24h | UE4.1(2) UE4.2(2) |

### SAÉ / Stage / Portfolio (Pôle SAÉ)
| Code | Matière | Domaine | Quota h | Coefs UE |
|------|---------|---------|---------|----------|
| SAÉ 4.CYBER.01 | Sécuriser un Système d'Information | Cyber | 60h | UE4.1(23) UE4.2(23) UE4.3(21) UE4.4(46) UE4.5(15) |
| STAGE | Stage S4 | Pro | — | UE4.1(23) UE4.2(23) UE4.3(25) UE4.4(12) UE4.5(12) |
| PORTFOLIO | Portfolio S4 | Pro | 20h | UE4.1-5(4 chaque) |

---

## 👨‍🏫 Professeurs Identifiés (ICS)

| Nom | Matières |
|-----|----------|
| FAUCON Jean-Pierre | R4.02, R4.03 |
| BA Abdoulaye | R4.05 |
| CATHERINE Romain | R4.01 |
| HOAREAU Mathieu | R4.01 |
| HOAREAU Cedric | R4.08, Portfolio |
| MURAD Nour | R4.04, R3.IOM.16 |
| DUVAL Laurent | R4.CYBER.09, R4.CYBER.10, SAÉ CYBER |
| JONES David | R4.06 |
| VITRY Manuella | R4.06 |
| ETHEVE Joelle | R4.07 |
| SAUTRON Luciano | R4.ROM.09, R4.ROM.10 |
| FIARDA Guillaume | SAÉ 4.ROM.01 |
| ROBERT Cyril | R4.CYBER.11 |
| GUEGAN Bruno | R4.05 |
| LAMARDELLE Cedrick | R4.03 |
| SITAL DAHONE Aloïs | SAÉ CYBER |

---

## 🚀 Installation & Lancement

### Pré-requis
- [Node.js](https://nodejs.org/) (Version 18+)

### 1. Installation des dépendances
```bash
npm install
```

### 2. Lancement du mode développement
```bash
npm run dev
```
👉 L'application sera accessible sur `http://localhost:5173` (s'ouvre automatiquement).

### 3. Build pour la production (Optionnel)
```bash
npm run build
npm run preview
```

### 4. Versioning & Push vers GitHub
L'application est configurée avec un fichier `.gitignore` adapté à Node/Vite. Pour initialiser ou mettre à jour le repository :
```bash
git add .
git commit -m "Initial commit"
git branch -M main
git push -u origin main
```

---

## 🛠 Tech Stack

| Couche | Choix | Pourquoi |
|--------|-------|----------|
| **Framework** | Vite 6 + React 19 | Fast HMR, build rapide |
| **Routing** | React Router 7 (`react-router-dom`) | Navigation SPA |
| **Style** | Vanilla CSS (Custom Properties) | Contrôle total, performance max, 0 dépendance lourde |
| **Icônes** | Lucide React | Clean, tree-shakable |
| **Parsing ICS** | ical.js 2 (dépendance npm) + parser custom | Robustesse RFC 5545 |
| **Stockage** | `localStorage` | 100% client-side, pas de serveur |
| **Build Plugin** | @vitejs/plugin-react | JSX transform |
| **Font** | Inter (Google Fonts) : 400, 600, 700 | Moderne, lisible |

### Dependencies exactes (`package.json`)
```json
{
    "react": "^19.0.0",
    "react-dom": "^19.0.0",
    "react-router-dom": "^7.2.0",
    "lucide-react": "^0.475.0",
    "ical.js": "^2.1.0"
}
```
Dev:
```json
{
    "@vitejs/plugin-react": "^4.3.0",
    "vite": "^6.2.0"
}
```

---

## 📂 Structure du Projet

```
StudentWorkApp/
├── index.html              # Point d'entrée HTML, charge /src/main.jsx
├── vite.config.js          # Config Vite (port 5173, open: true)
├── .gitignore              # Configurations de sécurité et dossiers ignorés par Git (node_modules, etc)
├── package.json            # Dépendances et scripts
├── ADECal.ics              # Fichier calendrier ADE exemple (à importer dans l'app)
├── MATIERE&COEF_BUT_RT1-2-3_FI-FA.pdf  # PDF officiel coefficients
├── image.png               # Screenshot de référence
│
├── README.md               # ← Ce fichier
├── AppGuide.md             # Guide complet de l'app (architecture + design)
├── AI_Prompts.md           # Prompts pour recréer l'app étape par étape
│
└── src/
    ├── main.jsx            # Point d'entrée React (ReactDOM.createRoot)
    ├── App.jsx             # Layout principal : Onboarding → Sidebar + Routes
    ├── index.css           # Design System global (variables CSS, composants de base)
    │
    ├── components/
    │   ├── Sidebar.jsx     # Barre latérale de navigation (collapsible)
    │   ├── Sidebar.css     # Styles sidebar
    │   └── Toast.jsx       # Système de notifications toast (Context + Provider)
    │
    ├── data/
    │   └── subjects.js     # SUBJECTS[], DOMAINS, UE_DEFINITIONS, SEMESTERS,
    │                       # BLOC_COMPETENCES, calculateUEAverages(),
    │                       # calculateBlocValidation(), classifyDomain(),
    │                       # getDomainInfo(), PAST_UE_INFO
    │
    ├── pages/
    │   ├── Welcome.jsx + Welcome.css      # Onboarding 3 étapes
    │   ├── Dashboard.jsx + Dashboard.css  # Tableau de bord
    │   ├── Planning.jsx + Planning.css    # Calendrier hebdomadaire
    │   ├── Notes.jsx + Notes.css          # Suivi des notes + UE + BC
    │   ├── Travaux.jsx + Travaux.css      # Kanban tâches
    │   ├── Ressources.jsx + Ressources.css # Notes de cours + Annuaire
    │   └── Settings.jsx + Settings.css    # Paramètres + Import/Export
    │
    └── utils/
        ├── icsParser.js    # Parser ICS ADE (RFC 5545, fusion, split horaires)
        ├── groupHierarchy.js # Filtrage hiérarchique TP→TD→BUT
        ├── layout.js       # Calcul colonnes pour événements superposés
        └── storage.js      # CRUD localStorage (events, tasks, grades, notes, prefs, semesterGrades)
```

---

## 🎨 Design System

### Palette
| Variable | Valeur | Usage |
|----------|--------|-------|
| `--bg-primary` | `#0f172a` | Fond principal (navy profond) |
| `--bg-secondary` | `#1e293b` | Cartes (slate) |
| `--bg-tertiary` | `#334155` | Éléments interactifs, hover |
| `--text-primary` | `#f8fafc` | Texte principal (blanc chaud) |
| `--text-secondary` | `#94a3b8` | Texte secondaire (slate clair) |
| `--text-muted` | `#64748b` | Texte muet |
| `--accent-emerald` | `#10b981` | Accent primaire |
| `--accent-teal` | `#14b8a6` | Accent secondaire |
| `--accent-gradient` | `#10b981 → #14b8a6` | Boutons primaires |

### Glassmorphism
```css
background: rgba(30, 41, 59, 0.7);
backdrop-filter: blur(12px);
border: 1px solid rgba(255, 255, 255, 0.08);
border-radius: 16px;
```

### Animations
- `fadeIn` — Apparition simple
- `fadeInUp` — Apparition + translation verticale (widgets dashboard)
- `scaleIn` — Modals (scale 0.95 → 1)
- `slideInRight` — Toasts
- `shimmer` — Skeleton loaders
- Animations décalées via `nth-child` (0.05s d'incrément)

---

## 💾 Stockage — Clés localStorage

| Clé | Type | Contenu |
|-----|------|---------|
| `sw_events` | Array | Événements ICS parsés (objets avec dates sérialisées) |
| `sw_grades` | Array | `{ id, subjectCode, grade, coefficient, description, date, createdAt }` |
| `sw_tasks` | Array | `{ id, subjectCode, title, description, dueDate, priority, status, createdAt, completedAt }` |
| `sw_notes` | Object | `{ [subjectCode]: { content, lastEdited } }` |
| `sw_preferences` | Object | `{ groupFilter, theme, calendarStartHour, firstDayOfWeek, compactMode, onboarded, userNumber, domain, year }` |
| `sw_import_meta` | Object | `{ count, importedAt }` |
| `sw_semester_grades` | Object | `{ 'S1': { 'UE1.1': 12.5 }, 'S3': { ... } }` |

---

## 📅 Prochaines Étapes
- [ ] Intégrer un simulateur de moyenne "What-If"
- [ ] Ajouter un mode PWA pour consultation hors-ligne sur mobile
- [ ] Support BUT 1 et BUT 3
- [ ] Système de partage de notes entre étudiants
- [ ] Export PDF du planning hebdomadaire
- [ ] Notifications navigateur pour les cours imminents
- [ ] Thème clair (Light Mode) dans Settings
- [ ] Page Analytics (graphiques d'évolution, heatmap, radar)
