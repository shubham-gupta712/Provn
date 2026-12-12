/* Firebase (project provn-96604) for live content and admin sign-in; Cloudinary for photo uploads.
   Visitors never sign in: they only read published places and journeys. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut, deleteUser, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, query, where, getDocs, getDoc, doc, setDoc, updateDoc, deleteDoc, writeBatch, serverTimestamp, increment, FieldPath, orderBy, limit, deleteField } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const app = initializeApp({
  apiKey: 'AIzaSyD0RInNbKgLZiGDfL20KH9L6RVlYMI806g',
  authDomain: 'provn-96604.firebaseapp.com',
  projectId: 'provn-96604',
  storageBucket: 'provn-96604.firebasestorage.app',
  messagingSenderId: '160948214906',
  appId: '1:160948214906:web:67bfd2cca7bc15f25c2fc3'
});
const auth = getAuth(app), db = getFirestore(app), provider = new GoogleAuthProvider();
const CLOUDINARY = { cloud: 'y3geoabc', preset: 'provn_unsigned', folder: 'goirl' };
export const ADMIN_EMAIL = 'shubhamgupta1414@gmail.com';
getRedirectResult(auth).catch(() => {});

const clean = o => JSON.parse(JSON.stringify(o)); /* drop undefined */
const rows = snap => snap.docs.map(d => ({ id: d.id, ...d.data() }));

