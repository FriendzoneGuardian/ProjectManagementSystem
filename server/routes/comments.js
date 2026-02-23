const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/comments?taskId=X
router.get('/', auth, async (req, res) => {
    try {
        const { taskId } = req.query;
        if (!taskId) return res.status(400).json({ error: 'taskId is required' });

        const [comments] = await db.query(`
      SELECT c.*, u.display_name, u.email, u.avatar_path
      FROM comments c
      JOIN users u ON u.id = c.user_id
      WHERE c.task_id = ?
      ORDER BY c.created_at ASC
    `, [taskId]);
        res.json(comments);
    } catch (err) {
        console.error('List comments error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// POST /api/comments
router.post('/', auth, async (req, res) => {
    try {
        const { taskId, body } = req.body;
        if (!taskId || !body) return res.status(400).json({ error: 'taskId and body are required' });

        const [result] = await db.query(
            'INSERT INTO comments (task_id, user_id, body) VALUES (?, ?, ?)',
            [taskId, req.session.userId, body]
        );

        // Get task for notification
        const [task] = await db.query('SELECT * FROM tasks WHERE id = ?', [taskId]);
        if (task.length > 0) {
            // Notify assignees
            const [assignees] = await db.query(
                'SELECT user_id FROM task_assignees WHERE task_id = ? AND user_id != ?',
                [taskId, req.session.userId]
            );
            for (const a of assignees) {
                await db.query(
                    'INSERT INTO notifications (user_id, type, message, link) VALUES (?, ?, ?, ?)',
                    [a.user_id, 'comment', `New comment on "${task[0].title}"`, `/projects/${task[0].project_id}`]
                );
            }

            // Log activity
            await db.query(
                'INSERT INTO activity_log (project_id, user_id, action, details) VALUES (?, ?, ?, ?)',
                [task[0].project_id, req.session.userId, 'commented', `Commented on "${task[0].title}"`]
            );
        }

        const [comment] = await db.query(`
      SELECT c.*, u.display_name, u.email, u.avatar_path
      FROM comments c JOIN users u ON u.id = c.user_id
      WHERE c.id = ?
    `, [result.insertId]);

        res.status(201).json(comment[0]);
    } catch (err) {
        console.error('Create comment error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// DELETE /api/comments/:id
router.delete('/:id', auth, async (req, res) => {
    try {
        await db.query('DELETE FROM comments WHERE id = ? AND user_id = ?', [req.params.id, req.session.userId]);
        res.json({ message: 'Comment deleted' });
    } catch (err) {
        console.error('Delete comment error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
