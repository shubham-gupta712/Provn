/* GoIRL cloud: Firebase (provn-96604) sign-in + Firestore, Cloudinary uploads.
   Three sides: users (discover, register, like, comment, repost), hosts (post photos/reels, create events,
   request venues) and venues (added by the admin). */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut as fbSignOut, createUserWithEmailAndPassword, signInWithEmailAndPassword, updateProfile, deleteUser, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, doc, getDoc, setDoc, collection, query, where, orderBy, limit, getDocs, serverTimestamp, increment, writeBatch, addDoc, deleteDoc, updateDoc, getCountFromServer, onSnapshot, collectionGroup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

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
const adb = getFirestore(app);   // the real signed-in account (admin tools always use this)
let db = adb;                     // the identity the app is acting as (admin or a test bot)
const provider = new GoogleAuthProvider();
provider.setCustomParameters({ prompt: 'select_account' });

const bots = {};
function botApp(id) { if (!bots[id]) { const a = initializeApp(firebaseConfig, 'provn-' + id); bots[id] = { app: a, auth: getAuth(a), db: getFirestore(a) }; } return bots[id]; }
const userOf = u => u ? { uid: u.uid, name: u.displayName || '', email: u.email || '', photo: u.photoURL || '', verified: !!u.emailVerified } : null;
const tsMs = t => (t && t.toMillis) ? t.toMillis() : Date.now();
const S = (v, n) => String(v || '').slice(0, n);
const media = m => (m || []).slice(0, 10).map(x => { const o = { type: x.type === 'video' ? 'video' : 'image', url: String(x.url) }; if (x.w) o.w = Math.round(x.w); if (x.h) o.h = Math.round(x.h); return o; });
const rows = s => s.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, t: tsMs(x.at || x.createdAt || x.updatedAt) }; });
const me = () => Cloud.user;

