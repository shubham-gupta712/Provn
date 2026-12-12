/* Saved places and trips. Kept in localStorage on the phone and synced to the signed-in account (see app.js). */
const K = { saved: 'goirl.saved', trips: 'goirl.trips', recent: 'goirl.recent', been: 'goirl.been', quiz: 'goirl.quiz', games: 'goirl.games' };
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
let ok = true;
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); ok = true; } catch { ok = false; } };
const subs = new Set();
const emit = () => subs.forEach(f => f());
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const store = {
  get canPersist() { return ok; },
  on(f) { subs.add(f); return () => subs.delete(f); },

  /* saved places */
  saved() { return read(K.saved, []); },
  isSaved(id) { return this.saved().includes(id); },
  toggleSave(id) { const s = this.saved(), on = !s.includes(id); write(K.saved, on ? [id, ...s] : s.filter(x => x !== id)); emit(); return on; },

  /* recently opened places */
  recent() { return read(K.recent, []); },
  seen(id) { write(K.recent, [id, ...this.recent().filter(x => x !== id)].slice(0, 8)); },

  /* trips: { id, name, created, updated, days: [[placeId, ...], ...] } */
  trips() { return read(K.trips, []).sort((a, b) => b.updated - a.updated); },
  trip(id) { return read(K.trips, []).find(t => t.id === id) || null; },
  saveTrip(t) { const all = read(K.trips, []).filter(x => x.id !== t.id); t.updated = Date.now(); write(K.trips, [t, ...all]); emit(); return t; },
  newTrip(name, days) { return this.saveTrip({ id: uid(), name: (name || 'My trip').slice(0, 60), created: Date.now(), days: days && days.length ? days : [[]] }); },
  deleteTrip(id) { write(K.trips, read(K.trips, []).filter(t => t.id !== id)); emit(); },
  tripHas(t, pid) { return t.days.some(d => d.includes(pid)); },
  addToTrip(tid, pid) { const t = this.trip(tid); if (!t) return null; if (this.tripHas(t, pid)) return t; t.days[t.days.length - 1].push(pid); return this.saveTrip(t); },
  /* places the user has visited, and quiz results { placeId: best score out of 3 } */
  been() { return read(K.been, []); },
  isBeen(id) { return this.been().includes(id); },
  toggleBeen(id) { const s = this.been(), on = !s.includes(id); write(K.been, on ? [id, ...s] : s.filter(x => x !== id)); emit(); return on; },
  quiz() { return read(K.quiz, {}); },
  setQuiz(id, n) { const q = this.quiz(); if ((q[id] || 0) < n) { q[id] = n; write(K.quiz, q); emit(); } },
  /* saved games (sports plans) */
  games() { return read(K.games, []); },
  isGame(id) { return this.games().includes(id); },
  toggleGame(id) { const s = this.games(), on = !s.includes(id); write(K.games, on ? [id, ...s] : s.filter(x => x !== id)); emit(); return on; },
  snapshot() { return { saved: this.saved(), trips: read(K.trips, []), been: this.been(), quiz: this.quiz(), games: this.games() }; },
  merge(c) { /* on sign-in: union of this phone and the account; newer trip wins */
    const m = new Map(); [...(c.trips || []), ...read(K.trips, [])].forEach(t => { const o = m.get(t.id); if (!o || (t.updated || 0) > (o.updated || 0)) m.set(t.id, t); });
    write(K.saved, [...new Set([...(c.saved || []), ...this.saved()])]); write(K.trips, [...m.values()]);
    write(K.been, [...new Set([...(c.been || []), ...this.been()])]);
    write(K.games, [...new Set([...(c.games || []), ...this.games()])]);
    const q = { ...(c.quiz || {}) }; Object.entries(this.quiz()).forEach(([k, v]) => { if ((q[k] || 0) < v) q[k] = v; }); write(K.quiz, q); emit();
  },
  clearAll() { Object.values(K).forEach(k => { try { localStorage.removeItem(k); } catch {} }); emit(); }
};
