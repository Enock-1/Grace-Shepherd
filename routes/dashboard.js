const express = require('express');
const db = require('../utils/db');
const { requireAuth } = require('../middleware/auth');

const router = express.Router();
router.use(requireAuth);

// GET /api/dashboard/stats - everything the dashboard cards need, computed
// from real stored data (not hardcoded).
router.get('/stats', (req, res) => {
  const members = db.all('members');
  const giving = db.all('giving');
  const events = db.all('events');
  const prayerRequests = db.all('prayerRequests');

  const now = new Date();
  const givingThisMonth = giving.filter((r) => {
    const d = new Date(r.date);
    return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
  });
  const totalGivingThisMonth = givingThisMonth.reduce((s, r) => s + Number(r.amount || 0), 0);

  const upcomingEvents = events
    .filter((e) => new Date(e.date) >= new Date(now.toDateString()))
    .sort((a, b) => new Date(a.date) - new Date(b.date))
    .slice(0, 5);

  res.json({
    currency: process.env.CURRENCY_CODE || 'GHS',
    currencySymbol: process.env.CURRENCY_SYMBOL || 'GH₵',
    stats: {
      totalMembers: members.length,
      activeMembers: members.filter((m) => m.status === 'active').length,
      givingThisMonth: totalGivingThisMonth,
      newPrayerRequests: prayerRequests.filter((p) => p.status === 'new').length,
      upcomingEventCount: events.filter((e) => new Date(e.date) >= new Date(now.toDateString())).length
    },
    upcomingEvents
  });
});

module.exports = router;
