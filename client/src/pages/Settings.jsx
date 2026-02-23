import { useState } from 'react'
import { useAuth } from '../context/AuthContext.jsx'
import { useTheme } from '../context/ThemeContext.jsx'

export default function Settings() {
    const { user } = useAuth()
    const { theme, toggleTheme } = useTheme()
    const [displayName, setDisplayName] = useState(user?.displayName || '')
    const [saved, setSaved] = useState(false)

    const handleSave = (e) => {
        e.preventDefault()
        // In alpha, just show saved feedback
        setSaved(true)
        setTimeout(() => setSaved(false), 2000)
    }

    return (
        <div className="fade-in" style={{ maxWidth: 600 }}>
            <div className="page-header">
                <h1>⚙️ Settings</h1>
            </div>

            <div className="card" style={{ marginBottom: 20 }}>
                <h3 style={{ marginBottom: 16 }}>Profile</h3>
                <form onSubmit={handleSave}>
                    <div className="form-group" style={{ marginBottom: 16 }}>
                        <label className="form-label">Email</label>
                        <input className="input" value={user?.email || ''} disabled style={{ opacity: 0.6 }} />
                    </div>
                    <div className="form-group" style={{ marginBottom: 16 }}>
                        <label className="form-label">Display Name</label>
                        <input className="input" value={displayName} onChange={e => setDisplayName(e.target.value)} />
                    </div>
                    <button type="submit" className="btn btn-primary">
                        {saved ? '✓ Saved' : 'Save Changes'}
                    </button>
                </form>
            </div>

            <div className="card" style={{ marginBottom: 20 }}>
                <h3 style={{ marginBottom: 16 }}>Appearance</h3>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div>
                        <div style={{ fontWeight: 500 }}>Theme</div>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                            Currently using {theme} mode
                        </div>
                    </div>
                    <button className="btn btn-secondary" onClick={toggleTheme}>
                        {theme === 'dark' ? '☀️ Switch to Light' : '🌙 Switch to Dark'}
                    </button>
                </div>
            </div>

            <div className="card">
                <h3 style={{ marginBottom: 8 }}>About</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                    ProjectFlow — Alpha Test Build 1.0<br />
                    A web-based project management system with zero AI features.
                </p>
            </div>
        </div>
    )
}
