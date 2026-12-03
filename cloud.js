/* GoIRL cloud: Firebase (provn-96604) sign-in + Firestore.
   Travel organiser: places on the India map, each user's cart and saved trips, planner settings.
   The admin edits places, starting cities and planner rates. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut as fbSignOut, deleteUser, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, limit, getDocs, serverTimestamp, writeBatch, addDoc, deleteDoc, updateDoc, getCountFromServer, collectionGroup, deleteField } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const firebaseConfig = {
  apiKey: 'AIzaSyD0RInNbKgLZiGDfL20KH9L6RVlYMI806g',
  authDomain: 'provn-96604.firebaseapp.com',
  projectId: 'provn-96604',
  storageBucket: 'provn-96604.firebasestorage.app',
  messagingSenderId: '160948214906',
  appId: '1:160948214906:web:67bfd2cca7bc15f25c2fc3',
  measurementId: 'G-C8FKKRP83C'
};
export const ADMIN_EMAIL = 'shubhamgupta1414@gmail.com';
const CLOUDINARY = { cloud: 'y3geoabc', preset: 'provn_unsigned' };

const app = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db = getFirestore(app);
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const userOf = u => u ? { uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '', verified: !!u.emailVerified } : null;
const tsMs = t => (t && t.toMillis) ? t.toMillis() : 0;
const S = (v, n) => String(v ?? '').slice(0, n);
const N = (v, lo, hi) => Math.min(hi, Math.max(lo, Number(v) || 0));
const me = () => Cloud.user;

/* one place, cleaned to the shape the rules accept */
function cleanPlace(p) {
  return {
    name: S(p.name, 80).trim(), state: S(p.state, 60), district: S(p.district, 60), city: S(p.city, 60),
    lat: N(p.lat, -90, 90), lng: N(p.lng, -180, 180), type: S(p.type, 30), hrs: N(p.hrs, 0, 24),
    note: S(p.note, 600), timings: S(p.timings, 200), closed: S(p.closed, 80), fee: S(p.fee, 80), best: S(p.best, 80),
    photos: (Array.isArray(p.photos) ? p.photos : []).filter(u => typeof u === 'string' && u.startsWith('https://')).slice(0, 6).map(u => S(u, 400)),
    published: p.published !== false, updatedAt: serverTimestamp()
  };
}

