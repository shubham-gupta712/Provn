/* Saved places and trips. Kept in this browser's localStorage only (no account, no server).
   Clearing site data or switching phones loses them; the UI says so. */
const K = { saved: 'goirl.saved', trips: 'goirl.trips', recent: 'goirl.recent' };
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
  clearAll() { Object.values(K).forEach(k => { try { localStorage.removeItem(k); } catch {} }); emit(); }
};