const Cloud = {
  user: null, ready: false, host: null,

  async signIn() {
    try { await signInWithPopup(auth, provider); }
    catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) return signInWithRedirect(auth, provider);
      throw e;
    }
  },
  signOut: () => Cloud.as !== 'admin' ? Cloud.actAs('admin') : fbSignOut(auth),

  /* ---------- profiles ---------- */
  async loadProfile(uid) { const s = await getDoc(doc(db, 'users', uid || me().uid)); return s.exists() ? { uid: s.id, ...s.data() } : null; },
  saveProfile(p) {
    const d = { updatedAt: serverTimestamp() };
    ['name', 'city'].forEach(k => { if (typeof p[k] === 'string') d[k] = S(p[k], 40); });
    if (typeof p.bio === 'string') d.bio = S(p.bio, 200);
    if (typeof p.photo === 'string' && (!p.photo || p.photo.startsWith('https://'))) d.photo = S(p.photo, 400);
    if (p.joinedAt) d.joinedAt = p.joinedAt === true ? serverTimestamp() : p.joinedAt;
    return setDoc(doc(db, 'users', me().uid), d, { merge: true });
  },
  acceptTerms() { return setDoc(doc(db, 'users', me().uid), { termsAt: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true }); },
  /* ---------- block and report ---------- */
  async blocks() { const s = await getDocs(collection(db, 'users', me().uid, 'blocks')); return s.docs.map(d => ({ uid: d.id, ...d.data() })); },
  block(uid, name, on) { const r = doc(db, 'users', me().uid, 'blocks', uid); return on ? setDoc(r, { name: S(name, 60), at: serverTimestamp() }) : deleteDoc(r); },
  report(r) {
    return addDoc(collection(db, 'reports'), { from: me().uid, fromName: S(me().name, 40), kind: r.kind === 'post' ? 'post' : 'user', target: S(r.target, 64), targetName: S(r.targetName, 60),
      ref: S(r.ref, 64), reason: S(r.reason, 300), status: 'new', at: serverTimestamp() });
  },
  /* ---------- delete my account (Settings) ---------- */
  async deleteAccount(onStep) {
    const u = me(), step = t => onStep && onStep(t);
    if (Cloud.as !== 'admin') throw new Error('Switch back to your own account first');
    if (Cloud.isAdmin()) throw new Error('The admin account can’t be deleted from the app');
    step('Removing your posts…');
    for (const p of await Cloud.hostPosts(u.uid).catch(() => [])) await deleteDoc(doc(db, 'posts', p.id)).catch(() => {});
    for (const s of (await getDocs(query(collection(db, 'stories'), where('uid', '==', u.uid))).catch(() => ({ docs: [] }))).docs) await deleteDoc(s.ref).catch(() => {});
    step('Removing reposts and follows…');
    for (const r of (await getDocs(query(collection(db, 'reposts'), where('uid', '==', u.uid))).catch(() => ({ docs: [] }))).docs) await Cloud.repost({ id: r.data().post }, false).catch(() => deleteDoc(r.ref).catch(() => {}));
    for (const f of (await getDocs(query(collection(db, 'follows'), where('from', '==', u.uid))).catch(() => ({ docs: [] }))).docs) await deleteDoc(f.ref).catch(() => {});
    step('Leaving communities…');
    for (const c of await Cloud.myComms(u.uid).catch(() => [])) await Cloud.joinComm(c, false).catch(() => {});
    step('Cancelling registrations…');
    for (const g of (await getDocs(collection(db, 'users', u.uid, 'going')).catch(() => ({ docs: [] }))).docs) {
      const r = await getDoc(doc(db, 'events', g.id, 'regs', u.uid)).catch(() => null);
      if (r && r.exists() && r.data().pay !== 'paid') await deleteDoc(r.ref).catch(() => {});
      await deleteDoc(g.ref).catch(() => {});
    }
    for (const b of (await getDocs(collection(db, 'users', u.uid, 'blocks')).catch(() => ({ docs: [] }))).docs) await deleteDoc(b.ref).catch(() => {});
    await deleteDoc(doc(db, 'users', u.uid)).catch(() => {});
    step('Deleting your sign-in…');
    try { await deleteUser(auth.currentUser); }
    catch (e) { if (e.code !== 'auth/requires-recent-login') throw e; await reauthenticateWithPopup(auth.currentUser, provider); await deleteUser(auth.currentUser); }
    try { localStorage.clear(); } catch (e) {}
  },
  /* once a day per person: counts daily/weekly/monthly active users for the admin's analytics */
  async ping(prof) {
    const u = me(); if (!u) return;
    const day = new Date().toLocaleDateString('en-CA'), k = 'goirl_ping_' + u.uid;
    try { if (localStorage.getItem(k) === day) return; } catch (e) {}
    try {
      if (prof && !prof.joinedAt) await setDoc(doc(db, 'users', u.uid), { joinedAt: prof.updatedAt || serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
      await setDoc(doc(db, 'active', day + '__' + u.uid), { uid: u.uid, day, city: S(prof && prof.city, 40), at: serverTimestamp() });
    } catch (e) { if (e.code !== 'permission-denied') console.warn('ping', e.code); }
    try { localStorage.setItem(k, day); } catch (e) {}
  },
  async people() { const s = await getDocs(query(collection(db, 'users'), limit(500))); return s.docs.map(d => ({ uid: d.id, ...d.data() })).filter(x => x.name); },

  /* ---------- hosts: users apply, the admin approves ---------- */
  async loadHost(uid) { const s = await getDoc(doc(db, 'hosts', uid || me().uid)); return s.exists() ? { uid: s.id, ...s.data() } : null; },
  async hosts() { const s = await getDocs(query(collection(db, 'hosts'), limit(500))); return s.docs.map(d => ({ uid: d.id, ...d.data() })).filter(h => !h.revoked); },
  saveHost(h) {
    const d = { updatedAt: serverTimestamp() };
    ['name', 'org'].forEach(k => { if (typeof h[k] === 'string') d[k] = S(h[k], 60); });
    if (typeof h.bio === 'string') d.bio = S(h.bio, 300);
    if (typeof h.upi === 'string') d.upi = S(h.upi.trim(), 60);
    if (typeof h.photo === 'string') d.photo = S(h.photo, 400);
    if (typeof h.city === 'string') d.city = S(h.city, 40);
    if (Array.isArray(h.acts)) d.acts = h.acts.slice(0, 12).map(x => S(x, 30));
    return updateDoc(doc(db, 'hosts', me().uid), d);
  },
  async myHostApp() { const s = await getDoc(doc(db, 'hostApps', me().uid)); return s.exists() ? s.data() : null; },
  applyHost(a) {
    return setDoc(doc(db, 'hostApps', me().uid), { uid: me().uid, name: S(a.name, 60), org: S(a.org, 60), phone: S(a.phone, 20), city: S(a.city, 40),
      acts: (a.acts || []).slice(0, 12).map(x => S(x, 30)), about: S(a.about, 400), links: S(a.links, 200), status: 'new', at: serverTimestamp() });
  },

  /* ---------- venues (admin adds) and venue requests (hosts ask, admin decides) ---------- */
  async venues() { const s = await getDocs(query(collection(db, 'venues'), limit(500))); return s.docs.map(d => ({ id: d.id, ...d.data() })).filter(v => !v.hidden); },
  async venue(id) { const s = await getDoc(doc(db, 'venues', id)); return s.exists() ? { id, ...s.data() } : null; },
  async myVenueReqs() { const s = await getDocs(query(collection(db, 'venueReqs'), where('host', '==', me().uid), limit(200))); return rows(s).sort((a, b) => b.t - a.t); },

  /* ---------- events ---------- */
  async createEvent(e) {
    const u = me(), h = Cloud.host || {}, b = writeBatch(db), ref = doc(collection(db, 'events'));
    const d = { host: u.uid, hostName: S(h.org || h.name || u.name, 60), hostPhoto: S(h.photo || u.photo, 400), title: S(e.title, 90), act: S(e.act, 30), about: S(e.about, 1500),
      incl: (e.incl || []).slice(0, 12).map(x => S(x, 80)), date: e.date, time: S(e.time, 10), end: S(e.end, 10), spots: Math.max(0, Math.min(5000, Math.round(e.spots) || 0)),
      fee: Math.max(0, Math.min(100000, Math.round(e.fee) || 0)), cover: S(e.cover, 400), media: media(e.media), city: S(e.city, 40), place: S(e.place, 120),
      venue: S(e.venue, 40), venueName: S(e.venueName, 80), status: e.venue ? 'pending' : 'live', at: serverTimestamp() };
    if (typeof e.lat === 'number' && typeof e.lng === 'number') { d.lat = e.lat; d.lng = e.lng; }
    b.set(ref, d);
    if (e.venue) b.set(doc(collection(db, 'venueReqs')), { event: ref.id, eventTitle: d.title, host: u.uid, hostName: d.hostName, venue: d.venue, venueName: d.venueName,
      date: d.date, time: d.time, end: d.end, spots: d.spots, note: S(e.note, 300), status: 'new', at: serverTimestamp() });
    await b.commit(); return ref.id;
  },
  updateEvent(id, e) {
    const d = {};
    ['title', 'about', 'place'].forEach(k => { if (typeof e[k] === 'string') d[k] = S(e[k], k === 'about' ? 1500 : 120); });
    if (Array.isArray(e.incl)) d.incl = e.incl.slice(0, 12).map(x => S(x, 80));
    ['spots', 'fee'].forEach(k => { if (typeof e[k] === 'number') d[k] = Math.max(0, Math.round(e[k])); });
    ['time', 'end'].forEach(k => { if (typeof e[k] === 'string') d[k] = S(e[k], 10); });
    if (typeof e.cover === 'string') d.cover = S(e.cover, 400);
    if (e.cancel) d.status = 'cancelled';
    return updateDoc(doc(db, 'events', id), d);
  },
  async events() {
    const today = new Date().toISOString().slice(0, 10);
    const s = await getDocs(query(collection(db, 'events'), where('date', '>=', today), limit(300)));
    return rows(s).filter(e => e.status === 'live').sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  },
  async event(id) {
    const s = await getDoc(doc(db, 'events', id)); if (!s.exists()) return null;
    const e = { id, ...s.data() };
    const [c, m] = await Promise.all([getCountFromServer(collection(db, 'events', id, 'regs')).catch(() => null), me() ? getDoc(doc(db, 'events', id, 'regs', me().uid)) : null]);
    e.going = c ? c.data().count : 0; e.mine = m && m.exists() ? m.data() : null; return e;
  },
  async hostEvents(uid) { const s = await getDocs(query(collection(db, 'events'), where('host', '==', uid), limit(200))); return rows(s).sort((a, b) => (b.date || '').localeCompare(a.date || '')); },
  async goingCount(id) { try { return (await getCountFromServer(collection(db, 'events', id, 'regs'))).data().count; } catch (e) { return 0; } },
  async register(e, pay) {
    const u = me(), b = writeBatch(db), r = { uid: u.uid, name: S(u.name, 40), photo: S(u.photo, 400), at: serverTimestamp(), pay: e.fee ? 'pending' : 'free' };
    if (e.fee) { r.ref = S(pay.ref, 40); r.amt = e.fee; }
    b.set(doc(db, 'events', e.id, 'regs', u.uid), r);
    b.set(doc(db, 'users', u.uid, 'going', e.id), { title: S(e.title, 90), date: e.date, time: S(e.time, 10), place: S(e.venueName || e.place, 120), cover: S(e.cover, 400), host: e.host, at: serverTimestamp() });
    return b.commit();
  },
  unregister(id) { const b = writeBatch(db); b.delete(doc(db, 'events', id, 'regs', me().uid)); b.delete(doc(db, 'users', me().uid, 'going', id)); return b.commit(); },
  async regs(id) { const s = await getDocs(query(collection(db, 'events', id, 'regs'), limit(1000))); return rows(s).sort((a, b) => a.t - b.t); },
  setPay(eid, uid, pay) { return updateDoc(doc(db, 'events', eid, 'regs', uid), { pay }); },
  async myGoing(uid) { const s = await getDocs(query(collection(db, 'users', uid || me().uid, 'going'), limit(200))); return rows(s).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)); },

  /* ---------- posts and reels (hosts only) ---------- */
  async createPost(p) {
    const c = p.comm || null, u = c ? Cloud.adminUser : me(), h = Cloud.host || {}, d = c ? adb : db;
    return (await addDoc(collection(d, 'posts'), { uid: u.uid, name: S(c ? c.name : (h.org || h.name || u.name), 60), photo: S(c ? c.photo : (h.photo || u.photo), 400), text: S(p.text, 2000),
      media: media(p.media), reel: !!p.reel, event: S(p.event, 40), comm: c ? c.id : '', mentions: (p.mentions || []).slice(0, 20).map(m => ({ uid: S(m.uid, 64), name: S(m.name, 60) })), tags: (p.tags || []).slice(0, 20).map(t => S(t, 40)), likes: 0, comments: 0, reposts: 0, flags: 0, at: serverTimestamp() })).id;
  },
  /* ---------- stories (24 hours; hosts, and the admin for communities) ---------- */
  async stories() { const s = await getDocs(query(collection(db, 'stories'), where('at', '>=', new Date(Date.now() - 864e5)), limit(300))); return rows(s).sort((a, b) => a.t - b.t); },
  createStory(m, comm) {
    const c = comm || null, u = c ? Cloud.adminUser : me(), h = Cloud.host || {};
    return addDoc(collection(c ? adb : db, 'stories'), { uid: u.uid, name: S(c ? c.name : (h.org || h.name || u.name), 60), photo: S(c ? c.photo : (h.photo || u.photo), 400), comm: c ? c.id : '',
      media: { type: m.type === 'video' ? 'video' : 'image', url: String(m.url) }, at: serverTimestamp() });
  },
  deleteStory(id, comm) { return deleteDoc(doc(comm ? adb : db, 'stories', id)); },
  /* ---------- communities (the admin runs them; anyone can join) ---------- */
  async comms() { const s = await getDocs(query(collection(db, 'communities'), limit(300))); return s.docs.map(d => ({ id: d.id, ...d.data() })); },
  async comm(id) { const s = await getDoc(doc(db, 'communities', id)); return s.exists() ? { id, ...s.data() } : null; },
  async myComms(uid) { const s = await getDocs(query(collection(db, 'users', uid || me().uid, 'comms'), limit(300))); return s.docs.map(d => ({ id: d.id, ...d.data() })); },
  async commMembers(id) { const s = await getDocs(query(collection(db, 'communities', id, 'members'), limit(1000))); return s.docs.map(d => ({ uid: d.id, ...d.data() })); },
  async commPosts(id) { const s = await getDocs(query(collection(db, 'posts'), where('comm', '==', id), limit(150))); return rows(s).sort((a, b) => b.t - a.t); },
  joinComm(c, on) {
    const u = me(), b = writeBatch(db), m = doc(db, 'communities', c.id, 'members', u.uid), mine = doc(db, 'users', u.uid, 'comms', c.id);
    if (on) { b.set(m, { name: S(u.name, 40), photo: S(u.photo, 400), at: serverTimestamp() }); b.set(mine, { name: S(c.name, 60), photo: S(c.photo, 400), at: serverTimestamp() }); }
    else { b.delete(m); b.delete(mine); }
    b.update(doc(db, 'communities', c.id), { members: increment(on ? 1 : -1) });
    return b.commit();
  },
  async feed(n = 60) {
    const s = await getDocs(query(collection(db, 'posts'), orderBy('at', 'desc'), limit(n)));
    const list = rows(s);
    if (me()) await Promise.all(list.map(async p => {
      const [l, r, f] = await Promise.all([getDoc(doc(db, 'posts', p.id, 'likes', me().uid)), getDoc(doc(db, 'reposts', me().uid + '__' + p.id)), getDoc(doc(db, 'posts', p.id, 'flags', me().uid))]);
      p.liked = l.exists(); p.reposted = r.exists(); p.flagged = f.exists();
    }));
    return list;
  },
  async post(id) { const s = await getDoc(doc(db, 'posts', id)); return s.exists() ? { id, ...s.data(), t: tsMs(s.data().at) } : null; },
  async hostPosts(uid) { const s = await getDocs(query(collection(db, 'posts'), where('uid', '==', uid), limit(120))); return rows(s).sort((a, b) => b.t - a.t); },
  deletePost(id) { return deleteDoc(doc(db, 'posts', id)); },
  async toggle(kind, id, on) {   // likes / flags: the mark and the counter change together
    const b = writeBatch(db), mark = doc(db, 'posts', id, kind, me().uid);
    if (on) b.set(mark, { at: serverTimestamp() }); else b.delete(mark);
    b.update(doc(db, 'posts', id), { [kind]: increment(on ? 1 : -1) });
    return b.commit();
  },
  async repost(p, on) {
    const b = writeBatch(db), r = doc(db, 'reposts', me().uid + '__' + p.id);
    if (on) b.set(r, { uid: me().uid, name: S(me().name, 40), post: p.id, postBy: p.uid, at: serverTimestamp() }); else b.delete(r);
    b.update(doc(db, 'posts', p.id), { reposts: increment(on ? 1 : -1) });
    return b.commit();
  },
  async reposts(uid) {
    const s = await getDocs(query(collection(db, 'reposts'), where('uid', '==', uid), limit(100)));
    const rs = rows(s).sort((a, b) => b.t - a.t), posts = await Promise.all(rs.map(r => Cloud.post(r.post).catch(() => null)));
    return posts.filter(Boolean);
  },
  async comments(id) { const s = await getDocs(query(collection(db, 'posts', id, 'comments'), orderBy('at', 'asc'), limit(200))); return rows(s); },
  async addComment(id, text, mentions) {
    const b = writeBatch(db), c = doc(collection(db, 'posts', id, 'comments'));
    b.set(c, { uid: me().uid, name: S(me().name, 40), photo: S(me().photo, 400), text: S(text, 500), mentions: (mentions || []).slice(0, 10).map(m => ({ uid: S(m.uid, 64), name: S(m.name, 60) })), at: serverTimestamp() });
    b.update(doc(db, 'posts', id), { comments: increment(1) });
    return b.commit();
  },
  async deleteComment(pid, cid) { const b = writeBatch(db); b.delete(doc(db, 'posts', pid, 'comments', cid)); b.update(doc(db, 'posts', pid), { comments: increment(-1) }); return b.commit(); },

  /* ---------- follows (anyone can follow a host) ---------- */
  follow(uid, name, on) {
    const ref = doc(db, 'follows', me().uid + '__' + uid);
    return on ? setDoc(ref, { from: me().uid, to: uid, fromName: S(me().name, 40), toName: S(name, 60), at: serverTimestamp() }) : deleteDoc(ref);
  },
  async graph(uid) {
    const [a, b] = await Promise.all([getDocs(query(collection(db, 'follows'), where('to', '==', uid), limit(2000))), getDocs(query(collection(db, 'follows'), where('from', '==', uid), limit(2000)))]);
    return { followers: a.docs.map(d => ({ uid: d.data().from, name: d.data().fromName })), following: b.docs.map(d => ({ uid: d.data().to, name: d.data().toName })) };
  },

  /* ---------- notifications ---------- */
  notify(to, kind, n = {}) {
    if (!me() || !to || to === me().uid) return;
    const data = { to, from: me().uid, fromName: S(n.name || me().name, 60), fromPhoto: S(me().photo, 400), kind, ref: S(n.ref, 64), col: S(n.col, 12), text: S(n.text, 140), at: serverTimestamp(), read: false };
    const fixed = ['like', 'follow', 'repost'].includes(kind);
    return (fixed ? setDoc(doc(db, 'notifs', `${kind}__${me().uid}__${data.ref}`), data) : addDoc(collection(db, 'notifs'), data)).catch(e => console.warn('notify', e.code));
  },
  unnotify(kind, ref) { return deleteDoc(doc(db, 'notifs', `${kind}__${me().uid}__${ref}`)).catch(() => {}); },
  listenNotifs(cb) { return onSnapshot(query(collection(db, 'notifs'), where('to', '==', me().uid), limit(100)), s => cb(rows(s).sort((a, b) => b.t - a.t)), e => console.warn('notifs', e.code)); },
  markRead(ids) { if (!ids.length) return; const b = writeBatch(db); ids.slice(0, 400).forEach(id => b.update(doc(db, 'notifs', id), { read: true })); return b.commit().catch(() => {}); },

  /* ---------- direct messages ---------- */
  chatId: (a, b) => [a, b].sort().join('__'),
  listenChats(cb) {
    return onSnapshot(query(collection(db, 'chats'), where('members', 'array-contains', me().uid), limit(100)),
      s => cb(s.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, t: tsMs(x.lastAt), seenMs: Object.fromEntries(Object.entries(x.seen || {}).map(([k, v]) => [k, tsMs(v)])) }; }).sort((a, b) => b.t - a.t)), e => console.warn('chats', e.code));
  },
  listenMsgs(cid, cb) {
    return onSnapshot(query(collection(db, 'chats', cid, 'msgs'), orderBy('at', 'desc'), limit(150)),
      s => cb(s.docs.map(d => { const x = d.data({ serverTimestamps: 'estimate' }); return { id: d.id, ...x, t: tsMs(x.at), pending: d.metadata.hasPendingWrites }; }).reverse()), e => cb(null, e));
  },
  sendMsg(other, text) {
    const u = me(), cid = Cloud.chatId(u.uid, other.uid), members = [u.uid, other.uid].sort(), b = writeBatch(db);
    b.set(doc(db, 'chats', cid), { members, names: { [u.uid]: S(u.name, 40), [other.uid]: S(other.name, 40) }, photos: { [u.uid]: S(u.photo, 400), [other.uid]: S(other.photo, 400) },
      last: S(text, 200), lastFrom: u.uid, lastAt: serverTimestamp(), seen: { [u.uid]: serverTimestamp() } }, { merge: true });
    b.set(doc(collection(db, 'chats', cid, 'msgs')), { uid: u.uid, text: S(text, 1000), at: serverTimestamp() });
    return b.commit();
  },
  seen(cid) { return updateDoc(doc(db, 'chats', cid), { ['seen.' + me().uid]: serverTimestamp() }).catch(() => {}); },

  async config() { const s = await getDoc(doc(db, 'config', 'app')); return s.exists() ? s.data() : {}; },
  async banned() { return (await getDoc(doc(db, 'bans', me().uid))).exists(); },

  /* ---------- admin ---------- */
  isAdmin() { const u = Cloud.adminUser; return !!(u && u.email === ADMIN_EMAIL && u.verified); },
  as: 'admin', adminUser: null,
  BOTS: { bot1: { name: 'Aarav (bot)', city: 'Ahmedabad' }, bot2: { name: 'Meera (bot)', city: 'Ahmedabad' } },
  async botCreds() { const s = await getDoc(doc(adb, 'private', 'bots')); return s.exists() ? s.data() : {}; },
  async setupBots() {
    if (!Cloud.isAdmin()) throw new Error('Admin only');
    const creds = await Cloud.botCreds();
    for (const id of Object.keys(Cloud.BOTS)) {
      if (creds[id]) continue;
      const B = Cloud.BOTS[id], b = botApp(id), rnd = Math.random().toString(36).slice(2, 10);
      const email = `provn.${id}.${rnd}@example.com`, pw = 'Pv!' + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2, 6);
      const c = await createUserWithEmailAndPassword(b.auth, email, pw);
      await updateProfile(c.user, { displayName: B.name });
      creds[id] = { email, pw, uid: c.user.uid, name: B.name };
      await setDoc(doc(adb, 'private', 'bots'), creds);
      await setDoc(doc(b.db, 'users', c.user.uid), { name: B.name, city: B.city, updatedAt: serverTimestamp() }, { merge: true });
    }
    return creds;
  },
  async actAs(id) {
    if (!Cloud.isAdmin()) throw new Error('Admin only');
    if (id === 'admin') { db = adb; Cloud.as = 'admin'; Cloud.user = Cloud.adminUser; }
    else {
      const creds = await Cloud.botCreds(); if (!creds[id]) throw new Error('Set up the test bots first');
      const b = botApp(id); if (!b.auth.currentUser) await signInWithEmailAndPassword(b.auth, creds[id].email, creds[id].pw);
      db = b.db; Cloud.as = id; Cloud.user = { ...userOf(b.auth.currentUser), name: creds[id].name, bot: id };
    }
    localStorage.setItem('provn_as', id);
    await Cloud.refreshHost();
    window.dispatchEvent(new CustomEvent('cloud-auth', { detail: Cloud.user }));
  },
  async refreshHost() { try { Cloud.host = Cloud.user ? await Cloud.loadHost(Cloud.user.uid) : null; if (Cloud.host && Cloud.host.revoked) Cloud.host = null; } catch (e) { Cloud.host = null; } return Cloud.host; },
  admin: {
    async stats() {
      const c = q => getCountFromServer(q).then(r => r.data().count).catch(() => '–');
      const [users, hosts, events, posts, venues, apps, reqs, comms] = await Promise.all([c(collection(adb, 'users')), c(collection(adb, 'hosts')), c(collection(adb, 'events')), c(collection(adb, 'posts')),
        c(collection(adb, 'venues')), c(query(collection(adb, 'hostApps'), where('status', '==', 'new'))), c(query(collection(adb, 'venueReqs'), where('status', '==', 'new'))), c(collection(adb, 'communities'))]);
      return { users, hosts, events, posts, venues, apps, reqs, comms };
    },
    async hostApps() { const s = await getDocs(query(collection(adb, 'hostApps'), limit(300))); return rows(s).sort((a, b) => b.t - a.t); },
    async approveHost(a) {
      const b = writeBatch(adb);
      b.set(doc(adb, 'hosts', a.uid), { name: S(a.name, 60), org: S(a.org, 60), bio: S(a.about, 300), city: S(a.city, 40), acts: (a.acts || []).slice(0, 12), photo: S(a.photo, 400), upi: '', verified: true, revoked: false, at: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true });
      b.update(doc(adb, 'hostApps', a.uid), { status: 'approved' });
      return b.commit();
    },
    rejectHost(uid) { return updateDoc(doc(adb, 'hostApps', uid), { status: 'rejected' }); },
    async makeHost(u) { return setDoc(doc(adb, 'hosts', u.uid), { name: S(u.name, 60), org: S(u.name, 60), bio: '', city: S(u.city, 40), acts: [], photo: S(u.photo, 400), upi: '', verified: true, revoked: false, at: serverTimestamp(), updatedAt: serverTimestamp() }, { merge: true }); },
    revokeHost(uid, on) { return updateDoc(doc(adb, 'hosts', uid), { revoked: !!on }); },
    async allHosts() { const s = await getDocs(query(collection(adb, 'hosts'), limit(500))); return s.docs.map(d => ({ uid: d.id, ...d.data() })); },
    saveVenue(v, id) {
      const d = { name: S(v.name, 80), addr: S(v.addr, 160), city: S(v.city, 40), acts: (v.acts || []).slice(0, 15).map(x => S(x, 30)), capacity: Math.max(0, Math.round(v.capacity) || 0),
        phone: S(v.phone, 20), info: S(v.info, 600), price: S(v.price, 80), photos: (v.photos || []).slice(0, 8).map(x => S(x, 400)), lat: +v.lat || 0, lng: +v.lng || 0, hidden: !!v.hidden, updatedAt: serverTimestamp() };
      return id ? setDoc(doc(adb, 'venues', id), d) : addDoc(collection(adb, 'venues'), d);
    },
    deleteVenue(id) { return deleteDoc(doc(adb, 'venues', id)); },
    saveComm(c, id) {
      const d = { name: S(c.name, 60), about: S(c.about, 400), act: S(c.act, 30), city: S(c.city, 40), photo: S(c.photo, 400), updatedAt: serverTimestamp() };
      return id ? updateDoc(doc(adb, 'communities', id), d) : addDoc(collection(adb, 'communities'), { ...d, members: 0, at: serverTimestamp() });
    },
    deleteComm(id) { return deleteDoc(doc(adb, 'communities', id)); },
    async allVenues() { const s = await getDocs(query(collection(adb, 'venues'), limit(1000))); return s.docs.map(d => ({ id: d.id, ...d.data() })); },
    async venueReqs() { const s = await getDocs(query(collection(adb, 'venueReqs'), limit(500))); return rows(s).sort((a, b) => b.t - a.t); },
    decideVenue(r, ok) {
      const b = writeBatch(adb);
      b.update(doc(adb, 'venueReqs', r.id), { status: ok ? 'accepted' : 'declined' });
      b.update(doc(adb, 'events', r.event), { status: ok ? 'live' : 'declined' });
      return b.commit();
    },
    async allEvents() { const s = await getDocs(query(collection(adb, 'events'), limit(500))); return rows(s).sort((a, b) => (b.date || '').localeCompare(a.date || '')); },
    setEventStatus(id, status) { return updateDoc(doc(adb, 'events', id), { status }); },
    deleteEvent(id) { return deleteDoc(doc(adb, 'events', id)); },
    async users() {
      const [u, b, h] = await Promise.all([getDocs(query(collection(adb, 'users'), limit(1000))), getDocs(collection(adb, 'bans')), getDocs(collection(adb, 'hosts'))]);
      const banned = new Set(b.docs.map(d => d.id)), hosts = new Set(h.docs.filter(d => !d.data().revoked).map(d => d.id));
      return u.docs.map(d => ({ uid: d.id, ...d.data(), t: tsMs(d.data().updatedAt), banned: banned.has(d.id), host: hosts.has(d.id) })).sort((a, b) => b.t - a.t);
    },
    ban(uid, on) { const r = doc(adb, 'bans', uid); return on ? setDoc(r, { at: serverTimestamp(), by: Cloud.adminUser.email }) : deleteDoc(r); },
    async flagged() { const s = await getDocs(query(collection(adb, 'posts'), where('flags', '>', 0), limit(100))); return rows(s).sort((a, b) => b.flags - a.flags); },
    async clearFlags(id) { const s = await getDocs(collection(adb, 'posts', id, 'flags')), b = writeBatch(adb); s.docs.forEach(d => b.delete(d.ref)); b.update(doc(adb, 'posts', id), { flags: 0 }); return b.commit(); },
    deletePost(id) { return deleteDoc(doc(adb, 'posts', id)); },
    async reports() { const s = await getDocs(query(collection(adb, 'reports'), limit(200))); return rows(s).sort((a, b) => b.t - a.t); },
    closeReport(id) { return deleteDoc(doc(adb, 'reports', id)); },
    async recentPosts() { const s = await getDocs(query(collection(adb, 'posts'), orderBy('at', 'desc'), limit(40))); return rows(s); },
    setConfig(c) { const d = { updatedAt: serverTimestamp() }; if ('announce' in c) d.announce = S(c.announce, 280); return setDoc(doc(adb, 'config', 'app'), d, { merge: true }); },
    /* everything the analytics screen needs, in one go (reads count toward the daily free quota) */
    async analytics(sinceDays) {
      const since = new Date(Date.now() - sinceDays * 864e5).toLocaleDateString('en-CA');
      const all = (q, n = 5000) => getDocs(query(q, limit(n))).then(rows).catch(e => { console.warn('analytics', e.code); return []; });
      const cg = (name, n = 5000) => getDocs(query(collectionGroup(adb, name), limit(n))).then(s => s.docs.map(d => { const x = d.data(); return { id: d.id, parent: d.ref.parent.parent ? d.ref.parent.parent.id : '', top: d.ref.parent.parent ? d.ref.parent.parent.parent.id : '', ...x, t: tsMs(x.at) }; })).catch(e => { console.warn('analytics', name, e.code); return []; });
      const [users, hosts, events, posts, comms, venues, venueReqs, follows, stories, active, regs, likes, comments, members] = await Promise.all([
        all(collection(adb, 'users')), getDocs(collection(adb, 'hosts')).then(s => s.docs.map(d => ({ uid: d.id, ...d.data() }))).catch(() => []), all(collection(adb, 'events')), all(collection(adb, 'posts')),
        getDocs(collection(adb, 'communities')).then(s => s.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => []), getDocs(collection(adb, 'venues')).then(s => s.docs.map(d => ({ id: d.id, ...d.data() }))).catch(() => []),
        all(collection(adb, 'venueReqs')), all(collection(adb, 'follows')), all(collection(adb, 'stories'), 2000),
        all(query(collection(adb, 'active'), where('day', '>=', since)), 20000),
        cg('regs'), cg('likes'), cg('comments'), cg('members')]);
      users.forEach(u => { u.uid = u.id; u.joined = tsMs(u.joinedAt || u.updatedAt); });
      return { users, hosts, events, posts, comms, venues, venueReqs, follows, stories, active, regs: regs.filter(r => r.top === 'events'), likes: likes.filter(r => r.top === 'posts'), comments: comments.filter(r => r.top === 'posts'), members: members.filter(r => r.top === 'communities'), at: Date.now() };
    },
    /* remove everything from the old version of the app (results, meetups, products, …) */
    async purgeOld() {
      let n = 0;
      for (const c of ['results', 'best', 'meetups', 'products', 'productClicks', 'venueApps', 'venueLeads', 'bookings', 'eventResults', 'records']) {
        const s = await getDocs(query(collection(adb, c), limit(500)));
        for (const d of s.docs) { await deleteDoc(d.ref).catch(() => {}); n++; }
      }
      const p = await getDocs(query(collection(adb, 'posts'), limit(500)));
      const hosts = new Set((await getDocs(collection(adb, 'hosts'))).docs.map(d => d.id));
      for (const d of p.docs) if (!hosts.has(d.data().uid) || !('reposts' in d.data())) { await deleteDoc(d.ref).catch(() => {}); n++; }
      const e = await getDocs(query(collection(adb, 'events'), limit(500)));
      for (const d of e.docs) if (!d.data().host) { await deleteDoc(d.ref).catch(() => {}); n++; }
      return n;
    }
  },

  /* photo or video upload straight to Cloudinary (unsigned preset) */
  uploadMedia(file, onProgress) {
    return new Promise((res, rej) => {
      const fd = new FormData(); fd.append('file', file); fd.append('upload_preset', CLOUDINARY.preset); fd.append('folder', 'goirl');
      const x = new XMLHttpRequest(); x.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloud}/auto/upload`);
      x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
      x.onload = () => { try { const j = JSON.parse(x.responseText); j.secure_url ? res({ url: j.secure_url, type: j.resource_type === 'video' ? 'video' : 'image', w: j.width || 0, h: j.height || 0 }) : rej(new Error(j.error?.message || 'Upload failed')); } catch (e) { rej(e); } };
      x.onerror = () => rej(new Error('Network error'));
      x.send(fd);
    });
  },
  thumb: url => url ? url.replace('/upload/', '/upload/so_1,w_720,c_limit/').replace(/\.[a-z0-9]+$/i, '.jpg') : '',
  img: (url, w = 1080) => url ? url.replace('/upload/', `/upload/w_${w},c_limit,q_auto,f_auto/`) : ''
};

getRedirectResult(auth).catch(() => {});
onAuthStateChanged(auth, async u => {
  Cloud.adminUser = userOf(u); Cloud.ready = true;
  const want = localStorage.getItem('provn_as');
  if (u && want && want !== 'admin' && Cloud.isAdmin()) { try { await Cloud.actAs(want); return; } catch (e) { console.warn('bot', e); } }
  db = adb; Cloud.as = 'admin'; Cloud.user = Cloud.adminUser; if (!u) localStorage.removeItem('provn_as');
  await Cloud.refreshHost();
  window.dispatchEvent(new CustomEvent('cloud-auth', { detail: Cloud.user }));
});
window.Cloud = Cloud;
window.dispatchEvent(new Event('cloud-ready'));
