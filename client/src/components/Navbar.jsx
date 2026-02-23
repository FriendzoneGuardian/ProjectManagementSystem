import { useLocation } from 'react-router-dom'
import { useState, useEffect, useRef } from 'react'
import api from '../utils/api'

export default function Navbar() {
    const location = useLocation()
    const [unread, setUnread] = useState(0)
    const [showNotifs, setShowNotifs] = useState(false)
    const [notifications, setNotifications] = useState([])
    const panelRef = useRef(null)

    useEffect(() => {
        api.getUnreadCount().then(d => setUnread(d.count)).catch(() => { })
        const interval = setInterval(() => {
            api.getUnreadCount().then(d => setUnread(d.count)).catch(() => { })
        }, 30000)
        return () => clearInterval(interval)
    }, [])

    useEffect(() => {
        function handleClick(e) {
            if (panelRef.current && !panelRef.current.contains(e.target)) {
                setShowNotifs(false)
            }
        }
        document.addEventListener('mousedown', handleClick)
        return () => document.removeEventListener('mousedown', handleClick)
    }, [])

    const toggleNotifs = async () => {
        if (!showNotifs) {
            const data = await api.getNotifications()
            setNotifications(data)
        }
        setShowNotifs(!showNotifs)
    }

    const markAllRead = async () => {
        await api.markAllRead()
        setUnread(0)
        setNotifications(n => n.map(x => ({ ...x, is_read: 1 })))
    }

    const getPageTitle = () => {
        const path = location.pathname
        if (path === '/dashboard') return 'Dashboard'
        if (path === '/projects') return 'Projects'
        if (path.startsWith('/projects/')) return 'Project'
        if (path === '/settings') return 'Settings'
        return 'ProjectFlow'
    }

    const formatTime = (dt) => {
        if (!dt) return ''
        const d = new Date(dt)
        const now = new Date()
        const diff = Math.floor((now - d) / 60000)
        if (diff < 1) return 'just now'
        if (diff < 60) return `${diff}m ago`
        if (diff < 1440) return `${Math.floor(diff / 60)}h ago`
        return `${Math.floor(diff / 1440)}d ago`
    }

    return (
        <header className="navbar">
            <div className="navbar-left">
                <h2 className="navbar-title">{getPageTitle()}</h2>
            </div>
            <div className="navbar-right">
                <div className="notification-btn" ref={panelRef} style={{ position: 'relative' }}>
                    <button className="btn-icon" onClick={toggleNotifs}>
                        🔔
                        {unread > 0 && <span className="notification-badge">{unread > 9 ? '9+' : unread}</span>}
                    </button>
                    {showNotifs && (
                        <div className="notifications-panel">
                            <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <strong style={{ fontSize: '0.9rem' }}>Notifications</strong>
                                {unread > 0 && (
                                    <button className="btn btn-ghost btn-sm" onClick={markAllRead}>Mark all read</button>
                                )}
                            </div>
                            {notifications.length === 0 ? (
                                <div style={{ padding: '24px', textAlign: 'center', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                                    No notifications
                                </div>
                            ) : (
                                notifications.map(n => (
                                    <div key={n.id} className={`notification-item ${!n.is_read ? 'unread' : ''}`}>
                                        <div>
                                            <div className="notification-message">{n.message}</div>
                                            <div className="notification-time">{formatTime(n.created_at)}</div>
                                        </div>
                                    </div>
                                ))
                            )}
                        </div>
                    )}
                </div>
            </div>
        </header>
    )
}