const Cloud = {
  user: null, ready: false,

  async signIn() {
    try { await signInWithPopup(auth, provider); }
    catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) return signInWithRedirect(auth, provider);
      throw e;
    }
  },
  signOut: () => fbSignOut(auth),
  isAdmin() { const u = Cloud.user; return !!(u && u.email === ADMIN_EMAIL && u.verified); },

  /* ---------- profile ---------- */
  async loadProfile(uid) { const s = await getDoc(doc(db, 'users', uid || me().uid)); return s.exists() ? { uid: s.id, ...s.data() } : null; },
  saveProfile(p) {
    const d = { updatedAt: serverTimestamp() };
    ['name', 'city'].forEach(k => { if (typeof p[k] === 'string') d[k] = S(p[k], 40); });
    if (typeof p.bio === 'string') d.bio = S(p.bio, 200);
    if (typeof p.photo === 'string' && (!p.photo || p.photo.startsWith('https://'))) d.photo = S(p.photo, 400);
    if (p.joinedAt) d.joinedAt = serverTimestamp();
    return setDoc(doc(db, 'users', me().uid), d, { merge: true });
  },
  acceptTerms() { return setDoc(doc(db, 'users', me().uid), { termsAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true }); },
  seen() { return setDoc(doc(db, 'users', me().uid), { lastSeen: serverTimestamp() }, { merge: true }).catch(() => {}); },
  async banned() { return (await getDoc(doc(db, 'bans', me().uid))).exists(); },

  /* ---------- places + planner config (public) ---------- */
  async places() { const s = await getDocs(query(collection(db, 'places'), where('published', '==', true), limit(3000))); return s.docs.map(d => ({ id: d.id, ...d.data() })); },
  async planner() { const s = await getDoc(doc(db, 'config', 'planner')); return s.exists() ? s.data() : null; },

  /* ---------- the user's cart, plan settings and saved trips (private) ---------- */
  async loadCart() { const s = await getDoc(doc(db, 'users', me().uid, 'data', 'cart')); return s.exists() ? s.data() : null; },
  saveCart(ids, plan, saved) {
    const d = { ids: (ids || []).slice(0, 80).map(x => S(x, 80)), updatedAt: serverTimestamp() };
    if (saved) d.saved = saved.slice(0, 200).map(x => S(x, 80));
    if (plan) d.plan = { from: S(plan.from, 40), mode: S(plan.mode, 10), stay: N(plan.stay, 0, 2), hpd: N(plan.hpd, 4, 14), pax: N(plan.pax, 1, 12), ret: !!plan.ret };
    return setDoc(doc(db, 'users', me().uid, 'data', 'cart'), d);
  },
  async trips() { const s = await getDocs(query(collection(db, 'users', me().uid, 'trips'), limit(100))); return s.docs.map(d => ({ id: d.id, ...d.data(), t: tsMs(d.data().at) })).sort((a, b) => b.t - a.t); },
  saveTrip(t) {
    return addDoc(collection(db, 'users', me().uid, 'trips'), { name: S(t.name, 60), ids: (t.ids || []).slice(0, 80).map(x => S(x, 80)), from: S(t.from, 40),
      km: N(t.km, 0, 1e6), days: N(t.days, 0, 365), cost: N(t.cost, 0, 1e8), at: serverTimestamp() });
  },
  deleteTrip(id) { return deleteDoc(doc(db, 'users', me().uid, 'trips', id)); },

  async deleteAccount(onStep) {
    const u = auth.currentUser, step = m => onStep && onStep(m);
    if (Cloud.isAdmin()) throw new Error('The admin account can’t be deleted from the app');
    step('Removing your trips…');
    for (const t of (await getDocs(collection(db, 'users', u.uid, 'trips')).catch(() => ({ docs: [] }))).docs) await deleteDoc(t.ref).catch(() => {});
    for (const t of (await getDocs(collection(db, 'users', u.uid, 'data')).catch(() => ({ docs: [] }))).docs) await deleteDoc(t.ref).catch(() => {});
    step('Removing your profile…');
    await deleteDoc(doc(db, 'users', u.uid)).catch(() => {});
    step('Deleting your sign-in…');
    try { await deleteUser(u); }
    catch (e) { if (e.code !== 'auth/requires-recent-login') throw e; await reauthenticateWithPopup(u, provider); await deleteUser(auth.currentUser); }
  },

  /* ---------- admin ---------- */
  admin: {
    async stats() {
      const c = q => getCountFromServer(q).then(r => r.data().count).catch(() => '–');
      const [users, places, live, trips, bans] = await Promise.all([c(collection(db, 'users')), c(collection(db, 'places')), c(query(collection(db, 'places'), where('published', '==', true))),
        c(collectionGroup(db, 'trips')), c(collection(db, 'bans'))]);
      return { users, places, live, drafts: typeof places === 'number' && typeof live === 'number' ? places - live : '–', trips, bans };
    },
    /* how often each place sits in someone's cart */
    async cartCounts() {
      const s = await getDocs(query(collectionGroup(db, 'data'), limit(5000))).catch(() => ({ docs: [] }));
      const n = {}; let carts = 0;
      s.docs.forEach(d => { if (d.id !== 'cart') return; const ids = d.data().ids || []; if (ids.length) carts++; ids.forEach(id => n[id] = (n[id] || 0) + 1); });
      return { n, carts };
    },
    async allPlaces() { const s = await getDocs(query(collection(db, 'places'), limit(3000))); return s.docs.map(d => ({ id: d.id, ...d.data(), t: tsMs(d.data().updatedAt) })); },
    savePlace(p, id) { const d = cleanPlace(p); if (!d.name) throw new Error('Add a name'); return id ? setDoc(doc(db, 'places', id), d) : addDoc(collection(db, 'places'), d); },
    setPublished(id, on) { return updateDoc(doc(db, 'places', id), { published: !!on, updatedAt: serverTimestamp() }); },
    deletePlace(id) { return deleteDoc(doc(db, 'places', id)); },
    /* many places at once (CSV import, sample data); ids keep re-imports from duplicating */
    async importPlaces(list, onProgress) {
      let n = 0;
      for (let i = 0; i < list.length; i += 400) {
        const b = writeBatch(db);
        list.slice(i, i + 400).forEach(p => { const d = cleanPlace(p); if (!d.name) return; b.set(p.id ? doc(db, 'places', S(p.id, 80)) : doc(collection(db, 'places')), d); n++; });
        await b.commit(); onProgress && onProgress(Math.min(list.length, i + 400), list.length);
      }
      return n;
    },
    savePlanner(c) {
      const r = c.rates || {};
      const rates = { cab: N(r.cab, 0, 200), train: N(r.train, 0, 50), flightBase: N(r.flightBase, 0, 50000), flightKm: N(r.flightKm, 0, 100),
        stay: [0, 1, 2].map(i => N((r.stay || [])[i], 0, 200000)), food: [0, 1, 2].map(i => N((r.food || [])[i], 0, 50000)) };
      const cities = (c.cities || []).slice(0, 200).map(x => ({ name: S(x.name, 40), lat: N(x.lat, -90, 90), lng: N(x.lng, -180, 180) })).filter(x => x.name);
      return setDoc(doc(db, 'config', 'planner'), { rates, cities, updatedAt: serverTimestamp() });
    },
    async users() {
      const [u, b] = await Promise.all([getDocs(query(collection(db, 'users'), limit(2000))), getDocs(collection(db, 'bans'))]);
      const banned = new Set(b.docs.map(d => d.id));
      return u.docs.map(d => ({ uid: d.id, ...d.data(), t: tsMs(d.data().lastSeen || d.data().updatedAt), banned: banned.has(d.id) })).sort((a, b) => b.t - a.t);
    },
    async userCart(uid) { const s = await getDoc(doc(db, 'users', uid, 'data', 'cart')); return s.exists() ? s.data() : null; },
    ban(uid, on) { const r = doc(db, 'bans', uid); return on ? setDoc(r, { at: serverTimestamp(), by: Cloud.user.email }) : deleteDoc(r); },
    /* one-time clean-up of the old social app: events, posts, chats, communities, venues, hosts and their sub-collections,
       plus the old profile fields. Places, carts, trips, bans and planner config are kept. */
    async purgeOld(onStep) {
      const step = m => onStep && onStep(m); let n = 0;
      const wipe = async (q, label) => {
        for (;;) {
          const s = await getDocs(query(q, limit(400)));
          if (!s.size) return;
          const b = writeBatch(db); s.docs.forEach(d => b.delete(d.ref)); await b.commit(); n += s.size; step(`${label}: ${n} deleted so far`);
        }
      };
      for (const sub of ['regs', 'likes', 'flags', 'comments', 'members', 'msgs', 'going', 'comms', 'blocks']) await wipe(collectionGroup(db, sub), 'Old ' + sub);
      for (const c of ['events', 'posts', 'stories', 'communities', 'venues', 'venueReqs', 'hosts', 'hostApps', 'notifs', 'chats', 'follows', 'reposts', 'reports', 'active', 'private',
        'results', 'best', 'meetups', 'products', 'productClicks', 'venueApps', 'venueLeads', 'bookings', 'eventResults', 'records']) await wipe(collection(db, c), 'Old ' + c);
      await deleteDoc(doc(db, 'config', 'app')).catch(() => {});
      step('Tidying profiles…');
      const OLD = ['bio', 'sex', 'sexAt', 'age', 'bw', 'char', 'theme', 'interests'];
      const us = await getDocs(query(collection(db, 'users'), limit(5000)));
      for (const d of us.docs) { const x = d.data(), k = OLD.filter(f => f in x); if (k.length) { await updateDoc(d.ref, Object.fromEntries(k.map(f => [f, deleteField()]))); n++; } }
      return n;
    }
  },

  /* photo upload straight to Cloudinary (unsigned preset) */
  uploadMedia(file, onProgress) {
    return new Promise((res, rej) => {
      const fd = new FormData(); fd.append('file', file); fd.append('upload_preset', CLOUDINARY.preset); fd.append('folder', 'goirl-places');
      const x = new XMLHttpRequest(); x.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloud}/image/upload`);
      x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
      x.onload = () => { try { const j = JSON.parse(x.responseText); j.secure_url ? res({ url: j.secure_url }) : rej(new Error(j.error?.message || 'Upload failed')); } catch (e) { rej(e); } };
      x.onerror = () => rej(new Error('Network error'));
      x.send(fd);
    });
  },
  img: (url, w = 1080) => url ? url.replace('/upload/', `/upload/w_${w},c_limit,q_auto,f_auto/`) : ''
};

getRedirectResult(auth).catch(() => {});
onAuthStateChanged(auth, u => {
  Cloud.user = userOf(u); Cloud.ready = true;
  window.dispatchEvent(new CustomEvent('cloud-auth', { detail: Cloud.user }));
});
window.Cloud = Cloud;
window.dispatchEvent(new Event('cloud-ready'));
