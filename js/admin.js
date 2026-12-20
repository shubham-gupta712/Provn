/* goIRL admin console. Reads the same Firestore data as the app; every write is allowed only by the security rules
   (isAdmin) and is recorded in the append-only audit log. No numbers here are made up: anything not tracked says so. */
import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js';
import { getAuth, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult, onAuthStateChanged, signOut } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js';
import { getFirestore, collection, query, getDocs, getDoc, doc, setDoc, updateDoc, deleteDoc, addDoc, serverTimestamp, orderBy, limit, writeBatch, increment, where } from 'https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js';

const fb = initializeApp({ apiKey: 'AIzaSyD0RInNbKgLZiGDfL20KH9L6RVlYMI806g', authDomain: 'provn-96604.firebaseapp.com', projectId: 'provn-96604',
  storageBucket: 'provn-96604.firebasestorage.app', messagingSenderId: '160948214906', appId: '1:160948214906:web:67bfd2cca7bc15f25c2fc3' });
const auth = getAuth(fb), db = getFirestore(fb), provider = new GoogleAuthProvider();
const ADMIN_EMAIL = 'shubhamgupta1414@gmail.com';
getRedirectResult(auth).catch(() => {});

/* ---------- helpers ---------- */
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ts = x => x && x.seconds ? x.seconds * 1000 : typeof x === 'number' ? x : null;
const DAY = 864e5, now = () => Date.now();
const fmtD = t => t ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const fmtDT = t => t ? new Date(t).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }) : '—';
const ago = t => { if (!t) return '—'; const s = (now() - t) / 1000; return s < 3600 ? `${Math.max(1, Math.floor(s / 60))}m ago` : s < 86400 ? `${Math.floor(s / 3600)}h ago` : `${Math.floor(s / 86400)}d ago`; };
const n = x => x == null ? '—' : Number(x).toLocaleString('en-IN');
const pct = (a, b) => b ? Math.round(a / b * 100) + '%' : '—';
const I = { overview: 'M4 13h6V4H4zM14 20h6v-9h-6zM4 20h6v-3H4zM14 7h6V4h-6z', analytics: 'M4 20V10M10 20V4M16 20v-7M21 20H3', users: 'M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM2 21v-1a6 6 0 0 1 12 0v1M16 3.5a4 4 0 0 1 0 7.5M22 21v-1a6 6 0 0 0-4-5.6',
  plans: 'M4 5h16v15H4zM4 10h16M9 3v4M15 3v4', moderation: 'M12 3l8 3v6c0 4.5-3.4 8-8 9-4.6-1-8-4.5-8-9V6z', content: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z', comms: 'M4 5h16v11H8l-4 4zM8 9h8M8 12h5',
  ops: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2V21a2 2 0 0 1-4 0v-.1a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15H3a2 2 0 0 1 0-4h.1a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9 3V3a2 2 0 0 1 4 0v.1a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 9h0a2 2 0 0 1 0 4h-.1a1.7 1.7 0 0 0-1.5 2z',
  settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M14 5v4M8 15v4', search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4', bell: 'M6 16V11a6 6 0 1 1 12 0v5l2 2H4zM10 21h4', x: 'M6 6l12 12M18 6L6 18', menu: 'M4 7h16M4 12h16M4 17h16',
  up: 'M7 14l5-5 5 5', down: 'M7 10l5 5 5-5', ext: 'M14 4h6v6M20 4l-9 9M18 14v6H4V6h6', dl: 'M12 4v11M7 10l5 5 5-5M5 20h14', check: 'M5 12l5 5 9-10', alert: 'M12 4l9 16H3zM12 10v4M12 17v.5', refresh: 'M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7' };
const ic = (k, c = '') => `<svg class="ic ${c}" viewBox="0 0 24 24" aria-hidden="true"><path d="${I[k]}"/></svg>`;
function toast(m, bad) { const t = $('#toast'); t.textContent = m; t.className = bad ? 'bad' : ''; t.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => { t.hidden = true; }, bad ? 9000 : 3200); }

/* the app's activities and categories (defined in the app code) */
const ACT = { cricket: 'Cricket', snooker: 'Snooker', tt: 'Table tennis', pickleball: 'Pickleball', badminton: 'Badminton', running: 'Running', basketball: 'Basketball', games: 'Games', dining: 'Dining', movie: 'Movie', hangout: 'Hangout', other: 'Something else' };
const CAT = { sports: ['Sports', ['cricket', 'snooker', 'tt', 'pickleball', 'badminton', 'running', 'basketball']], games: ['Games', ['games']], dining: ['Dining', ['dining']], movies: ['Movies', ['movie']], more: ['More (social)', ['hangout', 'other']] };
const catOf = s => Object.keys(CAT).find(k => CAT[k][1].includes(s)) || 'more';
const CATCOL = { sports: '#B6F34A', games: '#7DD3FC', dining: '#F0A878', movies: '#C4B5FD', more: '#9AA9BD' };
const startAt = p => new Date(p.date + 'T' + (p.time || '00:00')).getTime();
const isDone = p => now() > startAt(p) + (p.dur || 120) * 6e4;
const goingN = p => Object.keys(p.going || {}).length;
const guests = p => Object.keys(p.going || {}).filter(u => u !== p.uid).length;
const pstat = p => p.status === 'cancelled' ? 'cancelled' : isDone(p) ? 'completed' : p.status === 'closed' ? 'closed' : p.cap && goingN(p) >= p.cap ? 'full' : 'upcoming';
const STC = { upcoming: 'ok', full: 'info', closed: 'muted', completed: 'muted', cancelled: 'bad', suspended: 'bad', active: 'ok', inactive: 'muted', new: 'warn', review: 'info', resolved: 'ok', dismissed: 'muted' };
const chip = s => `<span class="st ${STC[s] || 'muted'}"><i></i>${esc(s[0].toUpperCase() + s.slice(1))}</span>`;

/* ---------- data ---------- */
let ME = null, D = null, RANGE = 30, Q = { users: {}, plans: {}, mod: 'new', an: 'users', audit: '' };
async function load() {
  const get = async (name, q) => { try { return { ok: true, rows: (await getDocs(q)).docs.map(d => ({ id: d.id, ...d.data() })) }; } catch (e) { return { ok: false, err: e.code || e.message, rows: [] }; } };
  const [members, people, plans, posts, reports, audit, bans, friends, cfg] = await Promise.all([
    get('members', query(collection(db, 'members'), limit(3000))), get('people', query(collection(db, 'people'), limit(3000))),
    get('plans', query(collection(db, 'plans'), limit(3000))), get('posts', query(collection(db, 'posts'), limit(2000))),
    get('reports', query(collection(db, 'reports'), orderBy('at', 'desc'), limit(1000))), get('audit', query(collection(db, 'audit'), orderBy('at', 'desc'), limit(500))),
    get('bans', query(collection(db, 'bans'), limit(1000))), get('friends', query(collection(db, 'friends'), limit(3000))), getDoc(doc(db, 'config', 'app')).then(s => ({ ok: true, data: s.exists() ? s.data() : {} }), e => ({ ok: false, err: e.code, data: {} }))]);
  const pp = Object.fromEntries(people.rows.map(p => [p.id, p])), bn = Object.fromEntries(bans.rows.map(b => [b.id, b]));
  const ids = new Set([...members.rows.map(m => m.id), ...people.rows.filter(p => !p.bot).map(p => p.id)]), mm = Object.fromEntries(members.rows.map(m => [m.id, m]));
  const users = [...ids].map(id => { const m = mm[id] || {}, p = pp[id] || {};
    return { id, name: p.name || m.name || 'Unnamed', username: p.username || '', photo: p.photo || m.photo || '', city: p.city || m.city || '', bio: p.bio || '', email: m.email || '', gender: m.gender, interests: m.interests || [],
      created: ts(m.createdAt), seen: ts(m.lastSeen), opens: m.opens || 0, onboarded: !!m.profileDone, ban: bn[id] || null }; });
  const U = Object.fromEntries(users.map(u => [u.id, u]));
  plans.rows.forEach(p => { p._c = ts(p.createdAt); p._st = pstat(p); p._cat = catOf(p.sport); });
  users.forEach(u => { u.hosted = plans.rows.filter(p => p.uid === u.id && !p.demo).length; u.joined = plans.rows.filter(p => p.uid !== u.id && u.id in (p.going || {})).length;
    u.reports = reports.rows.filter(r => r.owner === u.id || (r.type === 'user' && r.target === u.id)).length;
    u.status = u.ban ? 'suspended' : u.seen && now() - u.seen < 30 * DAY ? 'active' : 'inactive'; });
  D = { members, people, plans, posts, reports, audit, bans, friends, cfg, users, U };
}
const loadedErr = k => D[k] && !D[k].ok ? `<p class="unav">${ic('alert')}Couldn't read ${k}: ${esc(D[k].err)}. Publish the latest Firestore rules.</p>` : '';

/* audit: every admin change is recorded, append-only */
async function audit(action, entity, entityId, label, reason = '', before = null, after = null) {
  await addDoc(collection(db, 'audit'), { by: ME.uid, email: ME.email, action, entity, entityId, label: String(label || '').slice(0, 120), reason: String(reason || '').slice(0, 300),
    before: before ? JSON.stringify(before).slice(0, 1000) : '', after: after ? JSON.stringify(after).slice(0, 1000) : '', at: serverTimestamp() });
}

/* ---------- charts (plain SVG) ---------- */
function days(nDays, end = now()) { const out = []; const e = new Date(end); e.setHours(0, 0, 0, 0); for (let i = nDays - 1; i >= 0; i--) out.push(e.getTime() - i * DAY); return out; }
const perDay = (list, getT, nDays) => { const ds = days(nDays); return ds.map(d => list.filter(x => { const t = getT(x); return t && t >= d && t < d + DAY; }).length); };
function spark(v) { if (!v.length) return ''; const m = Math.max(1, ...v), w = 96, h = 28; const pts = v.map((y, i) => `${(i / Math.max(1, v.length - 1) * w).toFixed(1)},${(h - 2 - y / m * (h - 4)).toFixed(1)}`).join(' ');
  return `<svg class="spark" viewBox="0 0 ${w} ${h}" aria-hidden="true"><polyline points="${pts}"/></svg>`; }
/* daily counts as grouped bars: easier to read than lines when most days are 0 or 1 */
function lineChart(series, labels, unit) {
  const W = 640, H = 220, L = 30, B = 26, m = Math.max(1, ...series.flatMap(s => s.v)), top = m <= 4 ? m : Math.ceil(m / 4) * 4, y = v => H - B - v / top * (H - B - 12);
  const slot = (W - L - 4) / labels.length, bw = Math.max(1.5, Math.min(10, slot * .8 / series.length));
  const ticks = [...new Set([0, Math.round(top / 2), top])].map(v => `<line x1="${L}" x2="${W - 4}" y1="${y(v)}" y2="${y(v)}" class="gl"/><text x="${L - 6}" y="${y(v) + 4}" class="ax" text-anchor="end">${v}</text>`).join('');
  const xl = labels.map((t, i) => i % Math.ceil(labels.length / 6) === 0 ? `<text x="${L + i * slot + slot / 2}" y="${H - 6}" class="ax" text-anchor="middle">${new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</text>` : '').join('');
  const bars = labels.map((t, i) => series.map((s, k) => { const v = s.v[i], x = L + i * slot + (slot - bw * series.length) / 2 + k * bw;
    return v ? `<rect x="${x.toFixed(1)}" y="${y(v).toFixed(1)}" width="${(bw - .5).toFixed(1)}" height="${(H - B - y(v)).toFixed(1)}" rx="1.5" fill="${s.c}"><title>${new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}: ${v} ${esc(s.label)}</title></rect>` : ''; }).join('')).join('');
  return `<figure class="chart"><svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(series.map(s => s.label).join(', '))} per day">${ticks}${xl}${bars}</svg>
    <figcaption>${series.map(s => `<span><i style="background:${s.c}"></i>${esc(s.label)} · ${n(s.v.reduce((a, b) => a + b, 0))}</span>`).join('')}<small>${unit}</small></figcaption></figure>`;
}
function hbars(rows, unit = '') { const m = Math.max(1, ...rows.map(r => r.v));
  return `<ul class="hb">${rows.map(r => `<li${r.href ? ` data-go="${r.href}"` : ''}><span class="hb-l">${esc(r.label)}</span><span class="hb-b"><i style="width:${Math.max(2, r.v / m * 100)}%;background:${r.c || '#9AA9BD'}"></i></span><b>${n(r.v)}${unit}</b></li>`).join('') || '<li class="empty">No data in this period</li>'}</ul>`; }

