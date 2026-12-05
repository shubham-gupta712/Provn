/* Firebase (project provn-96604) for live content and admin sign-in; Cloudinary for photo uploads.
   Visitors never sign in: they only read published places and journeys. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, query, where, getDocs, doc, setDoc, deleteDoc, writeBatch, serverTimestamp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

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
  async content() {
    const [p, j] = await Promise.all([
      getDocs(query(collection(db, 'destinations'), where('published', '==', true))),
      getDocs(query(collection(db, 'journeys'), where('published', '==', true)))
    ]);
    return { places: rows(p), journeys: rows(j) };
  },

  /* admin */
  onUser(f) { return onAuthStateChanged(auth, u => f(u ? { email: u.email, name: u.displayName, photo: u.photoURL, admin: u.email === ADMIN_EMAIL && u.emailVerified } : null)); },
  async signIn() {
    try { await signInWithPopup(auth, provider); }
    catch (e) { if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment', 'auth/cancelled-popup-request'].includes(e.code)) return signInWithRedirect(auth, provider); throw e; }
  },
  signOut() { return signOut(auth); },
  async all() {
    const [p, j] = await Promise.all([getDocs(collection(db, 'destinations')), getDocs(collection(db, 'journeys'))]);
    return { places: rows(p), journeys: rows(j) };
  },
  savePlace(p) { const { id, ...d } = p; return setDoc(doc(db, 'destinations', id), clean({ ...d, updatedAt: serverTimestamp() })); },
  deletePlace(id) { return deleteDoc(doc(db, 'destinations', id)); },
  saveJourney(j) { const { id, ...d } = j; return setDoc(doc(db, 'journeys', id), clean({ ...d, updatedAt: serverTimestamp() })); },
  deleteJourney(id) { return deleteDoc(doc(db, 'journeys', id)); },
  async importAll(places, journeys) {
    const b = writeBatch(db);
    places.forEach(({ id, ...d }) => b.set(doc(db, 'destinations', id), clean({ ...d, published: true, updatedAt: serverTimestamp() })));
    journeys.forEach(({ id, ...d }) => b.set(doc(db, 'journeys', id), clean({ ...d, published: true, updatedAt: serverTimestamp() })));
    return b.commit();
  },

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
