import { NavLink, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'
import { useState, useEffect } from 'react'
import api from '../utils/api'

export default function Sidebar() {
    const { user, logout } = useAuth()
    const { theme, toggleTheme } = useTheme()
    const location = useLocation()
    const [projects, setProjects] = useState([])

    useEffect(() => {
        api.getProjects()
            .then(setProjects)
            .catch(() => { })
    }, [location.pathname])

    const getInitials = (name) => {
        if (!name) return '?'
        return name.split(' ').map(w => w[0]).join('').toUpperCase().slice(0, 2)
    }

    return (
        <aside className="sidebar">
            <div className="sidebar-header">
                <div className="sidebar-logo">PF</div>
                <span className="sidebar-brand">ProjectFlow</span>
            </div>

            <nav className="sidebar-nav">
                <div className="sidebar-section">
                    <div className="sidebar-section-title">Main</div>
                    <NavLink to="/dashboard" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="sidebar-link-icon">📊</span>
                        Dashboard
                    </NavLink>
                    <NavLink to="/projects" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="sidebar-link-icon">📁</span>
                        Projects
                    </NavLink>
                </div>

                {projects.length > 0 && (
                    <div className="sidebar-section">
                        <div className="sidebar-section-title">Your Projects</div>
                        {projects.slice(0, 8).map(p => (
                            <NavLink
                                key={p.id}
                                to={`/projects/${p.id}`}
                                className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}
                            >
                                <span className="project-dot" style={{ background: p.color || '#4F46E5' }}></span>
                                {p.name}
                            </NavLink>
                        ))}
                    </div>
                )}

                <div className="sidebar-section">
                    <div className="sidebar-section-title">Settings</div>
                    <NavLink to="/settings" className={({ isActive }) => `sidebar-link ${isActive ? 'active' : ''}`}>
                        <span className="sidebar-link-icon">⚙️</span>
                        Settings
                    </NavLink>
                    <button className="sidebar-link" onClick={toggleTheme} style={{ border: 'none', width: '100%', textAlign: 'left', background: 'none' }}>
                        <span className="sidebar-link-icon">{theme === 'dark' ? '☀️' : '🌙'}</span>
                        {theme === 'dark' ? 'Light Mode' : 'Dark Mode'}
                    </button>
                </div>
            </nav>

            <div className="sidebar-footer">
                <div className="sidebar-user" onClick={logout}>
                    <div className="avatar">{getInitials(user?.displayName)}</div>
                    <div className="sidebar-user-info">
                        <div className="sidebar-user-name">{user?.displayName}</div>
                        <div className="sidebar-user-email">{user?.email}</div>
                    </div>
                    <span style={{ fontSize: '0.9rem', opacity: 0.5 }}>🚪</span>
                </div>
            </div>
        </aside>
    )
}