export const cloud = {
  /* public content */
  /* a single version number in config/content that the admin bumps on every content change,
     so visitors read one document instead of every place when nothing has changed */
  async contentVersion() { const s = await getDoc(doc(db, 'config', 'content')); return s.exists() ? (s.data().v || 0) : 0; },
  bump() { return setDoc(doc(db, 'config', 'content'), { v: Date.now() }); },
  async content() {
    const [p, j] = await Promise.all([
      getDocs(query(collection(db, 'destinations'), where('published', '==', true))),
      getDocs(query(collection(db, 'journeys'), where('published', '==', true)))
    ]);
    return { places: rows(p), journeys: rows(j) };
  },

  /* admin */
  onUser(f) { return onAuthStateChanged(auth, u => f(u ? { uid: u.uid, email: u.email, name: u.displayName, photo: u.photoURL, admin: u.email === ADMIN_EMAIL && u.emailVerified } : null)); },
  async signIn() {
    try { await signInWithPopup(auth, provider); }
    catch (e) { if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) return signInWithRedirect(auth, provider); throw e; }
  },
  signOut() { return signOut(auth); },

  /* each user's saved places and trips: users/{uid}/data/app (Firestore can't nest arrays, so days are { stops: [...] }) */
  async loadUser(uid) {
    const s = await getDoc(doc(db, 'users', uid, 'data', 'app')); if (!s.exists()) return null;
    const d = s.data(); return { saved: d.saved || [], been: d.been || [], games: d.games || [], quiz: d.quiz || {}, trips: (d.trips || []).map(t => ({ ...t, days: (t.days || []).map(x => x.stops || []) })) };
  },
  saveUser(uid, { saved, trips, been = [], quiz = {}, games = [] }) {
    return setDoc(doc(db, 'users', uid, 'data', 'app'), { saved: saved.slice(0, 300), been: been.slice(0, 500), ...(games.length ? { games: games.slice(0, 200) } : {}), quiz: Object.fromEntries(Object.entries(quiz).slice(0, 500)),
      trips: trips.slice(0, 50).map(t => ({ id: t.id, name: String(t.name || 'My trip').slice(0, 60), created: t.created || 0, updated: t.updated || 0, days: t.days.slice(0, 60).map(x => ({ stops: x.slice(0, 40) })) })),
      updatedAt: serverTimestamp() });
  },
  /* member profile + activity: members/{uid} */
  async member(uid) { const s = await getDoc(doc(db, 'members', uid)); return s.exists() ? s.data() : null; },
  saveMember(uid, d, isNew) { return setDoc(doc(db, 'members', uid), clean({ ...d, ...(isNew ? { createdAt: serverTimestamp(), opens: 1 } : {}), lastSeen: serverTimestamp() }), { merge: true }); },
  touch(uid, d) { return setDoc(doc(db, 'members', uid), { ...clean(d), lastSeen: serverTimestamp(), opens: increment(1) }, { merge: true }); },
  view(uid, pid) { return updateDoc(doc(db, 'members', uid), new FieldPath('views', pid), increment(1)); },
  counts(uid, savedCount, tripCount) { return setDoc(doc(db, 'members', uid), { savedCount, tripCount, lastSeen: serverTimestamp() }, { merge: true }); },
  async members() { return rows(await getDocs(collection(db, 'members'))); },

  /* home tile photos: config/home { tiles: { mountains: {url, by}, ... }, regions: { north: {...} } } */
  async home() { const s = await getDoc(doc(db, 'config', 'home')); return s.exists() ? s.data() : {}; },
  saveHome(d) { return setDoc(doc(db, 'config', 'home'), clean({ tiles: d.tiles || {}, regions: d.regions || {}, updatedAt: serverTimestamp() })); },

  async deleteAccount() {
    const u = auth.currentUser; if (!u) return;
    await deleteDoc(doc(db, 'users', u.uid, 'data', 'app'));
    await deleteDoc(doc(db, 'members', u.uid));
    try { await deleteUser(u); }
    catch (e) { if (e.code !== 'auth/requires-recent-login') throw e; await reauthenticateWithPopup(u, provider); await deleteUser(u); }
  },
  async all() {
    const [p, j] = await Promise.all([getDocs(collection(db, 'destinations')), getDocs(collection(db, 'journeys'))]);
    return { places: rows(p), journeys: rows(j) };
  },
  async savePlace(p) { const { id, ...d } = p; await setDoc(doc(db, 'destinations', id), clean({ ...d, updatedAt: serverTimestamp() })); await this.bump(); },
  async deletePlace(id) { await deleteDoc(doc(db, 'destinations', id)); await this.bump(); },
  async saveJourney(j) { const { id, ...d } = j; await setDoc(doc(db, 'journeys', id), clean({ ...d, updatedAt: serverTimestamp() })); await this.bump(); },
  async deleteJourney(id) { await deleteDoc(doc(db, 'journeys', id)); await this.bump(); },
  /* make the live content exactly the built-in set: delete what is not in it, then write it */
  async replaceAll(places, journeys) {
    const [p, j] = await Promise.all([getDocs(collection(db, 'destinations')), getDocs(collection(db, 'journeys'))]);
    const keepP = new Set(places.map(x => x.id)), keepJ = new Set(journeys.map(x => x.id));
    const gone = [...p.docs.filter(d => !keepP.has(d.id)), ...j.docs.filter(d => !keepJ.has(d.id))];
    for (let i = 0; i < gone.length; i += 400) { const b = writeBatch(db); gone.slice(i, i + 400).forEach(d => b.delete(d.ref)); await b.commit(); }
    await this.importAll(places, journeys);
    return { removed: gone.length };
  },
  /* visitor tips: anyone signed in can suggest one; it shows after the admin approves it */
  async tips(place) { const s = await getDocs(query(collection(db, 'tips'), where('place', '==', place), where('status', '==', 'approved'))); return rows(s); },
  async myTips(uid, place) { const s = await getDocs(query(collection(db, 'tips'), where('uid', '==', uid), where('place', '==', place))); return rows(s); },
  addTip(t) { return setDoc(doc(collection(db, 'tips')), { place: t.place, text: t.text, name: t.name, uid: t.uid, status: 'pending', createdAt: serverTimestamp() }); },
  async allTips() { return rows(await getDocs(collection(db, 'tips'))); },
  setTip(id, status) { return updateDoc(doc(db, 'tips', id), { status }); },
  deleteTip(id) { return deleteDoc(doc(db, 'tips', id)); },
  /* Firestore allows at most 500 writes per batch, so write in chunks */
  async importAll(places, journeys) {
    const all = [...places.map(p => ['destinations', p]), ...journeys.map(j => ['journeys', j])];
    for (let i = 0; i < all.length; i += 400) {
      const b = writeBatch(db);
      all.slice(i, i + 400).forEach(([c, { id, ...d }]) => b.set(doc(db, c, id), clean({ ...d, published: true, updatedAt: serverTimestamp() })));
      await b.commit();
    }
    await this.bump();
  },

  /* Feed: plans people post (trip, get-together, event) that others can join.
     going is a map uid -> first name; the group-chat link sits in plans/{id}/private/info, readable only by people going */
  async plans(today) { return rows(await getDocs(query(collection(db, 'plans'), where('date', '>=', today), orderBy('date'), limit(60)))); },
  async addPlan(p, link) {
    const r = doc(collection(db, 'plans'));
    await setDoc(r, clean({ ...p, createdAt: serverTimestamp() }));
    if (link) await setDoc(doc(db, 'plans', r.id, 'private', 'info'), { link });
    return r.id;
  },
  /* capacity is enforced by the security rules on every write, so two people can't take the same last spot */
  join(id, uid, name) { return updateDoc(doc(db, 'plans', id), new FieldPath('going', uid), name); },
  request(id, uid, name) { return updateDoc(doc(db, 'plans', id), new FieldPath('req', uid), name); },
  leave(id, uid) { return updateDoc(doc(db, 'plans', id), new FieldPath('going', uid), deleteField(), new FieldPath('req', uid), deleteField()); },
  accept(id, uid, name) { return updateDoc(doc(db, 'plans', id), new FieldPath('going', uid), name, new FieldPath('req', uid), deleteField()); },
  decline(id, uid) { return updateDoc(doc(db, 'plans', id), new FieldPath('req', uid), deleteField()); },
  removeFrom(id, uid) { return updateDoc(doc(db, 'plans', id), new FieldPath('going', uid), deleteField()); },
  setPlanStatus(id, status) { return updateDoc(doc(db, 'plans', id), { status, updatedAt: serverTimestamp() }); },
  async updatePlan(id, p, link, oldLink) {
    const { going, req, uid, createdAt, ...rest } = p; // people are changed only through accept/remove, so an edit can't overwrite a join that just happened
    await updateDoc(doc(db, 'plans', id), { ...clean(rest), [`going.${uid}`]: going[uid] ?? deleteField(), updatedAt: serverTimestamp(),
      ...Object.fromEntries(['area', 'dur', 'booked', 'note', 'cost', 'pay', 'costNote', 'sponsor', 'fee', 'teams', 'teamSize', 'deadline', 'prize', 'rules'].filter(k => !(k in rest)).map(k => [k, deleteField()])) });
    if (link !== oldLink) await (link ? setDoc(doc(db, 'plans', id, 'private', 'info'), { link }) : deleteDoc(doc(db, 'plans', id, 'private', 'info')));
  },
  async plan(id) { const s = await getDoc(doc(db, 'plans', id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
  async planLink(id) { const s = await getDoc(doc(db, 'plans', id, 'private', 'info')); return s.exists() ? s.data().link : ''; },
  async deletePlan(id) { await deleteDoc(doc(db, 'plans', id, 'private', 'info')).catch(() => {}); await deleteDoc(doc(db, 'plans', id)); },

  /* photo upload to Cloudinary (unsigned preset); returns the image URL */
  upload(file, onProgress) {
    return new Promise((res, rej) => {
      const x = new XMLHttpRequest(), f = new FormData();
      f.append('file', file); f.append('upload_preset', CLOUDINARY.preset); f.append('folder', CLOUDINARY.folder);
      x.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloud}/image/upload`);
      x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
      x.onload = () => { try { const r = JSON.parse(x.responseText); r.secure_url ? res({ url: r.secure_url, w: r.width, h: r.height }) : rej(new Error(r.error && r.error.message || 'Upload failed')); } catch (e) { rej(e); } };
      x.onerror = () => rej(new Error('Upload failed. Check your connection.'));
      x.send(f);
    });
  }
};
