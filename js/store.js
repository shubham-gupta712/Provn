/* Saved plans. Kept in localStorage on the phone and synced to the signed-in account (see app.js). */
const K = { games: 'goirl.games' };
const OLD = ['goirl.saved', 'goirl.trips', 'goirl.recent', 'goirl.been', 'goirl.quiz', 'goirl.home', 'goirl.content'];
try { OLD.forEach(k => localStorage.removeItem(k)); } catch {} // travel data from the old app
const read = (k, d) => { try { const v = JSON.parse(localStorage.getItem(k)); return v ?? d; } catch { return d; } };
const write = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const subs = new Set();
const emit = () => subs.forEach(f => f());

export const store = {
  on(f) { subs.add(f); return () => subs.delete(f); },
  games() { return read(K.games, []); },
  isGame(id) { return this.games().includes(id); },
  toggleGame(id) { const s = this.games(), on = !s.includes(id); write(K.games, on ? [id, ...s] : s.filter(x => x !== id)); emit(); return on; },
  snapshot() { return { games: this.games() }; },
  merge(c) { write(K.games, [...new Set([...(c.games || []), ...this.games()])]); },
  clearAll() { write(K.games, []); emit(); }
};
