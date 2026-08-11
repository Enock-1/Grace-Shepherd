const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'dev-secret-change-me';

// Protects API routes: rejects the request with 401 if there's no valid
// login token. Reads the token from the httpOnly cookie set at login.
function requireAuth(req, res, next) {
  const token = req.cookies && req.cookies.shepherd_token;
  if (!token) {
    return res.status(401).json({ error: 'Not signed in.' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    req.user = payload;
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Your session has expired. Please sign in again.' });
  }
}

// Protects whole HTML pages: redirects to /login.html instead of returning
// JSON, since a browser navigating to the page expects a page back.
function requirePageAuth(req, res, next) {
  const token = req.cookies && req.cookies.shepherd_token;
  if (!token) return res.redirect('/login.html');
  try {
    jwt.verify(token, JWT_SECRET);
    next();
  } catch (err) {
    return res.redirect('/login.html');
  }
}

function signToken(payload) {
  return jwt.sign(payload, JWT_SECRET, { expiresIn: '7d' });
}

module.exports = { requireAuth, requirePageAuth, signToken, JWT_SECRET };
