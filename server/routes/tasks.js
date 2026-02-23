const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/tasks?projectId=X — list tasks for a project
router.get('/', auth, async (req, res) => {
    try {
        const { projectId } = req.query;
        if (!projectId) return res.status(400).json({ error: 'projectId is required' });

        const [tasks] = await db.query(`
      SELECT t.*,
        bc.name as column_name,
        GROUP_CONCAT(DISTINCT u.display_name) as assignee_names,
        GROUP_CONCAT(DISTINCT u.id) as assignee_ids
      FROM tasks t
      LEFT JOIN board_columns bc ON bc.id = t.column_id
      LEFT JOIN task_assignees ta ON ta.task_id = t.id
      LEFT JOIN users u ON u.id = ta.user_id
      WHERE t.project_id = ? AND t.parent_task_id IS NULL
      GROUP BY t.id
      ORDER BY t.position, t.created_at
    `, [projectId]);

        res.json(tasks);
    } catch (err) {
        console.error('List tasks error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// POST /api/tasks — create task
router.post('/', auth, async (req, res) => {
    try {
        const { projectId, columnId, title, description, priority, dueDate, assigneeIds, parentTaskId } = req.body;
        if (!projectId || !title) return res.status(400).json({ error: 'projectId and title are required' });

        // Get max position in column
        const [maxPos] = await db.query(
            'SELECT COALESCE(MAX(position), -1) + 1 as nextPos FROM tasks WHERE project_id = ? AND column_id = ?',
            [projectId, columnId || null]
        );

        const [result] = await db.query(
            `INSERT INTO tasks (project_id, column_id, parent_task_id, title, description, priority, due_date, position)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [projectId, columnId || null, parentTaskId || null, title, description || null, priority || 'medium', dueDate || null, maxPos[0].nextPos]
        );

        const taskId = result.insertId;

        // Assign users
        if (assigneeIds && assigneeIds.length > 0) {
            for (const uid of assigneeIds) {
                await db.query('INSERT INTO task_assignees (task_id, user_id) VALUES (?, ?)', [taskId, uid]);
            }
        }

        // Log activity
        await db.query(
            'INSERT INTO activity_log (project_id, user_id, action, details) VALUES (?, ?, ?, ?)',
            [projectId, req.session.userId, 'created_task', `Created task "${title}"`]
        );

        const [task] = await db.query('SELECT * FROM tasks WHERE id = ?', [taskId]);
        res.status(201).json(task[0]);
    } catch (err) {
        console.error('Create task error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// PUT /api/tasks/:id — update task
router.put('/:id', auth, async (req, res) => {
    try {
        const { title, description, priority, status, dueDate, columnId, position, assigneeIds } = req.body;

        // Get current task for activity log
        const [current] = await db.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
        if (current.length === 0) return res.status(404).json({ error: 'Task not found' });

        await db.query(
            `UPDATE tasks SET
        title = COALESCE(?, title),
        description = COALESCE(?, description),
        priority = COALESCE(?, priority),
        status = COALESCE(?, status),
        due_date = COALESCE(?, due_date),
        column_id = COALESCE(?, column_id),
        position = COALESCE(?, position)
      WHERE id = ?`,
            [title, description, priority, status, dueDate, columnId, position, req.params.id]
        );

        // Update assignees if provided
        if (assigneeIds !== undefined) {
            await db.query('DELETE FROM task_assignees WHERE task_id = ?', [req.params.id]);
            for (const uid of assigneeIds) {
                await db.query('INSERT INTO task_assignees (task_id, user_id) VALUES (?, ?)', [req.params.id, uid]);
            }
        }

        // Log activity
        const task = current[0];
        if (columnId && columnId !== task.column_id) {
            await db.query(
                'INSERT INTO activity_log (project_id, user_id, action, details) VALUES (?, ?, ?, ?)',
                [task.project_id, req.session.userId, 'moved_task', `Moved task "${task.title}"`]
            );
        }

        const [updated] = await db.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
        res.json(updated[0]);
    } catch (err) {
        console.error('Update task error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// DELETE /api/tasks/:id — delete task
router.delete('/:id', auth, async (req, res) => {
    try {
        const [task] = await db.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
        if (task.length === 0) return res.status(404).json({ error: 'Task not found' });

        await db.query('DELETE FROM tasks WHERE id = ?', [req.params.id]);

        await db.query(
            'INSERT INTO activity_log (project_id, user_id, action, details) VALUES (?, ?, ?, ?)',
            [task[0].project_id, req.session.userId, 'deleted_task', `Deleted task "${task[0].title}"`]
        );

        res.json({ message: 'Task deleted' });
    } catch (err) {
        console.error('Delete task error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// PUT /api/tasks/:id/move — move task between columns (drag and drop)
router.put('/:id/move', auth, async (req, res) => {
    try {
        const { columnId, position } = req.body;

        // Shift positions in target column
        await db.query(
            'UPDATE tasks SET position = position + 1 WHERE column_id = ? AND position >= ?',
            [columnId, position]
        );

        await db.query(
            'UPDATE tasks SET column_id = ?, position = ? WHERE id = ?',
            [columnId, position, req.params.id]
        );

        const [task] = await db.query('SELECT * FROM tasks WHERE id = ?', [req.params.id]);
        res.json(task[0]);
    } catch (err) {
        console.error('Move task error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /api/tasks/my — tasks assigned to me
router.get('/my', auth, async (req, res) => {
    try {
        const [tasks] = await db.query(`
      SELECT t.*, p.name as project_name, p.color as project_color, bc.name as column_name
      FROM tasks t
      JOIN task_assignees ta ON ta.task_id = t.id AND ta.user_id = ?
      JOIN projects p ON p.id = t.project_id
      LEFT JOIN board_columns bc ON bc.id = t.column_id
      WHERE t.status != 'done'
      ORDER BY
        CASE t.priority WHEN 'urgent' THEN 0 WHEN 'high' THEN 1 WHEN 'medium' THEN 2 ELSE 3 END,
        t.due_date ASC
    `, [req.session.userId]);
        res.json(tasks);
    } catch (err) {
        console.error('My tasks error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
