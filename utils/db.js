// ---------------------------------------------------------------------------
// Tiny file-based JSON datastore.
//
// This is a REAL, persistent backend store — every write is saved to
// data/db.json on disk, so data survives server restarts. It has no native
// dependencies, so it installs cleanly everywhere `npm install` works.
//
// If you later outgrow this (many concurrent users, thousands of records),
// swap this file for a real database client (Postgres, MySQL, MongoDB) —
// every route file only talks to the functions exported here, so that is
// the only place you'd need to change.
// ---------------------------------------------------------------------------

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DB_FILE = path.join(__dirname, '..', 'data', 'db.json');

function defaultData() {
  return {
    users: [],
    members: [],
    giving: [],
    events: [],
    prayerRequests: []
  };
}

function ensureFile() {
  const dir = path.dirname(DB_FILE);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify(defaultData(), null, 2));
  }
}

function readAll() {
  ensureFile();
  const raw = fs.readFileSync(DB_FILE, 'utf-8');
  try {
    return JSON.parse(raw);
  } catch (err) {
    console.error('db.json is corrupted, starting fresh:', err.message);
    return defaultData();
  }
}

function writeAll(data) {
  ensureFile();
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

function id() {
  return crypto.randomBytes(9).toString('hex');
}

// Generic helpers for one collection (table) at a time -----------------------

function all(collection) {
  const data = readAll();
  return data[collection] || [];
}

function find(collection, predicate) {
  return all(collection).find(predicate);
}

function insert(collection, record) {
  const data = readAll();
  if (!data[collection]) data[collection] = [];
  const withId = { id: id(), createdAt: new Date().toISOString(), ...record };
  data[collection].push(withId);
  writeAll(data);
  return withId;
}

function update(collection, recordId, patch) {
  const data = readAll();
  const list = data[collection] || [];
  const idx = list.findIndex((r) => r.id === recordId);
  if (idx === -1) return null;
  list[idx] = { ...list[idx], ...patch, updatedAt: new Date().toISOString() };
  writeAll(data);
  return list[idx];
}

function remove(collection, recordId) {
  const data = readAll();
  const list = data[collection] || [];
  const next = list.filter((r) => r.id !== recordId);
  const removed = next.length !== list.length;
  data[collection] = next;
  writeAll(data);
  return removed;
}

module.exports = { all, find, insert, update, remove, id, readAll, writeAll };
