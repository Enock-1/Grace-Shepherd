// Shared helpers used across every protected page (dashboard, members,
// giving, events, prayers, settings). Loaded before the page's own script.

/**
 * Wrapper around fetch() that always sends the login cookie, always sends
 * JSON, and throws a readable error when the API responds with a problem -
 * so every page can just do: try { await api('/api/members') } catch(e){...}
 */
async function api(url, options = {}) {
  const res = await fetch(url, {
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    ...options,
    body: options.body ? JSON.stringify(options.body) : undefined
  });

  if (res.status === 401) {
    window.location.href = '/login.html';
    throw new Error('Not signed in');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || 'Something went wrong. Please try again.');
  }
  return data;
}

let APP_CONFIG = { churchName: 'Shepherd', currency: 'GHS', currencySymbol: 'GH₵' };

async function loadConfig() {
  try {
    APP_CONFIG = await (await fetch('/api/config')).json();
  } catch (e) {
    // keep defaults if this fails - the app still works
  }
  document.querySelectorAll('[data-church-name]').forEach((el) => {
    el.textContent = APP_CONFIG.churchName;
  });
  return APP_CONFIG;
}

/** Formats a plain number as Ghana Cedis, e.g. 1500 -> "GH₵1,500.00" */
function formatGHS(amount) {
  const n = Number(amount) || 0;
  try {
    return new Intl.NumberFormat('en-GH', {
      style: 'currency',
      currency: 'GHS',
      currencyDisplay: 'narrowSymbol'
    }).format(n);
  } catch (e) {
    // Fallback for environments without en-GH locale data
    return (APP_CONFIG.currencySymbol || 'GH₵') + n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }
}

function escapeHtml(str) {
  return String(str || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function initials(name) {
  return String(name || '?').trim().split(/\s+/).slice(0, 2).map((p) => p[0]).join('').toUpperCase();
}

// ---- Layout wiring shared by every protected page ----------------------
document.addEventListener('DOMContentLoaded', async () => {
  await loadConfig();

  const hamburger = document.getElementById('hamburger');
  const sidebar = document.getElementById('sidebar');
  if (hamburger && sidebar) {
    hamburger.addEventListener('click', () => sidebar.classList.toggle('open'));
  }

  const avatarBtn = document.getElementById('avatarBtn');
  const userMenu = document.getElementById('userMenu');
  if (avatarBtn && userMenu) {
    avatarBtn.addEventListener('click', () => userMenu.classList.toggle('open'));
    document.addEventListener('click', (e) => {
      if (!avatarBtn.contains(e.target) && !userMenu.contains(e.target)) {
        userMenu.classList.remove('open');
      }
    });
  }

  const logoutBtn = document.getElementById('logoutBtn');
  if (logoutBtn) {
    logoutBtn.addEventListener('click', async () => {
      await api('/api/auth/logout', { method: 'POST' });
      window.location.href = '/login.html';
    });
  }

  // Fill in the signed-in user's name + avatar initials wherever present
  try {
    const { user } = await api('/api/auth/me');
    document.querySelectorAll('[data-user-name]').forEach((el) => { el.textContent = user.name; });
    document.querySelectorAll('[data-user-role]').forEach((el) => { el.textContent = user.role; });
    document.querySelectorAll('[data-user-initials]').forEach((el) => { el.textContent = initials(user.name); });
  } catch (e) {
    // requireAuth on the page itself already handles redirecting; this is
    // just for populating the header, so fail quietly here.
  }
});
