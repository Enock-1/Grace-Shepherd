const express = require('express');
const db = require('../utils/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/events
router.get('/', (req, res) => {
  const events = db.all('events').sort((a, b) => new Date(a.date) - new Date(b.date));
  res.json({ events });
});

// POST /api/events
router.post('/', (req, res) => {
  const { title, date, location, description } = req.body;
  if (!title || !date) {
    return res.status(400).json({ error: 'Event title and date are required.' });
  }
  const event = db.insert('events', {
    title: title.trim(),
    date,
    location: (location || '').trim(),
    description: (description || '').trim()
  });
  res.status(201).json({ event });
});

// DELETE /api/events/:id
router.delete('/:id', (req, res) => {
  const removed = db.remove('events', req.params.id);
  if (!removed) return res.status(404).json({ error: 'Event not found.' });
  res.json({ ok: true });
});

module.exports = router;
