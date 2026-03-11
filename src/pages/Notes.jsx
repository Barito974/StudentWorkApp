import { useState, useEffect, useMemo, useRef } from 'react'
import { Plus, Trash2, ChevronDown, ChevronUp, Award, GraduationCap, Search, TrendingUp, Target, BookOpen } from 'lucide-react'
import { getGrades, addGrade, deleteGrade, getSemesterGrades, saveSemesterUEGrade, getPreferences } from '../utils/storage'
import {
    SUBJECTS, SUBJECTS_BY_SEMESTER, UE_DEFINITIONS_ALL, PAST_UE_INFO,
    getDomainInfo, calculateUEAverages, SEMESTERS, calculateBlocValidation,
    getActiveSubjects, getActiveUEs, getActiveBlocCompetences,
    getPastSemesters, getYearSemesters, getYearLabel, hasDetailedSubjects,
    getBCUEsForYear
} from '../data/subjects'
import { useToast } from '../components/Toast'
import './Notes.css'

// ============================================================================
// SUBJECT PICKER — Dropdown custom pour sélectionner la matière
// ============================================================================
function SubjectPicker({ selectedSubject, onSelect, subjects }) {
    const [open, setOpen] = useState(false)
    const [search, setSearch] = useState('')
    const ref = useRef(null)
    const inputRef = useRef(null)

    useEffect(() => {
        const handler = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false) }
        document.addEventListener('mousedown', handler)
        return () => document.removeEventListener('mousedown', handler)
    }, [])

    useEffect(() => { if (open && inputRef.current) inputRef.current.focus() }, [open])

    const selectedObj = subjects.find(s => s.code === selectedSubject)
    const lowerSearch = search.toLowerCase()

    const ressources = subjects.filter(s => s.type === 'ressource' && (
        !search || s.code.toLowerCase().includes(lowerSearch) || s.name.toLowerCase().includes(lowerSearch)
    ))
    const sae = subjects.filter(s => s.pole === 'sae' && (
        !search || s.code.toLowerCase().includes(lowerSearch) || s.name.toLowerCase().includes(lowerSearch)
    ))

    return (
        <div className="form-group subject-picker" ref={ref}>
            <label>Matière</label>
            <button
                className="sp-trigger input"
                type="button"
                onClick={() => setOpen(!open)}
            >
                {selectedObj ? (
                    <span className="sp-selected">
                        <span className="sp-code" style={{ color: getDomainInfo(selectedObj.domain).color }}>{selectedObj.code}</span>
                        <span>{selectedObj.name}</span>
                    </span>
                ) : (
                    <span className="sp-placeholder">Choisir une matière...</span>
                )}
                <ChevronDown size={14} className={`sp-chevron ${open ? 'sp-chevron-open' : ''}`} />
            </button>

            {open && (
                <div className="sp-dropdown">
                    <div className="sp-search">
                        <Search size={13} />
                        <input
                            ref={inputRef}
                            className="sp-search-input"
                            type="text"
                            placeholder="Rechercher..."
                            value={search}
                            onChange={e => setSearch(e.target.value)}
                        />
                    </div>
                    <div className="sp-list">
                        {ressources.length > 0 && (
                            <>
                                <div className="sp-group-label">📚 Ressources</div>
                                {ressources.map(s => {
                                    const d = getDomainInfo(s.domain)
                                    return (
                                        <button
                                            key={s.code}
                                            className={`sp-item ${selectedSubject === s.code ? 'sp-item-active' : ''}`}
                                            onClick={() => { onSelect(s.code); setOpen(false); setSearch('') }}
                                        >
                                            <span className="sp-item-code" style={{ color: d.color }}>{s.code}</span>
                                            <span className="sp-item-name">{s.name}</span>
                                        </button>
                                    )
                                })}
                            </>
                        )}
                        {sae.length > 0 && (
                            <>
                                <div className="sp-group-label">📦 SAÉ / Stage / Portfolio</div>
                                {sae.map(s => {
                                    const d = getDomainInfo(s.domain)
                                    return (
                                        <button
                                            key={s.code}
                                            className={`sp-item ${selectedSubject === s.code ? 'sp-item-active' : ''}`}
                                            onClick={() => { onSelect(s.code); setOpen(false); setSearch('') }}
                                        >
                                            <span className="sp-item-code" style={{ color: d.color }}>{s.code}</span>
                                            <span className="sp-item-name">{s.name}</span>
                                        </button>
                                    )
                                })}
                            </>
                        )}
                        {ressources.length === 0 && sae.length === 0 && (
                            <div className="sp-empty">Aucun résultat</div>
                        )}
                    </div>
                </div>
            )}
        </div>
    )
}

