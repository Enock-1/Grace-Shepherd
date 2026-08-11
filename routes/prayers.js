const express = require('express');
const db = require('../utils/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();

// POST /api/prayers - public, anyone can submit a prayer request (e.g. from
// a church website form), no login required.
router.post('/', (req, res) => {
  const { name, request, isPrivate } = req.body;
  if (!name || !request) {
    return res.status(400).json({ error: 'Please enter your name and your request.' });
  }
  const record = db.insert('prayerRequests', {
    name: name.trim(),
    request: request.trim(),
    isPrivate: !!isPrivate,
    status: 'new'
  });
  res.status(201).json({ prayerRequest: record });
});

// GET /api/prayers - staff only
router.get('/', requireAuth, (req, res) => {
  const records = db.all('prayerRequests').sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ prayerRequests: records });
});

// DELETE /api/prayers/:id - staff only
router.delete('/:id', requireAuth, (req, res) => {
  const removed = db.remove('prayerRequests', req.params.id);
  if (!removed) return res.status(404).json({ error: 'Request not found.' });
  res.json({ ok: true });
});

module.exports = router;
