import { useState, useEffect, useMemo } from 'react'
import {
    Clock,
    MapPin,
    User,
    CalendarDays,
    CheckSquare,
    BarChart3,
    AlertTriangle,
    Sparkles,
    ArrowRight,
    Book,
} from 'lucide-react'
import { getEvents, getTasks, getGrades, getPreferences } from '../utils/storage'
import { SUBJECTS, getDomainInfo } from '../data/subjects'
import { isEventVisible } from '../utils/groupHierarchy'
import './Dashboard.css'

export default function Dashboard() {
    const [events, setEvents] = useState([])
    const [tasks, setTasks] = useState([])
    const [grades, setGrades] = useState([])

    useEffect(() => {
        setEvents(getEvents())
        setTasks(getTasks())
        setGrades(getGrades())
    }, [])

    const now = new Date()

    // Today's events
    const todayEvents = useMemo(() => {
        const prefs = getPreferences()
        return events
            .filter(e => {
                const d = e.startTime
                const isToday = d.getFullYear() === now.getFullYear() &&
                    d.getMonth() === now.getMonth() &&
                    d.getDate() === now.getDate()

                return isToday && e.domain !== 'vacation' && isEventVisible(e.groups, prefs.groupFilter, prefs.year, prefs.domain)
            })
            .sort((a, b) => a.startTime - b.startTime)
    }, [events, now])

    // Next class
    const nextClass = useMemo(() => {
        const prefs = getPreferences()
        const upcoming = events
            .filter(e => e.startTime > now && e.domain !== 'vacation' && e.domain !== 'sport' && isEventVisible(e.groups, prefs.groupFilter, prefs.year, prefs.domain))
            .sort((a, b) => a.startTime - b.startTime)
        return upcoming[0] || null
    }, [events, now])

    // Current class
    const currentClass = useMemo(() => {
        const prefs = getPreferences()
        return events.find(e =>
            e.startTime <= now && e.endTime > now && e.domain !== 'vacation' && isEventVisible(e.groups, prefs.groupFilter, prefs.year, prefs.domain)
        ) || null
    }, [events, now])

    // Countdown text
    const getCountdown = (target) => {
        const diff = target.getTime() - now.getTime()
        if (diff <= 0) return null
        const hours = Math.floor(diff / 3600000)
        const mins = Math.floor((diff % 3600000) / 60000)
        if (hours > 24) {
            const days = Math.floor(hours / 24)
            return `Dans ${days}j ${hours % 24}h`
        }
        if (hours > 0) return `Dans ${hours}h ${mins}min`
        return `Dans ${mins} min`
    }

    // Week hours
    const weekHoursStats = useMemo(() => {
        const startOfWeek = new Date(now)
        startOfWeek.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1)) // Monday
        startOfWeek.setHours(0, 0, 0, 0)
        const endOfWeek = new Date(startOfWeek)
        endOfWeek.setDate(startOfWeek.getDate() + 6)
        endOfWeek.setHours(23, 59, 59, 999)

        const prefs = getPreferences()
        let totalPromo = 0
        let totalYour = 0

        events.forEach(e => {
            if (e.startTime >= startOfWeek && e.startTime <= endOfWeek && e.domain !== 'vacation' && e.domain !== 'sport') {
                const hours = (e.endTime - e.startTime) / 3600000
                totalPromo += hours
                if (isEventVisible(e.groups, prefs.groupFilter, prefs.year, prefs.domain)) {
                    totalYour += hours
                }
            }
        })
        return { promo: Math.round(totalPromo), your: Math.round(totalYour) }
    }, [events, now])

    // Average
    const average = useMemo(() => {
        if (grades.length === 0) return null
        let totalWeighted = 0
        let totalCoef = 0
        grades.forEach(g => {
            totalWeighted += g.grade * (g.coefficient || 1)
            totalCoef += (g.coefficient || 1)
        })
        return totalCoef > 0 ? (totalWeighted / totalCoef).toFixed(2) : null
    }, [grades])

    // Pending tasks
    const pendingTasks = tasks.filter(t => t.status !== 'done')

    // Next exam
    const nextExam = useMemo(() => {
        return events
            .filter(e => e.isControle && e.startTime > now)
            .sort((a, b) => a.startTime - b.startTime)[0] || null
    }, [events, now])

    // Upcoming deadlines
    const upcomingDeadlines = useMemo(() => {
        return tasks
            .filter(t => t.status !== 'done' && t.dueDate)
            .sort((a, b) => new Date(a.dueDate) - new Date(b.dueDate))
            .slice(0, 5)
    }, [tasks])

    // Domain stats for workload
    const domainStats = useMemo(() => {
        const stats = {}
        const startOfWeek = new Date(now)
        startOfWeek.setDate(now.getDate() - (now.getDay() === 0 ? 6 : now.getDay() - 1))
        startOfWeek.setHours(0, 0, 0, 0)
        const endOfWeek = new Date(startOfWeek)
        endOfWeek.setDate(startOfWeek.getDate() + 6)
        endOfWeek.setHours(23, 59, 59, 999)

        events.forEach(e => {
            if (e.startTime >= startOfWeek && e.startTime <= endOfWeek && !['vacation', 'sport'].includes(e.domain)) {
                if (!stats[e.domain]) stats[e.domain] = { key: e.domain, hours: 0 }
                stats[e.domain].hours += (e.endTime - e.startTime) / 3600000
            }
        })
        return stats
    }, [events, now])

    const formatTime = (d) => {
        return d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })
    }

    const formatDate = (d) => {
        return new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })
    }

    const activeEvent = currentClass || nextClass

    return (
        <div className="dashboard fade-in">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Tableau de Bord</h1>
                    <p className="page-subtitle">
                        {now.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                    </p>
                </div>
            </div>

            {/* Next / Current Class Widget */}
            <div className={`next-class-card card ${activeEvent ? '' : 'next-class-empty'}`}
                style={activeEvent ? { '--domain-color': getDomainInfo(activeEvent.domain).color } : {}}
            >
                {currentClass ? (
                    <>
                        <div className="next-class-badge live">
                            <span className="pulse-dot"></span> En cours
                        </div>
                        <div className="next-class-info">
                            <span className="next-class-code">{currentClass.courseCode}</span>
                            <h2 className="next-class-name">{currentClass.courseName}</h2>
                            <div className="next-class-details">
                                <span><MapPin size={14} /> {currentClass.location || '—'}</span>
                                <span><Clock size={14} /> {formatTime(currentClass.startTime)} – {formatTime(currentClass.endTime)}</span>
                                {currentClass.professor && <span><User size={14} /> {currentClass.professor}</span>}
                            </div>
                        </div>
                    </>
                ) : nextClass ? (
                    <>
                        <div className="next-class-badge upcoming">
                            <Clock size={14} /> {getCountdown(nextClass.startTime)}
                        </div>
                        <div className="next-class-info">
                            <span className="next-class-code">{nextClass.courseCode}</span>
                            <h2 className="next-class-name">{nextClass.courseName}</h2>
                            <div className="next-class-details">
                                <span><MapPin size={14} /> {nextClass.location || '—'}</span>
                                <span><Clock size={14} /> {formatTime(nextClass.startTime)} – {formatTime(nextClass.endTime)}</span>
                                {nextClass.professor && <span><User size={14} /> {nextClass.professor}</span>}
                            </div>
                        </div>
                    </>
                ) : (
                    <div className="next-class-info" style={{ textAlign: 'center' }}>
                        <Sparkles size={32} style={{ marginBottom: 8, opacity: 0.5 }} />
                        <h2 className="next-class-name">Pas de cours à venir</h2>
                        <p style={{ color: 'var(--text-secondary)', fontSize: 'var(--font-size-sm)' }}>
                            {events.length === 0 ? 'Importez votre emploi du temps dans Planning' : 'Profitez de votre temps libre ! 🎉'}
                        </p>
                    </div>
                )}
            </div>

            {/* Stats Grid */}
            <div className="stats-grid">
                <div className="stat-card card card-sm fade-in-up">
                    <BarChart3 size={20} className="stat-icon" style={{ color: 'var(--accent-emerald)' }} />
                    <div className="stat-value">{average || '—'}</div>
                    <div className="stat-label">Moyenne Générale</div>
                </div>
                <div className="stat-card card card-sm fade-in-up">
                    <CheckSquare size={20} className="stat-icon" style={{ color: 'var(--domain-cyber)' }} />
                    <div className="stat-value">{pendingTasks.length}</div>
                    <div className="stat-label">Tâches en cours</div>
                </div>
                <div className="stat-card card card-sm fade-in-up">
                    <CalendarDays size={20} className="stat-icon" style={{ color: 'var(--domain-telecom)' }} />
                    <div className="stat-value">{weekHoursStats.your}h</div>
                    <div className="stat-label">Vos cours (Promo: {weekHoursStats.promo}h)</div>
                </div>
                <div className="stat-card card card-sm fade-in-up">
                    <Book size={20} className="stat-icon" style={{ color: 'var(--domain-exam)' }} />
                    <div className="stat-value">
                        {nextExam ? formatDate(nextExam.startTime) : '—'}
                    </div>
                    <div className="stat-label">
                        {nextExam ? nextExam.courseCode : 'Prochaine éval.'}
                    </div>
                </div>
            </div>

            <div className="dashboard-grid">
                {/* Today's Schedule */}
                <div className="card fade-in-up">
                    <h3 className="card-title">
                        <CalendarDays size={18} /> Aujourd'hui
                    </h3>
                    {todayEvents.length > 0 ? (
                        <div className="today-timeline">
                            {todayEvents.map((evt, i) => {
                                const isPast = evt.endTime < now
                                const isCurrent = evt.startTime <= now && evt.endTime > now
                                const domainInfo = getDomainInfo(evt.domain)
                                return (
                                    <div key={i} className={`timeline-item ${isPast ? 'past' : ''} ${isCurrent ? 'current' : ''}`}>
                                        <div className="timeline-time">{formatTime(evt.startTime)}</div>
                                        <div className="timeline-dot" style={{ background: domainInfo.color }}></div>
                                        <div className="timeline-content">
                                            <span className="timeline-name">
                                                {evt.isControle && <Book size={12} fill="#ef4444" color="#ef4444" style={{ marginRight: 4 }} />}
                                                {evt.courseCode} — {evt.courseName}
                                            </span>
                                            <span className="timeline-room"><MapPin size={12} /> {evt.location || '—'}</span>
                                        </div>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <p className="card-empty">Pas de cours aujourd'hui 🎉</p>
                    )}
                </div>

                {/* Upcoming Deadlines */}
                <div className="card fade-in-up">
                    <h3 className="card-title">
                        <CheckSquare size={18} /> Travaux à Rendre
                    </h3>
                    {upcomingDeadlines.length > 0 ? (
                        <div className="deadline-list">
                            {upcomingDeadlines.map((task, i) => {
                                const daysLeft = Math.ceil((new Date(task.dueDate) - now) / 86400000)
                                const urgency = daysLeft < 0 ? 'overdue' : daysLeft <= 1 ? 'urgent' : daysLeft <= 3 ? 'soon' : 'ok'
                                return (
                                    <div key={i} className={`deadline-item deadline-${urgency}`}>
                                        <div className="deadline-info">
                                            <span className="deadline-title">{task.title}</span>
                                            <span className="deadline-subject">{task.subjectCode}</span>
                                        </div>
                                        <span className="deadline-date">
                                            {daysLeft < 0 ? 'En retard' : daysLeft === 0 ? 'Aujourd\'hui' : `${daysLeft}j`}
                                        </span>
                                    </div>
                                )
                            })}
                        </div>
                    ) : (
                        <p className="card-empty">Aucune tâche en attente ✅</p>
                    )}
                </div>

                {/* Weekly Workload Summary */}
                <div className="card fade-in-up">
                    <h3 className="card-title">
                        <BarChart3 size={18} /> Charge par Domaine (Semaine)
                    </h3>
                    <div className="workload-chart">
                        {Object.entries(domainStats).map(([key, stats]) => {
                            if (stats.hours === 0) return null
                            const info = getDomainInfo(stats.key)
                            const maxHours = 20
                            const width = Math.min(100, (stats.hours / maxHours) * 100)

                            return (
                                <div key={key} className="workload-item">
                                    <div className="workload-info">
                                        <span className="workload-label">{info.label}</span>
                                        <span className="workload-value">{stats.hours.toFixed(1)}h</span>
                                    </div>
                                    <div className="workload-bar-bg">
                                        <div className="workload-bar-fill" style={{ width: `${width}%`, background: info.color }}></div>
                                    </div>
                                </div>
                            )
                        })}
                        {events.length === 0 && <p className="card-empty">Importez un emploi du temps pour voir la charge</p>}
                    </div>
                </div>
            </div>
        </div>
    )
}
