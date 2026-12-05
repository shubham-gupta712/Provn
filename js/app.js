import { DESTINATIONS as BUILTIN, JOURNEYS as BUILTIN_J } from './data.js';
import { store } from './store.js';
import { scene, heroArt } from './art.js';

/* ---------- basics ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* content: built-in file first, then the live published content from the admin dashboard (cached on the phone) */
let DESTINATIONS = BUILTIN, JOURNEYS = BUILTIN_J, BY = {};
function setContent(places, journeys) {
  DESTINATIONS = places.filter(p => p && p.id && p.name && isFinite(p.lat) && isFinite(p.lng));
  JOURNEYS = journeys.filter(j => j && j.id && Array.isArray(j.stops)).map(j => ({ ...j, stops: j.stops.filter(s => s && s.id) }));
  BY = Object.fromEntries(DESTINATIONS.map(d => [d.id, d]));
  JOURNEYS = JOURNEYS.filter(j => j.stops.length && j.stops.every(s => BY[s.id]));
}
try { const c = JSON.parse(localStorage.getItem('goirl.content')); if (c && c.places && c.places.length) setContent(c.places, c.journeys || []); else setContent(BUILTIN, BUILTIN_J); } catch { setContent(BUILTIN, BUILTIN_J); }
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

export const ALL_INTERESTS = [
  { id: 'mountains', label: 'Mountains', icon: 'mountain' }, { id: 'beaches', label: 'Beaches', icon: 'wave' },
  { id: 'heritage', label: 'Heritage', icon: 'arch' }, { id: 'nature', label: 'Nature', icon: 'leaf' },
  { id: 'adventure', label: 'Adventure', icon: 'boot' },
  { id: 'spirituality', label: 'Spirituality', icon: 'lamp' }, { id: 'roadtrips', label: 'Road trips', icon: 'road' }
];
const INTERESTS = ALL_INTERESTS;
const IL = Object.fromEntries(INTERESTS.map(i => [i.id, i.label]));
export const REGIONS = [
  { id: 'north', label: 'North', sub: 'Himalaya, rivers and old cities' }, { id: 'south', label: 'South', sub: 'Backwaters, temples and hills' },
  { id: 'east', label: 'East', sub: 'Tea gardens, rhinos and islands' }, { id: 'west', label: 'West', sub: 'Deserts, forts and beaches' }];
const RL = Object.fromEntries(REGIONS.map(r => [r.id, r.label]));
const REGION_OF = {};
[['north', 'Jammu and Kashmir,Ladakh,Himachal Pradesh,Punjab,Haryana,Chandigarh,Delhi,Uttarakhand,Uttar Pradesh,Madhya Pradesh'],
 ['south', 'Kerala,Karnataka,Tamil Nadu,Andhra Pradesh,Telangana,Puducherry,Lakshadweep'],
 ['east', 'West Bengal,Odisha,Bihar,Jharkhand,Chhattisgarh,Sikkim,Assam,Arunachal Pradesh,Meghalaya,Nagaland,Manipur,Mizoram,Tripura,Andaman & Nicobar Islands,Andaman and Nicobar Islands'],
 ['west', 'Rajasthan,Gujarat,Maharashtra,Goa,Dadra and Nagar Haveli and Daman and Diu']].forEach(([r, l]) => l.split(',').forEach(st => REGION_OF[st] = r));
const regionOf = d => d.region || REGION_OF[d.state] || '';
/* home tile photos set in the admin dashboard (falls back to the illustrations) */
let HOMECFG = {}; try { HOMECFG = JSON.parse(localStorage.getItem('goirl.home')) || {}; } catch {}
const cfgImg = (kind, id) => HOMECFG[kind] && HOMECFG[kind][id] && HOMECFG[kind][id].url;
const tileArt = (kind, id) => { const u = cfgImg(kind, id); return u ? `<img class="art" src="${esc(u.replace('/image/upload/', '/image/upload/f_auto,q_auto,c_fill,w_420,h_520/'))}" alt="" loading="lazy">` : scene(id); };
const states = () => [...new Set(DESTINATIONS.map(d => d.state))].sort();
const icon = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

/* Wikimedia Commons thumbnails (standard widths) */
const W = [330, 960, 1280];
function src(img, w) {
  if (img.url) return img.url.includes('/image/upload/') ? img.url.replace('/image/upload/', `/image/upload/f_auto,q_auto,c_limit,w_${w}/`) : img.url;
  if (w >= img.w) return `https://upload.wikimedia.org/wikipedia/commons/${img.p.split('/').map(encodeURIComponent).join('/')}`;
  const [a, b, n] = img.p.split('/'), e = encodeURIComponent(n);
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${a}/${b}/${e}/${w}px-${e}`;
}
const srcset = img => img.url && !img.url.includes('/image/upload/') ? '' : W.filter(w => w < img.w).map(w => `${src(img, w)} ${w}w`).join(', ');
function pic(img, { sizes = '100vw', w = 960, eager = false, alt = '', cls = '', label = '' } = {}) {
  if (!img || !(img.url || img.p)) return `<figure class="ph err ${cls}" data-label="${esc(label)}"></figure>`;
  return `<figure class="ph ${cls}" data-label="${esc(label)}"><img src="${src(img, w)}" srcset="${srcset(img)}" sizes="${sizes}" alt="${esc(alt)}" width="${img.w || 960}" height="${img.h || 640}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`;
}
const credit = img => !img ? '' : img.url ? (img.by ? `<p class="credit">Photo: ${esc(img.by)}</p>` : '') : `<a class="credit" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(img.f)}" target="_blank" rel="noopener">Photo: ${esc(img.by)} / Wikimedia Commons</a>`;
document.addEventListener('error', e => { const f = e.target.closest && e.target.closest('figure.ph'); if (e.target.tagName === 'IMG' && f) f.classList.add('err'); }, true);
document.addEventListener('load', e => { const f = e.target.closest && e.target.closest('figure.ph'); if (e.target.tagName === 'IMG' && f) f.classList.add('ok'); }, true);

/* straight-line distance, used only as a rough guide and labelled as such */
const km = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dn = r(b.lng - a.lng); return 2 * R * Math.asin(Math.sqrt(Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2)); };
const fmtKm = n => n < 10 ? '<10 km' : `${Math.round(n / (n > 300 ? 50 : 10)) * (n > 300 ? 50 : 10)} km`;
const gmaps = list => `https://www.google.com/maps/dir/${list.map(p => `${p.lat},${p.lng}`).join('/')}`;

