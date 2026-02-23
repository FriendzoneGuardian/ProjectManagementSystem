const API_BASE = '/api';

async function request(endpoint, options = {}) {
    const config = {
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        ...options,
    };

    if (config.body && typeof config.body === 'object' && !(config.body instanceof FormData)) {
        config.body = JSON.stringify(config.body);
    }

    const res = await fetch(`${API_BASE}${endpoint}`, config);
    const data = await res.json();

    if (!res.ok) {
        throw new Error(data.error || 'Request failed');
    }

    return data;
}

const api = {
    // Auth
    login: (email, password) => request('/auth/login', { method: 'POST', body: { email, password } }),
    register: (email, password, displayName) => request('/auth/register', { method: 'POST', body: { email, password, displayName } }),
    logout: () => request('/auth/logout', { method: 'POST' }),
    me: () => request('/auth/me'),

    // Projects
    getProjects: () => request('/projects'),
    getProject: (id) => request(`/projects/${id}`),
    createProject: (data) => request('/projects', { method: 'POST', body: data }),
    updateProject: (id, data) => request(`/projects/${id}`, { method: 'PUT', body: data }),
    deleteProject: (id) => request(`/projects/${id}`, { method: 'DELETE' }),
    toggleFavorite: (id) => request(`/projects/${id}/favorite`, { method: 'POST' }),
    getActivity: (id) => request(`/projects/${id}/activity`),

    // Tasks
    getTasks: (projectId) => request(`/tasks?projectId=${projectId}`),
    getMyTasks: () => request('/tasks/my'),
    createTask: (data) => request('/tasks', { method: 'POST', body: data }),
    updateTask: (id, data) => request(`/tasks/${id}`, { method: 'PUT', body: data }),
    deleteTask: (id) => request(`/tasks/${id}`, { method: 'DELETE' }),
    moveTask: (id, columnId, position) => request(`/tasks/${id}/move`, { method: 'PUT', body: { columnId, position } }),

    // Comments
    getComments: (taskId) => request(`/comments?taskId=${taskId}`),
    createComment: (taskId, body) => request('/comments', { method: 'POST', body: { taskId, body } }),
    deleteComment: (id) => request(`/comments/${id}`, { method: 'DELETE' }),

    // Notifications
    getNotifications: () => request('/notifications'),
    getUnreadCount: () => request('/notifications/unread-count'),
    markRead: (id) => request(`/notifications/${id}/read`, { method: 'PUT' }),
    markAllRead: () => request('/notifications/read-all', { method: 'PUT' }),
};

export default api;
