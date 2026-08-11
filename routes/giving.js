const express = require('express');
const db = require('../utils/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// All amounts are stored as plain numbers representing Ghana Cedis (GHS),
// e.g. 150.50 means GH₵150.50. The frontend formats these for display.

// GET /api/giving
router.get('/', (req, res) => {
  const records = db.all('giving').sort((a, b) => new Date(b.date) - new Date(a.date));
  res.json({ giving: records });
});

// GET /api/giving/summary - totals for the dashboard
router.get('/summary', (req, res) => {
  const records = db.all('giving');
  const now = new Date();
  const thisMonth = records.filter((r) => {
    const d = new Date(r.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const totalThisMonth = thisMonth.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  const totalAllTime = records.reduce((sum, r) => sum + Number(r.amount || 0), 0);
  res.json({
    currency: process.env.CURRENCY_CODE || 'GHS',
    totalThisMonth,
    totalAllTime,
    countThisMonth: thisMonth.length
  });
});

// POST /api/giving
router.post('/', (req, res) => {
  const { donorName, amount, fund, method, date, note } = req.body;
  const numericAmount = Number(amount);
  if (!numericAmount || numericAmount <= 0) {
    return res.status(400).json({ error: 'Enter a valid amount greater than zero (GH₵).' });
  }
  const record = db.insert('giving', {
    donorName: (donorName || 'Anonymous').trim(),
    amount: numericAmount,
    currency: 'GHS',
    fund: fund || 'General',
    method: method || 'Cash',
    date: date || new Date().toISOString(),
    note: (note || '').trim(),
    recordedBy: req.user.name
  });
  res.status(201).json({ giving: record });
});

// DELETE /api/giving/:id
router.delete('/:id', (req, res) => {
  const removed = db.remove('giving', req.params.id);
  if (!removed) return res.status(404).json({ error: 'Record not found.' });
  res.json({ ok: true });
});

module.exports = router;
