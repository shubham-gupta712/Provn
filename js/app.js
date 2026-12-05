import { DESTINATIONS, JOURNEYS } from './data.js';
import { store } from './store.js';
import { createMap } from './map.js';
import { scene, heroArt, navHills } from './art.js';

/* ---------- basics ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BY = Object.fromEntries(DESTINATIONS.map(d => [d.id, d]));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const buzz = ms => { try { navigator.vibrate && navigator.vibrate(ms); } catch {} };

export const INTERESTS = [
  { id: 'mountains', label: 'Mountains', icon: 'mountain' }, { id: 'beaches', label: 'Beaches', icon: 'wave' },
  { id: 'heritage', label: 'Heritage', icon: 'arch' }, { id: 'nature', label: 'Nature', icon: 'leaf' },
  { id: 'adventure', label: 'Adventure', icon: 'boot' }, { id: 'food', label: 'Food', icon: 'bowl' },
  { id: 'spirituality', label: 'Spirituality', icon: 'lamp' }, { id: 'roadtrips', label: 'Road trips', icon: 'road' }
].filter(i => DESTINATIONS.some(d => d.interests.includes(i.id)));
const IL = Object.fromEntries(INTERESTS.map(i => [i.id, i.label]));
const STATES = [...new Set(DESTINATIONS.map(d => d.state))].sort();
const icon = (n, c = '') => `<svg class="i ${c}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

/* Wikimedia Commons thumbnails (standard widths) */
const W = [330, 960, 1280];
function src(img, w) {
  if (w >= img.w) return `https://upload.wikimedia.org/wikipedia/commons/${img.p.split('/').map(encodeURIComponent).join('/')}`;
  const [a, b, n] = img.p.split('/'), e = encodeURIComponent(n);
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${a}/${b}/${e}/${w}px-${e}`;
}
const srcset = img => W.filter(w => w < img.w).map(w => `${src(img, w)} ${w}w`).join(', ');
function pic(img, { sizes = '100vw', w = 960, eager = false, alt = '', cls = '', label = '' } = {}) {
  return `<figure class="ph ${cls}" data-label="${esc(label)}"><img src="${src(img, w)}" srcset="${srcset(img)}" sizes="${sizes}" alt="${esc(alt)}" width="${img.w}" height="${img.h}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`;
}
const credit = img => `<a class="credit" href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(img.f)}" target="_blank" rel="noopener">Photo: ${esc(img.by)} / Wikimedia Commons</a>`;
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
  <header class="top"><img class="logo" src="logo.png" alt="goIRL" width="242" height="128"><span class="ctx">${icon('pin')}India</span>
    <button class="ib avatar" data-profile aria-label="Your data and settings">${icon('user')}</button></header>
  <section class="hero">
    ${heroArt()}
    <div class="hero-t"><span class="tag">${icon('pin')}${DESTINATIONS.length} places across India</span><h1>Go somewhere new.</h1><p>Find places you'll remember.</p>
      <div class="hero-b"><a class="btn sun" href="#/explore">${icon('map')}Start exploring</a><a class="btn ghostw" href="#/trips">Plan a trip</a></div></div>
  </section>
  <section class="sx search-s"><h2 class="ask">Where do you want to go?</h2>
    <form class="search" role="search" data-search><label class="sr" for="q">Search</label>${icon('search')}
      <input id="q" type="search" placeholder="Places, states, experiences..." autocomplete="off" enterkeyhint="search">
      <a class="ib flt" href="#/discover" aria-label="Browse with filters">${icon('sliders')}</a></form>
    <div class="sres" id="sres" hidden aria-live="polite"></div>
  </section>
  <section class="sx"><h2 class="h2">Explore by interest</h2>
    <div class="rail tiles">${INTERESTS.map(i => `<a class="tile" href="#/discover?i=${i.id}">${scene(i.id)}<span>${i.label}</span></a>`).join('')}</div></section>
  <section class="sx"><div class="h2row"><h2 class="h2 serif">Worth the journey</h2><a class="more" href="#/discover">View all</a></div>
    <div class="ed">${feat.map((d, i) => card(d, K[i % K.length], K[i % K.length] === 'p' ? '50vw' : '100vw')).join('')}</div></section>
  <section class="sx"><div class="h2row"><h2 class="h2">India at a glance</h2></div>
    <a class="mapprev" href="#/explore" aria-label="Open the interactive map of India"><div class="mp-slot" id="mpSlot"></div>
      <span class="mp-cta">${icon('map')}Open interactive map</span></a></section>
  <section class="sx journeys"><div class="h2row"><h2 class="h2 serif">Plan a journey</h2></div>
    <div class="rail jr">${JOURNEYS.map(journeyCard).join('')}</div></section>
  ${trips.length ? `<section class="sx"><h2 class="h2">Continue planning</h2>${tripRow(trips[0])}</section>` : ''}
  ${saved.length ? `<section class="sx"><div class="h2row"><h2 class="h2">Your saved places</h2><a class="more" href="#/saved">See all</a></div><div class="rail minis">${saved.slice(0, 8).map(mini).join('')}</div></section>`
    : `<section class="sx"><div class="tip">${icon('heart')}<p>Tap the heart on any place to save it. Saved places appear here and under Saved.</p></div></section>`}
  ${recent.length > 1 ? `<section class="sx"><h2 class="h2">Recently explored</h2><div class="rail minis">${recent.map(mini).join('')}</div></section>` : ''}
  <section class="sx"><div class="h2row"><h2 class="h2 serif">Hidden gems</h2></div><p class="lede">Quieter places that reward the extra effort to reach them.</p>
    <div class="rail gems">${gems.map(d => card(d, 'g', '70vw')).join('')}</div></section>
  <footer class="foot">Photos from Wikimedia Commons, credited on each place page. Map boundaries: LGD, Government of India. <a href="privacy.html">Privacy</a></footer>`;
};
V.home.after = () => { mountMiniMap(); };

function journeyCard(j) {
  const stops = j.stops.map(([id]) => BY[id]), days = j.stops.reduce((a, [, n]) => a + n, 0);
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
  const sel = (q.get('i') || '').split(',').filter(x => IL[x]), st = q.get('s') || '';
  const list = DESTINATIONS.filter(d => (!sel.length || sel.some(i => d.interests.includes(i))) && (!st || d.state === st));
  const title = sel.length === 1 && !st ? IL[sel[0]] : st && !sel.length ? esc(st) : 'Discover';
  return head(title, true) + `
  <div class="chips sticky" role="group" aria-label="Interests">${INTERESTS.map(i => `<button class="chip${sel.includes(i.id) ? ' on' : ''}" data-int="${i.id}" aria-pressed="${sel.includes(i.id)}">${icon(i.icon)}${i.label}</button>`).join('')}</div>
  <div class="fbar"><span>${list.length} place${list.length === 1 ? '' : 's'}</span><button class="pill" data-state>${icon('pin')}${st ? esc(st) : 'All states'}</button>${sel.length || st ? '<a class="pill ghost" href="#/discover">Clear</a>' : ''}</div>
  ${list.length ? `<div class="grid">${list.map(d => card(d, 'p', '50vw')).join('')}</div>` : empty('search', 'Nothing matches yet', 'Try fewer interests or another state.', '<a class="btn" href="#/discover">Clear filters</a>')}`;
};

/* full-screen map */
V.explore = q => {
  const sel = (q.get('i') || '').split(',').filter(x => IL[x]);
  return `<div class="ex-top"><h1 class="ex-h">Explore</h1><div class="chips over" role="group" aria-label="Interests">${INTERESTS.map(i => `<button class="chip${sel.includes(i.id) ? ' on' : ''}" data-xint="${i.id}" aria-pressed="${sel.includes(i.id)}">${i.label}</button>`).join('')}</div></div>
  <div class="ex-ctl"><button class="ib" data-z="1" aria-label="Zoom in">${icon('plus')}</button><button class="ib" data-z="-1" aria-label="Zoom out">${icon('minus')}</button>
    <button class="ib" data-fit aria-label="Show all of India">${icon('expand')}</button><button class="ib" data-locate aria-label="Show my location">${icon('locate')}</button></div>
  <div class="ex-card" id="exCard" hidden></div><p class="ex-msg" id="exMsg" hidden></p>`;
};
V.explore.after = q => mountExplore(q);

V.place = (q, id) => {
  const d = BY[id]; if (!d) return notFound();
  store.seen(id);
  const near = DESTINATIONS.filter(x => x.id !== id).map(x => [x, km(d, x)]).sort((a, b) => a[1] - b[1]).slice(0, 4);
  const inJ = JOURNEYS.filter(j => j.stops.some(([s]) => s === id));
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
      <div><dt>${icon('pin')}On the map</dt><dd><a href="#/explore?p=${d.id}">See it on the India map</a> · <a href="https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}" target="_blank" rel="noopener">Open in Google Maps</a></dd></div></dl>
    <h2 class="h3">Nearby</h2><div class="nearL">${near.map(([n, k]) => `<a class="mini" href="#/place/${n.id}">${pic(n.img, { sizes: '96px', w: 330, label: n.name })}<span><b>${esc(n.name)}</b><small>${esc(n.state)} · about ${fmtKm(k)} away in a straight line</small></span></a>`).join('')}</div>
    ${inJ.length ? `<h2 class="h3">Part of these journeys</h2><div class="rail jr">${inJ.map(journeyCard).join('')}</div>` : ''}
    ${rel.length ? `<h2 class="h3">If you like ${esc(d.name)}</h2><div class="rail gems">${rel.map(x => card(x, 'g', '60vw')).join('')}</div>` : ''}
    ${credit(d.img)}
  </div></article>
  <div class="actbar"><button class="btn line" data-save="${d.id}" data-label>${store.isSaved(d.id) ? icon('heart', 'fill') + 'Saved' : icon('heart') + 'Save'}</button><button class="btn" data-addtrip="${d.id}">${icon('plus')}Add to trip</button></div>`;
};

