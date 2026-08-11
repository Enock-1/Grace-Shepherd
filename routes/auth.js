const express = require('express');
const bcrypt = require('bcryptjs');
const db = require('../utils/db');
const { signToken, requireAuth } = require('../middleware/auth');

const router = express.Router();

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
  // secure: true, // uncomment once you're serving over HTTPS in production
};

// POST /api/auth/register
// Only allowed while there are zero admin accounts, OR when an already
// signed-in admin is creating a new staff account. This stops strangers
// from creating themselves an account on a live, public server.
router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role } = req.body;
    if (!name || !email || !password) {
      return res.status(400).json({ error: 'Name, email and password are required.' });
    }
    if (password.length < 8) {
      return res.status(400).json({ error: 'Password must be at least 8 characters.' });
    }

    const existingUsers = db.all('users');
    const isFirstAccount = existingUsers.length === 0;

    if (!isFirstAccount) {
      // Not the first account: only a signed-in admin may create more staff.
      const token = req.cookies && req.cookies.shepherd_token;
      const jwt = require('jsonwebtoken');
      const { JWT_SECRET } = require('../middleware/auth');
      let requester = null;
      try {
        requester = token ? jwt.verify(token, JWT_SECRET) : null;
      } catch (e) {
        requester = null;
      }
      if (!requester || requester.role !== 'admin') {
        return res.status(403).json({
          error: 'An admin account already exists. Ask an administrator to create your staff account from Settings.'
        });
      }
    }

    const emailLower = email.trim().toLowerCase();
    if (db.find('users', (u) => u.email === emailLower)) {
      return res.status(409).json({ error: 'An account with that email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = db.insert('users', {
      name: name.trim(),
      email: emailLower,
      passwordHash,
      role: isFirstAccount ? 'admin' : (role === 'admin' ? 'staff' : (role || 'staff'))
    });

    // First account gets signed in immediately.
    if (isFirstAccount) {
      const jwtToken = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
      res.cookie('shepherd_token', jwtToken, COOKIE_OPTS);
    }

    res.status(201).json({
      user: { id: user.id, name: user.name, email: user.email, role: user.role },
      signedIn: isFirstAccount
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong creating the account.' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ error: 'Email and password are required.' });
    }
    const user = db.find('users', (u) => u.email === email.trim().toLowerCase());
    if (!user) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }
    const ok = await bcrypt.compare(password, user.passwordHash);
    if (!ok) {
      return res.status(401).json({ error: 'Incorrect email or password.' });
    }
    const token = signToken({ id: user.id, name: user.name, email: user.email, role: user.role });
    res.cookie('shepherd_token', token, COOKIE_OPTS);
    res.json({ user: { id: user.id, name: user.name, email: user.email, role: user.role } });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Something went wrong signing in.' });
  }
});

// POST /api/auth/logout
router.post('/logout', (req, res) => {
  res.clearCookie('shepherd_token');
  res.json({ ok: true });
});

// GET /api/auth/me
router.get('/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// GET /api/auth/setup-status - lets the frontend know whether to show
// "create the first admin account" instead of a normal login form.
router.get('/setup-status', (req, res) => {
  const existingUsers = db.all('users');
  res.json({ needsSetup: existingUsers.length === 0 });
});

module.exports = router;
