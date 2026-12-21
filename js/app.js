/* goIRL: post plans people can join (games, dining, movies, hangouts), share photos and videos, tag each other. */
import { store } from './store.js';

/* ---------- basics ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };
const icon = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;
let cloudP = null;
const getCloud = () => cloudP || (cloudP = import('./cloud.js' + new URL(import.meta.url).search).then(m => m.cloud).catch(e => { cloudP = null; throw e; }));
document.addEventListener('invalid', e => { const f = e.target.form; if (!f || reduce()) return; f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }, true);
const CITIES = ['Ahmedabad', 'Bengaluru', 'Bhopal', 'Bhubaneswar', 'Chandigarh', 'Chennai', 'Coimbatore', 'Dehradun', 'Delhi', 'Goa', 'Gurugram', 'Guwahati', 'Hyderabad', 'Indore', 'Jaipur', 'Kanpur', 'Kochi', 'Kolkata', 'Lucknow', 'Ludhiana', 'Mumbai', 'Mysuru', 'Nagpur', 'Noida', 'Patna', 'Pune', 'Raipur', 'Ranchi', 'Surat', 'Thiruvananthapuram', 'Vadodara', 'Varanasi', 'Visakhapatnam'];

/* ---------- toast & sheet ---------- */
let toastT;
function toast(msg, action) {
  const t = $('#toast'), bad = /could not|couldn|failed|cancel|try again|error/i.test(msg);
  t.innerHTML = `${icon(bad ? 'info' : 'check', 'ti')}<span>${esc(msg)}</span>${action ? `<a href="${action.href}">${esc(action.label)}</a>` : ''}`;
  t.hidden = false; t.classList.remove('in', 'bad'); void t.offsetWidth; t.classList.add('in'); t.classList.toggle('bad', bad);
  clearTimeout(toastT); toastT = setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.hidden = true, 200); }, 3200);
}
let sheetReturn = null;
function sheet(html, label) {
  const s = $('#sheet'); sheetReturn = document.activeElement;
  s.innerHTML = `<div class="sh-back" data-close></div><div class="sh" role="dialog" aria-modal="true" aria-label="${esc(label)}"><div class="sh-grip"></div>${html}</div>`;
  s.hidden = false; document.body.classList.add('locked');
  requestAnimationFrame(() => { s.classList.add('in'); const f = s.querySelector('input,button:not([data-close])'); f && f.focus({ preventScroll: true }); });
}
function closeSheet() {
  const s = $('#sheet'); if (s.hidden) return; s.classList.remove('in'); document.body.classList.remove('locked');
  setTimeout(() => { s.hidden = true; s.innerHTML = ''; }, reduce() ? 0 : 220); sheetReturn && sheetReturn.focus && sheetReturn.focus({ preventScroll: true });
}

/* swipe a sheet down to close it (only when its content is scrolled to the top) */
(() => {
  const S = $('#sheet'); let sh = null, y0 = 0, t0 = 0, dy = 0, drag = false;
  S.addEventListener('touchstart', e => {
    sh = e.target.closest('.sh'); if (!sh || e.target.closest('textarea, .wheel')) { sh = null; return; }
    y0 = e.touches[0].clientY; t0 = e.timeStamp; dy = 0; drag = false;
  }, { passive: true });
  S.addEventListener('touchmove', e => {
    if (!sh) return; dy = e.touches[0].clientY - y0;
    if (!drag) { if (dy > 6 && sh.scrollTop <= 0) { drag = true; sh.style.transition = 'none'; } else if (Math.abs(dy) > 6) { sh = null; return; } else return; }
    e.preventDefault(); sh.style.transform = `translateY(${Math.max(0, dy)}px)`;
  }, { passive: false });
  S.addEventListener('touchend', e => {
    if (!sh || !drag) { sh = null; return; } const el = sh; sh = null; el.style.transition = '';
    if (dy > 110 || (dy > 40 && dy / (e.timeStamp - t0) > .45)) { el.style.transform = ''; closeSheet(); } else el.style.transform = '';
  });
})();


/* ---------- shared pieces ---------- */
const head = (title, back, extra = '') => `<header class="vh${back ? ' has-back' : ''}">${back ? `<button class="ib back" data-back aria-label="Back">${icon('left')}</button>` : ''}<h1>${title}</h1>${extra}</header>`;
const empty = (ic, title, text, cta) => `<div class="empty">${icon(ic)}<h3>${title}</h3><p>${text}</p>${cta || ''}</div>`;
const field = (label, input, hint = '') => `<label class="fld"><span>${label}</span>${input}${hint ? `<small>${hint}</small>` : ''}</label>`;
const avatar = (name, photo, cls = '') => photo ? `<img class="av ${cls}" src="${esc(photo)}" alt="" referrerpolicy="no-referrer" loading="lazy">` : `<span class="av ${cls}">${esc((name || '?')[0].toUpperCase())}</span>`;
const V = {};
/* initials stack for people going (plans only store first names) */
const avs = (names, host, max = 4) => { const l = [...names].sort(([a]) => a === host ? -1 : 0), more = l.length - max;
  return `<span class="avs">${l.slice(0, max).map(([u, n]) => `<i class="${u === host ? 'h' : ''}" title="${esc(n)}">${esc((n || '?')[0].toUpperCase())}</i>`).join('')}${more > 0 ? `<i class="more">+${more}</i>` : ''}${l.length ? '' : '<i class="e"></i>'}</span>`; };
/* cards fade up as they scroll into view (once); instant when the phone asks for less motion */
const RIO = 'IntersectionObserver' in window ? new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); RIO.unobserve(e.target); } }), { rootMargin: '0px 0px -24px 0px' }) : null;
function reveal() { document.querySelectorAll('.rv:not(.seen)').forEach(el => { el.classList.add('seen'); if (!RIO || reduce()) el.classList.add('in'); else RIO.observe(el); }); }
new MutationObserver(() => reveal()).observe(document.getElementById('view'), { childList: true, subtree: true });
/* segmented control with a sliding indicator */
const seg2 = (id, items, cur, attr, pre = '') => `<div class="seg2" id="${id}" role="tablist" style="--n:${items.length};--i:${Math.max(0, items.findIndex(x => x[0] === cur))}">${items.map(([v, l, ic, n]) => `<button type="button" role="tab" aria-selected="${v === cur}" class="${v === cur ? 'on' : ''}" ${attr}="${pre}${v}">${ic ? icon(ic) : ''}<span>${l}</span>${n != null ? `<small>${n}</small>` : ''}</button>`).join('')}<i class="ind" aria-hidden="true"></i></div>`;
function segSet(btn) { const box = btn.closest('.seg2'), bs = [...box.querySelectorAll('button')], i = bs.indexOf(btn); box.style.setProperty('--i', i); bs.forEach((b, k) => { b.classList.toggle('on', k === i); b.setAttribute('aria-selected', k === i); }); }

/* ---------- plans: plans, dining, movies, hangouts — posted by one person, joined by others ---------- */
/* One form for every activity: each only lists its own extra questions here (data, not separate forms).
   who/verb change the wording: Players/playing, People/going. */
const SPORTS = {
  cricket: { label: 'Cricket', fields: [
    { k: 'format', label: 'Ball', opts: ['Tennis ball', 'Leather ball', 'Box cricket', 'Other'] },
    { k: 'match', label: 'Match type', opts: ['Casual match', 'Practice', 'Nets', 'Tournament'] }],
    players: [6, 8, 11, 22], book: 'Ground', dur: [60, 120, 180, 240], venue: 'e.g. Riverfront nets, Paldi' },
  snooker: { label: 'Snooker', fields: [{ k: 'table', label: 'Table', opts: ['Full size', 'Small table', 'Not sure'] }],
    players: [2, 3, 4], book: 'Table', dur: [60, 120], venue: 'e.g. Cue Club, Navrangpura' },
  tt: { label: 'Table tennis', fields: [{ k: 'format', label: 'Format', opts: ['Singles', 'Doubles'], req: true, def: 'Doubles', players: { Singles: [2], Doubles: [4] } }],
    players: [2, 4], book: 'Table', dur: [60, 90, 120], venue: 'e.g. Sports club or society hall' },
  pickleball: { label: 'Pickleball', fields: [{ k: 'format', label: 'Format', opts: ['Singles', 'Doubles'], req: true, def: 'Doubles', players: { Singles: [2], Doubles: [4] } }],
    players: [2, 4], book: 'Court', dur: [60, 90, 120], venue: 'e.g. Pickleball court name' },
  badminton: { label: 'Badminton', fields: [{ k: 'format', label: 'Format', opts: ['Singles', 'Doubles'], req: true, def: 'Doubles', players: { Singles: [2], Doubles: [4] } }],
    players: [2, 4], book: 'Court', dur: [60, 90, 120], venue: 'e.g. Indoor stadium, court 3' },
  running: { label: 'Running', fields: [
    { k: 'dist', label: 'Distance', opts: ['3 km', '5 km', '10 km', 'Half marathon', 'Custom'], custom: 'Distance in km' },
    { k: 'style', label: 'Run type', opts: ['Easy run', 'Training', 'Long run', 'Social run'] },
    { k: 'pace', label: 'Pace range', text: 'e.g. 6:00–6:45 per km' },
    { k: 'target', label: 'Target time', text: 'e.g. 30 min' }],
    players: [5, 10, 20], group: true, dur: [30, 45, 60, 90], venue: 'e.g. Sabarmati Riverfront, east side' },
  basketball: { label: 'Basketball', fields: [{ k: 'format', label: 'Format', opts: ['3v3', '5v5'], req: true, def: '5v5', players: { '3v3': [6], '5v5': [10] } }],
    players: [6, 10], book: 'Court', dur: [60, 90, 120], venue: 'e.g. School or club court' },
  games: { label: 'Games', who: 'People', verb: 'playing', fields: [{ k: 'type', label: 'Type', opts: ['Board games', 'Card games', 'Video games', 'Quiz', 'Other'] }],
    players: [4, 6, 8], dur: [60, 120, 180], venue: 'e.g. Board game café, Satellite' },
  dining: { label: 'Dining', who: 'People', verb: 'going', fields: [{ k: 'type', label: 'Type', opts: ['Café', 'Restaurant', 'Street food', 'Dessert', 'Drinks'] }],
    players: [4, 6, 8], book: 'Table', dur: [60, 90, 120], venue: 'e.g. Café name, Prahlad Nagar' },
  movie: { label: 'Movie', who: 'People', verb: 'going', fields: [{ k: 'film', label: 'Movie', text: 'Which movie?' }, { k: 'lang', label: 'Language', opts: ['Hindi', 'English', 'Gujarati', 'Tamil', 'Telugu', 'Other'] }],
    players: [2, 4, 6], book: 'Tickets', dur: [150, 180], venue: 'e.g. PVR, Acropolis Mall' },
  hangout: { label: 'Hangout', who: 'People', verb: 'going', fields: [], players: [4, 6, 10], dur: [60, 120, 180], venue: 'e.g. Kankaria Lake, gate 3' },
  other: { label: 'Something else', who: 'People', verb: 'going', fields: [{ k: 'what', label: 'What is it', text: 'e.g. Board plans night' }], players: [4, 6, 10], dur: [60, 120, 180], venue: 'Where is it?' },
};
/* the five groups people browse by; Sports and More open a second row of chips */
const CATS = { games: { label: 'Games', icon: 's-games', acts: ['games'] }, dining: { label: 'Dining', icon: 's-dining', acts: ['dining'] }, movies: { label: 'Movies', icon: 's-movie', acts: ['movie'] },
  sports: { label: 'Sports', icon: 's-sports', acts: ['cricket', 'snooker', 'tt', 'pickleball', 'badminton', 'running', 'basketball'] }, more: { label: 'More', icon: 'sparkle', acts: ['hangout', 'other'] } };