V.journey = (q, id) => {
  const j = JOURNEYS.find(x => x.id === id); if (!j) return notFound();
  const stops = j.stops.map(([s, n]) => [BY[s], n]), days = j.stops.reduce((a, [, n]) => a + n, 0);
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
  <p class="fine">${store.canPersist ? 'Trips and saved places are kept on this phone only.' : 'This browser is blocking storage, so trips will be lost when you close the app.'}</p>`;
};

V.trip = (q, id) => {
  const t = store.trip(id); if (!t) return notFound('This trip was deleted or is on another device.');
  const all = t.days.flat().map(i => BY[i]).filter(Boolean);
  let total = 0; for (let i = 1; i < all.length; i++) total += km(all[i - 1], all[i]);
  let prev = null;
  return head('', true, `<button class="ib" data-deltrip="${t.id}" aria-label="Delete trip">${icon('trash')}</button>`) + `<div class="pad trip">
  <label class="sr" for="tname">Trip name</label><input class="tname serif" id="tname" value="${esc(t.name)}" maxlength="60" data-tname="${t.id}">
  <p class="meta">${all.length} place${all.length === 1 ? '' : 's'} · ${t.days.length} day${t.days.length === 1 ? '' : 's'}${all.length > 1 ? ` · about ${fmtKm(total)} between stops in straight lines` : ''}</p>
  ${all.length ? `<div class="tmap" id="tmap"></div><p class="fine l">Numbers show your order. Dashed lines join the stops; they are not roads.</p>` : ''}
  ${t.days.map((day, di) => `<section class="day" data-day="${di}"><div class="day-h"><h2>Day ${di + 1}</h2>
      ${day.length ? `<a class="pill ghost" target="_blank" rel="noopener" href="${gmaps(day.map(i => BY[i]).filter(Boolean))}">${icon('nav')}Directions</a>` : ''}
      ${t.days.length > 1 && !day.length ? `<button class="pill ghost" data-delday="${di}">Remove day</button>` : ''}</div>
    ${day.length ? `<ol class="stops">${day.map((pid, si) => { const d = BY[pid]; if (!d) return ''; const leg = prev ? `<span class="leg">about ${fmtKm(km(prev, d))} from ${esc(prev.name)}</span>` : ''; prev = d;
      const first = di === 0 && si === 0, last = di === t.days.length - 1 && si === day.length - 1;
      return `<li class="stop" data-k="${pid}">${leg}<div class="stop-r"><a href="#/place/${pid}" class="stop-a">${pic(d.img, { sizes: '64px', w: 330, label: d.name })}<span><b>${esc(d.name)}</b><small>${esc(d.state)}</small></span></a>
        <div class="stop-c"><button class="ib sm" data-mv="-1" data-pid="${pid}" ${first ? 'disabled' : ''} aria-label="Move ${esc(d.name)} earlier">${icon('up')}</button><button class="ib sm" data-mv="1" data-pid="${pid}" ${last ? 'disabled' : ''} aria-label="Move ${esc(d.name)} later">${icon('down')}</button><button class="ib sm" data-rm="${pid}" aria-label="Remove ${esc(d.name)}">${icon('x')}</button></div></div></li>`; }).join('')}</ol>`
      : `<p class="dayempty">Nothing planned yet. Use the arrows on a stop to move it here.</p>`}</section>`).join('')}
  <div class="trip-act"><button class="btn line" data-addday>${icon('plus')}Add a day</button><a class="btn line" href="#/discover">${icon('search')}Add places</a></div>
  <p class="fine">Saved on this phone. Up and down arrows move a stop within a day or into the next or previous day.</p></div>`;
};
V.trip.after = (q, id) => mountTripMap(id);

V.saved = () => {
  const s = store.saved().map(i => BY[i]).filter(Boolean);
  return head('Saved', false) + (s.length ? `<p class="lede pad0">${s.length} place${s.length === 1 ? '' : 's'} saved on this phone.</p><div class="grid">${s.map(d => card(d, 'p', '50vw')).join('')}</div>`
    : empty('heart', 'Nothing saved yet', 'Tap the heart on any place to keep it here for later.', '<a class="btn" href="#/">Discover places</a>'));
};
const notFound = (msg = 'That page does not exist.') => head('Not found', true) + empty('compass', 'Lost the trail', esc(msg), '<a class="btn" href="#/">Go to Discover</a>');

/* ---------- maps ---------- */
let miniMap = null, miniEl = null, ex = null, exEl = null, exQ = '', exSel = null;
async function mountMiniMap() {
  const slot = $('#mpSlot'); if (!slot) return;
  if (!miniEl) { miniEl = document.createElement('div'); miniEl.className = 'mp-map'; }
  slot.appendChild(miniEl);
  if (miniMap) { miniMap.map.resize(); return; }
  const io = new IntersectionObserver(async es => {
    if (!es.some(e => e.isIntersecting)) return; io.disconnect();
    try { miniMap = await createMap(miniEl, { interactive: false }); miniMap.setPlaces(DESTINATIONS); miniMap.fit(null, true); }
    catch { slot.classList.add('off'); slot.innerHTML = `<p class="mp-off">${icon('map')}The map could not load. You can still open the Explore tab.</p>`; }
  }, { rootMargin: '200px' });
  io.observe(slot);
}
function exPad() {
  const top = $('.ex-top'), card = $('#exCard'), nav = $('#nav'), ctl = $('.ex-ctl'), H = innerHeight;
  const b = Math.max(nav ? H - nav.getBoundingClientRect().top : 0, card && !card.hidden ? H - card.getBoundingClientRect().top : 0);
  return { top: (top ? top.getBoundingClientRect().bottom : 60) + 12, bottom: b + 14, left: 14, right: ctl ? innerWidth - ctl.getBoundingClientRect().left + 8 : 14 };
}
async function mountExplore(q) {
  const view = $('#view');
  if (!exEl) { exEl = document.createElement('div'); exEl.className = 'ex-map'; exEl.id = 'exMap'; }
  view.prepend(exEl);
  const sel = (q.get('i') || '').split(',').filter(x => IL[x]), list = DESTINATIONS.filter(d => !sel.length || sel.some(i => d.interests.includes(i)));
  const msg = $('#exMsg');
  try {
    if (!ex) { msg.hidden = false; msg.textContent = 'Loading map…'; ex = await createMap(exEl, { pad: exPad, onPick: p => showExCard(p), onEmpty: () => showExCard(null) }); exQ = null; }
    msg.hidden = true; ex.map.resize();
    const key = sel.join(',');
    if (key !== exQ) { ex.setPlaces(list); exQ = key; if (!q.get('p')) ex.fit(sel.length ? list : null); }
    const p = BY[q.get('p')]; if (p) { if (!list.includes(p)) ex.setPlaces([...list, p]); showExCard(p); ex.select(p.id); ex.flyTo(p); }
    else if (exSel) showExCard(exSel);
  } catch { msg.hidden = false; msg.textContent = 'The map could not load. Check your connection and try again.'; }
}
function showExCard(p) {
  const c = $('#exCard'); if (!c) return; exSel = p;
  if (!p) { c.hidden = true; ex && ex.select(null); return; }
  c.innerHTML = `<button class="ib sm x" data-excl aria-label="Close">${icon('x')}</button><a class="exc-a" href="#/place/${p.id}">${pic(p.img, { sizes: '112px', w: 330, label: p.name })}
    <span><small>${esc(p.state)}</small><b class="serif">${esc(p.name)}</b><em>${esc(p.tagline)}</em></span></a>
    <div class="exc-b">${saveBtn(p.id, 'line')}<a class="btn sm" href="#/place/${p.id}">Open</a><button class="btn sm line" data-addtrip="${p.id}">${icon('plus')}Trip</button></div>`;
  c.hidden = false;
}
let tmap = null;
async function mountTripMap(id) {
  const el = $('#tmap'); if (!el) return; const t = store.trip(id); const list = t.days.flat().map(i => BY[i]).filter(Boolean);
  try { if (tmap) { tmap.destroy(); tmap = null; } tmap = await createMap(el, { interactive: true }); tmap.setPlaces(list, true); tmap.route(list); tmap.fit(list, true); }
  catch { el.innerHTML = `<p class="mp-off">${icon('map')}The map could not load.</p>`; }
}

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
  const ss = STATES.filter(s => s.toLowerCase().includes(q)).slice(0, 3), is = INTERESTS.filter(i => i.label.toLowerCase().includes(q) || i.id.includes(q));
  r.innerHTML = (ds.length ? `<h3>Places</h3>${ds.map(mini).join('')}` : '') + (is.length ? `<h3>Experiences</h3><div class="chips flat">${is.map(i => `<a class="chip" href="#/discover?i=${i.id}">${icon(i.icon)}${i.label}</a>`).join('')}</div>` : '')
    + (ss.length ? `<h3>States</h3><div class="chips flat">${ss.map(s => `<a class="chip" href="#/discover?s=${encodeURIComponent(s)}">${icon('pin')}${esc(s)}</a>`).join('')}</div>` : '')
    || `<p class="none">No places match “${esc(qs)}” yet. Try a state, like Kerala, or an experience, like beaches.</p>`;
  r.hidden = false;
}

/* ---------- router ---------- */
const scrollMem = {};
let cur = '';
function parse() { const h = location.hash.slice(1) || '/'; const [path, qs] = h.split('?'); const parts = path.split('/').filter(Boolean); return { name: parts[0] || 'home', id: parts[1] ? decodeURIComponent(parts[1]) : '', q: new URLSearchParams(qs || ''), key: h }; }
const NAV = { home: 'discover', discover: 'discover', place: 'discover', explore: 'explore', trips: 'trips', trip: 'trips', journey: 'trips', saved: 'saved' };
function render(keepScroll) {
  let r = parse();
  if (!V[r.name]) { history.replaceState(null, '', '#/'); r = parse(); } /* old or mistyped addresses go to Discover */
  const view = $('#view'), v = V[r.name];
  if (cur) scrollMem[cur] = scrollY;
  const prevName = cur.split('?')[0].split('/')[1] || 'home';
  closeSheet();
  view.className = 'view v-' + r.name; view.innerHTML = v(r.q, r.id);
  document.body.dataset.view = r.name;
  document.querySelectorAll('#nav a').forEach(a => { const on = a.dataset.nav === NAV[r.name]; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (v.after) v.after(r.q, r.id);
  const restore = keepScroll || (['home', 'discover', 'saved', 'trips'].includes(r.name) && scrollMem[r.key] != null);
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
    if (document.body.dataset.view === 'saved') render(true); return;
  }
  if (d.addtrip) return addToTripSheet(d.addtrip);
  if (d.pick) { const pid = $('.newt').dataset.newt; const tr = store.addToTrip(d.pick, pid); closeSheet(); buzz(16); toast(`Added ${BY[pid].name} to ${tr.name}`, { href: `#/trip/${tr.id}`, label: 'Open trip' }); return; }
  if ('newtrip' in d) { const tr = store.newTrip('My trip'); location.hash = `#/trip/${tr.id}`; setTimeout(() => { const i = $('#tname'); i && (i.select(), i.focus()); }, 50); return; }
  if (d.plan) { const j = JOURNEYS.find(x => x.id === d.plan); const tr = store.newTrip(j.title.replace(/^An? /, '').replace(/^./, c => c.toUpperCase()), j.stops.map(([s]) => [s])); toast('Trip created. Rearrange it however you like.'); location.hash = `#/trip/${tr.id}`; return; }
  if (d.mv) { const id = parse().id, tr = store.trip(id); moveStop(tr, d.pid, +d.mv); store.saveTrip(tr); flip(() => render(true)); return; }
  if (d.rm) { const id = parse().id, tr = store.trip(id); tr.days = tr.days.map(x => x.filter(p => p !== d.rm)); store.saveTrip(tr); render(true); toast(`Removed ${BY[d.rm].name}`); return; }
  if ('addday' in d) { const id = parse().id, tr = store.trip(id); tr.days.push([]); store.saveTrip(tr); render(true); return; }
  if (d.delday) { const id = parse().id, tr = store.trip(id); tr.days.splice(+d.delday, 1); store.saveTrip(tr); render(true); return; }
  if (d.deltrip) return sheet(`<h2 class="serif">Delete this trip?</h2><p>This removes it from this phone. Saved places are kept.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-delok="${d.deltrip}">Delete</button></div>`, 'Delete trip');
  if (d.delok) { store.deleteTrip(d.delok); closeSheet(); toast('Trip deleted'); location.hash = '#/trips'; return; }
  if (d.int) { const r = parse(), s = new Set((r.q.get('i') || '').split(',').filter(Boolean)); s.has(d.int) ? s.delete(d.int) : s.add(d.int); const q = new URLSearchParams(r.q); s.size ? q.set('i', [...s].join(',')) : q.delete('i'); history.replaceState(null, '', '#/discover' + (q.toString() ? '?' + q : '')); render(true); return; }
  if ('state' in d) { const st = parse().q.get('s') || ''; return sheet(`<h2 class="serif">Choose a state</h2><div class="pick">${['', ...STATES].map(s => `<button class="pick-r${s === st ? ' on' : ''}" data-setstate="${esc(s)}"><b>${s ? esc(s) : 'All states'}</b></button>`).join('')}</div>`, 'Choose a state'); }
  if ('setstate' in d) { const r = parse(), q = new URLSearchParams(r.q); d.setstate ? q.set('s', d.setstate) : q.delete('s'); closeSheet(); history.replaceState(null, '', '#/discover' + (q.toString() ? '?' + q : '')); render(true); return; }
  if (d.xint) { const r = parse(), s = new Set((r.q.get('i') || '').split(',').filter(Boolean)); s.has(d.xint) ? s.delete(d.xint) : s.add(d.xint); history.replaceState(null, '', '#/explore' + (s.size ? '?i=' + [...s].join(',') : '')); render(true); return; }
  if (d.z) return ex && ex.zoom(+d.z);
  if ('fit' in d) return ex && ex.fit(null);
  if ('locate' in d) { if (!ex) return; t.classList.add('busy'); ex.locate().then(() => t.classList.remove('busy'), err => { t.classList.remove('busy'); toast(err && err.code === 1 ? 'Location is blocked. Allow it in your browser settings to use this.' : 'Could not find your location right now.'); }); return; }
  if ('excl' in d) return showExCard(null);
  if ('profile' in d) return profile();
  if ('clearall' in d) return sheet(`<h2 class="serif">Clear everything?</h2><p>This deletes your saved places and trips from this phone. It cannot be undone.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-clearok>Clear</button></div>`, 'Clear data');
  if ('clearok' in d) { store.clearAll(); closeSheet(); toast('Cleared'); render(true); return; }
  if ('credits' in d) return sheet(`<h2 class="serif">Photo credits</h2><p>All photos come from Wikimedia Commons under their authors' free licences. Tap a name to see the photo, its author and its licence.</p><ul class="credits">${DESTINATIONS.map(x => x.img).map(i => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(i.f)}" target="_blank" rel="noopener">${esc(i.f.replace(/_/g, ' ').replace(/\.\w+$/, ''))}</a> — ${esc(i.by)}</li>`).join('')}</ul>`, 'Photo credits');
});
document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault();
  if (f.dataset.newt) { const pid = f.dataset.newt, name = $('#ntn').value.trim(); if (!name) return; const tr = store.newTrip(name, [[pid]]); closeSheet(); buzz(16); toast(`Added ${BY[pid].name} to ${tr.name}`, { href: `#/trip/${tr.id}`, label: 'Open trip' }); return; }
  if ('search' in f.dataset) { const first = $('#sres a'); if (first) location.hash = first.getAttribute('href'); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') search(e.target.value);
  if (e.target.dataset.tname) { const tr = store.trip(e.target.dataset.tname); if (tr) { tr.name = e.target.value.trim() || 'My trip'; store.saveTrip(tr); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if ($('#sres') && !$('#sres').hidden) { $('#sres').hidden = true; } else if ($('#exCard') && !$('#exCard').hidden) showExCard(null); } });

function profile() {
  const s = store.saved().length, t = store.trips().length;
  sheet(`<h2 class="serif">Your goIRL</h2><div class="stats"><div><b>${s}</b><span>Saved places</span></div><div><b>${t}</b><span>Trips</span></div></div>
    <p>There is no account yet. Your saved places and trips are kept in this browser on this phone only. Clearing browser data or changing phones removes them.</p>
    <div class="pick"><button class="pick-r" data-credits><b>Photo credits</b><small>Wikimedia Commons authors and licences</small></button>
    <a class="pick-r" href="privacy.html"><b>Privacy</b><small>What the app stores and sends</small></a>
    <button class="pick-r danger" data-clearall><b>Clear saved places and trips</b></button></div>`, 'Your data');
}

$('#navBg').innerHTML = navHills();
render();
