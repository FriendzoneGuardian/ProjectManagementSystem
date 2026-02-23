import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import Modal from '../components/Modal.jsx'
import api from '../utils/api'

const COLORS = ['#4F46E5', '#7C3AED', '#2563EB', '#0891B2', '#059669', '#D97706', '#DC2626', '#DB2777']

export default function ProjectList() {
    const [projects, setProjects] = useState([])
    const [showCreate, setShowCreate] = useState(false)
    const [name, setName] = useState('')
    const [description, setDescription] = useState('')
    const [color, setColor] = useState('#4F46E5')
    const [loading, setLoading] = useState(true)

    const loadProjects = () => {
        api.getProjects()
            .then(setProjects)
            .catch(() => { })
            .finally(() => setLoading(false))
    }

    useEffect(() => { loadProjects() }, [])

    const handleCreate = async (e) => {
        e.preventDefault()
        if (!name.trim()) return
        await api.createProject({ name, description, color })
        setName('')
        setDescription('')
        setColor('#4F46E5')
        setShowCreate(false)
        loadProjects()
    }

    const toggleFav = async (id) => {
        await api.toggleFavorite(id)
        loadProjects()
    }

    if (loading) return <div className="loading-screen"><div className="loading-spinner"></div></div>

    return (
        <div className="fade-in">
            <div className="page-header">
                <h1>📁 Projects</h1>
                <button className="btn btn-primary" onClick={() => setShowCreate(true)}>
                    ＋ New Project
                </button>
            </div>

            {projects.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">📂</div>
                    <h3>No projects yet</h3>
                    <p>Create your first project to get started</p>
                    <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={() => setShowCreate(true)}>
                        Create Project
                    </button>
                </div>
            ) : (
                <div className="projects-grid">
                    {projects.map(p => (
                        <Link key={p.id} to={`/projects/${p.id}`} style={{ textDecoration: 'none' }}>
                            <div className="card project-card">
                                <div className="project-card-accent" style={{ background: p.color || '#4F46E5' }}></div>
                                <div className="project-card-body">
                                    <div className="project-card-name">{p.name}</div>
                                    <div className="project-card-desc">{p.description || 'No description'}</div>
                                    <div className="project-card-stats">
                                        <span className="project-card-stat"><strong>{p.task_count || 0}</strong> tasks</span>
                                        <span className="project-card-stat"><strong>{p.done_count || 0}</strong> done</span>
                                    </div>
                                </div>
                                <span
                                    className={`project-card-star ${p.is_favorite ? 'active' : ''}`}
                                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); toggleFav(p.id) }}
                                >
                                    {p.is_favorite ? '★' : '☆'}
                                </span>
                            </div>
                        </Link>
                    ))}
                </div>
            )}

            <Modal isOpen={showCreate} onClose={() => setShowCreate(false)} title="Create Project">
                <form onSubmit={handleCreate}>
                    <div className="modal-body">
                        <div className="form-group" style={{ marginBottom: 16 }}>
                            <label className="form-label">Project Name</label>
                            <input className="input" placeholder="My Awesome Project" value={name} onChange={e => setName(e.target.value)} required />
                        </div>
                        <div className="form-group" style={{ marginBottom: 16 }}>
                            <label className="form-label">Description</label>
                            <textarea className="textarea" placeholder="What is this project about?" value={description} onChange={e => setDescription(e.target.value)} />
                        </div>
                        <div className="form-group">
                            <label className="form-label">Color</label>
                            <div style={{ display: 'flex', gap: 8, marginTop: 4 }}>
                                {COLORS.map(c => (
                                    <button
                                        key={c}
                                        type="button"
                                        onClick={() => setColor(c)}
                                        style={{
                                            width: 32, height: 32, borderRadius: '50%', background: c,
                                            border: color === c ? '3px solid var(--text-primary)' : '3px solid transparent',
                                            cursor: 'pointer', transition: 'all 150ms ease'
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={() => setShowCreate(false)}>Cancel</button>
                        <button type="submit" className="btn btn-primary">Create Project</button>
                    </div>
                </form>
            </Modal>
        </div>
    )
}
