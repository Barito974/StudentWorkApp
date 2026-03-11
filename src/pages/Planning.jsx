import { useState, useEffect, useMemo, useRef } from 'react'
import {
    ChevronLeft,
    ChevronRight,
    Upload,
    Filter,
    MapPin,
    Clock,
    AlertTriangle,
    Wifi,
    CalendarDays,
    Book,
} from 'lucide-react'
import { parseICSFile, extractGroups } from '../utils/icsParser'
import { getEvents, saveEvents, getPreferences, savePreferences } from '../utils/storage'
import { getDomainInfo } from '../data/subjects'
import { isEventVisible } from '../utils/groupHierarchy'
import { calculateEventColumns } from '../utils/layout'
import { useToast } from '../components/Toast'
import './Planning.css'

const DAYS = ['LUNDI', 'MARDI', 'MERCREDI', 'JEUDI', 'VENDREDI', 'SAMEDI']
const HOURS = Array.from({ length: 11 }, (_, i) => i + 8) // 8h to 18h

export default function Planning() {
    const [events, setEvents] = useState([])
    const [weekOffset, setWeekOffset] = useState(0)
    const [groupFilter, setGroupFilter] = useState('')
    const [groups, setGroups] = useState([])
    const fileInputRef = useRef(null)
    const addToast = useToast()

    useEffect(() => {
        const stored = getEvents()
        setEvents(stored)
        setGroups(extractGroups(stored))
        const prefs = getPreferences()
        if (prefs.groupFilter) setGroupFilter(prefs.groupFilter)
    }, [])

    // Current week dates
    const weekDates = useMemo(() => {
        const today = new Date()
        const monday = new Date(today)
        monday.setDate(today.getDate() - today.getDay() + 1 + weekOffset * 7)
        monday.setHours(0, 0, 0, 0)
        return DAYS.map((_, i) => {
            const d = new Date(monday)
            d.setDate(monday.getDate() + i)
            return d
        })
    }, [weekOffset])

    const weekLabel = useMemo(() => {
        const start = weekDates[0]
        const end = weekDates[4] // Friday
        const startStr = start.toLocaleDateString('fr-FR', { day: 'numeric' })
        const endStr = end.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })
        return `Semaine du ${startStr} au ${endStr}`
    }, [weekDates])

    // Filter events for this week
    const weekEvents = useMemo(() => {
        const start = weekDates[0]
        const end = new Date(weekDates[5])
        end.setHours(23, 59, 59)

        return events.filter(e => {
            if (e.startTime < start || e.startTime > end) return false
            return isEventVisible(e.groups, groupFilter)
        })
    }, [events, weekDates, groupFilter])

    const handleImport = async (e) => {
        const file = e.target.files?.[0]
        if (!file) return
        try {
            const text = await file.text()
            const parsed = parseICSFile(text)
            saveEvents(parsed)
            setEvents(parsed)
            setGroups(extractGroups(parsed))
            addToast(`${parsed.length} événements importés !`, 'success')
        } catch (err) {
            addToast('Erreur lors de l\'import', 'error')
            console.error(err)
        }
        e.target.value = ''
    }

    const handleGroupChange = (value) => {
        setGroupFilter(value)
        const prefs = getPreferences()
        savePreferences({ ...prefs, groupFilter: value })
    }

    const isToday = (date) => {
        const today = new Date()
        return date.getDate() === today.getDate() &&
            date.getMonth() === today.getMonth() &&
            date.getFullYear() === today.getFullYear()
    }

    const getEventStyle = (evt) => {
        const dayIndex = evt.startTime.getDay() - 1 // 0=Mon
        if (dayIndex < 0 || dayIndex > 5) return null

        const startHour = evt.startTime.getHours() + evt.startTime.getMinutes() / 60
        const endHour = evt.endTime.getHours() + evt.endTime.getMinutes() / 60
        const top = (startHour - 8) * 60 // px from top  (1 hour = 60px)
        const height = (endHour - startHour) * 60

        // Handle overlap layout
        const width = 100 / (evt.totalCols || 1)
        const left = (evt.colIndex || 0) * width

        return {
            top: `${top}px`,
            height: `${height}px`,
            left: `${left}%`,
            width: `${width}%`
        }
    }

    const formatTime = (d) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })

    return (
        <div className="planning fade-in">
            <div className="page-header">
                <div>
                    <h1 className="page-title">Planning</h1>
                    <p className="page-subtitle">{weekLabel}</p>
                </div>
                <div className="planning-actions">
                    {groups.length > 0 && (
                        <div className="filter-group">
                            <Filter size={14} />
                            <select
                                className="select"
                                value={groupFilter}
                                onChange={e => handleGroupChange(e.target.value)}
                            >
                                <option value="">Tous les groupes</option>
                                {groups.map(g => (
                                    <option key={g} value={g}>{g}</option>
                                ))}
                            </select>
                        </div>
                    )}
                    <input
                        ref={fileInputRef}
                        type="file"
                        accept=".ics"
                        onChange={handleImport}
                        style={{ display: 'none' }}
                    />
                    <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
                        <Upload size={16} /> Importer
                    </button>
                </div>
            </div>

            {/* Week Navigation */}
            <div className="week-nav">
                <button className="btn btn-ghost" onClick={() => setWeekOffset(w => w - 1)}>
                    <ChevronLeft size={18} />
                </button>
                <button className="btn btn-secondary btn-sm" onClick={() => setWeekOffset(0)}>
                    Aujourd'hui
                </button>
                <button className="btn btn-ghost" onClick={() => setWeekOffset(w => w + 1)}>
                    <ChevronRight size={18} />
                </button>
            </div>

            {/* Calendar Grid */}
            {events.length === 0 ? (
                <div className="empty-state card">
                    <CalendarDays size={48} className="empty-state-icon" />
                    <h3 className="empty-state-title">Aucun emploi du temps</h3>
                    <p className="empty-state-text">
                        Importez votre fichier .ics exporté depuis ADE pour voir votre planning ici.
                    </p>
                    <button className="btn btn-primary" onClick={() => fileInputRef.current?.click()}>
                        <Upload size={16} /> Importer mon emploi du temps
                    </button>
                </div>
            ) : (
                <div className="calendar-container card" style={{ padding: 0 }}>
                    <div className="calendar-grid">
                        {/* Header */}
                        <div className="calendar-header">
                            <div className="calendar-corner"></div>
                            {DAYS.map((day, i) => (
                                <div key={day} className={`calendar-day-header ${isToday(weekDates[i]) ? 'today' : ''}`}>
                                    <span className="day-name">{day}</span>
                                    <span className="day-number">{weekDates[i].getDate()}</span>
                                </div>
                            ))}
                        </div>

                        {/* Body */}
                        <div className="calendar-body">
                            {/* Time Labels */}
                            <div className="time-column">
                                {HOURS.map(h => (
                                    <div key={h} className="time-label">{`${h}h00`}</div>
                                ))}
                            </div>

                            {/* Day Columns */}
                            {DAYS.map((day, dayIdx) => {
                                const rawDayEvents = weekEvents.filter(e => {
                                    const d = e.startTime.getDay() - 1
                                    return d === dayIdx
                                })

                                const dayEvents = calculateEventColumns(rawDayEvents)

                                return (
                                    <div key={day} className={`day-column ${isToday(weekDates[dayIdx]) ? 'today-column' : ''}`}>
                                        {/* Hour lines */}
                                        {HOURS.map(h => (
                                            <div key={h} className="hour-line"></div>
                                        ))}

                                        {/* Events */}
                                        {dayEvents.map((evt, i) => {
                                            const style = getEventStyle(evt)
                                            if (!style) return null
                                            const domain = getDomainInfo(evt.domain)

                                            return (
                                                <div
                                                    key={i}
                                                    className={`cal-event ${evt.isControle ? 'cal-event-exam' : ''}`}
                                                    style={{
                                                        ...style,
                                                        '--evt-color': domain.color,
                                                        '--evt-bg': domain.bg,
                                                    }}
                                                    title={`${evt.courseCode} ${evt.courseName}\n${evt.location}\n${evt.professor}`}
                                                >
                                                    <div className="cal-event-inner">
                                                        <div className="cal-event-top">
                                                            <span className="cal-event-code">
                                                                {evt.courseCode}
                                                            </span>
                                                            {evt.eventType && !['CM', 'VACANCES', 'SPORT'].includes(evt.eventType) && (
                                                                <span className={`cal-event-type cal-type-${evt.eventType.toLowerCase()}`}>
                                                                    {evt.eventType}
                                                                </span>
                                                            )}
                                                        </div>
                                                        <span className="cal-event-name">{evt.courseName}</span>
                                                        <div className="cal-event-meta">
                                                            {evt.location && (
                                                                <span><MapPin size={10} /> {evt.location}</span>
                                                            )}
                                                            <span><Clock size={10} /> {formatTime(evt.startTime)} – {formatTime(evt.endTime)}</span>
                                                        </div>
                                                        {evt.professor && (
                                                            <span className="cal-event-prof">{evt.professor}</span>
                                                        )}
                                                        {!groupFilter && evt.groups.length > 0 && (
                                                            <span className="cal-event-group">👤 {evt.groups.join(', ')}</span>
                                                        )}
                                                        {evt.isControle && (
                                                            <div className="cal-event-exam-indicator">
                                                                <Book size={12} fill="#ef4444" color="#ef4444" />
                                                            </div>
                                                        )}
                                                        {evt.isDistanciel && (
                                                            <span className="cal-event-remote"><Wifi size={10} /> Distanciel</span>
                                                        )}
                                                    </div>
                                                </div>
                                            )
                                        })}
                                    </div>
                                )
                            })}
                        </div>
                    </div>
                </div>
            )}
        </div>
    )
}
