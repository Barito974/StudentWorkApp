import { useState, useEffect } from 'react'
import { Plus, Trash2, GripVertical, Search, Filter, CheckSquare, Clock, Flag } from 'lucide-react'
import { getTasks, addTask, updateTask, deleteTask, getPreferences } from '../utils/storage'
import { SUBJECTS, getDomainInfo, getActiveSubjects } from '../data/subjects'
import { useToast } from '../components/Toast'
import './Travaux.css'

const PRIORITIES = [
    { value: 'basse', label: 'Basse', color: 'var(--accent-emerald)' },
    { value: 'moyenne', label: 'Moyenne', color: 'var(--domain-admin)' },
    { value: 'haute', label: 'Haute', color: '#f97316' },
    { value: 'urgente', label: 'Urgente', color: 'var(--domain-language)' },
]

const COLUMNS = [
    { key: 'todo', label: 'À Faire' },
    { key: 'in_progress', label: 'En Cours' },
    { key: 'done', label: 'Terminé' },
]

export default function Travaux() {
    const [tasks, setTasks] = useState([])
    const [showModal, setShowModal] = useState(false)
    const [search, setSearch] = useState('')
    const [formData, setFormData] = useState({
        subjectCode: '', title: '', description: '', dueDate: '', priority: 'moyenne', status: 'todo'
    })
    const addToast = useToast()

    // Get dynamic subjects
    const prefs = getPreferences()
    const currentSemester = prefs.currentSemester || 'S4'
    const activeSubjectsRaw = getActiveSubjects(currentSemester)
    const activeSubjects = activeSubjectsRaw.length > 0 ? activeSubjectsRaw : SUBJECTS

    useEffect(() => { setTasks(getTasks()) }, [])

    const handleAdd = () => {
        if (!formData.title) return
        const updated = addTask(formData)
        setTasks(updated)
        setShowModal(false)
        setFormData({ subjectCode: '', title: '', description: '', dueDate: '', priority: 'moyenne', status: 'todo' })
        addToast('Tâche ajoutée !', 'success')
    }

    const handleStatusChange = (id, newStatus) => {
        const updates = { status: newStatus }
        if (newStatus === 'done') updates.completedAt = new Date().toISOString()
        const updated = updateTask(id, updates)
        setTasks(updated)
    }

    const handleDeleteTask = (id) => {
        const updated = deleteTask(id)
        setTasks(updated)
        addToast('Tâche supprimée', 'info')
    }

    const filteredTasks = tasks.filter(t =>
        !search || t.title.toLowerCase().includes(search.toLowerCase()) ||
        (t.subjectCode && t.subjectCode.toLowerCase().includes(search.toLowerCase()))
    )

    const getDaysLeft = (dueDate) => {
        if (!dueDate) return null
        return Math.ceil((new Date(dueDate) - new Date()) / 86400000)
    }

    const getPriorityInfo = (p) => PRIORITIES.find(pr => pr.value === p) || PRIORITIES[1]

    return (
        <div className="travaux-page fade-in">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Travaux</h1>
                    <p className="page-subtitle">{tasks.filter(t => t.status !== 'done').length} tâche(s) en cours</p>
                </div>
                <div className="travaux-actions">
                    <div className="search-box">
                        <Search size={14} />
                        <input className="input" placeholder="Rechercher..." value={search} onChange={e => setSearch(e.target.value)} />
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowModal(true)}>
                        <Plus size={16} /> Nouvelle tâche
                    </button>
                </div>
            </div>

            {/* Kanban Board */}
            <div className="kanban-board">
                {COLUMNS.map(col => {
                    const colTasks = filteredTasks.filter(t => t.status === col.key)
                    return (
                        <div key={col.key} className="kanban-column">
                            <div className="kanban-header">
                                <h3>{col.label}</h3>
                                <span className="kanban-count">{colTasks.length}</span>
                            </div>
                            <div className="kanban-cards">
                                {colTasks.map(task => {
                                    const pri = getPriorityInfo(task.priority)
                                    const daysLeft = getDaysLeft(task.dueDate)
                                    const taskSubj = activeSubjects.find(s => s.code === task.subjectCode) || SUBJECTS.find(s => s.code === task.subjectCode)
                                    const domain = taskSubj ? getDomainInfo(taskSubj.domain || 'other') : null

                                    return (
                                        <div key={task.id} className="task-card card card-sm">
                                            <div className="task-top">
                                                {domain && (
                                                    <span className="task-subject" style={{ background: domain.bg, color: domain.color }}>
                                                        {task.subjectCode}
                                                    </span>
                                                )}
                                                <span className="task-priority" style={{ color: pri.color }}>
                                                    <Flag size={10} /> {pri.label}
                                                </span>
                                            </div>
                                            <h4 className="task-title">{task.title}</h4>
                                            {task.description && <p className="task-desc">{task.description}</p>}
                                            <div className="task-bottom">
                                                {task.dueDate && (
                                                    <span className={`task-due ${daysLeft !== null && daysLeft < 0 ? 'overdue' : daysLeft !== null && daysLeft <= 3 ? 'soon' : ''}`}>
                                                        <Clock size={11} />
                                                        {daysLeft !== null && daysLeft < 0 ? 'En retard' : daysLeft === 0 ? 'Aujourd\'hui' : task.dueDate}
                                                    </span>
                                                )}
                                                <div className="task-actions">
                                                    {col.key !== 'done' && (
                                                        <button className="btn btn-sm btn-secondary"
                                                            onClick={() => handleStatusChange(task.id, col.key === 'todo' ? 'in_progress' : 'done')}>
                                                            {col.key === 'todo' ? 'Commencer' : 'Terminer'}
                                                        </button>
                                                    )}
                                                    <button className="btn-icon" onClick={() => handleDeleteTask(task.id)}>
                                                        <Trash2 size={13} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    )
                                })}
                                {colTasks.length === 0 && (
                                    <p className="kanban-empty">Aucune tâche</p>
                                )}
                            </div>
                        </div>
                    )
                })}
            </div>

            {/* Add Task Modal */}
            {showModal && (
                <div className="modal-backdrop" onClick={() => setShowModal(false)}>
                    <div className="modal" onClick={e => e.stopPropagation()}>
                        <h3 className="modal-title">Nouvelle tâche</h3>
                        <div className="form-group">
                            <label>Titre *</label>
                            <input className="input" placeholder="Rendre le compte-rendu TP3..."
                                value={formData.title} onChange={e => setFormData({ ...formData, title: e.target.value })} />
                        </div>
                        <div className="form-group">
                            <label>Matière</label>
                            <select className="select input" value={formData.subjectCode}
                                onChange={e => setFormData({ ...formData, subjectCode: e.target.value })}>
                                <option value="">— Optionnel —</option>
                                {activeSubjects.filter(s => !['VACANCES', 'SPORT'].includes(s.code)).map(s => (
                                    <option key={s.code} value={s.code}>{s.code} — {s.name}</option>
                                ))}
                            </select>
                        </div>
                        <div className="form-group">
                            <label>Description</label>
                            <textarea className="input" rows={3} placeholder="Détails..."
                                value={formData.description} onChange={e => setFormData({ ...formData, description: e.target.value })} />
                        </div>
                        <div className="form-row">
                            <div className="form-group">
                                <label>Date limite</label>
                                <input className="input" type="date" value={formData.dueDate}
                                    onChange={e => setFormData({ ...formData, dueDate: e.target.value })} />
                            </div>
                            <div className="form-group">
                                <label>Priorité</label>
                                <select className="select input" value={formData.priority}
                                    onChange={e => setFormData({ ...formData, priority: e.target.value })}>
                                    {PRIORITIES.map(p => (
                                        <option key={p.value} value={p.value}>{p.label}</option>
                                    ))}
                                </select>
                            </div>
                        </div>
                        <div className="modal-actions">
                            <button className="btn btn-secondary" onClick={() => setShowModal(false)}>Annuler</button>
                            <button className="btn btn-primary" onClick={handleAdd}>Créer</button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