/* ---------- shell ---------- */
const NAV = [['overview', 'Overview'], ['analytics', 'Analytics'], ['users', 'Users'], ['plans', 'Plans'], ['moderation', 'Moderation'], ['content', 'Content & Discovery'], ['comms', 'Communications'], ['ops', 'Operations'], ['settings', 'Settings']];
const route = () => (location.hash.slice(2) || 'overview').split('?')[0];
function shell(body) {
  const r = route(), open = D.reports.rows.filter(x => x.status === 'new').length;
  return `<aside class="side" id="side"><div class="brand"><b>goIRL</b><span>Admin</span></div><nav>${NAV.map(([k, l]) => `<a href="#/${k}" class="${r === k ? 'on' : ''}" ${r === k ? 'aria-current="page"' : ''}>${ic(k === 'comms' ? 'comms' : k === 'ops' ? 'ops' : k)}<span>${l}</span>${k === 'moderation' && open ? `<em>${open}</em>` : ''}</a>`).join('')}</nav>
    <a class="toapp" href="index.html">${ic('ext')}Open the app</a></aside>
  <div class="main"><header class="top"><button class="ibtn mob" data-menu aria-label="Menu">${ic('menu')}</button>
    <label class="gs">${ic('search')}<input id="gsq" type="search" placeholder="Search users, plans, venues, reports" autocomplete="off" aria-label="Search"><div id="gsr" class="gsr" hidden></div></label>
    <select id="range" aria-label="Date range">${[7, 30, 90].map(d => `<option value="${d}" ${RANGE === d ? 'selected' : ''}>Last ${d} days</option>`).join('')}</select>
    <a class="ibtn bellb" href="#/moderation" aria-label="${open} new reports">${ic('bell')}${open ? `<em>${open}</em>` : ''}</a>
    <button class="me" data-signout title="Sign out ${esc(ME.email)}">${ME.photo ? `<img src="${esc(ME.photo)}" alt="" referrerpolicy="no-referrer">` : esc(ME.name[0])}</button></header>
    <main class="page" id="page">${body}</main></div>`;
}
const head = (t, d, act = '') => `<div class="ph"><div><h1>${t}</h1><p>${d}</p></div><div class="pa">${act}</div></div>`;
function render() {
  if (!D) return; const r = route(), V = { overview, analytics, users, plans, moderation, content, comms, ops, settings }[r] || overview;
  const y = scrollY; $('#app').innerHTML = shell(V()); if (render.keep) scrollTo(0, y); render.keep = false; document.title = (NAV.find(x => x[0] === r) || NAV[0])[1] + ' · goIRL admin'; annPrev();
}
addEventListener('hashchange', () => { closePanel(); render(); scrollTo(0, 0); });

/* ---------- 1. Overview ---------- */
function kpi(label, val, prev, series, note) {
  const d = prev == null || val == null ? null : val - prev, up = d > 0;
  return `<div class="kpi"><span class="k-l">${label}</span><b>${typeof val === 'string' ? val : n(val)}</b>
    ${d == null ? `<small class="k-n">${note || 'Snapshot'}</small>` : `<small class="k-d ${d === 0 ? '' : up ? 'up' : 'dn'}">${d === 0 ? 'No change' : `${ic(up ? 'up' : 'down')}${up ? '+' : ''}${n(d)} vs previous ${RANGE} days`}</small>`}${series ? spark(series) : ''}</div>`;
}
function periodStats(from, to) {
  const P = D.plans.rows.filter(p => !p.demo && p._c >= from && p._c < to);
  return { users: D.users.filter(u => u.created >= from && u.created < to).length, plans: P.length, joins: P.reduce((a, p) => a + guests(p), 0), part: P.length ? Math.round(P.filter(p => guests(p) > 0).length / P.length * 100) : null };
}
function overview() {
  const t = now(), a = periodStats(t - RANGE * DAY, t + DAY), b = periodStats(t - 2 * RANGE * DAY, t - RANGE * DAY), real = D.plans.rows.filter(p => !p.demo);
  const nd = Math.min(RANGE, 90), regs = perDay(D.users, u => u.created, nd), pl = perDay(real, p => p._c, nd);
  const active1 = D.users.filter(u => u.seen && t - u.seen < DAY).length;
  const cats = Object.keys(CAT).map(k => ({ label: CAT[k][0], v: real.filter(p => p._cat === k && p._c >= t - RANGE * DAY).length, c: CATCOL[k], href: `plans?cat=${k}` }));
  const openR = D.reports.rows.filter(r => r.status === 'new'), integ = integrity().reduce((s, x) => s + x.items.length, 0), errs = ['members', 'people', 'plans', 'posts', 'reports', 'audit', 'bans'].filter(k => !D[k].ok);
  const alerts = [openR.length && { t: `${openR.length} report${openR.length === 1 ? '' : 's'} waiting for review`, s: openR.some(r => t - ts(r.at) > 2 * DAY) ? 'Some have waited more than 2 days' : 'Newest ' + ago(ts(openR[0].at)), go: 'moderation' },
    integ && { t: `${integ} data integrity issue${integ === 1 ? '' : 's'}`, s: 'Plans or posts with inconsistent records', go: 'ops' },
    errs.length && { t: `Can't read: ${errs.join(', ')}`, s: 'The Firestore rules may not be published yet', go: 'ops', bad: 1 }].filter(Boolean);
  const feed = [...D.audit.rows.slice(0, 6).map(x => ({ t: ts(x.at), h: `<b>${esc(x.action.replace(/_/g, ' '))}</b> · ${esc(x.label)}`, go: x.entity === 'user' ? `users?id=${x.entityId}` : x.entity === 'plan' ? `plans?id=${x.entityId}` : 'ops' })),
    ...D.users.filter(u => u.created).sort((p, q) => q.created - p.created).slice(0, 5).map(u => ({ t: u.created, h: `<b>New user</b> · ${esc(u.name)}${u.city ? ' · ' + esc(u.city) : ''}`, go: `users?id=${u.id}` })),
    ...D.reports.rows.slice(0, 5).map(r => ({ t: ts(r.at), h: `<b>Report</b> · ${esc(r.reason)} on ${esc(r.type)} “${esc(r.targetName)}”`, go: `moderation?id=${r.id}` }))].sort((p, q) => (q.t || 0) - (p.t || 0)).slice(0, 10);
  return head('Overview', `Is goIRL healthy and growing? Last ${RANGE} days compared with the ${RANGE} days before. Demo plans are excluded.`, `<button class="btn ghost" data-reload>${ic('refresh')}Refresh</button>`) + loadedErr('members') + `
    <section class="kpis">
      ${kpi('Registered users <i>lifetime</i>', D.users.length, null, null, `${n(D.users.filter(u => u.onboarded).length)} finished sign-up`)}
      ${kpi('Active today <i>snapshot</i>', active1, null, null, `Opened the app in the last 24 hours`)}
      ${kpi(`New users <i>${RANGE}d</i>`, a.users, b.users, regs)}
      ${kpi(`Plans created <i>${RANGE}d</i>`, a.plans, b.plans, pl)}
      ${kpi(`People joined <i>${RANGE}d</i>`, a.joins, b.joins, null)}
      ${kpi(`Participation rate <i>${RANGE}d</i>`, a.part == null ? '—' : a.part + '%', null, null, a.part == null ? 'No plans in this period' : `Plans with at least one guest${b.part != null ? ` · was ${b.part}%` : ''}`)}
    </section>
    <section class="g2">
      <div class="card"><h2>Growth and activity</h2><p class="sub">Sign-ups and plans created per day</p>${lineChart([{ label: 'Sign-ups', v: regs, c: '#B6F34A' }, { label: 'Plans created', v: pl, c: '#7DD3FC' }], days(nd), 'per day')}</div>
      <div class="card"><h2>Plans by category</h2><p class="sub">Created in the last ${RANGE} days. Tap to see them.</p>${hbars(cats)}</div>
    </section>
    <section class="g2">
      <div class="card"><h2>Needs attention</h2>${alerts.length ? `<ul class="al">${alerts.map(x => `<li class="${x.bad ? 'bad' : ''}" data-go="${x.go}">${ic('alert')}<span><b>${x.t}</b><small>${x.s}</small></span>${ic('ext', 'sm')}</li>`).join('')}</ul>` : `<p class="ok">${ic('check')}Nothing needs attention right now.</p>`}
        <p class="note">The join funnel (feed view → plan view → join) needs event tracking the app doesn't record yet. See Analytics → Tracking.</p></div>
      <div class="card"><h2>Recent activity</h2>${feed.length ? `<ul class="feed">${feed.map(x => `<li data-go="${x.go}"><span>${x.h}</span><small>${ago(x.t)}</small></li>`).join('')}</ul>` : '<p class="empty">No activity yet.</p>'}</div>
    </section>`;
}