const catOf = a => Object.keys(CATS).find(k => CATS[k].acts.includes(a)) || 'more';
const KINDS = { fun: 'Just for fun', contrib: 'Contribution', sponsored: 'Sponsored', tourney: 'Tournament' };
const SKILLS = ['All levels', 'Beginner', 'Intermediate', 'Advanced'];
const PTYPES = { trip: ['Trip', 'route'], meetup: ['Get-together', 'users'], event: ['Event', 'cal'] }; // plans posted before sports
const todayISO = () => { const n = new Date(); return new Date(n - n.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
const addDays = (iso, n) => new Date(Date.parse(iso + 'T00:00:00Z') + n * 864e5).toISOString().slice(0, 10);
const firstName = () => ((ME && ME.name) || 'Player').split(' ')[0].slice(0, 60);
const durTxt = m => m < 60 ? `${m} min` : `${+(m / 60).toFixed(1)} hr`;
const rupee = n => '₹' + Number(n).toLocaleString('en-IN');
let PLANS = null, LINKS = {}, DRAFT = null, ERR = {}, EDIT = null;

function whenTxt(p) {
  const d = new Date(p.date + 'T00:00:00'), t = todayISO();
  const day = p.date === t ? 'Today' : p.date === addDays(t, 1) ? 'Tomorrow' : d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' });
  if (!p.time) return day; const [h, m] = p.time.split(':').map(Number);
  return `${day} · ${(h % 12) || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'am' : 'pm'}`;
}
const fmtLine = p => { const S = SPORTS[p.sport]; if (!S) return ''; const c = p.cfg || {};
  return [...S.fields.map(f => f.custom && c[f.k] === 'Custom' ? (c[f.k + 'X'] ? c[f.k + 'X'] + ' km' : '') : f.text ? (c[f.k] ? `${f.label}: ${c[f.k]}` : '') : c[f.k]), p.skill].filter(Boolean).join(' · '); };
function costLine(p) {
  if (p.kind === 'contrib') return `${rupee(p.cost || 0)} per person (estimate) · pay ${p.pay === 'before' ? 'beforehand' : 'at the venue'}${p.costNote ? ` · ${p.costNote}` : ''}`;
  if (p.kind === 'sponsored') return `${p.cost ? `${rupee(p.cost)} per person still payable` : 'Free to join'}${p.sponsor ? ` · Sponsored by ${p.sponsor}` : ''}`;
  if (p.kind === 'tourney') { const t = todayISO(), dl = p.deadline;
    return [p.fee ? `Entry ${rupee(p.fee)}` : 'Free entry', p.teams === 'teams' ? `Teams of ${p.teamSize}` : 'Individual entry',
      dl ? (dl < t ? 'Registration closed' : dl === t ? 'Registration closes today' : dl === addDays(t, 1) ? 'Registration closes tomorrow' : `Register by ${new Date(dl + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`) : '',
      p.prize ? `Prize: ${p.prize}` : ''].filter(Boolean).join(' · '); }
  if (p.kind === 'fun') return p.cost ? `${rupee(p.cost)} per person for the venue (estimate)` : 'Free';
  return '';
}
/* ---------- the feed: what can I play, where and when, can I join ---------- */
const FF = { q: '', date: '', price: '', kind: '', skill: '', spots: false, saved: false, city: null }; // kept while moving between the feed and a plan
let FSEARCH = false, OFFLINE = false;
const feedCity = () => FF.city ?? ((MEMBER && MEMBER.city) || '');
const startAt = p => new Date(p.date + 'T' + (p.time || '00:00'));
const isDone = p => Date.now() > startAt(p).getTime() + (p.dur || 120) * 60000;
const shortCost = p => p.kind === 'tourney' ? (p.fee ? `Entry ${rupee(p.fee)}` : 'Free entry')
  : p.cost ? `${rupee(p.cost)} each${p.kind === 'sponsored' ? '' : ' (est.)'}` : p.kind === 'sponsored' ? 'Free to join' : 'Free';
const payNow = p => p.kind === 'tourney' ? p.fee || 0 : p.cost || 0;
function joinState(p) {
  const going = p.going || {}, n = Object.keys(going).length, cap = p.cap || 0, mine = ME && p.uid === ME.uid;
  const inIt = ME && ME.uid in going, asked = ME && p.req && ME.uid in p.req, st = p.status || 'open';
  const regShut = p.kind === 'tourney' && p.deadline && p.deadline < todayISO();
  const s = st === 'cancelled' ? 'cancelled' : isDone(p) ? 'done' : mine ? 'host' : inIt ? 'in' : asked ? 'asked'
    : st === 'closed' || regShut ? 'closed' : cap && n >= cap ? 'full' : p.mode === 'approval' ? 'req' : 'join';
  return { s, n, cap, left: cap ? cap - n : null, mine, inIt, asked };
}
function joinBtn(p, j, big) {
  const c = 'btn' + (big ? '' : ' sm');
  return { join: `<button class="${c}" data-pjoin="${p.id}">Join</button>`, req: `<button class="${c}" data-preq="${p.id}">${big ? 'Request to join' : 'Request'}</button>`,
    in: `<button class="${c} pin" data-pleave="${p.id}" aria-pressed="true">${icon('check')}Going</button>`,
    asked: `<button class="${c} ghost" data-pleave="${p.id}" aria-pressed="true">${big ? 'Requested' : 'Asked'}</button>`,
    host: `<button class="${c} ghost" data-pmanage="${p.id}">${big ? icon('users') : ''}Manage</button>`,
    full: `<button class="${c}" disabled>Full</button>`, closed: '<span class="gc-st">Joining closed</span>',
    cancelled: '<span class="gc-st bad">Cancelled</span>', done: '<span class="gc-st">Completed</span>' }[j.s];
}
const gameSaveBtn = id => { const on = store.isGame(id); return `<button class="gsave${on ? ' on' : ''}" data-gsave="${id}" aria-pressed="${on}" aria-label="${on ? 'Remove from saved plans' : 'Save this plan'}">${icon('bookmark', on ? 'fill' : '')}</button>`; };
/* cover: the host's own photo, else a photo someone posted from this plan, else an illustration (never made-up photos) */
function planCover(p) {
  if (p._img) return p._img;
  if (p.cover) return cld(p.cover, 'w_900,h_520,c_fill,f_auto,q_auto');
  const post = (POSTS || []).find(x => x.planId === p.id && (x.media || []).some(m => m.type === 'image')), m = post && post.media.find(x => x.type === 'image');
  return m ? cld(m.url, 'w_900,h_520,c_fill,f_auto,q_auto') : '';
}
const dateBlock = p => { const d = new Date(p.date + 'T00:00:00'); return `<span class="db"><small>${d.toLocaleDateString('en-IN', { month: 'short' })}</small><b>${d.getDate()}</b></span>`; };
/* illustrated cover when there's no photo: a soft drawing of the court, table or scene for the activity (never a made-up photo) */
const COURT = {
  basketball: '<rect x="20" y="22" width="280" height="150" rx="6"/><line x1="160" y1="22" x2="160" y2="172"/><circle cx="160" cy="97" r="26"/><rect x="20" y="67" width="56" height="60"/><path d="M76 67a30 30 0 0 1 0 60"/><rect x="244" y="67" width="56" height="60"/><path d="M244 67a30 30 0 0 0 0 60"/>',
  badminton: '<rect x="40" y="22" width="240" height="150" rx="4"/><line x1="160" y1="22" x2="160" y2="172"/><line x1="40" y1="40" x2="280" y2="40"/><line x1="40" y1="154" x2="280" y2="154"/><line x1="120" y1="22" x2="120" y2="172"/><line x1="200" y1="22" x2="200" y2="172"/><line x1="40" y1="97" x2="120" y2="97"/><line x1="200" y1="97" x2="280" y2="97"/>',
  tt: '<rect x="50" y="36" width="220" height="122" rx="6"/><line x1="160" y1="30" x2="160" y2="164"/><line x1="50" y1="97" x2="270" y2="97"/><circle cx="232" cy="62" r="5"/>',
  pickleball: '<rect x="40" y="22" width="240" height="150" rx="4"/><line x1="160" y1="22" x2="160" y2="172"/><line x1="130" y1="22" x2="130" y2="172"/><line x1="190" y1="22" x2="190" y2="172"/><line x1="40" y1="97" x2="130" y2="97"/><line x1="190" y1="97" x2="280" y2="97"/>',
  cricket: '<ellipse cx="160" cy="97" rx="150" ry="84"/><ellipse cx="160" cy="97" rx="80" ry="44"/><rect x="144" y="52" width="32" height="90" rx="2"/><line x1="138" y1="62" x2="182" y2="62"/><line x1="138" y1="132" x2="182" y2="132"/>',
  running: '<rect x="20" y="22" width="280" height="150" rx="75"/><rect x="40" y="42" width="240" height="110" rx="55"/><rect x="60" y="62" width="200" height="70" rx="35"/><line x1="160" y1="22" x2="160" y2="62"/>',
  snooker: '<rect x="30" y="30" width="260" height="134" rx="12"/><circle cx="34" cy="34" r="7"/><circle cx="286" cy="34" r="7"/><circle cx="34" cy="160" r="7"/><circle cx="286" cy="160" r="7"/><circle cx="160" cy="30" r="6"/><circle cx="160" cy="164" r="6"/><circle cx="214" cy="97" r="5"/><circle cx="224" cy="91" r="5"/><circle cx="224" cy="103" r="5"/><circle cx="234" cy="85" r="5"/><circle cx="234" cy="97" r="5"/><circle cx="234" cy="109" r="5"/><circle cx="96" cy="97" r="5"/>',
  dining: '<circle cx="70" cy="70" r="34"/><circle cx="70" cy="70" r="22"/><circle cx="190" cy="130" r="40"/><circle cx="190" cy="130" r="26"/><circle cx="270" cy="50" r="24"/><circle cx="270" cy="50" r="14"/><path d="M118 40v40M128 40v40M123 80v40"/>',
  movie: '<rect x="10" y="40" width="300" height="46"/><rect x="10" y="112" width="300" height="46"/>' + [...Array(12)].map((_, i) => `<rect x="${18 + i * 25}" y="46" width="12" height="8"/><rect x="${18 + i * 25}" y="144" width="12" height="8"/>`).join(''),
  games: '<rect x="40" y="40" width="54" height="54" rx="10"/><circle cx="56" cy="56" r="3"/><circle cx="67" cy="67" r="3"/><circle cx="78" cy="78" r="3"/><rect x="150" y="96" width="54" height="54" rx="10" transform="rotate(14 177 123)"/><circle cx="166" cy="112" r="3"/><circle cx="188" cy="134" r="3"/><circle cx="166" cy="134" r="3"/><circle cx="188" cy="112" r="3"/><path d="M230 40h40v40h-40zM250 30v60M220 60h60"/>',
  hangout: '<path d="M0 40q80 50 160 10t160 20"/>' + [20, 60, 100, 140, 180, 220, 260, 300].map((x, i) => `<circle cx="${x}" cy="${[48, 62, 66, 54, 44, 52, 62, 66][i]}" r="5"/>`).join('') + '<path d="M40 172l40-60 40 60M200 172l50-80 50 80"/>',
};
COURT.other = COURT.hangout;
const coverArt = p => { const c = catOf(p.sport), warm = c === 'dining' || c === 'more';
  return `<svg class="pc-ill" viewBox="0 0 320 194" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><g fill="none" stroke="${warm ? 'rgba(240,168,120,.22)' : 'rgba(182,243,74,.18)'}" stroke-width="1.6">${COURT[p.sport] || COURT.hangout}</g>
    <svg x="196" y="40" width="112" height="112" viewBox="0 0 24 24" class="pc-big"><use href="#i-s-${p.sport}"/></svg></svg>`; };
/* distance: only when the plan has a map point and you've shared your location */
let MYPOS = null; try { MYPOS = JSON.parse(localStorage.getItem('goirl.pos')); } catch {}
const km = p => { if (!MYPOS || p.lat == null) return ''; const r = x => x * Math.PI / 180, a = Math.sin(r(p.lat - MYPOS.lat) / 2) ** 2 + Math.cos(r(MYPOS.lat)) * Math.cos(r(p.lat)) * Math.sin(r(p.lng - MYPOS.lng) / 2) ** 2, d = 12742 * Math.asin(Math.sqrt(a));
  return d < 1 ? `${Math.max(50, Math.round(d * 20) * 50)} m away` : `${d < 10 ? d.toFixed(1) : Math.round(d)} km away`; };
function planCard(p, preview) {
  const S = SPORTS[p.sport], j = joinState(p), c = catOf(p.sport), names = Object.entries(p.going || {}), cov = planCover(p), [day, time] = whenTxt(p).split(' · '), fl = fmtLine({ ...p, skill: '' });
  const solo = p.demo && !String(p.uid).startsWith('bot_'), host = solo ? {} : PEOPLE[p.uid] || {}, hn = preview ? (ME && ME.name) || p.name : solo ? 'goIRL demo' : host.name || p.name || 'Someone';
  const sub = [p.area || p.city, p.createdAt ? ago(tms(p.createdAt)) : preview ? 'just now' : ''].filter(Boolean).map(esc).join(' · ');
  const left = j.cap && ['join', 'req', 'full'].includes(j.s) ? `<span class="pc-left${j.left > 0 && j.left <= 2 ? ' hot' : ''}">${j.left > 0 ? `${j.left <= 2 ? icon('flame') : ''}${j.left} spot${j.left === 1 ? '' : 's'} left` : 'Full'}</span>` : '';
  const more = names.length - 4;
  return `<article class="pc rv${j.s === 'cancelled' || j.s === 'done' ? ' dim' : ''}${preview ? ' pv' : ''}" id="pl-${p.id || 'preview'}">
    ${preview ? '' : `<a class="gc-a" href="#/plan/${p.id}" aria-label="${esc(p.title)}: ${esc(whenTxt(p))}, ${esc(p.venue)}"></a>`}
    <header class="pc-h">${preview ? avatar(hn, ME && ME.photo, 'md') : `<a class="pc-hav" href="#/u/${p.uid}" aria-label="${esc(hn)}'s profile">${avatar(hn, host.photo, 'md')}</a>`}<span class="pc-hn"><b>${esc(hn)}${p.demo ? '<i class="demo">Demo</i>' : ''}</b><small>${sub}</small></span></header>
    <div class="pc-m c-${c} ph">${cov ? `<img src="${esc(cov)}" alt="" loading="lazy">` : coverArt(p)}
      <span class="pc-cat">${icon('s-' + p.sport)}${esc(S.label)}${fl ? ` · ${esc(fl)}` : ''}</span></div>
    <div class="pc-b">
      <h3>${esc(p.title)}</h3>
      <ul class="pc-meta">
        <li>${icon('clock')}<span>${esc(day)}${time ? ' · ' + esc(time) : ''}</span></li>
        <li>${icon('pin')}<span class="tr">${esc(p.venue)}${p.area ? ', ' + esc(p.area) : ''}</span>${km(p) ? `<em>${esc(km(p))}</em>` : ''}</li>
        <li>${icon('ticket')}<span>${esc(payNow(p) ? shortCost(p) : 'Free')}</span>${left}</li>
      </ul>
      <div class="pc-g">${avs(names, p.uid)}<span>${fgo(names) || (!j.n ? 'Be the first to join' : more > 0 ? `+${more} other${more === 1 ? '' : 's'}` : `${j.n}${j.cap ? '/' + j.cap : ''} going`)}</span>
        ${preview ? `<span class="btn sm" aria-hidden="true">${p.mode === 'approval' ? 'Request' : 'Join'}</span>` : joinBtn(p, j)}</div>
      ${preview ? '' : `<div class="pc-f"><a class="ib cm" href="#/chat/${p.id}" aria-label="Chat about this plan${p.mc ? ', ' + p.mc + ' messages' : ''}">${icon('chat')}${p.mc ? `<span>${p.mc}</span>` : ''}</a><button class="ib" data-pshare="${p.id}" aria-label="Share">${icon('share')}</button>${gameSaveBtn(p.id)}</div>`}
    </div></article>`;
}
/* one-line summary card: Your plans, map pop-up */
function planRow(p) {
  const j = joinState(p), c = catOf(p.sport), cov = planCover(p), [day, time] = whenTxt(p).split(' · ');
  const tag = { host: 'Hosting', in: 'Going', asked: 'Requested', cancelled: 'Cancelled', done: 'Done' }[j.s];
  return `<a class="pm3" href="#/plan/${p.id}">${cov ? `<img class="pm3-i" src="${esc(cov)}" alt="" loading="lazy">` : `<span class="pm3-i c-${c}">${icon('s-' + p.sport)}</span>`}
    <span class="pm3-b"><b>${esc(p.title)}</b><small>${esc(day)}${time ? ' · ' + esc(time) : ''}</small></span>
    <span class="pm3-r">${tag ? `<em>${tag}</em>` : ''}<small>${j.n}${j.cap ? '/' + j.cap : ''} going</small></span></a>`;
}
/* compact card: rails, profile plans */
function planMini(p) {
  const j = joinState(p), c = catOf(p.sport), cov = planCover(p), [day, time] = whenTxt(p).split(' · ');
  return `<a class="pm2 rv${j.s === 'cancelled' ? ' dim' : ''}" href="#/plan/${p.id}">${cov ? `<img class="pm2-i" src="${esc(cov)}" alt="" loading="lazy">` : `<span class="pm2-i c-${c}">${icon('s-' + p.sport)}</span>`}
    <span class="pm2-b"><small class="pm2-k">${esc(SPORTS[p.sport].label)}${j.s === 'host' ? ' · Hosting' : j.s === 'in' ? ' · Going' : j.s === 'asked' ? ' · Requested' : j.s === 'cancelled' ? ' · Cancelled' : ''}</small><b>${esc(p.title)}</b>
      <small>${esc(day)}${time ? ' · ' + esc(time) : ''}</small><span class="pm2-f">${avs(Object.entries(p.going || {}), p.uid, 3)}<em>${j.n}${j.cap ? '/' + j.cap : ''} going</em></span></span></a>`;
}
/* filtering */
const weekend = () => { const t = new Date(todayISO() + 'T00:00:00'), d = t.getDay(), sat = d === 0 ? -1 : 6 - d; return [addDays(todayISO(), Math.max(sat, 0)), addDays(todayISO(), sat + 1)]; };
function matches(p, skip) {
  const s = parse().q.get('s'), cg = parse().q.get('c'), t = todayISO(), q = FF.q.toLowerCase().trim(), city = feedCity().toLowerCase();
  if (s && p.sport !== s) return false;
  if (cg && CATS[cg] && !CATS[cg].acts.includes(p.sport)) return false;
  if (q && ![p.title, p.venue, p.area, p.name, SPORTS[p.sport].label, fmtLine(p)].join(' ').toLowerCase().includes(q)) return false;
  if (city && skip !== 'city' && !`${p.area || ''} ${p.venue} ${p.area ? '' : p.city || ''}`.toLowerCase().includes(city)) return false;
  if (FF.date === 'today' && p.date !== t) return false;
  if (FF.date === 'tomorrow' && p.date !== addDays(t, 1)) return false;
  if (FF.date === 'weekend') { const [a, b] = weekend(); if (p.date < a || p.date > b) return false; }
  if (FF.date === 'week' && p.date > addDays(t, 6)) return false;
  if (FF.price === 'free' && payNow(p)) return false;
  if (FF.price === 'paid' && !payNow(p)) return false;
  if (FF.kind && p.kind !== FF.kind) return false;
  if (FF.skill && ![FF.skill, 'All levels'].includes(p.skill)) return false;
  if (FF.spots && !['join', 'req'].includes(joinState(p).s)) return false;
  if (FF.saved && !store.isGame(p.id)) return false;
  return true;
}
const activeCount = () => ['date', 'price', 'kind', 'skill'].filter(k => FF[k]).length + (FF.spots ? 1 : 0) + (FF.saved ? 1 : 0);
const visible = p => SPORTS[p.sport] && (p.status !== 'cancelled' || (ME && (p.uid === ME.uid || ME.uid in (p.going || {}))));
const feedArt = () => `<div class="fart" aria-hidden="true">${['s-badminton', 's-cricket', 's-running', 's-basketball', 's-tt'].map((k, i) => `<span class="b${i}">${icon(k)}</span>`).join('')}</div>`;
function feedList() {
  if (PLANS === null) return '<div class="pc sk"><i></i><i></i><i></i></div>'.repeat(2);
  if (PLANS === false) return emptyX('info', 'Plans could not load', 'Check your connection and try again.', '<button class="btn" data-preload>Try again</button>');
  const all = PLANS.filter(visible), list = all.filter(p => matches(p));
  const mine = list.filter(p => ME && ((p.uid === ME.uid && !p.demo) || ME.uid in (p.going || {}) || (p.req && ME.uid in p.req))); /* demo plans the admin seeded aren't "yours" */
  const rest = list.filter(p => !mine.includes(p) && !isDone(p) && p.status !== 'cancelled'), city = feedCity();
  const filtered = FF.q || activeCount() || parse().q.get('s') || parse().q.get('c');
  if (!list.length) {
    const elsewhere = city && all.filter(p => matches(p, 'city')).length;
    return !all.length ? emptyX('art', 'Nothing nearby yet', 'Start a game, a dinner or a movie night. People nearby can join in one tap.', hostCta)
      : emptyX('search', 'Nothing matches', elsewhere ? `${elsewhere} plan${elsewhere === 1 ? '' : 's'} in other cities match.` : 'Nobody has posted this yet. Be the first.',
        `${hostCta}${elsewhere ? '<button class="btn ghost" data-fcity="">Show all cities</button>' : ''}${filtered ? '<button class="btn ghost" data-freset>Clear filters</button>' : ''}`);
  }
  return `${OFFLINE ? `<p class="offl">${icon('info')}You're offline. Showing plans from your last visit.</p>` : ''}
    <section class="sec"><h2 class="sec-h">Happening nearby${rest.length ? `<span>${rest.length} plan${rest.length === 1 ? '' : 's'} nearby</span>` : ''}</h2>
    ${mixed(rest) || `<div class="fcta">${icon('sparkle')}<p>No other plans nearby right now.</p>${hostCta}</div>`}</section>
`;
}
/* posts from other people, filtered like the plans (city, category), one after every two plans */
function feedPosts() {
  const cg = parse().q.get('c'), sp = parse().q.get('s'), city = feedCity().toLowerCase();
  return (POSTS || []).filter(p => ME && p.uid !== ME.uid && (!sp || p.act === sp) && (!cg || (p.act && catOf(p.act) === cg)) && (!city || !p.city || p.city.toLowerCase().includes(city))).slice(0, 20);
}
function mixed(plans) {
  const posts = feedPosts(), out = []; let k = 0;
  plans.forEach((p, i) => { out.push(planCard(p)); if (i % 2 === 1 && k < posts.length) out.push(postCard(posts[k++])); });
  while (k < posts.length && k < 6) out.push(postCard(posts[k++]));
  return out.join('');
}
const hostCta = `<button class="btn" data-newplan>${icon('plus')}Host the first plan nearby</button>`;
/* every upcoming plan you host, are going to or asked to join (ignores the city and category filters) */
const myPlansAll = () => ME ? (PLANS || []).filter(visible).filter(p => !isDone(p) && ((p.uid === ME.uid && (!p.demo || ME.bot)) || ME.uid in (p.going || {}) || (p.req && ME.uid in p.req)))
  .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time)) : [];
/* empty states: a small illustration, one line of help, the next step */
const emptyX = (ic, title, text, cta = '') => `<div class="fempty">${ic === 'art' ? feedArt() : `<span class="fe-ic">${icon(ic)}</span>`}<h3>${title}</h3><p>${text}</p>${cta ? `<div class="fe-a">${cta}</div>` : ''}</div>`;
const FLBL = { date: { today: 'Today', tomorrow: 'Tomorrow', weekend: 'This weekend', week: 'Next 7 days' }, price: { free: 'Free', paid: 'Paid' }, kind: KINDS, skill: { Beginner: 'Beginner-friendly', Intermediate: 'Intermediate', Advanced: 'Advanced' } };
const activeLine = () => { const on = [...['date', 'price', 'kind', 'skill'].filter(k => FF[k]).map(k => [k, FLBL[k][FF[k]] || FF[k]]), ...(FF.spots ? [['spots', 'Spots left']] : []), ...(FF.saved ? [['saved', 'Saved']] : []), ...(FF.q ? [['q', `“${FF.q}”`]] : [])];
  return on.length ? `<div class="fact">${on.map(([k, l]) => `<button class="achip" data-ffx="${k}" aria-label="Remove filter ${esc(l)}">${esc(l)}${icon('x')}</button>`).join('')}<button class="lnk" data-freset>Clear all</button></div>` : ''; };
function refreshFeed() {
  const l = $('#feedL'); if (!l) return; l.innerHTML = feedList();
  const a = $('#factive'); if (a) a.innerHTML = activeLine();
  const b = $('#fbadge'), n = myPlansAll().length; if (b) { b.textContent = n; b.hidden = !n; }
  const c = $('#cityL'); if (c) c.textContent = feedCity() || 'All cities';
  bellDot();
}
const catTiles = (base, c) => `<nav class="ctiles" aria-label="Categories">${[['', 'All', 'grid'], ...Object.entries(CATS).map(([k, x]) => [k, x.label, x.icon])].map(([k, l, ic]) =>
  `<a class="ctile${(c || '') === k ? ' on' : ''}" href="#/${base}${k ? '?c=' + k : ''}" ${(c || '') === k ? 'aria-current="true"' : ''}><span class="ct-i">${icon(ic)}</span><span>${l}</span></a>`).join('')}</nav>`;
const subChips = (c, s) => CATS[c] && CATS[c].acts.length > 1 ? `<div class="chips subc">${[['', 'All ' + CATS[c].label.toLowerCase()], ...CATS[c].acts.map(k => [k, SPORTS[k].label])].map(([k, l]) => `<a class="chip sm${(s || '') === k ? ' on' : ''}" href="#/feed?c=${c}${k ? '&s=' + k : ''}">${k ? icon('s-' + k) : ''}${l}</a>`).join('')}</div>` : '';
const bellBtn = () => `<button class="ib sq${hasNews() ? ' dot' : ''}" data-bell aria-label="Activity">${icon('bell')}</button>`;
V.feed = q => { const c = q.get('c'), s = q.get('s'), open = FSEARCH;
  const nm = myPlansAll().length;
  return `<header class="thead fh3${open ? ' srch' : ''}" id="fhead"><div class="th-t"><h1>Feed</h1><button class="cityb" data-fcitysheet>${icon('pin')}<span id="cityL">${esc(feedCity() || 'All cities')}</span>${icon('down')}</button></div>
      <div class="tbtns"><button class="ib sq" data-fsearch aria-label="Search people">${icon('search')}</button><button class="ib sq fbtn" data-myplans aria-label="Your plans">${icon('cal')}<b id="fbadge" ${nm ? '' : 'hidden'}>${nm}</b></button>${bellBtn()}</div>
      <label class="hsearch">${icon('search')}<input type="search" id="fq" placeholder="Search people by name or @username" aria-label="Search people" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search"><button type="button" class="ib sm" data-fsearchx aria-label="Close search">${icon('x')}</button></label></header>
    <div id="fsr" class="fsr" ${open ? '' : 'hidden'} aria-live="polite"></div>${noticeBar()}${catTiles('feed', c)}${subChips(c, s)}
    <div id="factive">${activeLine()}</div>
    <div class="plans" id="feedL" aria-live="polite">${feedList()}</div>`; };
/* live plans: one listener for the whole app, so counts and "who's going" change on every screen as people join */
let UNSUB = null, WAIT = [], JUSTIN = {};
function watchPlans() {
  if (UNSUB || !ME) return;
  UNSUB = 1;
  getCloud().then(c => {
    UNSUB = c.watchPlans(todayISO(), list => {
      const before = Object.fromEntries((PLANS || []).map(p => [p.id, p.going || {}]));
      PLANS = list.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || ''))); OFFLINE = false;
      PLANS.forEach(p => { if (!before[p.id]) return; Object.keys(p.going || {}).forEach(u => { if (!(u in before[p.id])) JUSTIN[p.id + '|' + u] = Date.now(); }); });
      try { localStorage.setItem('goirl.plans', JSON.stringify(PLANS)); } catch {}
      const need = PLANS.filter(p => (ME.uid in (p.going || {}) || p.uid === ME.uid) && !(p.id in LINKS));
      Promise.all(need.map(p => c.planLink(p.id).then(l => { LINKS[p.id] = l; }, () => { LINKS[p.id] = ''; }))).then(() => need.length && onLive());
      WAIT.splice(0).forEach(f => f()); onLive(); loadHosts();
    }, () => {
      let cached = null; try { cached = JSON.parse(localStorage.getItem('goirl.plans')); } catch {}
      if (!PLANS) { PLANS = cached ? cached.filter(p => p.date >= todayISO()) : false; OFFLINE = !!cached; }
      UNSUB = null; WAIT.splice(0).forEach(f => f()); onLive();
    });
  }).catch(() => { UNSUB = null; if (!PLANS) PLANS = false; WAIT.splice(0).forEach(f => f()); onLive(); });
}
/* host names and photos for the cards, fetched once per person */
const HOSTQ = new Set();
function loadHosts() {
  const need = [...new Set((PLANS || []).map(p => p.uid))].filter(u => u && !PEOPLE[u] && !HOSTQ.has(u)).slice(0, 30); if (!need.length) return;
  need.forEach(u => HOSTQ.add(u));
  getCloud().then(c => Promise.all(need.map(u => c.person(u).then(x => { if (x) PEOPLE[u] = x; }, () => {})))).then(() => { if (parse().name === 'feed') refreshFeed(); });
}
const stopPlans = () => { if (typeof UNSUB === 'function') UNSUB(); UNSUB = null; PLANS = null; };
const loadPlans = () => new Promise(res => { if (PLANS !== null && UNSUB) return res(); WAIT.push(res); watchPlans(); });
function onLive() {
  const r = parse();
  if (r.name === 'feed') refreshFeed();
  if (r.name === 'plan') refreshPlan(r.id);
  if (r.name === 'profile' || r.name === 'u') refreshMine();
  if (r.name === 'map') drawMap();
  if (r.name === 'chats') { const l = $('#chatL'); if (l) l.innerHTML = chatList(); }
  bellDot(); chatDot();
  const m = $('#sheet [data-mgr]'); if (m) { const p = findPlan(m.dataset.mgr); if (p) m.innerHTML = manageHTML(p); }
}
V.feed.after = () => loadPlans();
/* the phone can't show some photos (HEIC from Samsung or iPhone cameras): upload it now and preview Cloudinary's converted copy */
document.addEventListener('error', e => {
  const im = e.target; if (!im.matches || !im.matches('img[data-cmi]') || !COMP) return; const f = COMP.files[+im.dataset.cmi]; if (!f || f.conv) return;
  f.conv = true; f.up = getCloud().then(c => c.upload(f.file)); compDraw();
  f.up.then(r => { f.prev = cld(r.url, 'w_600,h_600,c_fill,f_jpg,q_auto'); compDraw(); }, () => { f.up = null; f.conv = false; const x = $('#cerr'); if (x) { x.textContent = "This photo can't be previewed or uploaded. Try a JPEG, or turn off High efficiency pictures in the camera settings."; x.hidden = false; } });
}, true);
/* themed replacement for confirm(): resolves true on OK */
function ask(msg, ok = 'OK') {
  return new Promise(res => {
    const d = document.createElement('div'); d.className = 'dlg'; d.setAttribute('role', 'alertdialog'); d.setAttribute('aria-modal', 'true');
    const bad = /delete|remove|leave|cancel/i.test(ok);
    d.innerHTML = `<div class="dlg-b"><p></p><div class="dlg-a"><button type="button" class="btn ghost" data-no>Not now</button><button type="button" class="btn ${bad ? 'danger' : 'primary'}" data-yes>${ok}</button></div></div>`;
    d.querySelector('p').textContent = msg;
    const done = v => { d.classList.remove('on'); setTimeout(() => d.remove(), 180); document.removeEventListener('keydown', k); res(v); };
    const k = e => { if (e.key === 'Escape') done(false); };
    d.addEventListener('click', e => { e.stopPropagation(); if (e.target === d || e.target.closest('[data-no]')) done(false); else if (e.target.closest('[data-yes]')) done(true); });
    document.addEventListener('keydown', k); document.body.append(d); requestAnimationFrame(() => d.classList.add('on')); d.querySelector('[data-yes]').focus();
  });
}
let FQT; document.addEventListener('input', e => { if (e.target.id !== 'fq') return; clearTimeout(FQT); FQT = setTimeout(() => frSearch(e.target.value, '#fsr'), 220); });
document.addEventListener('change', e => { if (!e.target.matches('[data-ffspots],[data-ffsaved]')) return; FF[e.target.matches('[data-ffspots]') ? 'spots' : 'saved'] = e.target.checked; refreshFeed(); const b = $('#sheet [data-close].btn:not(.ghost)'); if (b) { const n = PLANS.filter(visible).filter(p => matches(p) && !isDone(p)).length; b.textContent = `Show ${n} plan${n === 1 ? '' : 's'}`; } });
function filterSheet() {
  const g = (k, opts) => `<div class="chips flat">${opts.map(([v, l]) => `<button type="button" class="chip${FF[k] === v ? ' on' : ''}" data-ff="${k}|${v}" aria-pressed="${FF[k] === v}">${l}</button>`).join('')}</div>`;
  const count = PLANS ? PLANS.filter(visible).filter(p => matches(p) && !isDone(p)).length : 0;
  return `<h2 class="serif">Filters</h2>
    <div class="fgrp"><h3>When</h3>${g('date', [['', 'Any day'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'This weekend'], ['week', 'Next 7 days']])}</div>
    <div class="fgrp"><h3>Price</h3>${g('price', [['', 'Any'], ['free', 'Free only'], ['paid', 'Paid']])}</div>
    <div class="fgrp"><h3>Plan type</h3>${g('kind', [['', 'Any'], ...Object.entries(KINDS)])}</div>
    <div class="fgrp"><h3>Skill level</h3>${g('skill', [['', 'Any'], ['Beginner', 'Beginner-friendly'], ['Intermediate', 'Intermediate'], ['Advanced', 'Advanced']])}<small>Plans open to all levels always show.</small></div>
    <label class="tick"><input type="checkbox" data-ffspots ${FF.spots ? 'checked' : ''}><span>Only plans I can still join</span></label>
    <label class="tick"><input type="checkbox" data-ffsaved ${FF.saved ? 'checked' : ''}><span>Only plans I saved</span></label>
    <div class="pf-acts"><button class="btn ghost" data-freset>Reset</button><button class="btn" data-close>Show ${count} plan${count === 1 ? '' : 's'}</button></div>`;
}
function citySheet() {
  const mc = MEMBER && MEMBER.city, used = [...new Set((PLANS || []).filter(visible).map(p => p.area).filter(Boolean))].slice(0, 12);
  const opts = [...new Set([mc, ...used].filter(Boolean))];
  return `<h2 class="serif">Where are you?</h2><p class="pf-sub">Plans are matched by the area the host typed.</p>
    <button class="btn ghost wide" data-locate>${icon('locate')}${MYPOS ? 'Update my location for distances' : 'Use my location to show distances'}</button>
    <div class="chips flat"><button class="chip${!feedCity() ? ' on' : ''}" data-fcity="">All cities</button>${opts.map(c => `<button class="chip${feedCity() === c ? ' on' : ''}" data-fcity="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <form class="pform" data-fcityf>${field('Another city or area', '<input name="city" maxlength="60" placeholder="e.g. Pune" data-suggest="cities" autocomplete="off"><div class="sugg" hidden></div>')}<button class="btn" type="submit">Show plans there</button></form>`;
}
/* ---------- admin only: act as a demo account (the rules let the admin write as bot_ ids, nobody else) ---------- */
let REAL = null, ACTING = null, REAL_MEMBER = null;
const BOTIDS = ['bot_aarav', 'bot_meera', 'bot_kabir'];
function actBtn() {
  let b = $('#actas'); if (!REAL || !REAL.admin) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('button'); b.id = 'actas'; b.dataset.actas = ''; document.body.append(b); }
  b.innerHTML = `${avatar(ME.name, ME.photo)}<span>${ACTING ? esc(ME.name.split(' ')[0]) : 'You'}</span>${icon('down')}`; b.setAttribute('aria-label', `Acting as ${ME.name}. Switch account`); b.classList.toggle('on', !!ACTING);
}
async function actSheet() {
  const c = await getCloud(); await Promise.all(BOTIDS.filter(u => !PEOPLE[u]).map(u => c.person(u).then(p => { if (p) PEOPLE[u] = p; }).catch(() => {})));
  const row = (uid, name, photo, sub) => `<button class="pnew-o${ME.uid === uid ? ' cur' : ''}" data-actto="${uid}"><span>${avatar(name, photo)}</span><b>${esc(name)}${ME.uid === uid ? ' · now' : ''}</b><small>${sub}</small></button>`;
  const bots = BOTIDS.filter(u => PEOPLE[u]);
  sheet(`<h2 class="serif">Act as</h2><p class="pf-sub">Only you see this. Everything you do while switched (host, join, post, chat, add friends) is done as that account.</p><div class="pnew">
    ${row(REAL.uid, REAL.name || 'You', REAL.photo, 'Your own account')}${bots.map(u => row(u, PEOPLE[u].name, PEOPLE[u].photo, '@' + esc(PEOPLE[u].username || '') + ' · Demo account')).join('')}</div>
    ${bots.length ? '' : '<p class="fine">No demo accounts yet. Create them in the admin console → Content & Discovery.</p>'}`, 'Act as');
}
async function actAs(uid, quiet) {
  closeSheet(); if (!REAL || !REAL.admin) return;
  if (uid === REAL.uid || !BOTIDS.includes(uid)) { if (ACTING) MEMBER = REAL_MEMBER; ACTING = null; ME = REAL; }
  else { let p = PEOPLE[uid]; if (!p) { try { p = PEOPLE[uid] = await (await getCloud()).person(uid); } catch {} }
    if (!p) { if (!quiet) toast('Create the demo accounts in the admin console first.'); return; }
    if (!ACTING) REAL_MEMBER = MEMBER;
    ACTING = { uid, by: REAL.uid, name: p.name, photo: p.photo, email: '', admin: false, bot: true }; ME = ACTING; MEMBER = { city: p.city || '', profileDone: true, interests: [] }; }
  try { sessionStorage.setItem('goirl.as', ACTING ? uid : ''); } catch {}
  if (typeof FUNSUB === 'function') FUNSUB(); FUNSUB = null; FR = null; HIST = null; NEWS_TAGGED = null; BAN = null; JUSTIN = {};
  Object.keys(UP).forEach(k => delete UP[k]); stopPosts(); watchPosts(); watchFriends(); loadNews(); actBtn(); render(true);
  if (!quiet) toast(ACTING ? `You're now ${ME.name}` : 'Back to your own account');
}
/* ---------- reports, suspension notice, admin announcement ---------- */
let BAN = null, CONFIG = {};
async function loadNotices() {
  try { const c = await getCloud(); [BAN, CONFIG] = await Promise.all([c.myBan(ME.uid).catch(() => null), c.appConfig().catch(() => ({}))]); } catch { return; }
  if (parse().name === 'feed' && (BAN || CONFIG.banner)) render(true);
}
function noticeBar() {
  if (BAN) return `<div class="notice bad" role="status">${icon('info')}<span><b>Your account is suspended.</b> You can browse, but you can't post, host, join or chat.${BAN.reason ? ` Reason: ${esc(BAN.reason)}` : ''}</span></div>`;
  const b = CONFIG.banner; if (!b || !b.text || (b.until && b.until < todayISO())) return '';
  let seen = ''; try { seen = localStorage.getItem('goirl.nx'); } catch {} if (seen === b.id) return '';
  return `<div class="notice" role="status">${icon('sparkle')}<span>${esc(b.text)}${b.link ? ` <a class="lnk" href="${esc(b.link)}" ${/^https?:/.test(b.link) ? 'target="_blank" rel="noopener"' : ''}>${esc(b.linkText || 'Open')}</a>` : ''}</span><button class="ib sm" data-noticex="${esc(b.id || '')}" aria-label="Dismiss">${icon('x')}</button></div>`;
}
const REASONS = { plan: ['Spam or scam', 'Misleading details', 'Inappropriate content', 'Unsafe meetup', 'Other'], post: ['Spam', 'Harassment or abuse', 'Inappropriate content', 'Impersonation', 'Other'], user: ['Harassment or abuse', 'Spam or fake account', 'Impersonation', 'Unsafe behaviour', 'Other'] };
function reportSheet(type, id) {
  const what = type === 'plan' ? 'plan' : type === 'post' ? 'post' : 'person';
  sheet(`<form class="pform" data-reportf="${type}|${esc(id)}"><h2 class="serif">Report this ${what}</h2><p class="pf-sub">Only the goIRL team sees reports. They won't know it was you.</p>
    <div class="chips flat">${REASONS[type].map((r, i) => `<label class="chip rchip"><input type="radio" name="reason" value="${r}" ${i ? '' : 'required'}><span>${r}</span></label>`).join('')}</div>
    ${field('Anything else? (optional)', '<textarea name="note" rows="3" maxlength="500" placeholder="What happened?"></textarea>')}
    <p class="ferr" id="rerr" hidden></p><button class="btn" type="submit">Send report</button></form>`, 'Report');
}
async function sendReport(f) {
  const [type, id] = f.dataset.reportf.split('|'), reason = (f.elements.reason.value || ''), note = f.elements.note.value.trim().slice(0, 500), e = $('#rerr'), b = f.querySelector('[type=submit]');
  if (!reason) { e.textContent = 'Pick a reason.'; e.hidden = false; return; }
  const t = type === 'plan' ? findPlan(id) : type === 'post' ? POSTC[id] : PEOPLE[id];
  b.disabled = true; b.textContent = 'Sending…';
  try { await (await getCloud()).report({ type, target: id, targetName: String((t && (t.title || t.name || t.text)) || id).slice(0, 80), owner: String((t && (t.uid || id)) || '').slice(0, 60), reason, note, by: ME.uid });
    closeSheet(); toast('Thanks. The goIRL team will review it.'); }
  catch (err) { b.disabled = false; b.textContent = 'Send report'; e.textContent = err && err.code === 'permission-denied' ? 'The database refused the report. Publish the latest Firestore rules.' : 'Could not send. Check your connection.'; e.hidden = false; }
}
/* ---------- Friends: requests by @username, approval, and what you've done together ---------- */
let FR = null, FUNSUB = null, HIST = null;
const frDoc = u => ME && (FR || []).find(f => f.uids.includes(u) && f.uids.includes(ME.uid));
const frState = u => { const f = frDoc(u); return !f ? 'none' : f.status === 'accepted' ? 'friends' : f.from === ME.uid ? 'sent' : 'got'; };
const friendIds = () => ME ? (FR || []).filter(f => f.status === 'accepted').map(f => f.uids.find(x => x !== ME.uid)) : [];
const incoming = () => ME ? (FR || []).filter(f => f.status === 'pending' && f.to === ME.uid) : [];
const otherName = f => (f.names || {})[f.uids.find(x => x !== ME.uid)] || 'Someone';
const fName = u => (PEOPLE[u] && PEOPLE[u].name) || ((frDoc(u) || {}).names || {})[u] || 'Friend';
const sinceTxt = f => f.since && f.since.seconds ? new Date(f.since.seconds * 1000).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : 'today';
const fgo = names => { if (!ME) return ''; const ids = friendIds(), f = names.filter(([u]) => ids.includes(u)); return f.length ? `<b class="fgo">${icon('heart', 'fill')}${esc(f[0][1])}${f.length > 1 ? ` + ${f.length - 1} friend${f.length > 2 ? 's' : ''}` : ''} going</b>` : ''; };
function watchFriends() {
  if (FUNSUB || !ME) return; FUNSUB = 1;
  getCloud().then(c => { FUNSUB = c.watchFriends(ME.uid, l => { FR = l; onFriends(); }, () => { FUNSUB = null; if (!FR) FR = []; onFriends(); }); }).catch(() => { FUNSUB = null; });
}
function onFriends() {
  bellDot(); const r = parse().name;
  if (r === 'friends') drawFriends(); if (r === 'profile' || r === 'u') refreshMine(); if (r === 'feed') refreshFeed();
  const ss = $('#sheet #cbody'); if (ss && COMP) compDraw();
}
function friendBtn(uid, name) {
  const st = ME && uid !== ME.uid ? frState(uid) : '', f = frDoc(uid);
  return { none: `<button class="btn sm" data-fadd="${uid}|${esc(name || '')}">${icon('plus')}Add friend</button>`, sent: `<button class="btn sm ghost" data-fcan="${f && f.id}">Requested</button>`,
    got: `<span class="fbtns"><button class="btn sm" data-facc="${f && f.id}">Accept</button><button class="btn sm ghost" data-fdec="${f && f.id}" aria-label="Decline">${icon('x')}</button></span>`,
    friends: `<button class="btn sm ghost" data-fmenu="${f && f.id}">${icon('check')}Friends</button>` }[st] || '';
}
async function frAct(act, btn, a, b, msg) {
  btn.disabled = true;
  try { const c = await getCloud();
    if (act === 'add') { const f = frDoc(a); if (f && f.to === ME.uid && f.status === 'pending') { await c.acceptFriend(f.id); toast(`You and ${b || 'them'} are now friends`); } else { await c.addFriend(ME.uid, (ME.name || firstName()).slice(0, 60), a, (b || 'Someone').slice(0, 60)); toast('Friend request sent'); } }
    else if (act === 'acc') { await c.acceptFriend(a); toast('You are now friends'); buzz(16); }
    else { await c.dropFriend(a); if (msg) toast(msg); }
  } catch (e) { btn.disabled = false; toast(e && e.code === 'permission-denied' ? 'The database refused this. Publish the latest Firestore rules.' : 'Could not do that. Check your connection.'); }
}
/* every plan you've been in: past ones from the database, upcoming ones live */
async function loadHist(force) {
  if (!ME || (HIST && !force)) return;
  try { HIST = await (await getCloud()).history(ME.uid); } catch { HIST = HIST || []; }
  const r = parse().name; if (r === 'profile' || r === 'u') refreshMine(); if (r === 'friends') drawFriends();
}
function together(uid) {
  const m = new Map(); [...(HIST || []), ...(PLANS || [])].forEach(p => m.set(p.id, p));
  return [...m.values()].filter(p => p.status !== 'cancelled' && SPORTS[p.sport] && ((p.ppl || []).includes(ME.uid) || ME.uid in (p.going || {})) && ((p.ppl || []).includes(uid) || uid in (p.going || {})));
}
const myDone = () => { const m = new Map(); [...(HIST || []), ...(PLANS || [])].forEach(p => m.set(p.id, p)); return [...m.values()].filter(p => p.status !== 'cancelled' && isDone(p) && ME && ((p.ppl || []).includes(ME.uid) || ME.uid in (p.going || {}))); };
const weekNo = t => Math.floor((t / 864e5 - 4) / 7); /* weeks starting Monday */
function streak() { const w = new Set(myDone().map(p => weekNo(startAt(p).getTime()))); let k = weekNo(Date.now()), n = 0; if (!w.has(k)) k--; while (w.has(k)) { n++; k--; } return n; }
function funStrip() {
  if (!ME) return ''; const st = streak(), done = myDone().length, fr = friendIds().length;
  return `<div class="pfun"><span class="${st ? 'hot' : ''}">${icon('flame')}<b>${st ? `${st}-week streak` : 'No streak yet'}</b><small>${st ? 'A plan every week' : 'Do a plan this week'}</small></span>
    <span>${icon('check')}<b>${done} done</b><small>Plans you went to</small></span><a href="#/friends">${icon('users')}<b>${fr} friend${fr === 1 ? '' : 's'}</b><small>${incoming().length ? `${incoming().length} new request${incoming().length === 1 ? '' : 's'}` : 'Find more'}</small></a></div>`;
}
function bond(uid) {
  if (!ME || frState(uid) !== 'friends') return '';
  const f = frDoc(uid), days = f.since && f.since.seconds ? Math.floor((Date.now() - f.since.seconds * 1000) / 864e5) : 0;
  const tog = together(uid), done = tog.filter(isDone).sort((a, b) => startAt(b) - startAt(a)), next = tog.filter(p => !isDone(p)).sort((a, b) => startAt(a) - startAt(b))[0];
  const cnt = {}; tog.forEach(p => { cnt[p.sport] = (cnt[p.sport] || 0) + 1; }); const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  const lvl = done.length >= 10 ? ['Crew', 'crown'] : done.length >= 3 ? ['Regulars', 'flame'] : ['New friends', 'sparkle'];
  return `<section class="bond"><div class="bond-h"><span class="bond-l">${icon(lvl[1])}${lvl[0]}</span><small>${days ? `Friends for ${days} day${days === 1 ? '' : 's'}` : 'Friends since today'}</small></div>
    <div class="bond-s"><div><b>${tog.length}</b><span>plans together</span></div><div><b>${done.length}</b><span>done together</span></div><div><b>${top ? esc(SPORTS[top].label) : '–'}</b><span>your thing</span></div></div>
    ${next ? `<a class="bond-n" href="#/plan/${next.id}">${icon('cal')}<span>Next together: <b>${esc(next.title)}</b> · ${esc(whenTxt(next))}</span></a>`
      : done[0] ? `<p class="bond-n">${icon('clock')}<span>Last hangout: <b>${esc(done[0].title)}</b> · ${startAt(done[0]).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}</span></p>`
      : `<p class="bond-n">${icon('sparkle')}<span>Nothing together yet. Host something and invite them.</span></p>`}
    ${done.length >= 10 ? '' : `<p class="bond-p"><i style="width:${Math.round((done.length >= 3 ? (done.length - 3) / 7 : done.length / 3) * 100)}%"></i></p><small class="bond-x">${done.length >= 3 ? `${10 - done.length} more to become Crew` : `${3 - done.length} more to become Regulars`}</small>`}</section>`;
}
/* the Friends page: search by @username, requests, your friends */
V.friends = () => `${head('Friends', true)}<div class="pad0 frw">
  <label class="sfield">${icon('search')}<input type="search" id="frq" placeholder="Search @username or name" autocomplete="off" autocapitalize="none" autocorrect="off" spellcheck="false" enterkeyhint="search" aria-label="Search people"></label>
  <div id="frRes" aria-live="polite"></div><div id="frBody">${friendsBody()}</div></div>`;
V.friends.after = () => { loadPlans(); loadHist(); };
const drawFriends = () => { const b = $('#frBody'); if (b) b.innerHTML = friendsBody(); const q = $('#frq'); if (q && q.value.trim()) frSearch(q.value); };
const prow = (u, name, right, sub = '') => `<li class="frow"><a href="#/u/${u}">${avatar(name, PEOPLE[u] && PEOPLE[u].photo)}</a><a class="frow-b" href="#/u/${u}"><b>${esc(name)}</b>${sub ? `<small>${sub}</small>` : ''}</a>${right}</li>`;
function friendsBody() {
  if (FR === null) return '<p class="fine mload">Loading…</p>';
  const me = PEOPLE[ME.uid] || {}, inc = incoming(), out = FR.filter(f => f.status === 'pending' && f.from === ME.uid), ids = friendIds();
  const card = me.username ? `<div class="mycode"><span><small>Your username</small><b>@${esc(me.username)}</b></span><button class="btn sm" data-myshare>${icon('share')}Share</button></div>`
    : `<div class="mycode"><span><small>No username yet</small><b>Pick one so friends can add you</b></span><button class="btn sm" data-uname>Pick</button></div>`;
  return `${card}
    ${inc.length ? `<h2 class="sec-h">Requests<span>${inc.length}</span></h2><ul class="flist">${inc.map(f => { const u = f.uids.find(x => x !== ME.uid); return prow(u, otherName(f), `<span class="fbtns"><button class="btn sm" data-facc="${f.id}">Accept</button><button class="btn sm ghost" data-fdec="${f.id}" aria-label="Decline">${icon('x')}</button></span>`, 'Wants to be friends'); }).join('')}</ul>` : ''}
    <h2 class="sec-h">Your friends${ids.length ? `<span>${ids.length}</span>` : ''}</h2>
    ${ids.length ? `<ul class="flist">${FR.filter(f => f.status === 'accepted').sort((a, b) => together(b.uids.find(x => x !== ME.uid)).length - together(a.uids.find(x => x !== ME.uid)).length).map(f => { const u = f.uids.find(x => x !== ME.uid), n = together(u).length;
        return prow(u, otherName(f), `<a class="ib" href="#/u/${u}" aria-label="Open">${icon('right')}</a>`, `${n ? `${n} plan${n === 1 ? '' : 's'} together · ` : ''}since ${esc(sinceTxt(f))}`); }).join('')}</ul>`
      : emptyX('users', 'No friends yet', 'Search for people by their @username, or share yours so they can add you.')}
    ${out.length ? `<h2 class="sec-h">Sent<span>${out.length}</span></h2><ul class="flist">${out.map(f => prow(f.to, otherName(f), `<button class="btn sm ghost" data-fcan="${f.id}">Cancel</button>`, 'Waiting for them to accept')).join('')}</ul>` : ''}`;
}
let FRT; document.addEventListener('input', e => { if (e.target.id !== 'frq') return; clearTimeout(FRT); FRT = setTimeout(() => frSearch(e.target.value), 220); });
async function frSearch(q, sel = '#frRes') {
  const box = $(sel); if (!box) return; const t = q.trim().replace(/^@/, '');
  if (t.length < 2) { box.innerHTML = sel === '#fsr' ? '<p class="fine fsr-h">Type 2 or more letters. Start with @ to search usernames only.</p>' : ''; return; }
  let l = []; try { l = await (await getCloud()).findPeople(q); } catch { box.innerHTML = '<p class="fine">Search is not available right now.</p>'; return; }
  l = l.filter(p => p.uid !== ME.uid); l.forEach(p => { PEOPLE[p.uid] = { ...(PEOPLE[p.uid] || {}), ...p }; });
  box.innerHTML = `<ul class="flist res">${l.map(p => prow(p.uid, p.name, friendBtn(p.uid, p.name), [p.username && '@' + esc(p.username), p.city && esc(p.city)].filter(Boolean).join(' · '))).join('') || `<li class="fine">Nobody called “${esc(q.trim())}” yet.</li>`}</ul>`;
}
/* #/add/username: a shareable link that opens that person's profile */
V.add = (q, h) => `${head('', true)}<p class="fine mload">Finding @${esc(h)}…</p>`;
V.add.after = async (q, h) => { let u = null; try { u = await (await getCloud()).nameOwner(String(h).toLowerCase()); } catch {} if (parse().name !== 'add') return;
  if (u) location.replace('#/u/' + u); else $('#view').innerHTML = head('', true) + empty('search', `No one is @${esc(h)}`, 'Check the spelling, or search on the Friends page.', '<a class="btn" href="#/friends">Find friends</a>'); };
/* usernames */
async function meCard() {
  try { const p = await (await getCloud()).person(ME.uid); if (p) PEOPLE[ME.uid] = p; } catch { return; }
  const r = parse().name; if (r === 'profile' || r === 'friends') render(true);
  let last = 0; try { last = +localStorage.getItem('goirl.unp') || 0; } catch {}
  if (!(PEOPLE[ME.uid] || {}).username && Date.now() - last > 3 * 864e5 && !document.body.classList.contains('gated')) setTimeout(() => { if ($('#sheet').hidden && parse().name !== 'chat') { try { localStorage.setItem('goirl.unp', Date.now()); } catch {} unameSheet(); } }, 1500);
}
const UNRE = /^[a-z0-9_.]{3,20}$/;
function unameSheet() {
  const cur = (PEOPLE[ME.uid] || {}).username || '';
  sheet(`<form class="pform" data-unamef><h2 class="serif">${cur ? 'Change' : 'Pick'} your username</h2><p class="pf-sub">Friends find and add you with it.</p>
    <label class="fld"><span>Username</span><span class="at"><b>@</b><input name="u" value="${esc(cur)}" maxlength="20" autocapitalize="none" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="done" inputmode="email" data-unameq aria-describedby="unameS"></span><small id="unameS">3–20 characters: a–z, 0–9, _ or .</small></label>
    <button class="btn" type="submit">Save</button></form>`, 'Username');
  setTimeout(() => { const i = $('#sheet [data-unameq]'); if (i) i.focus(); }, 280);
}
let UNT; document.addEventListener('input', e => { const i = e.target; if (!i.matches('[data-unameq]')) return;
  const v = i.value.toLowerCase().replace(/[^a-z0-9_.]/g, ''); if (v !== i.value) i.value = v;
  const s = $('#unameS'), mine = (PEOPLE[ME.uid] || {}).username; clearTimeout(UNT);
  if (!UNRE.test(v)) { s.textContent = '3–20 characters: a–z, 0–9, _ or .'; s.className = ''; return; }
  if (v === mine) { s.textContent = "That's your username now."; s.className = 'ok'; return; }
  s.textContent = 'Checking…'; s.className = '';
  UNT = setTimeout(async () => { let o = null; try { o = await (await getCloud()).nameOwner(v); } catch { s.textContent = ''; return; } if (i.value !== v) return; s.textContent = o ? `@${v} is taken` : `@${v} is free`; s.className = o ? 'bad' : 'ok'; }, 300); });
async function saveUname(f) {
  const v = f.elements.u.value.trim().toLowerCase(), s = $('#unameS'), b = f.querySelector('[type=submit]'), cur = (PEOPLE[ME.uid] || {}).username || '';
  if (!UNRE.test(v)) { s.textContent = 'Use 3–20 characters: a–z, 0–9, _ or .'; s.className = 'bad'; return; }
  if (v === cur) { closeSheet(); return; }
  b.disabled = true; b.textContent = 'Saving…';
  try { const c = await getCloud(); if (await c.nameOwner(v)) throw { taken: 1 }; await c.setUsername(ME.uid, v, cur, ME.name);
    PEOPLE[ME.uid] = { ...(PEOPLE[ME.uid] || {}), uid: ME.uid, name: ME.name, username: v }; closeSheet(); toast(`You're @${v}`); buzz(16); const r = parse().name; if (r === 'profile' || r === 'friends') render(true); }
  catch (e) { b.disabled = false; b.textContent = 'Save'; s.textContent = e && e.taken ? `@${v} is taken` : e && e.code === 'permission-denied' ? 'Taken, or the database rules need publishing.' : 'Could not save. Check your connection.'; s.className = 'bad'; }
}
/* ---------- Map: plans that have a map point (found from the venue when posting, or the host's own location) ---------- */
let LMAP = null, LMK = null, LME = null;
const loadLeaflet = () => window.L ? Promise.resolve() : new Promise((res, rej) => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css'; document.head.append(l);
  const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'; s.onload = res; s.onerror = () => { s.remove(); rej(); }; document.head.append(s); });
const mapPlans = () => (PLANS || []).filter(visible).filter(p => p.lat != null && !isDone(p) && p.status !== 'cancelled' && matches(p, 'city'));
V.map = () => `<header class="thead"><div class="th-t"><h1 class="serif">Map</h1><p class="th-s" id="mapS">Loading plans…</p></div>
    <div class="tbtns"><button class="ib sq" data-locate aria-label="Show where I am">${icon('locate')}</button>${bellBtn()}</div></header>
  <div class="mapw"><div id="map" role="region" aria-label="Map of plans"></div><div id="mapCard" aria-live="polite"></div></div>`;
V.map.after = async () => {
  await loadPlans();
  try { await loadLeaflet(); } catch { const m = $('#map'); if (m) m.outerHTML = emptyX('info', 'The map could not load', 'Check your connection and try again.', '<button class="btn" data-retry>Try again</button>'); return; }
  drawMap(true);
};
function meDot() { if (!LMAP || !MYPOS) return; if (LME) LME.remove(); LME = L.circleMarker([MYPOS.lat, MYPOS.lng], { radius: 8, color: '#0F172A', weight: 3, fillColor: '#A3E635', fillOpacity: 1 }).addTo(LMAP); }
function drawMap(fit) {
  const el = $('#map'); if (!el || !window.L) return;
  if (!LMAP) {
    LMAP = L.map(el, { zoomControl: false }).setView(MYPOS ? [MYPOS.lat, MYPOS.lng] : [22.6, 78.9], MYPOS ? 13 : 5);
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', { maxZoom: 19, subdomains: 'abcd', attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> © <a href="https://carto.com/attributions">CARTO</a>' }).addTo(LMAP);
    LMK = L.layerGroup().addTo(LMAP); LMAP.on('click', () => { $('#mapCard').innerHTML = ''; }); meDot();
  }
  LMK.clearLayers(); const l = mapPlans();
  l.forEach(p => L.marker([p.lat, p.lng], { title: p.title, alt: p.title, icon: L.divIcon({ className: 'mk c-' + catOf(p.sport), html: `<span>${icon('s-' + p.sport)}</span>`, iconSize: [40, 46], iconAnchor: [20, 46] }) })
    .on('click', e => { L.DomEvent.stopPropagation(e); $('#mapCard').innerHTML = planRow(p); }).addTo(LMK));
  const all = PLANS ? PLANS.filter(visible).filter(p => !isDone(p) && p.status !== 'cancelled' && matches(p, 'city')).length : 0, off = all - l.length, s = $('#mapS');
  if (s) s.textContent = l.length ? `${l.length} plan${l.length === 1 ? '' : 's'} on the map${off ? ` · ${off} without a location` : ''}` : all ? `${all} plan${all === 1 ? '' : 's'} with no location yet` : 'No upcoming plans yet';
  if (fit && l.length && !MYPOS) LMAP.fitBounds(l.map(p => [p.lat, p.lng]), { padding: [48, 48], maxZoom: 14 });
}
function locate(btn) {
  if (!navigator.geolocation) return toast('Location is not available on this device.');
  if (btn) btn.disabled = true;
  navigator.geolocation.getCurrentPosition(pos => {
    if (btn) btn.disabled = false;
    MYPOS = { lat: +pos.coords.latitude.toFixed(4), lng: +pos.coords.longitude.toFixed(4) }; try { localStorage.setItem('goirl.pos', JSON.stringify(MYPOS)); } catch {}
    if (LMAP) { LMAP.setView([MYPOS.lat, MYPOS.lng], 13); meDot(); }
    if (parse().name === 'feed') { closeSheet(); refreshFeed(); } toast('Distances now show on plans with a map point.');
  }, () => { if (btn) btn.disabled = false; toast('Location is off. Allow it for this site in your browser settings.'); }, { enableHighAccuracy: false, timeout: 10000, maximumAge: 600000 });
}
/* ---------- Chats: one thread per plan; the Chats tab lists plans you host or are going to ---------- */
let READ = {}; try { READ = JSON.parse(localStorage.getItem('goirl.read')) || {}; } catch {}
const lastAt = p => p.last ? (p.last.at && p.last.at.seconds ? p.last.at.seconds * 1000 : Date.now()) : 0;
const unread = p => ME && p.last && p.last.uid !== ME.uid && lastAt(p) > (READ[p.id] || 0);
const myChats = () => (PLANS || []).filter(p => ME && (p.uid === ME.uid || ME.uid in (p.going || {}))).sort((a, b) => lastAt(b) - lastAt(a) || (a.date + a.time).localeCompare(b.date + b.time));
function chatDot() { const n = myChats().filter(unread).length, b = $('#chatN'); if (b) { b.textContent = n > 9 ? '9+' : n; b.hidden = !n; } }
function markRead(id) { const p = findPlan(id); READ[id] = Math.max(Date.now(), p ? lastAt(p) : 0); try { localStorage.setItem('goirl.read', JSON.stringify(READ)); } catch {} chatDot(); }
function chatList() {
  if (PLANS === null) return '<div class="crow sk"></div>'.repeat(3);
  const l = myChats();
  if (!l.length) return emptyX('chat', 'No chats yet', 'Join or host a plan and its group chat shows up here.', `<button class="btn" data-newplan>${icon('plus')}Host a plan</button><a class="btn ghost" href="#/feed">Find a plan</a>`);
  return `<ul class="clist">${l.map(p => { const u = unread(p);
    return `<li><a class="crow${u ? ' un' : ''}" href="#/chat/${p.id}"><span class="pm3-i c-${catOf(p.sport)}">${icon('s-' + p.sport)}</span>
      <span class="crow-b"><b>${esc(p.title)}</b><small>${p.last ? `${p.last.uid === ME.uid ? 'You' : esc(p.last.name.split(' ')[0])}: ${esc(p.last.text)}` : `${esc(whenTxt(p))} · say hi to the group`}</small></span>
      <span class="crow-r">${p.last ? `<small>${esc(ago(lastAt(p)))}</small>` : ''}${u ? '<i class="udot" aria-label="Unread"></i>' : ''}</span></a></li>`; }).join('')}</ul>`;
}
V.chats = () => `<header class="thead"><div class="th-t"><h1 class="serif">Chats</h1><p class="th-s">A group chat for every plan you host or join</p></div><div class="tbtns">${bellBtn()}</div></header>
  <div class="pad0 cbody" id="chatL">${chatList()}</div>`;
V.chats.after = () => loadPlans();
let MSGS = null, MUNSUB = null, MID = '';
const stopMsgs = () => { if (typeof MUNSUB === 'function') MUNSUB(); MUNSUB = null; MID = ''; MSGS = null; };
const msgTime = m => m.at && m.at.seconds ? new Date(m.at.seconds * 1000).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' }) : 'sending…';
function msgList() {
  if (MSGS === null) return '<p class="fine mload">Loading messages…</p>';
  if (MSGS === false) return emptyX('info', 'Chat could not load', 'Check your connection and try again.', '<button class="btn" data-retry>Try again</button>');
  if (!MSGS.length) return emptyX('chat', 'Start the conversation', 'Ask a question, share details or say hi to the group.');
  let prev = '';
  return MSGS.map(m => { const me = ME && m.uid === ME.uid, first = m.uid !== prev; prev = m.uid;
    return `<div class="msg${me ? ' me' : ''}${first ? ' f' : ''}">${!me && first ? `<a class="msg-n" href="#/u/${m.uid}">${esc(m.name)}</a>` : ''}<p>${esc(m.text)}</p><time>${msgTime(m)}</time></div>`; }).join('');
}
function drawMsgs() { const l = $('#msgL'); if (!l) return; const end = !l.dataset.s || innerHeight + scrollY >= document.documentElement.scrollHeight - 120; l.innerHTML = msgList(); if (end) { l.dataset.s = 1; scrollTo(0, document.documentElement.scrollHeight); } }
const chatHead = (id, p) => `<button class="ib sq" data-back aria-label="Back">${icon('left')}</button><a class="chead-t" href="#/plan/${id}"><b>${p ? esc(p.title) : 'Plan chat'}</b><small>${p ? esc(whenTxt(p)) + ' · ' : ''}Anyone on goIRL can read and reply</small></a>`;
V.chat = (q, id) => `<header class="chead" id="chead">${chatHead(id, findPlan(id))}</header><div class="msgs" id="msgL" aria-live="polite">${msgList()}</div>
  <form class="cbar" data-chatf="${esc(id)}"><input name="t" maxlength="500" placeholder="Message the group" autocomplete="off" enterkeyhint="send" aria-label="Message"><button class="btn sq" type="submit" aria-label="Send">${icon('send')}</button></form>`;
V.chat.after = async (q, id) => {
  MID = id; const c = await getCloud();
  MUNSUB = c.watchMsgs(id, l => { if (MID !== id) return; MSGS = l; drawMsgs(); markRead(id); }, () => { if (MID !== id) return; MSGS = false; drawMsgs(); });
  if (!findPlan(id)) { await loadPlans(); if (!findPlan(id)) { try { EXTRA[id] = await c.plan(id); } catch {} } const h = $('#chead'); if (h && MID === id) h.innerHTML = chatHead(id, findPlan(id)); }
};
/* a plan's own page */
function planDetail(p) {
  const S = SPORTS[p.sport], j = joinState(p), going = Object.entries(p.going || {}), req = Object.entries(p.req || {}), fl = fmtLine(p);
  const dir = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(p.venue + (p.area ? ', ' + p.area : ''))}`;
  return `<div class="pd2-top"><span class="sp-ic big">${icon('s-' + p.sport)}</span><div><p class="plan-fmt">${S.label}${fl ? ' · ' + esc(fl) : ''}</p><h1 class="serif">${esc(p.title)}</h1></div></div>
    <div class="gc-tags">${p.kind !== 'fun' ? `<span class="tg k-${p.kind}">${KINDS[p.kind]}</span>` : ''}${j.s === 'cancelled' ? '<span class="tg bad">Cancelled</span>' : j.s === 'done' ? '<span class="tg">Completed</span>' : j.s === 'closed' ? '<span class="tg">Joining closed</span>' : ''}${p.mode === 'approval' ? '<span class="tg">Host approves requests</span>' : ''}</div>
    <ul class="facts">
      <li>${icon('cal')}<div><b>${esc(whenTxt(p))}</b>${p.dur ? `<small>About ${durTxt(p.dur)}</small>` : ''}</div></li>
      <li>${icon('pin')}<div><b>${esc(p.venue)}</b>${p.area ? `<small>${esc(p.area)}</small>` : ''}${S.book && p.booked ? `<small>${S.book} ${p.booked === 'yes' ? 'booked by the host' : 'not booked yet'}</small>` : ''}<a class="lnk" href="${dir}" target="_blank" rel="noopener">${icon('nav')}Directions</a></div></li>
      <li>${icon('ticket')}<div><b>${esc(shortCost(p))}</b><small>${esc(costLine(p))}</small></div></li>
      <li>${icon('users')}<div><b>${j.cap ? `${j.n} of ${j.cap} going` : `${j.n} going`}</b><small>${j.cap ? (j.left > 0 ? `${j.left} spot${j.left === 1 ? '' : 's'} left` : 'Full') : ''}${p.plays ? '' : ' · host is organising only'}</small>${j.cap ? `<i class="bar"><i style="width:${Math.min(100, Math.round(j.n / j.cap * 100))}%"></i></i>` : ''}</div></li>
    </ul>
    ${p.note ? `<h2 class="h3">From the host</h2><p class="plan-n">${esc(p.note)}</p>` : ''}
    ${p.rules ? `<h2 class="h3">Rules</h2><p class="plan-n">${esc(p.rules)}</p>` : ''}
    ${(j.inIt || j.mine) && LINKS[p.id] ? `<a class="gmap plink" href="${esc(LINKS[p.id])}" target="_blank" rel="noopener">${icon('users')}Open group chat</a>` : ''}
    <a class="gmap plink" href="#/chat/${p.id}">${icon('chat')}Plan chat${p.mc ? ` · ${p.mc} message${p.mc === 1 ? '' : 's'}` : ''}</a>
    <h2 class="h3 golive">Who's going <span class="live"><i></i>Live</span><b>${j.n}${j.cap ? ' of ' + j.cap : ''}</b></h2>
    <ul class="plist">${going.map(([u, n]) => `<li class="prow2${Date.now() - (JUSTIN[p.id + '|' + u] || 0) < 6000 ? ' new' : ''}"><span class="ava"><i class="${u === p.uid ? 'h' : ''}">${esc((n || '?')[0].toUpperCase())}</i></span><a class="pnm" href="#/u/${u}">${esc(n)}${u === p.uid ? ' · host' : ''}${ME && u === ME.uid ? ' (you)' : ''}</a>${Date.now() - (JUSTIN[p.id + '|' + u] || 0) < 6000 ? '<span class="tg free">Just joined</span>' : ''}</li>`).join('') || '<li class="fine">Nobody yet. Be the first.</li>'}</ul>
    ${j.mine && req.length ? `<p class="fine">${req.length} request${req.length === 1 ? '' : 's'} waiting. Tap Manage to reply.</p>` : ''}
    ${p.mode !== 'approval' || j.mine ? '' : '<p class="fine">The host approves each request. You will see Going here once accepted.</p>'}
    ${ME && p.uid !== ME.uid && !p.demo ? `<button class="lnk rep" data-report="plan|${p.id}">${icon('info')}Report this plan</button>` : ''}
    <div class="pd2-bar">${gameSaveBtn(p.id)}<button class="ib" data-pshare="${p.id}" aria-label="Share">${icon('share')}</button>${joinBtn(p, j, true)}</div>`;
}
let EXTRA = {};
const findPlan = id => (PLANS || []).find(x => x.id === id) || EXTRA[id];
V.plan = (q, id) => { const p = findPlan(id);
  return head('', true) + `<article class="pd2" id="pdBody">${p ? planDetail(p) : PLANS === null || !(id in EXTRA) ? '<div class="gc sk"><i></i><i></i><i></i></div>' : notFoundInner()}</article>`; };
const notFoundInner = () => empty('search', 'Plan not found', 'It may have been deleted or has already happened.', '<a class="btn" href="#/feed">Back to the feed</a>');
V.plan.after = async (q, id) => {
  if (findPlan(id) && PLANS) return;
  if (PLANS === null) await loadPlans();
  if (!findPlan(id)) { try { EXTRA[id] = await (await getCloud()).plan(id); } catch { EXTRA[id] = null; } }
  const b = $('#pdBody'); if (b && parse().id === id) b.innerHTML = findPlan(id) ? planDetail(findPlan(id)) : notFoundInner();
};
/* after a join, leave or host change: update whatever screen is showing */
function refreshPlan(id) {
  const r = parse(); if (r.name === 'feed') refreshFeed();
  else if (r.name === 'plan' && r.id === id) { const b = $('#pdBody'), p = findPlan(id); if (b && p) b.innerHTML = planDetail(p); }
}
function joinSheet(p) {
  const amt = payNow(p);
  sheet(`<h2 class="serif">${p.mode === 'approval' ? 'Ask to join?' : 'Join this plan?'}</h2>${planCard(p, true).replace('class="gc', 'class="gc gcm')}
    <p class="pf-sub">${p.kind === 'tourney' ? `Entry fee ${rupee(amt)}, paid to the host.` : `About ${rupee(amt)} per person, paid ${p.pay === 'before' ? 'to the host before the plan' : 'at the venue'}. The final amount may change.`} Payments happen outside the app.</p>
    <div class="pf-acts"><button class="btn ghost" data-close>Not now</button><button class="btn" data-pjoinc="${p.id}|${p.mode === 'approval' ? 'req' : 'join'}">${p.mode === 'approval' ? 'Send request' : `Join for ${rupee(amt)}`}</button></div>`, 'Join plan');
}

/* ---------- Post a plan: one board — sport, where, when, players; everything else folded under More options ---------- */
const newDraft = () => ({ sport: '', cfg: {}, title: '', venue: '', area: (MEMBER && MEMBER.city) || '', date: '', time: '', dur: '', cap: '', capTouched: false, plays: true,
  kind: 'fun', cost: '', pay: 'venue', costNote: '', sponsor: '', fee: '', teams: 'solo', teamSize: '', deadline: '', prize: '', rules: '',
  skill: 'All levels', booked: '', mode: 'open', note: '', link: '', more: false });
function presetsFor(d) { const S = SPORTS[d.sport]; for (const f of S.fields) if (f.players && f.players[d.cfg[f.k]]) return f.players[d.cfg[f.k]]; return S.players; }
function pickSport(k) {
  const d = DRAFT; if (d.sport === k) return; d.sport = k;
  const S = SPORTS[k], cfg = {}; S.fields.forEach(f => { if (f.def) cfg[f.k] = f.def; }); d.cfg = cfg; // venue, time, title and the rest stay
  if (!S.book) d.booked = '';
  if (!d.capTouched) d.cap = String(presetsFor(d)[0]);
}
function planSheet(edit) {
  EDIT = edit || null; ERR = {};
  DRAFT = edit ? { ...newDraft(), ...edit, cfg: { ...(edit.cfg || {}) }, link: LINKS[edit.id] || '', capTouched: true } : newDraft();
  for (const k of ['dur', 'cap', 'cost', 'fee', 'teamSize']) if (DRAFT[k] != null && DRAFT[k] !== '') DRAFT[k] = String(DRAFT[k]);
  if (!edit) pickSport(PREF_SPORT());
  sheet('<div id="pbody"></div>', edit ? 'Edit plan' : 'Post a plan'); planStep('board');
}
const PREF_SPORT = () => { const s = parse().q.get('s'); return SPORTS[s] ? s : 'hangout'; };
function planStep(step, keep) {
  const b = $('#pbody'); if (!b) return; const sh = b.closest('.sh'), top = sh.scrollTop;
  b.innerHTML = step === 'where' ? whereHTML() : step === 'when' ? whenHTML() : step === 'tourney' ? tourneyHTML() : step === 'preview' ? previewHTML() : step === 'done' ? doneHTML() : boardHTML();
  b.dataset.step = step; b.classList.remove('swap'); void b.offsetWidth; if (!keep) b.classList.add('swap');
  sh.scrollTop = keep ? top : 0;
  if (step === 'board' && !keep) { const e = b.querySelector('.ferr'); if (e) e.closest('.prow3, .pmore, .fld')?.scrollIntoView({ block: 'center' }); }
  if (step === 'where' || step === 'when') b.querySelector('input')?.focus({ preventScroll: true });
}
const seg = (key, opts, val) => `<div class="seg" role="radiogroup">${opts.map(([v, l]) => `<button type="button" role="radio" aria-checked="${String(val) === String(v)}" class="${String(val) === String(v) ? 'on' : ''}" data-pset="${key}|${esc(v)}">${esc(l)}</button>`).join('')}</div>`;
const ferr = k => ERR[k] ? `<small class="ferr" role="alert">${esc(ERR[k])}</small>` : '';
const opt = '<i class="opt">optional</i>';
const inp = (label, k, attrs, val, hint = '') => `<label class="fld${ERR[k] ? ' bad' : ''}"><span>${label}</span><input data-pin="${k}" ${attrs} value="${esc(val ?? '')}">${hint ? `<small>${hint}</small>` : ''}${ferr(k)}</label>`;
const area = (label, k, attrs, val) => `<label class="fld"><span>${label}</span><textarea data-pin="${k}" ${attrs}>${esc(val ?? '')}</textarea>${ferr(k)}</label>`;
function boardHTML() {
  const d = DRAFT, S = SPORTS[d.sport], fmtF = S.fields.find(f => f.players), cap = +d.cap || 0, min = d.plays ? 2 : 1;
  const where = d.venue ? `<b>${esc(d.venue)}</b>${d.area ? `<small>${esc(d.area)}</small>` : ''}` : '<b class="pr-ph">Add a venue</b>';
  const when = d.date && d.time ? `<b>${esc(whenTxt(d))}</b>` : d.date ? `<b>${esc(whenTxt(d))}</b><small>Add a start time</small>` : '<b class="pr-ph">Pick a day and time</b>';
  const who = S.group ? 'Group size' : S.who || 'Players', note = d.plays ? 'including you' : 'not counting you';
  const kindF = d.kind === 'contrib' ? `<div class="kf">${inp('Cost per person (₹) *', 'cost', 'type="number" inputmode="numeric" min="1" placeholder="e.g. 150"', d.cost, 'An estimate, not a confirmed charge')}
      <div class="fld"><span>Paid</span>${seg('pay', [['venue', 'At the venue'], ['before', 'Beforehand']], d.pay)}</div>
      ${inp(`Breakdown ${opt}`, 'costNote', 'maxlength="120" placeholder="e.g. Court ₹600 + shuttles, split by 4"', d.costNote)}</div>`
    : d.kind === 'sponsored' ? `<div class="kf">${inp(`Sponsor ${opt}`, 'sponsor', 'maxlength="60" placeholder="Who is paying?"', d.sponsor)}
      ${inp(`Players still pay (₹) ${opt}`, 'cost', 'type="number" inputmode="numeric" min="0" placeholder="Empty = free to join"', d.cost)}</div>`
    : d.kind === 'tourney' ? `<button type="button" class="prow3 sub${ERR.teamSize || ERR.fee || ERR.deadline ? ' bad' : ''}" data-pgo="tourney">${icon('ticket')}<span class="pr-l">Tournament</span><span class="pr-v"><b>${d.fee ? `Entry ${rupee(d.fee)}` : 'Free entry'} · ${d.teams === 'teams' ? `Teams${d.teamSize ? ' of ' + d.teamSize : ''}` : 'Individuals'}</b><small>${d.deadline ? `Register by ${new Date(d.deadline + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}` : 'Deadline, prize and rules'}</small>${ferr('teamSize') || ferr('fee') || ferr('deadline')}</span>${icon('right')}</button>`
    : '';
  const more = S.fields.filter(f => !f.players).map(f => f.text ? inp(`${f.label} ${opt}`, 'c_' + f.k, `maxlength="40" placeholder="${esc(f.text)}"`, d.cfg[f.k])
      : `<div class="fld${ERR['c_' + f.k] ? ' bad' : ''}"><span>${f.label} ${opt}</span>${seg('c_' + f.k, f.opts.map(o => [o, o]), d.cfg[f.k] || '')}${f.custom && d.cfg[f.k] === 'Custom' ? `<input data-pin="c_${f.k}X" inputmode="decimal" placeholder="${esc(f.custom)}" value="${esc(d.cfg[f.k + 'X'] || '')}" aria-label="${esc(f.custom)}">` : ''}${ferr('c_' + f.k)}</div>`).join('')
    + `<div class="fld"><span>How long? ${opt}</span>${seg('dur', S.dur.map(m => [m, durTxt(m)]), d.dur)}</div>`
    + (S.book ? `<div class="fld"><span>${S.book} booked? ${opt}</span>${seg('booked', [['yes', 'Yes, booked'], ['no', 'Not yet']], d.booked)}</div>` : '')
    + `<div class="fld"><span>Skill level</span>${seg('skill', SKILLS.map(s => [s, s]), d.skill)}</div>
      <div class="fld"><span>Who can join?</span>${seg('mode', [['open', 'Anyone'], ['approval', 'I approve']], d.mode)}</div>
      <div class="fld"><span>Are you ${S.group ? 'running' : S.verb || 'playing'}?</span>${seg('plays', [['1', `Yes, count me in`], ['0', 'Just organising']], d.plays ? '1' : '0')}</div>
      ${inp(`Title ${opt}`, 'title', `maxlength="70" placeholder="${esc(autoTitle(d) || 'Named for you')}"`, d.title)}
      ${area(`Notes ${opt}`, 'note', 'rows="2" maxlength="300" placeholder="Meeting point, what to bring"', d.note)}
      ${inp(`Group chat link ${opt}`, 'link', 'type="url" maxlength="200" placeholder="https://chat.whatsapp.com/…"', d.link, 'Only people who join can see it')}`;
  const moreBad = Object.keys(ERR).some(k => /^c_|link|title|note/.test(k));
  return `<div class="pb">
    <div class="pb-h"><div><h2 class="serif">${EDIT ? 'Edit plan' : 'Post a plan'}</h2><p>${EDIT ? 'Change anything, then save.' : 'What are you up to?'}</p></div><button type="button" class="ib sm" data-close aria-label="Close">${icon('x')}</button></div>
    <div class="pb-sports" role="radiogroup" aria-label="Activity">${Object.entries(SPORTS).map(([k, x]) => `<button type="button" role="radio" aria-checked="${d.sport === k}" class="${d.sport === k ? 'on' : ''}" data-psport="${k}" ${EDIT ? 'disabled' : ''}>${icon('s-' + k)}<span>${x.label}</span></button>`).join('')}</div>
    <div class="pb-cover">${d.coverUrl || d.cover ? `<span class="pb-cvi"><img src="${esc(d.coverUrl || cld(d.cover, 'w_600,h_340,c_fill,f_auto,q_auto'))}" alt="Cover photo"><button type="button" class="cm-x" data-pcoverx aria-label="Remove cover photo">${icon('x')}</button></span>`
      : `<label class="pb-cv">${icon('image')}<span><b>Add a cover photo</b><small>Optional. Plans with a photo get noticed more.</small></span><input type="file" accept="image/*" data-pcover hidden></label>`}</div>
    <div class="pb-rows">
      <button type="button" class="prow3${ERR.venue ? ' bad' : ''}" data-pgo="where">${icon('pin')}<span class="pr-l">Where</span><span class="pr-v">${where}${ferr('venue')}</span>${icon('right')}</button>
      <button type="button" class="prow3${ERR.date || ERR.time ? ' bad' : ''}" data-pgo="when">${icon('cal')}<span class="pr-l">When</span><span class="pr-v">${when}${ferr('date') || ferr('time')}</span>${icon('right')}</button>
      <div class="prow3 st${ERR.cap ? ' bad' : ''}">${icon('users')}<span class="pr-l">${who}</span><span class="pr-v"><b>Total</b><small>${note}</small>${ferr('cap')}</span>
        <span class="step"><button type="button" data-pcap="-1" aria-label="One fewer" ${cap <= min ? 'disabled' : ''}>−</button><output aria-live="polite">${cap || '–'}</output><button type="button" data-pcap="1" aria-label="One more" ${cap >= 50 ? 'disabled' : ''}>+</button></span></div>
      ${fmtF ? `<div class="pb-fmt">${seg('c_' + fmtF.k, fmtF.opts.map(o => [o, o]), d.cfg[fmtF.k] || '')}</div>` : ''}
    </div>
    <div class="pb-kind"><span class="pb-lab">Plan type</span>${seg('kind', Object.entries(KINDS), d.kind)}</div>
    ${kindF}
    <details class="pmore${moreBad ? ' bad' : ''}" ${d.more || moreBad ? 'open' : ''}><summary>More options<small>${esc(moreSummary(d))}</small>${icon('down')}</summary><div class="pm-b">${more}</div></details>
    <div class="pb-go"><button type="button" class="btn" data-ppreview>${EDIT ? 'Preview changes' : 'Preview plan'}</button></div>
  </div>`;
}
const moreSummary = d => [SPORTS[d.sport].fields.filter(f => !f.players && !f.text).map(f => d.cfg[f.k]).filter(Boolean).join(', '), d.dur ? durTxt(+d.dur) : '', d.skill, d.mode === 'approval' ? 'I approve' : 'Anyone can join', d.plays ? '' : 'Organising only'].filter(Boolean).join(' · ');
/* where: type a venue or tap one people already use */
function whereHTML() {
  const d = DRAFT, seen = new Map();
  (PLANS || []).filter(p => SPORTS[p.sport]).sort((a, b) => (b.sport === d.sport) - (a.sport === d.sport)).forEach(p => { const k = (p.venue + '|' + (p.area || '')).toLowerCase(); if (!seen.has(k)) seen.set(k, p); });
  const sugg = [...seen.values()].slice(0, 6);
  return `<div class="pf-top"><button type="button" class="ib sm" data-pgo="board" aria-label="Back">${icon('left')}</button><h2 class="serif">Where?</h2></div>
    ${inp('Venue', 'venue', `maxlength="60" placeholder="${esc(SPORTS[d.sport].venue)}" autocomplete="off" enterkeyhint="next"`, d.venue)}
    <label class="fld"><span>Area or city ${opt}</span><input data-pin="area" maxlength="60" placeholder="e.g. Bopal, Ahmedabad" data-suggest="cities" autocomplete="off" value="${esc(d.area)}"><div class="sugg" hidden></div></label>
    ${sugg.length ? `<p class="pb-lab">Venues people use</p><div class="vlist">${sugg.map(p => `<button type="button" class="vopt" data-pvenue="${esc(p.venue)}|${esc(p.area || '')}">${icon('pin')}<span><b>${esc(p.venue)}</b>${p.area ? `<small>${esc(p.area)}</small>` : ''}</span></button>`).join('')}</div>` : ''}
    <button type="button" class="btn ghost wide" data-pmyloc>${icon('locate')}${DRAFT.geo === 'me' ? 'Map pin set to where you are' : "I'm at the venue: use my location"}</button>
    <p class="fine">We find the venue on the map when you publish, so people can see it on Map. Typing a venue doesn't book it.</p>
    <div class="pb-go"><button type="button" class="btn" data-pgo="board">Done</button></div>`;
}
/* when: quick picks fill both date and time; or set your own */
function quickTimes() {
  const t = todayISO(), now = new Date(), h = now.getHours(), dow = now.getDay(), out = [];
  if (h < 17) out.push(['Today evening', t, '18:00']);
  out.push(['Tomorrow morning', addDays(t, 1), '07:00'], ['Tomorrow evening', addDays(t, 1), '18:00']);
  const sat = dow === 6 ? (h < 6 ? 0 : 1) : dow === 0 ? (h < 6 ? 0 : 6) : 6 - dow;
  const wd = addDays(t, sat); if (wd !== addDays(t, 1) || true) out.push([`${new Date(wd + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long' })} morning`, wd, '07:00']);
  const seen = new Set(); return out.filter(([, a, b]) => !seen.has(a + b) && seen.add(a + b));
}
const whenHTML = () => `<div class="pf-top"><button type="button" class="ib sm" data-pgo="board" aria-label="Back">${icon('left')}</button><h2 class="serif">When?</h2></div>
  <div class="qtimes">${quickTimes().map(([l, a, b]) => `<button type="button" class="qt${DRAFT.date === a && DRAFT.time === b ? ' on' : ''}" data-pwhen="${a}|${b}"><b>${l}</b><small>${esc(whenTxt({ date: a, time: b }))}</small></button>`).join('')}</div>
  <p class="pb-lab">Or pick your own</p>
  <div class="prow">${inp('Date', 'date', `type="date" min="${todayISO()}" max="${addDays(todayISO(), 180)}"`, DRAFT.date)}${inp('Start time', 'time', 'type="time"', DRAFT.time)}</div>
  <div class="pb-go"><button type="button" class="btn" data-pgo="board">Done</button></div>`;
const tourneyHTML = () => { const d = DRAFT; return `<div class="pf-top"><button type="button" class="ib sm" data-pgo="board" aria-label="Back">${icon('left')}</button><h2 class="serif">Tournament</h2></div>
  <div class="fld"><span>Entry</span>${seg('teams', [['solo', 'Individuals'], ['teams', 'Teams']], d.teams)}</div>
  ${d.teams === 'teams' ? inp('Players per team *', 'teamSize', 'type="number" inputmode="numeric" min="2" max="15"', d.teamSize) : ''}
  ${inp(`Entry fee (₹) ${opt}`, 'fee', 'type="number" inputmode="numeric" min="0" placeholder="Empty = free entry"', d.fee)}
  ${inp(`Registration closes ${opt}`, 'deadline', `type="date" min="${todayISO()}"`, d.deadline)}
  ${inp(`Prize ${opt}`, 'prize', 'maxlength="120" placeholder="e.g. Trophy + ₹2,000"', d.prize)}
  ${area(`Rules or match format ${opt}`, 'rules', 'rows="2" maxlength="300" placeholder="e.g. 6 overs a side, knockout"', d.rules)}
  <div class="pb-go"><button type="button" class="btn" data-pgo="board">Done</button></div>`; };
function autoTitle(d) {
  const S = SPORTS[d.sport]; if (!S || !d.date) return '';
  const day = new Date(d.date + 'T00:00:00').toLocaleDateString('en-IN', { weekday: 'long' }), h = d.time ? +d.time.slice(0, 2) : -1;
  return `${day}${h < 0 ? '' : h < 12 ? ' morning' : h < 17 ? ' afternoon' : ' evening'} ${S.label.toLowerCase()}`;
}
/* board events: every value lives in DRAFT, so nothing is lost when panels open and close */
document.addEventListener('input', e => {
  const k = e.target.dataset && e.target.dataset.pin; if (!k || !DRAFT) return; const v = e.target.value.trim();
  if (k.startsWith('c_')) DRAFT.cfg[k.slice(2)] = v; else DRAFT[k] = v; delete ERR[k];
  if (k === 'date' || k === 'time') { const t = $('#pbody [data-pin="title"]'); if (t) t.placeholder = autoTitle(DRAFT); }
});
document.addEventListener('toggle', e => { if (DRAFT && e.target.classList && e.target.classList.contains('pmore')) DRAFT.more = e.target.open; }, true);
function boardClick(d, t) {
  const redraw = () => planStep('board', true);
  if (d.psport) { pickSport(d.psport); buzz(8); return redraw(); }
  if (d.pgo) { ({ where: ['venue'], when: ['date', 'time'], tourney: ['teamSize', 'fee', 'deadline'] }[d.pgo] || []).forEach(k => delete ERR[k]); if (d.pgo === 'board') ERR = Object.keys(ERR).length ? checkDraft() : ERR; return planStep(d.pgo); }
  if (d.pcap) { const min = DRAFT.plays ? 2 : 1; DRAFT.cap = String(Math.min(50, Math.max(min, (+DRAFT.cap || min) + +d.pcap))); DRAFT.capTouched = true; delete ERR.cap; buzz(6); return redraw(); }
  if (d.pset) {
    const [k, v] = d.pset.split('|'), d0 = DRAFT;
    if (k === 'plays') { d0.plays = v === '1'; if (!d0.plays && +d0.cap > 50) d0.cap = '50'; }
    else if (k.startsWith('c_')) { const f = SPORTS[d0.sport].fields.find(x => 'c_' + x.k === k), cur = d0.cfg[f.k]; d0.cfg[f.k] = cur === v && !f.players ? '' : v; if (f.players && !d0.capTouched) d0.cap = String(presetsFor(d0)[0]); else if (f.players && d0.capTouched && f.players[v] && !EDIT) { d0.cap = String(f.players[v][0]); } }
    else if (['dur', 'booked'].includes(k)) d0[k] = d0[k] === v ? '' : v; // optional: tap again to clear
    else d0[k] = v;
    delete ERR[k]; buzz(6); return planStep(t.closest('#pbody').dataset.step, true);
  }
  if (d.pvenue) { const [v, a] = d.pvenue.split('|'); DRAFT.venue = v; DRAFT.area = a; delete ERR.venue; return planStep('board'); }
  if (d.pwhen) { const [a, b] = d.pwhen.split('|'); DRAFT.date = a; DRAFT.time = b; delete ERR.date; delete ERR.time; buzz(6); return planStep('board'); }
  if ('ppreview' in d) { ERR = checkDraft(); return planStep(Object.keys(ERR).length ? 'board' : 'preview'); }
}
/* the plan document exactly as it is stored (and shown in the preview) */
function asPlan(d) {
  const S = SPORTS[d.sport], int = x => x === '' || x == null ? undefined : parseInt(x, 10), cfg = {};
  S.fields.forEach(f => { if (d.cfg[f.k]) cfg[f.k] = String(d.cfg[f.k]).slice(0, 40); if (f.custom && d.cfg[f.k] === 'Custom' && d.cfg[f.k + 'X']) cfg[f.k + 'X'] = String(d.cfg[f.k + 'X']).slice(0, 10); });
  const k = d.kind, first = firstName(), going = EDIT ? { ...(EDIT.going || {}) } : {};
  if (d.plays) going[ME.uid] = going[ME.uid] || first; else delete going[ME.uid];
  const p = { sport: d.sport, cfg, title: (d.title || autoTitle(d)).slice(0, 70), venue: d.venue, date: d.date, time: d.time, tz: Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Kolkata',
    cap: int(d.cap), plays: !!d.plays, kind: k, skill: d.skill || 'All levels', mode: d.mode, status: EDIT ? EDIT.status || 'open' : 'open',
    uid: ME.uid, name: EDIT ? EDIT.name : first, going, req: EDIT ? { ...(EDIT.req || {}) } : {},
    area: d.area || undefined, dur: int(d.dur), booked: S.book && d.booked ? d.booked : undefined, note: d.note || undefined,
    cost: ['contrib', 'sponsored', 'fun'].includes(k) ? int(d.cost) : undefined, pay: k === 'contrib' ? d.pay : undefined, costNote: k === 'contrib' && d.costNote ? d.costNote : undefined,
    sponsor: k === 'sponsored' && d.sponsor ? d.sponsor : undefined, fee: k === 'tourney' ? int(d.fee) : undefined, teams: k === 'tourney' ? d.teams : undefined,
    teamSize: k === 'tourney' && d.teams === 'teams' ? int(d.teamSize) : undefined, deadline: k === 'tourney' && d.deadline ? d.deadline : undefined,
    prize: k === 'tourney' && d.prize ? d.prize : undefined, rules: k === 'tourney' && d.rules ? d.rules : undefined,
    city: EDIT ? EDIT.city : (MEMBER && MEMBER.city) || undefined, cover: d.cover || undefined, demo: ME.bot ? true : undefined, lat: d.lat ?? undefined, lng: d.lat != null ? d.lng : undefined };
  Object.keys(p).forEach(x => p[x] === undefined && delete p[x]);
  return p;
}
function checkDraft() {
  const d = DRAFT, S = SPORTS[d.sport], e = {}, t = todayISO(), num = x => /^\d+$/.test(String(x)) ? +x : NaN;
  S.fields.forEach(f => { if (f.req && !d.cfg[f.k]) e['c_' + f.k] = `Choose the ${f.label.toLowerCase()}.`;
    if (f.custom && d.cfg[f.k] === 'Custom' && !(+d.cfg[f.k + 'X'] > 0 && +d.cfg[f.k + 'X'] <= 200)) e['c_' + f.k] = 'Enter the distance in km.'; });
  if (d.venue.length < 2) e.venue = 'Add where you are playing.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.date) || d.date < t) e.date = 'Pick a day from today onwards.'; else if (d.date > addDays(t, 180)) e.date = 'Plans can be up to 6 months ahead.';
  if (!e.date && !/^\d{2}:\d{2}$/.test(d.time)) e.time = 'Add a start time.'; else if (!e.date && new Date(d.date + 'T' + d.time) < new Date()) e.time = 'That time has already passed.';
  const cap = num(d.cap), have = EDIT ? Object.keys(EDIT.going || {}).filter(u => u !== ME.uid).length + (d.plays ? 1 : 0) : (d.plays ? 1 : 0);
  if (!(cap >= (d.plays ? 2 : 1) && cap <= 50)) e.cap = d.plays ? 'Between 2 and 50 people, including you.' : 'Between 1 and 50 people.';
  else if (cap < have) e.cap = `${have} people have already joined. Remove someone first to go lower.`;
  if (d.kind === 'contrib' && !(num(d.cost) >= 1 && num(d.cost) <= 100000)) e.cost = 'Enter the cost per person in rupees.';
  if (d.cost !== '' && isNaN(num(d.cost)) && ['contrib', 'sponsored', 'fun'].includes(d.kind)) e.cost = 'Use whole rupees, like 150.';
  if (d.kind === 'tourney') {
    if (d.teams === 'teams' && !(num(d.teamSize) >= 2 && num(d.teamSize) <= 15)) e.teamSize = 'Between 2 and 15 players per team.';
    if (d.fee !== '' && !(num(d.fee) >= 0 && num(d.fee) <= 100000)) e.fee = 'Use whole rupees, like 200.';
    if (d.deadline && (d.deadline < t || (d.date && d.deadline > d.date))) e.deadline = 'Pick a day between today and the day of the plan.';
  }
  if (d.link && !/^https:\/\/\S+$/.test(d.link)) e.link = 'The link should start with https://';
  return e;
}
const previewHTML = () => `<div class="pf-top"><button type="button" class="ib sm" data-pstep="form" aria-label="Back to details">${icon('left')}</button><h2 class="serif">Preview</h2></div>
  <p class="pf-sub">This is exactly how your plan will look in the Feed.</p>${planCard({ ...asPlan(DRAFT), id: '', _img: DRAFT.coverUrl }, true)}
  <div class="pf-acts"><button class="btn ghost" data-pstep="form">Edit details</button><button class="btn" data-ppublish>${EDIT ? 'Save changes' : 'Publish plan'}</button></div>`;
let PDONE = '';
const doneHTML = () => `<div class="pdone"><span class="pdone-i">${icon('check')}</span><h2 class="serif">${EDIT ? 'Plan updated' : 'Plan published'}</h2>
  <p class="pf-sub">${EDIT ? 'Everyone who opens the Feed sees the new details.' : 'People can now see it in the Feed and join.'}</p>
  <div class="pf-acts"><button class="btn ghost" data-pshare="${PDONE}">${icon('share')}Share</button><button class="btn" data-pview="${PDONE}">View plan</button></div></div>`;
const geoKey = d => (d.venue + '|' + d.area).toLowerCase();
async function geocode(d) {
  try { const ctl = new AbortController(), t = setTimeout(() => ctl.abort(), 6000);
    const r = await fetch('https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=in&q=' + encodeURIComponent(d.venue + (d.area ? ', ' + d.area : '')), { signal: ctl.signal }); clearTimeout(t);
    const [h] = await r.json(); return h ? { lat: +(+h.lat).toFixed(5), lng: +(+h.lon).toFixed(5) } : null; } catch { return null; }
}
function pickMyLoc(b) {
  if (!navigator.geolocation) return toast('Location is not available on this device.');
  b.disabled = true;
  navigator.geolocation.getCurrentPosition(pos => { DRAFT.lat = +pos.coords.latitude.toFixed(5); DRAFT.lng = +pos.coords.longitude.toFixed(5); DRAFT.geo = 'me'; DRAFT.geoK = geoKey(DRAFT); b.disabled = false; b.lastChild.textContent = 'Map pin set to where you are'; toast('The map pin is where you are now.'); },
    () => { b.disabled = false; toast('Location is off. Allow it for this site in your browser settings.'); }, { enableHighAccuracy: true, timeout: 10000 });
}
async function publishPlan(b) {
  if (b.disabled) return; ERR = checkDraft(); if (Object.keys(ERR).length) return planStep('board');
  b.disabled = true; b.textContent = EDIT ? 'Saving…' : 'Publishing…';
  try {
    const c = await getCloud();
    if (DRAFT.coverFile) { b.textContent = 'Uploading photo…'; const r = await c.upload(DRAFT.coverFile); if (r.type !== 'image') throw new Error('cover'); DRAFT.cover = r.url; DRAFT.coverFile = null; b.textContent = EDIT ? 'Saving…' : 'Publishing…'; }
    if (DRAFT.geoK !== geoKey(DRAFT) && !(EDIT && DRAFT.geoK === undefined && DRAFT.lat != null && EDIT.venue === DRAFT.venue && EDIT.area === DRAFT.area)) {
      b.textContent = 'Finding the venue on the map…'; const g = await geocode(DRAFT); DRAFT.lat = g ? g.lat : null; DRAFT.lng = g ? g.lng : null; DRAFT.geo = ''; DRAFT.geoK = geoKey(DRAFT); b.textContent = EDIT ? 'Saving…' : 'Publishing…';
    }
    const p = asPlan(DRAFT);
    if (EDIT) { await c.updatePlan(EDIT.id, p, DRAFT.link, LINKS[EDIT.id] || ''); PDONE = EDIT.id; } else PDONE = await c.addPlan(p, DRAFT.link);
    LINKS[PDONE] = DRAFT.link; PLANS = null; buzz(16); planStep('done');
  } catch (e) {
    console.error('publish', e); b.disabled = false; b.textContent = EDIT ? 'Save changes' : 'Publish plan';
    toast(e && e.code === 'permission-denied' ? 'The database refused this plan (permission-denied). The Firestore rules need updating.' : e && e.message === 'cover' ? 'The cover must be a photo.' : `Could not publish (${(e && (e.code || e.message)) || 'unknown error'}). Try again.`);
  }
}
function sharePlan(id) {
  const p = findPlan(id) || asPlan(DRAFT), url = location.href.split('#')[0] + '#/plan/' + id, text = `${p.title} · ${whenTxt(p)} · ${p.venue}`;
  if (navigator.share) navigator.share({ title: p.title, text, url }).catch(() => {});
  else navigator.clipboard.writeText(`${text}\n${url}`).then(() => toast('Link copied'), () => toast('Could not copy the link'));
}
/* joining, asking, leaving */
async function planGo(id, act, btn) {
  const p = findPlan(id); if (!p || !ME) return;
  btn.disabled = true; const first = firstName();
  try {
    const c = await getCloud(); await (act === 'join' ? c.join(id, ME.uid, first) : act === 'req' ? c.request(id, ME.uid, first) : c.leave(id, ME.uid));
    p.going = { ...(p.going || {}) }; p.req = { ...(p.req || {}) };
    if (act === 'join') p.going[ME.uid] = first; else if (act === 'req') p.req[ME.uid] = first; else { delete p.going[ME.uid]; delete p.req[ME.uid]; }
    if (act === 'join' && !(id in LINKS)) LINKS[id] = await c.planLink(id).catch(() => '');
    buzz(16); toast(act === 'join' ? `You're in: ${p.title}` : act === 'req' ? 'Request sent. The host will reply.' : 'Done. Your spot is free for someone else.');
  } catch (e) { toast(act === 'leave' ? 'Could not update. Try again.' : 'Could not join. It may be full or closed. Try again.'); PLANS = PLANS && PLANS.length ? PLANS : null; loadPlans().then(() => refreshPlan(id)); return; }
  refreshPlan(id);
}
/* host tools */
function manageHTML(p) {
  const going = Object.entries(p.going || {}), req = Object.entries(p.req || {}), cap = p.cap || 0, full = cap && going.length >= cap, st = p.status || 'open';
  const row = (uid, nm, acts) => `<li class="prow2"><span class="ava"><i>${esc((nm || '?')[0].toUpperCase())}</i></span><span class="pnm">${esc(nm)}${uid === ME.uid ? ' (you)' : ''}</span>${acts}</li>`;
  return `<h2 class="serif">${esc(p.title)}</h2><p class="pf-sub">${going.length} of ${cap} joined · ${st === 'open' ? 'open for joining' : st === 'closed' ? 'joining closed' : 'cancelled'}</p>
    ${req.length ? `<h3 class="h3">Requests</h3><ul class="plist">${req.map(([u, n]) => row(u, n, `<button class="btn sm ghost" data-pdec="${p.id}|${u}">Decline</button><button class="btn sm" data-pacc="${p.id}|${u}" ${full ? 'disabled title="The plan is full"' : ''}>Accept</button>`)).join('')}</ul>` : ''}
    <h3 class="h3">Going</h3>${going.length ? `<ul class="plist">${going.map(([u, n]) => row(u, n, u === ME.uid ? '' : `<button class="btn sm ghost" data-prem="${p.id}|${u}">Remove</button>`)).join('')}</ul>` : '<p class="fine">Nobody yet.</p>'}
    <div class="pmng">${st !== 'cancelled' ? `<button class="btn ghost" data-pedit="${p.id}">${icon('edit')}Edit details</button>
      <button class="btn ghost" data-pstatus="${p.id}|${st === 'open' ? 'closed' : 'open'}">${st === 'open' ? 'Close joining' : 'Reopen joining'}</button>
      <button class="btn ghost danger" data-pstatus="${p.id}|cancelled">Cancel plan</button>` : ''}
      <button class="btn ghost danger" data-pdel="${p.id}">${icon('trash')}Delete plan</button></div>`;
}
async function hostAct(kind, arg, btn) {
  const [id, u] = arg.split('|'), p = findPlan(id); if (!p) return;
  if (kind === 'status' && u === 'cancelled' && !await ask('Cancel this plan? Everyone who joined will see it as cancelled.', 'Cancel plan')) return;
  btn.disabled = true;
  try {
    const c = await getCloud();
    if (kind === 'acc') { await c.accept(id, u, p.req[u]); p.going = { ...p.going, [u]: p.req[u] }; p.req = { ...p.req }; delete p.req[u]; }
    if (kind === 'dec') { await c.decline(id, u); p.req = { ...p.req }; delete p.req[u]; }
    if (kind === 'rem') { if (!await ask(`Remove ${p.going[u]} from this plan?`, 'Remove')) { btn.disabled = false; return; } await c.removeFrom(id, u); p.going = { ...p.going }; delete p.going[u]; }
    if (kind === 'status') { await c.setPlanStatus(id, u); p.status = u; }
    buzz(12);
  } catch (e) { btn.disabled = false; return toast(kind === 'acc' ? 'Could not accept. The plan may be full.' : 'Could not update. Try again.'); }
  const m = $('#sheet [data-mgr]'); if (m) m.innerHTML = manageHTML(p);
  refreshPlan(id);
}


/* ---------- posts: photos and videos, people tagged ---------- */
let POSTS = null, PUNSUB = null;
const POSTC = {}, PEOPLE = {};
const tms = x => x && x.seconds ? x.seconds * 1000 : Date.now();
const ago = t => { const s = (Date.now() - t) / 1000; return s < 60 ? 'just now' : s < 3600 ? `${Math.floor(s / 60)} min ago` : s < 86400 ? `${Math.floor(s / 3600)} hr ago` : s < 604800 ? `${Math.floor(s / 86400)} d ago` : new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
/* Cloudinary resizes on the fly: small squares for grids, phone-sized for the feed */
const cld = (url, tr) => String(url).replace('/upload/', `/upload/${tr}/`);
const jpg = u => u.replace(/\.[a-z0-9]+$/i, '.jpg');
const thumb = m => m.type === 'video' ? jpg(cld(m.url, 'so_0,w_400,h_400,c_fill,q_auto')) : cld(m.url, 'w_400,h_400,c_fill,f_auto,q_auto');
const full = m => m.type === 'video' ? cld(m.url, 'q_auto') : cld(m.url, 'w_1080,c_limit,f_auto,q_auto');
const poster = m => jpg(cld(m.url, 'so_0,w_1080,c_limit,q_auto'));
function mediaHTML(p) {
  const m = p.media || []; if (!m.length) return '';
  const r = m[0].w && m[0].h ? Math.max(.8, Math.min(1.91, m[0].w / m[0].h)) : 1;
  return `<div class="pm" style="--r:${r.toFixed(3)}">${m.map(x => `<div class="pm-i">${x.type === 'video'
    ? `<video src="${esc(full(x))}" poster="${esc(poster(x))}" controls playsinline preload="none"></video>`
    : `<img src="${esc(full(x))}" alt="${esc(p.text ? p.text.slice(0, 80) : 'Photo by ' + p.name)}" loading="lazy">`}</div>`).join('')}</div>${m.length > 1 ? `<p class="pm-n">${m.length} items · swipe to see all</p>` : ''}`;
}
function postCard(p) {
  const tags = Object.entries(p.tags || {}), mine = ME && p.uid === ME.uid, tagged = ME && ME.uid in (p.tags || {});
  return `<article class="po" id="po-${p.id}">
    <header class="po-h"><a href="#/u/${p.uid}" class="po-a">${avatar(p.name, p.photo)}<span><b>${esc(p.name)}</b><small>${ago(tms(p.createdAt))}${p.city ? ' · ' + esc(p.city) : ''}</small></span></a>
      ${mine || (ME && ME.admin) ? `<button class="ib sm" data-xpost="${p.id}" aria-label="Delete post">${icon('trash')}</button>` : `<button class="ib sm" data-report="post|${p.id}" aria-label="Report post">${icon('info')}</button>`}</header>
    ${mediaHTML(p)}
    ${p.text ? `<p class="po-t">${esc(p.text)}</p>` : ''}
    ${tags.length ? `<p class="po-tags">${icon('users')}<span>with ${tags.map(([u, n]) => `<a href="#/u/${u}">${esc(n)}</a>`).join(', ')}</span></p>` : ''}
    ${p.planId ? `<a class="po-plan" href="#/plan/${p.planId}">${icon('cal')}<span>${esc(p.planTitle || 'See the plan')}</span>${icon('right')}</a>` : ''}
    <div class="po-f">${likeBtn(p)}${tagged && !mine ? `<button class="lnk po-untag" data-untag="${p.id}">Remove my tag</button>` : ''}</div>
  </article>`;
}
const sigPost = p => JSON.stringify([p.text, p.tags, p.planTitle, p.media && p.media.length, ME && ME.admin, Object.keys(p.likes || {}).length, ME && ME.uid in (p.likes || {})]);
/* update a list in place: new items slide in, removed ones go, unchanged ones (and playing videos) are left alone */
function patch(box, items, html, sig) {
  const want = new Set(items.map(x => x.id)), had = !!box.querySelector(':scope > [data-k]');
  [...box.children].forEach(e => { if (!e.dataset.k || !want.has(e.dataset.k)) e.remove(); });
  let prev = null;
  items.forEach(x => {
    const s = sig(x), mk = () => { const t = document.createElement('template'); t.innerHTML = html(x).trim(); const el = t.content.firstElementChild; el.dataset.k = x.id; el.dataset.s = s; return el; };
    let el = box.querySelector(`:scope > [data-k="${x.id}"]`);
    if (el && el.dataset.s !== s) { const n = mk(); el.replaceWith(n); el = n; }
    if (!el) { el = mk(); if (had && !reduce()) el.classList.add('fresh'); }
    const pos = prev ? prev.nextElementSibling : box.firstElementChild;
    if (pos !== el) box.insertBefore(el, pos);
    prev = el;
  });
}
const postsEmpty = () => `<div class="fempty">${feedArt()}<h3>No posts yet</h3><p>Share a photo or video from your last plan, and tag who was there.</p></div>`;
const likes = p => Object.keys(p.likes || {}).length;
const likeBtn = (p, tile) => { const on = ME && ME.uid in (p.likes || {}), n = likes(p);
  return `<button class="like${on ? ' on' : ''}${tile ? ' t' : ''}" data-like="${p.id}" aria-pressed="${!!on}" aria-label="${on ? 'Unlike' : 'Like'}${n ? `, ${n} like${n === 1 ? '' : 's'}` : ''}">${icon('heart', on ? 'fill' : '')}${!tile && n ? `<span>${n}</span>` : ''}</button>`; };
const dayLabel = t => { const d = new Date(t), iso = new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); return iso === todayISO() ? 'Today' : iso === addDays(todayISO(), -1) ? 'Yesterday' : d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }); };
/* Discover grid tile: photo, heart, and who / what / when over the bottom of the picture */
function postTile(p) {
  const m = (p.media || [])[0], plan = p.planId && findPlan(p.planId), title = p.planTitle || (p.text || '').split('\n')[0] || p.name;
  const n = plan ? Object.keys(plan.going || {}).length : 0, tags = (p.tagIds || []).length;
  return `<article class="pt${m ? '' : ' txt'}${p.act ? ' c-' + catOf(p.act) : ''}">
    <a class="gc-a" href="#/post/${p.id}" aria-label="${esc(title)} by ${esc(p.name)}"></a>
    ${m ? `<img src="${esc(m.type === 'video' ? jpg(cld(m.url, 'so_0,w_600,h_800,c_fill,q_auto')) : cld(m.url, 'w_600,h_800,c_fill,f_auto,q_auto'))}" alt="" loading="lazy">${m.type === 'video' ? `<span class="pt-v">${icon('play')}</span>` : ''}${p.media.length > 1 ? `<span class="pt-n">${icon('layers')}</span>` : ''}` : `<p class="pt-q">${esc((p.text || '').slice(0, 140))}</p>`}
    ${likeBtn(p, true)}
    <div class="pt-o">${avatar(p.name, p.photo, 'ring')}<div><b>${esc(title)}</b><small>${icon('users')}${plan ? `${n} going` : tags ? `with ${tags}` : esc(p.name.split(' ')[0])} · ${dayLabel(tms(p.createdAt))}</small></div></div>
  </article>`;
}
const DS = { tab: 'nearby', people: null };
const myCity = () => ((MEMBER && MEMBER.city) || '').trim();
function discoverPosts() {
  const city = myCity().toLowerCase();
  let l = [...(POSTS || [])];
  if (DS.tab === 'today') l = l.filter(p => dayLabel(tms(p.createdAt)) === 'Today');
  if (DS.tab === 'popular') l.sort((a, b) => likes(b) - likes(a) || tms(b.createdAt) - tms(a.createdAt));
  if (DS.tab === 'nearby' && city) l.sort((a, b) => ((b.city || '').toLowerCase() === city) - ((a.city || '').toLowerCase() === city) || tms(b.createdAt) - tms(a.createdAt));
  return l;
}
const upcoming = () => (PLANS || []).filter(p => visible(p) && !isDone(p) && p.status !== 'cancelled');
/* each section only appears when there is real data for it */
function dSections() {
  const up = upcoming(), others = up.filter(p => !ME || (p.uid !== ME.uid && !(ME.uid in (p.going || {})))), out = {};
  const counts = Object.fromEntries(Object.keys(CATS).map(k => [k, up.filter(p => CATS[k].acts.includes(p.sport)).length]));
  out.acts = `<section class="sec"><h2 class="sec-h">Explore by activity</h2><div class="rail acts">${Object.entries(CATS).map(([k, x]) => `<a class="acard rv c-${k}" href="#/feed?c=${k}"><span class="ac-i">${icon(x.icon)}</span><b>${x.label}</b><small>${counts[k] ? `${counts[k]} upcoming` : 'Start one'}</small></a>`).join('')}</div></section>`;
  const likesA = ((MEMBER && MEMBER.interests) || []).filter(k => SPORTS[k]), pick = likesA.map(k => [k, others.filter(p => p.sport === k)]).find(([, l]) => l.length);
  const soon = pick ? pick[1] : others.slice(0, 8);
  out.because = soon.length ? `<section class="sec"><h2 class="sec-h">${pick ? `Because you like ${esc(SPORTS[pick[0]].label.toLowerCase())}` : 'Happening soon'}<a class="sec-a" href="#/feed${pick ? '?c=' + catOf(pick[0]) + '&s=' + pick[0] : ''}">See all</a></h2><div class="rail">${soon.slice(0, 8).map(planMini).join('')}</div></section>` : '';
  const l = discoverPosts(), title = { nearby: myCity() ? `Moments around ${esc(myCity())}` : 'Latest moments', popular: 'Popular right now', today: 'Shared today' }[DS.tab];
  out.moments = POSTS === null ? `<section class="sec"><h2 class="sec-h">${title}</h2><div class="pgrid2">${'<div class="pt sk"></div>'.repeat(4)}</div></section>`
    : POSTS === false ? emptyX('info', 'Posts could not load', 'Check your connection and try again.', '<button class="btn" data-postsreload>Try again</button>')
    : l.length ? `<section class="sec"><h2 class="sec-h">${title}<span>${l.length}</span></h2><div class="pgrid2" id="postL"></div></section>`
    : DS.tab === 'today' && POSTS.length ? emptyX('cal', 'Nothing shared today yet', 'Be the first to share a moment, or see what people liked most.', '<button class="btn ghost" data-dtab="popular">See popular</button>')
    : emptyX('art', "It's quiet around here", 'No photos or videos yet. Share one from your last plan, or look further afield.', `<button class="btn ghost" data-broaden>Broaden search</button>`);
  const ppl = (DS.people || []).filter(x => !ME || x.uid !== ME.uid).slice(0, 12);
  out.people = ppl.length ? `<section class="sec"><h2 class="sec-h">People you may like</h2><div class="rail ppl">${ppl.map(x => `<a class="person rv" href="#/u/${x.uid}">${avatar(x.name, x.photo, 'lg')}<b>${esc(x.name.split(' ')[0])}</b><small>${esc(x.why || x.city || '')}</small></a>`).join('')}</div></section>` : '';
  return out;
}
function refreshPosts() {
  const box = $('#dBody'); if (!box) return;
  const sec = dSections();
  ['acts', 'because', 'people', 'moments'].forEach(k => { const el = $('#ds-' + k); if (el && el.dataset.h !== sec[k]) { el.dataset.h = sec[k]; el.innerHTML = sec[k]; } });
  const pl = $('#postL'); if (pl) patch(pl, discoverPosts(), postTile, sigPost);
}
/* people from your plans first, then people in your city */
async function loadPeople() {
  const m = new Map();
  (PLANS || []).filter(p => ME && (p.uid === ME.uid || ME.uid in (p.going || {}))).forEach(p => Object.entries(p.going || {}).forEach(([u, n]) => { if (u !== ME.uid && !m.has(u)) m.set(u, { uid: u, name: n, why: 'From your plans' }); }));
  try { if (myCity()) (await (await getCloud()).peopleIn(myCity())).forEach(x => { if (!m.has(x.uid)) m.set(x.uid, { ...x, why: x.city }); else Object.assign(m.get(x.uid), { photo: x.photo, name: x.name }); }); } catch {}
  DS.people = [...m.values()]; refreshPosts();
}
function watchPosts() {
  if (PUNSUB || !ME) return; PUNSUB = 1;
  getCloud().then(c => { PUNSUB = c.watchPosts(ME.uid, list => { POSTS = list; list.forEach(p => { POSTC[p.id] = p; }); refreshPosts(); if (parse().name === 'feed') refreshFeed(); }, () => { PUNSUB = null; if (!POSTS) POSTS = false; refreshPosts(); }); })
    .catch(() => { PUNSUB = null; if (!POSTS) POSTS = false; refreshPosts(); });
}
const stopPosts = () => { if (typeof PUNSUB === 'function') PUNSUB(); PUNSUB = null; POSTS = null; };
V.discover = () => `<header class="thead"><div class="th-t"><h1 class="serif">Discover<span class="spark" aria-hidden="true"><i></i><i></i><i></i></span></h1><p class="th-s">People, plans and moments around you</p></div><div class="tbtns">${bellBtn()}</div></header>
  <div class="dsearch"><label class="sfield">${icon('search')}<input type="search" id="dq" placeholder="Search people, plans, interests" autocomplete="off" enterkeyhint="search" aria-label="Search people, plans and interests"></label><div class="sugbox" id="dsug" hidden></div></div>
  <div class="pad0">${seg2('dtabs', [['nearby', 'Nearby', 'pin'], ['popular', 'Popular', 'flame'], ['today', 'Today', 'cal']], DS.tab, 'data-dtab')}</div>
  <div id="dBody"><div id="ds-acts"></div><div id="ds-because"></div><div id="ds-moments"></div><div id="ds-people"></div></div>`;
V.discover.after = () => { watchPosts(); loadPlans().then(() => { refreshPosts(); if (!DS.people) loadPeople(); }); refreshPosts(); };
/* search suggestions: interests (activities), plans, people */
let DQT;
async function dSuggest(q) {
  const box = $('#dsug'); if (!box) return; q = q.trim().toLowerCase();
  if (q.length < 2) { box.hidden = true; box.innerHTML = ''; return; }
  const acts = Object.entries(SPORTS).filter(([, x]) => x.label.toLowerCase().includes(q)).slice(0, 4);
  const plans = upcoming().filter(p => [p.title, p.venue, p.area].join(' ').toLowerCase().includes(q)).slice(0, 4);
  const row = (href, ic, b, sm) => `<a class="srow" href="${href}">${ic}<span><b>${b}</b>${sm ? `<small>${sm}</small>` : ''}</span></a>`;
  const draw = ppl => { box.innerHTML = (acts.length ? `<p class="sg-h">Interests</p>${acts.map(([k, x]) => row(`#/feed?c=${catOf(k)}&s=${k}`, `<span class="sg-i">${icon('s-' + k)}</span>`, esc(x.label), 'See plans')).join('')}` : '')
      + (plans.length ? `<p class="sg-h">Plans</p>${plans.map(p => row(`#/plan/${p.id}`, `<span class="sg-i">${icon('cal')}</span>`, esc(p.title), esc(whenTxt(p)))).join('')}` : '')
      + (ppl === null ? '<p class="sg-h">People</p><p class="fine">Searching…</p>' : ppl.length ? `<p class="sg-h">People</p>${ppl.map(x => row(`#/u/${x.uid}`, avatar(x.name, x.photo), esc(x.name), esc(x.city || ''))).join('')}` : '')
      || '<p class="fine">No matches. Try another word.</p>'; box.hidden = false; };
  draw(null);
  let ppl = []; try { ppl = await (await getCloud()).findPeople(q); } catch {}
  if ($('#dq') && $('#dq').value.trim().toLowerCase() === q) draw(ppl.filter(x => !ME || x.uid !== ME.uid).slice(0, 5));
}
document.addEventListener('input', e => { if (e.target.id !== 'dq') return; clearTimeout(DQT); DQT = setTimeout(() => dSuggest(e.target.value), 220); });
document.addEventListener('click', e => { const b = $('#dsug'); if (b && !b.hidden && !e.target.closest('.dsearch')) b.hidden = true; });
V.post = (q, id) => head('Post', true) + `<div class="posts one" id="onePost">${POSTC[id] ? postCard(POSTC[id]) : '<div class="po sk"><i></i><i></i><i></i></div>'}</div>`;
V.post.after = async (q, id) => {
  if (POSTC[id]) return;
  let p = null; try { p = await (await getCloud()).post(id); } catch {}
  if (p) POSTC[id] = p; const b = $('#onePost'); if (b && parse().id === id) b.innerHTML = p ? postCard(p) : empty('search', 'Post not found', 'It may have been deleted.', '<a class="btn" href="#/feed">Back to the feed</a>');
};

/* new post: photos/videos + caption + tags (+ the plan it came from) */
let COMP = null, CTAGT;
const MAXIMG = 15e6, MAXVID = 60e6, MAXSEC = 60;
function postSheet() { COMP = { files: [], text: '', tags: {}, planId: '', busy: false, aud: store.aud || 'all', see: {} }; sheet('<div id="cbody"></div>', 'New post'); compDraw(); }
function friends() { /* people from your plans, so tagging is usually one tap */
  const m = new Map(); (PLANS || []).filter(p => ME && (p.uid === ME.uid || ME.uid in (p.going || {}))).forEach(p => Object.entries(p.going || {}).forEach(([u, n]) => u !== ME.uid && m.set(u, n)));
  return [...m].slice(0, 8);
}
function compDraw() {
  const c = COMP, b = $('#cbody'); if (!b || !c) return;
  const mine = (PLANS || []).filter(p => SPORTS[p.sport] && ME && (p.uid === ME.uid || ME.uid in (p.going || {}))).slice(0, 6), fr = friends().filter(([u]) => !(u in c.tags));
  b.innerHTML = `<div class="pb-h"><div><h2 class="serif">New post</h2><p>Share a moment. Tag who was there.</p></div><button type="button" class="ib sm" data-close aria-label="Close">${icon('x')}</button></div>
    <div class="cmedia">${c.files.map((f, i) => `<div class="cm">${f.type === 'video' ? `<video src="${f.url}" muted playsinline preload="metadata"></video><span class="cm-v">${icon('play')}${f.dur ? Math.round(f.dur) + 's' : ''}</span>` : `<img src="${f.prev || f.url}" alt="" data-cmi="${i}">${f.conv ? `<span class="cm-v">${f.prev ? 'Converted' : 'Preparing preview…'}</span>` : ''}`}<button type="button" class="cm-x" data-cmrm="${i}" aria-label="Remove">${icon('x')}</button></div>`).join('')}
      ${c.files.length < 4 ? `<label class="cm add">${icon('camera')}<span>${c.files.length ? 'Add more' : 'Add photos or videos'}</span><small>Up to 4 · videos up to ${MAXSEC}s</small><input type="file" accept="image/*,video/*" multiple data-cfile hidden></label>` : ''}</div>
    <label class="fld"><span>Caption</span><textarea data-ctext rows="3" maxlength="500" placeholder="What happened?">${esc(c.text)}</textarea></label>
    <div class="fld"><span>Tag people</span>
      ${Object.keys(c.tags).length ? `<div class="ctags">${Object.entries(c.tags).map(([u, n]) => `<button type="button" class="chip on" data-ctagrm="${u}" aria-label="Untag ${esc(n)}">${esc(n)}${icon('x')}</button>`).join('')}</div>` : ''}
      ${Object.keys(c.tags).length < 10 ? `${fr.length ? `<div class="ctags sug">${fr.map(([u, n]) => `<button type="button" class="chip" data-ctag="${u}|${esc(n)}">${icon('plus')}${esc(n)}</button>`).join('')}</div>` : ''}
        <input type="search" data-ctagq placeholder="Search people by name" autocomplete="off" enterkeyhint="search"><div class="cres" id="cres"></div>` : '<small>You can tag up to 10 people.</small>'}</div>
    ${mine.length ? `<div class="fld"><span>From a plan? <i class="opt">optional</i></span><div class="seg">${mine.map(p => `<button type="button" class="${c.planId === p.id ? 'on' : ''}" data-cplan="${p.id}">${esc(p.title)}</button>`).join('')}</div></div>` : ''}
    <div class="fld"><span>Who can see this?</span>${seg2('caud', [['all', 'Everyone', 'users'], ['friends', 'Friends', 'heart'], ['some', 'Choose', 'check']], c.aud, 'data-caud')}
      <small>${c.aud === 'all' ? 'Anyone on goIRL.' : c.aud === 'friends' ? `Your ${friendIds().length} friend${friendIds().length === 1 ? '' : 's'} and anyone you tag.` : 'Only the friends you pick, and anyone you tag.'}</small>
      ${c.aud === 'some' ? (friendIds().length ? `<div class="ctags">${friendIds().map(u => { const on = u in c.see; return `<button type="button" class="chip${on ? ' on' : ''}" data-csee="${u}" aria-pressed="${on}">${on ? icon('check') : ''}${esc(fName(u))}</button>`; }).join('')}</div>` : '') : ''}
      ${c.aud !== 'all' && !friendIds().length ? '<small class="warn">You have no friends on goIRL yet, so only people you tag will see it. <a class="lnk" href="#/friends">Find friends</a></small>' : ''}</div>
    <p class="ferr" id="cerr" hidden></p>
    <div class="pb-go"><button type="button" class="btn" data-cpost ${c.busy ? 'disabled' : ''}>${c.busy ? esc(c.busy) : 'Post'}</button></div>`;
}
const vidLen = url => new Promise(res => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => res(v.duration || 0); v.onerror = () => res(0); v.src = url; });
async function compAdd(input) {
  const c = COMP, err = []; if (!c) return;
  for (const f of [...input.files]) {
    if (c.files.length >= 4) { err.push('Up to 4 photos or videos per post.'); break; }
    const type = f.type.startsWith('video/') ? 'video' : f.type.startsWith('image/') ? 'image' : '';
    if (!type) { err.push(`${f.name} isn't a photo or video.`); continue; }
    if (f.size > (type === 'video' ? MAXVID : MAXIMG)) { err.push(`${f.name} is too big (max ${type === 'video' ? '60' : '15'} MB).`); continue; }
    const url = URL.createObjectURL(f), dur = type === 'video' ? await vidLen(url) : 0;
    if (type === 'video' && dur > MAXSEC + 0.5) { URL.revokeObjectURL(url); err.push(`Videos can be up to ${MAXSEC} seconds. That one is ${Math.round(dur)}s.`); continue; }
    c.files.push({ file: f, url, type, dur });
  }
  compDraw(); if (err.length) { const e = $('#cerr'); e.textContent = err.join(' '); e.hidden = false; }
}
async function compPost() {
  const c = COMP, e = $('#cerr'), fail = m => { c.busy = false; compDraw(); const x = $('#cerr'); x.textContent = m; x.hidden = false; };
  if (!c || c.busy) return; c.text = c.text.trim();
  if (!c.files.length && !c.text) { e.textContent = 'Add a photo, a video or a caption.'; e.hidden = false; return; }
  if (c.aud === 'some' && !Object.keys(c.see).length && !Object.keys(c.tags).length) { e.textContent = 'Pick at least one friend who can see it.'; e.hidden = false; return; }
  const cl = await getCloud().catch(() => null); if (!cl) return fail('Could not reach goIRL. Check your connection.');
  const media = [];
  try {
    for (let i = 0; i < c.files.length; i++) {
      const f = c.files[i]; c.busy = `Uploading ${i + 1} of ${c.files.length}…`; compDraw();
      const r = f.up ? await f.up : await cl.upload(f.file, x => { const b = $('#cbody [data-cpost]'); if (b) b.textContent = `Uploading ${i + 1} of ${c.files.length} · ${Math.round(x * 100)}%`; }); /* already uploaded for the preview */
      media.push({ url: r.url, type: r.type, w: r.w, h: r.h });
    }
    c.busy = 'Posting…'; compDraw();
    const plan = c.planId && findPlan(c.planId), tags = Object.fromEntries(Object.entries(c.tags).slice(0, 10));
    const id = await cl.addPost({ uid: ME.uid, name: ME.name ? ME.name.slice(0, 60) : firstName(), photo: ME.photo || undefined, city: (MEMBER && MEMBER.city) || undefined,
      vis: c.aud === 'all' ? ['all'] : [...new Set([ME.uid, ...(c.aud === 'friends' ? friendIds() : Object.keys(c.see)), ...Object.keys(tags)])].slice(0, 300),
      text: c.text.slice(0, 500), media, tags, tagIds: Object.keys(tags), planId: plan ? plan.id : undefined, planTitle: plan ? plan.title : undefined, act: plan ? plan.sport : undefined });
    c.files.forEach(f => URL.revokeObjectURL(f.url)); COMP = null; closeSheet(); buzz(16);
    toast(Object.keys(tags).length ? `Posted. ${Object.keys(tags).length} ${Object.keys(tags).length === 1 ? 'person' : 'people'} tagged.` : 'Posted');
    store.aud = c.aud; PTAB.me = 'posts'; UP[ME.uid] = null;
    if (parse().name !== 'profile') location.hash = '#/profile'; else render(true);
    void id;
  } catch (err) { fail('Could not post. ' + (err.message || 'Try again.')); }
}
async function tagSearch(q) {
  const box = $('#cres'); if (!box) return; if (q.trim().length < 2) { box.innerHTML = ''; return; }
  let list = []; try { list = await (await getCloud()).findPeople(q); } catch { box.innerHTML = '<small>Search is not available right now.</small>'; return; }
  list = list.filter(p => p.uid !== ME.uid && !(p.uid in COMP.tags));
  box.innerHTML = list.length ? list.map(p => `<button type="button" class="prow2 pick" data-ctag="${p.uid}|${esc(p.name)}">${avatar(p.name, p.photo)}<span class="pnm">${esc(p.name)}${p.city ? `<small>${esc(p.city)}</small>` : ''}</span>${icon('plus')}</button>`).join('') : '<small>Nobody with that name yet. They need to sign in to goIRL once.</small>';
}

/* find people */
function peopleSheet() { sheet(`<h2 class="serif">Find people</h2><input type="search" data-pq placeholder="Search by name" autocomplete="off"><div class="cres" id="pres"><small>Type at least 2 letters.</small></div>`, 'Find people'); }
async function peopleSearch(q) {
  const box = $('#pres'); if (!box) return; if (q.trim().length < 2) { box.innerHTML = '<small>Type at least 2 letters.</small>'; return; }
  let list = []; try { list = await (await getCloud()).findPeople(q); } catch { box.innerHTML = '<small>Search is not available right now.</small>'; return; }
  box.innerHTML = list.length ? list.map(p => `<a class="prow2 pick" href="#/u/${p.uid}">${avatar(p.name, p.photo)}<span class="pnm">${esc(p.name)}${p.city ? `<small>${esc(p.city)}</small>` : ''}</span>${icon('right')}</a>`).join('') : '<small>Nobody with that name yet.</small>';
}

/* ---------- activity (the bell): join requests on your plans, people going, posts you're tagged in ---------- */
let NEWS_TAGGED = null;
const seenAt = () => { try { return +localStorage.getItem('goirl.seen') || 0; } catch { return 0; } };
function hasNews() { if (!ME) return false; return incoming().length > 0 || (PLANS || []).some(p => p.uid === ME.uid && Object.keys(p.req || {}).length) || (NEWS_TAGGED || []).some(p => tms(p.createdAt) > seenAt()); }
function bellDot() { document.querySelectorAll('[data-bell]').forEach(b => b.classList.toggle('dot', hasNews())); }
async function loadNews() { try { NEWS_TAGGED = await (await getCloud()).taggedPosts(ME.uid); } catch { NEWS_TAGGED = NEWS_TAGGED || []; } bellDot(); }
function newsSheet() {
  const items = incoming().map(f => ({ t: Date.now(), hot: 1, ic: 'users', href: '#/friends', html: `<b>${esc(otherName(f))}</b> wants to be friends` }));
  (PLANS || []).filter(p => SPORTS[p.sport] && p.uid === ME.uid && p.status !== 'cancelled').forEach(p => {
    Object.values(p.req || {}).forEach(n => items.push({ t: Date.now(), hot: 1, ic: 'users', href: `#/plan/${p.id}`, html: `<b>${esc(n)}</b> asked to join <b>${esc(p.title)}</b>` }));
    const g = Object.keys(p.going || {}).filter(u => u !== ME.uid).length;
    if (g) items.push({ t: startAt(p).getTime(), ic: 'cal', href: `#/plan/${p.id}`, html: `<b>${g}</b> ${g === 1 ? 'person is' : 'people are'} going to <b>${esc(p.title)}</b>` });
  });
  (NEWS_TAGGED || []).forEach(p => items.push({ t: tms(p.createdAt), hot: tms(p.createdAt) > seenAt(), ic: 'tag', href: `#/post/${p.id}`, html: `<b>${esc(p.name)}</b> tagged you in a post<small>${ago(tms(p.createdAt))}</small>` }));
  try { localStorage.setItem('goirl.seen', Date.now()); } catch {}
  sheet(`<h2 class="serif">Activity</h2>${items.length ? `<div class="nlist">${items.sort((a, b) => (b.hot ? 1 : 0) - (a.hot ? 1 : 0) || b.t - a.t).slice(0, 30).map(i => `<a class="nrow${i.hot ? ' hot' : ''}" href="${i.href}">${icon(i.ic)}<span>${i.html}</span>${icon('right')}</a>`).join('')}</div>`
    : '<p class="fine">Nothing yet. Join requests on your plans and posts you are tagged in show up here.</p>'}`, 'Activity');
  bellDot();
}

/* ---------- profiles ---------- */
const PTAB = { me: 'posts', u: 'posts' };
const grid = list => list.length ? `<div class="pgrid">${list.sort((a, b) => tms(b.createdAt) - tms(a.createdAt)).map(p => { POSTC[p.id] = p; const m = (p.media || [])[0];
  return `<a class="gt rv" href="#/post/${p.id}" aria-label="Post: ${esc((p.text || 'photo').slice(0, 40))}">${m ? `<img src="${esc(thumb(m))}" alt="" loading="lazy">${p.media.length > 1 ? `<span class="gt-v">${icon('layers')}</span>` : m.type === 'video' ? `<span class="gt-v">${icon('play')}</span>` : ''}` : `<span class="gt-t">${esc((p.text || '').slice(0, 90))}</span>`}${likes(p) ? `<span class="gt-l">${icon('heart', 'fill')}${likes(p)}</span>` : ''}</a>`; }).join('')}</div>` : '';
const myPlans = uid => (PLANS || []).filter(p => SPORTS[p.sport] && (p.uid === uid || uid in (p.going || {})) && !isDone(p) && p.status !== 'cancelled');
const UP = {}; /* posts and tagged posts per person, loaded when their profile opens */
async function loadUP(uid, force) {
  if (UP[uid] && !force) return UP[uid];
  const c = await getCloud();
  if (ME && uid === ME.uid) {
    const [posts, tagged] = await Promise.all([c.userPosts(uid), c.taggedPosts(uid)]);
    const old = posts.filter(p => !p.vis).map(p => p.id); if (old.length) c.fixVis(old).then(() => old.forEach(id => { const p = posts.find(x => x.id === id); if (p) p.vis = ['all']; })).catch(() => {});
    return UP[uid] = { posts, tagged };
  }
  /* someone else: only posts you're allowed to see, which the live posts list already holds */
  watchPosts(); for (let i = 0; POSTS === null && i < 50; i++) await new Promise(r => setTimeout(r, 200));
  const all = POSTS || [];
  return UP[uid] = { posts: all.filter(p => p.uid === uid), tagged: all.filter(p => (p.tagIds || []).includes(uid)) };
}
let PHOST = false;
function profBody(uid, tab, self) {
  const up = UP[uid];
  if (tab === 'plans') {
    const l = myPlans(uid), host = l.filter(p => p.uid === uid), going = l.filter(p => p.uid !== uid), sv = self ? (PLANS || []).filter(p => store.isGame(p.id) && !l.includes(p) && !isDone(p)) : [];
    const blk = (h, list) => list.length ? `<h3 class="sub-h">${h}<span>${list.length}</span></h3><div class="mlist">${list.map(planMini).join('')}</div>` : '';
    const html = PHOST ? blk('Hosting', host) : blk('Hosting', host) + blk('Going', going) + blk('Saved', sv);
    return html || emptyX('cal', PHOST ? 'Not hosting anything' : 'No upcoming plans', self ? (PHOST ? 'Host a game, dinner or movie and people nearby can join.' : 'Find something to join in the Feed, or host your own.') : 'Nothing coming up right now.',
      self ? `<a class="btn ghost" href="#/feed">Find a plan</a><button class="btn" data-newplan>Host a plan</button>` : '');
  }
  if (!up) return '<div class="pgrid sk">' + '<i></i>'.repeat(6) + '</div>';
  const l = tab === 'tagged' ? up.tagged : up.posts;
  return grid(l) || (tab === 'tagged' ? emptyX('tag', self ? 'No tags yet' : 'Not tagged yet', self ? 'When friends tag you in their photos, they show up here.' : 'Posts this person is tagged in show up here.')
    : emptyX('image', self ? 'Share your first moment' : 'No posts yet', self ? 'Post photos or videos from your plans and tag who was there.' : 'Their photos and videos will show up here.', self ? '<button class="btn" data-newpost>Share a photo</button>' : ''));
}
const counts = uid => UP[uid] ? { posts: UP[uid].posts.length, tagged: UP[uid].tagged.length } : null;
const hostCount = uid => (PLANS || []).filter(p => p.uid === uid && p.status !== 'cancelled' && !isDone(p)).length;
const ptabs = (k, tab) => seg2(k === 'me' ? 'ptabsMe' : 'ptabsU', [['posts', 'Posts', 'image'], ['tagged', 'Tagged', 'tag'], ['plans', 'Plans', 'cal']], tab, 'data-ptab2', k + '|');
const statCard = uid => `<div class="pst2">${[['plans', myPlans(uid).length, 'Upcoming', 'cal'], ['hosting', hostCount(uid), 'Hosting', 'users'], ['posts', counts(uid) ? counts(uid).posts : '–', 'Posts', 'image']].map(([k, n, l, ic]) =>
  `<button type="button" data-pstat="${k}">${icon(ic)}<b>${n}</b><span>${l}</span></button>`).join('')}</div>`;
const meTop = (p, self) => `<div class="phd">
    <div class="phd-av">${self ? `<label class="avup" aria-label="Change profile photo">${avatar(p ? p.name : '?', p && p.photo, 'xl')}<span class="avup-i">${icon('camera')}</span><input type="file" accept="image/*" data-avup hidden></label>` : avatar(p ? p.name : '?', p && p.photo, 'xl')}${hostCount(p ? p.uid : '') ? `<span class="me3-b" title="Hosting plans">${icon('crown')}</span>` : ''}</div>
    <div class="phd-t"><h1 class="serif">${p ? esc(p.name) : '…'}${p && p.bot ? '<i class="demo">Demo account</i>' : ''}</h1>${p && p.username ? `<p class="uname">@${esc(p.username)}</p>` : self ? `<button class="lnk uclaim" data-uname>${icon('plus')}Claim your @username</button>` : ''}${p && p.city ? `<p class="me3-c">${icon('pin')}${esc(p.city)}</p>` : ''}</div>
    <span class="phd-b">${self ? `<button class="btn sm ghost" data-editprof aria-label="Edit profile">${icon('edit')}</button>` : p && p.uid ? friendBtn(p.uid, p.name) : ''}</span></div>
  ${p && p.bio ? `<p class="pbio">${esc(p.bio)}</p>` : self ? '<button class="pbio add" data-editprof>+ Add a short bio so people know what you are into</button>' : ''}
  ${!self && p && p.uid && ME && p.uid !== ME.uid ? `<button class="lnk rep" data-report="user|${p.uid}">${icon('info')}Report</button>` : ''}`;
async function setAvatar(f) {
  if (!f.type.startsWith('image/') || f.size > MAXIMG) return toast('Choose a photo under 15 MB.');
  const box = $('.avup'); if (box) box.classList.add('busy'); toast('Uploading photo…');
  try {
    const c = await getCloud(), r = await c.upload(f); if (r.type !== 'image') throw 0;
    const url = cld(r.url, 'w_400,h_400,c_fill,g_face,f_auto,q_auto'), me = PEOPLE[ME.uid] || {};
    await c.savePerson(ME.uid, { name: ME.name, photo: url, city: MEMBER && MEMBER.city, bio: me.bio });
    ME.photo = url; PEOPLE[ME.uid] = { ...me, uid: ME.uid, name: ME.name, photo: url }; toast('Profile photo updated'); render(true);
  } catch { if (box) box.classList.remove('busy'); toast("Couldn't upload that photo. Try another one."); }
}
const myCard = () => ({ uid: ME.uid, name: ME.name || 'You', photo: ME.photo, bio: (PEOPLE[ME.uid] || {}).bio, username: (PEOPLE[ME.uid] || {}).username, city: MEMBER && MEMBER.city });
const cover = (btns, back) => `<div class="pcov"><span class="pcov-p" aria-hidden="true">${icon('s-games')}${icon('s-dining')}${icon('s-movie')}${icon('s-sports')}</span><div class="pcov-b">${back ? `<button class="ib sq" data-back aria-label="Back">${icon('left')}</button>` : '<span></span>'}<span class="tbtns">${btns}</span></div></div>`;
V.profile = () => {
  if (!ME) return head('Profile', false);
  return `${cover(`<button class="ib sq" data-settings aria-label="Settings">${icon('gear')}</button>`)}
    <div class="pad0 ptop" id="meTop">${meTop(myCard(), true)}</div>
    <div class="pad0" id="pstat">${statCard(ME.uid)}</div>
    <div class="pad0" id="pfun">${funStrip()}</div>
    <div class="pad0" id="ptabsW">${ptabs('me', PTAB.me)}</div>
    <div class="pad0 pbody" id="profBody">${profBody(ME.uid, PTAB.me, true)}</div>`;
};
const settingsSheet = () => sheet(`<h2 class="serif">Settings</h2><div class="pick">
      ${ME && ME.bot ? '' : '<button class="pick-r" data-editme><b>Your details</b><small>City, gender, date of birth, what you like doing</small></button>'}
      <a class="pick-r" href="privacy.html"><b>Privacy</b><small>What the app stores and who can see it</small></a>
      ${ME && ME.admin ? '<a class="pick-r" href="admin.html"><b>Admin console</b><small>Users, plans, reports and analytics</small></a>' : ''}
      <button class="pick-r" data-usignout><b>Sign out</b></button>
${ME && ME.bot ? '' : `<button class="pick-r danger" data-udelete><b>Delete account</b><small>Removes your account, profile and posts</small></button>`}</div>`, 'Settings');
const editProfSheet = () => { const me = myCard(); sheet(`<h2 class="serif">Edit profile</h2>
    <form class="pform" data-editprof>${field('About you', `<textarea name="bio" rows="3" maxlength="120" placeholder="e.g. Weekend cricketer, always up for biryani">${esc(me.bio || '')}</textarea>`, 'Up to 120 characters. Everyone signed in can see it.')}
    ${field('City', `<input name="city" maxlength="60" value="${esc(me.city || '')}" data-suggest="cities" autocomplete="off"><div class="sugg" hidden></div>`)}
    <p class="ferr" id="eperr" hidden></p><button class="btn" type="submit">Save</button></form>`, 'Edit profile'); };
async function saveProf(f) {
  const bio = f.elements.bio.value.trim().slice(0, 120), city = f.elements.city.value.trim().slice(0, 60), b = f.querySelector('[type=submit]');
  if (!city) { const e = $('#eperr'); e.textContent = 'Add your city.'; e.hidden = false; return; }
  b.disabled = true; b.textContent = 'Saving…';
  try { const c = await getCloud(); await c.savePerson(ME.uid, { name: ME.name, photo: ME.photo, city, bio }); if (!ME.bot && city !== (MEMBER && MEMBER.city)) { await c.saveMember(ME.uid, { city }, false); MEMBER = { ...MEMBER, city }; }
    PEOPLE[ME.uid] = { ...(PEOPLE[ME.uid] || {}), uid: ME.uid, name: ME.name, photo: ME.photo, city, bio }; closeSheet(); toast('Profile saved'); render(true); }
  catch (e) { b.disabled = false; b.textContent = 'Save'; const x = $('#eperr'); x.textContent = 'Could not save. Check your connection.'; x.hidden = false; }
}
V.profile.after = () => { if (!ME) return; loadPlans(); loadHist(); if (!PEOPLE[ME.uid]) getCloud().then(c => c.person(ME.uid)).then(p => { if (p) { PEOPLE[ME.uid] = p; const t = $('#meTop'); if (t) t.innerHTML = meTop(myCard(), true); } }).catch(() => {}); loadUP(ME.uid, true).then(() => refreshMine()).catch(() => { const b = $('#profBody'); if (b && PTAB.me !== 'plans') b.innerHTML = empty('info', 'Could not load posts', 'Check your connection and try again.'); }); };
const uTop = p => `<div class="pad0 ptop" id="uTop">${meTop(p, false)}</div><div class="pad0" id="pstat">${p ? statCard(p.uid) : ''}</div><div class="pad0" id="bondW">${p && p.uid ? bond(p.uid) : ''}</div>`;
V.u = (q, uid) => {
  if (ME && uid === ME.uid) { history.replaceState(null, '', '#/profile'); return V.profile(); }
  const tab = PTAB.u;
  return `${cover('', true)}${uTop(PEOPLE[uid] || { uid })}
    <div class="pad0" id="ptabsW">${ptabs('u', tab)}</div><div class="pad0 pbody" id="profBody">${profBody(uid, tab, false)}</div>`;
};
V.u.after = async (q, uid) => {
  if (ME && uid === ME.uid) return V.profile.after();
  loadPlans(); loadHist();
  try { const c = await getCloud(); if (!PEOPLE[uid]) PEOPLE[uid] = await c.person(uid); await loadUP(uid, true); } catch {}
  const r = parse(); if (r.name !== 'u' || r.id !== uid) return;
  if (!PEOPLE[uid]) { $('#view').innerHTML = head('', true) + empty('search', 'Person not found', 'They may have deleted their account.', '<a class="btn" href="#/feed">Back to the feed</a>'); return; }
  const t = $('#uTop'); if (t) t.innerHTML = meTop(PEOPLE[uid], false); const st = $('#pstat'); if (st) st.innerHTML = statCard(uid); document.title = PEOPLE[uid].name + ' · goIRL'; refreshMine();
};
function refreshMine() {
  const r = parse(), self = r.name === 'profile', uid = self ? ME && ME.uid : r.id; if (!uid) return;
  const k = self ? 'me' : 'u', b = $('#profBody'), st = $('#pstat');
  if (b) b.innerHTML = profBody(uid, PTAB[k], self); if (st) st.innerHTML = statCard(uid);
  const fu = $('#pfun'); if (fu) fu.innerHTML = funStrip(); const bw = $('#bondW'); if (bw) bw.innerHTML = bond(uid);
  const t = self ? $('#meTop') : $('#uTop'); if (t) t.innerHTML = meTop(self ? myCard() : PEOPLE[uid] || { uid }, self);
}

/* ---------- router ---------- */
const scrollMem = {};
let cur = '';
function parse() { const h = location.hash.slice(1) || '/feed'; const [path, qs] = h.split('?'); const parts = path.split('/').filter(Boolean); return { name: parts[0] || 'feed', id: parts[1] ? decodeURIComponent(parts[1]) : '', q: new URLSearchParams(qs || ''), key: h }; }
const NAV = { feed: 'feed', plan: 'feed', discover: 'feed', map: 'map', chats: 'chats', chat: 'chats', post: 'profile', u: 'profile', profile: 'profile', friends: 'profile', add: 'profile' };
function render(keepScroll) {
  let r = parse();
  if (!V[r.name]) { history.replaceState(null, '', '#/feed'); r = parse(); } /* old travel links and typos land on the Feed */
  const view = $('#view'), v = V[r.name];
  if (cur) scrollMem[cur] = scrollY;
  const prevName = cur.split('?')[0].split('/')[1] || 'feed';
  closeSheet(); stopMsgs(); if (LMAP) { LMAP.remove(); LMAP = LME = null; }
  view.className = 'view v-' + r.name; view.innerHTML = v(r.q, r.id);
  document.body.dataset.view = r.name;
  document.querySelectorAll('#nav a').forEach(a => { const on = a.dataset.nav === NAV[r.name]; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (v.after && ME) v.after(r.q, r.id);
  moveGlass(); chatDot();
  const restore = keepScroll || (['feed', 'discover', 'profile'].includes(r.name) && scrollMem[r.key] != null);
  scrollTo(0, restore ? (scrollMem[r.key] ?? scrollY) : 0);
  if (!keepScroll && !reduce() && prevName !== r.name) {
    view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter');
    [...view.querySelectorAll('.gc, .po, .gt')].filter(e => e.getBoundingClientRect().top < innerHeight).slice(0, 8)
      .forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 60 + i * 50, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
  }
  const h = view.querySelector('h1'); document.title = (h && h.textContent.trim() ? h.textContent.trim() + ' · ' : '') + 'goIRL';
  cur = r.key;
}
addEventListener('hashchange', () => render());
/* keyboard: hide the tab bar and Post button while typing, keep the chat bar and sheets above the keyboard,
   Enter moves to the next field (or sends / searches), and the focused field scrolls into view */
if (window.visualViewport) {
  const vv = visualViewport; let tall = vv.height;
  const kb = () => { tall = Math.max(tall, vv.height); const open = vv.height < tall - 150 && /INPUT|TEXTAREA/.test((document.activeElement || {}).tagName || '');
    document.documentElement.style.setProperty('--kb', Math.max(0, innerHeight - vv.height - vv.offsetTop) + 'px'); document.documentElement.style.setProperty('--vvh', vv.height + 'px'); document.body.classList.toggle('kb', open); };
  vv.addEventListener('resize', kb); vv.addEventListener('scroll', kb); addEventListener('orientationchange', () => { tall = 0; setTimeout(kb, 400); });
  document.addEventListener('focusout', () => setTimeout(kb, 120));
}
document.addEventListener('focusin', e => { const t = e.target; if (!t.matches('input:not([type=checkbox]):not([type=radio]),textarea')) return; setTimeout(() => { if (document.activeElement === t) t.scrollIntoView({ block: 'center', behavior: reduce() ? 'auto' : 'smooth' }); }, 320); });
document.addEventListener('keydown', e => {
  const t = e.target; if (e.key !== 'Enter' || e.isComposing || !t.matches('input')) return;
  const hint = t.getAttribute('enterkeyhint');
  if (hint === 'search' || hint === 'done') { if (!t.form || hint === 'search') { e.preventDefault(); t.blur(); } return; }
  if (hint === 'next') { const box = t.closest('form, #sheet, .view'), all = box ? [...box.querySelectorAll('input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=file]),textarea,select')].filter(x => !x.disabled && x.offsetParent) : [], n = all[all.indexOf(t) + 1];
    e.preventDefault(); n ? n.focus() : t.blur(); }
});

/* ---------- taps ---------- */
document.addEventListener('click', async e => {
  const t = e.target.closest('button,a'); if (!t) return;
  /* Android: hand Google Maps links to the Maps app (Chrome intent), falling back to the website if the app is missing */
  if (t.href && t.href.startsWith('https://www.google.com/maps') && /Android/i.test(navigator.userAgent)) { e.preventDefault(); location.href = `intent://${t.href.slice(8)}#Intent;scheme=https;package=com.google.android.apps.maps;S.browser_fallback_url=${encodeURIComponent(t.href)};end`; return; }
  /* iPhone/iPad: try the Google Maps app; if the page is still showing after a moment, the app isn't installed, so open the website */
  if (t.href && t.href.startsWith('https://www.google.com/maps') && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))) {
    e.preventDefault(); const web = t.href, left = () => clearTimeout(tm), tm = setTimeout(() => { document.removeEventListener('visibilitychange', left); if (!document.hidden) location.href = web; }, 1500);
    document.addEventListener('visibilitychange', left, { once: true }); location.href = 'comgooglemapsurl://' + web.slice(8); return; }
  const d = t.dataset;
  if ('close' in d) return closeSheet();
  if ('back' in d) { history.length > 1 ? history.back() : (location.hash = '#/feed'); return; }
  /* accounts */
  if ('gsignin' in d) { t.disabled = true; t.lastChild.textContent = 'Opening Google…'; getCloud().then(c => c.signIn()).catch(err => { toast(err.code === 'auth/popup-closed-by-user' ? 'Sign-in was cancelled.' : 'Sign-in failed. Check your connection and try again.'); gate('on'); }); return; }
  if ('gretry' in d) { location.reload(); return; }
  if ('usignout' in d) { userSignOut(); return; }
  if ('udelete' in d) return sheet(`<h2 class="serif">Delete your account?</h2><p>This permanently deletes your goIRL account, your profile and your posts. Plans you host stay until you delete them. Google may ask you to sign in again to confirm.</p><div class="pf-acts"><button class="btn ghost" data-close>Cancel</button><button class="btn danger" data-udeleteok>Delete</button></div>`, 'Delete account');
  if ('udeleteok' in d) { t.disabled = true; getCloud().then(c => c.deleteAccount()).then(() => { closeSheet(); store.clearAll(); toast('Your account was deleted'); }).catch(err => { t.disabled = false; toast('Could not delete: ' + (err.code === 'auth/popup-closed-by-user' ? 'sign-in was cancelled' : 'try again')); }); return; }
  if ('editme' in d) { gate('edit', MEMBER || {}); return; }
  if ('obclose' in d) { gate('off'); return; }
  /* plans */
  if ('newplan' in d) { planSheet(); return; }
  if ('newany' in d) { if (!ME) return; sheet(`<h2 class="serif">Post</h2><div class="pnew">
      <button class="pnew-o" data-newplan><span>${icon('cal')}</span><b>Post a plan</b><small>A game, dinner or movie people can join</small></button>
      <button class="pnew-o" data-newpost><span>${icon('camera')}</span><b>Share a moment</b><small>Photos or videos, for everyone or just friends</small></button></div>`, 'Post'); return; }
  if ('preload' in d) { stopPlans(); refreshFeed(); loadPlans(); return; }
  if ('pcoverx' in d && DRAFT) { if (DRAFT.coverUrl) URL.revokeObjectURL(DRAFT.coverUrl); DRAFT.coverUrl = ''; DRAFT.coverFile = null; DRAFT.cover = ''; planStep('board', true); return; }
  if (t.closest('#pbody') && (d.psport || d.pgo || d.pcap || d.pset || d.pvenue || d.pwhen || 'ppreview' in d)) { boardClick(d, t); return; }
  if (d.pstep) { planStep(d.pstep === 'form' ? 'board' : d.pstep); return; }
  if ('ppublish' in d) { publishPlan(t); return; }
  if (d.pshare) { sharePlan(d.pshare); return; }
  if ('locate' in d) { locate(t); return; }
  if ('uname' in d) { unameSheet(); return; }
  if ('actas' in d) { actSheet(); return; }
  if (d.actto) { actAs(d.actto); return; }
  if (d.report) { const [type, id] = d.report.split('|'); reportSheet(type, id); return; }
  if (d.noticex) { try { localStorage.setItem('goirl.nx', d.noticex); } catch {} const n = $('.notice'); if (n) n.remove(); return; }
  if (d.fadd) { const [u, n] = d.fadd.split('|'); frAct('add', t, u, n); return; }
  if (d.facc) { frAct('acc', t, d.facc); return; }
  if (d.fdec) { frAct('drop', t, d.fdec, '', 'Request declined'); return; }
  if (d.fcan) { frAct('drop', t, d.fcan, '', 'Request cancelled'); return; }
  if (d.fmenu) { const f = (FR || []).find(x => x.id === d.fmenu); if (f) sheet(`<h2 class="serif">${esc(otherName(f))}</h2><p class="pf-sub">Friends since ${esc(sinceTxt(f))}.</p><div class="pf-acts"><button class="btn ghost" data-close>Keep</button><button class="btn danger" data-funf="${f.id}">Remove friend</button></div>`, 'Friend'); return; }
  if (d.funf) { closeSheet(); frAct('drop', t, d.funf, '', 'Removed from friends'); return; }
  if ('myshare' in d) { const h = (PEOPLE[ME.uid] || {}).username, url = location.href.split('#')[0] + '#/add/' + h, text = `Add me on goIRL: @${h}`;
    navigator.share ? navigator.share({ title: 'goIRL', text, url }).catch(() => {}) : navigator.clipboard.writeText(`${text}\n${url}`).then(() => toast('Link copied'), () => toast(url)); return; }
  if (d.caud) { COMP.aud = d.caud; compDraw(); return; }
  if (d.csee) { COMP.see[d.csee] ? delete COMP.see[d.csee] : (COMP.see[d.csee] = 1); compDraw(); return; }
  if ('retry' in d) { render(true); return; }
  if ('pmyloc' in d) { pickMyLoc(t); return; }
  if (d.pview) { closeSheet(); EDIT = null; location.hash = '#/plan/' + d.pview; return; }
  if (d.pjoin || d.preq) { const p = findPlan(d.pjoin || d.preq); if (p && payNow(p)) return joinSheet(p); planGo(d.pjoin || d.preq, d.pjoin ? 'join' : 'req', t); return; }
  if (d.pjoinc) { const [id, a] = d.pjoinc.split('|'); closeSheet(); planGo(id, a, t); return; }
  if (d.gsave) { const on = store.toggleGame(d.gsave); buzz(10); document.querySelectorAll(`[data-gsave="${d.gsave}"]`).forEach(b => { b.outerHTML = gameSaveBtn(d.gsave); });
    document.querySelectorAll(`[data-gsave="${d.gsave}"]`).forEach(b => { b.classList.add('pop'); }); toast(on ? 'Saved. Find it under Saved in the Feed.' : 'Removed from saved plans'); if (FF.saved) refreshFeed(); return; }
  if ('fsearch' in d) { FSEARCH = true; $('#fhead').classList.add('srch'); $('#fsr').hidden = false; setTimeout(() => $('#fq').focus(), 60); return; }
  if ('fsearchx' in d) { FSEARCH = false; $('#fq').value = ''; $('#fhead').classList.remove('srch'); const r = $('#fsr'); r.innerHTML = ''; r.hidden = true; return; }
  if (d.ffx) { if (d.ffx === 'spots' || d.ffx === 'saved') FF[d.ffx] = false; else FF[d.ffx] = ''; if (d.ffx === 'q') { const q = $('#fq'); if (q) q.value = ''; } buzz(6); refreshFeed(); return; }
  if ('myplans' in d) { const l = myPlansAll(); sheet(`<h2 class="serif">Your plans</h2><p class="pf-sub">Plans you're hosting, going to or have asked to join.</p>${l.length ? `<div class="mlist">${l.map(planRow).join('')}</div>` : emptyX('cal', 'No plans yet', 'Join something nearby or host your own.', '<button class="btn" data-newplan>Host a plan</button>')}`, 'Your plans'); return; }
  if (d.fq) { if (d.fq === 'today' || d.fq === 'weekend') FF.date = FF.date === d.fq ? '' : d.fq; else FF[d.fq] = !FF[d.fq]; buzz(8); refreshFeed(); return; }
  if (d.ff) { const [k, v] = d.ff.split('|'); FF[k] = v; const sh = $('#sheet .sh'); if (sh) { const g = sh.querySelector('.sh-grip'), top = sh.scrollTop; sh.innerHTML = ''; sh.append(g); sh.insertAdjacentHTML('beforeend', filterSheet()); sh.scrollTop = top; } refreshFeed(); return; }
  if ('freset' in d) { Object.assign(FF, { q: '', date: '', price: '', kind: '', skill: '', spots: false, saved: false }); FSEARCH = false; closeSheet(); if (parse().q.get('s') || parse().q.get('c')) { location.hash = '#/feed'; } else render(true); return; }
  if ('fcitysheet' in d) { sheet(citySheet(), 'Choose city'); return; }
  if ('fcity' in d) { FF.city = d.fcity; closeSheet(); refreshFeed(); return; }
  if (d.pleave) { const p = findPlan(d.pleave); if (p && ME.uid in (p.going || {}) && !await ask('Leave this plan? Your spot will open up for someone else.', 'Leave')) return; planGo(d.pleave, 'leave', t); return; }
  if (d.pmanage) { const p = findPlan(d.pmanage); if (p) sheet(`<div data-mgr="${p.id}">${manageHTML(p)}</div>`, 'Manage plan'); return; }
  if (d.pedit) { const p = findPlan(d.pedit); if (p) { closeSheet(); setTimeout(() => planSheet(p), reduce() ? 0 : 230); } return; }
  if (d.pacc) { hostAct('acc', d.pacc, t); return; }
  if (d.pdec) { hostAct('dec', d.pdec, t); return; }
  if (d.prem) { hostAct('rem', d.prem, t); return; }
  if (d.pstatus) { hostAct('status', d.pstatus, t); return; }
  if (d.pdel) { if (!await ask('Delete this plan for everyone? This cannot be undone.', 'Delete')) return; t.disabled = true; getCloud().then(c => c.deletePlan(d.pdel)).then(() => { closeSheet(); PLANS = (PLANS || []).filter(x => x.id !== d.pdel); delete EXTRA[d.pdel]; if (parse().name === 'plan') location.hash = '#/feed'; else refreshFeed(); toast('Plan deleted'); }, () => { t.disabled = false; toast('Could not delete. Try again.'); }); return; }
  /* posts */
  if ('newpost' in d) { postSheet(); return; }
  if ('bell' in d) { newsSheet(); return; }
  if ('settings' in d) { settingsSheet(); return; }
  if ('editprof' in d) { editProfSheet(); return; }
  if (d.like) { const p = POSTC[d.like] || (POSTS || []).find(x => x.id === d.like); if (!p) return; const on = !(ME.uid in (p.likes || {}));
    p.likes = { ...(p.likes || {}) }; on ? p.likes[ME.uid] = true : delete p.likes[ME.uid]; buzz(8);
    const upd = () => { document.querySelectorAll(`[data-like="${d.like}"]`).forEach(b => { b.outerHTML = likeBtn(p, b.classList.contains('t')); }); document.querySelectorAll(`[data-like="${d.like}"]`).forEach(b => on && b.classList.add('pop')); };
    upd(); getCloud().then(c => c.like(d.like, ME.uid, on)).catch(() => { on ? delete p.likes[ME.uid] : p.likes[ME.uid] = true; upd(); toast('Could not save your like. Try again.'); }); return; }
  if (d.dtab) { DS.tab = d.dtab; const sb = document.querySelector(`#dtabs [data-dtab="${d.dtab}"]`); if (sb) segSet(sb); buzz(6); refreshPosts(); return; }
  if ('broaden' in d) { DS.tab = 'popular'; FF.city = ''; render(true); return; }
  if ('people' in d) { peopleSheet(); return; }
  if ('postsreload' in d) { stopPosts(); render(true); return; }
  if (d.cmrm != null) { const [f] = COMP.files.splice(+d.cmrm, 1); URL.revokeObjectURL(f.url); compDraw(); return; }
  if (d.ctag) { const [u, n] = d.ctag.split('|'); if (Object.keys(COMP.tags).length < 10) COMP.tags[u] = n; buzz(6); compDraw(); $('#cbody [data-ctagq]')?.focus({ preventScroll: true }); return; }
  if (d.ctagrm) { delete COMP.tags[d.ctagrm]; compDraw(); return; }
  if (d.cplan) { COMP.planId = COMP.planId === d.cplan ? '' : d.cplan; compDraw(); return; }
  if ('cpost' in d) { compPost(); return; }
  if (d.xpost) { if (!await ask('Delete this post for everyone?', 'Delete')) return; t.disabled = true; getCloud().then(c => c.deletePost(d.xpost)).then(() => { Object.values(UP).forEach(x => { x.posts = x.posts.filter(p => p.id !== d.xpost); x.tagged = x.tagged.filter(p => p.id !== d.xpost); }); delete POSTC[d.xpost]; toast('Post deleted'); if (parse().name === 'post') history.back(); else { refreshPosts(); refreshMine(); } }, () => { t.disabled = false; toast('Could not delete. Try again.'); }); return; }
  if (d.untag) { t.disabled = true; getCloud().then(c => c.untag(d.untag, ME.uid)).then(() => { const p = POSTC[d.untag]; if (p) { p.tags = { ...p.tags }; delete p.tags[ME.uid]; } toast('Tag removed'); const el = $('#po-' + d.untag); if (el && p) el.outerHTML = postCard(p); }, () => { t.disabled = false; toast('Could not remove the tag. Try again.'); }); return; }
  if (d.ptab2) { const [k, v] = d.ptab2.split('|'); PTAB[k] = v; PHOST = false; segSet(t); buzz(6); refreshMine(); return; }
  if (d.pstat) { const k = parse().name === 'profile' ? 'me' : 'u', v = d.pstat === 'posts' ? 'posts' : 'plans'; PTAB[k] = v; PHOST = d.pstat === 'hosting'; const tb = document.querySelector(`#ptabsW [data-ptab2="${k}|${v}"]`); if (tb) segSet(tb); buzz(6); refreshMine(); $('#ptabsW').scrollIntoView({ behavior: reduce() ? 'auto' : 'smooth', block: 'start' }); return; }
});
document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault();
  if (f.dataset.onboard) { saveOnboard(f); return; }
  if ('unamef' in f.dataset) { saveUname(f); return; }
  if (f.dataset.reportf) { sendReport(f); return; }
  if (f.dataset.chatf) { const i = f.t, t = i.value.trim(), id = f.dataset.chatf; if (!t || !ME) return; i.value = '';
    getCloud().then(c => c.send(id, ME.uid, (ME.name || firstName()).slice(0, 60), t)).catch(err => { if (!i.value) i.value = t; toast(err && err.code === 'permission-denied' ? 'The database refused the message. Publish the latest Firestore rules.' : 'Message not sent. Check your connection and try again.'); }); return; }
  if ('editprof' in f.dataset) { saveProf(f); return; }
  if ('fcityf' in f.dataset) { const v = f.elements.city.value.trim(); if (v) { FF.city = v.slice(0, 60); closeSheet(); refreshFeed(); } return; }
});
document.addEventListener('input', e => {
  const t = e.target;
  if ('ctext' in t.dataset && COMP) COMP.text = t.value;
  if ('ctagq' in t.dataset) { clearTimeout(CTAGT); CTAGT = setTimeout(() => tagSearch(t.value), 250); }
  if ('pq' in t.dataset) { clearTimeout(CTAGT); CTAGT = setTimeout(() => peopleSearch(t.value), 250); }
});
document.addEventListener('change', e => {
  if ('avup' in e.target.dataset) { const f = e.target.files[0]; e.target.value = ''; if (f) setAvatar(f); return; }
  if ('pcover' in e.target.dataset && DRAFT) { const f = e.target.files[0]; if (!f) return; if (!f.type.startsWith('image/') || f.size > MAXIMG) return toast('Choose a photo under 15 MB.');
    if (DRAFT.coverUrl) URL.revokeObjectURL(DRAFT.coverUrl); DRAFT.coverFile = f; DRAFT.coverUrl = URL.createObjectURL(f); planStep('board', true); return; }
  if ('cfile' in e.target.dataset) compAdd(e.target); });
document.addEventListener('keydown', e => { if (e.key === 'Escape' && !$('#sheet').hidden) closeSheet(); });

/* ---------- accounts: everyone signs in ---------- */
let ME = undefined, MEMBER = null, pushT = null;
const G_LOGO = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.2-8.5 2.2-6.3 0-11.6-4.1-13.5-9.7l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>';
function gate(state, msg) {
  const g = $('#gate'); document.body.classList.toggle('gated', state !== 'off');
  if (state === 'off') { g.hidden = true; g.innerHTML = ''; return; }
  g.hidden = false;
  const ob = state === 'onboard' || state === 'edit'; g.classList.toggle('ob-mode', ob); g.scrollTop = 0; if (ob) requestAnimationFrame(() => wheelInit(g));
  g.innerHTML = `<div class="gate-art gate-bub">${feedArt()}</div><div class="gate-c">
    <span class="gate-logo"><img src="logo.png" alt="goIRL" width="242" height="128"></span>
    ${ob ? '' : `<h1>Make plans.<br>Meet people.</h1>
    <p class="gate-p">Post what you're up to, join others in a tap, and share the moments after.</p>`}
    ${ob ? onboardHTML(msg || {}, state === 'edit')
      : state === 'wait' ? '<p class="gate-wait"><span class="spin"></span>Getting things ready…</p>'
      : state === 'err' ? `<p class="gate-err">${esc(msg)}</p><button class="btn gbtn" data-gretry>Try again</button>`
      : `<ul class="gate-f"><li>${icon('cal')}Join plans</li><li>${icon('camera')}Share moments</li><li>${icon('users')}Tag friends</li></ul>
         <button class="btn gbtn" data-gsignin>${G_LOGO}<span>Continue with Google</span></button>`}
    <p class="gate-s">By continuing you agree to our <a href="privacy.html">privacy policy</a>.</p></div>`;
}
const pushUser = () => { if (!ME || ACTING) return; /* a demo account's saves stay on this phone */ clearTimeout(pushT); pushT = setTimeout(() => getCloud().then(c => c.saveUser(ME.uid, store.snapshot())).catch(() => toast('Could not sync. Your saved plans are kept on this phone.')), 1200); };
const GENDERS = ['Female', 'Male'];
/* three-column scroll wheel for date of birth (replaces the phone's date pop-up) */
const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
function wheelDOB(v) {
  const Y = new Date().getFullYear(), years = []; for (let y = Y; y >= 1920; y--) years.push(y);
  const [yy, mm, dd] = (v || '').split('-').map(Number), col = (k, items, cur, label) => `<div class="wcol" data-col="${k}" tabindex="0" role="listbox" aria-label="${label}" data-init="${cur}">${items.map((t, i) => `<div class="wit" role="option" data-i="${i}">${t}</div>`).join('')}</div>`;
  return `<div class="wheel" data-wheel role="group" aria-labelledby="dobl">
    ${col('d', [...Array(31)].map((_, i) => i + 1), dd ? dd - 1 : 0, 'Day')}${col('m', MONTHS, mm ? mm - 1 : 0, 'Month')}${col('y', years, yy ? Y - yy : Y - 2000, 'Year')}
    <i class="wband" aria-hidden="true"></i></div><input type="hidden" name="dob" value="${esc(v || '')}"><small class="whint">${v ? '' : 'Scroll each column to set your date of birth.'}</small>`;
}
const WH = 44;
function wheelInit(root) {
  root.querySelectorAll('.wcol').forEach(c => { c.scrollTop = (+c.dataset.init || 0) * WH; mark(c); });
}
function mark(c) { const i = Math.round(c.scrollTop / WH); c.querySelectorAll('.wit').forEach(x => x.classList.toggle('on', +x.dataset.i === i)); return i; }
function wheelRead(w) {
  const [d, m, y] = ['d', 'm', 'y'].map(k => mark(w.querySelector(`[data-col=${k}]`))), year = new Date().getFullYear() - y, max = new Date(year, m + 1, 0).getDate();
  const dc = w.querySelector('[data-col=d]'); if (d + 1 > max) { dc.scrollTo({ top: (max - 1) * WH, behavior: 'smooth' }); return; }
  const f = w.closest('form'); f.elements.dob.value = `${year}-${String(m + 1).padStart(2, '0')}-${String(d + 1).padStart(2, '0')}`;
  const h = f.querySelector('.whint'); if (h) h.textContent = '';
}
document.addEventListener('scroll', e => { const c = e.target; if (!c.classList || !c.classList.contains('wcol')) return; mark(c); clearTimeout(c._t); c._t = setTimeout(() => wheelRead(c.closest('.wheel')), 120); }, true);
document.addEventListener('keydown', e => { const c = e.target; if (!c.classList || !c.classList.contains('wcol') || !/Arrow(Up|Down)/.test(e.key)) return; e.preventDefault(); c.scrollBy({ top: e.key === 'ArrowUp' ? -WH : WH, behavior: 'smooth' }); });
document.addEventListener('click', e => { const it = e.target.closest && e.target.closest('.wit'); if (!it) return; const c = it.parentElement; c.scrollTo({ top: +it.dataset.i * WH, behavior: 'smooth' }); });
/* in-app suggestions under a text field (replaces the browser's suggestion pop-up) */
document.addEventListener('input', e => {
  const t = e.target, k = t.dataset && t.dataset.suggest; if (!k) return;
  const box = t.parentElement.querySelector('.sugg'), q = t.value.trim().toLowerCase();
  const hits = q ? CITIES.filter(x => x.toLowerCase().startsWith(q) || x.toLowerCase().includes(' ' + q)).filter(x => x.toLowerCase() !== q).slice(0, 6) : [];
  box.innerHTML = hits.map(x => `<button type="button" class="chip" data-sugg="${esc(x)}">${esc(x)}</button>`).join(''); box.hidden = !hits.length;
});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sugg]'); if (!b) return; const box = b.parentElement, inp = box.parentElement.querySelector('[data-suggest]'); inp.value = b.dataset.sugg; inp.dispatchEvent(new Event('input', { bubbles: true })); box.hidden = true; box.innerHTML = ''; });
const ageOf = dob => { if (!dob) return null; const d = new Date(dob + 'T00:00:00'), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a; };
function onboardHTML(m, editing) {
  const r = (n, v, cur) => `<label class="chk"><input type="radio" name="${n}" value="${esc(v)}" ${cur === v ? 'checked' : ''}><span>${esc(v)}</span></label>`;
  return `<form class="ob" data-onboard="${editing ? 'edit' : 'new'}" novalidate>
    <h1>${editing ? 'Your details' : `Welcome${ME && ME.name ? ', ' + esc(ME.name.split(' ')[0]) : ''}!`}</h1>
    <p class="gate-p">${editing ? 'Update anything that has changed.' : 'A few quick questions so we can show plans near you. Takes about 20 seconds.'}</p>
    <label class="obf"><span>Which city do you live in?</span><input name="city" maxlength="60" autocomplete="off" value="${esc(m.city || '')}" placeholder="e.g. Pune" data-suggest="cities"><div class="sugg" hidden></div></label>
    <fieldset class="obf"><legend>Gender</legend><div class="chips flat ob-seg">${GENDERS.map(g => r('gender', g, m.gender)).join('')}</div></fieldset>
    <div class="obf"><span id="dobl">Date of birth</span>${wheelDOB(m.dob)}</div>
    <fieldset class="obf"><legend>What do you like doing? <small>Pick any</small></legend><div class="chips flat">${Object.entries(SPORTS).map(([k, S]) => `<label class="chk"><input type="checkbox" name="oint" value="${k}" ${(m.interests || []).includes(k) ? 'checked' : ''}><span>${S.label}</span></label>`).join('')}</div></fieldset>
    <p class="gate-err" id="oberr" hidden></p>
    <div class="ob-acts">${editing ? '<button class="btn ghostw obx" type="button" data-obclose>Cancel</button>' : ''}<button class="btn gbtn" type="submit">${editing ? 'Save' : "Let's go"}</button></div>
  </form>`;
}
async function saveOnboard(f) {
  const err = m => { const e = $('#oberr'); e.textContent = m; e.hidden = false; }, fd = new FormData(f);
  const city = (fd.get('city') || '').trim(), gender = fd.get('gender'), dob = fd.get('dob') || '', age = ageOf(dob);
  if (!city) return err('Tell us your city.');
  if (!gender) return err('Choose your gender.');
  if (!dob || age == null || isNaN(age) || age > 110 || age < 0) return err('Enter your date of birth.');
  if (age < 13) return err('goIRL is for people aged 13 and over.');
  const d = { name: ME.name || '', email: ME.email || '', photo: ME.photo || '', city: city.slice(0, 60), gender, dob, interests: fd.getAll('oint').slice(0, 8), profileDone: true };
  const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Saving…';
  try { const c = await getCloud(); await c.saveMember(ME.uid, d, !MEMBER); MEMBER = { ...(MEMBER || {}), ...d }; c.savePerson(ME.uid, { name: ME.name, photo: ME.photo, city: d.city }).catch(() => {}); pushUser(); gate('off'); render(true); if (f.dataset.onboard === 'edit') toast('Details saved'); }
  catch (e) { b.disabled = false; b.textContent = 'Try again'; err('Could not save. Check your connection and try again.'); }
}

store.on(pushUser);
async function userSignOut() {
  clearTimeout(pushT); stopPlans(); stopPosts();
  try { const c = await getCloud(); if (ME) await c.saveUser(ME.uid, store.snapshot()).catch(() => {}); await c.signOut(); } catch {}
  store.clearAll(); MEMBER = null; Object.keys(UP).forEach(k => delete UP[k]); location.hash = '#/feed';
}
function startAuth() {
  gate('wait');
  const slow = setTimeout(() => { if (ME === undefined) gate('err', "Can't reach goIRL right now. Check your internet connection."); }, 12000);
  getCloud().then(c => c.onUser(async u => {
    clearTimeout(slow);
    const first = ME === undefined || (ME && u && ME.uid !== u.uid) || (!ME && u);
    REAL = u; if (!u || (ACTING && u.uid !== ACTING.by)) ACTING = null; ME = ACTING || u;
    if (!u) { stopPlans(); stopPosts(); gate('on'); return; }
    if (first) {
      gate('wait'); MEMBER = null;
      try { const d = await c.loadUser(u.uid); if (d) store.merge(d); } catch {}
      try { MEMBER = await c.member(u.uid); } catch {}
      if (!MEMBER || !MEMBER.profileDone) { gate('onboard', MEMBER || {}); return; }
      c.touch(u.uid, { name: u.name || '', email: u.email || '', photo: u.photo || '' }).catch(() => {});
      const pp = await c.person(u.uid).catch(() => null); if (pp && /res\.cloudinary\.com/.test(pp.photo || '')) u.photo = pp.photo; /* own uploaded photo wins over Google's */
      c.savePerson(u.uid, { name: u.name, photo: u.photo, city: MEMBER.city }).catch(() => {});
    }
    if (!MEMBER || !MEMBER.profileDone) return;
    gate('off'); watchPlans(); watchPosts(); watchFriends(); render(true); loadNews(); meCard(); loadNotices(); actBtn();
    let saved = ''; try { saved = sessionStorage.getItem('goirl.as') || ''; } catch {} if (u.admin && saved && !ACTING) actAs(saved, true);
  })).catch(() => { clearTimeout(slow); gate('err', "Can't reach goIRL right now. Check your internet connection."); });
}

function moveGlass() {
  const n = $('#nav'), a = n.querySelector('a.on'), g = $('#navGlass');
  if (!a) { g.style.opacity = 0; return; }
  const nr = n.getBoundingClientRect(), ar = a.getBoundingClientRect();
  g.style.opacity = 1; g.style.transform = `translateX(${ar.left - nr.left + ar.width / 2 - 14}px)`;
}
addEventListener('resize', () => { const g = $('#navGlass'); g.style.transition = 'none'; moveGlass(); requestAnimationFrame(() => g.style.transition = ''); });
render();
startAuth();
