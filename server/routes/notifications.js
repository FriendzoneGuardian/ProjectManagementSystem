const router = require('express').Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET /api/notifications
router.get('/', auth, async (req, res) => {
    try {
        const [notifications] = await db.query(
            'SELECT * FROM notifications WHERE user_id = ? ORDER BY created_at DESC LIMIT 50',
            [req.session.userId]
        );
        res.json(notifications);
    } catch (err) {
        console.error('List notifications error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// GET /api/notifications/unread-count
router.get('/unread-count', auth, async (req, res) => {
    try {
        const [result] = await db.query(
            'SELECT COUNT(*) as count FROM notifications WHERE user_id = ? AND is_read = 0',
            [req.session.userId]
        );
        res.json({ count: result[0].count });
    } catch (err) {
        console.error('Unread count error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// PUT /api/notifications/:id/read
router.put('/:id/read', auth, async (req, res) => {
    try {
        await db.query(
            'UPDATE notifications SET is_read = 1 WHERE id = ? AND user_id = ?',
            [req.params.id, req.session.userId]
        );
        res.json({ message: 'Marked as read' });
    } catch (err) {
        console.error('Mark read error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

// PUT /api/notifications/read-all
router.put('/read-all', auth, async (req, res) => {
    try {
        await db.query(
            'UPDATE notifications SET is_read = 1 WHERE user_id = ?',
            [req.session.userId]
        );
        res.json({ message: 'All marked as read' });
    } catch (err) {
        console.error('Read all error:', err);
        res.status(500).json({ error: 'Server error' });
    }
});

module.exports = router;