// ============================================================================
// COMPOSANT PRINCIPAL — Page Notes
// ============================================================================
export default function Notes() {
    const [grades, setGrades] = useState([])
    const [showModal, setShowModal] = useState(false)
    const [selectedSubject, setSelectedSubject] = useState('')
    const [expandedUE, setExpandedUE] = useState(null)
    const [expandedBC, setExpandedBC] = useState(null)
    const [semGrades, setSemGrades] = useState({})
    const [formData, setFormData] = useState({ grade: '', coefficient: '1', description: '', evalType: 'DS', date: new Date().toISOString().split('T')[0] })
    const addToast = useToast()

    // Lire l'année et le semestre depuis les préférences
    const prefs = getPreferences()
    const year = prefs.year || 'BUT2'
    const currentSemester = prefs.currentSemester || 'S4'

    // Matières et UEs du semestre actif
    const activeSubjects = useMemo(() => getActiveSubjects(currentSemester), [currentSemester])
    const activeUEs = useMemo(() => getActiveUEs(currentSemester), [currentSemester])
    const hasSubjects = activeSubjects.length > 0
    const pastSemesters = useMemo(() => getPastSemesters(year), [year])

    useEffect(() => {
        setGrades(getGrades())
        setSemGrades(getSemesterGrades())
    }, [])

    // Moyennes par matière
    const subjectAverages = useMemo(() => {
        const map = {}
        grades.forEach(g => {
            if (!map[g.subjectCode]) map[g.subjectCode] = { total: 0, coefSum: 0, grades: [] }
            map[g.subjectCode].total += g.grade * (g.coefficient || 1)
            map[g.subjectCode].coefSum += (g.coefficient || 1)
            map[g.subjectCode].grades.push(g)
        })
        Object.keys(map).forEach(k => {
            map[k].average = map[k].coefSum > 0 ? map[k].total / map[k].coefSum : 0
        })
        return map
    }, [grades])

    // Moyennes UE (utilisent le semestre actif)
    const ueAverages = useMemo(() => calculateUEAverages(grades, currentSemester), [grades, currentSemester])

    // Validation des BCs (adapté à l'année)
    const blocStatus = useMemo(() =>
        calculateBlocValidation(semGrades, ueAverages, year, currentSemester),
        [semGrades, ueAverages, year, currentSemester]
    )

    const handleSemGradeChange = (semester, ueKey, value) => {
        const updated = saveSemesterUEGrade(semester, ueKey, value)
        setSemGrades(updated)
    }

    // Moyenne générale (pondérée ECTS)
    const overallAverage = useMemo(() => {
        const ueEntries = Object.entries(ueAverages).filter(([, ue]) => ue.average !== null)
        if (ueEntries.length === 0) return null
        let totalWeighted = 0, totalEcts = 0
        ueEntries.forEach(([ueKey, ue]) => {
            const ects = activeUEs[ueKey]?.ects || 1
            totalWeighted += ue.average * ects
            totalEcts += ects
        })
        return totalEcts > 0 ? (totalWeighted / totalEcts).toFixed(2) : null
    }, [ueAverages, activeUEs])

    const EVAL_TYPES = [
        { value: 'DS', label: 'DS', emoji: '📝', color: '#ef4444' },
        { value: 'CC', label: 'CC', emoji: '📋', color: '#f59e0b' },
        { value: 'TP', label: 'TP', emoji: '🖥️', color: '#3b82f6' },
        { value: 'TD', label: 'TD', emoji: '📖', color: '#8b5cf6' },
        { value: 'PROJET', label: 'Projet', emoji: '📦', color: '#06b6d4' },
        { value: 'ORAL', label: 'Oral', emoji: '🎤', color: '#10b981' },
        { value: 'RAPPORT', label: 'Rapport', emoji: '📄', color: '#64748b' },
    ]

    const handleAdd = () => {
        if (!selectedSubject || !formData.grade) return
        const g = parseFloat(formData.grade)
        if (isNaN(g) || g < 0 || g > 20) { addToast('Note invalide (0-20)', 'error'); return }
        const updated = addGrade({
            subjectCode: selectedSubject,
            grade: g,
            coefficient: parseFloat(formData.coefficient) || 1,
            description: formData.description,
            evalType: formData.evalType,
            date: formData.date,
        })
        setGrades(updated)
        setShowModal(false)
        setSelectedSubject('')
        setFormData({ grade: '', coefficient: '1', description: '', evalType: 'DS', date: new Date().toISOString().split('T')[0] })
        addToast('Note ajoutée !', 'success')
    }

    const handleDelete = (id) => {
        const updated = deleteGrade(id)
        setGrades(updated)
        addToast('Note supprimée', 'info')
    }

    const getColor = (avg) => {
        if (avg >= 14) return 'var(--accent-emerald)'
        if (avg >= 10) return 'var(--domain-cyber)'
        if (avg >= 8) return 'var(--domain-admin)'
        return 'var(--domain-language)'
    }

    const getStatusLabel = (avg) => {
        if (avg >= 16) return { text: 'Excellent', emoji: '🔥' }
        if (avg >= 14) return { text: 'Très bien', emoji: '💪' }
        if (avg >= 12) return { text: 'Bien', emoji: '👍' }
        if (avg >= 10) return { text: 'Validé', emoji: '✅' }
        if (avg >= 8) return { text: 'Insuffisant', emoji: '⚠️' }
        return { text: 'Critique', emoji: '🚨' }
    }

    // Matières d'une UE pour un pôle donné (sae/ressource)
    const getUESubjects = (ueKey, pole) => {
        const subjects = hasSubjects ? activeSubjects : SUBJECTS
        return subjects
            .filter(s => {
                if (!s.ueCoefs || !s.ueCoefs[ueKey]) return false
                if (['VACANCES', 'SPORT'].includes(s.code)) return false
                const isSae = s.pole === 'sae'
                return pole === 'sae' ? isSae : !isSae
            })
            .sort((a, b) => (b.ueCoefs[ueKey] || 0) - (a.ueCoefs[ueKey] || 0))
    }

    // Label du semestre affiché
    const yearLabel = getYearLabel(year, currentSemester)
    const displaySubjects = hasSubjects ? activeSubjects : SUBJECTS

    return (
        <div className="notes-page fade-in">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Mes Notes</h1>
                    <p className="page-subtitle">
                        {yearLabel}
                        {overallAverage && (
                            <span className="overall-average" style={{ color: getColor(parseFloat(overallAverage)) }}>
                                {' '}— Moyenne : {overallAverage}/20
                            </span>
                        )}
                    </p>
                </div>
                <div className="page-header-actions">
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={16} /> Ajouter une note
                    </button>
                </div>
            </div>

            {/* ================================================================ */}
            {/* SECTION 1 : BLOCS DE COMPÉTENCES — Vue développée en haut        */}
            {/* ================================================================ */}
            <div className="bc-section">
                <h2 className="section-label"><Target size={16} /> Blocs de Compétences — Progression Diplôme</h2>
                <div className="bc-grid-main">
                    {blocStatus.map(bc => {
                        const isExpanded = expandedBC === bc.id
                        return (
                            <div key={bc.id} className={`bc-main-card card bc-${bc.status} ${isExpanded ? 'bc-selected' : ''}`}>
                                {/* Header du BC avec moyenne et statut */}
                                <div className="bc-main-header" onClick={() => setExpandedBC(isExpanded ? null : bc.id)}>
                                    <div className="bc-main-left">
                                        <div className="bc-badge-big" style={{ background: bc.color }}>{bc.id}</div>
                                        <div className="bc-main-info">
                                            <h3 className="bc-main-name">{bc.name}</h3>
                                            <p className="bc-main-desc">{bc.description}</p>
                                        </div>
                                    </div>
                                    <div className="bc-main-right">
                                        {bc.average !== null ? (
                                            <div className="bc-main-avg-container">
                                                <span className="bc-main-avg" style={{ color: getColor(bc.average) }}>
                                                    {bc.average.toFixed(1)}
                                                </span>
                                                <span className="bc-main-avg-label">/20</span>
                                                <span className={`bc-status-pill bc-pill-${bc.status}`}>
                                                    {bc.status === 'validated' && '✅ Validé'}
                                                    {bc.status === 'at-risk' && '⚠️ À risque'}
                                                    {bc.status === 'critical' && '🚨 Non validé'}
                                                </span>
                                            </div>
                                        ) : (
                                            <span className="bc-main-no-data">Pas de données</span>
                                        )}
                                        {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                    </div>
                                </div>

                                {/* Barre avec les UE contributrices — toujours visible */}
                                <div className="bc-ue-bar">
                                    {bc.ueData.map(u => {
                                        const semLabel = u.semester || '?'
                                        const isCurrent = u.semester === currentSemester
                                        return (
                                            <div key={u.ue} className={`bc-ue-tile ${isCurrent ? 'bc-ue-current' : ''}`} style={{
                                                borderColor: u.grade !== null ? getColor(u.grade) : 'var(--border-subtle)',
                                            }}>
                                                <span className="bc-ue-tile-sem">{semLabel}</span>
                                                <span className="bc-ue-tile-name">{u.shortName}</span>
                                                <span className="bc-ue-tile-grade" style={{
                                                    color: u.grade !== null ? getColor(u.grade) : 'var(--text-muted)'
                                                }}>
                                                    {u.grade !== null ? u.grade.toFixed(1) : '—'}
                                                </span>
                                            </div>
                                        )
                                    })}
                                </div>
                            </div>
                        )
                    })}
                </div>

                {/* Zone de détails horizontale affichée sous la grille */}
                {expandedBC && (() => {
                    const bc = blocStatus.find(b => b.id === expandedBC)
                    if (!bc) return null
                    return (
                        <div className="bc-expanded-panel fade-in card">
                            <div className="bc-expanded-header">
                                <div className="bc-expanded-title-group">
                                    <span className="bc-badge-big" style={{ background: bc.color }}>{bc.id}</span>
                                    <h3>Détails : {bc.name}</h3>
                                </div>
                                <button className="btn-icon" onClick={() => setExpandedBC(null)} aria-label="Fermer">
                                    <ChevronUp size={20} />
                                </button>
                            </div>

                            <div className="bc-expanded-content">
                                {/* Saisie des UE des semestres passés */}
                                {bc.ueData.filter(u => u.semester !== currentSemester).length > 0 && (
                                    <div className="bc-past-section">
                                        <h4 className="bc-sub-title"><BookOpen size={14} /> Moyennes des semestres précédents</h4>
                                        <div className="bc-past-grid">
                                            {bc.ueData.filter(u => u.semester !== currentSemester).map(u => {
                                                const info = PAST_UE_INFO[u.ue]
                                                const val = semGrades?.[u.semester]?.[u.ue]
                                                return (
                                                    <div key={u.ue} className="bc-past-row">
                                                        <span className="bc-past-badge" style={{ color: info?.color }}>{u.ue.replace('UE', '')}</span>
                                                        <span className="bc-past-label">{u.semester} — {u.shortName}</span>
                                                        <input
                                                            className="input bc-past-input"
                                                            type="number"
                                                            min="0" max="20" step="0.01"
                                                            placeholder="—"
                                                            value={val !== undefined ? val : ''}
                                                            onChange={e => handleSemGradeChange(u.semester, u.ue, e.target.value)}
                                                        />
                                                    </div>
                                                )
                                            })}
                                        </div>
                                    </div>
                                )}

                                {/* Détail du semestre actif — les UE avec leurs matières */}
                                <div className="bc-current-ues-grid">
                                    {bc.ueData.filter(u => u.semester === currentSemester).map(u => {
                                        const ueKey = u.ue
                                        const ueDef = activeUEs[ueKey]
                                        const ueData = ueAverages[ueKey]
                                        if (!ueDef) return null

                                        return (
                                            <div key={ueKey} className="bc-current-ue">
                                                <h4 className="bc-sub-title">
                                                    <span className="bc-ue-mini-badge" style={{ background: ueDef.color }}>{ueKey.replace('UE', '')}</span>
                                                    {ueDef.shortName} — {currentSemester}
                                                    {ueData?.average !== null && (
                                                        <span className="bc-current-avg" style={{ color: getColor(ueData.average) }}>
                                                            {ueData.average.toFixed(2)}/20
                                                        </span>
                                                    )}
                                                </h4>

                                                {/* Pôle SAÉ */}
                                                {getUESubjects(ueKey, 'sae').length > 0 && (
                                                    <div className="bc-pole-block">
                                                        <span className="pole-label-mini">📦 Pôle SAÉ</span>
                                                        {getUESubjects(ueKey, 'sae').map(subject => {
                                                            const data = subjectAverages[subject.code]
                                                            const domain = getDomainInfo(subject.domain)
                                                            return (
                                                                <div key={subject.code} className="bc-subject-row">
                                                                    <span className="bc-subj-code" style={{ color: domain.color }}>{subject.code}</span>
                                                                    <span className="bc-subj-name">{subject.name}</span>
                                                                    <span className="bc-subj-avg" style={{ color: data ? getColor(data.average) : 'var(--text-muted)' }}>
                                                                        {data ? data.average.toFixed(1) : '—'}
                                                                    </span>
                                                                    <span className="bc-subj-coef">×{subject.ueCoefs[ueKey]}</span>
                                                                </div>
                                                            )
                                                        })}
                                                    </div>
                                                )}

                                                {/* Pôle Ressources */}
                                                {getUESubjects(ueKey, 'ressource').length > 0 && (
                                                    <div className="bc-pole-block">
                                                        <span className="pole-label-mini">📚 Pôle Ressources</span>
                                                        {getUESubjects(ueKey, 'ressource').map(subject => {
                                                            const data = subjectAverages[subject.code]
                                                            const domain = getDomainInfo(subject.domain)
                                                            return (
                                                                <div key={subject.code} className="bc-subject-row">
                                                                    <span className="bc-subj-code" style={{ color: domain.color }}>{subject.code}</span>
                                                                    <span className="bc-subj-name">{subject.name}</span>
                                                                    <span className="bc-subj-avg" style={{ color: data ? getColor(data.average) : 'var(--text-muted)' }}>
                                                                        {data ? data.average.toFixed(1) : '—'}
                                                                    </span>
                                                                    <span className="bc-subj-coef">×{subject.ueCoefs[ueKey]}</span>
                                                                </div>
                                                            )
                                                        })}
                                                    </div>
                                                )}
                                            </div>
                                        )
                                    })}
                                </div>

                                {/* Barre de progression visuelle du BC */}
                                {bc.average !== null && (
                                    <div className="bc-progress-section">
                                        <div className="bc-progress-bar" style={{ background: 'rgba(255, 255, 255, 0.05)' }}>
                                            <div className="bc-progress-fill" style={{
                                                width: `${Math.min((bc.average / 20) * 100, 100)}%`,
                                                background: bc.average >= 10 ? `linear-gradient(135deg, ${bc.color}, ${bc.color}cc)` : 'var(--domain-language)',
                                            }}></div>
                                            <div className="bc-progress-threshold" style={{ left: '50%' }}></div>
                                        </div>
                                        <div className="bc-progress-labels">
                                            <span>0</span>
                                            <span className="bc-threshold-label">10 = seuil</span>
                                            <span>20</span>
                                        </div>
                                    </div>
                                )}
                            </div>
                        </div>
                    )
                })()}
            </div>
            {/* SECTION 2 : UE Overview Cards                                    */}
            {/* ================================================================ */}
            <h2 className="section-label"><TrendingUp size={16} /> UEs du {currentSemester}</h2>
            <div className="ue-overview">
                {Object.entries(activeUEs).map(([ueKey, ueDef]) => {
                    const ueData = ueAverages[ueKey]
                    const avg = ueData?.average
                    const status = avg !== null ? getStatusLabel(avg) : null
                    const isOpen = expandedUE === ueKey

                    return (
                        <div key={ueKey} className={`ue-card card ${isOpen ? 'ue-expanded' : ''}`}>
                            <div className="ue-header" onClick={() => setExpandedUE(isOpen ? null : ueKey)}>
                                <div className="ue-header-left">
                                    <div className="ue-badge" style={{ background: ueDef.color }}>
                                        {ueKey.replace('UE', 'UE ')}
                                    </div>
                                    <div className="ue-info">
                                        <h3 className="ue-name">{ueDef.shortName}</h3>
                                        <p className="ue-fullname">{ueDef.name}</p>
                                    </div>
                                </div>
                                <div className="ue-header-right">
                                    <span className="ue-ects">{ueDef.ects} ECTS</span>
                                    {avg !== null ? (
                                        <div className="ue-avg-box">
                                            <span className="ue-avg" style={{ color: getColor(avg) }}>{avg.toFixed(2)}</span>
                                            <span className="ue-status">{status.emoji} {status.text}</span>
                                        </div>
                                    ) : (
                                        <span className="ue-no-data">—</span>
                                    )}
                                    {isOpen ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
                                </div>
                            </div>

                            {/* Pôle progress bars */}
                            {(ueData?.saeAverage !== null || ueData?.resourceAverage !== null) && (
                                <div className="ue-poles">
                                    <div className="ue-pole-bar">
                                        <span className="pole-label">Pôle SAÉ</span>
                                        <div className="pole-progress">
                                            <div className="pole-progress-fill" style={{
                                                width: ueData?.saeAverage !== null ? `${(ueData.saeAverage / 20) * 100}%` : '0%',
                                                background: ueData?.saeAverage !== null ? getColor(ueData.saeAverage) : 'var(--text-muted)'
                                            }}></div>
                                        </div>
                                        <span className="pole-value">{ueData?.saeAverage !== null ? ueData.saeAverage.toFixed(1) : '—'}</span>
                                    </div>
                                    <div className="ue-pole-bar">
                                        <span className="pole-label">Pôle Ressources</span>
                                        <div className="pole-progress">
                                            <div className="pole-progress-fill" style={{
                                                width: ueData?.resourceAverage !== null ? `${(ueData.resourceAverage / 20) * 100}%` : '0%',
                                                background: ueData?.resourceAverage !== null ? getColor(ueData.resourceAverage) : 'var(--text-muted)'
                                            }}></div>
                                        </div>
                                        <span className="pole-value">{ueData?.resourceAverage !== null ? ueData.resourceAverage.toFixed(1) : '—'}</span>
                                    </div>
                                </div>
                            )}

                            {/* Expanded: Subject breakdown */}
                            {isOpen && (
                                <div className="ue-subjects fade-in">
                                    {getUESubjects(ueKey, 'sae').length > 0 && (
                                        <>
                                            <div className="pole-section-title">📦 Pôle SAÉ (50%)</div>
                                            <div className="ue-subjects-header">
                                                <span>Élément</span>
                                                <span>Moyenne</span>
                                                <span>Coef</span>
                                            </div>
                                            {getUESubjects(ueKey, 'sae').map(subject => {
                                                const data = subjectAverages[subject.code]
                                                const domain = getDomainInfo(subject.domain)
                                                const ueCoef = subject.ueCoefs[ueKey]
                                                return (
                                                    <div key={subject.code} className="ue-subject-row sae-row">
                                                        <div className="ue-subject-info">
                                                            <span className="ue-subject-code" style={{ color: domain.color }}>{subject.code}</span>
                                                            <span className="ue-subject-name">{subject.name}</span>
                                                        </div>
                                                        <span className="ue-subject-avg" style={{ color: data?.average !== undefined ? getColor(data.average) : 'var(--text-muted)' }}>
                                                            {data?.average !== undefined ? data.average.toFixed(1) : '—'}
                                                        </span>
                                                        <span className="ue-subject-coef">×{ueCoef}</span>
                                                    </div>
                                                )
                                            })}
                                        </>
                                    )}

                                    <div className="pole-section-title">📚 Pôle Ressources (50%)</div>
                                    <div className="ue-subjects-header">
                                        <span>Matière</span>
                                        <span>Moyenne</span>
                                        <span>Coef</span>
                                    </div>
                                    {getUESubjects(ueKey, 'ressource').map(subject => {
                                        const data = subjectAverages[subject.code]
                                        const domain = getDomainInfo(subject.domain)
                                        const ueCoef = subject.ueCoefs[ueKey]
                                        return (
                                            <div key={subject.code} className="ue-subject-row">
                                                <div className="ue-subject-info">
                                                    <span className="ue-subject-code" style={{ color: domain.color }}>{subject.code}</span>
                                                    <span className="ue-subject-name">{subject.name}</span>
                                                </div>
                                                <span className="ue-subject-avg" style={{ color: data?.average !== undefined ? getColor(data.average) : 'var(--text-muted)' }}>
                                                    {data?.average !== undefined ? data.average.toFixed(1) : '—'}
                                                </span>
                                                <span className="ue-subject-coef">×{ueCoef}</span>
                                            </div>
                                        )
                                    })}

                                    {getUESubjects(ueKey, 'ressource').length === 0 && getUESubjects(ueKey, 'sae').length === 0 && (
                                        <p className="ue-empty">Aucune matière dans cette UE</p>
                                    )}
                                </div>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* ================================================================ */}
            {/* SECTION 3 : Détail par matière                                   */}
            {/* ================================================================ */}
            <h2 className="section-label"><Award size={16} /> Détail par Matière</h2>
            <div className="subjects-grid">
                {displaySubjects.filter(s => !['VACANCES', 'SPORT'].includes(s.code)).map(subject => {
                    const data = subjectAverages[subject.code]
                    const domain = getDomainInfo(subject.domain)
                    const avg = data?.average

                    return (
                        <div key={subject.code} className="subject-card card card-sm fade-in-up">
                            <div className="subject-header" style={{ '--subj-color': domain.color }}>
                                <div className="subject-header-top">
                                    <span className="subject-code" style={{ background: domain.bg, color: domain.color }}>
                                        {subject.code}
                                    </span>
                                    {avg !== undefined && (
                                        <span className="subject-avg" style={{ color: getColor(avg) }}>
                                            {avg.toFixed(1)}/20
                                        </span>
                                    )}
                                </div>
                                <h4 className="subject-name">{subject.name}</h4>
                                <div className="subject-meta">
                                    {subject.type === 'sae' && <span className="type-badge sae">SAÉ</span>}
                                    {subject.type === 'stage' && <span className="type-badge stage">Stage</span>}
                                    {subject.type === 'portfolio' && <span className="type-badge portfolio">Portfolio</span>}
                                    <span>{Object.keys(subject.ueCoefs).map(ue => ue.replace('UE', 'UE ')).join(', ')}</span>
                                    <span>{data?.grades.length || 0} note{(data?.grades.length || 0) !== 1 ? 's' : ''}</span>
                                </div>
                            </div>

                            {data?.grades.length > 0 && (
                                <div className="grades-list">
                                    {data.grades.sort((a, b) => new Date(b.date) - new Date(a.date)).map(g => {
                                        const et = EVAL_TYPES.find(t => t.value === g.evalType)
                                        return (
                                            <div key={g.id} className="grade-item">
                                                <div className="grade-info">
                                                    {et && <span className="eval-badge" style={{ background: et.color + '22', color: et.color }}>{et.label}</span>}
                                                    <span className="grade-value" style={{ color: getColor(g.grade) }}>{g.grade}/20</span>
                                                    <span className="grade-desc">{g.description || '—'}</span>
                                                </div>
                                                <div className="grade-actions">
                                                    <span className="grade-coef">×{g.coefficient}</span>
                                                    <button className="btn-icon" onClick={() => handleDelete(g.id)}>
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                            </div>
                                        )
                                    })}
                                </div>
                            )}

                            {!data && (
                                <p className="no-grades">Aucune note</p>
                            )}
                        </div>
                    )
                })}
            </div>

            {/* ================================================================ */}
            {/* MODAL : Ajout de note                                            */}
            {/* ================================================================ */}
            {
                showModal && (
                    <div className="modal-backdrop" onClick={() => setShowModal(false)}>
                        <div className="modal" onClick={e => e.stopPropagation()}>
                            <h3 className="modal-title">Ajouter une note</h3>
                            <SubjectPicker
                                selectedSubject={selectedSubject}
                                onSelect={setSelectedSubject}
                                subjects={displaySubjects}
                            />

                            <div className="form-group">
                                <label>Type d'évaluation</label>
                                <div className="eval-type-picker">
                                    {EVAL_TYPES.map(et => (
                                        <button
                                            key={et.value}
                                            className={`eval-type-btn ${formData.evalType === et.value ? 'active' : ''}`}
                                            style={{
                                                '--et-color': et.color,
                                                borderColor: formData.evalType === et.value ? et.color : 'transparent',
                                                background: formData.evalType === et.value ? et.color + '18' : 'var(--bg-primary)',
                                            }}
                                            onClick={() => setFormData({ ...formData, evalType: et.value })}
                                        >
                                            <span className="et-emoji">{et.emoji}</span>
                                            <span className="et-label">{et.label}</span>
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="form-row form-row-3">
                                <div className="form-group">
                                    <label>Note /20</label>
                                    <input className="input" type="number" min="0" max="20" step="0.25" placeholder="14.5"
                                        value={formData.grade} onChange={e => setFormData({ ...formData, grade: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>Coef (prof)</label>
                                    <input className="input" type="number" min="0.25" step="0.25" placeholder="1"
                                        value={formData.coefficient} onChange={e => setFormData({ ...formData, coefficient: e.target.value })} />
                                </div>
                                <div className="form-group">
                                    <label>Date</label>
                                    <input className="input" type="date" value={formData.date}
                                        onChange={e => setFormData({ ...formData, date: e.target.value })} />
                                </div>
                            </div>

                            <div className="form-group">
                                <label>Description (facultatif)</label>
                                <input className="input" type="text" placeholder="Chapitre 3, TP Pare-feu, Soutenance..."
                                    value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                            </div>

                            {/* Preview */}
                            {selectedSubject && (() => {
                                const subj = displaySubjects.find(s => s.code === selectedSubject)
                                if (!subj) return null
                                const existingGrades = subjectAverages[subj.code]
                                return (
                                    <div className="modal-preview">
                                        <div className="preview-content">
                                            <div className="preview-text">
                                                <span>{subj.pole === 'sae' ? '📦 Pôle SAÉ' : '📚 Pôle Ressources'} →</span>
                                                {Object.entries(subj.ueCoefs).map(([ue, c]) => (
                                                    <span key={ue} className="preview-ue" style={{ color: UE_DEFINITIONS_ALL[ue]?.color }}>
                                                        {ue.replace('UE', 'UE ')} (×{c})
                                                    </span>
                                                ))}
                                            </div>
                                            {existingGrades && (
                                                <div className="preview-existing">
                                                    Moyenne actuelle : <strong style={{ color: getColor(existingGrades.average) }}>{existingGrades.average.toFixed(2)}/20</strong> ({existingGrades.grades.length} note{existingGrades.grades.length > 1 ? 's' : ''})
                                                </div>
                                            )}
                                        </div>
                                    </div>
                                )
                            })()}

                            <div className="modal-actions">
                                <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
                                <button className="btn btn-primary" onClick={handleAdd}>Enregistrer</button>
                            </div>
                        </div>
                    </div>
                )
            }
        </div >
    )
}
