import { useState, useEffect, useRef } from 'react'
import { useParams } from 'react-router-dom'
import Modal from '../components/Modal.jsx'
import api from '../utils/api'

export default function ProjectBoard() {
    const { id } = useParams()
    const [project, setProject] = useState(null)
    const [tasks, setTasks] = useState([])
    const [view, setView] = useState('board')
    const [showCreateTask, setShowCreateTask] = useState(false)
    const [selectedTask, setSelectedTask] = useState(null)
    const [comments, setComments] = useState([])
    const [commentText, setCommentText] = useState('')
    const [loading, setLoading] = useState(true)
    const dragItem = useRef(null)

    // New task form
    const [newTitle, setNewTitle] = useState('')
    const [newDesc, setNewDesc] = useState('')
    const [newPriority, setNewPriority] = useState('medium')
    const [newDue, setNewDue] = useState('')
    const [newColumnId, setNewColumnId] = useState(null)

    const load = async () => {
        try {
            const [proj, taskList] = await Promise.all([
                api.getProject(id),
                api.getTasks(id)
            ])
            setProject(proj)
            setTasks(taskList)
            if (proj.columns?.length > 0 && !newColumnId) {
                setNewColumnId(proj.columns[0].id)
            }
        } catch (err) {
            console.error(err)
        } finally {
            setLoading(false)
        }
    }

    useEffect(() => { load() }, [id])

    // Kanban drag & drop
    const handleDragStart = (e, task) => {
        dragItem.current = task
        e.dataTransfer.effectAllowed = 'move'
        e.target.classList.add('dragging')
    }

    const handleDragEnd = (e) => {
        e.target.classList.remove('dragging')
        dragItem.current = null
    }

    const handleDragOver = (e) => {
        e.preventDefault()
        e.currentTarget.classList.add('drag-over')
    }

    const handleDragLeave = (e) => {
        e.currentTarget.classList.remove('drag-over')
    }

    const handleDrop = async (e, columnId) => {
        e.preventDefault()
        e.currentTarget.classList.remove('drag-over')
        if (!dragItem.current) return

        const task = dragItem.current
        if (task.column_id === columnId) return

        // Update status based on column
        const col = project.columns.find(c => c.id === columnId)
        let newStatus = 'todo'
        if (col) {
            const name = col.name.toLowerCase()
            if (name.includes('progress')) newStatus = 'in_progress'
            else if (name.includes('review')) newStatus = 'in_review'
            else if (name.includes('done')) newStatus = 'done'
        }

        await api.moveTask(task.id, columnId, 0)
        await api.updateTask(task.id, { status: newStatus })
        load()
    }

    // Create task
    const handleCreateTask = async (e) => {
        e.preventDefault()
        if (!newTitle.trim()) return
        await api.createTask({
            projectId: parseInt(id),
            columnId: newColumnId,
            title: newTitle,
            description: newDesc,
            priority: newPriority,
            dueDate: newDue || null
        })
        setNewTitle('')
        setNewDesc('')
        setNewPriority('medium')
        setNewDue('')
        setShowCreateTask(false)
        load()
    }

    // Task detail
    const openTask = async (task) => {
        setSelectedTask(task)
        const c = await api.getComments(task.id)
        setComments(c)
    }

    const handleAddComment = async () => {
        if (!commentText.trim()) return
        const c = await api.createComment(selectedTask.id, commentText)
        setComments([...comments, c])
        setCommentText('')
    }

    const handleDeleteTask = async (taskId) => {
        if (!confirm('Delete this task?')) return
        await api.deleteTask(taskId)
        setSelectedTask(null)
        load()
    }

    const formatDate = (d) => {
        if (!d) return '—'
        return new Date(d).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
    }

    const isOverdue = (d) => d && new Date(d) < new Date()

    // Sort for list view
    const [sortField, setSortField] = useState('position')
    const [sortDir, setSortDir] = useState('asc')

    const sortedTasks = [...tasks].sort((a, b) => {
        let va = a[sortField], vb = b[sortField]
        if (sortField === 'priority') {
            const order = { urgent: 0, high: 1, medium: 2, low: 3 }
            va = order[va] ?? 2
            vb = order[vb] ?? 2
        }
        if (va < vb) return sortDir === 'asc' ? -1 : 1
        if (va > vb) return sortDir === 'asc' ? 1 : -1
        return 0
    })

    const toggleSort = (field) => {
        if (sortField === field) {
            setSortDir(d => d === 'asc' ? 'desc' : 'asc')
        } else {
            setSortField(field)
            setSortDir('asc')
        }
    }

    if (loading) return <div className="loading-screen"><div className="loading-spinner"></div></div>
    if (!project) return <div className="empty-state"><h3>Project not found</h3></div>

    const getTasksForColumn = (colId) => tasks.filter(t => t.column_id === colId)

    return (
        <div className="fade-in">
            <div className="page-header">
                <h1>
                    <span className="project-dot" style={{ background: project.color, width: 14, height: 14 }}></span>
                    {project.name}
                </h1>
                <div className="page-actions">
                    <div className="tabs project-tabs">
                        <button className={`tab ${view === 'board' ? 'active' : ''}`} onClick={() => setView('board')}>Board</button>
                        <button className={`tab ${view === 'list' ? 'active' : ''}`} onClick={() => setView('list')}>List</button>
                    </div>
                    <button className="btn btn-primary" onClick={() => setShowCreateTask(true)}>＋ Add Task</button>
                </div>
            </div>

            {/* Board View */}
            {view === 'board' && (
                <div className="board">
                    {project.columns?.map(col => (
                        <div
                            key={col.id}
                            className="board-column"
                            onDragOver={handleDragOver}
                            onDragLeave={handleDragLeave}
                            onDrop={e => handleDrop(e, col.id)}
                        >
                            <div className="board-column-header">
                                <div className="board-column-title">
                                    {col.name}
                                    <span className="board-column-count">{getTasksForColumn(col.id).length}</span>
                                </div>
                                <button className="btn-icon" onClick={() => { setNewColumnId(col.id); setShowCreateTask(true) }}>＋</button>
                            </div>
                            <div className="board-column-cards">
                                {getTasksForColumn(col.id).map(task => (
                                    <div
                                        key={task.id}
                                        className="task-card"
                                        draggable
                                        onDragStart={e => handleDragStart(e, task)}
                                        onDragEnd={handleDragEnd}
                                        onClick={() => openTask(task)}
                                    >
                                        <div className="task-card-title">{task.title}</div>
                                        <div className="task-card-meta">
                                            <span className={`badge badge-priority-${task.priority}`}>{task.priority}</span>
                                            {task.due_date && (
                                                <span className={`task-card-due ${isOverdue(task.due_date) ? 'overdue' : ''}`}>
                                                    📅 {formatDate(task.due_date)}
                                                </span>
                                            )}
                                            {task.assignee_names && (
                                                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                                                    👤 {task.assignee_names}
                                                </span>
                                            )}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* List View */}
            {view === 'list' && (
                <div className="card" style={{ padding: 0, overflow: 'hidden' }}>
                    {tasks.length === 0 ? (
                        <div className="empty-state">
                            <div className="empty-state-icon">📝</div>
                            <h3>No tasks yet</h3>
                            <p>Add your first task to this project</p>
                        </div>
                    ) : (
                        <table className="list-table">
                            <thead>
                                <tr>
                                    <th onClick={() => toggleSort('title')}>Task {sortField === 'title' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                                    <th onClick={() => toggleSort('status')}>Status {sortField === 'status' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                                    <th onClick={() => toggleSort('priority')}>Priority {sortField === 'priority' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                                    <th onClick={() => toggleSort('due_date')}>Due {sortField === 'due_date' ? (sortDir === 'asc' ? '↑' : '↓') : ''}</th>
                                    <th>Assignee</th>
                                </tr>
                            </thead>
                            <tbody>
                                {sortedTasks.map(task => (
                                    <tr key={task.id} onClick={() => openTask(task)} style={{ cursor: 'pointer' }}>
                                        <td className="task-title-cell">{task.title}</td>
                                        <td><span className="badge badge-status">{task.status?.replace('_', ' ')}</span></td>
                                        <td><span className={`badge badge-priority-${task.priority}`}>{task.priority}</span></td>
                                        <td style={{ color: isOverdue(task.due_date) ? 'var(--danger)' : 'inherit' }}>{formatDate(task.due_date)}</td>
                                        <td>{task.assignee_names || '—'}</td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    )}
                </div>
            )}

            {/* Create Task Modal */}
            <Modal isOpen={showCreateTask} onClose={() => setShowCreateTask(false)} title="Create Task">
                <form onSubmit={handleCreateTask}>
                    <div className="modal-body">
                        <div className="form-group" style={{ marginBottom: 16 }}>
                            <label className="form-label">Title</label>
                            <input className="input" placeholder="What needs to be done?" value={newTitle} onChange={e => setNewTitle(e.target.value)} required />
                        </div>
                        <div className="form-group" style={{ marginBottom: 16 }}>
                            <label className="form-label">Description</label>
                            <textarea className="textarea" placeholder="Add details..." value={newDesc} onChange={e => setNewDesc(e.target.value)} />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
                            <div className="form-group">
                                <label className="form-label">Column</label>
                                <select className="select" value={newColumnId || ''} onChange={e => setNewColumnId(parseInt(e.target.value))}>
                                    {project.columns?.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Priority</label>
                                <select className="select" value={newPriority} onChange={e => setNewPriority(e.target.value)}>
                                    <option value="low">Low</option>
                                    <option value="medium">Medium</option>
                                    <option value="high">High</option>
                                    <option value="urgent">Urgent</option>
                                </select>
                            </div>
                            <div className="form-group">
                                <label className="form-label">Due Date</label>
                                <input className="input" type="date" value={newDue} onChange={e => setNewDue(e.target.value)} />
                            </div>
                        </div>
                    </div>
                    <div className="modal-footer">
                        <button type="button" className="btn btn-secondary" onClick={() => setShowCreateTask(false)}>Cancel</button>
                        <button type="submit" className="btn btn-primary">Create Task</button>
                    </div>
                </form>
            </Modal>

            {/* Task Detail Modal */}
            <Modal isOpen={!!selectedTask} onClose={() => setSelectedTask(null)} title={selectedTask?.title || ''} large>
                {selectedTask && (
                    <>
                        <div className="modal-body">
                            <div className="task-detail">
                                <div className="task-detail-main">
                                    <div className="task-detail-description">
                                        {selectedTask.description || 'No description provided'}
                                    </div>

                                    <div className="task-detail-comments">
                                        <h3>💬 Comments</h3>
                                        {comments.length === 0 ? (
                                            <p style={{ color: 'var(--text-muted)', fontSize: '0.85rem', marginTop: 8 }}>No comments yet</p>
                                        ) : (
                                            comments.map(c => (
                                                <div key={c.id} className="comment">
                                                    <div className="avatar avatar-sm">{c.display_name?.[0]?.toUpperCase() || '?'}</div>
                                                    <div className="comment-body">
                                                        <div className="comment-header">
                                                            <span className="comment-author">{c.display_name}</span>
                                                            <span className="comment-time">{formatDate(c.created_at)}</span>
                                                        </div>
                                                        <div className="comment-text">{c.body}</div>
                                                    </div>
                                                </div>
                                            ))
                                        )}
                                        <div className="comment-input-row">
                                            <input
                                                className="input"
                                                placeholder="Write a comment..."
                                                value={commentText}
                                                onChange={e => setCommentText(e.target.value)}
                                                onKeyDown={e => e.key === 'Enter' && handleAddComment()}
                                            />
                                            <button className="btn btn-primary btn-sm" onClick={handleAddComment}>Send</button>
                                        </div>
                                    </div>
                                </div>

                                <div className="task-detail-sidebar">
                                    <div className="task-detail-field">
                                        <span className="task-detail-field-label">Status</span>
                                        <span className="badge badge-status">{selectedTask.status?.replace('_', ' ')}</span>
                                    </div>
                                    <div className="task-detail-field">
                                        <span className="task-detail-field-label">Priority</span>
                                        <span className={`badge badge-priority-${selectedTask.priority}`}>{selectedTask.priority}</span>
                                    </div>
                                    <div className="task-detail-field">
                                        <span className="task-detail-field-label">Due Date</span>
                                        <span className="task-detail-field-value">{formatDate(selectedTask.due_date)}</span>
                                    </div>
                                    <div className="task-detail-field">
                                        <span className="task-detail-field-label">Assignees</span>
                                        <span className="task-detail-field-value">{selectedTask.assignee_names || 'Unassigned'}</span>
                                    </div>
                                    <div className="task-detail-field">
                                        <span className="task-detail-field-label">Column</span>
                                        <span className="task-detail-field-value">{selectedTask.column_name || '—'}</span>
                                    </div>
                                    <hr style={{ border: 'none', borderTop: '1px solid var(--border)' }} />
                                    <button className="btn btn-danger btn-sm" onClick={() => handleDeleteTask(selectedTask.id)}>
                                        🗑 Delete Task
                                    </button>
                                </div>
                            </div>
                        </div>
                    </>
                )}
            </Modal>
        </div>
    )
}
