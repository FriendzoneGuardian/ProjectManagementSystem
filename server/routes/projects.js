const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/projects — list all projects for current user
router.get('/', auth, async (req, res) => {
    try {
        const [projects] = await db.query(`
      SELECT p.*, pm.role,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id) as task_count,
        (SELECT COUNT(*) FROM tasks t WHERE t.project_id = p.id AND t.status = 'done') as done_count,
        IF(f.user_id IS NOT NULL, 1, 0) as is_favorite
      FROM projects p
      JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
      LEFT JOIN favorites f ON f.project_id = p.id AND f.user_id = ?
      WHERE p.archived = 0
      ORDER BY is_favorite DESC, p.created_at DESC
    `, [req.session.userId, req.session.userId]);
        res.json(projects);
    } catch (err) {
        console.error('List projects error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// POST /api/projects — create project
router.post('/', auth, async (req, res) => {
    try {
        const { name, description, color } = req.body;
        if (!name) return res.status(400).json({ error: 'Name is required' });

        const [result] = await db.query(
            'INSERT INTO projects (name, description, color, owner_id) VALUES (?, ?, ?, ?)',
            [name, description || null, color || '#4F46E5', req.session.userId]
        );

        const projectId = result.insertId;

        // Add owner as member
        await db.query(
            'INSERT INTO project_members (project_id, user_id, role) VALUES (?, ?, ?)',
            [projectId, req.session.userId, 'owner']
        );

        // Create default columns
        const defaultColumns = ['To Do', 'In Progress', 'In Review', 'Done'];
        for (let i = 0; i < defaultColumns.length; i++) {
            await db.query(
                'INSERT INTO board_columns (project_id, name, position) VALUES (?, ?, ?)',
                [projectId, defaultColumns[i], i]
            );
        }

        // Log activity
        await db.query(
            'INSERT INTO activity_log (project_id, user_id, action, details) VALUES (?, ?, ?, ?)',
            [projectId, req.session.userId, 'created_project', `Created project "${name}"`]
        );

        const [project] = await db.query('SELECT * FROM projects WHERE id = ?', [projectId]);
        res.status(201).json(project[0]);
    } catch (err) {
        console.error('Create project error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /api/projects/:id — get project with columns
router.get('/:id', auth, async (req, res) => {
    try {
        const [projects] = await db.query(`
      SELECT p.*, pm.role FROM projects p
      JOIN project_members pm ON pm.project_id = p.id AND pm.user_id = ?
      WHERE p.id = ?
    `, [req.session.userId, req.params.id]);

        if (projects.length === 0) return res.status(404).json({ error: 'Project not found' });

        const [columns] = await db.query(
            'SELECT * FROM board_columns WHERE project_id = ? ORDER BY position',
            [req.params.id]
        );

        const [members] = await db.query(`
      SELECT u.id, u.email, u.display_name, u.avatar_path, pm.role
      FROM project_members pm
      JOIN users u ON u.id = pm.user_id
      WHERE pm.project_id = ?
    `, [req.params.id]);

        res.json({ ...projects[0], columns, members });
    } catch (err) {
        console.error('Get project error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// PUT /api/projects/:id — update project
router.put('/:id', auth, async (req, res) => {
    try {
        const { name, description, color } = req.body;
        await db.query(
            'UPDATE projects SET name = COALESCE(?, name), description = COALESCE(?, description), color = COALESCE(?, color) WHERE id = ?',
            [name, description, color, req.params.id]
        );
        const [project] = await db.query('SELECT * FROM projects WHERE id = ?', [req.params.id]);
        res.json(project[0]);
    } catch (err) {
        console.error('Update project error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// DELETE /api/projects/:id — archive project
router.delete('/:id', auth, async (req, res) => {
    try {
        await db.query('UPDATE projects SET archived = 1 WHERE id = ?', [req.params.id]);
        res.json({ message: 'Project archived' });
    } catch (err) {
        console.error('Archive project error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// POST /api/projects/:id/favorite — toggle favorite
router.post('/:id/favorite', auth, async (req, res) => {
    try {
        const [existing] = await db.query(
            'SELECT * FROM favorites WHERE user_id = ? AND project_id = ?',
            [req.session.userId, req.params.id]
        );
        if (existing.length > 0) {
            await db.query('DELETE FROM favorites WHERE user_id = ? AND project_id = ?',
                [req.session.userId, req.params.id]);
            res.json({ favorited: false });
        } else {
            await db.query('INSERT INTO favorites (user_id, project_id) VALUES (?, ?)',
                [req.session.userId, req.params.id]);
            res.json({ favorited: true });
        }
    } catch (err) {
        console.error('Favorite error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /api/projects/:id/activity — activity log
router.get('/:id/activity', auth, async (req, res) => {
    try {
        const [logs] = await db.query(`
      SELECT al.*, u.display_name, u.email
      FROM activity_log al
      JOIN users u ON u.id = al.user_id
      WHERE al.project_id = ?
      ORDER BY al.created_at DESC
      LIMIT 50
    `, [req.params.id]);
        res.json(logs);
    } catch (err) {
        console.error('Activity log error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
