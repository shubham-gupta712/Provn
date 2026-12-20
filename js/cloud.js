/* Firebase (project provn-96604): sign-in, plans, posts and people; Cloudinary for photo and video uploads. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut, deleteUser, reauthenticateWithPopup } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, query, where, getDocs, getDoc, doc, setDoc, updateDoc, deleteDoc, serverTimestamp, increment, FieldPath, orderBy, limit, deleteField, onSnapshot, arrayRemove, arrayUnion, writeBatch, limitToLast } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';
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
  onUser(f) { return onAuthStateChanged(auth, u => f(u ? { uid: u.uid, email: u.email, name: u.displayName, photo: u.photoURL, admin: u.email === ADMIN_EMAIL && u.emailVerified } : null)); },
  async signIn() {
    try { await signInWithPopup(auth, provider); }
    catch (e) { if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) return signInWithRedirect(auth, provider); throw e; }
  },
  signOut() { return signOut(auth); },

  /* each user's saved plans: users/{uid}/data/app */
  async loadUser(uid) { const s = await getDoc(doc(db, 'users', uid, 'data', 'app')); return s.exists() ? { games: s.data().games || [] } : null; },
  saveUser(uid, { games = [] }) { return setDoc(doc(db, 'users', uid, 'data', 'app'), { games: games.slice(0, 200), updatedAt: serverTimestamp() }); },
  /* private profile answers: members/{uid} (only the user and the admin can read) */
  async member(uid) { const s = await getDoc(doc(db, 'members', uid)); return s.exists() ? s.data() : null; },
  saveMember(uid, d, isNew) { return setDoc(doc(db, 'members', uid), { ...clean(d), ...(isNew ? { createdAt: serverTimestamp(), opens: 1 } : {}), lastSeen: serverTimestamp() }, { merge: true }); },
  touch(uid, d) { return setDoc(doc(db, 'members', uid), { ...clean(d), lastSeen: serverTimestamp(), opens: increment(1) }, { merge: true }); },
  /* public card other people see and can tag: people/{uid} */
  savePerson(uid, { name, photo, city, bio }) { const n = String(name || 'Someone').slice(0, 60); return setDoc(doc(db, 'people', uid), { ...clean({ name: n, nameLower: n.toLowerCase(), photo: photo ? String(photo).slice(0, 300) : undefined, city: city ? String(city).slice(0, 60) : undefined, bio: bio != null ? String(bio).slice(0, 120) : undefined }), updatedAt: serverTimestamp() }, { merge: true }); }, // merge keeps the username
  async peopleIn(city) { return rows(await getDocs(query(collection(db, 'people'), where('city', '==', city), limit(16)))).map(p => ({ uid: p.id, ...p })); },
  async person(uid) { const s = await getDoc(doc(db, 'people', uid)); return s.exists() ? { uid: s.id, ...s.data() } : null; },
  /* search by @username prefix, and by name prefix unless the search starts with @ */
  async findPeople(q) { const t = q.toLowerCase().trim().replace(/^@/, ''); if (!t) return [];
    const [a, b] = await Promise.all([getDocs(query(collection(db, 'people'), where('username', '>=', t), where('username', '<=', t + '\uf8ff'), orderBy('username'), limit(8))), q.trim().startsWith('@') ? null : getDocs(query(collection(db, 'people'), where('nameLower', '>=', t), where('nameLower', '<=', t + '\uf8ff'), orderBy('nameLower'), limit(8)))]);
    const m = new Map(); [a, b].forEach(x => x && rows(x).forEach(p => m.set(p.id, { uid: p.id, ...p }))); return [...m.values()]; },
  /* usernames: names/{handle} -> {uid} makes each one unique; the people card shows it */
  async nameOwner(h) { const s = await getDoc(doc(db, 'names', h)); return s.exists() ? s.data().uid : null; },
  setUsername(uid, h, old, name) { const b = writeBatch(db), n = String(name || 'Someone').slice(0, 60); b.set(doc(db, 'names', h), { uid }); if (old && old !== h) b.delete(doc(db, 'names', old)); b.set(doc(db, 'people', uid), { username: h, name: n, nameLower: n.toLowerCase(), updatedAt: serverTimestamp() }, { merge: true }); return b.commit(); },
  /* friends/{a_b} (ids sorted): a request until the other person accepts */
  watchFriends(uid, f, err) { return onSnapshot(query(collection(db, 'friends'), where('uids', 'array-contains', uid)), s => f(rows(s)), err); },
  addFriend(me, meName, other, otherName) { const u = [me, other].sort(); return setDoc(doc(db, 'friends', u.join('_')), { uids: u, from: me, to: other, names: { [me]: meName, [other]: otherName }, status: 'pending', at: serverTimestamp() }); },
  acceptFriend(id) { return updateDoc(doc(db, 'friends', id), { status: 'accepted', since: serverTimestamp() }); },
  dropFriend(id) { return deleteDoc(doc(db, 'friends', id)); },
  /* every plan someone has been in (ppl lists who is going), for friendship stats and streaks */
  /* reports go to the admin; suspensions and the app-wide announcement are set from the admin console */
  report(r) { return setDoc(doc(collection(db, 'reports')), { ...r, status: 'new', at: serverTimestamp() }); },
  async myBan(uid) { const s = await getDoc(doc(db, 'bans', uid)); return s.exists() ? s.data() : null; },
  async appConfig() { const s = await getDoc(doc(db, 'config', 'app')); return s.exists() ? s.data() : {}; },
  async history(uid) { return rows(await getDocs(query(collection(db, 'plans'), where('ppl', 'array-contains', uid), limit(300)))); },

  async deleteAccount() {
    const u = auth.currentUser; if (!u) return;
    const mine = await getDocs(query(collection(db, 'posts'), where('uid', '==', u.uid), limit(200)));
    await Promise.all(mine.docs.map(d => deleteDoc(d.ref)));
    await deleteDoc(doc(db, 'users', u.uid, 'data', 'app'));
    await deleteDoc(doc(db, 'members', u.uid));
    const fr = await getDocs(query(collection(db, 'friends'), where('uids', 'array-contains', u.uid)));
    await Promise.all(fr.docs.map(d => deleteDoc(d.ref)));
    const me = await getDoc(doc(db, 'people', u.uid)), h = me.exists() && me.data().username;
    if (h) await deleteDoc(doc(db, 'names', h)).catch(() => {});
    await deleteDoc(doc(db, 'people', u.uid));
    try { await deleteUser(u); }
    catch (e) { if (e.code !== 'auth/requires-recent-login') throw e; await reauthenticateWithPopup(u, provider); await deleteUser(u); }
  },

  /* Plans people post (games, dining, movies, hangouts) that others can join.
     going is a map uid -> first name; the group-chat link sits in plans/{id}/private/info, readable only by people going */
  async plans(today) { return rows(await getDocs(query(collection(db, 'plans'), where('date', '>=', today), orderBy('date'), limit(150)))); },
  /* live: every join, leave or edit reaches everyone's screen within a moment */
  watchPlans(today, f, err) { return onSnapshot(query(collection(db, 'plans'), where('date', '>=', today), orderBy('date'), limit(150)), s => f(rows(s)), err); },
  async addPlan(p, link) {
    const r = doc(collection(db, 'plans'));
    await setDoc(r, { ...clean(p), ppl: Object.keys(p.going || {}), createdAt: serverTimestamp() }); // clean() first: JSON would turn the server-time marker into a plain map
    if (link) await setDoc(doc(db, 'plans', r.id, 'private', 'info'), { link });
    return r.id;
  },
  /* capacity is enforced by the security rules on every write, so two people can't take the same last spot */
  join(id, uid, name) { return updateDoc(doc(db, 'plans', id), new FieldPath('going', uid), name, 'ppl', arrayUnion(uid)); },
  request(id, uid, name) { return updateDoc(doc(db, 'plans', id), new FieldPath('req', uid), name); },
  leave(id, uid) { return updateDoc(doc(db, 'plans', id), new FieldPath('going', uid), deleteField(), new FieldPath('req', uid), deleteField(), 'ppl', arrayRemove(uid)); },
  accept(id, uid, name) { return updateDoc(doc(db, 'plans', id), new FieldPath('going', uid), name, new FieldPath('req', uid), deleteField(), 'ppl', arrayUnion(uid)); },
  decline(id, uid) { return updateDoc(doc(db, 'plans', id), new FieldPath('req', uid), deleteField()); },
  removeFrom(id, uid) { return updateDoc(doc(db, 'plans', id), new FieldPath('going', uid), deleteField(), 'ppl', arrayRemove(uid)); },
  setPlanStatus(id, status) { return updateDoc(doc(db, 'plans', id), { status, updatedAt: serverTimestamp() }); },
  async updatePlan(id, p, link, oldLink) {
    const { going, req, uid, createdAt, ...rest } = p; // people are changed only through accept/remove, so an edit can't overwrite a join that just happened
    await updateDoc(doc(db, 'plans', id), { ...clean(rest), [`going.${uid}`]: going[uid] ?? deleteField(), ppl: going[uid] ? arrayUnion(uid) : arrayRemove(uid), updatedAt: serverTimestamp(),
      ...Object.fromEntries(['cover', 'lat', 'lng', 'area', 'dur', 'booked', 'note', 'cost', 'pay', 'costNote', 'sponsor', 'fee', 'teams', 'teamSize', 'deadline', 'prize', 'rules'].filter(k => !(k in rest)).map(k => [k, deleteField()])) });
    if (link !== oldLink) await (link ? setDoc(doc(db, 'plans', id, 'private', 'info'), { link }) : deleteDoc(doc(db, 'plans', id, 'private', 'info')));
  },
  async plan(id) { const s = await getDoc(doc(db, 'plans', id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
  async planLink(id) { const s = await getDoc(doc(db, 'plans', id, 'private', 'info')); return s.exists() ? s.data().link : ''; },
  async deletePlan(id) { await deleteDoc(doc(db, 'plans', id, 'private', 'info')).catch(() => {}); await deleteDoc(doc(db, 'plans', id)); },

  /* posts: photos and videos with people tagged. tags is uid -> name, tagIds the same uids (so "tagged in" can be queried) */
  /* posts you may see: public ones plus ones shared with you. Two array-contains queries and no orderBy, so no index is needed.
     shortcut: newest-first is sorted on the phone from up to 200+200 posts; add a (vis, createdAt) index and orderBy past that */
  watchPosts(uid, f, err) {
    const got = {}, out = () => { if (got.a && got.b) { const m = new Map(); [...got.a, ...got.b].forEach(p => m.set(p.id, p)); f([...m.values()].sort((x, y) => (y.createdAt?.seconds ?? 9e9) - (x.createdAt?.seconds ?? 9e9))); } };
    const u1 = onSnapshot(query(collection(db, 'posts'), where('vis', 'array-contains', 'all'), limit(200)), s => { got.a = rows(s); out(); }, err);
    const u2 = onSnapshot(query(collection(db, 'posts'), where('vis', 'array-contains', uid), limit(200)), s => { got.b = rows(s); out(); }, err);
    return () => { u1(); u2(); };
  },
  /* posts made before audiences existed become public, done by their author's own app */
  fixVis(ids) { return Promise.all(ids.map(id => updateDoc(doc(db, 'posts', id), { vis: ['all'] }))); },
  async userPosts(uid) { return rows(await getDocs(query(collection(db, 'posts'), where('uid', '==', uid), limit(60)))); },
  async taggedPosts(uid) { return rows(await getDocs(query(collection(db, 'posts'), where('tagIds', 'array-contains', uid), limit(60)))); },
  async post(id) { const s = await getDoc(doc(db, 'posts', id)); return s.exists() ? { id: s.id, ...s.data() } : null; },
  /* plan chat: open to anyone signed in, so people can ask before joining; the plan keeps a count and the last line for the Chats list */
  watchMsgs(id, f, err) { return onSnapshot(query(collection(db, 'plans', id, 'msgs'), orderBy('at'), limitToLast(150)), s => f(rows(s)), err); },
  send(id, uid, name, text) {
    const b = writeBatch(db), at = serverTimestamp();
    b.set(doc(collection(db, 'plans', id, 'msgs')), { uid, name, text, at });
    b.update(doc(db, 'plans', id), { mc: increment(1), last: { uid, name, text: text.slice(0, 80), at } });
    return b.commit();
  },
  async addPost(p) { const r = doc(collection(db, 'posts')); await setDoc(r, { ...clean(p), createdAt: serverTimestamp() }); return r.id; },
  untag(id, uid) { return updateDoc(doc(db, 'posts', id), new FieldPath('tags', uid), deleteField(), 'tagIds', arrayRemove(uid)); },
  deletePost(id) { return deleteDoc(doc(db, 'posts', id)); },
  like(id, uid, on) { return updateDoc(doc(db, 'posts', id), new FieldPath('likes', uid), on ? true : deleteField()); },

  /* photo or video upload to Cloudinary (unsigned preset) */
  upload(file, onProgress) {
    return new Promise((res, rej) => {
      const x = new XMLHttpRequest(), f = new FormData();
      f.append('file', file); f.append('upload_preset', CLOUDINARY.preset); f.append('folder', CLOUDINARY.folder);
      x.open('POST', `https://api.cloudinary.com/v1_1/${CLOUDINARY.cloud}/auto/upload`);
      x.upload.onprogress = e => e.lengthComputable && onProgress && onProgress(e.loaded / e.total);
      x.onload = () => { try { const r = JSON.parse(x.responseText); r.secure_url ? res({ url: r.secure_url, type: r.resource_type === 'video' ? 'video' : 'image', w: r.width || 0, h: r.height || 0 }) : rej(new Error(r.error && r.error.message || 'Upload failed')); } catch (e) { rej(e); } };
      x.onerror = () => rej(new Error('Upload failed. Check your connection.'));
      x.send(f);
    });
  }
};