/* ---------- 2. Analytics ---------- */
function analytics() {
  const t = now(), from = t - RANGE * DAY, nd = RANGE, real = D.plans.rows.filter(p => !p.demo), Pp = real.filter(p => p._c >= from), tab = Q.an;
  const tabs = `<div class="seg" role="tablist">${[['users', 'Users'], ['plans', 'Plans & joining'], ['places', 'Places'], ['tracking', 'Tracking']].map(([k, l]) => `<button role="tab" aria-selected="${tab === k}" class="${tab === k ? 'on' : ''}" data-an="${k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (tab === 'users') {
    const act = u => u.hosted + u.joined > 0, eng = u => u.hosted + u.joined >= 3;
    const life = [{ label: 'Registered', v: D.users.length, c: '#9AA9BD' }, { label: 'Activated (hosted or joined a plan)', v: D.users.filter(act).length, c: '#7DD3FC' }, { label: 'Engaged (3+ plans)', v: D.users.filter(eng).length, c: '#B6F34A' }, { label: 'Inactive (not seen in 30 days)', v: D.users.filter(u => !u.seen || t - u.seen > 30 * DAY).length, c: '#F0A878' }];
    const cohort = D.users.filter(u => u.created >= from), cAct = cohort.filter(act).length;
    body = `<section class="g2"><div class="card"><h2>Sign-ups per day</h2><p class="sub">From each member's account creation time</p>${lineChart([{ label: 'Sign-ups', v: perDay(D.users, u => u.created, nd), c: '#B6F34A' }], days(nd), 'per day')}</div>
      <div class="card"><h2>Active users</h2><p class="sub">Snapshot from each user's last app open. History isn't stored, so no trend.</p>
        <div class="mini3">${[[1, 'Today'], [7, '7 days'], [30, '30 days']].map(([d, l]) => `<div><b>${n(D.users.filter(u => u.seen && t - u.seen < d * DAY).length)}</b><span>${l}</span></div>`).join('')}</div>
        <h3>Lifecycle</h3>${hbars(life)}<p class="note"><b>Activation</b> = finished sign-up and hosted or joined at least one plan. Of the ${n(cohort.length)} people who signed up in the last ${RANGE} days, ${n(cAct)} (${pct(cAct, cohort.length)}) activated.</p></div></section>`;
  } else if (tab === 'plans') {
    const st = ['upcoming', 'full', 'closed', 'completed', 'cancelled'].map(s => ({ label: s[0].toUpperCase() + s.slice(1), v: Pp.filter(p => p._st === s).length, c: { upcoming: '#B6F34A', full: '#7DD3FC', closed: '#9AA9BD', completed: '#64748B', cancelled: '#F87171' }[s] }));
    const withCap = Pp.filter(p => p.cap > 1), occ = withCap.length ? Math.round(withCap.reduce((a, p) => a + Math.min(1, goingN(p) / p.cap), 0) / withCap.length * 100) : null;
    const reqNow = D.plans.rows.reduce((a, p) => a + Object.keys(p.req || {}).length, 0), byAct = Object.keys(ACT).map(k => ({ label: ACT[k], v: Pp.filter(p => p.sport === k).length, c: CATCOL[catOf(k)] })).filter(x => x.v).sort((a, b) => b.v - a.v);
    body = `<section class="g2"><div class="card"><h2>Plans created per day</h2><p class="sub">Excludes demo plans</p>${lineChart(Object.keys(CAT).map(k => ({ label: CAT[k][0], v: perDay(Pp.filter(p => p._cat === k), p => p._c, nd), c: CATCOL[k] })), days(nd), 'plans per day')}</div>
      <div class="card"><h2>Where plans end up</h2><p class="sub">Plans created in the last ${RANGE} days, by status now</p>${hbars(st)}
        <div class="mini3"><div><b>${occ == null ? '—' : occ + '%'}</b><span>Average spots filled</span></div><div><b>${pct(Pp.filter(p => p._st === 'full').length, Pp.length)}</b><span>Filled up</span></div><div><b>${n(reqNow)}</b><span>Requests waiting now</span></div></div>
        <p class="note">Requests accepted, declined or withdrawn, and time to fill, aren't recorded over time; the database keeps only the current state of each plan.</p></div></section>
      <div class="card"><h2>Most popular activities</h2>${hbars(byAct)}</div>`;
  } else if (tab === 'places') {
    const norm = s => String(s || '').split(',').pop().trim() || 'Unknown', up = D.plans.rows.filter(p => !p.demo && !isDone(p) && p.status !== 'cancelled');
    const cities = [...new Set(D.users.map(u => u.city).filter(Boolean))], uc = c => D.users.filter(u => u.city === c).length, pc = c => up.filter(p => (p.city || norm(p.area)) === c).length;
    const gap = cities.map(c => ({ c, u: uc(c), p: pc(c) })).filter(x => x.u >= 2).sort((a, b) => b.u / (b.p + 1) - a.u / (a.p + 1)).slice(0, 8);
    body = `<section class="g2"><div class="card"><h2>Users by city</h2><p class="sub">The city people chose at sign-up</p>${hbars(cities.map(c => ({ label: c, v: uc(c), c: '#7DD3FC' })).sort((a, b) => b.v - a.v).slice(0, 12))}</div>
      <div class="card"><h2>Plans by area</h2><p class="sub">Created in the last ${RANGE} days, by the area the host typed</p>${hbars(Object.entries(Pp.reduce((m, p) => { const k = norm(p.area || p.city); m[k] = (m[k] || 0) + 1; return m; }, {})).map(([k, v]) => ({ label: k, v, c: '#B6F34A' })).sort((a, b) => b.v - a.v).slice(0, 12))}</div></section>
      <div class="card"><h2>Demand gaps</h2><p class="sub">Cities with users but few upcoming plans: good places to seed or promote hosting</p>
        ${gap.length ? `<table class="tb"><thead><tr><th>City</th><th>Users</th><th>Upcoming plans</th><th>Users per plan</th></tr></thead><tbody>${gap.map(x => `<tr><td>${esc(x.c)}</td><td>${n(x.u)}</td><td>${n(x.p)}</td><td>${x.p ? (x.u / x.p).toFixed(1) : 'No plans'}</td></tr>`).join('')}</tbody></table>` : '<p class="empty">Not enough users per city yet.</p>'}
        <p class="note">Individual locations are never shown here. Plan map pins come from the venue lookup when a plan is posted.</p></div>`;
  } else body = `<div class="card"><h2>What isn't tracked yet</h2><p class="sub">These metrics need events the app doesn't record. They're shown as unavailable, never as zero.</p>
      <table class="tb"><thead><tr><th>Metric</th><th>Status</th><th>What it needs</th></tr></thead><tbody>${[
        ['Daily / weekly / monthly active trend', 'Partial', 'Only the last app open per user is stored. Needs a daily activity event.'],
        ['Day 1 / 7 / 30 retention, cohorts', 'Unavailable', 'Needs per-day activity history per user.'],
        ['Feed impressions, plan detail views', 'Unavailable', 'Needs view events from the app.'],
        ['Search, filter and category usage', 'Unavailable', 'Needs interaction events.'],
        ['Join funnel and abandonment', 'Unavailable', 'Needs view and tap events; joins themselves are recorded on plans.'],
        ['Requests accepted / declined / withdrawn over time', 'Unavailable', 'Plans store only the current state.'],
        ['Attendance and no-shows', 'Unavailable', 'The app has no check-in.'],
        ['Shares', 'Unavailable', 'Sharing happens in the phone\'s share sheet; not recorded.'],
        ['Notification delivery and opens', 'Not applicable', 'The app has no push notifications yet.'],
        ['API latency, crashes', 'Unavailable', 'No monitoring service is connected. Firebase console shows usage.']].map(r => `<tr><td>${r[0]}</td><td>${chip(r[1] === 'Partial' ? 'review' : 'inactive').replace(/>(Review|Inactive)</, `>${r[1]}<`)}</td><td>${r[2]}</td></tr>`).join('')}</tbody></table>
      <p class="note">Recorded today: accounts (sign-up time, last open, number of opens), plans (who's going, requests, status, category, place, time), posts, friendships, chats, saves (per user, private) and reports.</p></div>`;
  return head('Analytics', 'Trends from real records. Anything the app doesn\'t record is marked unavailable.', `<button class="btn ghost" data-csv="users">${ic('dl')}Users CSV</button><button class="btn ghost" data-csv="plans">${ic('dl')}Plans CSV</button>`) + tabs + body;
}

/* ---------- 3. Users ---------- */
function userRows() {
  const f = Q.users, q = (f.q || '').toLowerCase().trim(), t = now();
  return D.users.filter(u => (!q || [u.name, u.username, u.email, u.city, u.id].join(' ').toLowerCase().includes(q))
    && (!f.status || u.status === f.status) && (!f.city || u.city === f.city) && (!f.host || (f.host === 'hosts' ? u.hosted > 0 : f.host === 'joiners' ? u.joined > 0 : u.hosted + u.joined === 0))
    && (!f.rep || u.reports > 0) && (!f.new || (u.created && t - u.created < RANGE * DAY))).sort((a, b) => (b.created || 0) - (a.created || 0));
}
function users() {
  const f = Q.users, rows = userRows(), cities = [...new Set(D.users.map(u => u.city).filter(Boolean))].sort();
  return head('Users', `${n(D.users.length)} accounts. Search, inspect and suspend.`, `<button class="btn ghost" data-csv="users">${ic('dl')}Export CSV</button>`) + loadedErr('members') + `
    <div class="filters"><label class="fs">${ic('search')}<input data-uf="q" value="${esc(f.q || '')}" placeholder="Name, @username, email, city" type="search"></label>
      ${sel('uf', 'status', f.status, [['', 'Any status'], ['active', 'Active (30 days)'], ['inactive', 'Inactive'], ['suspended', 'Suspended']])}
      ${sel('uf', 'host', f.host, [['', 'Any activity'], ['hosts', 'Has hosted'], ['joiners', 'Has joined'], ['none', 'No plans yet']])}
      ${sel('uf', 'city', f.city, [['', 'All cities'], ...cities.map(c => [c, c])])}
      <label class="tick"><input type="checkbox" data-uf="rep" ${f.rep ? 'checked' : ''}>Reported</label><label class="tick"><input type="checkbox" data-uf="new" ${f.new ? 'checked' : ''}>Joined in last ${RANGE}d</label></div>
    <p class="count">${n(rows.length)} user${rows.length === 1 ? '' : 's'}</p>
    <table class="tb rows"><thead><tr><th>User</th><th>Status</th><th>City</th><th>Joined goIRL</th><th>Hosted</th><th>Joined</th><th>Reports</th><th>Last open</th></tr></thead><tbody>
    ${rows.slice(0, 300).map(u => `<tr data-user="${u.id}" tabindex="0"><td data-l="User"><span class="who">${av(u)}<span><b>${esc(u.name)}</b><small>${u.username ? '@' + esc(u.username) : esc(u.id.slice(0, 8))}</small></span></span></td>
      <td data-l="Status">${chip(u.status)}</td><td data-l="City">${esc(u.city || '—')}</td><td data-l="Joined goIRL">${fmtD(u.created)}</td><td data-l="Hosted">${n(u.hosted)}</td><td data-l="Joined">${n(u.joined)}</td><td data-l="Reports">${u.reports ? `<span class="warnn">${u.reports}</span>` : '0'}</td><td data-l="Last open">${ago(u.seen)}</td></tr>`).join('') || '<tr><td colspan="8" class="empty">No users match.</td></tr>'}</tbody></table>${rows.length > 300 ? '<p class="note">Showing the newest 300. Narrow the search to see others.</p>' : ''}`;
}
const av = u => u.photo ? `<img class="av" src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : `<span class="av">${esc((u.name || '?')[0].toUpperCase())}</span>`;
const sel = (k, f, v, opts) => `<select data-${k}="${f}" aria-label="${f}">${opts.map(([a, b]) => `<option value="${esc(a)}" ${String(v || '') === a ? 'selected' : ''}>${esc(b)}</option>`).join('')}</select>`;
function userPanel(id) {
  const u = D.U[id]; if (!u) return panel('<p class="empty">User not found.</p>');
  const hosted = D.plans.rows.filter(p => p.uid === id && !p.demo), joined = D.plans.rows.filter(p => p.uid !== id && id in (p.going || {})), pend = D.plans.rows.filter(p => id in (p.req || {}));
  const reps = D.reports.rows.filter(r => r.owner === id || (r.type === 'user' && r.target === id)), hist = D.audit.rows.filter(a => a.entityId === id), posts = D.posts.rows.filter(p => p.uid === id);
  const pl = l => l.length ? `<ul class="mini">${l.slice(0, 8).map(p => `<li data-plan="${p.id}"><span>${esc(p.title)}</span><small>${fmtD(startAt(p))} · ${chip(p._st)}</small></li>`).join('')}</ul>` : '<p class="empty sm">None</p>';
  panel(`<div class="pn-h">${av(u)}<div><h2>${esc(u.name)}</h2><p>${u.username ? '@' + esc(u.username) + ' · ' : ''}${chip(u.status)}</p></div></div>
    ${u.ban ? `<p class="unav bad">${ic('alert')}Suspended ${ago(ts(u.ban.at))}: ${esc(u.ban.reason)}</p>` : ''}
    <dl class="kv"><dt>Email</dt><dd>${esc(u.email || '—')}</dd><dt>City</dt><dd>${esc(u.city || '—')}</dd><dt>Joined goIRL</dt><dd>${fmtD(u.created)}</dd><dt>Last open</dt><dd>${fmtDT(u.seen)} · ${n(u.opens)} opens</dd>
      <dt>Sign-up</dt><dd>${u.onboarded ? 'Finished' : 'Not finished'}</dd><dt>Interests</dt><dd>${esc(u.interests.map(k => ACT[k] || k).join(', ') || '—')}</dd><dt>Bio</dt><dd>${esc(u.bio || '—')}</dd><dt>User ID</dt><dd class="mono">${esc(u.id)}</dd></dl>
    <div class="acts">${u.ban ? `<button class="btn" data-unban="${id}">Reinstate account</button>` : `<button class="btn danger" data-ban="${id}">Suspend account</button>`}<button class="btn ghost" data-note="user|${id}|${esc(u.name)}">Add note</button></div>
    <h3>Hosted plans <span>${hosted.length}</span></h3>${pl(hosted)}<h3>Joined plans <span>${joined.length}</span></h3>${pl(joined)}
    ${pend.length ? `<h3>Pending requests <span>${pend.length}</span></h3>${pl(pend)}` : ''}
    <h3>Posts <span>${posts.length}</span></h3>${posts.length ? `<ul class="mini">${posts.slice(0, 6).map(p => `<li><span>${esc(p.text || 'Photo post')}</span><small>${fmtD(ts(p.createdAt))} · ${(p.vis || ['all']).includes('all') ? 'Everyone' : 'Friends'}</small></li>`).join('')}</ul>` : '<p class="empty sm">None</p>'}
    <h3>Reports <span>${reps.length}</span></h3>${reps.length ? `<ul class="mini">${reps.map(r => `<li data-report="${r.id}"><span>${esc(r.reason)} · ${esc(r.type)}</span><small>${ago(ts(r.at))} · ${chip(r.status)}</small></li>`).join('')}</ul>` : '<p class="empty sm">None</p>'}
    <h3>Admin history</h3>${histList(hist)}
    <p class="note">Deleting an account and resetting sign-in need the Firebase Admin SDK on a server, which goIRL doesn't have. People can delete their own account in the app (Profile → Settings).</p>`);
}
const histList = h => h.length ? `<ul class="mini">${h.map(a => `<li><span>${esc(a.action.replace(/_/g, ' '))}${a.reason ? ' — ' + esc(a.reason) : ''}</span><small>${fmtDT(ts(a.at))} · ${esc(a.email)}</small></li>`).join('')}</ul>` : '<p class="empty sm">No admin actions yet.</p>';

