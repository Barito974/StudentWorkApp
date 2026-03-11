import { useState } from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
    Home,
    Calendar,
    BarChart3,
    CheckSquare,
    BookOpen,
    Settings,
    GraduationCap,
    ChevronLeft,
    ChevronRight,
} from 'lucide-react'
import { getPreferences } from '../utils/storage'
import { getYearLabel } from '../data/subjects'
import './Sidebar.css'

const navItems = [
    { path: '/', icon: Home, label: 'Tableau de Bord' },
    { path: '/planning', icon: Calendar, label: 'Planning' },
    { path: '/notes', icon: BarChart3, label: 'Notes' },
    { path: '/travaux', icon: CheckSquare, label: 'Travaux' },
    { path: '/ressources', icon: BookOpen, label: 'Ressources' },
    { path: '/settings', icon: Settings, label: 'Paramètres' },
]

export default function Sidebar() {
    const [collapsed, setCollapsed] = useState(false)
    const location = useLocation()

    // Get dynamic year and semester
    const prefs = getPreferences()
    const yearLabel = getYearLabel(prefs.year, prefs.currentSemester) || 'BUT RT'

    return (
        <aside className={`sidebar ${collapsed ? 'sidebar-collapsed' : ''}`}>
            <div className="sidebar-header">
                <div className="sidebar-brand">
                    <div className="sidebar-logo">
                        <GraduationCap size={24} />
                    </div>
                    {!collapsed && <span className="sidebar-title">StudentWork</span>}
                </div>
                <button
                    className="sidebar-toggle"
                    onClick={() => setCollapsed(!collapsed)}
                    aria-label={collapsed ? 'Étendre le menu' : 'Réduire le menu'}
                >
                    {collapsed ? <ChevronRight size={16} /> : <ChevronLeft size={16} />}
                </button>
            </div>

            <nav className="sidebar-nav">
                {navItems.map(({ path, icon: Icon, label }) => (
                    <NavLink
                        key={path}
                        to={path}
                        className={({ isActive }) =>
                            `sidebar-link ${isActive ? 'sidebar-link-active' : ''}`
                        }
                        title={collapsed ? label : undefined}
                    >
                        <Icon size={20} />
                        {!collapsed && <span>{label}</span>}
                    </NavLink>
                ))}
            </nav>

            {!collapsed && (
                <div className="sidebar-footer">
                    <p className="sidebar-version">v1.1 — {yearLabel}</p>
                </div>
            )}
        </aside>
    )
}
