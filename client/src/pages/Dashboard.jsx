import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '../context/AuthContext.jsx'
import api from '../utils/api'

export default function Dashboard() {
    const { user } = useAuth()
    const [myTasks, setMyTasks] = useState([])
    const [projects, setProjects] = useState([])
    const [loading, setLoading] = useState(true)

    useEffect(() => {
        Promise.all([
            api.getMyTasks().catch(() => []),
            api.getProjects().catch(() => [])
        ]).then(([tasks, projs]) => {
            setMyTasks(tasks)
            setProjects(projs)
        }).finally(() => setLoading(false))
    }, [])

    const urgentTasks = myTasks.filter(t => t.priority === 'urgent' || t.priority === 'high')
    const overdueTasks = myTasks.filter(t => t.due_date && new Date(t.due_date) < new Date())

    const formatDate = (d) => {
        if (!d) return '—'
        return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }

    if (loading) return <div className="loading-screen"><div className="loading-spinner"></div></div>

    return (
        <div className="fade-in">
            <div className="dashboard-header">
                <h1>👋 Welcome, {user?.displayName}</h1>
                <p>Here's what's happening across your projects</p>
            </div>

            <div className="dashboard-stats">
                <div className="card stat-card">
                    <div className="stat-value">{projects.length}</div>
                    <div className="stat-label">Active Projects</div>
                </div>
                <div className="card stat-card">
                    <div className="stat-value">{myTasks.length}</div>
                    <div className="stat-label">My Tasks</div>
                </div>
                <div className="card stat-card">
                    <div className="stat-value">{urgentTasks.length}</div>
                    <div className="stat-label">High Priority</div>
                </div>
                <div className="card stat-card">
                    <div className="stat-value">{overdueTasks.length}</div>
                    <div className="stat-label">Overdue</div>
                </div>
            </div>

            <div className="page-header">
                <h2>📋 My Tasks</h2>
            </div>

            {myTasks.length === 0 ? (
                <div className="empty-state">
                    <div className="empty-state-icon">🎯</div>
                    <h3>No tasks assigned yet</h3>
                    <p>Create a project and add some tasks to get started</p>
                </div>
            ) : (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    <table className="list-table">
                        <thead>
                            <tr>
                                <th>Task</th>
                                <th>Project</th>
                                <th>Priority</th>
                                <th>Status</th>
                                <th>Due</th>
                            </tr>
                        </thead>
                        <tbody>
                            {myTasks.map(task => (
                                <tr key={task.id}>
                                    <td className="task-title-cell">
                                        <Link to={`/projects/${task.project_id}`} style={{ color: 'inherit', textDecoration: 'none' }}>
                                            {task.title}
                                        </Link>
                                    </td>
                                    <td>
                                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
                                            <span className="project-dot" style={{ background: task.project_color }}></span>
                                            {task.project_name}
                                        </span>
                                    </td>
                                    <td><span className={`badge badge-priority-${task.priority}`}>{task.priority}</span></td>
                                    <td><span className="badge badge-status">{task.status?.replace('_', ' ')}</span></td>
                                    <td className={task.due_date && new Date(task.due_date) < new Date() ? 'overdue' : ''} style={{ color: task.due_date && new Date(task.due_date) < new Date() ? 'var(--danger)' : 'inherit' }}>
                                        {formatDate(task.due_date)}
                                    </td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}
        </div>
    )
}