/* ---------- 4. Plans ---------- */
function planRows() {
  const f = Q.plans, q = (f.q || '').toLowerCase().trim();
  return D.plans.rows.filter(p => (!q || [p.title, p.venue, p.area, p.name, ACT[p.sport]].join(' ').toLowerCase().includes(q)) && (!f.cat || p._cat === f.cat) && (!f.st || p._st === f.st)
    && (!f.demo || (f.demo === 'demo' ? p.demo : !p.demo)) && (!f.rep || D.reports.rows.some(r => r.type === 'plan' && r.target === p.id)) && (!f.req || Object.keys(p.req || {}).length))
    .sort((a, b) => startAt(b) - startAt(a));
}
function plans() {
  const f = Q.plans, rows = planRows();
  return head('Plans', `${n(D.plans.rows.length)} plans, including ${n(D.plans.rows.filter(p => p.demo).length)} demo. Cancel, restore or delete.`, `<button class="btn ghost" data-csv="plans">${ic('dl')}Export CSV</button>`) + loadedErr('plans') + `
    <div class="filters"><label class="fs">${ic('search')}<input data-pf="q" value="${esc(f.q || '')}" placeholder="Title, venue, area, host" type="search"></label>
      ${sel('pf', 'cat', f.cat, [['', 'All categories'], ...Object.keys(CAT).map(k => [k, CAT[k][0]])])}
      ${sel('pf', 'st', f.st, [['', 'Any status'], ['upcoming', 'Upcoming'], ['full', 'Full'], ['closed', 'Joining closed'], ['completed', 'Completed'], ['cancelled', 'Cancelled']])}
      ${sel('pf', 'demo', f.demo, [['', 'Real and demo'], ['real', 'Real only'], ['demo', 'Demo only']])}
      <label class="tick"><input type="checkbox" data-pf="rep" ${f.rep ? 'checked' : ''}>Reported</label><label class="tick"><input type="checkbox" data-pf="req" ${f.req ? 'checked' : ''}>Has requests</label></div>
    <p class="count">${n(rows.length)} plan${rows.length === 1 ? '' : 's'}</p>
    <table class="tb rows"><thead><tr><th>Plan</th><th>Host</th><th>Place</th><th>When</th><th>Status</th><th>Going</th><th>Requests</th><th>Reports</th></tr></thead><tbody>
    ${rows.slice(0, 300).map(p => { const r = D.reports.rows.filter(x => x.type === 'plan' && x.target === p.id).length;
      return `<tr data-plan="${p.id}" tabindex="0"><td data-l="Plan"><span class="pt"><i style="background:${CATCOL[p._cat]}"></i><span><b>${esc(p.title)}</b><small>${esc(ACT[p.sport] || p.sport)}${p.demo ? ' · Demo' : ''}</small></span></span></td>
      <td data-l="Host">${esc(p.demo ? 'goIRL demo' : (D.U[p.uid] || {}).name || p.name)}</td><td data-l="Place">${esc(p.venue)}${p.area ? `<small>${esc(p.area)}</small>` : ''}</td><td data-l="When">${fmtDT(startAt(p))}</td>
      <td data-l="Status">${chip(p._st)}</td><td data-l="Going">${goingN(p)}${p.cap ? ' / ' + p.cap : ''}</td><td data-l="Requests">${Object.keys(p.req || {}).length}</td><td data-l="Reports">${r ? `<span class="warnn">${r}</span>` : '0'}</td></tr>`; }).join('') || '<tr><td colspan="8" class="empty">No plans match.</td></tr>'}</tbody></table>`;
}
function planPanel(id) {
  const p = D.plans.rows.find(x => x.id === id); if (!p) return panel('<p class="empty">Plan not found. It may have been deleted.</p>');
  const reps = D.reports.rows.filter(r => r.type === 'plan' && r.target === id), hist = D.audit.rows.filter(a => a.entityId === id), host = D.U[p.uid];
  panel(`<div class="pn-h"><span class="pt big"><i style="background:${CATCOL[p._cat]}"></i></span><div><h2>${esc(p.title)}</h2><p>${esc(ACT[p.sport] || p.sport)} · ${chip(p._st)}${p.demo ? ' <span class="st muted"><i></i>Demo</span>' : ''}</p></div></div>
    ${p.cover ? `<img class="cov" src="${esc(p.cover)}" alt="Cover photo">` : ''}
    <dl class="kv"><dt>Host</dt><dd>${p.demo ? 'goIRL demo' : host ? `<a data-user="${host.id}" href="#">${esc(host.name)}</a>` : esc(p.name)}</dd><dt>When</dt><dd>${fmtDT(startAt(p))}${p.dur ? ` · ${p.dur} min` : ''}</dd>
      <dt>Venue</dt><dd>${esc(p.venue)}${p.area ? ', ' + esc(p.area) : ''}${p.lat != null ? ` · <a href="https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=16/${p.lat}/${p.lng}" target="_blank" rel="noopener">map</a>` : ' · no map pin'}</dd>
      <dt>Spots</dt><dd>${goingN(p)}${p.cap ? ` of ${p.cap}` : ''} going · ${p.mode === 'approval' ? 'host approves requests' : 'open to join'}</dd><dt>Cost</dt><dd>${p.kind === 'tourney' ? `Entry ₹${p.fee || 0}` : p.cost ? `₹${p.cost} each` : 'Free'} · ${esc(p.kind)}</dd>
      <dt>Details</dt><dd>${esc(Object.values(p.cfg || {}).join(' · ') || '—')}</dd><dt>Note</dt><dd>${esc(p.note || '—')}</dd><dt>Chat</dt><dd>${n(p.mc || 0)} messages</dd><dt>Created</dt><dd>${fmtDT(p._c)}</dd></dl>
    <div class="acts">${p.status === 'cancelled' ? `<button class="btn" data-pst="${id}|open">Restore plan</button>` : `<button class="btn ghost" data-pst="${id}|cancelled">Cancel plan</button>`}
      <button class="btn danger" data-pdel="${id}">Delete</button><a class="btn ghost" href="index.html#/plan/${id}" target="_blank">${ic('ext')}Open in app</a></div>
    <h3>Going <span>${goingN(p)}</span></h3>${goingN(p) ? `<ul class="mini">${Object.entries(p.going).map(([u, nm]) => `<li data-user="${u}"><span>${esc((D.U[u] || {}).name || nm)}${u === p.uid ? ' · host' : ''}</span></li>`).join('')}</ul>` : '<p class="empty sm">Nobody yet</p>'}
    ${Object.keys(p.req || {}).length ? `<h3>Requests <span>${Object.keys(p.req).length}</span></h3><ul class="mini">${Object.entries(p.req).map(([u, nm]) => `<li data-user="${u}"><span>${esc(nm)}</span></li>`).join('')}</ul>` : ''}
    <h3>Reports <span>${reps.length}</span></h3>${reps.length ? `<ul class="mini">${reps.map(r => `<li data-report="${r.id}"><span>${esc(r.reason)}</span><small>${ago(ts(r.at))} · ${chip(r.status)}</small></li>`).join('')}</ul>` : '<p class="empty sm">None</p>'}
    <h3>Admin history</h3>${histList(hist)}
    <p class="note">Cancelling marks the plan Cancelled in the app, where people going can still see it. The app has no push notifications, so they aren't messaged.</p>`);
}