/* ---------- toast & sheet ---------- */
let toastT;
function toast(msg, action) {
  const t = $('#toast'); t.innerHTML = `<span>${esc(msg)}</span>${action ? `<a href="${action.href}">${esc(action.label)}</a>` : ''}`;
  t.hidden = false; t.classList.remove('in'); void t.offsetWidth; t.classList.add('in');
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

/* ---------- shared pieces ---------- */
const saveBtn = (id, cls = '') => { const on = store.isSaved(id); return `<button class="save ${cls}${on ? ' on' : ''}" data-save="${id}" aria-pressed="${on}" aria-label="${on ? 'Remove from saved' : 'Save'} ${esc(BY[id].name)}">${icon('heart')}</button>`; };
function card(d, kind = 'p', sizes = '50vw') {
  return `<article class="card k-${kind}"><a href="#/place/${d.id}" class="card-a" aria-label="${esc(d.name)}, ${esc(d.state)}">
    ${pic(d.img, { sizes, alt: '', label: d.name })}<div class="card-t"><h3>${esc(d.name)}</h3><p>${esc(d.state)}</p></div></a>
    ${saveBtn(d.id)}${kind === 'l' || kind === 'w' ? `<p class="card-sub">${esc(d.tagline)}</p>` : ''}</article>`;
}
const mini = d => `<a class="mini" href="#/place/${d.id}">${pic(d.img, { sizes: '96px', w: 330, label: d.name })}<span><b>${esc(d.name)}</b><small>${esc(d.state)}</small></span></a>`;
const head = (title, back, extra = '') => `<header class="vh${back ? ' has-back' : ''}">${back ? `<button class="ib back" data-back aria-label="Back">${icon('left')}</button>` : ''}<h1>${title}</h1>${extra}</header>`;
const empty = (ic, title, text, cta) => `<div class="empty">${icon(ic)}<h3>${title}</h3><p>${text}</p>${cta || ''}</div>`;

/* ---------- views ---------- */
const V = {};

V.home = () => {
  const feat = DESTINATIONS.filter(d => d.featured), K = ['l', 'p', 'p', 'w', 'p', 'p', 'l', 'p', 'p'];
  const trips = store.trips(), saved = store.saved().map(i => BY[i]).filter(Boolean), recent = store.recent().map(i => BY[i]).filter(Boolean);
  const gems = DESTINATIONS.filter(d => d.gem);
  return `
  <header class="top"><img class="logo" src="logo.png" alt="goIRL" width="242" height="128"><span class="ctx">${icon('pin')}${esc(MEMBER && MEMBER.city || 'India')}</span>
    <button class="ib avatar" data-profile aria-label="Profile">${icon('user')}</button></header>
  <section class="sx search-s"><h1 class="ask">Where do you want to go?</h1>
    <form class="search" role="search" data-search><label class="sr" for="q">Search</label>${icon('search')}
      <input id="q" type="search" placeholder="Places, states, experiences..." autocomplete="off" enterkeyhint="search">
      <a class="ib flt" href="#/discover" aria-label="Browse with filters">${icon('sliders')}</a></form>
    <div class="sres" id="sres" hidden aria-live="polite"></div>
  </section>
  <section class="sx"><h2 class="h2">Explore by interest</h2>
    <div class="rail tiles">${INTERESTS.map(i => `<a class="tile" href="#/discover?i=${i.id}">${tileArt('tiles', i.id)}<span>${i.label}</span></a>`).join('')}</div></section>
  <section class="sx"><h2 class="h2 serif">Explore by region</h2>
    <div class="regions">${REGIONS.map(r => { const n = DESTINATIONS.filter(d => regionOf(d) === r.id).length; return `<a class="rtile" href="#/discover?r=${r.id}">${tileArt('regions', r.id)}<span><b>Explore ${r.label.toLowerCase()}</b><small>${esc(r.sub)} · ${n} place${n === 1 ? '' : 's'}</small></span></a>`; }).join('')}</div></section>
  <section class="sx journeys"><div class="h2row"><h2 class="h2 serif">Plan a journey</h2></div>
    <div class="rail jr">${JOURNEYS.map(journeyCard).join('')}</div></section>
  <section class="sx"><div class="h2row"><h2 class="h2 serif">Worth the journey</h2><a class="more" href="#/discover">View all</a></div>
    <div class="ed">${feat.map((d, i) => card(d, K[i % K.length], K[i % K.length] === 'p' ? '50vw' : '100vw')).join('')}</div></section>
  ${trips.length ? `<section class="sx"><h2 class="h2">Continue planning</h2>${tripRow(trips[0])}</section>` : ''}
  ${saved.length ? `<section class="sx"><div class="h2row"><h2 class="h2">Your saved places</h2><a class="more" href="#/saved">See all</a></div><div class="rail minis">${saved.slice(0, 8).map(mini).join('')}</div></section>`
    : `<section class="sx"><div class="tip">${icon('heart')}<p>Tap the heart on any place to save it. Saved places appear here and under Saved.</p></div></section>`}
  ${recent.length > 1 ? `<section class="sx"><h2 class="h2">Recently explored</h2><div class="rail minis">${recent.map(mini).join('')}</div></section>` : ''}
  ${gems.length ? `<section class="sx"><div class="h2row"><h2 class="h2 serif">Hidden gems</h2></div><p class="lede">Quieter places that reward the extra effort to reach them.</p>
    <div class="rail gems">${gems.map(d => card(d, 'g', '70vw')).join('')}</div></section>` : ''}
  <footer class="foot">Photos credited on each place page. <a href="privacy.html">Privacy</a></footer>`;
};

function journeyCard(j) {
  const stops = j.stops.map(s => BY[s.id]), days = j.stops.reduce((a, s) => a + (+s.days || 1), 0);
  return `<article class="jc"><a href="#/journey/${j.id}" class="jc-a">${pic(stops[0].img, { sizes: '80vw', label: stops[0].name })}
    <div class="jc-b"><h3>${esc(j.title)}</h3><p>${esc(j.sub)}</p>
    <ol class="route">${stops.map(s => `<li>${esc(s.name)}</li>`).join('')}</ol>
    <span class="dur">${icon('cal')}Suggested pace: ${days} days</span><span class="btn sm">View itinerary</span></div></a></article>`;
}
function tripRow(t) {
  const ids = t.days.flat(), n = ids.length;
  return `<a class="trow" href="#/trip/${t.id}"><div class="stack">${ids.slice(0, 3).map(i => BY[i] ? pic(BY[i].img, { sizes: '64px', w: 330 }) : '').join('') || `<span class="stack-e">${icon('route')}</span>`}</div>
    <span><b>${esc(t.name)}</b><small>${n} place${n === 1 ? '' : 's'} · ${t.days.length} day${t.days.length === 1 ? '' : 's'}</small></span>${icon('right', 'chev')}</a>`;
}

/* discovery view with multi-select interests and a state filter */
V.discover = q => {
  const sel = (q.get('i') || '').split(',').filter(x => IL[x]), st = q.get('s') || '', rg = RL[q.get('r')] ? q.get('r') : '';
  const list = DESTINATIONS.filter(d => (!sel.length || sel.some(i => d.interests.includes(i))) && (!st || d.state === st) && (!rg || regionOf(d) === rg));
  const title = rg && !sel.length && !st ? `Explore ${RL[rg].toLowerCase()}` : sel.length === 1 && !st && !rg ? IL[sel[0]] : st && !sel.length ? esc(st) : 'Discover';
  return head(title, true) + `
  <div class="chips sticky" role="group" aria-label="Interests">${INTERESTS.map(i => `<button class="chip${sel.includes(i.id) ? ' on' : ''}" data-int="${i.id}" aria-pressed="${sel.includes(i.id)}">${icon(i.icon)}${i.label}</button>`).join('')}</div>
  <div class="fbar"><span>${list.length} place${list.length === 1 ? '' : 's'}</span><button class="pill" data-state>${icon('pin')}${st ? esc(st) : 'All states'}</button>${rg ? `<span class="pill">${icon('compass')}${RL[rg]}</span>` : ''}${sel.length || st || rg ? '<a class="pill ghost" href="#/discover">Clear</a>' : ''}</div>
  ${list.length ? `<div class="grid">${list.map(d => card(d, 'p', '50vw')).join('')}</div>` : empty('search', 'Nothing matches yet', 'Try fewer interests or another state.', '<a class="btn" href="#/discover">Clear filters</a>')}`;
};

V.place = (q, id) => {
  const d = BY[id]; if (!d) return notFound();
  store.seen(id); trackView(id);
  const near = DESTINATIONS.filter(x => x.id !== id).map(x => [x, km(d, x)]).sort((a, b) => a[1] - b[1]).slice(0, 4);
  const inJ = JOURNEYS.filter(j => j.stops.some(s => s.id === id));
  const rel = DESTINATIONS.filter(x => x.id !== id && x.interests.some(i => d.interests.includes(i)) && !near.some(([n]) => n === x)).slice(0, 6);
  return `<article class="pd">
  <div class="pd-hero">${pic(d.img, { sizes: '100vw', w: 1280, eager: true, alt: d.name, label: d.name })}
    <button class="ib back glass" data-back aria-label="Back">${icon('left')}</button>${saveBtn(d.id, 'glass big')}</div>
  <div class="pd-b"><p class="kicker">${esc(d.state)}</p><h1 class="serif">${esc(d.name)}</h1><p class="pd-tag">${esc(d.tagline)}</p>
    <div class="chips flat">${d.interests.map(i => `<a class="chip" href="#/discover?i=${i}">${esc(IL[i])}</a>`).join('')}</div>
    <p class="pd-intro">${esc(d.intro)}</p>
    <h2 class="h3">Highlights</h2><ul class="hl">${d.highlights.map(h => `<li>${esc(h)}</li>`).join('')}</ul>
    <h2 class="h3">Practical</h2><dl class="facts">
      ${d.season ? `<div><dt>${icon('cal')}Usually best</dt><dd>${esc(d.season)}<small>General guidance. Check current weather and road conditions before you go.</small></dd></div>` : ''}
      <div><dt>${icon('pin')}Location</dt><dd><a href="https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}" target="_blank" rel="noopener">Open in Google Maps</a></dd></div></dl>
    <h2 class="h3">Nearby</h2><div class="nearL">${near.map(([n, k]) => `<a class="mini" href="#/place/${n.id}">${pic(n.img, { sizes: '96px', w: 330, label: n.name })}<span><b>${esc(n.name)}</b><small>${esc(n.state)} · about ${fmtKm(k)} away in a straight line</small></span></a>`).join('')}</div>
    ${inJ.length ? `<h2 class="h3">Part of these journeys</h2><div class="rail jr">${inJ.map(journeyCard).join('')}</div>` : ''}
    ${rel.length ? `<h2 class="h3">If you like ${esc(d.name)}</h2><div class="rail gems">${rel.map(x => card(x, 'g', '60vw')).join('')}</div>` : ''}
    ${credit(d.img)}
  </div></article>
  <div class="actbar"><button class="btn line" data-save="${d.id}" data-label>${store.isSaved(d.id) ? icon('heart', 'fill') + 'Saved' : icon('heart') + 'Save'}</button><button class="btn" data-addtrip="${d.id}">${icon('plus')}Add to trip</button></div>`;
};

V.journey = (q, id) => {
  const j = JOURNEYS.find(x => x.id === id); if (!j) return notFound();
  const stops = j.stops.map(s => [BY[s.id], +s.days || 1]), days = stops.reduce((a, [, n]) => a + n, 0);
  let leg = '';
  return `<article class="pd"><div class="pd-hero short">${pic(stops[0][0].img, { sizes: '100vw', w: 1280, eager: true, label: '' })}<button class="ib back glass" data-back aria-label="Back">${icon('left')}</button></div>
  <div class="pd-b"><p class="kicker">Curated journey · ${stops.length} stops</p><h1 class="serif">${esc(j.title)}</h1><p class="pd-tag">${esc(j.sub)}</p>
  <p class="dur big">${icon('cal')}Suggested pace: ${days} days, plus travel between stops</p>
  <ol class="tl">${stops.map(([d, n], i) => { leg = i ? `<span class="leg">about ${fmtKm(km(stops[i - 1][0], d))} from ${esc(stops[i - 1][0].name)} in a straight line</span>` : ''; return `<li>${leg}<a class="tl-c" href="#/place/${d.id}">${pic(d.img, { sizes: '30vw', w: 330, label: d.name })}<span><b>${esc(d.name)}</b><small>${esc(d.state)} · ${n} day${n > 1 ? 's' : ''}</small><em>${esc(d.tagline)}</em></span></a></li>`; }).join('')}</ol>
  ${j.note ? `<p class="note">${icon('info')}${esc(j.note)}</p>` : ''}
  <p class="note">${icon('info')}Distances are straight-line guides, not road distances. Check routes and travel times before booking.</p></div></article>
  <div class="actbar"><button class="btn" data-plan="${j.id}">${icon('route')}Plan this trip</button></div>`;
};

V.trips = () => {
  const t = store.trips();
  return head('My trips', false, `<button class="ib" data-newtrip aria-label="New trip">${icon('plus')}</button>`) + `<div class="pad">
  ${t.length ? `<div class="trows">${t.map(tripRow).join('')}</div>` : empty('route', 'No trips yet', 'Start one here, add places from any place page, or begin from a curated journey below.', '<button class="btn" data-newtrip>Start a trip</button>')}
  <h2 class="h2 serif">Ideas to start from</h2></div><div class="rail jr">${JOURNEYS.map(journeyCard).join('')}</div>
  <p class="fine">${store.canPersist ? 'Your trips are saved to your account.' : 'This browser is blocking storage, so trips will be lost when you close the app.'}</p>`;
};

V.trip = (q, id) => {
  const t = store.trip(id); if (!t) return notFound('This trip was deleted or is on another device.');
  const all = t.days.flat().map(i => BY[i]).filter(Boolean);
  let total = 0; for (let i = 1; i < all.length; i++) total += km(all[i - 1], all[i]);
  let prev = null;
  return head('', true, `<button class="ib" data-deltrip="${t.id}" aria-label="Delete trip">${icon('trash')}</button>`) + `<div class="pad trip">
  <label class="sr" for="tname">Trip name</label><input class="tname serif" id="tname" value="${esc(t.name)}" maxlength="60" data-tname="${t.id}">
  <p class="meta">${all.length} place${all.length === 1 ? '' : 's'} · ${t.days.length} day${t.days.length === 1 ? '' : 's'}${all.length > 1 ? ` · about ${fmtKm(total)} between stops in straight lines` : ''}</p>
  ${t.days.map((day, di) => `<section class="day" data-day="${di}"><div class="day-h"><h2>Day ${di + 1}</h2>
      ${day.length ? `<a class="pill ghost" target="_blank" rel="noopener" href="${gmaps(day.map(i => BY[i]).filter(Boolean))}">${icon('nav')}Directions</a>` : ''}
      ${t.days.length > 1 && !day.length ? `<button class="pill ghost" data-delday="${di}">Remove day</button>` : ''}</div>
    ${day.length ? `<ol class="stops">${day.map((pid, si) => { const d = BY[pid]; if (!d) return ''; const leg = prev ? `<span class="leg">about ${fmtKm(km(prev, d))} from ${esc(prev.name)}</span>` : ''; prev = d;
      const first = di === 0 && si === 0, last = di === t.days.length - 1 && si === day.length - 1;
      return `<li class="stop" data-k="${pid}">${leg}<div class="stop-r"><a href="#/place/${pid}" class="stop-a">${pic(d.img, { sizes: '64px', w: 330, label: d.name })}<span><b>${esc(d.name)}</b><small>${esc(d.state)}</small></span></a>
        <div class="stop-c"><button class="ib sm" data-mv="-1" data-pid="${pid}" ${first ? 'disabled' : ''} aria-label="Move ${esc(d.name)} earlier">${icon('up')}</button><button class="ib sm" data-mv="1" data-pid="${pid}" ${last ? 'disabled' : ''} aria-label="Move ${esc(d.name)} later">${icon('down')}</button><button class="ib sm" data-rm="${pid}" aria-label="Remove ${esc(d.name)}">${icon('x')}</button></div></div></li>`; }).join('')}</ol>`
      : `<p class="dayempty">Nothing planned yet. Use the arrows on a stop to move it here.</p>`}</section>`).join('')}
  <div class="trip-act"><button class="btn line" data-addday>${icon('plus')}Add a day</button><a class="btn line" href="#/discover">${icon('search')}Add places</a></div>
  <p class="fine">Saved to your account. Up and down arrows move a stop within a day or into the next or previous day.</p></div>`;
};

V.profile = () => {
  const sv = store.saved().map(i => BY[i]).filter(Boolean), t = store.trips().length;
  return head('Profile', false) + `<div class="pad">${ME ? `<div class="me-card">${ME.photo ? `<img src="${esc(ME.photo)}" alt="" width="56" height="56" referrerpolicy="no-referrer">` : `<span class="me-i">${esc((ME.name || ME.email || '?')[0].toUpperCase())}</span>`}<span><b>${esc(ME.name || 'Traveller')}</b><small>${esc(ME.email || '')}</small>${MEMBER && MEMBER.city ? `<small>${icon('pin')}${esc(MEMBER.city)}</small>` : ''}</span></div>` : ''}<div class="stats"><a href="#/saved"><b>${sv.length}</b><span>Saved places</span></a><div><b>${t}</b><span>Trips</span></div></div>
    <p class="fine l">Saved places and trips sync to your account, so they follow you to any phone.</p></div>
  <div class="pad"><h2 class="h2 serif" style="margin-top:28px">Settings</h2><div class="pick">
    <button class="pick-r" data-editme><b>Your details</b><small>City, gender, date of birth, interests</small></button>
    <button class="pick-r" data-credits><b>Photo credits</b><small>Who took the photos</small></button>
    <a class="pick-r" href="privacy.html"><b>Privacy</b><small>What the app stores and sends</small></a>
    <button class="pick-r" data-usignout><b>Sign out</b><small>Your saved places and trips stay in your account</small></button>
    <button class="pick-r danger" data-udelete><b>Delete account</b><small>Removes your account and everything saved in it</small></button>
    <a class="pick-r" href="#/admin"><b>Admin dashboard</b><small>For the goIRL team</small></a></div></div>`;
};
V.saved = () => {
  const sv = store.saved().map(i => BY[i]).filter(Boolean);
  return head('Saved', false) + (sv.length ? `<p class="lede pad0">${sv.length} place${sv.length === 1 ? '' : 's'} saved to your account.</p><div class="grid">${sv.map(d => card(d, 'p', '50vw')).join('')}</div>`
    : empty('heart', 'Nothing saved yet', 'Tap the heart on any place to keep it here for later.', '<a class="btn" href="#/">Discover places</a>'));
};
const notFound = (msg = 'That page does not exist.') => head('Not found', true) + empty('compass', 'Lost the trail', esc(msg), '<a class="btn" href="#/">Go to Discover</a>');

/* ---------- trips: actions ---------- */
function addToTripSheet(pid) {
  const d = BY[pid], trips = store.trips();
  sheet(`<h2 class="serif">Add ${esc(d.name)} to a trip</h2>
    ${trips.length ? `<div class="pick">${trips.map(t => { const has = store.tripHas(t, pid); return `<button class="pick-r" data-pick="${t.id}" ${has ? 'disabled' : ''}><b>${esc(t.name)}</b><small>${has ? 'Already in this trip' : `${t.days.flat().length} places · adds to day ${t.days.length}`}</small></button>`; }).join('')}</div><p class="or">or start a new one</p>` : ''}
    <form class="newt" data-newt="${pid}"><label for="ntn">New trip name</label><div class="row"><input id="ntn" maxlength="60" placeholder="e.g. Kerala in December" required><button class="btn">Create</button></div></form>`, 'Add to trip');
}
function moveStop(t, pid, dir) {
  const di = t.days.findIndex(d => d.includes(pid)); const day = t.days[di], si = day.indexOf(pid); day.splice(si, 1);
  if (dir < 0) { if (si > 0) day.splice(si - 1, 0, pid); else t.days[di - 1].push(pid); }
  else { if (si < day.length) day.splice(si + 1, 0, pid); else t.days[di + 1].unshift(pid); }
}
function flip(fn) { /* positional animation for reordering */
  const els = [...document.querySelectorAll('.stop[data-k]')], first = new Map(els.map(e => [e.dataset.k, e.getBoundingClientRect().top]));
  fn();
  if (reduce()) return;
  document.querySelectorAll('.stop[data-k]').forEach(e => { const f = first.get(e.dataset.k); if (f == null) return; const dy = f - e.getBoundingClientRect().top; if (!dy) return;
    e.animate([{ transform: `translateY(${dy}px)` }, { transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.2,.7,.2,1)' }); });
}

/* ---------- search ---------- */
function search(qs) {
  const r = $('#sres'); if (!r) return; const q = qs.trim().toLowerCase();
  if (!q) { r.hidden = true; r.innerHTML = ''; return; }
  const ds = DESTINATIONS.filter(d => [d.name, d.state, d.tagline, ...d.highlights, ...d.interests.map(i => IL[i])].join(' ').toLowerCase().includes(q)).slice(0, 6);
  const ss = states().filter(s => s.toLowerCase().includes(q)).slice(0, 3), is = INTERESTS.filter(i => i.label.toLowerCase().includes(q) || i.id.includes(q));
  r.innerHTML = (ds.length ? `<h3>Places</h3>${ds.map(mini).join('')}` : '') + (is.length ? `<h3>Experiences</h3><div class="chips flat">${is.map(i => `<a class="chip" href="#/discover?i=${i.id}">${icon(i.icon)}${i.label}</a>`).join('')}</div>` : '')
    + (ss.length ? `<h3>States</h3><div class="chips flat">${ss.map(s => `<a class="chip" href="#/discover?s=${encodeURIComponent(s)}">${icon('pin')}${esc(s)}</a>`).join('')}</div>` : '')
    || `<p class="none">No places match “${esc(qs)}” yet. Try a state, like Kerala, or an experience, like beaches.</p>`;
  r.hidden = false;
}

/* ---------- router ---------- */
const scrollMem = {};
let cur = '';
function parse() { const h = location.hash.slice(1) || '/'; const [path, qs] = h.split('?'); const parts = path.split('/').filter(Boolean); return { name: parts[0] || 'home', id: parts[1] ? decodeURIComponent(parts[1]) : '', sub: parts[2] ? decodeURIComponent(parts[2]) : '', q: new URLSearchParams(qs || ''), key: h }; }
const NAV = { home: 'discover', discover: 'discover', place: 'discover', trips: 'trips', trip: 'trips', journey: 'trips', profile: 'profile', saved: 'saved', admin: 'profile' };
function render(keepScroll) {
  let r = parse();
  if (!V[r.name]) { history.replaceState(null, '', '#/'); r = parse(); } /* old or mistyped addresses go to Discover */
  const view = $('#view'), v = V[r.name];
  if (cur) scrollMem[cur] = scrollY;
  const prevName = cur.split('?')[0].split('/')[1] || 'home';
  closeSheet();
  view.className = 'view v-' + r.name; view.innerHTML = v(r.q, r.id, r.sub);
  document.body.dataset.view = r.name;
  document.querySelectorAll('#nav a').forEach(a => { const on = a.dataset.nav === NAV[r.name]; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (v.after) v.after(r.q, r.id);
  moveGlass();
  const restore = keepScroll || (['home', 'discover', 'profile', 'trips'].includes(r.name) && scrollMem[r.key] != null);
  scrollTo(0, restore ? (scrollMem[r.key] ?? scrollY) : 0);
  if (!keepScroll && !reduce() && prevName !== r.name) { view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); }
  const h = view.querySelector('h1'); document.title = (h && h.textContent.trim() ? h.textContent.trim() + ' · ' : '') + 'goIRL';
  cur = r.key;
}
addEventListener('hashchange', () => render());
store.on(() => { const n = store.saved().length; const b = $('#savedN'); if (b) { b.textContent = n; b.hidden = !n; } });

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  const d = t.dataset;
  if ('close' in d) return closeSheet();
  if ('back' in d) { history.length > 1 ? history.back() : (location.hash = '#/'); return; }
  if (d.save) {
    e.preventDefault(); const on = store.toggleSave(d.save); buzz(12);
    document.querySelectorAll(`[data-save="${d.save}"]`).forEach(b => { if ('label' in b.dataset) { b.innerHTML = on ? icon('heart', 'fill') + 'Saved' : icon('heart') + 'Save'; return; } b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${on ? 'Remove from saved' : 'Save'} ${BY[d.save].name}`); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });
    toast(on ? `Saved ${BY[d.save].name}` : `Removed ${BY[d.save].name}`, on ? { href: '#/saved', label: 'View saved' } : null);
    if (['profile', 'saved'].includes(document.body.dataset.view)) render(true); return;
  }
  if (d.addtrip) return addToTripSheet(d.addtrip);
  if (d.pick) { const pid = $('.newt').dataset.newt; const tr = store.addToTrip(d.pick, pid); closeSheet(); buzz(16); toast(`Added ${BY[pid].name} to ${tr.name}`, { href: `#/trip/${tr.id}`, label: 'Open trip' }); return; }
  if ('newtrip' in d) { const tr = store.newTrip('My trip'); location.hash = `#/trip/${tr.id}`; setTimeout(() => { const i = $('#tname'); i && (i.select(), i.focus()); }, 50); return; }
  if (d.plan) { const j = JOURNEYS.find(x => x.id === d.plan); const tr = store.newTrip(j.title.replace(/^An? /, '').replace(/^./, c => c.toUpperCase()), j.stops.map(s => [s.id])); toast('Trip created. Rearrange it however you like.'); location.hash = `#/trip/${tr.id}`; return; }
  if (d.mv) { const id = parse().id, tr = store.trip(id); moveStop(tr, d.pid, +d.mv); store.saveTrip(tr); flip(() => render(true)); return; }
  if (d.rm) { const id = parse().id, tr = store.trip(id); tr.days = tr.days.map(x => x.filter(p => p !== d.rm)); store.saveTrip(tr); render(true); toast(`Removed ${BY[d.rm].name}`); return; }
  if ('addday' in d) { const id = parse().id, tr = store.trip(id); tr.days.push([]); store.saveTrip(tr); render(true); return; }
  if (d.delday) { const id = parse().id, tr = store.trip(id); tr.days.splice(+d.delday, 1); store.saveTrip(tr); render(true); return; }
  if (d.deltrip) return sheet(`<h2 class="serif">Delete this trip?</h2><p>This removes it from this phone. Saved places are kept.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-delok="${d.deltrip}">Delete</button></div>`, 'Delete trip');
  if (d.delok) { store.deleteTrip(d.delok); closeSheet(); toast('Trip deleted'); location.hash = '#/trips'; return; }
  if (d.int) { const r = parse(), s = new Set((r.q.get('i') || '').split(',').filter(Boolean)); s.has(d.int) ? s.delete(d.int) : s.add(d.int); const q = new URLSearchParams(r.q); s.size ? q.set('i', [...s].join(',')) : q.delete('i'); history.replaceState(null, '', '#/discover' + (q.toString() ? '?' + q : '')); render(true); return; }
  if ('state' in d) { const st = parse().q.get('s') || ''; return sheet(`<h2 class="serif">Choose a state</h2><div class="pick">${['', ...states()].map(s => `<button class="pick-r${s === st ? ' on' : ''}" data-setstate="${esc(s)}"><b>${s ? esc(s) : 'All states'}</b></button>`).join('')}</div>`, 'Choose a state'); }
  if ('setstate' in d) { const r = parse(), q = new URLSearchParams(r.q); d.setstate ? q.set('s', d.setstate) : q.delete('s'); closeSheet(); history.replaceState(null, '', '#/discover' + (q.toString() ? '?' + q : '')); render(true); return; }
  if ('asignin' in d) { t.disabled = true; getCloud().then(c => c.signIn()).catch(err => { t.disabled = false; toast(err.code === 'auth/popup-closed-by-user' ? 'Sign-in was cancelled.' : 'Sign-in failed. Try again.'); }); return; }
  if ('asignout' in d || 'usignout' in d) { userSignOut(); return; }
  if ('udelete' in d) return sheet(`<h2 class="serif">Delete your account?</h2><p>This permanently deletes your goIRL account with all saved places and trips. Google may ask you to sign in again to confirm.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-udeleteok>Delete</button></div>`, 'Delete account');
  if ('udeleteok' in d) { t.disabled = true; getCloud().then(c => c.deleteAccount()).then(() => { closeSheet(); store.clearAll(); toast('Your account was deleted'); }).catch(err => { t.disabled = false; toast('Could not delete: ' + (err.code === 'auth/popup-closed-by-user' ? 'sign-in was cancelled' : (err.code || err.message))); }); return; }
  if ('gsignin' in d) { t.disabled = true; t.lastChild.textContent = 'Opening Google…'; getCloud().then(c => c.signIn()).catch(err => { toast(err.code === 'auth/popup-closed-by-user' ? 'Sign-in was cancelled.' : 'Sign-in failed. Check your connection and try again.'); }).finally(() => { t.disabled = false; t.lastChild.textContent = 'Continue with Google'; }); return; }
  if ('gretry' in d) { location.reload(); return; }
  if ('editme' in d) { gate('edit', MEMBER || {}); return; }
  if ('obclose' in d) { gate('off'); return; }
  if ('areload' in d) { A.err = ''; render(true); adminLoad(); return; }
  if ('aimport' in d) return sheet(`<h2 class="serif">Import built-in content?</h2><p>This copies the ${BUILTIN.length} built-in places and ${BUILTIN_J.length} journeys into the live content. Any of them you have already edited will be overwritten.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn" data-aimportok>Import</button></div>`, 'Import');
  if ('aimportok' in d) { t.disabled = true; getCloud().then(c => c.importAll(BUILTIN, BUILTIN_J)).then(() => { closeSheet(); toast('Imported'); A.data = null; adminLoad(); syncLive(); }).catch(err => { t.disabled = false; toast('Import failed: ' + (err.code || err.message)); }); return; }
  if (d.adel) return sheet(`<h2 class="serif">Delete this ${d.adel}?</h2><p>It disappears from the app for everyone. Trips that already include it on someone's phone will skip it.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-adelok="${d.adel}" data-id="${esc(d.id)}">Delete</button></div>`, 'Delete');
  if (d.adelok) { getCloud().then(c => d.adelok === 'place' ? c.deletePlace(d.id) : c.deleteJourney(d.id)).then(() => { const k = d.adelok === 'place' ? 'places' : 'journeys'; A.data[k] = A.data[k].filter(x => x.id !== d.id); useLive(A.data.places, A.data.journeys); closeSheet(); toast('Deleted'); location.hash = '#/admin?t=' + k; }).catch(err => toast('Could not delete: ' + (err.code || err.message))); return; }
  if ('csv' in d) return downloadCSV();
  if (d.tilerm) { const [k, id] = d.tilerm.split(':'); delete A.home[k][id]; getCloud().then(c => c.saveHome(A.home)).then(() => { HOMECFG = JSON.parse(JSON.stringify(A.home)); try { localStorage.setItem('goirl.home', JSON.stringify(HOMECFG)); } catch {} toast('Photo removed'); render(true); }).catch(err => toast('Could not save: ' + (err.code || err.message))); return; }
  if ('astopadd' in d) { $('#astops').insertAdjacentHTML('beforeend', stopRow({ days: 2 }, [...A.data.places].sort((a, b) => a.name.localeCompare(b.name)))); return; }
  if ('pickstop' in d) { A.stopBtn = t; const places = [...A.data.places].sort((a, b) => a.name.localeCompare(b.name)); return sheet(`<h2 class="serif">Choose a stop</h2><input class="ain" type="search" placeholder="Search places" data-stopq style="width:100%;margin-bottom:8px"><div class="pick" id="stopL">${places.map(x => `<button type="button" class="pick-r" data-stopval="${esc(x.id)}" data-n="${esc((x.name + ' ' + x.state).toLowerCase())}"><b>${esc(x.name)}</b><small>${esc(x.state)}</small></button>`).join('')}</div>`, 'Choose a stop'); }
  if (d.stopval) { const p = A.data.places.find(x => x.id === d.stopval), b = A.stopBtn; if (b && p) { b.innerHTML = `${esc(p.name)}, ${esc(p.state)}${icon('down')}`; b.nextElementSibling.value = p.id; } closeSheet(); return; }
  if ('astoprm' in d) { t.closest('.astop').remove(); return; }
  if ('profile' in d) { location.hash = '#/profile'; return; }
  if ('clearall' in d) return sheet(`<h2 class="serif">Clear everything?</h2><p>This deletes your saved places and trips from this phone. It cannot be undone.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-clearok>Clear</button></div>`, 'Clear data');
  if ('clearok' in d) { store.clearAll(); closeSheet(); toast('Cleared'); render(true); return; }
  if ('credits' in d) return sheet(`<h2 class="serif">Photo credits</h2><p>All photos come from Wikimedia Commons under their authors' free licences. Tap a name to see the photo, its author and its licence.</p><ul class="credits">${DESTINATIONS.map(x => x.img).map(i => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(i.f)}" target="_blank" rel="noopener">${esc(i.f.replace(/_/g, ' ').replace(/\.\w+$/, ''))}</a> — ${esc(i.by)}</li>`).join('')}</ul>`, 'Photo credits');
});
document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault();
  if (f.dataset.newt) { const pid = f.dataset.newt, name = $('#ntn').value.trim(); if (!name) return; const tr = store.newTrip(name, [[pid]]); closeSheet(); buzz(16); toast(`Added ${BY[pid].name} to ${tr.name}`, { href: `#/trip/${tr.id}`, label: 'Open trip' }); return; }
  if (f.dataset.aform) { adminSave(f); return; }
  if (f.dataset.onboard) { saveOnboard(f); return; }
  if ('search' in f.dataset) { const first = $('#sres a'); if (first) location.hash = first.getAttribute('href'); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') search(e.target.value);
  if ('stopq' in e.target.dataset) { const q = e.target.value.toLowerCase(); document.querySelectorAll('#stopL [data-stopval]').forEach(b => b.hidden = !b.dataset.n.includes(q)); }
  if ('usearch' in e.target.dataset) { clearTimeout(e.target._t); const v = e.target.value; e.target._t = setTimeout(() => { history.replaceState(null, '', '#/admin?t=users' + (v ? '&uq=' + encodeURIComponent(v) : '')); const pos = e.target.selectionStart; render(true); const i = $('[data-usearch]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 250); }
  if ('asearch' in e.target.dataset) { clearTimeout(e.target._t); const v = e.target.value; e.target._t = setTimeout(() => { history.replaceState(null, '', '#/admin?t=places' + (v ? '&q=' + encodeURIComponent(v) : '')); const pos = e.target.selectionStart; render(true); const i = $('[data-asearch]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 250); }
  if (e.target.dataset.tname) { const tr = store.trip(e.target.dataset.tname); if (tr) { tr.name = e.target.value.trim() || 'My trip'; store.saveTrip(tr); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if ($('#sres') && !$('#sres').hidden) { $('#sres').hidden = true; } } });


/* ---------- live content + admin dashboard ---------- */
let cloudP = null;
const getCloud = () => cloudP || (cloudP = import('./cloud.js').then(m => m.cloud).catch(e => { cloudP = null; throw e; }));
const strip = o => { const { updatedAt, published, ...r } = o; return r; };
function useLive(places, journeys) {
  const P = places.filter(p => p.published !== false).map(strip), J = journeys.filter(j => j.published !== false).map(strip);
  if (!P.length) return false;
  try { localStorage.setItem('goirl.content', JSON.stringify({ places: P, journeys: J })); } catch {}
  const before = JSON.stringify([DESTINATIONS, JOURNEYS]); setContent(P, J);
  return JSON.stringify([DESTINATIONS, JOURNEYS]) !== before;
}
function syncLive() {
  getCloud().then(async c => { const [content, home] = await Promise.all([c.content(), c.home().catch(() => null)]); return { ...content, home }; }).then(({ places, journeys, home }) => {
    let changed = useLive(places, journeys);
    if (home) { const h = { tiles: home.tiles || {}, regions: home.regions || {} }; if (JSON.stringify(h) !== JSON.stringify(HOMECFG)) { HOMECFG = h; changed = true; try { localStorage.setItem('goirl.home', JSON.stringify(h)); } catch {} } }
    const busy = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || !$('#sheet').hidden || document.body.dataset.view === 'admin';
    if (changed && !busy) render(true);
  }).catch(() => {});
}

const A = { user: undefined, data: null, err: '', unsub: null, img: undefined };
const slug = t => t.toLowerCase().normalize('NFKD').replace(/[^\w\s-]/g, '').trim().replace(/[\s_]+/g, '-').replace(/-+/g, '-').slice(0, 40);
async function adminLoad() {
  try { const c = await getCloud(); const [all, home] = await Promise.all([c.all(), c.home().catch(() => ({}))]); A.data = all; A.home = { tiles: home.tiles || {}, regions: home.regions || {} }; A.err = ''; } catch (e) { A.err = 'Could not load content: ' + (e.code || e.message); }
  if (document.body.dataset.view === 'admin') render(true);
}
function adminAuth() { A.user = ME; if (ME && ME.admin && !A.data && !A.loading) { A.loading = true; adminLoad().finally(() => A.loading = false); } }
const field = (label, input, hint = '') => `<label class="fld"><span>${label}</span>${input}${hint ? `<small>${hint}</small>` : ''}</label>`;
const toggle = (name, label, on) => `<label class="tgl"><input type="checkbox" name="${name}" ${on ? 'checked' : ''}><span>${label}</span></label>`;

V.admin = (q, sec, id) => {
  adminAuth();
  const out = head('Admin', true, A.user ? `<button class="pill ghost" data-asignout>Sign out</button>` : '');
  if (A.user === undefined) return out + `<p class="pad lede">Checking sign-in…</p>`;
  if (!A.user) return out + `<div class="empty">${icon('user')}<h3>Admin sign-in</h3><p>Sign in with the goIRL admin Google account to manage places, photos and journeys.</p>${A.err ? `<p class="err">${esc(A.err)}</p>` : ''}<button class="btn" data-asignin>Sign in with Google</button></div>`;
  if (!A.user.admin) return out + `<div class="empty">${icon('info')}<h3>Not an admin account</h3><p>${esc(A.user.email)} can't manage content. Sign out and use the admin account.</p></div>`;
  if (!A.data) return out + `<p class="pad lede">${A.err ? esc(A.err) : 'Loading content…'}</p>${A.err ? '<div class="pad"><button class="btn" data-areload>Try again</button></div>' : ''}`;
  if (sec === 'place') return out.replace('<h1>Admin</h1>', `<h1>${id === 'new' ? 'New place' : 'Edit place'}</h1>`) + placeForm(id);
  if (sec === 'journey') return out.replace('<h1>Admin</h1>', `<h1>${id === 'new' ? 'New journey' : 'Edit journey'}</h1>`) + journeyForm(id);
  const tab = q.get('t') || 'overview', P = A.data.places, Jn = A.data.journeys;
  const tabs = `<div class="atabs">${[['overview', 'Overview'], ['places', `Places · ${P.length}`], ['journeys', `Journeys · ${Jn.length}`], ['tiles', 'Home tiles'], ['users', 'Analytics']].map(([k, l]) => `<a class="${k === tab ? 'on' : ''}" href="#/admin?t=${k}">${l}</a>`).join('')}</div>`;
  if (tab === 'places') {
    const qq = (q.get('q') || '').toLowerCase(), list = P.filter(p => !qq || (p.name + ' ' + p.state).toLowerCase().includes(qq)).sort((a, b) => a.name.localeCompare(b.name));
    return out + tabs + `<div class="pad"><div class="arow"><input class="ain" type="search" placeholder="Search places" value="${esc(q.get('q') || '')}" data-asearch><a class="btn sm" href="#/admin/place/new">${icon('plus')}New place</a></div>
      <div class="alist">${list.map(p => `<a class="mini arow-i" href="#/admin/place/${encodeURIComponent(p.id)}">${pic(p.img, { sizes: '96px', w: 330, label: p.name })}<span><b>${esc(p.name)}</b><small>${esc(p.state)}</small></span>
        <span class="badges">${p.published === false ? '<i class="bd d">Draft</i>' : ''}${p.featured ? '<i class="bd f">Featured</i>' : ''}${p.gem ? '<i class="bd g">Gem</i>' : ''}${!p.img || !(p.img.url || p.img.p) ? '<i class="bd w">No photo</i>' : ''}</span></a>`).join('') || '<p class="lede">No places yet.</p>'}</div></div>`;
  }
  if (tab === 'tiles') {
    const row = (kind, id, label) => { const u = A.home[kind][id] && A.home[kind][id].url; return `<div class="trow atile"><div class="atile-p">${u ? `<img src="${esc(u.replace('/image/upload/', '/image/upload/f_auto,q_auto,c_fill,w_160,h_200/'))}" alt="">` : scene(id)}</div>
      <span><b>${esc(label)}</b><small>${u ? 'Your photo' : 'Illustration (default)'}</small></span>
      <div class="atile-b"><label class="btn sm line upl">${u ? 'Replace' : 'Upload'}<input type="file" accept="image/*" data-tileup="${kind}:${id}" hidden></label>${u ? `<button class="pill ghost" data-tilerm="${kind}:${id}">Remove</button>` : ''}</div></div>`; };
    return out + tabs + `<div class="pad"><p class="lede" style="margin:0 0 14px">Upload a photo to replace the illustration on a home tile. Portrait photos work best; they are cropped to fit.</p><p class="lede" id="tileup" style="margin:0 0 10px"></p>
      <h2 class="h3" style="margin-top:6px">Explore by interest</h2><div class="alist">${INTERESTS.map(i => row('tiles', i.id, i.label)).join('')}</div>
      <h2 class="h3">Explore by region</h2><div class="alist">${REGIONS.map(r => row('regions', r.id, 'Explore ' + r.label.toLowerCase())).join('')}</div></div>`;
  }
  if (tab === 'users') return out + tabs + analytics(q);
  if (tab === 'journeys') return out + tabs + `<div class="pad"><div class="arow"><span class="lede" style="flex:1;margin:0">Curated multi-stop trips shown on Discover.</span><a class="btn sm" href="#/admin/journey/new">${icon('plus')}New journey</a></div>
    <div class="alist">${Jn.map(j => `<a class="pick-r" href="#/admin/journey/${encodeURIComponent(j.id)}"><b>${esc(j.title)}</b><small>${j.stops.length} stops${j.published === false ? ' · Draft' : ''}</small></a>`).join('') || '<p class="lede">No journeys yet.</p>'}</div></div>`;
  const pub = P.filter(p => p.published !== false), cnt = f => P.filter(f).length;
  return out + tabs + `<div class="pad">
    ${!P.length ? `<div class="tip">${icon('info')}<div><p><b>The live content is empty.</b> Visitors currently see the ${BUILTIN.length} built-in places. Import them to start editing.</p><button class="btn sm" data-aimport style="margin-top:10px">Import ${BUILTIN.length} places and ${BUILTIN_J.length} journeys</button></div></div>` : ''}
    <div class="astats">${[['Published places', pub.length], ['Drafts', P.length - pub.length], ['Featured', cnt(p => p.featured)], ['Hidden gems', cnt(p => p.gem)], ['Without a photo', cnt(p => !p.img || !(p.img.url || p.img.p))], ['Journeys', Jn.length]].map(([l, n]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
    <h2 class="h3">Places by interest</h2><div class="abars">${ALL_INTERESTS.map(i => { const n = pub.filter(p => (p.interests || []).includes(i.id)).length, m = Math.max(1, pub.length); return `<div><span>${i.label}</span><i style="--w:${Math.round(100 * n / m)}%"></i><b>${n}</b></div>`; }).join('')}</div>
    <h2 class="h3">Places by state</h2><div class="chips flat">${[...new Set(pub.map(p => p.state))].sort().map(st => `<span class="chip">${esc(st)} · ${pub.filter(p => p.state === st).length}</span>`).join('')}</div>
    ${P.length ? `<p class="fine l" style="margin-top:22px">Visitors' saved places and trips stay on their own phones, so they are not counted here.</p><button class="pill ghost" data-aimport style="margin-top:12px">Re-import built-in content</button>` : ''}
    <p class="fine l">Signed in as ${esc(A.user.email)}</p></div>`;
};

/* admin analytics: members/{uid} documents (profile answers + activity counters) */
const tsOf = x => x && x.seconds ? x.seconds * 1000 : (typeof x === 'number' ? x : 0);
const AGE_GROUPS = [['13–17', 13, 17], ['18–24', 18, 24], ['25–34', 25, 34], ['35–44', 35, 44], ['45–54', 45, 54], ['55+', 55, 200]];
const titleCase = t => t.trim().toLowerCase().replace(/\b\w/g, c => c.toUpperCase());
const tally = (arr) => { const m = new Map(); arr.forEach(k => k && m.set(k, (m.get(k) || 0) + 1)); return [...m.entries()].sort((a, b) => b[1] - a[1]); };
const bars = (rows, total) => rows.length ? `<div class="abars">${rows.map(([l, n]) => `<div><span>${esc(l)}</span><i style="--w:${Math.round(100 * n / Math.max(1, total || rows[0][1]))}%"></i><b>${n}</b></div>`).join('')}</div>` : '<p class="lede">No data yet.</p>';
const fmtD = t => t ? new Date(t).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
const ago = t => { if (!t) return 'never'; const m = (Date.now() - t) / 6e4; return m < 60 ? Math.max(1, Math.round(m)) + ' min ago' : m < 1440 ? Math.round(m / 60) + ' h ago' : Math.round(m / 1440) + ' d ago'; };
function analytics(q) {
  if (!A.members) { if (!A.mLoading) { A.mLoading = true; getCloud().then(c => c.members()).then(m => { A.members = m; }).catch(e => { A.mErr = 'Could not load users: ' + (e.code || e.message); }).finally(() => { A.mLoading = false; if (document.body.dataset.view === 'admin') render(true); }); }
    return `<p class="pad lede">${A.mErr ? esc(A.mErr) : 'Loading users…'}</p>`; }
  const M = A.members, now = Date.now(), D = 864e5, n = M.length;
  const created = M.map(m => tsOf(m.createdAt)), seen = M.map(m => tsOf(m.lastSeen));
  const views = {}; M.forEach(m => Object.entries(m.views || {}).forEach(([k, v]) => views[k] = (views[k] || 0) + (+v || 0)));
  const ages = M.map(m => ageOf(m.dob)).filter(a => a != null);
  const days = [...Array(14)].map((_, i) => { const st = new Date(); st.setHours(0, 0, 0, 0); const from = st.getTime() - (13 - i) * D; return [new Date(from).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), created.filter(t => t >= from && t < from + D).length]; });
  const sum = k => M.reduce((a, m) => a + (+m[k] || 0), 0);
  const uq = (q.get('uq') || '').toLowerCase(), list = M.filter(m => !uq || [m.name, m.email, m.city].join(' ').toLowerCase().includes(uq)).sort((a, b) => tsOf(b.lastSeen) - tsOf(a.lastSeen));
  return `<div class="pad">
    <div class="astats">${[['Users', n], ['New this week', created.filter(t => t > now - 7 * D).length], ['Active today', seen.filter(t => t > now - D).length], ['Active this week', seen.filter(t => t > now - 7 * D).length], ['App opens', sum('opens')], ['Places saved', sum('savedCount')], ['Trips planned', sum('tripCount')], ['Place views', Object.values(views).reduce((a, b) => a + b, 0)]].map(([l, v]) => `<div><b>${v}</b><span>${l}</span></div>`).join('')}</div>
    <h2 class="h3">Sign-ups, last 14 days</h2><div class="spark">${days.map(([l, v]) => `<i style="--h:${Math.round(100 * v / Math.max(1, ...days.map(x => x[1])))}%" title="${l}: ${v}"><b>${v || ''}</b></i>`).join('')}</div><div class="spark-l"><span>${days[0][0]}</span><span>Today</span></div>
    <h2 class="h3">Most viewed places</h2>${bars(Object.entries(views).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, v]) => [BY[k] ? BY[k].name : k, v]))}
    <h2 class="h3">Top cities</h2>${bars(tally(M.map(m => m.city && titleCase(m.city))).slice(0, 8))}
    <h2 class="h3">Age</h2>${bars(AGE_GROUPS.map(([l, a, b]) => [l, ages.filter(x => x >= a && x <= b).length]), ages.length)}
    <h2 class="h3">Gender</h2>${bars(GENDERS.map(g => [g, M.filter(m => m.gender === g).length]), n)}
    <h2 class="h3">How often they travel</h2>${bars(TRAVEL.map(t => [t, M.filter(m => m.travel === t).length]), n)}
    <h2 class="h3">Interests they picked</h2>${bars(ALL_INTERESTS.map(i => [i.label, M.filter(m => (m.interests || []).includes(i.id)).length]), n)}
    <h2 class="h3">Users</h2>
    <div class="arow"><input class="ain" type="search" placeholder="Search name, email or city" value="${esc(q.get('uq') || '')}" data-usearch><button class="btn sm line" data-csv>Download CSV</button></div>
    <div class="ulist">${list.slice(0, 200).map(m => `<div class="urow"><b>${esc(m.name || m.email || 'Unknown')}</b><small>${esc(m.email || '')}</small>
      <span>${[m.city, m.gender, ageOf(m.dob) != null ? ageOf(m.dob) + ' yrs' : '', m.travel].filter(Boolean).map(esc).join(' · ')}</span>
      <span class="um">Joined ${fmtD(tsOf(m.createdAt))} · active ${ago(tsOf(m.lastSeen))} · ${+m.opens || 0} opens · ${+m.savedCount || 0} saved · ${+m.tripCount || 0} trips</span></div>`).join('') || '<p class="lede">No users match.</p>'}</div>
    <p class="fine l">Counts come from each user's profile and activity record. Users who signed in before this update appear after their next visit.</p></div>`;
}
function downloadCSV() {
  const cols = ['name', 'email', 'city', 'gender', 'dob', 'age', 'travel', 'interests', 'joined', 'lastActive', 'opens', 'saved', 'trips'];
  const rows = (A.members || []).map(m => [m.name, m.email, m.city, m.gender, m.dob, ageOf(m.dob), m.travel, (m.interests || []).join(' '), new Date(tsOf(m.createdAt) || 0).toISOString(), new Date(tsOf(m.lastSeen) || 0).toISOString(), m.opens || 0, m.savedCount || 0, m.tripCount || 0]);
  const csv = [cols, ...rows].map(r => r.map(v => `"${String(v ?? '').replace(/"/g, '""')}"`).join(',')).join('\n');
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv' })); a.download = `goirl-users-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

function placeForm(id) {
  const isNew = id === 'new', p = isNew ? { interests: [], highlights: [], published: true } : A.data.places.find(x => x.id === id);
  if (!p) return empty('compass', 'Place not found', 'It may have been deleted.', '<a class="btn" href="#/admin?t=places">Back to places</a>');
  A.img = p.img || null;
  return `<form class="pad aform" data-aform="place" data-id="${esc(isNew ? '' : p.id)}" novalidate>
    <div class="aphoto" id="aphoto">${pic(p.img, { sizes: '100vw', w: 960, label: 'No photo yet' })}</div>
    <div class="arow"><label class="btn line sm upl">${icon('plus')}${p.img ? 'Replace photo' : 'Upload photo'}<input type="file" accept="image/*" data-aupload hidden></label><span class="lede" id="aup" style="margin:0"></span></div>
    ${field('Photo credit', `<input name="credit" value="${esc(p.img && p.img.by || '')}" placeholder="Photographer or source">`, p.img && p.img.p ? 'Current photo is from Wikimedia Commons.' : 'Shown under the photo on the place page.')}
    ${field('Name *', `<input name="name" required maxlength="60" value="${esc(p.name || '')}">`)}
    ${isNew ? field('Address name', `<input name="id" maxlength="40" placeholder="made from the name" pattern="[a-z0-9-]+">`, 'Lower-case letters, numbers and dashes. Used in links; cannot change later.') : ''}
    ${field('State or union territory *', `<input name="state" required maxlength="40" autocomplete="off" value="${esc(p.state || '')}" data-suggest="states"><div class="sugg" hidden></div>`)}
    <fieldset class="fld"><legend>Region</legend><div class="chips flat">${[['', 'Automatic'], ...REGIONS.map(r => [r.id, r.label])].map(([v, l]) => `<label class="chk"><input type="radio" name="region" value="${v}" ${(p.region || '') === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div><small>Automatic uses the state. Used by the Explore north, south, east and west tiles.</small></fieldset>
    ${field('Location *', `<input name="ll" required inputmode="decimal" value="${p.lat != null ? `${p.lat}, ${p.lng}` : ''}" placeholder="10.0889, 77.0595">`, 'In Google Maps, long-press the spot and copy the two numbers.')}
    <fieldset class="fld"><legend>Interests *</legend><div class="chips flat">${ALL_INTERESTS.map(i => `<label class="chk"><input type="checkbox" name="int" value="${i.id}" ${(p.interests || []).includes(i.id) ? 'checked' : ''}><span>${i.label}</span></label>`).join('')}</div></fieldset>
    ${field('Tagline *', `<input name="tagline" required maxlength="80" value="${esc(p.tagline || '')}">`, 'One short line, shown on cards.')}
    ${field('Introduction *', `<textarea name="intro" required rows="4" maxlength="600">${esc(p.intro || '')}</textarea>`)}
    ${field('Highlights', `<textarea name="hl" rows="4" maxlength="600">${esc((p.highlights || []).join('\n'))}</textarea>`, 'One per line.')}
    ${field('Usually best', `<input name="season" maxlength="60" value="${esc(p.season || '')}" placeholder="October to March">`)}
    <div class="tgls">${toggle('published', 'Published (visible in the app)', p.published !== false)}${toggle('featured', 'Show in "Worth the journey"', p.featured)}${toggle('gem', 'Show in "Hidden gems"', p.gem)}</div>
    <p class="err" id="aerr" hidden></p>
    <div class="trip-act"><button class="btn" type="submit">Save place</button>${isNew ? '' : `<button class="btn line danger-t" type="button" data-adel="place" data-id="${esc(p.id)}">Delete</button>`}</div>
  </form>`;
}
function stopRow(st, places) { const cur = places.find(x => x.id === st.id) || places[0] || {}; return `<div class="astop"><button type="button" class="pselect" data-pickstop>${esc(cur.name ? `${cur.name}, ${cur.state}` : 'Choose a place')}${icon('down')}</button><input type="hidden" name="sid" value="${esc(cur.id || '')}"><input name="sdays" type="number" min="1" max="30" value="${+st.days || 1}" aria-label="Days"><span>days</span><button type="button" class="ib sm" data-astoprm aria-label="Remove stop">${icon('x')}</button></div>`; }
function journeyForm(id) {
  const isNew = id === 'new', j = isNew ? { stops: [], published: true } : A.data.journeys.find(x => x.id === id);
  if (!j) return empty('compass', 'Journey not found', '', '<a class="btn" href="#/admin?t=journeys">Back to journeys</a>');
  const places = [...A.data.places].sort((a, b) => a.name.localeCompare(b.name));
  return `<form class="pad aform" data-aform="journey" data-id="${esc(isNew ? '' : j.id)}" novalidate>
    ${field('Title *', `<input name="title" required maxlength="70" value="${esc(j.title || '')}" placeholder="A Himalayan escape">`)}
    ${field('Short description *', `<input name="sub" required maxlength="120" value="${esc(j.sub || '')}">`)}
    <fieldset class="fld"><legend>Stops, in order *</legend><div id="astops">${(j.stops.length ? j.stops : [{ id: places[0] && places[0].id, days: 2 }]).map(st => stopRow(st, places)).join('')}</div>
      <button type="button" class="pill ghost" data-astopadd>${icon('plus')}Add stop</button></fieldset>
    ${field('Note', `<input name="note" maxlength="160" value="${esc(j.note || '')}">`, 'Optional, for example seasonal road closures.')}
    <div class="tgls">${toggle('published', 'Published', j.published !== false)}</div>
    <p class="err" id="aerr" hidden></p>
    <div class="trip-act"><button class="btn" type="submit">Save journey</button>${isNew ? '' : `<button class="btn line danger-t" type="button" data-adel="journey" data-id="${esc(j.id)}">Delete</button>`}</div>
  </form>`;
}
async function adminSave(f) {
  const err = m => { const e = $('#aerr'); e.textContent = m; e.hidden = false; e.scrollIntoView({ block: 'center' }); };
  const v = n => (f.elements[n] ? f.elements[n].value : '').trim(), ch = n => f.elements[n] && f.elements[n].checked;
  const c = await getCloud(), btn = f.querySelector('[type=submit]');
  if (f.dataset.aform === 'place') {
    const ll = v('ll').split(/[,\s]+/).filter(Boolean).map(Number), ints = [...f.querySelectorAll('[name=int]:checked')].map(x => x.value);
    let id = f.dataset.id || slug(v('id') || v('name'));
    if (!v('name') || !v('state') || !v('tagline') || !v('intro')) return err('Fill in the fields marked *.');
    if (ll.length !== 2 || !ll.every(isFinite) || Math.abs(ll[0]) > 90 || Math.abs(ll[1]) > 180) return err('Location should be two numbers, like 10.0889, 77.0595.');
    if (!ints.length) return err('Pick at least one interest.');
    if (!f.dataset.id && A.data.places.some(x => x.id === id)) return err('A place with this address name already exists. Change the name or address name.');
    if (!id) return err('Add an address name using letters or numbers.');
    const img = A.img ? { ...A.img, by: v('credit') || A.img.by || '' } : null;
    const p = { id, name: v('name'), state: v('state'), lat: ll[0], lng: ll[1], interests: ints, tagline: v('tagline'), intro: v('intro'), highlights: v('hl').split('\n').map(x => x.trim()).filter(Boolean), season: v('season'), region: v('region'), featured: ch('featured'), gem: ch('gem'), published: ch('published'), img };
    btn.disabled = true; btn.textContent = 'Saving…';
    try { await c.savePlace(p); const i = A.data.places.findIndex(x => x.id === id); i < 0 ? A.data.places.push(p) : (A.data.places[i] = p); useLive(A.data.places, A.data.journeys); toast(`Saved ${p.name}`); location.hash = '#/admin?t=places'; }
    catch (e) { btn.disabled = false; btn.textContent = 'Save place'; err('Could not save: ' + (e.code || e.message) + (e.code === 'permission-denied' ? '. Publish the new Firestore rules first.' : '')); }
  } else {
    const ids = [...f.querySelectorAll('[name=sid]')].map(x => x.value), days = [...f.querySelectorAll('[name=sdays]')].map(x => Math.max(1, Math.min(30, +x.value || 1)));
    if (!v('title') || !v('sub')) return err('Fill in the title and description.');
    if (ids.length < 2) return err('A journey needs at least two stops.');
    const id = f.dataset.id || slug(v('title'));
    if (!f.dataset.id && A.data.journeys.some(x => x.id === id)) return err('A journey with this title already exists.');
    const j = { id, title: v('title'), sub: v('sub'), note: v('note'), stops: ids.map((x, i) => ({ id: x, days: days[i] })), published: ch('published') };
    btn.disabled = true; btn.textContent = 'Saving…';
    try { await c.saveJourney(j); const i = A.data.journeys.findIndex(x => x.id === id); i < 0 ? A.data.journeys.push(j) : (A.data.journeys[i] = j); useLive(A.data.places, A.data.journeys); toast(`Saved ${j.title}`); location.hash = '#/admin?t=journeys'; }
    catch (e) { btn.disabled = false; btn.textContent = 'Save journey'; err('Could not save: ' + (e.code || e.message)); }
  }
}
document.addEventListener('change', async e => {
  const t = e.target;
  if (t.dataset.tileup && t.files[0]) {
    const [k, id] = t.dataset.tileup.split(':'), file = t.files[0], st = $('#tileup');
    if (!/^image\//.test(file.type) || file.size > 10 * 1024 * 1024) return toast('Choose an image under 10 MB.');
    try { const c = await getCloud(); st.textContent = 'Uploading 0%'; const r = await c.upload(file, x => st.textContent = `Uploading ${Math.round(x * 100)}%`);
      A.home[k][id] = { url: r.url }; await c.saveHome(A.home); HOMECFG = JSON.parse(JSON.stringify(A.home)); try { localStorage.setItem('goirl.home', JSON.stringify(HOMECFG)); } catch {}
      toast('Tile photo saved'); render(true); }
    catch (err) { st.textContent = ''; toast('Could not upload: ' + (err.code || err.message)); }
    t.value = ''; return;
  }
  if (!('aupload' in t.dataset) || !t.files[0]) return;
  const file = t.files[0], st = $('#aup');
  if (!/^image\//.test(file.type)) return toast('Choose an image file.');
  if (file.size > 10 * 1024 * 1024) return toast('That photo is over 10 MB. Choose a smaller one.');
  try { const c = await getCloud(); st.textContent = 'Uploading 0%'; const r = await c.upload(file, x => st.textContent = `Uploading ${Math.round(x * 100)}%`);
    A.img = { url: r.url, w: r.w, h: r.h, by: '' }; $('#aphoto').innerHTML = pic(A.img, { sizes: '100vw', w: 960, label: '' }); st.textContent = 'Uploaded. Save the place to keep it.'; }
  catch (err) { st.textContent = ''; toast(err.message || 'Upload failed'); }
  t.value = '';
});

/* ---------- accounts: everyone signs in; saved places and trips sync to the account ---------- */
let ME = undefined, MEMBER = null, pushT = null; const VIEWED = new Set();
const G_LOGO = '<svg class="g" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.6 5.4 2.6 13.3l7.9 6.2C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.7c4.3-4 6.9-9.9 6.9-17.1z"/><path fill="#FBBC05" d="M10.5 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-7.9-6.2C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.9-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.7c-2.1 1.4-4.8 2.2-8.5 2.2-6.3 0-11.6-4.1-13.5-9.7l-7.9 6.2C6.6 42.6 14.6 48 24 48z"/></svg>';
function gate(state, msg) {
  const g = $('#gate'); document.body.classList.toggle('gated', state !== 'off');
  if (state === 'off') { g.hidden = true; g.innerHTML = ''; return; }
  g.hidden = false;
  const ob = state === 'onboard' || state === 'edit'; g.classList.toggle('ob-mode', ob); g.scrollTop = 0; if (ob) requestAnimationFrame(() => wheelInit(g));
  g.innerHTML = `<div class="gate-art">${heroArt()}</div><div class="gate-c">
    <span class="gate-logo"><img src="logo.png" alt="goIRL" width="242" height="128"></span>
    ${ob ? '' : `<h1>Your India,<br>one trip at a time.</h1>
    <p class="gate-p">Save the places you love, plan trips day by day, and pick them up on any phone.</p>`}
    ${state === 'onboard' || state === 'edit' ? onboardHTML(msg || {}, state === 'edit')
      : state === 'wait' ? '<p class="gate-wait"><span class="spin"></span>Getting things ready…</p>'
      : state === 'err' ? `<p class="gate-err">${esc(msg)}</p><button class="btn gbtn" data-gretry>Try again</button>`
      : `<ul class="gate-f"><li>${icon('heart')}Save places</li><li>${icon('route')}Plan by day</li><li>${icon('compass')}Curated journeys</li></ul>
         <button class="btn gbtn" data-gsignin>${G_LOGO}<span>Continue with Google</span></button>`}
    <p class="gate-s">By continuing you agree to our <a href="privacy.html">privacy policy</a>.</p></div>`;
}
const pushUser = () => { if (!ME) return; clearTimeout(pushT); pushT = setTimeout(() => getCloud().then(async c => { const snap = store.snapshot(); await c.saveUser(ME.uid, snap); if (MEMBER) c.counts(ME.uid, snap.saved.length, snap.trips.length).catch(() => {}); }).catch(() => toast('Could not sync. Your changes are kept on this phone.')), 1200); };
function trackView(id) { if (!ME || !MEMBER || VIEWED.has(id)) return; VIEWED.add(id); getCloud().then(c => c.view(ME.uid, id)).catch(() => {}); }
const CITIES = ['Ahmedabad', 'Bengaluru', 'Bhopal', 'Bhubaneswar', 'Chandigarh', 'Chennai', 'Coimbatore', 'Dehradun', 'Delhi', 'Goa', 'Gurugram', 'Guwahati', 'Hyderabad', 'Indore', 'Jaipur', 'Kanpur', 'Kochi', 'Kolkata', 'Lucknow', 'Ludhiana', 'Mumbai', 'Mysuru', 'Nagpur', 'Noida', 'Patna', 'Pune', 'Raipur', 'Ranchi', 'Surat', 'Thiruvananthapuram', 'Vadodara', 'Varanasi', 'Visakhapatnam'];
const GENDERS = ['Female', 'Male'], TRAVEL = ['Rarely', '1–2 trips a year', '3–5 trips a year', '6 or more a year'];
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
  const src = k === 'cities' ? CITIES : [...new Set([...(A.data ? A.data.places : []), ...DESTINATIONS].map(x => x.state).concat(Object.keys(REGION_OF)))].sort();
  const hits = q ? src.filter(x => x.toLowerCase().startsWith(q) || x.toLowerCase().includes(' ' + q)).filter(x => x.toLowerCase() !== q).slice(0, 6) : [];
  box.innerHTML = hits.map(x => `<button type="button" class="chip" data-sugg="${esc(x)}">${esc(x)}</button>`).join(''); box.hidden = !hits.length;
});
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-sugg]'); if (!b) return; const box = b.parentElement, inp = box.parentElement.querySelector('[data-suggest]'); inp.value = b.dataset.sugg; box.hidden = true; box.innerHTML = ''; });
const ageOf = dob => { if (!dob) return null; const d = new Date(dob + 'T00:00:00'), n = new Date(); let a = n.getFullYear() - d.getFullYear(); if (n.getMonth() < d.getMonth() || (n.getMonth() === d.getMonth() && n.getDate() < d.getDate())) a--; return a; };
function onboardHTML(m, editing) {
  const today = new Date().toISOString().slice(0, 10), r = (n, v, cur) => `<label class="chk"><input type="radio" name="${n}" value="${esc(v)}" ${cur === v ? 'checked' : ''}><span>${esc(v)}</span></label>`;
  return `<form class="ob" data-onboard="${editing ? 'edit' : 'new'}" novalidate>
    <h1>${editing ? 'Your details' : `Welcome${ME && ME.name ? ', ' + esc(ME.name.split(' ')[0]) : ''}!`}</h1>
    <p class="gate-p">${editing ? 'Update anything that has changed.' : 'A few quick questions so we can suggest the right places. Takes about 20 seconds.'}</p>
    <label class="obf"><span>Which city do you live in?</span><input name="city" maxlength="60" autocomplete="off" value="${esc(m.city || '')}" placeholder="e.g. Pune" data-suggest="cities"><div class="sugg" hidden></div></label>
    <fieldset class="obf"><legend>Gender</legend><div class="chips flat">${GENDERS.map(g => r('gender', g, m.gender)).join('')}</div></fieldset>
    <div class="obf"><span id="dobl">Date of birth</span>${wheelDOB(m.dob)}</div>
    <fieldset class="obf"><legend>What do you love? <small>Pick any</small></legend><div class="chips flat">${ALL_INTERESTS.map(i => `<label class="chk"><input type="checkbox" name="oint" value="${i.id}" ${(m.interests || []).includes(i.id) ? 'checked' : ''}><span>${i.label}</span></label>`).join('')}</div></fieldset>
    <fieldset class="obf"><legend>How often do you travel?</legend><div class="chips flat">${TRAVEL.map(t => r('travel', t, m.travel)).join('')}</div></fieldset>
    <p class="gate-err" id="oberr" hidden></p>
    <button class="btn gbtn" type="submit">${editing ? 'Save' : 'Start exploring'}</button>
    ${editing ? '<button class="btn ghostw obx" type="button" data-obclose>Cancel</button>' : ''}
  </form>`;
}
async function saveOnboard(f) {
  const err = m => { const e = $('#oberr'); e.textContent = m; e.hidden = false; }, fd = new FormData(f);
  const city = (fd.get('city') || '').trim(), gender = fd.get('gender'), dob = fd.get('dob') || '', travel = fd.get('travel'), age = ageOf(dob);
  if (!city) return err('Tell us your city.');
  if (!gender) return err('Choose your gender.');
  if (!dob || age == null || isNaN(age) || age > 110 || age < 0) return err('Enter your date of birth.');
  if (age < 13) return err('goIRL is for people aged 13 and over.');
  if (!travel) return err('Tell us how often you travel.');
  const d = { name: ME.name || '', email: ME.email || '', photo: ME.photo || '', city: city.slice(0, 60), gender, dob, interests: fd.getAll('oint').slice(0, 8), travel, profileDone: true };
  const b = f.querySelector('[type=submit]'); b.disabled = true; b.textContent = 'Saving…';
  try { const c = await getCloud(); await c.saveMember(ME.uid, d, !MEMBER); MEMBER = { ...(MEMBER || {}), ...d }; pushUser(); gate('off'); render(true); if (f.dataset.onboard === 'edit') toast('Details saved'); }
  catch (e) { b.disabled = false; b.textContent = 'Try again'; err('Could not save. Check your connection and try again.'); }
}

store.on(pushUser);
async function userSignOut() {
  clearTimeout(pushT);
  try { const c = await getCloud(); if (ME) await c.saveUser(ME.uid, store.snapshot()).catch(() => {}); await c.signOut(); } catch {}
  store.clearAll(); A.data = null; MEMBER = null; location.hash = '#/';
}
function startAuth() {
  gate('wait');
  const slow = setTimeout(() => { if (ME === undefined) gate('err', "Can't reach goIRL right now. Check your internet connection."); }, 12000);
  getCloud().then(c => c.onUser(async u => {
    clearTimeout(slow);
    const first = ME === undefined || (ME && u && ME.uid !== u.uid) || (!ME && u);
    ME = u; A.user = u;
    if (!u) { A.data = null; gate('on'); return; }
    if (first) {
      gate('wait'); VIEWED.clear(); MEMBER = null;
      try { const d = await c.loadUser(u.uid); if (d) store.merge(d); else pushUser(); } catch {}
      try { MEMBER = await c.member(u.uid); } catch {}
      if (!MEMBER || !MEMBER.profileDone) { gate('onboard', MEMBER || {}); return; }
      c.touch(u.uid, { name: u.name || '', email: u.email || '', photo: u.photo || '' }).catch(() => {});
    }
    if (!MEMBER || !MEMBER.profileDone) return;
    gate('off'); render(true);
  })).catch(() => { clearTimeout(slow); gate('err', "Can't reach goIRL right now. Check your internet connection."); });
}

function moveGlass() {
  const n = $('#nav'), a = n.querySelector('a.on'), g = $('#navGlass');
  if (!a) { g.style.opacity = 0; return; }
  const nr = n.getBoundingClientRect(), ar = a.getBoundingClientRect();
  g.style.opacity = 1; g.style.width = ar.width + 'px'; g.style.transform = `translateX(${ar.left - nr.left}px)`;
  g.classList.remove('wob'); void g.offsetWidth; g.classList.add('wob');
}
addEventListener('resize', () => { const g = $('#navGlass'); g.style.transition = 'none'; moveGlass(); requestAnimationFrame(() => g.style.transition = ''); });
render();
startAuth();
syncLive();
