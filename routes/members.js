const express = require('express');
const db = require('../utils/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/members
router.get('/', (req, res) => {
  const members = db.all('members').sort((a, b) => a.name.localeCompare(b.name));
  res.json({ members });
});

// POST /api/members
router.post('/', (req, res) => {
  const { name, email, phone, ministry, status } = req.body;
  if (!name || !name.trim()) {
    return res.status(400).json({ error: 'Member name is required.' });
  }
  const member = db.insert('members', {
    name: name.trim(),
    email: (email || '').trim(),
    phone: (phone || '').trim(),
    ministry: (ministry || '').trim(),
    status: status || 'active'
  });
  res.status(201).json({ member });
});

// PUT /api/members/:id
router.put('/:id', (req, res) => {
  const { name, email, phone, ministry, status } = req.body;
  const updated = db.update('members', req.params.id, { name, email, phone, ministry, status });
  if (!updated) return res.status(404).json({ error: 'Member not found.' });
  res.json({ member: updated });
});

// DELETE /api/members/:id
router.delete('/:id', (req, res) => {
  const removed = db.remove('members', req.params.id);
  if (!removed) return res.status(404).json({ error: 'Member not found.' });
  res.json({ ok: true });
});

module.exports = router;
