require('dotenv').config();

const path = require('path');
const express = require('express');
const cookieParser = require('cookie-parser');

const { requirePageAuth } = require('./middleware/auth');
const authRoutes = require('./routes/auth');
const memberRoutes = require('./routes/members');
const givingRoutes = require('./routes/giving');
const eventRoutes = require('./routes/events');
const prayerRoutes = require('./routes/prayers');
const dashboardRoutes = require('./routes/dashboard');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(express.json());
app.use(cookieParser());

// -- API routes --------------------------------------------------------
app.use('/api/auth', authRoutes);
app.use('/api/members', memberRoutes);
app.use('/api/giving', givingRoutes);
app.use('/api/events', eventRoutes);
app.use('/api/prayers', prayerRoutes);
app.use('/api/dashboard', dashboardRoutes);

// Small endpoint the frontend uses to label things with the church name
// and currency without hardcoding them in every page.
app.get('/api/config', (req, res) => {
  res.json({
    churchName: process.env.CHURCH_NAME || 'Grace Fellowship Church',
    currency: process.env.CURRENCY_CODE || 'GHS',
    currencySymbol: process.env.CURRENCY_SYMBOL || 'GH₵'
  });
});

// -- Protected pages -----------------------------------------------------
// These HTML pages require a signed-in session. Anyone hitting them
// without one gets redirected to the login page instead of seeing data.
const PROTECTED_PAGES = ['dashboard', 'members', 'giving', 'events', 'prayers', 'settings'];
PROTECTED_PAGES.forEach((page) => {
  app.get(`/${page}.html`, requirePageAuth, (req, res) => {
    res.sendFile(path.join(__dirname, 'public', `${page}.html`));
  });
});

// -- Static files (login page, register page, css, js, icons) -----------
app.use(express.static(path.join(__dirname, 'public')));

// Root redirects to the dashboard, which itself will bounce to login if
// there's no session.
app.get('/', (req, res) => res.redirect('/dashboard.html'));

app.listen(PORT, () => {
  console.log('==========================================================');
  console.log(`  Shepherd server running: http://localhost:${PORT}`);
  console.log('==========================================================');
});