/* ---------- 5. Moderation ---------- */
function moderation() {
  const st = Q.mod, all = D.reports.rows, list = all.filter(r => r.status === st), cnt = s => all.filter(r => r.status === s).length;
  return head('Moderation', 'Reports people filed from the app. Review, act and close each one; every step is audited.') + loadedErr('reports') + `
    <div class="seg" role="tablist">${[['new', 'New'], ['review', 'In review'], ['resolved', 'Resolved'], ['dismissed', 'Dismissed']].map(([k, l]) => `<button role="tab" aria-selected="${st === k}" class="${st === k ? 'on' : ''}" data-mod="${k}">${l}<em>${cnt(k)}</em></button>`).join('')}</div>
    <table class="tb rows"><thead><tr><th>Reported</th><th>Reason</th><th>Owner</th><th>Filed</th><th>Waiting</th><th>Priority</th></tr></thead><tbody>
    ${list.map(r => { const rel = all.filter(x => x.target === r.target).length, pri = rel >= 3 || /abuse|unsafe|harass/i.test(r.reason) ? 'high' : 'normal';
      return `<tr data-report="${r.id}" tabindex="0"><td data-l="Reported"><b>${esc(r.targetName)}</b><small>${esc(r.type)}${rel > 1 ? ` · ${rel} reports` : ''}</small></td><td data-l="Reason">${esc(r.reason)}</td>
        <td data-l="Owner">${esc((D.U[r.owner] || {}).name || '—')}</td><td data-l="Filed">${fmtDT(ts(r.at))}</td><td data-l="Waiting">${r.status === 'new' || r.status === 'review' ? ago(ts(r.at)).replace(' ago', '') : '—'}</td>
        <td data-l="Priority">${pri === 'high' ? '<span class="st bad"><i></i>High</span>' : '<span class="st muted"><i></i>Normal</span>'}</td></tr>`; }).join('') || `<tr><td colspan="6" class="empty">${st === 'new' ? 'No new reports. ' : ''}Nothing here.</td></tr>`}</tbody></table>
    <p class="note">Priority is high when a target has 3+ reports or the reason involves abuse or safety. Penalties are never applied automatically.</p>`;
}
function reportPanel(id) {
  const r = D.reports.rows.find(x => x.id === id); if (!r) return panel('<p class="empty">Report not found.</p>');
  const rel = D.reports.rows.filter(x => x.target === r.target && x.id !== id), by = D.U[r.by], owner = D.U[r.owner], hist = D.audit.rows.filter(a => a.entityId === id || a.entityId === r.target);
  const tgt = r.type === 'plan' ? D.plans.rows.find(p => p.id === r.target) : r.type === 'post' ? D.posts.rows.find(p => p.id === r.target) : D.U[r.target];
  const prev = !tgt ? '<p class="unav">The reported item no longer exists.</p>' : r.type === 'plan' ? `<div class="prev"><b>${esc(tgt.title)}</b><p>${esc(tgt.venue)} · ${fmtDT(startAt(tgt))}</p>${tgt.note ? `<p>${esc(tgt.note)}</p>` : ''}<a href="#" data-plan="${tgt.id}">Open plan</a></div>`
    : r.type === 'post' ? `<div class="prev">${(tgt.media || [])[0] && tgt.media[0].type === 'image' ? `<img src="${esc(tgt.media[0].url)}" alt="Reported photo">` : ''}<p>${esc(tgt.text || '(no caption)')}</p><small>${(tgt.media || []).length} photo/video · ${fmtD(ts(tgt.createdAt))}</small></div>`
    : `<div class="prev"><b>${esc(tgt.name)}</b><p>${esc(tgt.bio || 'No bio')}</p><a href="#" data-user="${tgt.id}">Open user</a></div>`;
  panel(`<div class="pn-h"><div><h2>${esc(r.reason)}</h2><p>${esc(r.type)} · ${chip(r.status)} · filed ${fmtDT(ts(r.at))}</p></div></div>
    <h3>Reported ${esc(r.type)}</h3>${prev}
    ${r.note ? `<h3>Reporter's note</h3><p class="quote">${esc(r.note)}</p>` : ''}
    <dl class="kv"><dt>Reported by</dt><dd>${by ? `<a href="#" data-user="${by.id}">${esc(by.name)}</a>` : esc(r.by)} <small>(only admins see this)</small></dd><dt>Owner</dt><dd>${owner ? `<a href="#" data-user="${owner.id}">${esc(owner.name)}</a>${owner.ban ? ' · suspended' : ''}` : '—'}</dd>
      <dt>Other reports</dt><dd>${rel.length ? rel.map(x => `<a href="#" data-report="${x.id}">${esc(x.reason)}</a>`).join(', ') : 'None'}</dd>${r.resolution ? `<dt>Outcome</dt><dd>${esc(r.resolution)}</dd>` : ''}</dl>
    <label class="fld"><span>Internal note</span><textarea id="rnote" rows="3" maxlength="500" placeholder="Visible to admins only">${esc(r.notes || '')}</textarea></label>
    <div class="acts wrap">${r.status === 'new' ? `<button class="btn ghost" data-rst="${id}|review">Start review</button>` : ''}
      ${['new', 'review'].includes(r.status) ? `<button class="btn ghost" data-rst="${id}|dismissed">Dismiss</button>
      ${tgt && r.type !== 'user' ? `<button class="btn danger" data-rremove="${id}">Remove ${esc(r.type)}</button>` : ''}
      ${owner && !owner.ban ? `<button class="btn danger" data-rban="${id}">Suspend owner</button>` : ''}
      <button class="btn" data-rst="${id}|resolved">Resolve</button>` : `<button class="btn ghost" data-rst="${id}|review">Reopen</button>`}</div>
    <h3>History</h3>${histList(hist)}`);
}

/* ---------- 6. Content & Discovery ---------- */
function content() {
  const real = D.plans.rows.filter(p => !p.demo), demo = D.plans.rows.filter(p => p.demo && !isBot(p.uid)), up = real.filter(p => !isDone(p) && p.status !== 'cancelled');
  const venues = Object.values(real.reduce((m, p) => { const k = (p.venue + '|' + (p.area || '')).toLowerCase(); (m[k] = m[k] || { v: p.venue, a: p.area || '', n: 0, pin: false, last: 0 }).n++; if (p.lat != null) m[k].pin = true; m[k].last = Math.max(m[k].last, startAt(p)); return m; }, {})).sort((a, b) => b.n - a.n);
  return head('Content & Discovery', 'What people see in the app: categories, demo content and venues.') + `
    <section class="g2"><div class="card"><h2>Categories</h2><p class="sub">Defined in the app code, so they're read-only here. Changing them needs an app update.</p>
      <table class="tb"><thead><tr><th>Category</th><th>Activities</th><th>Upcoming</th><th>All time</th></tr></thead><tbody>${Object.keys(CAT).map(k => `<tr data-go="plans?cat=${k}"><td><span class="pt"><i style="background:${CATCOL[k]}"></i><b>${CAT[k][0]}</b></span></td><td>${CAT[k][1].map(a => ACT[a]).join(', ')}</td><td>${up.filter(p => p._cat === k).length}</td><td>${real.filter(p => p._cat === k).length}</td></tr>`).join('')}</tbody></table></div>
    <div class="card"><h2>Demo plans</h2><p class="sub">Sample plans at real venues in every state and union territory, so you can see how the app looks. They show a “Demo” label and the host “goIRL demo”, and are left out of all metrics.</p>
      <div class="mini3"><div><b>${demo.length}</b><span>Demo plans now</span></div><div><b>${DEMO.length}</b><span>In the set</span></div><div><b>${new Set(DEMO.map(x => x[0])).size}</b><span>States & UTs</span></div></div>
      <div class="acts">${demo.length ? `<button class="btn danger" data-demox>Remove all ${demo.length} demo plans</button>` : `<button class="btn" data-demo>Add ${DEMO.length} demo plans</button>`}</div>
      <p class="note">Dates are spread over the next two weeks. People can join them like any plan, so remove them before inviting real users.</p></div></section>
    ${botCard()}
    <div class="card"><h2>Venues</h2><p class="sub">Venues are typed by hosts, so this list is built from plans. ${venues.filter(v => !v.pin).length} have no map pin (not found on OpenStreetMap).</p>
      <table class="tb rows"><thead><tr><th>Venue</th><th>Area</th><th>Plans</th><th>Map pin</th><th>Latest</th></tr></thead><tbody>${venues.slice(0, 60).map(v => `<tr data-go="plans?q=${encodeURIComponent(v.v)}"><td data-l="Venue"><b>${esc(v.v)}</b></td><td data-l="Area">${esc(v.a || '—')}</td><td data-l="Plans">${v.n}</td><td data-l="Map pin">${v.pin ? chip('active').replace('Active', 'Yes') : chip('inactive').replace('Inactive', 'No')}</td><td data-l="Latest">${fmtD(v.last)}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No venues yet.</td></tr>'}</tbody></table>
      <p class="note">Featured plans, editorial collections and discovery settings (radius, ranking) aren't supported by the app yet, so they aren't offered here.</p></div>`;
}

/* ---------- 7. Communications ---------- */
function comms() {
  const b = (D.cfg.data || {}).banner || {}, on = b.text && !(b.until && b.until < new Date().toISOString().slice(0, 10));
  return head('Communications', 'Announcements shown inside the app.') + (D.cfg.ok ? '' : `<p class="unav">${ic('alert')}Couldn't read settings: ${esc(D.cfg.err)}.</p>`) + `
    <section class="g2"><div class="card"><h2>In-app announcement</h2><p class="sub">One banner at the top of everyone's Feed. People can dismiss it; a new announcement shows again.</p>
      <form id="annf" class="form"><label class="fld"><span>Message</span><textarea name="text" rows="3" maxlength="180" required placeholder="e.g. Weekend cricket leagues start this Saturday in Ahmedabad!">${esc(b.text || '')}</textarea></label>
        <div class="two"><label class="fld"><span>Link (optional)</span><input name="link" maxlength="200" value="${esc(b.link || '')}" placeholder="#/feed?c=sports or https://…"></label><label class="fld"><span>Link text</span><input name="linkText" maxlength="30" value="${esc(b.linkText || '')}" placeholder="See plans"></label></div>
        <label class="fld"><span>Show until (optional)</span><input name="until" type="date" value="${esc(b.until || '')}"></label>
        <div class="acts"><button class="btn" type="submit">${on ? 'Update announcement' : 'Publish announcement'}</button>${on ? '<button class="btn ghost" type="button" data-annoff>Turn off</button>' : ''}</div></form></div>
      <div class="card"><h2>Preview</h2><p class="sub">${on ? 'Live now' : 'Not live'}</p><div class="apv" id="apv"></div>
        <h3>Push notifications</h3><p class="unav">${ic('alert')}Not available: the app has no push notification service. Friend requests and join requests show as a dot on the bell inside the app.</p></div></section>`;
}

/* ---------- 8. Operations ---------- */
function integrity() {
  const P = D.plans.rows, ids = new Set(P.map(p => p.id)), posts = D.posts.rows;
  return [
    { k: 'Over capacity', d: 'More people going than spots', items: P.filter(p => p.cap && goingN(p) > p.cap) },
    { k: 'Participant list out of step', d: 'History list (ppl) includes someone not going', items: P.filter(p => (p.ppl || []).some(u => !(u in (p.going || {})))) },
    { k: 'Missing details', d: 'No title, venue, date or time', items: P.filter(p => !p.title || !p.venue || !p.date || !p.time) },
    { k: 'Unknown activity', d: 'Activity not in the app', items: P.filter(p => !ACT[p.sport]) },
    { k: 'Requests and going overlap', d: 'Someone is both going and requesting', items: P.filter(p => Object.keys(p.req || {}).some(u => u in (p.going || {}))) },
    { k: 'Posts linked to deleted plans', d: 'planId points nowhere', items: posts.filter(p => p.planId && !ids.has(p.planId)).map(p => ({ ...p, title: p.text || 'Post ' + p.id, _post: 1 })) },
    { k: 'Reports on deleted items', d: 'Open reports whose plan or post is gone', items: D.reports.rows.filter(r => ['new', 'review'].includes(r.status) && ((r.type === 'plan' && !ids.has(r.target)) || (r.type === 'post' && !posts.some(p => p.id === r.target)))).map(r => ({ ...r, title: r.targetName, _rep: 1 })) }];
}
function ops() {
  const cols = ['members', 'people', 'plans', 'posts', 'reports', 'audit', 'bans'], aq = Q.audit.toLowerCase(), au = D.audit.rows.filter(a => !aq || [a.action, a.label, a.email, a.reason, a.entity].join(' ').toLowerCase().includes(aq));
  return head('Operations', 'Data health, integrity checks and the audit log.', `<button class="btn ghost" data-reload>${ic('refresh')}Reload data</button>`) + `
    <section class="g2"><div class="card"><h2>System health</h2><p class="sub">Read access to each collection right now</p><ul class="health">${cols.map(k => `<li>${D[k].ok ? `<span class="st ok"><i></i>OK</span>` : `<span class="st bad"><i></i>Error</span>`}<b>${k}</b><small>${D[k].ok ? n(D[k].rows.length) + ' records' : esc(D[k].err)}</small></li>`).join('')}</ul>
      <p class="note">Server latency, crashes and failed jobs aren't available: goIRL has no server or monitoring service. Upload failures show to the person uploading. Firebase console → Usage shows reads and errors.</p></div>
      <div class="card"><h2>Data integrity</h2><p class="sub">Checked against the rules the app follows. Nothing is fixed automatically.</p><ul class="health">${integrity().map(c => `<li>${c.items.length ? `<span class="st warn"><i></i>${c.items.length}</span>` : '<span class="st ok"><i></i>0</span>'}<b>${c.k}</b><small>${c.d}${c.items.length ? ': ' + c.items.slice(0, 3).map(x => `<a href="#" ${x._rep ? `data-report="${x.id}"` : x._post ? '' : `data-plan="${x.id}"`}>${esc(x.title || x.id)}</a>`).join(', ') : ''}</small></li>`).join('')}</ul></div></section>
    <div class="card"><h2>Audit log</h2><p class="sub">Every admin change, append-only: nobody can edit or delete entries.</p>
      <label class="fs">${ic('search')}<input id="aq" value="${esc(Q.audit)}" placeholder="Filter by action, item, admin or reason" type="search"></label>
      <table class="tb rows"><thead><tr><th>When</th><th>Admin</th><th>Action</th><th>Item</th><th>Reason</th></tr></thead><tbody>${au.map(a => `<tr ${a.entity === 'user' ? `data-user="${a.entityId}"` : a.entity === 'plan' ? `data-plan="${a.entityId}"` : a.entity === 'report' ? `data-report="${a.entityId}"` : ''}><td data-l="When">${fmtDT(ts(a.at))}</td><td data-l="Admin">${esc(a.email)}</td><td data-l="Action">${esc(a.action.replace(/_/g, ' '))}</td><td data-l="Item">${esc(a.entity)}: ${esc(a.label)}</td><td data-l="Reason">${esc(a.reason || '—')}</td></tr>`).join('') || '<tr><td colspan="5" class="empty">No admin actions yet.</td></tr>'}</tbody></table></div>`;
}

/* ---------- 9. Settings ---------- */
function settings() {
  return head('Settings', 'Who can use this console and what it connects to.') + `
    <section class="g2"><div class="card"><h2>Administrator access</h2><table class="tb"><thead><tr><th>Account</th><th>Role</th><th>Can</th></tr></thead><tbody><tr><td>${esc(ADMIN_EMAIL)}</td><td>${chip('active').replace('Active', 'Super admin')}</td><td>Everything in this console</td></tr></tbody></table>
      <p class="note">Access is enforced by the Firestore rules (function isAdmin), not just this page: anyone else gets “permission denied” on every admin read and write. Extra roles (operations admin, moderator, analyst) need an admins list in the rules; ask to add them when you have a team.</p></div>
      <div class="card"><h2>Integrations</h2><ul class="health">${[['Sign-in', 'Firebase Authentication (Google)', 1], ['Database', 'Cloud Firestore, project provn-96604', D.plans.ok], ['Photos & videos', 'Cloudinary, cloud y3geoabc', 1], ['Maps', 'OpenStreetMap (venue lookup), CARTO map tiles, Leaflet', 1], ['Hosting', 'GitHub Pages', 1], ['Push notifications', 'Not connected', 0], ['Error monitoring', 'Not connected', 0]].map(([a, b, ok]) => `<li>${ok ? '<span class="st ok"><i></i>On</span>' : '<span class="st muted"><i></i>Off</span>'}<b>${a}</b><small>${b}</small></li>`).join('')}</ul><p class="note">Keys aren't shown here. The Firebase web key is public by design; security comes from the rules.</p></div></section>
    <div class="card"><h2>Privacy and data</h2><ul class="health"><li><span class="st ok"><i></i>In app</span><b>Account deletion</b><small>Profile → Settings → Delete account removes the account, profile, posts, friendships and username.</small></li>
      <li><span class="st muted"><i></i>Manual</span><b>Data export requests</b><small>Use Users → open the person → Export CSV of their records, or the Firebase console.</small></li><li><span class="st ok"><i></i>On</span><b>Who sees what</b><small>Private sign-up answers (gender, birth date, email) are visible only to the person and admins. See privacy.html.</small></li></ul></div>`;
}

/* ---------- side panel, confirm dialog ---------- */
function panel(html) { const p = $('#panel'); p.innerHTML = `<div class="pn-back" data-pclose></div><aside class="pn" role="dialog" aria-modal="true"><button class="ibtn pn-x" data-pclose aria-label="Close">${ic('x')}</button><div class="pn-b">${html}</div></aside>`; p.hidden = false; requestAnimationFrame(() => p.classList.add('in')); p.querySelector('.pn-x').focus(); }
function closePanel() { const p = $('#panel'); p.classList.remove('in'); p.hidden = true; p.innerHTML = ''; }
function confirmBox(title, text, okLabel, danger, needReason) {
  return new Promise(res => { const m = $('#modal');
    m.innerHTML = `<div class="md-back"></div><form class="md" role="alertdialog" aria-modal="true"><h2>${title}</h2><p>${text}</p>${needReason ? `<label class="fld"><span>Reason (recorded in the audit log${needReason === 'shown' ? ' and shown to the person' : ''})</span><textarea name="r" rows="2" maxlength="300" required></textarea></label>` : ''}
      <div class="acts"><button type="button" class="btn ghost" data-no>Cancel</button><button class="btn ${danger ? 'danger' : ''}" type="submit">${okLabel}</button></div></form>`;
    m.hidden = false; const f = m.querySelector('form'), done = v => { m.hidden = true; m.innerHTML = ''; res(v); };
    f.onsubmit = e => { e.preventDefault(); done(needReason ? f.r.value.trim() : true); }; m.querySelector('[data-no]').onclick = () => done(false); m.querySelector('.md-back').onclick = () => done(false);
    (f.r || f.querySelector('[type=submit]')).focus(); });
}
async function act(fn, ok) { try { await fn(); toast(ok); await load(); render.keep = true; render(); return true; } catch (e) { toast(e && e.code === 'permission-denied' ? 'Permission denied: publish the latest Firestore rules.' : e && e.code === 'step' ? e.message : 'Failed: ' + (e.message || e.code || 'try again'), 1); if (e && e.code === 'step') { await load(); render.keep = true; render(); } return false; } }

/* ---------- demo plans: one or more per state and union territory, at real public venues ---------- */
const DEMO = [ // [state, area, venue, sport, title, lat, lng, time, cfg, cost]
  ['Gujarat', 'Ahmedabad', 'Sabarmati Riverfront, Vasna end', 'running', 'Sunrise riverfront 5K', 23.0105, 72.5640, '06:30', {}, 0],
  ['Gujarat', 'Ahmedabad', 'Manek Chowk', 'dining', 'Late-night Manek Chowk food walk', 23.0247, 72.5878, '21:30', { kind: 'Street food' }, 300],
  ['Gujarat', 'Ahmedabad', 'PVR Acropolis, Thaltej', 'movie', 'Friday night movie at Acropolis', 23.0490, 72.5070, '20:00', {}, 350],
  ['Gujarat', 'Ahmedabad', 'Timezone, Alpha One Mall', 'games', 'Arcade night at Alpha One', 23.0396, 72.5310, '18:00', {}, 400],
  ['Gujarat', 'Ahmedabad', 'Kankaria Lake', 'hangout', 'Evening walk around Kankaria', 23.0063, 72.6010, '18:30', {}, 0],
  ['Maharashtra', 'Mumbai', 'Shivaji Park', 'cricket', 'Sunday tennis-ball cricket at Shivaji Park', 19.0270, 72.8380, '07:00', { ball: 'Tennis ball' }, 0],
  ['Maharashtra', 'Mumbai', 'NSCI Dome, Worli', 'pickleball', 'Pickleball doubles at NSCI', 19.0047, 72.8183, '19:00', { format: 'Doubles' }, 250],
  ['Karnataka', 'Bengaluru', 'Cubbon Park', 'running', 'Cubbon Park morning run', 12.9763, 77.5929, '06:30', {}, 0],
  ['Karnataka', 'Bengaluru', 'Vidyarthi Bhavan, Basavanagudi', 'dining', 'Masala dosa breakfast at Vidyarthi Bhavan', 12.9450, 77.5712, '08:30', { kind: 'Breakfast' }, 150],
  ['Delhi', 'New Delhi', 'Thyagaraj Sports Complex', 'basketball', '3v3 basketball at Thyagaraj', 28.5784, 77.2135, '17:30', { format: '3v3' }, 0],
  ['Delhi', 'New Delhi', 'India Gate lawns', 'hangout', 'Ice cream at India Gate', 28.6129, 77.2295, '19:30', {}, 0],
  ['Tamil Nadu', 'Chennai', 'PVR Sathyam, Royapettah', 'movie', 'Weekend movie at Sathyam', 13.0560, 80.2590, '19:00', {}, 300],
  ['Tamil Nadu', 'Chennai', 'Marina Beach', 'cricket', 'Beach cricket at Marina', 13.0500, 80.2824, '16:30', { ball: 'Tennis ball' }, 0],
  ['Kerala', 'Kochi', 'PVR Lulu Mall, Edappally', 'movie', 'Movie night at Lulu', 10.0271, 76.3080, '20:30', {}, 300],
  ['Telangana', 'Hyderabad', 'Pullela Gopichand Badminton Academy, Gachibowli', 'badminton', 'Doubles at Gopichand Academy', 17.4400, 78.3480, '18:00', { format: 'Doubles' }, 200],
  ['West Bengal', 'Kolkata', 'Peter Cat, Park Street', 'dining', 'Chelo kebab dinner at Peter Cat', 22.5530, 88.3520, '20:00', {}, 700],
  ['Rajasthan', 'Jaipur', 'Raj Mandir Cinema', 'movie', 'Classic night at Raj Mandir', 26.9157, 75.8106, '18:30', {}, 250],
  ['Uttar Pradesh', 'Lucknow', 'Janeshwar Mishra Park', 'running', 'Janeshwar Mishra Park 5K', 26.8380, 80.9970, '06:30', {}, 0],
  ['Uttar Pradesh', 'Lucknow', 'Tunday Kababi, Aminabad', 'dining', 'Galouti kebabs at Tunday', 26.8490, 80.9300, '20:00', {}, 250],
  ['Punjab', 'Amritsar', 'Kesar Da Dhaba', 'dining', 'Dal makhani at Kesar Da Dhaba', 31.6260, 74.8770, '13:00', {}, 300],
  ['Haryana', 'Gurugram', 'Timezone, Ambience Mall', 'games', 'Bowling and arcade at Ambience', 28.5050, 77.0960, '19:00', {}, 500],
  ['Madhya Pradesh', 'Indore', 'Sarafa Bazaar', 'dining', 'Sarafa night food crawl', 22.7180, 75.8550, '22:00', { kind: 'Street food' }, 250],
  ['Bihar', 'Patna', 'Gandhi Maidan', 'running', 'Gandhi Maidan morning laps', 25.6190, 85.1440, '06:00', {}, 0],
  ['Odisha', 'Bhubaneswar', 'Kalinga Stadium', 'running', 'Track session at Kalinga Stadium', 20.2880, 85.8230, '06:30', {}, 0],
  ['Assam', 'Guwahati', 'Uzan Bazar riverfront', 'hangout', 'Brahmaputra sunset at Uzan Bazar', 26.1900, 91.7530, '17:00', {}, 0],
  ['Jharkhand', 'Ranchi', 'Kanke Dam', 'hangout', 'Evening at Kanke Dam', 23.4100, 85.3200, '17:00', {}, 0],
  ['Chhattisgarh', 'Raipur', 'Marine Drive, Telibandha Lake', 'hangout', 'Chai at Telibandha Marine Drive', 21.2380, 81.6680, '18:30', {}, 0],
  ['Uttarakhand', 'Dehradun', 'Robber\'s Cave (Guchhupani)', 'hangout', 'Walk through Robber\'s Cave', 30.3810, 78.0600, '10:00', {}, 0],
  ['Himachal Pradesh', 'Shimla', 'The Ridge', 'hangout', 'Coffee walk on the Ridge', 31.1040, 77.1730, '16:00', {}, 0],
  ['Goa', 'Baga', 'Baga Beach', 'hangout', 'Sunset at Baga Beach', 15.5560, 73.7510, '17:30', {}, 0],
  ['Andhra Pradesh', 'Visakhapatnam', 'RK Beach', 'running', 'RK Beach promenade run', 17.7140, 83.3230, '06:00', {}, 0],
  ['Arunachal Pradesh', 'Itanagar', 'Ganga Lake (Gyakar Sinyi)', 'hangout', 'Picnic at Ganga Lake', 27.0960, 93.5960, '11:00', {}, 0],
  ['Manipur', 'Imphal', 'Ima Keithel market', 'dining', 'Breakfast stroll at Ima Keithel', 24.8070, 93.9380, '09:00', {}, 150],
  ['Meghalaya', 'Shillong', 'Ward\'s Lake', 'hangout', 'Boating at Ward\'s Lake', 25.5760, 91.8850, '15:00', {}, 100],
  ['Mizoram', 'Aizawl', 'Durtlang Hills', 'hangout', 'Sunrise at Durtlang Hills', 23.7650, 92.7350, '05:30', {}, 0],
  ['Nagaland', 'Kohima', 'Kohima Local Ground', 'running', 'Morning laps at Local Ground', 25.6700, 94.1080, '06:30', {}, 0],
  ['Sikkim', 'Gangtok', 'MG Marg', 'hangout', 'Momos on MG Marg', 27.3290, 88.6130, '18:00', {}, 200],
  ['Tripura', 'Agartala', 'Ujjayanta Palace gardens', 'hangout', 'Evening at Ujjayanta Palace', 23.8360, 91.2830, '17:00', {}, 0],
  ['Chandigarh', 'Chandigarh', 'Sukhna Lake', 'running', 'Sukhna Lake loop run', 30.7420, 76.8180, '06:00', {}, 0],
  ['Jammu & Kashmir', 'Srinagar', 'Dal Lake, Boulevard Road', 'hangout', 'Shikara ride on Dal Lake', 34.1100, 74.8600, '16:00', {}, 500],
  ['Ladakh', 'Leh', 'Shanti Stupa', 'hangout', 'Sunset at Shanti Stupa', 34.1730, 77.5750, '18:00', {}, 0],
  ['Puducherry', 'Puducherry', 'Promenade Beach', 'running', 'Promenade sunrise run', 11.9330, 79.8350, '06:00', {}, 0],
  ['Andaman & Nicobar', 'Port Blair', 'Corbyn\'s Cove', 'hangout', 'Beach afternoon at Corbyn\'s Cove', 11.6450, 92.7480, '15:00', {}, 0],
  ['Lakshadweep', 'Kavaratti', 'Kavaratti lagoon beach', 'hangout', 'Lagoon swim at Kavaratti', 10.5630, 72.6370, '16:00', {}, 0],
  ['Dadra & Nagar Haveli and Daman & Diu', 'Daman', 'Devka Beach', 'hangout', 'Evening at Devka Beach', 20.4410, 72.8150, '17:30', {}, 0]];
async function addDemo() {
  const b = writeBatch(db), t0 = new Date(); t0.setHours(0, 0, 0, 0);
  DEMO.forEach(([st, area, venue, sport, title, lat, lng, time, cfg, cost], i) => {
    const d = new Date(t0.getTime() + (1 + (i * 5) % 14) * DAY), date = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
    const cap = { cricket: 12, basketball: 6, badminton: 4, pickleball: 4, dining: 6, movie: 6, games: 6 }[sport] || 10;
    b.set(doc(collection(db, 'plans')), { sport, cfg, title, venue, area: `${area}, ${st}`, date, time, tz: 'Asia/Kolkata', dur: sport === 'movie' ? 180 : 90, cap, plays: false, kind: 'fun', ...(cost ? { cost } : {}),
      skill: 'All levels', mode: 'open', status: 'open', uid: ME.uid, name: 'goIRL demo', city: area, going: {}, req: {}, ppl: [], lat, lng, demo: true, createdAt: serverTimestamp() });
  });
  await b.commit(); await audit('demo_added', 'content', 'demo', `${DEMO.length} demo plans`);
}
async function removeDemo() {
  const l = D.plans.rows.filter(p => p.demo && !isBot(p.uid)); /* the demo accounts' own plans stay */ for (let i = 0; i < l.length; i += 400) { const b = writeBatch(db); l.slice(i, i + 400).forEach(p => b.delete(doc(db, 'plans', p.id))); await b.commit(); }
  await audit('demo_removed', 'content', 'demo', `${l.length} demo plans`);
}

/* ---------- demo accounts: 3 bots with profiles and plans, run from here ---------- */
const BOTS = [
  { id: 'bot_aarav', name: 'Aarav Mehta', username: 'aarav.hoops', photo: 'img/bots/aarav.svg', city: 'Ahmedabad', bio: 'Weekend hooper, chai after every game. Always looking for a 5th for 5v5.', plans: [
    ['basketball', 'Evening 3v3, all levels', 'GLS University court', 23.0300, 72.5530, '18:30', { format: '3v3' }, 6, 0, 1],
    ['badminton', 'Doubles before work', 'Sports Club of Gujarat, Navrangpura', 23.0410, 72.5600, '06:45', { format: 'Doubles' }, 4, 150, 3],
    ['cricket', 'Sunday tennis-ball cricket', 'Gujarat University ground', 23.0390, 72.5470, '07:00', { ball: 'Tennis ball' }, 12, 0, 6]] },
  { id: 'bot_meera', name: 'Meera Iyer', username: 'meera.eats', photo: 'img/bots/meera.svg', city: 'Ahmedabad', bio: 'Hunting the best thali in town. Board games after dinner, always.', plans: [
    ['dining', 'Gujarati thali on the terrace', 'Agashiye, House of MG', 23.0270, 72.5860, '20:00', { kind: 'Dinner' }, 6, 900, 2],
    ['games', 'Board games and coffee', 'Ahmedabad One Mall, Vastrapur', 23.0396, 72.5310, '17:00', {}, 6, 200, 4],
    ['movie', 'Weekend blockbuster', 'PVR Palladium, Thaltej', 23.0490, 72.5150, '21:00', {}, 6, 350, 5]] },
  { id: 'bot_kabir', name: 'Kabir Shah', username: 'kabir.runs', photo: 'img/bots/kabir.svg', city: 'Ahmedabad', bio: 'Sunrise runs, sunset hangouts. Pace doesn\'t matter, showing up does.', plans: [
    ['running', 'Easy 5K by the river', 'Sabarmati Riverfront Flower Park', 23.0215, 72.5735, '06:15', {}, 15, 0, 1],
    ['hangout', 'Law Garden night market walk', 'Law Garden', 23.0260, 72.5600, '20:30', {}, 8, 0, 3],
    ['pickleball', 'Pickleball for beginners', 'Karnavati Club, SG Highway', 23.0050, 72.5070, '18:00', { format: 'Doubles' }, 4, 250, 5]] }];
const isBot = u => String(u || '').startsWith('bot_');
let BOTERR = '';
function botCard() {
  const bp = D.plans.rows.filter(p => isBot(p.uid)), have = D.people.rows.filter(p => p.bot);
  const reqs = D.friends.rows.filter(f => f.status === 'pending' && isBot(f.to));
  return `<div class="card"><h2>Demo accounts</h2><p class="sub">Three made-up people with illustrated avatars, a “Demo account” label, and 3 plans each in Ahmedabad. People can join their plans, chat, open their profiles and send friend requests; you answer for them here.</p>
    ${have.length ? `<ul class="bots">${BOTS.map(b => { const mine = bp.filter(p => p.uid === b.id), rq = reqs.filter(f => f.to === b.id), chats = mine.filter(p => p.mc);
      return `<li><img class="av" src="${b.photo}" alt=""><div><b>${esc(b.name)}</b><small>@${esc(b.username)} · ${mine.length} plans · ${mine.reduce((a, p) => a + guests(p), 0)} joined</small>
        <div class="acts tight">${rq.map(f => `<button class="btn sm" data-botacc="${f.id}">Accept ${esc((f.names || {})[f.from] || 'request')}</button>`).join('')}
        ${mine.map(p => `<button class="btn sm ghost" data-botchat="${p.id}">${ic('comms')}${esc(p.title.slice(0, 22))}${p.mc ? ` · ${p.mc}` : ''}</button>`).join('')}</div></div></li>`; }).join('')}</ul>
      <div class="acts">${have.length < BOTS.length || bp.length < 9 ? `<button class="btn" data-bots>Finish setup (${have.length}/3 accounts, ${bp.length}/9 plans)</button>` : ''}<button class="btn danger" data-botsx>Remove demo accounts</button></div>`
    : `<div class="acts"><button class="btn" data-bots>Create 3 demo accounts</button></div>`}
    ${BOTERR ? `<p class="unav bad">${ic('alert')}${esc(BOTERR)}</p>` : ''}
    <p class="note">Avatars are drawings, not photos of real people, so nobody is impersonated. Their plans count as demo plans and are left out of metrics.</p></div>`;
}
/* one write at a time, so a refusal names the exact record; records that already exist are skipped, so it can be re-run */
async function addBots() {
  const t0 = new Date(); t0.setHours(0, 0, 0, 0); let step = '';
  const run = async (label, f) => { step = label; await f(); };
  try {
    for (const bt of BOTS) {
      const first = bt.name.split(' ')[0];
      if (!D.people.rows.some(p => p.id === bt.id)) await run(`profile ${bt.id}`, () => setDoc(doc(db, 'people', bt.id), { name: bt.name, nameLower: bt.name.toLowerCase(), username: bt.username, photo: bt.photo, city: bt.city, bio: bt.bio, bot: true, updatedAt: serverTimestamp() }));
      if (!(await getDoc(doc(db, 'names', bt.username)).catch(() => null) || { exists: () => false }).exists()) await run(`username @${bt.username}`, () => setDoc(doc(db, 'names', bt.username), { uid: bt.id }));
      for (const [sport, title, venue, lat, lng, time, cfg, cap, cost, inDays] of bt.plans) {
        if (D.plans.rows.some(p => p.uid === bt.id && p.title === title)) continue;
        const d = new Date(t0.getTime() + inDays * DAY);
        await run(`plan “${title}”`, () => setDoc(doc(collection(db, 'plans')), { sport, cfg, title, venue, area: 'Ahmedabad', date: `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`, time, tz: 'Asia/Kolkata',
          dur: sport === 'movie' ? 180 : 90, cap, plays: true, kind: cost ? 'contrib' : 'fun', ...(cost ? { cost, pay: 'venue' } : {}), skill: 'All levels', mode: 'open', status: 'open', uid: bt.id, name: first, city: 'Ahmedabad',
          going: { [bt.id]: first }, req: {}, ppl: [bt.id], lat, lng, demo: true, createdAt: serverTimestamp() }));
      }
    }
  } catch (e) { BOTERR = `Stopped at ${step}: ${e.code || e.message}. Everything before it was saved. Send this message to your developer, or tap Finish setup to retry.`; const err = new Error(BOTERR); err.code = 'step'; throw err; }
  BOTERR = '';
  await audit('demo_accounts_added', 'content', 'bots', '3 demo accounts, 9 plans').catch(() => {});
}
async function removeBots() {
  const b = writeBatch(db);
  D.plans.rows.filter(p => isBot(p.uid)).forEach(p => b.delete(doc(db, 'plans', p.id)));
  D.friends.rows.filter(f => (f.uids || []).some(isBot)).forEach(f => b.delete(doc(db, 'friends', f.id)));
  BOTS.forEach(bt => { b.delete(doc(db, 'people', bt.id)); b.delete(doc(db, 'names', bt.username)); });
  await b.commit(); await audit('demo_accounts_removed', 'content', 'bots', '3 demo accounts and their plans');
}
async function botChat(id) {
  const p = D.plans.rows.find(x => x.id === id); if (!p) return;
  panel('<p class="empty">Loading chat…</p>');
  let msgs = []; try { msgs = (await getDocs(query(collection(db, 'plans', id, 'msgs'), orderBy('at'), limit(200)))).docs.map(d => ({ id: d.id, ...d.data() })); } catch (e) { return panel(`<p class="unav">${ic('alert')}Couldn't load the chat: ${esc(e.code || e.message)}</p>`); }
  const bot = BOTS.find(b => b.id === p.uid) || { name: p.name };
  panel(`<div class="pn-h"><img class="av" src="${esc(bot.photo || '')}" alt=""><div><h2>${esc(p.title)}</h2><p>Replying as ${esc(bot.name)}</p></div></div>
    <ul class="chat">${msgs.map(m => `<li class="${m.uid === p.uid ? 'mine' : ''}"><small>${esc(m.name)} · ${fmtDT(ts(m.at))}</small><p>${esc(m.text)}</p></li>`).join('') || '<li class="empty sm">No messages yet.</li>'}</ul>
    <form id="botf" data-bplan="${id}" class="form"><label class="fld"><span>Reply as ${esc(bot.name.split(' ')[0])}</span><textarea name="t" rows="2" maxlength="500" required></textarea></label><button class="btn" type="submit">Send</button></form>`);
}
/* ---------- CSV ---------- */
function csv(kind) {
  const q = v => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const rows = kind === 'users' ? [['id', 'name', 'username', 'city', 'created', 'last_open', 'opens', 'hosted', 'joined', 'reports', 'status'], ...userRows().map(u => [u.id, u.name, u.username, u.city, fmtD(u.created), fmtD(u.seen), u.opens, u.hosted, u.joined, u.reports, u.status])]
    : [['id', 'title', 'activity', 'category', 'host', 'venue', 'area', 'date', 'time', 'status', 'going', 'capacity', 'requests', 'demo'], ...planRows().map(p => [p.id, p.title, ACT[p.sport], p._cat, p.name, p.venue, p.area, p.date, p.time, p._st, goingN(p), p.cap, Object.keys(p.req || {}).length, p.demo ? 'yes' : ''])];
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([rows.map(r => r.map(q).join(',')).join('\n')], { type: 'text/csv' })); a.download = `goirl-${kind}-${new Date().toISOString().slice(0, 10)}.csv`; a.click();
  audit('export_csv', 'export', kind, `${rows.length - 1} ${kind}`).catch(() => {});
}

/* ---------- events ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('[data-user],[data-plan],[data-report],[data-go],button,a'); if (!t) return; const d = t.dataset;
  if ('pclose' in d) return closePanel();
  if ('menu' in d) return $('#side').classList.toggle('open');
  if ('signout' in d) { if (await confirmBox('Sign out?', `You're signed in as ${esc(ME.email)}.`, 'Sign out')) signOut(auth); return; }
  if ('reload' in d) { t.disabled = true; await load(); render(); toast('Data reloaded'); return; }
  if (d.go) { e.preventDefault(); const [r, qs] = d.go.split('?'), p = new URLSearchParams(qs || ''); if (r === 'plans') { Q.plans = {}; if (p.get('cat')) Q.plans.cat = p.get('cat'); if (p.get('q')) Q.plans.q = p.get('q'); }
    if (p.get('id')) { location.hash = '#/' + r; setTimeout(() => (r === 'users' ? userPanel : r === 'plans' ? planPanel : reportPanel)(p.get('id')), 0); } else location.hash = '#/' + r; return; }
  if (d.user && !t.matches('button')) { e.preventDefault(); return userPanel(d.user); }
  if (d.plan && !t.matches('button')) { e.preventDefault(); return planPanel(d.plan); }
  if (d.report && !t.matches('button')) { e.preventDefault(); return reportPanel(d.report); }
  if (d.an) { Q.an = d.an; render(); return; }
  if (d.mod) { Q.mod = d.mod; render(); return; }
  if (d.csv) return csv(d.csv);
  if (d.ban) { const u = D.U[d.ban], r = await confirmBox(`Suspend ${esc(u.name)}?`, 'They can still browse, but can\'t post, host, join, chat or send friend requests until you reinstate them. Their existing plans and posts stay.', 'Suspend', true, 'shown');
    if (r) { await act(async () => { await setDoc(doc(db, 'bans', u.id), { reason: r, by: ME.uid, at: serverTimestamp() }); await audit('user_suspended', 'user', u.id, u.name, r); }, `${u.name} suspended`); userPanel(u.id); } return; }
  if (d.unban) { const u = D.U[d.unban], r = await confirmBox(`Reinstate ${esc(u.name)}?`, 'They can use goIRL normally again.', 'Reinstate', false, true);
    if (r) { await act(async () => { await deleteDoc(doc(db, 'bans', u.id)); await audit('user_reinstated', 'user', u.id, u.name, r, u.ban); }, `${u.name} reinstated`); userPanel(u.id); } return; }
  if (d.note) { const [ent, id, label] = d.note.split('|'), r = await confirmBox('Add an internal note', 'Saved in the audit log. Only admins see it.', 'Save note', false, true);
    if (r) { await act(() => audit('note', ent, id, label, r), 'Note saved'); (ent === 'user' ? userPanel : planPanel)(id); } return; }
  if (d.pst) { const [id, st] = d.pst.split('|'), p = D.plans.rows.find(x => x.id === id), cancel = st === 'cancelled';
    const r = await confirmBox(cancel ? 'Cancel this plan?' : 'Restore this plan?', cancel ? `“${esc(p.title)}” will show as Cancelled to everyone. ${goingN(p)} people are going; the app can't notify them, so tell them in the plan chat.` : 'It will be open to join again.', cancel ? 'Cancel plan' : 'Restore', cancel, true);
    if (r) { await act(async () => { await updateDoc(doc(db, 'plans', id), { status: st, updatedAt: serverTimestamp() }); await audit(cancel ? 'plan_cancelled' : 'plan_restored', 'plan', id, p.title, r, { status: p.status }, { status: st }); }, cancel ? 'Plan cancelled' : 'Plan restored'); planPanel(id); } return; }
  if (d.pdel) { const p = D.plans.rows.find(x => x.id === d.pdel), r = await confirmBox('Delete this plan for good?', `“${esc(p.title)}” disappears from the app for everyone, including the ${goingN(p)} people going. This can't be undone. To keep a record, cancel it instead.`, 'Delete plan', true, true);
    if (r) { if (await act(async () => { await audit('plan_deleted', 'plan', p.id, p.title, r, { title: p.title, venue: p.venue, date: p.date, going: goingN(p) }); await deleteDoc(doc(db, 'plans', p.id)); }, 'Plan deleted')) closePanel(); } return; }
  if (d.rst) { const [id, st] = d.rst.split('|'), r = D.reports.rows.find(x => x.id === id), note = ($('#rnote') || {}).value || '';
    const reason = st === 'review' ? 'Review started' : await confirmBox(st === 'dismissed' ? 'Dismiss this report?' : 'Resolve this report?', st === 'dismissed' ? 'No action against the content or person.' : 'Mark it handled.', st === 'dismissed' ? 'Dismiss' : 'Resolve', false, true);
    if (reason) { await act(async () => { await updateDoc(doc(db, 'reports', id), { status: st, notes: note.slice(0, 500), ...(st === 'review' ? {} : { resolution: reason, handledAt: serverTimestamp() }) }); await audit('report_' + st, 'report', id, `${r.reason}: ${r.targetName}`, reason); }, 'Report updated'); Q.mod = st; render(); reportPanel(id); } return; }
  if (d.rremove) { const r = D.reports.rows.find(x => x.id === d.rremove), why = await confirmBox(`Remove this ${r.type}?`, `“${esc(r.targetName)}” is deleted from the app for good, and the report is resolved.`, 'Remove', true, true);
    if (why) { await act(async () => { await audit(r.type + '_removed', r.type, r.target, r.targetName, why); await deleteDoc(doc(db, r.type === 'plan' ? 'plans' : 'posts', r.target)); await updateDoc(doc(db, 'reports', r.id), { status: 'resolved', resolution: `${r.type} removed: ${why}`, notes: (($('#rnote') || {}).value || '').slice(0, 500), handledAt: serverTimestamp() }); }, 'Removed and resolved'); reportPanel(r.id); } return; }
  if (d.rban) { const r = D.reports.rows.find(x => x.id === d.rban), u = D.U[r.owner], why = await confirmBox(`Suspend ${esc(u.name)}?`, 'They can browse but can\'t post, host, join, chat or add friends. The report stays open until you resolve it.', 'Suspend', true, 'shown');
    if (why) { await act(async () => { await setDoc(doc(db, 'bans', u.id), { reason: why, by: ME.uid, at: serverTimestamp() }); await audit('user_suspended', 'user', u.id, u.name, `${why} (report ${r.id})`); }, `${u.name} suspended`); reportPanel(r.id); } return; }
  if ('demo' in d) { if (await confirmBox(`Add ${DEMO.length} demo plans?`, 'They appear in the app for everyone with a “Demo” label, at real venues in every state and union territory, over the next two weeks.', 'Add demo plans')) { t.disabled = true; await act(addDemo, 'Demo plans added'); } return; }
  if ('demox' in d) { if (await confirmBox('Remove all demo plans?', 'Every plan marked demo is deleted, including anyone who joined them.', 'Remove', true)) { t.disabled = true; await act(removeDemo, 'Demo plans removed'); } return; }
  if ('bots' in d) { if (await confirmBox('Create or finish the 3 demo accounts?', 'Aarav, Meera and Kabir get profiles, usernames and 3 plans each in Ahmedabad, all marked Demo.', 'Create')) { t.disabled = true; await act(addBots, 'Demo accounts created'); } return; }
  if ('botsx' in d) { if (await confirmBox('Remove the demo accounts?', 'Their profiles, usernames, plans (with anyone who joined) and friendships are deleted.', 'Remove', true)) { t.disabled = true; await act(removeBots, 'Demo accounts removed'); } return; }
  if (d.botacc) { const f = D.friends.rows.find(x => x.id === d.botacc); await act(async () => { await updateDoc(doc(db, 'friends', f.id), { status: 'accepted', since: serverTimestamp() }); await audit('bot_friend_accepted', 'user', f.from, `${(f.names || {})[f.from] || f.from} → ${f.to}`); }, 'Friend request accepted'); return; }
  if (d.botchat) return botChat(d.botchat);
  if ('annoff' in d) { if (await confirmBox('Turn the announcement off?', 'It disappears from everyone\'s Feed.', 'Turn off')) await act(async () => { await setDoc(doc(db, 'config', 'app'), { banner: {} }, { merge: true }); await audit('announcement_off', 'config', 'app', (D.cfg.data.banner || {}).text || ''); }, 'Announcement turned off'); return; }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#modal').hidden) return; closePanel(); } if (e.key === 'Enter' && e.target.matches('tr[tabindex]')) e.target.click(); });
document.addEventListener('submit', async e => {
  if (e.target.id === 'botf') { e.preventDefault(); const f = e.target, id = f.dataset.bplan, p = D.plans.rows.find(x => x.id === id), text = f.t.value.trim().slice(0, 500); if (!text) return;
    const b = writeBatch(db), at = serverTimestamp(), nm = p.name || 'Host';
    b.set(doc(collection(db, 'plans', id, 'msgs')), { uid: p.uid, name: nm, text, at }); b.update(doc(db, 'plans', id), { mc: increment(1), last: { uid: p.uid, name: nm, text: text.slice(0, 80), at } });
    try { await b.commit(); toast('Sent'); await load(); botChat(id); } catch (err) { toast(err.code === 'permission-denied' ? 'Permission denied: publish the latest Firestore rules.' : 'Not sent: ' + (err.code || err.message), 1); } return; }
  if (e.target.id !== 'annf') return; e.preventDefault(); const f = e.target, text = f.text.value.trim(), link = f.link.value.trim();
  if (link && !/^(https:\/\/|#\/)/.test(link)) return toast('Links must start with https:// or #/', 1);
  if (!await confirmBox('Publish to everyone?', 'Everyone sees it at the top of their Feed the next time they open the app.', 'Publish')) return;
  const banner = { id: String(Date.now()), text: text.slice(0, 180), link, linkText: f.linkText.value.trim().slice(0, 30), until: f.until.value || '' };
  await act(async () => { await setDoc(doc(db, 'config', 'app'), { banner }, { merge: true }); await audit('announcement_published', 'config', 'app', banner.text); }, 'Announcement published');
});
let FT; document.addEventListener('input', e => { const t = e.target, d = t.dataset;
  if (d.uf || d.pf) { const box = d.uf ? Q.users : Q.plans, k = d.uf || d.pf; box[k] = t.type === 'checkbox' ? t.checked : t.value; clearTimeout(FT); FT = setTimeout(() => { const pos = t.selectionStart; render.keep = true; render(); const n2 = document.querySelector(`[data-${d.uf ? 'uf' : 'pf'}="${k}"]`); if (n2 && n2.type === 'search') { n2.focus(); n2.setSelectionRange(pos, pos); } }, t.type === 'search' ? 250 : 0); }
  if (t.id === 'aq') { Q.audit = t.value; clearTimeout(FT); FT = setTimeout(() => { render.keep = true; render(); const a = $('#aq'); a.focus(); a.setSelectionRange(a.value.length, a.value.length); }, 250); }
  if (t.closest('#annf')) annPrev();
  if (t.id === 'gsq') gsearch(t.value);
});
document.addEventListener('change', e => { if (e.target.id === 'range') { RANGE = +e.target.value; render(); } else if (e.target.matches('select[data-uf],select[data-pf],input[type=checkbox][data-uf],input[type=checkbox][data-pf]')) e.target.dispatchEvent(new Event('input', { bubbles: true })); });
function annPrev() { const f = $('#annf'), p = $('#apv'); if (!f || !p) return; p.innerHTML = f.text.value.trim() ? `<div class="notice">${esc(f.text.value)}${f.link.value ? ` <u>${esc(f.linkText.value || 'Open')}</u>` : ''}</div>` : '<p class="empty sm">Type a message to preview it.</p>'; }
function gsearch(v) {
  const box = $('#gsr'), q = v.toLowerCase().trim(); if (q.length < 2) { box.hidden = true; return; }
  const us = D.users.filter(u => [u.name, u.username, u.email].join(' ').toLowerCase().includes(q)).slice(0, 5), ps = D.plans.rows.filter(p => [p.title, p.venue, p.area].join(' ').toLowerCase().includes(q)).slice(0, 5), rs = D.reports.rows.filter(r => [r.targetName, r.reason].join(' ').toLowerCase().includes(q)).slice(0, 3);
  box.innerHTML = [...us.map(u => `<a href="#" data-user="${u.id}">${ic('users')}<span>${esc(u.name)}<small>${u.username ? '@' + esc(u.username) : 'User'}</small></span></a>`), ...ps.map(p => `<a href="#" data-plan="${p.id}">${ic('plans')}<span>${esc(p.title)}<small>${esc(p.venue)}</small></span></a>`), ...rs.map(r => `<a href="#" data-report="${r.id}">${ic('moderation')}<span>${esc(r.targetName)}<small>Report · ${esc(r.reason)}</small></span></a>`)].join('') || '<p class="empty sm">No matches</p>';
  box.hidden = false;
}
document.addEventListener('focusout', e => { if (e.target.id === 'gsq') setTimeout(() => { const b = $('#gsr'); if (b) b.hidden = true; }, 200); });

/* ---------- sign-in gate ---------- */
const gate = html => { $('#app').innerHTML = `<div class="gate"><div class="gcard"><div class="brand"><b>goIRL</b><span>Admin</span></div>${html}</div></div>`; };
onAuthStateChanged(auth, async u => {
  if (!u) return gate(`<h1>Admin console</h1><p>Sign in with the admin Google account.</p><button class="btn" id="gin">Sign in with Google</button>`), $('#gin').onclick = () => signInWithPopup(auth, provider).catch(e => { if (/popup/.test(e.code)) signInWithRedirect(auth, provider); else toast(e.code, 1); });
  if (u.email !== ADMIN_EMAIL || !u.emailVerified) return gate(`<h1>No access</h1><p>${esc(u.email)} isn't an administrator. The database refuses admin reads and writes for this account.</p><button class="btn ghost" id="gout">Sign out</button> <a class="btn ghost" href="index.html">Back to the app</a>`), $('#gout').onclick = () => signOut(auth);
  ME = { uid: u.uid, email: u.email, name: u.displayName || u.email, photo: u.photoURL };
  gate('<p><span class="spin"></span>Loading data…</p>'); await load(); render(); annPrev();
});
