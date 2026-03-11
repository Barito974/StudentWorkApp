import { useState, useEffect, useMemo, useCallback, useRef } from 'react'
import { BookOpen, Users, MapPin, Search, Save } from 'lucide-react'
import { getNotes, saveSubjectNote, getEvents, getPreferences } from '../utils/storage'
import { SUBJECTS, getDomainInfo, getActiveSubjects } from '../data/subjects'
import { extractProfessors, extractRooms } from '../utils/icsParser'
import { isEventVisible } from '../utils/groupHierarchy'
import { useToast } from '../components/Toast'
import './Ressources.css'

export default function Ressources() {
    const [tab, setTab] = useState('notes')
    const [notes, setNotes] = useState({})
    const [events, setEvents] = useState([])
    const [search, setSearch] = useState('')
    const [expandedSubject, setExpandedSubject] = useState(null)
    const addToast = useToast()
    const debounceRef = useRef(null)

    useEffect(() => {
        setNotes(getNotes())
        setEvents(getEvents())
    }, [])

    const professors = useMemo(() => extractProfessors(events), [events])
    const rooms = useMemo(() => extractRooms(events), [events])
    const prefs = useMemo(() => getPreferences(), [])
    const currentSemester = prefs.currentSemester || 'S4'
    const activeSubjectsRaw = useMemo(() => getActiveSubjects(currentSemester), [currentSemester])
    const activeSubjects = activeSubjectsRaw.length > 0 ? activeSubjectsRaw : SUBJECTS

    // Calculate hours per subject
    const subjectHours = useMemo(() => {
        const stats = {}
        activeSubjects.forEach(s => {
            stats[s.code] = { total: 0, your: 0 }
        })

        events.forEach(e => {
            if (e.domain === 'vacation') return
            const hours = (e.endTime - e.startTime) / 3600000

            // Find which subject this event belongs to (fuzzy matching courseCode)
            const subject = activeSubjects.find(s => e.courseCode && e.courseCode.includes(s.code))
            if (subject) {
                stats[subject.code].total += hours
                if (isEventVisible(e.groups, prefs.groupFilter, prefs.year, prefs.domain)) {
                    stats[subject.code].your += hours
                }
            }
        })
        return stats
    }, [events, prefs])

    const handleNoteChange = useCallback((code, content) => {
        setNotes(prev => ({ ...prev, [code]: { content, lastEdited: new Date().toISOString() } }))
        if (debounceRef.current) clearTimeout(debounceRef.current)
        debounceRef.current = setTimeout(() => {
            saveSubjectNote(code, content)
        }, 500)
    }, [])

    const filteredProfessors = professors.filter(p =>
        !search || p.name.toLowerCase().includes(search.toLowerCase()) ||
        p.subjects.some(s => s.toLowerCase().includes(search.toLowerCase()))
    )

    const filteredRooms = rooms.filter(r =>
        !search || r.name.toLowerCase().includes(search.toLowerCase())
    )

    return (
        <div className="ressources-page fade-in">
            <div className="page-header">
                <h1 className="page-title">Ressources</h1>
            </div>

            {/* Tabs */}
            <div className="tabs">
                <button className={`tab ${tab === 'notes' ? 'tab-active' : ''}`} onClick={() => setTab('notes')}>
                    <BookOpen size={16} /> Notes de Cours
                </button>
                <button className={`tab ${tab === 'directory' ? 'tab-active' : ''}`} onClick={() => setTab('directory')}>
                    <Users size={16} /> Annuaire
                </button>
            </div>

            {/* Course Notes */}
            {tab === 'notes' && (
                <div className="notes-grid">
                    {activeSubjects.filter(s => !['VACANCES', 'SPORT'].includes(s.code)).map(subject => {
                        const domain = getDomainInfo(subject.domain)
                        const note = notes[subject.code]
                        const isExpanded = expandedSubject === subject.code
                        const stats = subjectHours[subject.code] || { total: 0, your: 0 }
                        const quota = subject.quota || 0
                        const progress = Math.min(100, (stats.your / quota) * 100)

                        return (
                            <div key={subject.code}
                                className={`note-card card card-sm fade-in-up ${isExpanded ? 'note-expanded' : ''}`}
                                onClick={() => !isExpanded && setExpandedSubject(subject.code)}
                            >
                                <div className="note-header" style={{ '--note-color': domain.color }}>
                                    <div className="note-header-top">
                                        <span className="note-code" style={{ background: domain.bg, color: domain.color }}>
                                            {subject.code}
                                        </span>
                                        <div className="note-badges">
                                            {note?.content && <span className="badge badge-success">Notes</span>}
                                            <span className="badge badge-info">UE{subject.ue}</span>
                                        </div>
                                    </div>
                                    <h4 className="note-name">{subject.name}</h4>

                                    {/* Stats Summary */}
                                    <div className="subject-stats-summary">
                                        <div className="stat-line">
                                            <span>Suivi: <strong>{stats.your.toFixed(1)}h</strong> / {quota}h</span>
                                            <div className="progress-mini">
                                                <div className="progress-fill" style={{ width: `${progress}%`, background: domain.color }}></div>
                                            </div>
                                        </div>
                                        <div className="stat-line-secondary">
                                            <span>Total Promo: {stats.total.toFixed(1)}h</span>
                                        </div>
                                    </div>

                                    {note?.lastEdited && (
                                        <span className="note-date">
                                            Edité le {new Date(note.lastEdited).toLocaleDateString('fr-FR')} à {new Date(note.lastEdited).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                                        </span>
                                    )}
                                </div>

                                {isExpanded && (
                                    <div className="note-editor" onClick={e => e.stopPropagation()}>
                                        <div className="editor-info card">
                                            <h5>💡 Conseil d'étude</h5>
                                            <p>Cette matière a un coefficient de <strong>{subject.coef}</strong>.
                                                {stats.your < quota * 0.5 ? " Vous en êtes au début du semestre." : " Vous approchez de la fin du quota d'heures."}</p>
                                        </div>
                                        <div className="note-editor-layout">
                                            <div className="note-editor-main">
                                                <label className="editor-label">📝 Mes Notes (Privé)</label>
                                                <textarea
                                                    className="note-textarea"
                                                    value={note?.content || ''}
                                                    onChange={e => handleNoteChange(subject.code, e.target.value)}
                                                    placeholder={`Prenez vos notes pour ${subject.name}...`}
                                                    autoFocus
                                                />
                                            </div>
                                            <div className="note-editor-community">
                                                <label className="editor-label">🤝 Notes de la Promo</label>
                                                <div className="community-notes-placeholder">
                                                    <p>Aucune note partagée pour le moment.</p>
                                                    <button className="btn btn-ghost btn-sm" onClick={() => addToast('Partage bientôt disponible !', 'info')}>
                                                        Partager mes notes
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                        <div className="note-footer">
                                            <span className="note-chars">{(note?.content || '').length} caractères</span>
                                            <div className="note-actions">
                                                <button className="btn btn-ghost btn-sm" onClick={() => setExpandedSubject(null)}>
                                                    Fermer
                                                </button>
                                                <button className="btn btn-primary btn-sm" onClick={() => addToast('Notes enregistrées localement', 'success')}>
                                                    <Save size={14} /> Sauvegarder
                                                </button>
                                            </div>
                                        </div>
                                    </div>
                                )}
                            </div>
                        )
                    })}
                </div>
            )}

            {/* Directory */}
            {tab === 'directory' && (
                <div>
                    <div className="search-box" style={{ marginBottom: 16 }}>
                        <Search size={14} />
                        <input className="input" placeholder="Rechercher un professeur ou une salle..."
                            value={search} onChange={e => setSearch(e.target.value)} />
                    </div>

                    <h3 className="section-title"><Users size={16} /> Professeurs</h3>
                    {filteredProfessors.length > 0 ? (
                        <div className="directory-grid">
                            {filteredProfessors.map((prof, i) => (
                                <div key={i} className="directory-card card card-sm fade-in-up">
                                    <h4 className="prof-name">{prof.name}</h4>
                                    <div className="prof-subjects">
                                        {prof.subjects.map(s => {
                                            const subj = activeSubjects.find(sub => sub.code === s) || SUBJECTS.find(sub => sub.code === s)
                                            const d = subj ? getDomainInfo(subj.domain) : getDomainInfo('other')
                                            return (
                                                <span key={s} className="prof-tag" style={{ background: d.bg, color: d.color }}>
                                                    {s}
                                                </span>
                                            )
                                        })}
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="card-empty">
                            {events.length === 0 ? 'Importez votre emploi du temps pour voir les professeurs' : 'Aucun résultat'}
                        </p>
                    )}

                    <h3 className="section-title" style={{ marginTop: 24 }}><MapPin size={16} /> Salles</h3>
                    {filteredRooms.length > 0 ? (
                        <div className="directory-grid">
                            {filteredRooms.map((room, i) => (
                                <div key={i} className="directory-card card card-sm fade-in-up">
                                    <h4 className="room-name">{room.name}</h4>
                                    <span className="room-count">{room.count} cours</span>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <p className="card-empty">
                            {events.length === 0 ? 'Importez votre emploi du temps pour voir les salles' : 'Aucun résultat'}
                        </p>
                    )}
                </div>
            )}
        </div>
    )
}
