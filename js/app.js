import { DESTINATIONS as BUILTIN, JOURNEYS as BUILTIN_J } from './data.js';
import { store } from './store.js';
import { scene, heroArt } from './art.js';

/* ---------- basics ---------- */
const $ = (s, r = document) => r.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
/* content: built-in file first, then the live published content from the admin dashboard (cached on the phone) */
let DESTINATIONS = BUILTIN, JOURNEYS = BUILTIN_J, BY = {};
function setContent(places, journeys) {
  DESTINATIONS = places.filter(p => p && p.id && p.name && isFinite(p.lat) && isFinite(p.lng)).map(p => { const imgs = (Array.isArray(p.imgs) && p.imgs.length ? p.imgs : p.img ? [p.img] : []).filter(i => i && (i.url || i.p)); const art = { forts: 'mountains', hills: 'mountains', nature: 'nature', wildlife: 'nature', beaches: 'beaches', heritage: 'heritage', museums: 'heritage', spiritual: 'spirituality', luxury: 'roadtrips', family: 'adventure' }[p.category] || (p.interests || [])[0] || 'mountains';
    return { ...p, imgs, img: imgs[0] || (p.img && (p.img.url || p.img.p) ? p.img : { art }), todo: p.todo || p.highlights || [], facts: p.facts || [], tips: p.tips || [], food: p.food || [], fest: p.fest || [], spots: p.spots || [] }; });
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
  { id: 'east', label: 'East', sub: 'Tea gardens, rhinos and islands' }, { id: 'west', label: 'West', sub: 'Deserts, forts and beaches' },
  { id: 'central', label: 'Central', sub: 'Tiger forests, temples and the Narmada' }];
const RL = Object.fromEntries(REGIONS.map(r => [r.id, r.label]));
/* place categories, used for the State -> District -> Category structure */
export const CATS = [
  { id: 'forts', label: 'Forts & treks', icon: 'boot' }, { id: 'nature', label: 'Waterfalls & nature', icon: 'leaf' }, { id: 'beaches', label: 'Beaches & coast', icon: 'wave' },
  { id: 'heritage', label: 'Heritage & architecture', icon: 'arch' }, { id: 'museums', label: 'Museums & galleries', icon: 'info' }, { id: 'wildlife', label: 'Wildlife & safaris', icon: 'compass' },
  { id: 'hills', label: 'Hill stations', icon: 'mountain' }, { id: 'luxury', label: 'Luxury & leisure', icon: 'bowl' }, { id: 'spiritual', label: 'Spiritual', icon: 'lamp' }, { id: 'family', label: 'Family & amusement', icon: 'heart' }];
const CL = Object.fromEntries(CATS.map(c => [c.id, c.label]));
/* major cities used for "distance from the nearest mainstream city" when a place has none stored */
const HUBS = [['Mumbai', 19.0760, 72.8777], ['Pune', 18.5204, 73.8567], ['Nashik', 19.9975, 73.7898], ['Chhatrapati Sambhajinagar', 19.8762, 75.3433], ['Nagpur', 21.1458, 79.0882], ['Kolhapur', 16.7050, 74.2433],
  ['Delhi', 28.6139, 77.2090], ['Bengaluru', 12.9716, 77.5946], ['Chennai', 13.0827, 80.2707], ['Kolkata', 22.5726, 88.3639], ['Hyderabad', 17.3850, 78.4867], ['Ahmedabad', 23.0225, 72.5714], ['Jaipur', 26.9124, 75.7873], ['Kochi', 9.9312, 76.2673], ['Goa', 15.4909, 73.8278], ['Guwahati', 26.1445, 91.7362], ['Chandigarh', 30.7333, 76.7794], ['Lucknow', 26.8467, 80.9462]];
function fromCity(d) {
  if (d.city && d.cityKm != null && d.cityKm !== '') return { city: d.city, km: +d.cityKm, inCity: !!d.inCity };
  let best = null; HUBS.forEach(([c, lat, lng]) => { const k = km(d, { lat, lng }); if (!best || k < best.km) best = { city: c, km: Math.round(k) }; });
  return { ...best, inCity: best.km < 8 };
}
const place = d => [d.district, d.state].filter(Boolean).join(', ');
const REGION_OF = {};
[['north', 'Jammu and Kashmir,Ladakh,Himachal Pradesh,Punjab,Haryana,Chandigarh,Delhi,Uttarakhand,Uttar Pradesh'],
 ['south', 'Kerala,Karnataka,Tamil Nadu,Andhra Pradesh,Telangana,Puducherry,Lakshadweep'],
 ['east', 'West Bengal,Odisha,Bihar,Jharkhand,Sikkim,Assam,Arunachal Pradesh,Meghalaya,Nagaland,Manipur,Mizoram,Tripura,Andaman & Nicobar Islands,Andaman and Nicobar Islands'],
 ['west', 'Rajasthan,Gujarat,Maharashtra,Goa,Dadra and Nagar Haveli and Daman and Diu'],
 ['central', 'Madhya Pradesh,Chhattisgarh']].forEach(([r, l]) => l.split(',').forEach(st => REGION_OF[st] = r));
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
  if (img && img.art) return `<figure class="ph ok drawn ${cls}" data-label="${esc(label)}">${scene(img.art)}</figure>`;
  if (!img || !(img.url || img.p)) return `<figure class="ph err ${cls}" data-label="${esc(label)}"></figure>`;
  return `<figure class="ph ${cls}" data-label="${esc(label)}"><img src="${src(img, w)}" srcset="${srcset(img)}" sizes="${sizes}" alt="${esc(alt)}" width="${img.w || 960}" height="${img.h || 640}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async"></figure>`;
}
const byOf = img => img.by || (img.url ? '' : 'Wikimedia Commons contributor');
const creditLink = img => img.url ? esc(img.by || 'goIRL') : `<a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(img.f)}" target="_blank" rel="noopener">${esc(byOf(img))}</a>`;
const credits = imgs => imgs && imgs.length ? `<p class="credit">Photos: ${imgs.map(creditLink).join(', ')}${imgs.some(i => !i.url) ? ' / Wikimedia Commons (free licences; tap a name for details)' : ''}</p>` : '';
document.addEventListener('error', e => { const f = e.target.closest && e.target.closest('figure.ph'); if (e.target.tagName === 'IMG' && f) f.classList.add('err'); }, true);
/* a form the browser refuses (empty required field) gives a short shake */
document.addEventListener('invalid', e => { const f = e.target.form; if (!f || reduce()) return; f.classList.remove('shake'); void f.offsetWidth; f.classList.add('shake'); }, true);
document.addEventListener('error', e => { if (e.target.tagName === 'IMG' && e.target.classList.contains('art')) e.target.style.visibility = 'hidden'; }, true); /* tile photo failed: show the tile colour, not a broken icon */
document.addEventListener('load', e => { const f = e.target.closest && e.target.closest('figure.ph'); if (e.target.tagName === 'IMG' && f) f.classList.add('ok'); }, true);

/* straight-line distance, used only as a rough guide and labelled as such */
const km = (a, b) => { const R = 6371, r = x => x * Math.PI / 180, dl = r(b.lat - a.lat), dn = r(b.lng - a.lng); return 2 * R * Math.asin(Math.sqrt(Math.sin(dl / 2) ** 2 + Math.cos(r(a.lat)) * Math.cos(r(b.lat)) * Math.sin(dn / 2) ** 2)); };
const fmtKm = n => n < 10 ? '<10 km' : `${Math.round(n / (n > 300 ? 50 : 10)) * (n > 300 ? 50 : 10)} km`;
const gmaps = list => `https://www.google.com/maps/dir/${list.map(p => `${p.lat},${p.lng}`).join('/')}`;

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
const saveBtn = (id, cls = '') => { const on = store.isSaved(id); return `<button class="save ${cls}${on ? ' on' : ''}" data-save="${id}" aria-pressed="${on}" aria-label="${on ? 'Remove from saved' : 'Save'} ${esc(BY[id].name)}">${icon('heart')}</button>`; };
function card(d, kind = 'p', sizes = '50vw') {
  return `<article class="card k-${kind}" data-ints="${esc(d.interests.join(' '))}"><a href="#/place/${d.id}" class="card-a" aria-label="${esc(d.name)}, ${esc(place(d))}">
    ${pic(d.img, { sizes, alt: '', label: '' })}<div class="card-b"><h3>${esc(d.name)}</h3><p>${esc(place(d))}</p>${CL[d.category] ? `<span class="ctag">${esc(CL[d.category])}</span>` : ''}</div></a>
    ${saveBtn(d.id)}</article>`;
}
const mini = d => `<a class="mini" href="#/place/${d.id}">${pic(d.img, { sizes: '96px', w: 330, label: d.name })}<span><b>${esc(d.name)}</b><small>${esc(place(d))}</small></span></a>`;
const head = (title, back, extra = '') => `<header class="vh${back ? ' has-back' : ''}">${back ? `<button class="ib back" data-back aria-label="Back">${icon('left')}</button>` : ''}<h1>${title}</h1>${extra}</header>`;
const empty = (ic, title, text, cta) => `<div class="empty">${icon(ic)}<h3>${title}</h3><p>${text}</p>${cta || ''}</div>`;

/* ---------- views ---------- */
const V = {};

/* home rails; a place shown in the carousel or an earlier rail is not repeated */
const photoFirst = l => [...l].sort((a, b) => (hasPhoto(b) ? 1 : 0) - (hasPhoto(a) ? 1 : 0) || (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
const rail = (title, sub, list, more, used) => (list = used ? list.filter(d => !used.has(d.id)).slice(0, 10) : list, used && list.forEach(d => used.add(d.id)), list.length < 3) ? '' : `<section class="sx"><div class="h2row"><h2 class="h2">${title}</h2>${more ? `<a class="more" href="${more}">See all</a>` : ''}</div>${sub ? `<p class="lede">${sub}</p>` : ''}
  <div class="rail cards">${list.slice(0, 10).map(d => card(d, 'r', '62vw')).join('')}</div></section>`;
V.home = () => {
  const trips = store.trips(), saved = store.saved().map(i => BY[i]).filter(Boolean), recent = store.recent().map(i => BY[i]).filter(Boolean);
  const feat = photoFirst(DESTINATIONS.filter(d => d.featured)).slice(0, 6);
  const hub = MEMBER && HUBS.find(h => h[0].toLowerCase() === String(MEMBER.city || '').trim().toLowerCase());
  const near = hub ? DESTINATIONS.map(d => [d, km(d, { lat: hub[1], lng: hub[2] })]).filter(([, k]) => k < 300).sort((a, b) => a[1] - b[1]).map(([d]) => d) : [];
  const rs = REGIONS.map(r => [r, DESTINATIONS.filter(d => regionOf(d) === r.id)]).filter(([, l]) => l.length), used = new Set(feat.map(d => d.id));
  return `
  <header class="top"><img class="logo" src="logo.png" alt="goIRL" width="242" height="128"><span class="ctx">${icon('pin')}${esc(MEMBER && MEMBER.city || 'India')}</span>
    <button class="ib avatar" data-profile aria-label="Profile">${icon('user')}</button></header>
  <section class="intro"><h1 class="ask">Find your next escape</h1><p class="lede">Little-known places. Unforgettable journeys.</p></section>
  ${feat.length ? `<section class="feat" aria-label="Featured places"><div class="feat-s" id="featS">${feat.map((d, i) => `<a class="fslide" href="#/place/${d.id}">${pic(d.img, { sizes: '92vw', w: 960, eager: !i, alt: d.name, label: '' })}
      <span class="fs-t"><small>${icon('pin')}${esc(place(d))}</small><b>${esc(d.name)}</b><em>${esc(d.tagline)}</em><i class="btn sm">Explore destination${icon('right')}</i></span></a>`).join('')}</div>
    ${feat.length > 1 ? `<div class="dots" id="featD" aria-hidden="true">${feat.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}</section>` : ''}
  <section class="sx search-s">
    <form class="search" role="search" data-search><label class="sr" for="q">Search</label>${icon('search')}
      <input id="q" type="search" placeholder="Places, states, experiences..." autocomplete="off" enterkeyhint="search">
      <a class="ib flt" href="#/discover" aria-label="Browse with filters">${icon('sliders')}</a></form>
    <div class="sres" id="sres" hidden aria-live="polite"></div>
  </section>
  <section class="sx"><h2 class="h2">Explore by interest</h2>
    <div class="rail tiles">${INTERESTS.map(i => [i, DESTINATIONS.filter(d => d.interests.includes(i.id))]).filter(([, l]) => l.length).map(([i, l]) => `<a class="tile" href="#/discover?i=${i.id}">${cfgImg('tiles', i.id) ? tileArt('tiles', i.id) : repArt(l, i.id)}<span>${i.label}</span></a>`).join('')}</div></section>
  ${near.length ? rail(`Near ${esc(hub[0])}`, 'Within a few hours of home', near, '', used) : ''}
  ${rail('Hidden gems', 'Quieter places that reward the extra effort', photoFirst(DESTINATIONS.filter(d => d.gem)), '', used)}
  ${rs.length > 1 ? `<section class="sx"><h2 class="h2">Explore India by region</h2>
    <div class="regions">${rs.map(([r, l]) => `<a class="rtile" href="#/discover?r=${r.id}">${cfgImg('regions', r.id) ? tileArt('regions', r.id) : repArt(l, r.id)}<span><b>${r.label} India</b><small>${esc(r.sub)}</small><em>${l.length} places</em></span></a>`).join('')}</div></section>` : ''}
  ${JOURNEYS.length ? `<section class="sx journeys"><div class="h2row"><h2 class="h2">Plan a journey</h2></div>
    <div class="rail jr">${JOURNEYS.map(journeyCard).join('')}</div></section>` : ''}
  ${trips.length ? `<section class="sx"><h2 class="h2">Continue planning</h2>${tripRow(trips[0])}</section>` : ''}
  ${saved.length ? `<section class="sx"><div class="h2row"><h2 class="h2">Your saved places</h2><a class="more" href="#/saved">See all</a></div><div class="rail minis">${saved.slice(0, 8).map(mini).join('')}</div></section>` : ''}
  ${recent.length > 1 ? `<section class="sx"><h2 class="h2">Recently explored</h2><div class="rail minis">${recent.map(mini).join('')}</div></section>` : ''}
  <footer class="foot">Photos credited on each place page. <a href="privacy.html">Privacy</a></footer>`;
};
V.home.after = () => {
  const s = $('#featS'), d = $('#featD'); if (!s || !d) return;
  s.addEventListener('scroll', () => { const i = Math.round(s.scrollLeft / s.firstElementChild.offsetWidth); [...d.children].forEach((x, j) => x.classList.toggle('on', j === i)); }, { passive: true });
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

/* a tile picture: a real photo of a place from the set (featured first), else that place's illustration */
const hasPhoto = d => d.img && (d.img.p || d.img.url);
function repArt(list, fallback) {
  const ph = list.find(d => d.featured && hasPhoto(d)) || list.find(hasPhoto);
  if (ph) return `<img class="art" src="${src(ph.img, 330)}" alt="" loading="lazy" decoding="async">`;
  const a = list.find(d => d.img && d.img.art);
  return scene(a ? a.img.art : fallback);
}
/* state capitals, for "distance from the capital" on state pages */
const CAPITALS = { 'Andhra Pradesh': ['Amaravati', 16.5150, 80.5160], 'Arunachal Pradesh': ['Itanagar', 27.0844, 93.6053], 'Assam': ['Dispur', 26.1433, 91.7898], 'Bihar': ['Patna', 25.5941, 85.1376],
  'Chhattisgarh': ['Raipur', 21.2514, 81.6296], 'Goa': ['Panaji', 15.4909, 73.8278], 'Gujarat': ['Gandhinagar', 23.2156, 72.6369], 'Haryana': ['Chandigarh', 30.7333, 76.7794],
  'Himachal Pradesh': ['Shimla', 31.1048, 77.1734], 'Jharkhand': ['Ranchi', 23.3441, 85.3096], 'Karnataka': ['Bengaluru', 12.9716, 77.5946], 'Kerala': ['Thiruvananthapuram', 8.5241, 76.9366],
  'Madhya Pradesh': ['Bhopal', 23.2599, 77.4126], 'Maharashtra': ['Mumbai', 19.0760, 72.8777], 'Manipur': ['Imphal', 24.8170, 93.9368], 'Meghalaya': ['Shillong', 25.5788, 91.8933],
  'Mizoram': ['Aizawl', 23.7271, 92.7176], 'Nagaland': ['Kohima', 25.6751, 94.1086], 'Odisha': ['Bhubaneswar', 20.2961, 85.8245], 'Punjab': ['Chandigarh', 30.7333, 76.7794],
  'Rajasthan': ['Jaipur', 26.9124, 75.7873], 'Sikkim': ['Gangtok', 27.3389, 88.6065], 'Tamil Nadu': ['Chennai', 13.0827, 80.2707], 'Telangana': ['Hyderabad', 17.3850, 78.4867],
  'Tripura': ['Agartala', 23.8315, 91.2868], 'Uttar Pradesh': ['Lucknow', 26.8467, 80.9462], 'Uttarakhand': ['Dehradun', 30.3165, 78.0322], 'West Bengal': ['Kolkata', 22.5726, 88.3639],
  'Andaman and Nicobar Islands': ['Sri Vijaya Puram', 11.6234, 92.7265], 'Andaman & Nicobar Islands': ['Sri Vijaya Puram', 11.6234, 92.7265], 'Chandigarh': ['Chandigarh', 30.7333, 76.7794],
  'Dadra and Nagar Haveli and Daman and Diu': ['Daman', 20.3974, 72.8328], 'Delhi': ['New Delhi', 28.6139, 77.2090], 'Jammu and Kashmir': ['Srinagar', 34.0837, 74.7973],
  'Ladakh': ['Leh', 34.1526, 77.5771], 'Lakshadweep': ['Kavaratti', 10.5593, 72.6358], 'Puducherry': ['Puducherry', 11.9416, 79.8083] };
function fromCapital(d) {
  const c = CAPITALS[d.state]; if (!c || d.lat == null) return '';
  const k = Math.round(km(d, { lat: c[1], lng: c[2] }));
  return k < 8 ? `In ${c[0]}` : `${k.toLocaleString('en-IN')} km from ${c[0]}`;
}
const stateHref = st => `#/state/${encodeURIComponent(st)}`;
/* a direction page: interest chips that filter the places in place, state tiles, then a grid of places */
const RLIM = 24;
/* map preview: a still map inside a link to the full map (or to Google Maps for one place) */
const mapPrev = (href, label, ext) => `<a class="mapc" href="${href}"${ext ? ' target="_blank" rel="noopener"' : ''} aria-label="${esc(label)}"><div class="mapi" id="mapP"></div><span class="mopen">${icon(ext ? 'nav' : 'pin')}${esc(label)}</span></a>`;
const maps = () => import('./map.js');
const drawPrev = (pts, o = {}) => { const el = $('#mapP'); if (el) maps().then(M => M.drawMap(el, pts, { still: true, ...o })); };
function regionHome(rg, sel) {
  const inR = photoFirst(DESTINATIONS.filter(d => regionOf(d) === rg));
  const ints = INTERESTS.map(i => [i, inR.filter(d => d.interests.includes(i.id)).length]).filter(([, n]) => n);
  const sts = [...new Set(inR.map(d => d.state))].sort().map(st => [st, inR.filter(d => d.state === st)]);
  const n = sel ? inR.filter(d => d.interests.includes(sel)).length : inR.length;
  return head(`Explore ${RL[rg]} India`, true) + `
  <p class="lede rsub">${esc(REGIONS.find(r => r.id === rg).sub)}</p>
  <div class="chips sticky" role="toolbar" aria-label="Filter by interest"><button class="chip${sel ? '' : ' on'}" data-rchip="" aria-pressed="${!sel}">All<small>${inR.length}</small></button>${ints.map(([i, c]) => `<button class="chip${sel === i.id ? ' on' : ''}" data-rchip="${i.id}" aria-pressed="${sel === i.id}">${icon(i.icon)}${i.label}<small>${c}</small></button>`).join('')}</div>
  ${mapPrev(`#/map?r=${rg}${sel ? '&i=' + sel : ''}`, 'View on map')}
  <section class="sx rstates"${sel ? ' hidden' : ''}><h2 class="h2">States</h2>
    <div class="rail tiles big st">${sts.map(([st, l]) => `<a class="tile" href="${stateHref(st)}">${repArt(l, rg)}<span>${esc(st)}<small>${l.length} place${l.length === 1 ? '' : 's'}</small></span></a>`).join('')}</div></section>
  <section class="sx"><div class="h2row"><h2 class="h2" id="rTitle">${sel ? `${IL[sel]} in ${RL[rg]} India` : 'Places to see'}</h2><span class="cnt" id="rCnt">${n}</span></div>
    <div class="grid" id="rGrid" data-rg="${rg}">${inR.map(d => card(d, 'p', '50vw')).join('')}</div>
    <div class="empty" id="rEmpty" hidden>${icon('search')}<h3>Nothing here yet</h3><p>No places match this interest in ${RL[rg]} India yet.</p></div>
    <div class="pad"><button class="btn line w" id="rMore" data-rmore hidden>Show all places</button></div></section>`;
}
/* show the cards that match the chip, the first RLIM unless "show all" was tapped */
function regionFilter(sel, all) {
  const g = $('#rGrid'); if (!g) return;
  let n = 0; [...g.children].forEach(c => { const ok = !sel || c.dataset.ints.split(' ').includes(sel); c.hidden = !ok || (!all && n >= RLIM); if (ok) n++; });
  $('#rCnt').textContent = n; $('#rEmpty').hidden = !!n; $('#rMore').hidden = all || n <= RLIM; $('#rMore').textContent = `Show all ${n} places`;
  $('#rTitle').textContent = sel ? `${IL[sel]} in ${RL[g.dataset.rg]} India` : 'Places to see';
  const st = $('.rstates'); if (st) st.hidden = !!sel;
}

/* a state page: every place as a staggered, two-column wall of picture tiles */
const RATIOS = ['3/4', '1/1', '4/5', '2/3', '5/6', '3/4'];
V.state = (q, id) => {
  const st = id, list = DESTINATIONS.filter(d => d.state === st);
  if (!list.length) return head('State', true) + empty('pin', 'No places yet', 'This state has no places in the directory yet.', '<a class="btn" href="#/discover">Browse all places</a>');
  const c = CAPITALS[st], dist = d => c && d.lat != null ? km(d, { lat: c[1], lng: c[2] }) : 1e9;
  const sorted = [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0) || dist(a) - dist(b));
  return head(esc(st), true) + `
  <p class="lede rsub">${list.length} place${list.length === 1 ? '' : 's'}${c ? ` · distances from ${esc(c[0])}` : ''}</p>
  ${mapPrev(`#/map?st=${encodeURIComponent(st)}`, 'View on map')}
  <div class="mason">${sorted.map((d, i) => `<a class="mtile" href="#/place/${d.id}" style="--ar:${RATIOS[hashN(d.id) % RATIOS.length]}">
    ${pic(d.img, { sizes: '50vw', w: 330, label: d.name })}<span><b>${esc(d.name)}</b><small>${icon('pin')}${esc(fromCapital(d) || d.district || '')}</small></span></a>`).join('')}</div>`;
};

/* discovery view with multi-select interests and a state filter */
V.discover = q => {
  /* (region pages render through regionHome; its chips filter in place) */
  const sel = (q.get('i') || '').split(',').filter(x => IL[x]), st = q.get('s') || '', rg = RL[q.get('r')] ? q.get('r') : '', ct = CL[q.get('c')] ? q.get('c') : '', ds = q.get('d') || '';
  const list = DESTINATIONS.filter(d => (!sel.length || sel.some(i => d.interests.includes(i))) && (!st || d.state === st) && (!rg || regionOf(d) === rg) && (!ct || d.category === ct) && (!ds || d.district === ds));
  if (rg && sel.length <= 1 && !st && !ct && !ds) return regionHome(rg, sel[0]);
  const title = ds ? esc(ds) : ct && !sel.length ? CL[ct] : rg && sel.length === 1 && !st ? `${IL[sel[0]]} in the ${RL[rg].toLowerCase()}` : sel.length === 1 && !st && !rg ? IL[sel[0]] : st && !sel.length ? esc(st) : 'Discover';
  return head(title, true) + `
  <div class="fbar"><span>${list.length} place${list.length === 1 ? '' : 's'}</span><button class="pill" data-state>${icon('pin')}${st ? esc(st) : 'All states'}</button>${rg ? `<span class="pill">${icon('compass')}${RL[rg]}</span>` : ''}${ct ? `<span class="pill">${CL[ct]}</span>` : ''}${ds ? `<span class="pill">${esc(ds)}</span>` : ''}${sel.length || st || rg || ct || ds ? '<a class="pill ghost" href="#/discover">Clear</a>' : ''}</div>
  ${list.length ? `<div class="grid">${list.map(d => card(d, 'p', '50vw')).join('')}</div>` : empty('search', 'Nothing matches yet', 'Try fewer interests or another state.', '<a class="btn" href="#/discover">Clear filters</a>')}`;
};

V.discover.after = q => { if (!$('#rGrid')) return; regionFilter((q.get('i') || '').split(',').filter(x => IL[x])[0] || '', false); drawPrev(DESTINATIONS.filter(d => regionOf(d) === $('#rGrid').dataset.rg)); };

/* place page: photos, a compact summary, then tabs so the page never becomes one long scroll */
const PTABS = [['about', 'About'], ['do', 'Explore'], ['eat', 'Food & events'], ['plan', 'Plan'], ['quiz', 'Learn'], ['tips', 'Tips']]; // keys unchanged so saved tab state keeps working
let PT = { id: '', tab: 'about' };
const hashN = t => [...t].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7);
const mix = h => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return h >>> 0; };
const shuffle = (arr, seed) => arr.map((x, i) => [x, mix(mix(hashN(seed + '|' + i)))]).sort((a, b) => a[1] - b[1]).map(x => x[0]);
const mapQ = (n, d) => `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(n + ', ' + (d.name !== n ? d.name + ', ' : '') + (d.district || '') + ', ' + d.state)}`;
function monthStrip(d) {
  if (!d.months || d.months.length !== 12) return d.season ? `<p class="lede sm">${icon('cal')}Best: ${esc(d.season)}</p>` : '';
  const now = new Date().getMonth(), L = 'JFMAMJJASOND';
  return `<div class="mrow"><span class="mlab">Best months</span><div class="mstrip" role="img" aria-label="Best months: ${MONTHS.filter((_, i) => d.months[i] === '2').join(', ')}">${[...L].map((l, i) => `<i class="m${d.months[i]}${i === now ? ' now' : ''}" title="${MONTHS[i]}">${l}</i>`).join('')}</div></div>`;
}
/* best months as ranges, read from the 12-character months data (2 best, 1 okay, 0 not ideal) */
function bestRange(m) {
  if (!m || m.length !== 12 || !m.includes('2')) return '';
  if (!m.includes('0') && !m.includes('1')) return 'All year';
  const S = MONTHS.map(x => x.slice(0, 3)), runs = []; let st = [...m].findIndex((v, i) => v !== '2' && m[(i + 1) % 12] === '2');
  for (let k = 1; k <= 12; k++) { const i = (st + k) % 12; if (m[i] !== '2') continue; const prev = (i + 11) % 12; if (m[prev] === '2' && runs.length) runs[runs.length - 1][1] = i; else runs.push([i, i]); }
  return runs.sort((x, y) => x[0] - y[0]).map(([a, b]) => a === b ? S[a] : `${S[a]} – ${S[b]}`).join(', ');
}
const norm = t => t.toLowerCase().replace(/([a-z]{3})[a-z]*/g, '$1').replace(/\s*(to|–|-|,|and)\s*/g, '-').replace(/[^a-z-]/g, '');
const MSTATE = { 2: 'Best', 1: 'Okay', 0: 'Not ideal' };
function seasonDetail(d) {
  const now = new Date().getMonth();
  return `<div class="mdet" id="mdet" inert><div><div class="mgrid">${[...d.months].map((v, i) => `<span class="m${v}${i === now ? ' now' : ''}" aria-label="${MONTHS[i]}: ${MSTATE[v]}${i === now ? ', this month' : ''}">${MONTHS[i].slice(0, 3)}</span>`).join('')}</div>
    <p class="mleg"><span><i class="m2"></i>Best</span><span><i class="m1"></i>Okay</span><span><i class="m0"></i>Not ideal</span><span><i class="nw"></i>This month</span></p>${d.season && norm(d.season) !== norm(bestRange(d.months)) ? `<p class="mnote">${esc(d.season)}</p>` : ''}</div></div>`;
}
function quizFor(d) {
  const qs = [];
  if (d.quiz && d.quiz.q) qs.push({ q: d.quiz.q, o: d.quiz.o, a: d.quiz.a });
  const ds = [...new Set(DESTINATIONS.map(x => x.district).filter(x => x && x !== d.district))];
  if (d.district && ds.length >= 2) qs.push({ q: `Which district is ${d.name} in?`, o: [d.district, ...shuffle(ds, d.id).slice(0, 2)], a: 0 });
  const zero = d.months ? [...d.months].map((v, i) => v === '0' ? MONTHS[i] : '').filter(Boolean) : [];
  if (d.months && d.months.includes('2') && zero.length >= 2) { const bests = [...d.months].map((v, i) => v === '2' ? MONTHS[i] : '').filter(Boolean), z = shuffle(zero, d.id + 'z'); qs.push({ q: `Which is one of the best months to visit ${d.name}?`, o: [shuffle(bests, d.id + 'b')[0], z[0], z[1]], a: 0 }); }
  else { const cs = CATS.filter(c => c.id !== d.category); if (CL[d.category]) qs.push({ q: `What kind of place is ${d.name}?`, o: [CL[d.category], ...shuffle(cs.map(c => c.label), d.id).slice(0, 2)], a: 0 }); }
  if (qs.length < 3 && CL[d.category] && !qs.some(x => x.q.startsWith('What kind'))) { const cs = CATS.filter(c => c.id !== d.category); qs.push({ q: `What kind of place is ${d.name}?`, o: [CL[d.category], ...shuffle(cs.map(c => c.label), d.id).slice(0, 2)], a: 0 }); }
  return qs.slice(0, 3).map((x, i) => { const o = shuffle(x.o.map((t, j) => ({ t, ok: j === x.a })), d.id + i); return { q: x.q, o }; });
}
const QA = {}; /* answers given in this session, per place */
function quizHTML(d) {
  const qs = quizFor(d), ans = QA[d.id] || [], done = ans.filter(x => x != null).length, right = ans.filter((x, i) => x != null && qs[i].o[x].ok).length, best = store.quiz()[d.id] || 0;
  return `<div class="quiz">${qs.map((x, i) => `<div class="qq"><p><b>${i + 1}.</b> ${esc(x.q)}</p><div class="qo">${x.o.map((o, j) => { const st = ans[i] == null ? '' : o.ok ? ' ok' : ans[i] === j ? ' no' : ' dim'; return `<button data-qa="${i}:${j}" ${ans[i] != null ? 'disabled' : ''} class="${st}">${esc(o.t)}</button>`; }).join('')}</div></div>`).join('')}
    ${done === qs.length ? `<div class="qres ${right === qs.length ? 'win' : ''}">${right === qs.length ? `${icon('heart', 'fill')}<b>${esc(d.name)} expert!</b><span>All ${qs.length} right. Badge added to your profile.</span>` : `<b>${right} of ${qs.length} right</b><span>Read the About tab and try again.</span><button class="pill ghost" data-qreset>Try again</button>`}</div>` : best === qs.length ? `<p class="fine l">You already earned this badge.</p>` : ''}</div>`;
}
function pairHTML(d) {
  const n = DESTINATIONS.filter(x => x.id !== d.id).map(x => [x, km(d, x)]).filter(([, k]) => k < 80).sort((a, b) => a[1] - b[1]).slice(0, 2);
  if (!n.length) return `<p class="lede sm">No other places nearby yet. More are coming.</p>`;
  const day = (lbl, x, extra) => `<a class="pday" href="#/place/${x.id}">${pic(x.img, { sizes: '64px', w: 330, label: x.name })}<span><small>${lbl}</small><b>${esc(x.name)}</b><em>${extra}</em></span></a>`;
  return `<div class="pair">${day('Day 1', d, esc(d.dur || 'Spend the day here'))}${day('Day 2', n[0][0], `about ${fmtKm(n[0][1])} away`)}${n[1] ? day('Or swap in', n[1][0], `about ${fmtKm(n[1][1])} away`) : ''}</div>
    <button class="btn line sm" data-pair="${d.id}:${n[0][0].id}">${icon('route')}Make this a 2-day trip</button>`;
}
V.state.after = (q, id) => drawPrev(DESTINATIONS.filter(d => d.state === id));

V.place = (q, id) => {
  const d = BY[id]; if (!d) return notFound();
  store.seen(id); trackView(id);
  if (PT.id !== id) PT = { id, tab: 'about' };
  const near = DESTINATIONS.filter(x => x.id !== id).map(x => [x, km(d, x)]).sort((a, b) => a[1] - b[1]).slice(0, 3);
  const inJ = JOURNEYS.filter(j => j.stops.some(s => s.id === id));
  const imgs = d.imgs.length ? d.imgs : [d.img], fc = fromCity(d), cat = CATS.find(c => c.id === d.category), been = store.isBeen(id), badge = (store.quiz()[id] || 0) >= 3;
  const qi = (ic, big, small) => `<div class="qi">${icon(ic)}<span><b>${big}</b><small>${small}</small></span></div>`;
  const pan = (k, html) => `<section class="ppan" data-pan="${k}" ${PT.tab === k ? '' : 'hidden'}>${html}</section>`;
  return `<article class="pd">
  <div class="pd-hero gal" data-gal>
    <div class="gal-s" id="galS">${imgs.map((im, i) => `<button class="gal-i" data-lb="${i}" aria-label="Photo ${i + 1} of ${imgs.length}, open full screen">${pic(im, { sizes: '100vw', w: 1280, eager: !i, alt: i ? '' : d.name, label: d.name })}</button>`).join('')}</div>
    ${imgs.length > 1 ? `<span class="gal-n" id="galN">1 / ${imgs.length}</span><div class="gal-d" id="galD">${imgs.map((_, i) => `<i class="${i ? '' : 'on'}"></i>`).join('')}</div>` : ''}
    <button class="ib back glass" data-back aria-label="Back">${icon('left')}</button>${saveBtn(d.id, 'glass big')}</div>
  <div class="pd-b">
    <p class="kicker">${d.state ? `<a href="#/state/${encodeURIComponent(d.state)}">${esc(d.state)}</a>` : esc(place(d))}</p><h1 class="serif">${esc(d.name)}</h1>
    <p class="pd-tag">${esc(d.tagline)}${badge ? ' <i class="bd f">Expert</i>' : ''}</p>
    <div class="pacts"><button class="been add" data-addtrip="${d.id}">${icon('plus')}<span>Add to trip</span></button><button class="been sec${been ? ' on' : ''}" data-been="${d.id}" aria-pressed="${been}">${icon(been ? 'heart' : 'pin', been ? 'fill' : '')}<span>${been ? 'Been here' : 'Been here?'}</span></button></div>
    <p class="pmeta">${cat ? `<a href="#/discover?c=${cat.id}">${icon(cat.icon)}${cat.label}</a>` : ''}${d.district ? `<a href="#/discover?d=${encodeURIComponent(d.district)}">${icon('pin')}${esc(d.district)}</a>` : ''}${d.diff && !d.trek ? `<span>${icon('boot')}${esc(d.diff)}</span>` : ''}</p>
    <h2 class="kbg">Know before you go</h2>
    <div class="kfacts">${qi('road', fc.inCity ? 'In ' + esc(fc.city) : fc.km + ' km', fc.inCity ? 'Distance' : 'from ' + esc(fc.city))}${d.dur ? qi('route', esc(d.dur), 'Suggested visit') : ''}</div>
    ${bestRange(d.months) ? `<button class="qbtn" data-season aria-expanded="false" aria-controls="mdet">${icon('cal')}<span><small>Best time to visit</small><b>${bestRange(d.months)}</b></span><em>Months</em>${icon('down', 'chev')}</button>` : d.season ? `<p class="qbtn st">${icon('cal')}<span><small>Best time to visit</small><b>${esc(d.season)}</b></span></p>` : ''}
    ${bestRange(d.months) ? seasonDetail(d) : ''}
    ${d.lat != null ? `<a class="gmap" href="https://www.google.com/maps/search/?api=1&query=${d.lat},${d.lng}" target="_blank" rel="noopener">${icon('nav')}Open in Google Maps</a>` : ''}
  </div>
  <div class="ptabs" role="tablist">${PTABS.map(([k, l]) => `<button role="tab" data-ptab="${k}" aria-selected="${PT.tab === k}" class="${PT.tab === k ? 'on' : ''}">${l}</button>`).join('')}</div>
  <div class="pd-b pans">
    ${pan('about', `<p class="pd-intro">${esc(d.intro)}</p>
      ${d.story ? `<div class="story clamp" id="story">${d.story.split(/\n\s*\n/).map(p => `<p>${esc(p)}</p>`).join('')}</div><button class="more-b" data-more>Read the full story</button>` : ''}
      ${credits(d.imgs)}`)}
    ${pan('do', `${d.todo.length ? `<ol class="todo">${d.todo.map(h => `<li>${esc(h)}</li>`).join('')}</ol>` : ''}
      ${d.trek ? `<h2 class="h3">Trek details</h2><div class="trek"><div>${icon('pin')}<span><small>Start from</small><b>${esc(d.trek.base)}</b></span></div><div>${icon('route')}<span><small>Climb</small><b>${esc(d.trek.up)}</b></span></div>${d.diff ? `<div>${icon('boot')}<span><small>Difficulty</small><b>${esc(d.diff)}</b></span></div>` : ''}<p>${icon('info')}${esc(d.trek.water)}</p></div>` : ''}
      ${d.spots.length ? `<h2 class="h3">Photo spots</h2><div class="spots">${d.spots.map(sp => `<a class="spot" href="${mapQ(sp.n, d)}" target="_blank" rel="noopener">${icon('pin')}<span><b>${esc(sp.n)}</b><small>${esc(sp.t)}</small></span>${icon('right', 'chev')}</a>`).join('')}</div>` : ''}`)}
    ${pan('eat', `${d.food.length ? `<h2 class="h3 first">Local food to try</h2><div class="foods">${d.food.map((f, i) => { const [n, ...r] = f.split(/,\s(.+)/); return `<div class="food f${i % 4}"><b>${esc(n)}</b>${r[0] ? `<small>${esc(r[0])}</small>` : ''}</div>`; }).join('')}</div>` : ''}
      <h2 class="h3">Festivals and events</h2>${d.fest.length ? `<div class="fests">${d.fest.map(f => `<div class="fest">${icon('cal')}<span><b>${esc(f.n)}</b><small>${esc(f.w)}</small></span></div>`).join('')}</div><p class="fine l">Dates move with the calendar each year; check before you plan.</p>` : `<p class="lede sm">No big festivals here. Come for the place itself.</p>`}`)}
    ${pan('plan', `<h2 class="h3 first">Pair it with</h2>${pairHTML(d)}
      <h2 class="h3">Good to know</h2><ul class="gtk">${d.tips.map(t => `<li>${esc(t)}</li>`).join('')}<li>Distances here are straight-line guides, not road distances.</li></ul>
      <h2 class="h3">Nearby</h2><div class="nearL">${near.map(([n, k]) => `<a class="mini" href="#/place/${n.id}">${pic(n.img, { sizes: '96px', w: 330, label: n.name })}<span><b>${esc(n.name)}</b><small>${esc(n.district || n.state)} · about ${fmtKm(k)} away</small></span></a>`).join('')}</div>
      ${inJ.length ? `<h2 class="h3">Part of these journeys</h2><div class="rail jr">${inJ.map(journeyCard).join('')}</div>` : ''}`)}
    ${pan('quiz', `<p class="lede sm first">Three quick questions. Get all three right to earn the ${esc(d.name)} badge.</p><div id="quizB">${quizHTML(d)}</div>
      ${d.facts.length ? `<h2 class="h3">Did you know?</h2><div class="rail factr">${d.facts.map((f, i) => `<div class="fact f${i % 3}"><span>Fact ${i + 1}</span><p>${esc(f)}</p></div>`).join('')}</div>` : ''}`)}
    ${pan('tips', `<p class="lede sm first">Tips from people who have been. New tips appear after a quick check by the goIRL team.</p><div id="tipsL" aria-busy="true"><p class="sr">Loading tips…</p>${'<div class="skl"><i></i><i></i></div>'.repeat(2)}</div>
      ${ME ? `<form class="tipf" data-tipf="${d.id}"><textarea name="t" rows="3" maxlength="280" placeholder="Share a useful tip: best time, a hidden spot, what to carry…" required></textarea><button class="btn sm" type="submit">Send tip</button></form>` : ''}`)}
  </div></article>`;
};
V.place.after = (q, id) => {
  const s = $('#galS'), n = $('#galN'), dots = $('#galD');
  if (s && n) s.addEventListener('scroll', () => { const i = Math.round(s.scrollLeft / s.clientWidth); n.textContent = `${i + 1} / ${s.children.length}`; [...dots.children].forEach((x, j) => x.classList.toggle('on', j === i)); }, { passive: true });
  if (PT.tab === 'tips') loadTips(id);
};
/* 1 parallax: the destination photo drifts slower than the page (one transform per frame, place page only) */
let parF = 0;
addEventListener('scroll', () => { if (parF || document.body.dataset.view !== 'place' || reduce()) return; parF = requestAnimationFrame(() => { parF = 0; const g = $('.pd-hero .gal-s'); if (g && scrollY < 600) g.style.transform = `translateY(${Math.round(scrollY * .35)}px)`; }); }, { passive: true });
const TIPS = {};
function loadTips(id) {
  const box = $('#tipsL'); if (!box) return;
  const show = list => { if (parse().id !== id || !$('#tipsL')) return; $('#tipsL').removeAttribute('aria-busy'); $('#tipsL').innerHTML = list.length ? list.map(t => `<div class="tip-c${t.status !== 'approved' ? ' pend' : ''}"><p>${esc(t.text)}</p><small>${esc(t.name || 'A traveller')}${t.status !== 'approved' ? ' · waiting for review' : ''}</small></div>`).join('') : '<p class="fine l">No tips yet. Be the first.</p>'; };
  if (TIPS[id]) show(TIPS[id]);
  getCloud().then(async c => { const [pub, mine] = await Promise.all([c.tips(id), ME ? c.myTips(ME.uid, id).catch(() => []) : []]); const all = [...pub, ...mine.filter(m => m.status !== 'approved')]; TIPS[id] = all.sort((a, b) => tsOf(b.createdAt) - tsOf(a.createdAt)); show(TIPS[id]); }).catch(() => { if (!TIPS[id]) { box.removeAttribute('aria-busy'); box.innerHTML = '<p class="fine l">Tips could not load. Check your connection.</p>'; } });
}
/* full-screen photo viewer */
function lightbox(d, start) {
  const imgs = d.imgs; if (!imgs.length) return;
  const el = document.createElement('div'); el.id = 'lb'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', `${d.name} photos`);
  el.innerHTML = `<div class="lb-s">${imgs.map(im => `<figure><img src="${src(im, 1280)}" srcset="${srcset(im)}${im.w > 1280 && !im.url ? `, ${src(im, 1920)} 1920w` : ''}" sizes="100vw" alt=""><figcaption>${creditLink(im)}</figcaption></figure>`).join('')}</div><button class="ib glass lb-x" data-lbx aria-label="Close">${icon('x')}</button>`;
  document.body.appendChild(el); document.body.classList.add('lbon');
  const s = el.firstChild; s.scrollLeft = start * s.clientWidth; el.querySelector('.lb-x').focus();
}
const closeLB = () => { const el = $('#lb'); if (el) { el.remove(); document.body.classList.remove('lbon'); } };

V.journey = (q, id) => {
  const j = JOURNEYS.find(x => x.id === id); if (!j) return notFound();
  const stops = j.stops.map(s => [BY[s.id], +s.days || 1]), days = stops.reduce((a, [, n]) => a + n, 0);
  let leg = '';
  return `<article class="pd"><div class="pd-hero short">${pic(stops[0][0].img, { sizes: '100vw', w: 1280, eager: true, label: '' })}<button class="ib back glass" data-back aria-label="Back">${icon('left')}</button></div>
  <div class="pd-b"><p class="kicker">Curated journey · ${stops.length} stops</p><h1 class="serif">${esc(j.title)}</h1><p class="pd-tag">${esc(j.sub)}</p>
  <p class="dur big">${icon('cal')}Suggested pace: ${days} days, plus travel between stops</p>
  ${mapPrev(`#/map?j=${j.id}`, 'View route on map')}
  <ol class="tl">${stops.map(([d, n], i) => { leg = i ? `<span class="leg" style="--i:${i}">about ${fmtKm(km(stops[i - 1][0], d))} from ${esc(stops[i - 1][0].name)} in a straight line</span>` : ''; return `<li>${leg}<a class="tl-c" href="#/place/${d.id}">${pic(d.img, { sizes: '30vw', w: 330, label: d.name })}<span><b>${esc(d.name)}</b><small>${esc(d.district || d.state)} · ${n} day${n > 1 ? 's' : ''}</small><em>${esc(d.tagline)}</em></span></a></li>`; }).join('')}</ol>
  ${j.note ? `<p class="note">${icon('info')}${esc(j.note)}</p>` : ''}
  <p class="note">${icon('info')}Distances are straight-line guides, not road distances. Check routes and travel times before booking.</p></div></article>
  <div class="actbar"><button class="btn" data-plan="${j.id}">${icon('route')}Plan this trip</button></div>`;
};

V.journey.after = (q, id) => { const j = JOURNEYS.find(x => x.id === id); if (j) drawPrev(j.stops.map(s => BY[s.id]), { route: true }); };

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
  ${all.length ? mapPrev(`#/map?trip=${t.id}`, 'View route on map').replace('class="mapc"', 'class="mapc in"') : ''}
  ${t.days.map((day, di) => `<section class="day" data-day="${di}"><div class="day-h"><h2>Day ${di + 1}</h2>
      ${day.length ? `<a class="pill ghost" target="_blank" rel="noopener" href="${gmaps(day.map(i => BY[i]).filter(Boolean))}">${icon('nav')}Directions</a>` : ''}
      ${t.days.length > 1 && !day.length ? `<button class="pill ghost" data-delday="${di}">Remove day</button>` : ''}</div>
    ${day.length ? `<ol class="stops">${day.map((pid, si) => { const d = BY[pid]; if (!d) return ''; const leg = prev ? `<span class="leg">about ${fmtKm(km(prev, d))} from ${esc(prev.name)}</span>` : ''; prev = d;
      const first = di === 0 && si === 0, last = di === t.days.length - 1 && si === day.length - 1;
      return `<li class="stop" data-k="${pid}">${leg}<div class="stop-r"><a href="#/place/${pid}" class="stop-a">${pic(d.img, { sizes: '64px', w: 330, label: d.name })}<span><b>${esc(d.name)}</b><small>${esc(d.district || d.state)}</small></span></a>
        <div class="stop-c"><button class="ib sm" data-mv="-1" data-pid="${pid}" ${first ? 'disabled' : ''} aria-label="Move ${esc(d.name)} earlier">${icon('up')}</button><button class="ib sm" data-mv="1" data-pid="${pid}" ${last ? 'disabled' : ''} aria-label="Move ${esc(d.name)} later">${icon('down')}</button><button class="ib sm" data-rm="${pid}" aria-label="Remove ${esc(d.name)}">${icon('x')}</button></div></div></li>`; }).join('')}</ol>`
      : `<p class="dayempty">Nothing planned yet. Use the arrows on a stop to move it here.</p>`}</section>`).join('')}
  <div class="trip-act"><button class="btn line" data-addday>${icon('plus')}Add a day</button><a class="btn line" href="#/discover">${icon('search')}Add places</a></div>
  <p class="fine">Saved to your account. Up and down arrows move a stop within a day or into the next or previous day.</p></div>`;
};

V.trip.after = (q, id) => {
  const t = store.trip(id); if (!t) return; const ids = t.days.flat(), prev = LAST[id];
  const fresh = prev ? ids.filter(x => !prev.includes(x)) : FRESH && ids.includes(FRESH) ? [FRESH] : [];
  LAST[id] = ids; FRESH = null;
  if (!reduce()) fresh.forEach(k => document.querySelector(`.stop[data-k="${k}"]`)?.animate([{ opacity: 0, transform: 'translateY(-10px) scale(.97)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 120, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
  drawPrev(ids.map(i => BY[i]), { route: true });
};

/* full map: a region (optionally one interest), a state, a journey or a trip; tap a pin for a preview card */
V.map = q => {
  const rg = q.get('r'), i = q.get('i'), st = q.get('st'), j = JOURNEYS.find(x => x.id === q.get('j')), t = q.get('trip') && store.trip(q.get('trip'));
  const title = j ? j.title : t ? t.name : st ? st : rg ? `${RL[rg] || ''} India${i && IL[i] ? ' · ' + IL[i] : ''}` : 'Map';
  return head(esc(title), true) + `<div class="fmap"><div class="mapi" id="mapF"></div></div><div class="mcard" id="mapCard" hidden></div>`;
};
V.map.after = q => {
  const rg = q.get('r'), i = q.get('i'), st = q.get('st'), j = JOURNEYS.find(x => x.id === q.get('j')), t = q.get('trip') && store.trip(q.get('trip'));
  const pts = j ? j.stops.map(s => BY[s.id]) : t ? t.days.flat().map(x => BY[x]) : DESTINATIONS.filter(d => (st ? d.state === st : regionOf(d) === rg) && (!i || d.interests.includes(i)));
  const card = $('#mapCard');
  maps().then(M => M.drawMap($('#mapF'), pts.filter(Boolean), { route: !!(j || t), onPick: d => { card.innerHTML = `<a class="mini" href="#/place/${d.id}">${pic(d.img, { sizes: '96px', w: 330, label: '' })}<span><b>${esc(d.name)}</b><small>${esc(place(d))}</small></span>${icon('right')}</a>`; card.hidden = false; } }));
};

V.profile = () => {
  const sv = store.saved().map(i => BY[i]).filter(Boolean), t = store.trips().length;
  return head('Profile', false) + `<div class="pad">${ME ? `<div class="me-card">${ME.photo ? `<img src="${esc(ME.photo)}" alt="" width="56" height="56" referrerpolicy="no-referrer">` : `<span class="me-i">${esc((ME.name || ME.email || '?')[0].toUpperCase())}</span>`}<span><b>${esc(ME.name || 'Traveller')}</b><small>${esc(ME.email || '')}</small>${MEMBER && MEMBER.city ? `<small>${icon('pin')}${esc(MEMBER.city)}</small>` : ''}</span></div>` : ''}<div class="stats"><a href="#/saved"><b>${sv.length}</b><span>Saved places</span></a><div><b>${t}</b><span>Trips</span></div><div><b>${store.been().filter(i => BY[i]).length}</b><span>Been here</span></div><div><b>${Object.entries(store.quiz()).filter(([k, v]) => BY[k] && v >= 3).length}</b><span>Quiz badges</span></div></div>
    ${(() => { const b = store.been().map(i => BY[i]).filter(Boolean); return b.length ? `<h2 class="h3">Places you have been</h2><div class="rail minis">${b.map(mini).join('')}</div>` : ''; })()}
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
/* ---------- Feed: sports plans people post and others join ---------- */
/* One form for every sport: each sport only lists its own extra questions here (data, not separate forms) */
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
};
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
  if (p.kind === 'contrib') return `${rupee(p.cost || 0)} per person (estimate) · pay ${p.pay === 'before' ? 'before the game' : 'at the venue'}${p.costNote ? ` · ${p.costNote}` : ''}`;
  if (p.kind === 'sponsored') return `${p.cost ? `${rupee(p.cost)} per person still payable` : 'Free to join'}${p.sponsor ? ` · Sponsored by ${p.sponsor}` : ''}`;
  if (p.kind === 'tourney') { const t = todayISO(), dl = p.deadline;
    return [p.fee ? `Entry ${rupee(p.fee)}` : 'Free entry', p.teams === 'teams' ? `Teams of ${p.teamSize}` : 'Individual entry',
      dl ? (dl < t ? 'Registration closed' : dl === t ? 'Registration closes today' : dl === addDays(t, 1) ? 'Registration closes tomorrow' : `Register by ${new Date(dl + 'T00:00:00').toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`) : '',
      p.prize ? `Prize: ${p.prize}` : ''].filter(Boolean).join(' · '); }
  if (p.kind === 'fun') return p.cost ? `${rupee(p.cost)} per person for the venue (estimate)` : 'Free';
  return '';
}
/* ---------- the feed: what can I play, where and when, can I join ---------- */
const FF = { q: '', date: '', price: '', kind: '', skill: '', spots: false, saved: false, city: null }; // kept while moving between the feed and a game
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
  return { join: `<button class="${c}" data-pjoin="${p.id}">Join</button>`, req: `<button class="${c}" data-preq="${p.id}">Request to join</button>`,
    in: `<button class="${c} pin" data-pleave="${p.id}" aria-pressed="true">${icon('check')}Going</button>`,
    asked: `<button class="${c} ghost" data-pleave="${p.id}" aria-pressed="true">Requested</button>`,
    host: `<button class="${c} ghost" data-pmanage="${p.id}">${icon('users')}Manage</button>`,
    full: `<button class="${c}" disabled>Full</button>`, closed: '<span class="gc-st">Joining closed</span>',
    cancelled: '<span class="gc-st bad">Cancelled</span>', done: '<span class="gc-st">Completed</span>' }[j.s];
}
const gameSaveBtn = id => { const on = store.isGame(id); return `<button class="gsave${on ? ' on' : ''}" data-gsave="${id}" aria-pressed="${on}" aria-label="${on ? 'Remove from saved games' : 'Save this game'}">${icon('bookmark', on ? 'fill' : '')}</button>`; };
function planCard(p, preview) {
  const S = SPORTS[p.sport], j = joinState(p), fl = fmtLine({ ...p, skill: '' }), names = Object.entries(p.going || {});
  if (p.uid in (p.going || {})) names.sort(([a]) => a === p.uid ? -1 : 0);
  const host = p.name || 'a player', others = j.n - (p.plays ? 1 : 0);
  const who = p.plays ? `${esc(host)}${others > 0 ? ` + ${others}` : ''}` : `Hosted by ${esc(host)}${j.n ? ` · ${j.n} going` : ''}`;
  const spots = j.cap ? (j.left > 0 ? `<b class="${j.left <= 2 ? 'hot' : ''}">${j.left} spot${j.left === 1 ? '' : 's'} left</b>` : '<b>Full</b>') : '';
  const tags = [`<span class="tg${payNow(p) ? '' : ' free'}">${esc(shortCost(p))}</span>`, p.kind !== 'fun' ? `<span class="tg k-${p.kind}">${KINDS[p.kind]}</span>` : '',
    S.book && p.booked === 'yes' ? `<span class="tg ok">${icon('check')}${S.book} booked</span>` : S.book && p.booked === 'no' ? `<span class="tg">${S.book} not booked yet</span>` : '',
    p.skill && p.skill !== 'All levels' ? `<span class="tg">${esc(p.skill)}</span>` : ''].join('');
  return `<article class="gc${j.s === 'cancelled' || j.s === 'done' ? ' dim' : ''}${preview ? ' pv' : ''}" id="pl-${p.id || 'preview'}">
    ${preview ? '' : `<a class="gc-a" href="#/plan/${p.id}" aria-label="${esc(p.title)}: ${esc(whenTxt(p))}, ${esc(p.venue)}"></a>`}
    <div class="gc-h"><span class="gc-ic">${icon('s-' + p.sport)}</span><div class="gc-t"><h3>${esc(p.title)}</h3><p>${S.label}${fl ? ' · ' + esc(fl) : ''}</p></div>${preview ? '' : gameSaveBtn(p.id)}</div>
    <p class="gc-l">${icon('cal')}<b>${esc(whenTxt(p))}</b>${p.dur ? `<span> · ${durTxt(p.dur)}</span>` : ''}</p>
    <p class="gc-l">${icon('pin')}<span>${esc(p.venue)}${p.area ? `<span class="mu">, ${esc(p.area)}</span>` : ''}</span></p>
    <div class="gc-tags">${tags}</div>
    <div class="gc-f"><span class="ava">${names.slice(0, 3).map(([u, x], i) => `<i class="${u === p.uid ? 'h' : ''}">${esc((x || '?')[0].toUpperCase())}</i>`).join('') || '<i class="e"></i>'}</span>
      <span class="gc-who"><span>${who}</span>${j.cap ? `<span class="mu">${j.n} of ${j.cap}${spots ? ' · ' : ''}${spots}</span>` : ''}</span>
      ${preview ? `<span class="btn sm" aria-hidden="true">${p.mode === 'approval' ? 'Request to join' : 'Join'}</span>` : joinBtn(p, j)}</div>
  </article>`;
}
/* filtering */
const weekend = () => { const t = new Date(todayISO() + 'T00:00:00'), d = t.getDay(), sat = d === 0 ? -1 : 6 - d; return [addDays(todayISO(), Math.max(sat, 0)), addDays(todayISO(), sat + 1)]; };
function matches(p, skip) {
  const s = parse().q.get('s'), t = todayISO(), q = FF.q.toLowerCase().trim(), city = feedCity().toLowerCase();
  if (s && p.sport !== s) return false;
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
  if (PLANS === null) return `<div class="gskl">${'<div class="gc sk"><i></i><i></i><i></i></div>'.repeat(3)}</div>`;
  if (PLANS === false) return empty('info', 'Games could not load', 'Check your connection and try again.', '<button class="btn" data-preload>Try again</button>');
  const all = PLANS.filter(visible), list = all.filter(p => matches(p));
  const mine = list.filter(p => ME && (p.uid === ME.uid || ME.uid in (p.going || {}) || (p.req && ME.uid in p.req)));
  const rest = list.filter(p => !mine.includes(p) && !isDone(p) && p.status !== 'cancelled'), city = feedCity();
  const filtered = FF.q || activeCount() || parse().q.get('s');
  if (!list.length) {
    const elsewhere = city && all.filter(p => matches(p, 'city')).length;
    return !all.length ? `<div class="fempty">${feedArt()}<h3>No games yet</h3><p>Start one with <b>Post a plan</b> above. Players nearby can join in a tap.</p><a class="chip" href="#/">${icon('compass')}Explore places instead</a></div>`
      : empty('search', 'No games match', elsewhere ? `${elsewhere} game${elsewhere === 1 ? '' : 's'} outside ${esc(city)} match${elsewhere === 1 ? 'es' : ''}.` : 'Try fewer filters or another sport.',
        `${elsewhere ? '<button class="btn" data-fcity="">Show all cities</button>' : ''}${filtered ? `<button class="btn${elsewhere ? ' ghost' : ''}" data-freset>Clear filters</button>` : ''}`);
  }
  return `${OFFLINE ? `<p class="offl">${icon('info')}You're offline. Showing games from your last visit.</p>` : ''}
    ${mine.length ? `<h2 class="fsec">Your games</h2>${mine.map(p => planCard(p)).join('')}` : ''}
    ${rest.length || !mine.length ? `<h2 class="fsec">${city ? `Games in ${esc(city)}` : 'Games near you'}<span>${rest.length}</span></h2>${rest.map(p => planCard(p)).join('')
      || '<p class="fine">No other games right now.</p>'}` : ''}`;
}
const quick = () => [['today', 'Today', FF.date === 'today'], ['weekend', 'This weekend', FF.date === 'weekend'], ['spots', 'Spots left', FF.spots], ['saved', 'Saved', FF.saved]]
  .map(([k, l, on]) => `<button class="chip sm${on ? ' on' : ''}" data-fq="${k}" aria-pressed="${!!on}">${icon({ today: 'cal', weekend: 'sun', spots: 'users', saved: 'bookmark' }[k])}${l}</button>`).join('');
function refreshFeed() {
  const l = $('#feedL'); if (!l) return; l.innerHTML = feedList();
  const qk = $('#fquick'); if (qk) qk.innerHTML = quick();
  const b = $('#fbadge'), n = activeCount(); if (b) { b.textContent = n; b.hidden = !n; }
  const c = $('#fcity span'); if (c) c.textContent = feedCity() || 'All cities';
}
V.feed = q => { const s = q.get('s');
  return `<header class="fhead"><div class="fdeco" aria-hidden="true">${icon('s-badminton')}${icon('s-cricket')}${icon('s-basketball')}</div><div><h1 class="serif">Feed</h1><p>Find a game and join in one tap.</p></div>
      <button class="ib" data-fsearch aria-label="Search games" aria-expanded="${FSEARCH}">${icon('search')}</button>
      <button class="ib fbtn" data-ffilter aria-label="Filters">${icon('filter')}<b id="fbadge" ${activeCount() ? '' : 'hidden'}>${activeCount()}</b></button></header>
    <div class="fsearch" ${FSEARCH || FF.q ? '' : 'hidden'}><input type="search" id="fq" value="${esc(FF.q)}" placeholder="Sport, venue, area or title" aria-label="Search games" enterkeyhint="search"></div>
    <section class="ftop"><div class="frow"><button class="fcity" id="fcity" data-fcitysheet>${icon('pin')}<span>${esc(feedCity() || 'All cities')}</span>${icon('down')}</button>
      <button class="btn sm" data-newplan>${icon('plus')}Post a plan</button></div>
    <div class="chips fsp">${[['', 'All'], ...Object.entries(SPORTS).map(([k, S]) => [k, S.label])].map(([k, l]) => `<a class="chip${(s || '') === k ? ' on' : ''}" href="#/feed${k ? '?s=' + k : ''}">${k ? icon('s-' + k) : ''}${l}</a>`).join('')}</div>
    <div class="chips fquick" id="fquick">${quick()}</div></section>
    <div class="plans" id="feedL" aria-live="polite">${feedList()}</div>`; };
async function loadPlans() {
  try {
    const c = await getCloud(), list = await c.plans(todayISO()); OFFLINE = false;
    PLANS = list.sort((a, b) => (a.date + (a.time || '')).localeCompare(b.date + (b.time || '')));
    try { localStorage.setItem('goirl.plans', JSON.stringify(PLANS)); } catch {}
    if (ME) await Promise.all(PLANS.filter(p => (ME.uid in (p.going || {}) || p.uid === ME.uid) && !(p.id in LINKS)).map(p => c.planLink(p.id).then(l => { LINKS[p.id] = l; }, () => { LINKS[p.id] = ''; })));
  } catch (e) {
    let cached = null; try { cached = JSON.parse(localStorage.getItem('goirl.plans')); } catch {}
    if (cached && !PLANS) { PLANS = cached.filter(p => p.date >= todayISO()); OFFLINE = true; } else if (!PLANS) PLANS = false;
  }
}
let LOADED = 0;
V.feed.after = () => { if (PLANS && Date.now() - LOADED < 60000) return; loadPlans().then(() => { LOADED = Date.now(); refreshFeed(); }); };
let FQT; document.addEventListener('input', e => { if (e.target.id !== 'fq') return; clearTimeout(FQT); FQT = setTimeout(() => { FF.q = e.target.value; refreshFeed(); }, 150); });
document.addEventListener('change', e => { if (!e.target.matches('[data-ffspots]')) return; FF.spots = e.target.checked; refreshFeed(); const b = $('#sheet [data-close].btn:not(.ghost)'); if (b) { const n = PLANS.filter(visible).filter(p => matches(p) && !isDone(p)).length; b.textContent = `Show ${n} game${n === 1 ? '' : 's'}`; } });
function filterSheet() {
  const g = (k, opts) => `<div class="chips flat">${opts.map(([v, l]) => `<button type="button" class="chip${FF[k] === v ? ' on' : ''}" data-ff="${k}|${v}" aria-pressed="${FF[k] === v}">${l}</button>`).join('')}</div>`;
  const count = PLANS ? PLANS.filter(visible).filter(p => matches(p) && !isDone(p)).length : 0;
  return `<h2 class="serif">Filters</h2>
    <div class="fgrp"><h3>When</h3>${g('date', [['', 'Any day'], ['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'This weekend'], ['week', 'Next 7 days']])}</div>
    <div class="fgrp"><h3>Price</h3>${g('price', [['', 'Any'], ['free', 'Free only'], ['paid', 'Paid']])}</div>
    <div class="fgrp"><h3>Plan type</h3>${g('kind', [['', 'Any'], ...Object.entries(KINDS)])}</div>
    <div class="fgrp"><h3>Skill level</h3>${g('skill', [['', 'Any'], ['Beginner', 'Beginner-friendly'], ['Intermediate', 'Intermediate'], ['Advanced', 'Advanced']])}<small>Games open to all levels always show.</small></div>
    <label class="tick"><input type="checkbox" data-ffspots ${FF.spots ? 'checked' : ''}><span>Only games I can still join</span></label>
    <div class="pf-acts"><button class="btn ghost" data-freset>Reset</button><button class="btn" data-close>Show ${count} game${count === 1 ? '' : 's'}</button></div>`;
}
function citySheet() {
  const mc = MEMBER && MEMBER.city, used = [...new Set((PLANS || []).filter(visible).map(p => p.area).filter(Boolean))].slice(0, 12);
  const opts = [...new Set([mc, ...used].filter(Boolean))];
  return `<h2 class="serif">Where do you play?</h2><p class="pf-sub">Games are matched by the area the host typed. Distances aren't available yet.</p>
    <div class="chips flat"><button class="chip${!feedCity() ? ' on' : ''}" data-fcity="">All cities</button>${opts.map(c => `<button class="chip${feedCity() === c ? ' on' : ''}" data-fcity="${esc(c)}">${esc(c)}</button>`).join('')}</div>
    <form class="pform" data-fcityf>${field('Another city or area', '<input name="city" maxlength="60" placeholder="e.g. Pune" data-suggest="cities" autocomplete="off"><div class="sugg" hidden></div>')}<button class="btn" type="submit">Show games there</button></form>`;
}
/* a game's own page */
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
    <h2 class="h3">Who's going</h2>
    <ul class="plist">${going.map(([u, n]) => `<li class="prow2"><span class="ava"><i class="${u === p.uid ? 'h' : ''}">${esc((n || '?')[0].toUpperCase())}</i></span><span class="pnm">${esc(n)}${u === p.uid ? ' · host' : ''}${ME && u === ME.uid ? ' (you)' : ''}</span></li>`).join('') || '<li class="fine">Nobody yet. Be the first.</li>'}</ul>
    ${j.mine && req.length ? `<p class="fine">${req.length} request${req.length === 1 ? '' : 's'} waiting. Tap Manage to reply.</p>` : ''}
    ${p.mode !== 'approval' || j.mine ? '' : '<p class="fine">The host approves each request. You will see Going here once accepted.</p>'}
    <div class="pd2-bar">${gameSaveBtn(p.id)}<button class="ib" data-pshare="${p.id}" aria-label="Share">${icon('share')}</button>${joinBtn(p, j, true)}</div>`;
}
let EXTRA = {};
const findPlan = id => (PLANS || []).find(x => x.id === id) || EXTRA[id];
V.plan = (q, id) => { const p = findPlan(id);
  return head('', true) + `<article class="pd2" id="pdBody">${p ? planDetail(p) : PLANS === null || !(id in EXTRA) ? '<div class="gc sk"><i></i><i></i><i></i></div>' : notFoundInner()}</article>`; };
const notFoundInner = () => empty('search', 'Game not found', 'It may have been deleted or has already happened.', '<a class="btn" href="#/feed">Back to the feed</a>');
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
  sheet(`<h2 class="serif">${p.mode === 'approval' ? 'Ask to join?' : 'Join this game?'}</h2>${planCard(p, true).replace('class="gc', 'class="gc gcm')}
    <p class="pf-sub">${p.kind === 'tourney' ? `Entry fee ${rupee(amt)}, paid to the host.` : `About ${rupee(amt)} per person, paid ${p.pay === 'before' ? 'to the host before the game' : 'at the venue'}. The final amount may change.`} Payments happen outside the app.</p>
    <div class="pf-acts"><button class="btn ghost" data-close>Not now</button><button class="btn" data-pjoinc="${p.id}|${p.mode === 'approval' ? 'req' : 'join'}">${p.mode === 'approval' ? 'Send request' : `Join for ${rupee(amt)}`}</button></div>`, 'Join game');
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
const PREF_SPORT = () => { const s = parse().q.get('s'); return SPORTS[s] ? s : 'badminton'; };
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
  const who = S.group ? 'Group size' : 'Players', note = d.plays ? 'including you' : 'not counting you';
  const kindF = d.kind === 'contrib' ? `<div class="kf">${inp('Cost per person (₹) *', 'cost', 'type="number" inputmode="numeric" min="1" placeholder="e.g. 150"', d.cost, 'An estimate, not a confirmed charge')}
      <div class="fld"><span>Paid</span>${seg('pay', [['venue', 'At the venue'], ['before', 'Before the game']], d.pay)}</div>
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
      <div class="fld"><span>Are you ${S.group ? 'running' : 'playing'}?</span>${seg('plays', [['1', `Yes, count me in`], ['0', 'Just organising']], d.plays ? '1' : '0')}</div>
      ${inp(`Title ${opt}`, 'title', `maxlength="70" placeholder="${esc(autoTitle(d) || 'Named for you')}"`, d.title)}
      ${area(`Notes ${opt}`, 'note', 'rows="2" maxlength="300" placeholder="Meeting point, what to bring"', d.note)}
      ${inp(`Group chat link ${opt}`, 'link', 'type="url" maxlength="200" placeholder="https://chat.whatsapp.com/…"', d.link, 'Only people who join can see it')}`;
  const moreBad = Object.keys(ERR).some(k => /^c_|link|title|note/.test(k));
  return `<div class="pb">
    <div class="pb-h"><div><h2 class="serif">${EDIT ? 'Edit plan' : 'Post a plan'}</h2><p>${EDIT ? 'Change anything, then save.' : "Let's get a game going."}</p></div><button type="button" class="ib sm" data-close aria-label="Close">${icon('x')}</button></div>
    <div class="pb-sports" role="radiogroup" aria-label="Sport">${Object.entries(SPORTS).map(([k, x]) => `<button type="button" role="radio" aria-checked="${d.sport === k}" class="${d.sport === k ? 'on' : ''}" data-psport="${k}" ${EDIT ? 'disabled' : ''}>${icon('s-' + k)}<span>${x.label}</span></button>`).join('')}</div>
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
    <p class="fine">Typing a venue doesn't book it. Say in More options if it's booked.</p>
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
    city: EDIT ? EDIT.city : (MEMBER && MEMBER.city) || undefined };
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
    if (d.deadline && (d.deadline < t || (d.date && d.deadline > d.date))) e.deadline = 'Pick a day between today and the game.';
  }
  if (d.link && !/^https:\/\/\S+$/.test(d.link)) e.link = 'The link should start with https://';
  return e;
}
const previewHTML = () => `<div class="pf-top"><button type="button" class="ib sm" data-pstep="form" aria-label="Back to details">${icon('left')}</button><h2 class="serif">Preview</h2></div>
  <p class="pf-sub">This is exactly how your plan will look in the Feed.</p>${planCard({ ...asPlan(DRAFT), id: '' }, true)}
  <div class="pf-acts"><button class="btn ghost" data-pstep="form">Edit details</button><button class="btn" data-ppublish>${EDIT ? 'Save changes' : 'Publish plan'}</button></div>`;
let PDONE = '';
const doneHTML = () => `<div class="pdone"><span class="pdone-i">${icon('check')}</span><h2 class="serif">${EDIT ? 'Plan updated' : 'Plan published'}</h2>
  <p class="pf-sub">${EDIT ? 'Everyone who opens the Feed sees the new details.' : 'People can now see it in the Feed and join.'}</p>
  <div class="pf-acts"><button class="btn ghost" data-pshare="${PDONE}">${icon('share')}Share</button><button class="btn" data-pview="${PDONE}">View plan</button></div></div>`;
async function publishPlan(b) {
  if (b.disabled) return; ERR = checkDraft(); if (Object.keys(ERR).length) return planStep('board');
  b.disabled = true; b.textContent = EDIT ? 'Saving…' : 'Publishing…';
  try {
    const c = await getCloud(), p = asPlan(DRAFT);
    if (EDIT) { await c.updatePlan(EDIT.id, p, DRAFT.link, LINKS[EDIT.id] || ''); PDONE = EDIT.id; } else PDONE = await c.addPlan(p, DRAFT.link);
    LINKS[PDONE] = DRAFT.link; PLANS = null; buzz(16); planStep('done');
  } catch (e) { b.disabled = false; b.textContent = EDIT ? 'Save changes' : 'Publish plan'; toast('Could not publish. Check your connection and try again.'); }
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
  if (kind === 'status' && u === 'cancelled' && !confirm('Cancel this plan? Everyone who joined will see it as cancelled.')) return;
  btn.disabled = true;
  try {
    const c = await getCloud();
    if (kind === 'acc') { await c.accept(id, u, p.req[u]); p.going = { ...p.going, [u]: p.req[u] }; p.req = { ...p.req }; delete p.req[u]; }
    if (kind === 'dec') { await c.decline(id, u); p.req = { ...p.req }; delete p.req[u]; }
    if (kind === 'rem') { if (!confirm(`Remove ${p.going[u]} from this plan?`)) { btn.disabled = false; return; } await c.removeFrom(id, u); p.going = { ...p.going }; delete p.going[u]; }
    if (kind === 'status') { await c.setPlanStatus(id, u); p.status = u; }
    buzz(12);
  } catch (e) { btn.disabled = false; return toast(kind === 'acc' ? 'Could not accept. The plan may be full.' : 'Could not update. Try again.'); }
  const sh = $('#sheet .sh'); if (sh) { const g = sh.querySelector('.sh-grip'); sh.innerHTML = ''; sh.append(g); sh.insertAdjacentHTML('beforeend', manageHTML(p)); }
  refreshPlan(id);
}

const notFound = (msg = 'That page does not exist.') => head('Not found', true) + empty('compass', 'Lost the trail', esc(msg), '<a class="btn" href="#/">Go to Discover</a>');

/* ---------- trips: actions ---------- */
function addToTripSheet(pid) {
  const d = BY[pid], trips = store.trips();
  sheet(`<h2 class="serif">Add ${esc(d.name)} to a trip</h2>
    ${trips.length ? `<div class="pick">${trips.map(t => { const has = store.tripHas(t, pid); return `<button class="pick-r" data-pick="${t.id}" ${has ? 'disabled' : ''}><b>${esc(t.name)}</b><small>${has ? 'Already in this trip' : `${t.days.flat().length} places · adds to day ${t.days.length}`}</small></button>`; }).join('')}</div><p class="or">or start a new one</p>` : ''}
    <form class="newt" data-newt="${pid}"><label for="ntn">New trip name</label><div class="row"><input id="ntn" maxlength="60" placeholder="e.g. Kerala in December" required><button class="btn">Create</button></div></form>`, 'Add to trip');
}
/* the place-page button turns into a tick for a moment, only after the trip was saved */
let FRESH = null; const LAST = {};
function confirmAdd(pid) {
  FRESH = pid;
  document.querySelectorAll(`[data-addtrip="${pid}"]`).forEach(b => { b.dataset.html ??= b.innerHTML; b.innerHTML = `${icon('check')}<span>Added</span>`; b.classList.remove('done'); void b.offsetWidth; b.classList.add('done');
    clearTimeout(b._t); b._t = setTimeout(() => { b.classList.remove('done'); b.innerHTML = b.dataset.html; }, 2200); });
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
  const ds = DESTINATIONS.filter(d => [d.name, d.state, d.district, CL[d.category], d.tagline, ...d.todo, ...d.interests.map(i => IL[i])].join(' ').toLowerCase().includes(q)).slice(0, 6);
  const ss = states().filter(s => s.toLowerCase().includes(q)).slice(0, 3), is = INTERESTS.filter(i => i.label.toLowerCase().includes(q) || i.id.includes(q));
  r.innerHTML = (ds.length ? `<h3>Places</h3>${ds.map(mini).join('')}` : '') + (is.length ? `<h3>Experiences</h3><div class="chips flat">${is.map(i => `<a class="chip" href="#/discover?i=${i.id}">${icon(i.icon)}${i.label}</a>`).join('')}</div>` : '')
    + (ss.length ? `<h3>States</h3><div class="chips flat">${ss.map(s => `<a class="chip" href="${stateHref(s)}">${icon('pin')}${esc(s)}</a>`).join('')}</div>` : '')
    || `<p class="none">No places match “${esc(qs)}” yet. Try a district, like Pune, or an experience, like beaches.</p>`;
  r.hidden = false;
}

/* ---------- router ---------- */
const scrollMem = {};
let cur = '';
function parse() { const h = location.hash.slice(1) || '/feed'; const [path, qs] = h.split('?'); const parts = path.split('/').filter(Boolean); return { name: parts[0] || 'home', id: parts[1] ? decodeURIComponent(parts[1]) : '', sub: parts[2] ? decodeURIComponent(parts[2]) : '', q: new URLSearchParams(qs || ''), key: h }; }
const NAV = { home: 'discover', discover: 'discover', state: 'discover', map: 'discover', place: 'discover', trips: 'trips', trip: 'trips', journey: 'trips', profile: 'profile', saved: 'profile', admin: 'profile', feed: 'feed', plan: 'feed' };
let VT = false;
function render(keepScroll) {
  let r = parse();
  if (!V[r.name]) { history.replaceState(null, '', '#/'); r = parse(); } /* old or mistyped addresses go to Discover */
  const view = $('#view'), v = V[r.name];
  if (cur) scrollMem[cur] = scrollY;
  const prevName = cur.split('?')[0].split('/')[1] || 'home';
  closeSheet(); closeLB(); if (window.maplibregl) maps().then(M => M.clearMaps());
  view.className = 'view v-' + r.name; view.innerHTML = v(r.q, r.id, r.sub);
  document.body.dataset.view = r.name;
  document.querySelectorAll('#nav a').forEach(a => { const on = a.dataset.nav === NAV[r.name]; a.classList.toggle('on', on); on ? a.setAttribute('aria-current', 'page') : a.removeAttribute('aria-current'); });
  if (v.after) v.after(r.q, r.id);
  moveGlass();
  const restore = keepScroll || (['home', 'discover', 'profile', 'trips'].includes(r.name) && scrollMem[r.key] != null);
  scrollTo(0, restore ? (scrollMem[r.key] ?? scrollY) : 0);
  if (!keepScroll && !reduce() && prevName !== r.name) {
    if (!VT) { view.classList.remove('enter'); void view.offsetWidth; view.classList.add('enter'); }
    /* the first few cards and rows on screen come in one after another */
    [...view.querySelectorAll('.grid>.card, .rail>*, .pd-b:not(.pans)>*, .trows>*, .stops>li, .tl>li, .regions>*, .mason>*')].filter(e => e.getBoundingClientRect().top < innerHeight).slice(0, 8)
      .forEach((e, i) => e.animate([{ opacity: 0, transform: 'translateY(12px)' }, { opacity: 1, transform: 'none' }], { duration: 300, delay: 60 + i * 50, easing: 'cubic-bezier(.2,.7,.2,1)', fill: 'backwards' }));
  }
  const h = view.querySelector('h1'); document.title = (h && h.textContent.trim() ? h.textContent.trim() + ' · ' : '') + 'goIRL';
  cur = r.key;
}
addEventListener('hashchange', () => render());
store.on(() => { const n = store.saved().length; const b = $('#savedN'); if (b) { b.textContent = n; b.hidden = !n; } });

/* ---------- events ---------- */
document.addEventListener('click', e => {
  const t = e.target.closest('button,a'); if (!t) return;
  /* card photo grows into the destination page (View Transitions; other browsers just switch) */
  const ph = t.matches('a[href^="#/place/"]') && t.querySelector('.ph');
  if (ph && document.startViewTransition && !reduce() && !e.metaKey && !e.ctrlKey) {
    e.preventDefault(); ph.style.viewTransitionName = 'hero'; const href = t.getAttribute('href');
    const old = ph.querySelector('img'), was = old && old.complete && old.naturalWidth ? old.currentSrc : '';
    let hi = null;
    const tr = document.startViewTransition(async () => {
      ph.style.viewTransitionName = ''; history.pushState(null, '', href); VT = true; try { render(); } finally { VT = false; }
      const h = $('.gal-i .ph'); if (!h) return; h.style.viewTransitionName = 'hero';
      /* the big hero photo isn't downloaded yet: show the card's photo (already loaded) so the picture doesn't vanish mid-move */
      const im = h.querySelector('img');
      if (im && was && !im.complete) { hi = [im, im.srcset]; im.removeAttribute('srcset'); im.src = was; h.classList.add('ok'); await Promise.race([im.decode().catch(() => {}), new Promise(r => setTimeout(r, 250))]); }
    });
    tr.finished.finally(() => { const h = $('.gal-i .ph'); if (h) h.style.viewTransitionName = ''; if (hi) hi[0].srcset = hi[1]; }); return;
  }
  /* Android: hand Google Maps links to the Maps app (Chrome intent), falling back to the website if the app is missing */
  if (t.href && t.href.startsWith('https://www.google.com/maps') && /Android/i.test(navigator.userAgent)) { e.preventDefault(); location.href = `intent://${t.href.slice(8)}#Intent;scheme=https;package=com.google.android.apps.maps;S.browser_fallback_url=${encodeURIComponent(t.href)};end`; return; }
  /* iPhone/iPad: try the Google Maps app; if the page is still showing after a moment, the app isn't installed, so open the website */
  if (t.href && t.href.startsWith('https://www.google.com/maps') && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (/Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1))) {
    e.preventDefault(); const web = t.href, left = () => clearTimeout(tm), tm = setTimeout(() => { document.removeEventListener('visibilitychange', left); if (!document.hidden) location.href = web; }, 1500);
    document.addEventListener('visibilitychange', left, { once: true }); location.href = 'comgooglemapsurl://' + web.slice(8); return; }
  const d = t.dataset;
  if ('close' in d) return closeSheet();
  if (d.rchip != null) { const sel = d.rchip; document.querySelectorAll('[data-rchip]').forEach(b => { const on = b.dataset.rchip === sel; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }); buzz(8);
    const g = $('#rGrid'); history.replaceState(null, '', `#/discover?r=${g.dataset.rg}${sel ? '&i=' + sel : ''}`); cur = location.hash.slice(1);
    if (!reduce()) { g.classList.remove('fade'); void g.offsetWidth; g.classList.add('fade'); } regionFilter(sel, false); const mc = $('.mapc'); if (mc) mc.href = `#/map?r=${g.dataset.rg}${sel ? '&i=' + sel : ''}`; return; }
  if ('rmore' in d) { regionFilter((document.querySelector('[data-rchip].on') || {}).dataset?.rchip || '', true); return; }
  if ('lbx' in d) return closeLB();
  if (t.matches('[data-season]')) { const m = $('#mdet'), on = t.getAttribute('aria-expanded') !== 'true'; t.setAttribute('aria-expanded', on); m.classList.toggle('open', on); m.inert = !on; return; }
  if (d.ptab) { PT.tab = d.ptab; document.querySelectorAll('[data-ptab]').forEach(b => { const on = b.dataset.ptab === d.ptab; b.classList.toggle('on', on); b.setAttribute('aria-selected', on); }); document.querySelectorAll('[data-pan]').forEach(p => p.hidden = p.dataset.pan !== d.ptab); const tb = $('.ptabs'); if (tb) scrollTo({ top: scrollY + tb.getBoundingClientRect().top + 1, behavior: reduce() ? 'auto' : 'smooth' }); t.scrollIntoView({ block: 'nearest', inline: 'center' }); if (d.ptab === 'tips') loadTips(parse().id); return; }
  if ('more' in d) { const st = $('#story'), h0 = st.offsetHeight; st.classList.toggle('clamp');
    if (!reduce()) st.animate([{ height: h0 + 'px', overflow: 'hidden' }, { height: st.offsetHeight + 'px', overflow: 'hidden' }], { duration: 280, easing: 'cubic-bezier(.2,.7,.2,1)' }); t.textContent = st.classList.contains('clamp') ? 'Read the full story' : 'Show less'; return; }
  if (d.been) { const on = store.toggleBeen(d.been); buzz(12); t.classList.toggle('on', on); t.setAttribute('aria-pressed', on); t.innerHTML = icon(on ? 'heart' : 'pin', on ? 'fill' : '') + `<span>${on ? 'Been here' : 'Been here?'}</span>`; toast(on ? `Added ${BY[d.been].name} to places you have been` : 'Removed from places you have been'); pushUser(); return; }
  if (d.qa) { const id = parse().id, [i, j] = d.qa.split(':').map(Number); (QA[id] = QA[id] || [])[i] = j; const qs = quizFor(BY[id]); if (QA[id].filter(x => x != null).length === qs.length) { const n = QA[id].filter((x, k) => x != null && qs[k].o[x].ok).length; store.setQuiz(id, n); if (n === qs.length) { buzz(30); pushUser(); } } $('#quizB').innerHTML = quizHTML(BY[id]); return; }
  if ('qreset' in d) { QA[parse().id] = []; $('#quizB').innerHTML = quizHTML(BY[parse().id]); return; }
  if (d.pair) { const [a, b] = d.pair.split(':'); const tr = store.newTrip(`${BY[a].name} and ${BY[b].name}`, [[a], [b]]); toast('Trip created'); location.hash = `#/trip/${tr.id}`; return; }
  if (d.lb != null && t.classList.contains('gal-i')) { const pd = BY[parse().id]; if (pd) lightbox(pd, +d.lb); return; }
  if ('back' in d) { history.length > 1 ? history.back() : (location.hash = '#/'); return; }
  if (d.save) {
    e.preventDefault(); const on = store.toggleSave(d.save); buzz(12);
    document.querySelectorAll(`[data-save="${d.save}"]`).forEach(b => { if ('label' in b.dataset) { b.innerHTML = on ? icon('heart', 'fill') + 'Saved' : icon('heart') + 'Save'; return; } b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', `${on ? 'Remove from saved' : 'Save'} ${BY[d.save].name}`); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); });
    toast(on ? `Saved ${BY[d.save].name}` : `Removed ${BY[d.save].name}`, on ? { href: '#/saved', label: 'View saved' } : null);
    if (['profile', 'saved'].includes(document.body.dataset.view)) render(true); return;
  }
  if (d.addtrip) return addToTripSheet(d.addtrip);
  if (d.pick) { const pid = $('.newt').dataset.newt; const tr = store.addToTrip(d.pick, pid); closeSheet(); if (!tr) return toast('Could not add. Try again.'); buzz(16); confirmAdd(pid); toast(`Added ${BY[pid].name} to ${tr.name}`, { href: `#/trip/${tr.id}`, label: 'Open trip' }); return; }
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
  if ('newplan' in d) { planSheet(); return; }
  if ('preload' in d) { PLANS = null; $('#feedL').innerHTML = feedList(); loadPlans(); return; }
  if (t.closest('#pbody') && (d.psport || d.pgo || d.pcap || d.pset || d.pvenue || d.pwhen || 'ppreview' in d)) { boardClick(d, t); return; }
  if (d.pstep) { planStep(d.pstep === 'form' ? 'board' : d.pstep); return; }
  if ('ppublish' in d) { publishPlan(t); return; }
  if (d.pshare) { sharePlan(d.pshare); return; }
  if (d.pview) { closeSheet(); EDIT = null; location.hash = '#/plan/' + d.pview; return; }
  if (d.pjoin || d.preq) { const p = findPlan(d.pjoin || d.preq); if (p && payNow(p)) return joinSheet(p); planGo(d.pjoin || d.preq, d.pjoin ? 'join' : 'req', t); return; }
  if (d.pjoinc) { const [id, a] = d.pjoinc.split('|'); closeSheet(); planGo(id, a, t); return; }
  if (d.gsave) { const on = store.toggleGame(d.gsave); buzz(10); document.querySelectorAll(`[data-gsave="${d.gsave}"]`).forEach(b => { b.outerHTML = gameSaveBtn(d.gsave); });
    document.querySelectorAll(`[data-gsave="${d.gsave}"]`).forEach(b => { b.classList.add('pop'); }); toast(on ? 'Saved. Find it under Saved in the Feed.' : 'Removed from saved games'); if (FF.saved) refreshFeed(); return; }
  if ('fsearch' in d) { FSEARCH = !FSEARCH; const w = $('.fsearch'); w.hidden = !FSEARCH && !FF.q; t.setAttribute('aria-expanded', FSEARCH); if (!w.hidden) $('#fq').focus(); return; }
  if ('ffilter' in d) { sheet(filterSheet(), 'Filters'); return; }
  if (d.fq) { if (d.fq === 'today' || d.fq === 'weekend') FF.date = FF.date === d.fq ? '' : d.fq; else FF[d.fq] = !FF[d.fq]; buzz(8); refreshFeed(); return; }
  if (d.ff) { const [k, v] = d.ff.split('|'); FF[k] = v; const sh = $('#sheet .sh'); if (sh) { const g = sh.querySelector('.sh-grip'), top = sh.scrollTop; sh.innerHTML = ''; sh.append(g); sh.insertAdjacentHTML('beforeend', filterSheet()); sh.scrollTop = top; } refreshFeed(); return; }
  if ('freset' in d) { Object.assign(FF, { q: '', date: '', price: '', kind: '', skill: '', spots: false, saved: false }); FSEARCH = false; closeSheet(); if (parse().q.get('s')) { location.hash = '#/feed'; } else render(true); return; }
  if ('fcitysheet' in d) { sheet(citySheet(), 'Choose city'); return; }
  if ('fcity' in d) { FF.city = d.fcity; closeSheet(); refreshFeed(); return; }
  if (d.pleave) { const p = PLANS.find(x => x.id === d.pleave); if (p && ME.uid in (p.going || {}) && !confirm('Leave this plan? Your spot will open up for someone else.')) return; planGo(d.pleave, 'leave', t); return; }
  if (d.pmanage) { const p = PLANS.find(x => x.id === d.pmanage); if (p) sheet(manageHTML(p), 'Manage plan'); return; }
  if (d.pedit) { const p = PLANS.find(x => x.id === d.pedit); if (p) { closeSheet(); setTimeout(() => planSheet(p), reduce() ? 0 : 230); } return; }
  if (d.pacc) { hostAct('acc', d.pacc, t); return; }
  if (d.pdec) { hostAct('dec', d.pdec, t); return; }
  if (d.prem) { hostAct('rem', d.prem, t); return; }
  if (d.pstatus) { hostAct('status', d.pstatus, t); return; }
  if (d.pdel) { if (!confirm('Delete this plan for everyone? This cannot be undone.')) return; t.disabled = true; getCloud().then(c => c.deletePlan(d.pdel)).then(() => { closeSheet(); PLANS = (PLANS || []).filter(x => x.id !== d.pdel); delete EXTRA[d.pdel]; if (parse().name === 'plan') location.hash = '#/feed'; else refreshFeed(); toast('Plan deleted'); }, () => { t.disabled = false; toast('Could not delete. Try again.'); }); return; }
  if ('editme' in d) { gate('edit', MEMBER || {}); return; }
  if ('obclose' in d) { gate('off'); return; }
  if ('areload' in d) { A.err = ''; render(true); adminLoad(); return; }
  if ('aimport' in d) return sheet(`<h2 class="serif">Import built-in content?</h2><p>This copies the ${BUILTIN.length} built-in places and ${BUILTIN_J.length} journeys into the live content. Any of them you have already edited will be overwritten.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn" data-aimportok>Import</button></div>`, 'Import');
  if ('areplace' in d) return sheet(`<h2 class="serif">Replace all live content?</h2><p>This deletes every live place and journey that is not in the built-in set, then publishes the ${BUILTIN.length} built-in places and ${BUILTIN_J.length} journeys. Visitors see the change right away. It cannot be undone.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-areplaceok>Replace</button></div>`, 'Replace content');
  if ('areplaceok' in d) { t.disabled = true; t.textContent = 'Replacing…'; getCloud().then(c => c.replaceAll(BUILTIN, BUILTIN_J)).then(r => { closeSheet(); toast(`Done: ${BUILTIN.length} places live, ${r.removed} old items removed`); A.data = null; adminLoad(); syncLive(); }).catch(err => { t.disabled = false; t.textContent = 'Replace'; toast('Replace failed: ' + (err.code || err.message)); }); return; }
  if ('aimportok' in d) { t.disabled = true; getCloud().then(c => c.importAll(BUILTIN, BUILTIN_J)).then(() => { closeSheet(); toast('Imported'); A.data = null; adminLoad(); syncLive(); }).catch(err => { t.disabled = false; toast('Import failed: ' + (err.code || err.message)); }); return; }
  if (d.adel) return sheet(`<h2 class="serif">Delete this ${d.adel}?</h2><p>It disappears from the app for everyone. Trips that already include it on someone's phone will skip it.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-adelok="${d.adel}" data-id="${esc(d.id)}">Delete</button></div>`, 'Delete');
  if (d.adelok) { getCloud().then(c => d.adelok === 'place' ? c.deletePlace(d.id) : c.deleteJourney(d.id)).then(() => { const k = d.adelok === 'place' ? 'places' : 'journeys'; A.data[k] = A.data[k].filter(x => x.id !== d.id); useLive(A.data.places, A.data.journeys); closeSheet(); toast('Deleted'); location.hash = '#/admin?t=' + k; }).catch(err => toast('Could not delete: ' + (err.code || err.message))); return; }
  if ('csv' in d) return downloadCSV();
  if (d.tipset) { const [id, st] = d.tipset.split(':'); getCloud().then(c => c.setTip(id, st)).then(() => { const x = A.tips.find(y => y.id === id); if (x) x.status = st; toast(st === 'approved' ? 'Tip approved' : 'Tip hidden'); render(true); }).catch(e => toast('Could not update: ' + (e.code || e.message))); return; }
  if (d.tipdel) { getCloud().then(c => c.deleteTip(d.tipdel)).then(() => { A.tips = A.tips.filter(y => y.id !== d.tipdel); toast('Tip deleted'); render(true); }).catch(e => toast('Could not delete: ' + (e.code || e.message))); return; }
  if (d.tilerm) { const [k, id] = d.tilerm.split(':'); delete A.home[k][id]; getCloud().then(c => c.saveHome(A.home)).then(() => { HOMECFG = JSON.parse(JSON.stringify(A.home)); try { localStorage.setItem('goirl.home', JSON.stringify(HOMECFG)); } catch {} toast('Photo removed'); render(true); }).catch(err => toast('Could not save: ' + (err.code || err.message))); return; }
  if ('astopadd' in d) { $('#astops').insertAdjacentHTML('beforeend', stopRow({ days: 2 }, [...A.data.places].sort((a, b) => a.name.localeCompare(b.name)))); return; }
  if ('pickstop' in d) { A.stopBtn = t; const places = [...A.data.places].sort((a, b) => a.name.localeCompare(b.name)); return sheet(`<h2 class="serif">Choose a stop</h2><input class="ain" type="search" placeholder="Search places" data-stopq style="width:100%;margin-bottom:8px"><div class="pick" id="stopL">${places.map(x => `<button type="button" class="pick-r" data-stopval="${esc(x.id)}" data-n="${esc((x.name + ' ' + x.state).toLowerCase())}"><b>${esc(x.name)}</b><small>${esc(x.state)}</small></button>`).join('')}</div>`, 'Choose a stop'); }
  if (d.stopval) { const p = A.data.places.find(x => x.id === d.stopval), b = A.stopBtn; if (b && p) { b.innerHTML = `${esc(p.name)}, ${esc(p.state)}${icon('down')}`; b.nextElementSibling.value = p.id; } closeSheet(); return; }
  if (d.mcyc != null) { const h = f0(t).elements.months, a = [...h.value]; a[+d.mcyc] = String((+a[+d.mcyc] + 1) % 3); h.value = a.join(''); t.className = 'm' + a[+d.mcyc]; return; }
  if (d.grm != null) { syncCredits(); A.imgs.splice(+d.grm, 1); $('#gxs').innerHTML = galEdit(); return; }
  if (d.gcover != null) { syncCredits(); const [im] = A.imgs.splice(+d.gcover, 1); A.imgs.unshift(im); $('#gxs').innerHTML = galEdit(); return; }
  if ('astoprm' in d) { t.closest('.astop').remove(); return; }
  if ('profile' in d) { location.hash = '#/profile'; return; }
  if ('clearall' in d) return sheet(`<h2 class="serif">Clear everything?</h2><p>This deletes your saved places and trips from this phone. It cannot be undone.</p><div class="row"><button class="btn line" data-close>Cancel</button><button class="btn danger" data-clearok>Clear</button></div>`, 'Clear data');
  if ('clearok' in d) { store.clearAll(); closeSheet(); toast('Cleared'); render(true); return; }
  if ('credits' in d) return sheet(`<h2 class="serif">Photo credits</h2><p>All photos come from Wikimedia Commons under their authors' free licences. Tap a name to see the photo, its author and its licence.</p><ul class="credits">${DESTINATIONS.flatMap(x => x.imgs).filter(i => i && i.f).map(i => `<li><a href="https://commons.wikimedia.org/wiki/File:${encodeURIComponent(i.f)}" target="_blank" rel="noopener">${esc(i.f.replace(/_/g, ' ').replace(/\.\w+$/, ''))}</a> — ${esc(byOf(i))}</li>`).join('')}</ul>`, 'Photo credits');
});
document.addEventListener('submit', e => {
  const f = e.target; e.preventDefault();
  if (f.dataset.newt) { const pid = f.dataset.newt, name = $('#ntn').value.trim(); if (!name) return; const tr = store.newTrip(name, [[pid]]); closeSheet(); buzz(16); confirmAdd(pid); toast(`Added ${BY[pid].name} to ${tr.name}`, { href: `#/trip/${tr.id}`, label: 'Open trip' }); return; }
  if (f.dataset.aform) { adminSave(f); return; }
  if (f.dataset.tipf) { const text = f.elements.t.value.trim(), id = f.dataset.tipf, btn = f.querySelector('button'); if (text.length < 10) return toast('Write at least a short sentence.'); if (!ME) return; btn.disabled = true;
    getCloud().then(c => c.addTip({ place: id, text: text.slice(0, 280), name: (ME.name || 'Traveller').split(' ')[0].slice(0, 60), uid: ME.uid })).then(() => { f.reset(); toast('Thanks! Your tip will appear after review.'); delete TIPS[id]; loadTips(id); }).catch(err => toast('Could not send: ' + (err.code || err.message))).finally(() => btn.disabled = false); return; }
  if (f.dataset.onboard) { saveOnboard(f); return; }
  if ('fcityf' in f.dataset) { const v = f.elements.city.value.trim(); if (v) { FF.city = v.slice(0, 60); closeSheet(); refreshFeed(); } return; }
  if ('search' in f.dataset) { const first = $('#sres a'); if (first) location.hash = first.getAttribute('href'); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') search(e.target.value);
  if ('stopq' in e.target.dataset) { const q = e.target.value.toLowerCase(); document.querySelectorAll('#stopL [data-stopval]').forEach(b => b.hidden = !b.dataset.n.includes(q)); }
  if ('usearch' in e.target.dataset) { clearTimeout(e.target._t); const v = e.target.value; e.target._t = setTimeout(() => { history.replaceState(null, '', '#/admin?t=users' + (v ? '&uq=' + encodeURIComponent(v) : '')); const pos = e.target.selectionStart; render(true); const i = $('[data-usearch]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 250); }
  if ('asearch' in e.target.dataset) { clearTimeout(e.target._t); const v = e.target.value; e.target._t = setTimeout(() => { history.replaceState(null, '', '#/admin?t=places' + (v ? '&q=' + encodeURIComponent(v) : '')); const pos = e.target.selectionStart; render(true); const i = $('[data-asearch]'); if (i) { i.focus(); i.setSelectionRange(pos, pos); } }, 250); }
  if (e.target.dataset.tname) { const tr = store.trip(e.target.dataset.tname); if (tr) { tr.name = e.target.value.trim() || 'My trip'; store.saveTrip(tr); } }
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('#lb')) closeLB(); else if (!$('#sheet').hidden) closeSheet(); else if ($('#sres') && !$('#sres').hidden) { $('#sres').hidden = true; } } });


/* ---------- live content + admin dashboard ---------- */
let cloudP = null;
const getCloud = () => cloudP || (cloudP = import('./cloud.js').then(m => m.cloud).catch(e => { cloudP = null; throw e; }));
const strip = o => { const { updatedAt, published, ...r } = o; return r; };
function useLive(places, journeys) {
  const P = places.filter(p => p.published !== false).map(strip), J = journeys.filter(j => j.published !== false).map(strip);
  if (!P.length) return false;
  try { localStorage.removeItem('goirl.content'); localStorage.setItem('goirl.content', JSON.stringify({ places: P, journeys: J })); } catch {}
  const before = JSON.stringify([DESTINATIONS, JOURNEYS]); setContent(P, J);
  return JSON.stringify([DESTINATIONS, JOURNEYS]) !== before;
}
function syncLive() {
  getCloud().then(async c => {
    /* skip the full download when the content version matches what this phone already has */
    const v = await (c.contentVersion ? c.contentVersion() : Promise.resolve(0)).catch(() => 0);
    let fresh = false; try { fresh = !!v && localStorage.getItem('goirl.cv') === String(v) && !!localStorage.getItem('goirl.content'); } catch {}
    const [content, home] = await Promise.all([fresh ? null : c.content(), c.home().catch(() => null)]);
    return { content, home, v };
  }).then(({ content, home, v }) => {
    let changed = false;
    if (content) {
      changed = useLive(content.places, content.journeys);
      try { if (v && content.places.length && localStorage.getItem('goirl.content')) localStorage.setItem('goirl.cv', String(v)); else localStorage.removeItem('goirl.cv'); } catch {}
    }
    if (home) { const h = { tiles: home.tiles || {}, regions: home.regions || {} }; if (JSON.stringify(h) !== JSON.stringify(HOMECFG)) { HOMECFG = h; changed = true; try { localStorage.setItem('goirl.home', JSON.stringify(h)); } catch {} } }
    const busy = /INPUT|TEXTAREA|SELECT/.test((document.activeElement || {}).tagName || '') || !$('#sheet').hidden || document.body.dataset.view === 'admin';
    if (changed && !busy) render(true);
  }).catch(() => {});
}

const A = { user: undefined, data: null, err: '', unsub: null, imgs: [] };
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
  const tabs = `<div class="atabs">${[['overview', 'Overview'], ['places', `Places · ${P.length}`], ['journeys', `Journeys · ${Jn.length}`], ['tiles', 'Home tiles'], ['tips', `Tips${A.tips ? ' · ' + A.tips.filter(x => x.status === 'pending').length : ''}`], ['users', 'Analytics']].map(([k, l]) => `<a class="${k === tab ? 'on' : ''}" href="#/admin?t=${k}">${l}</a>`).join('')}</div>`;
  if (tab === 'places') {
    const qq = (q.get('q') || '').toLowerCase(), list = P.filter(p => !qq || [p.name, p.state, p.district, CL[p.category]].join(' ').toLowerCase().includes(qq)).sort((a, b) => a.name.localeCompare(b.name));
    const row = p => `<a class="mini arow-i" href="#/admin/place/${encodeURIComponent(p.id)}">${pic(p.img, { sizes: '96px', w: 330, label: p.name })}<span><b>${esc(p.name)}</b><small>${(p.imgs || (p.img ? [p.img] : [])).length} photo${(p.imgs || (p.img ? [p.img] : [])).length === 1 ? '' : 's'}${p.district ? '' : ' · no district'}</small></span>
        <span class="badges">${p.published === false ? '<i class="bd d">Draft</i>' : ''}${p.featured ? '<i class="bd f">Featured</i>' : ''}${p.gem ? '<i class="bd g">Gem</i>' : ''}${!p.img || !(p.img.url || p.img.p) ? '<i class="bd w">No photo</i>' : ''}${(p.imgs || []).length && (p.imgs || []).length < 3 ? '<i class="bd w">Under 3 photos</i>' : ''}</span></a>`;
    const group = (arr, key) => { const m = new Map(); arr.forEach(p => { const k = key(p) || '—'; m.has(k) || m.set(k, []); m.get(k).push(p); }); return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0])); };
    const newIn = (st, di) => `#/admin/place/new?s=${encodeURIComponent(st)}${di ? '&d=' + encodeURIComponent(di) : ''}`;
    const tree = group(list, p => p.state).map(([st, ps]) => `<details class="tree st" ${qq || group(list, p => p.state).length === 1 ? 'open' : ''}><summary><b>${esc(st)}</b><span>${ps.length} place${ps.length === 1 ? '' : 's'}</span></summary>
      ${group(ps, p => p.district).map(([di, ds]) => `<details class="tree di" ${qq ? 'open' : ''}><summary><b>${esc(di)}</b><span>${ds.length}</span></summary>
        ${group(ds, p => CL[p.category] || 'No category').map(([c, cs]) => `<h4 class="tcat">${esc(c)} · ${cs.length}</h4>${cs.map(row).join('')}`).join('')}
        <a class="pill ghost tadd" href="${newIn(st, di === '—' ? '' : di)}">${icon('plus')}Add a place in ${esc(di === '—' ? st : di)}</a></details>`).join('')}
      <a class="pill ghost tadd" href="${newIn(st)}">${icon('plus')}Add a place in a new district</a></details>`).join('');
    return out + tabs + `<div class="pad"><div class="arow"><input class="ain" type="search" placeholder="Search name, district or category" value="${esc(q.get('q') || '')}" data-asearch><a class="btn sm" href="#/admin/place/new">${icon('plus')}New place</a></div>
      <p class="fine l" style="margin:0 0 10px">Sorted by state, then district, then category.</p>
      <div class="alist">${tree || '<p class="lede">No places yet.</p>'}</div></div>`;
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
  if (tab === 'tips') {
    if (!A.tips) { getCloud().then(c => c.allTips()).then(t => { A.tips = t; if (parse().q.get('t') === 'tips') render(true); }).catch(e => toast('Could not load tips: ' + (e.code || e.message))); return out + tabs + '<p class="pad lede">Loading tips…</p>'; }
    const pend = A.tips.filter(x => x.status === 'pending'), rest = A.tips.filter(x => x.status !== 'pending'), nm = id => (BY[id] || A.data.places.find(x => x.id === id) || { name: id }).name;
    const row = x => `<div class="atip"><p>${esc(x.text)}</p><small><b>${esc(nm(x.place))}</b> · ${esc(x.name || '')} · ${fmtD(tsOf(x.createdAt))}${x.status !== 'pending' ? ' · ' + x.status : ''}</small><div class="row">${x.status !== 'approved' ? `<button class="pill" data-tipset="${x.id}:approved">Approve</button>` : ''}${x.status !== 'hidden' ? `<button class="pill ghost" data-tipset="${x.id}:hidden">Hide</button>` : ''}<button class="pill ghost danger-t" data-tipdel="${x.id}">Delete</button></div></div>`;
    return out + tabs + `<div class="pad"><h2 class="h3" style="margin-top:4px">Waiting for review · ${pend.length}</h2>${pend.map(row).join('') || '<p class="lede">Nothing to review.</p>'}
      ${rest.length ? `<h2 class="h3">Reviewed</h2>${rest.sort((a, b) => tsOf(b.createdAt) - tsOf(a.createdAt)).map(row).join('')}` : ''}</div>`;
  }
  if (tab === 'journeys') return out + tabs + `<div class="pad"><div class="arow"><span class="lede" style="flex:1;margin:0">Curated multi-stop trips shown on Discover.</span><a class="btn sm" href="#/admin/journey/new">${icon('plus')}New journey</a></div>
    <div class="alist">${Jn.map(j => `<a class="pick-r" href="#/admin/journey/${encodeURIComponent(j.id)}"><b>${esc(j.title)}</b><small>${j.stops.length} stops${j.published === false ? ' · Draft' : ''}</small></a>`).join('') || '<p class="lede">No journeys yet.</p>'}</div></div>`;
  const pub = P.filter(p => p.published !== false), cnt = f => P.filter(f).length;
  return out + tabs + `<div class="pad">
    ${!P.length ? `<div class="tip">${icon('info')}<div><p><b>The live content is empty.</b> Visitors currently see the ${BUILTIN.length} built-in places. Import them to start editing.</p><button class="btn sm" data-aimport style="margin-top:10px">Import ${BUILTIN.length} places and ${BUILTIN_J.length} journeys</button></div></div>` : ''}
    <div class="astats">${[['Published places', pub.length], ['Drafts', P.length - pub.length], ['Featured', cnt(p => p.featured)], ['Hidden gems', cnt(p => p.gem)], ['Without a photo', cnt(p => !p.img || !(p.img.url || p.img.p))], ['Journeys', Jn.length]].map(([l, n]) => `<div><b>${n}</b><span>${l}</span></div>`).join('')}</div>
    <h2 class="h3">Places by interest</h2><div class="abars">${ALL_INTERESTS.map(i => { const n = pub.filter(p => (p.interests || []).includes(i.id)).length, m = Math.max(1, pub.length); return `<div><span>${i.label}</span><i style="--w:${Math.round(100 * n / m)}%"></i><b>${n}</b></div>`; }).join('')}</div>
    <h2 class="h3">Places by state</h2><div class="chips flat">${[...new Set(pub.map(p => p.state))].sort().map(st => `<span class="chip">${esc(st)} · ${pub.filter(p => p.state === st).length}</span>`).join('')}</div>
    <h2 class="h3">Places by category</h2><div class="abars">${CATS.map(c => { const n = pub.filter(p => p.category === c.id).length, m = Math.max(1, pub.length); return `<div><span>${c.label}</span><i style="--w:${Math.round(100 * n / m)}%"></i><b>${n}</b></div>`; }).join('')}</div>
    ${P.length ? `<p class="fine l" style="margin-top:22px">Visitors' saved places and trips stay on their own phones, so they are not counted here.</p><div class="tip" style="margin-top:14px">${icon('info')}<div><p><b>Built-in set:</b> ${BUILTIN.length} places and ${BUILTIN_J.length} journeys (${[...new Set(BUILTIN.map(p => p.state))].join(', ')}). Replacing removes every live place and journey that is not in it, then publishes the set.</p><button class="btn sm" data-areplace style="margin-top:10px">Replace live content with built-in set</button></div></div>
    <button class="pill ghost" data-aimport style="margin-top:12px">Add or refresh built-in places only</button>` : ''}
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

const f0 = el => el.closest('form');
const syncCredits = () => document.querySelectorAll('[data-gby]').forEach(x => { const im = A.imgs[+x.dataset.gby]; if (im) im.by = x.value.trim(); });
const galEdit = () => `${A.imgs.map((im, i) => `<div class="gx">${pic(im, { sizes: '160px', w: 330, label: 'Photo' })}${i ? `<button type="button" class="pill gx-c" data-gcover="${i}">Make cover</button>` : '<i class="bd f gx-c">Cover</i>'}<button type="button" class="ib sm gx-x" data-grm="${i}" aria-label="Remove photo ${i + 1}">${icon('x')}</button><input class="ain gx-by" data-gby="${i}" value="${esc(im.by || '')}" placeholder="Photo credit"></div>`).join('')}`;
function placeForm(id) {
  const isNew = id === 'new', pq = parse().q, p = isNew ? { interests: [], todo: [], facts: [], tips: [], published: true, state: pq.get('s') || '', district: pq.get('d') || '' } : A.data.places.find(x => x.id === id);
  if (!p) return empty('compass', 'Place not found', 'It may have been deleted.', '<a class="btn" href="#/admin?t=places">Back to places</a>');
  A.imgs = (p.imgs && p.imgs.length ? p.imgs : p.img && (p.img.url || p.img.p) ? [p.img] : []).map(x => ({ ...x }));
  const fc = p.lat != null ? fromCity({ ...p, city: '' }) : null;
  return `<form class="pad aform" data-aform="place" data-id="${esc(isNew ? '' : p.id)}" novalidate>
    <fieldset class="fld"><legend>Photos (3 to 5 work best) *</legend><div class="gxs" id="gxs">${galEdit()}</div>
      <div class="arow"><label class="btn line sm upl">${icon('plus')}Add photos<input type="file" accept="image/*" multiple data-aupload hidden></label><span class="lede" id="aup" style="margin:0"></span></div>
      <small>The first photo is the cover. Landscape photos at least 2000 px wide look sharpest; every tile size crops from the centre.</small></fieldset>
    ${field('Name *', `<input name="name" required maxlength="60" value="${esc(p.name || '')}">`)}
    ${isNew ? field('Address name', `<input name="id" maxlength="40" placeholder="made from the name" pattern="[a-z0-9-]+">`, 'Lower-case letters, numbers and dashes. Used in links; cannot change later.') : ''}
    ${field('State or union territory *', `<input name="state" required maxlength="40" autocomplete="off" value="${esc(p.state || '')}" data-suggest="states"><div class="sugg" hidden></div>`)}
    ${field('District *', `<input name="district" required maxlength="40" autocomplete="off" value="${esc(p.district || '')}" data-suggest="districts"><div class="sugg" hidden></div>`, 'Use the current official name, for example Chhatrapati Sambhajinagar.')}
    <fieldset class="fld"><legend>Category *</legend><div class="chips flat">${CATS.map(c => `<label class="chk"><input type="radio" name="category" value="${c.id}" ${p.category === c.id ? 'checked' : ''}><span>${c.label}</span></label>`).join('')}</div></fieldset>
    <fieldset class="fld"><legend>Region</legend><div class="chips flat">${[['', 'Automatic'], ...REGIONS.map(r => [r.id, r.label])].map(([v, l]) => `<label class="chk"><input type="radio" name="region" value="${v}" ${(p.region || '') === v ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div><small>Automatic uses the state.</small></fieldset>
    ${field('Location *', `<input name="ll" required inputmode="decimal" value="${p.lat != null ? `${p.lat}, ${p.lng}` : ''}" placeholder="18.2340, 73.4400">`, 'In Google Maps, long-press the spot and copy the two numbers.')}
    <div class="two">${field('Nearest major city', `<input name="city" maxlength="40" value="${esc(p.city || '')}" placeholder="${esc(fc ? fc.city : 'Worked out for you')}">`)}${field('Distance (km)', `<input name="cityKm" inputmode="numeric" maxlength="5" value="${p.cityKm != null ? esc(p.cityKm) : ''}" placeholder="${fc ? fc.km : 'auto'}">`)}</div>
    <small class="fine l" style="margin:-8px 0 14px;display:block">Leave both empty to use the straight-line distance to the nearest major city.</small>
    <fieldset class="fld"><legend>Interests *</legend><div class="chips flat">${ALL_INTERESTS.map(i => `<label class="chk"><input type="checkbox" name="int" value="${i.id}" ${(p.interests || []).includes(i.id) ? 'checked' : ''}><span>${i.label}</span></label>`).join('')}</div></fieldset>
    ${field('Tagline *', `<input name="tagline" required maxlength="80" value="${esc(p.tagline || '')}">`, 'One short line, shown on cards.')}
    ${field('Introduction *', `<textarea name="intro" required rows="3" maxlength="400">${esc(p.intro || '')}</textarea>`, 'Two sentences: what it is and why go.')}
    ${field('The story', `<textarea name="story" rows="6" maxlength="2000">${esc(p.story || '')}</textarea>`, 'History and background. Leave a blank line between paragraphs.')}
    ${field('What to do', `<textarea name="todo" rows="4" maxlength="1200">${esc((p.todo || p.highlights || []).join('\n'))}</textarea>`, 'One per line.')}
    ${field('Fun facts', `<textarea name="facts" rows="3" maxlength="1200">${esc((p.facts || []).join('\n'))}</textarea>`, 'One per line. Only facts you have checked.')}
    ${field('Good to know', `<textarea name="tips" rows="3" maxlength="800">${esc((p.tips || []).join('\n'))}</textarea>`, 'Closed days, permits, safety. One per line.')}
    <div class="two">${field('Best time', `<input name="season" maxlength="80" value="${esc(p.season || '')}" placeholder="October to March">`)}${field('Time to spend', `<input name="dur" maxlength="40" value="${esc(p.dur || '')}" placeholder="Half a day">`)}</div>
    ${field('Difficulty', `<input name="diff" maxlength="40" value="${esc(p.diff || '')}" placeholder="For treks, e.g. Moderate">`)}
    <details class="tree xtra"><summary><b>Extras on the place page</b><span>months, food, events, spots, trek, quiz</span></summary><div class="pad0">
    <fieldset class="fld"><legend>Best months</legend><div class="mstrip edit" id="medit">${[...'JFMAMJJASOND'].map((l, i) => `<button type="button" class="m${(p.months || '111111111111')[i]}" data-mcyc="${i}" title="${MONTHS[i]}">${l}</button>`).join('')}</div><input type="hidden" name="months" value="${esc(p.months || '111111111111')}"><small>Tap a month to cycle: green best, sand fine, pale avoid.</small></fieldset>
    ${field('Local food', `<textarea name="food" rows="3" maxlength="800">${esc((p.food || []).join('\n'))}</textarea>`, 'One per line: dish, short description.')}
    ${field('Festivals and events', `<textarea name="fest" rows="2" maxlength="600">${esc((p.fest || []).map(x => x.n + ' | ' + x.w).join('\n'))}</textarea>`, 'One per line: name | when.')}
    ${field('Photo spots', `<textarea name="spots" rows="2" maxlength="600">${esc((p.spots || []).map(x => x.n + ' | ' + x.t).join('\n'))}</textarea>`, 'One per line: spot | what to shoot. Each opens a Google Maps search.')}
    <div class="two">${field('Trek starts from', `<input name="tbase" maxlength="60" value="${esc(p.trek && p.trek.base || '')}" placeholder="Base village">`)}${field('Climb time', `<input name="tup" maxlength="60" value="${esc(p.trek && p.trek.up || '')}" placeholder="2 to 3 hours up">`)}</div>
    ${field('Water and safety note', `<input name="twater" maxlength="160" value="${esc(p.trek && p.trek.water || '')}">`, 'Leave the trek fields empty for places that are not treks.')}
    ${field('Quiz question', `<input name="qq" maxlength="120" value="${esc(p.quiz && p.quiz.q || '')}">`, 'Two more questions are made automatically from the district and best months.')}
    <div class="two">${field('Right answer', `<input name="qa" maxlength="80" value="${esc(p.quiz && p.quiz.o[p.quiz.a] || '')}">`)}${field('Wrong answer 1', `<input name="qb" maxlength="80" value="${esc(p.quiz && p.quiz.o.filter((_, i) => i !== p.quiz.a)[0] || '')}">`)}</div>
    ${field('Wrong answer 2', `<input name="qc" maxlength="80" value="${esc(p.quiz && p.quiz.o.filter((_, i) => i !== p.quiz.a)[1] || '')}">`)}
    </div></details>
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
  const v = n => (f.elements[n] && f.elements[n].value != null ? f.elements[n].value : '').trim(), ch = n => f.elements[n] && f.elements[n].checked;
  const c = await getCloud(), btn = f.querySelector('[type=submit]');
  if (f.dataset.aform === 'place') {
    const ll = v('ll').split(/[,\s]+/).filter(Boolean).map(Number), ints = [...f.querySelectorAll('[name=int]:checked')].map(x => x.value);
    let id = f.dataset.id || slug(v('id') || v('name'));
    if (!v('name') || !v('state') || !v('district') || !v('tagline') || !v('intro')) return err('Fill in the fields marked *.');
    if (!v('category')) return err('Pick a category.');
    if (ll.length !== 2 || !ll.every(isFinite) || Math.abs(ll[0]) > 90 || Math.abs(ll[1]) > 180) return err('Location should be two numbers, like 10.0889, 77.0595.');
    if (!ints.length) return err('Pick at least one interest.');
    if (!f.dataset.id && A.data.places.some(x => x.id === id)) return err('A place with this address name already exists. Change the name or address name.');
    if (!id) return err('Add an address name using letters or numbers.');
    const lines = n => v(n).split('\n').map(x => x.trim()).filter(Boolean), r = [...f.querySelectorAll('[name=category]:checked')][0];
    f.querySelectorAll('[data-gby]').forEach(x => { const im = A.imgs[+x.dataset.gby]; if (im) im.by = x.value.trim(); });
    const imgs = A.imgs.map(x => ({ ...x })), kmv = v('cityKm');
    const p = { id, name: v('name'), state: v('state'), district: v('district'), category: r ? r.value : '', lat: ll[0], lng: ll[1], interests: ints, tagline: v('tagline'), intro: v('intro'), story: v('story'), todo: lines('todo'), facts: lines('facts'), tips: lines('tips'), season: v('season'), dur: v('dur'), diff: v('diff'), city: v('city'), cityKm: v('city') && kmv && isFinite(+kmv) ? Math.round(+kmv) : null, months: /^[012]{12}$/.test(v('months')) ? v('months') : '', food: lines('food'), fest: lines('fest').map(x => { const [n, w] = x.split('|'); return { n: n.trim(), w: (w || '').trim() }; }), spots: lines('spots').map(x => { const [n, t] = x.split('|'); return { n: n.trim(), t: (t || '').trim() }; }), trek: v('tbase') ? { base: v('tbase'), up: v('tup'), water: v('twater') } : null, quiz: v('qq') && v('qa') && v('qb') && v('qc') ? { q: v('qq'), o: [v('qa'), v('qb'), v('qc')], a: 0 } : null, region: v('region'), featured: ch('featured'), gem: ch('gem'), published: ch('published'), imgs, img: imgs[0] || null };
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
  if (!('aupload' in t.dataset) || !t.files.length) return;
  const files = [...t.files], st = $('#aup'); t.value = '';
  if (files.some(x => !/^image\//.test(x.type))) return toast('Choose image files only.');
  if (files.some(x => x.size > 10 * 1024 * 1024)) return toast('Each photo must be under 10 MB.');
  if (A.imgs.length + files.length > 8) return toast('Keep it to 8 photos or fewer per place.');
  const c = await getCloud().catch(() => null); if (!c) return toast('Could not connect. Try again.');
  for (let i = 0; i < files.length; i++) {
    try { st.textContent = `Uploading ${i + 1} of ${files.length}: 0%`; const r = await c.upload(files[i], x => st.textContent = `Uploading ${i + 1} of ${files.length}: ${Math.round(x * 100)}%`);
      A.imgs.push({ url: r.url, w: r.w, h: r.h, by: '' }); $('#gxs').innerHTML = galEdit(); }
    catch (err) { toast(err.message || 'Upload failed'); }
  }
  st.textContent = 'Uploaded. Add credits, then save the place.';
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
const MH_DISTRICTS = ['Ahilyanagar', 'Akola', 'Amravati', 'Beed', 'Bhandara', 'Buldhana', 'Chandrapur', 'Chhatrapati Sambhajinagar', 'Dharashiv', 'Dhule', 'Gadchiroli', 'Gondia', 'Hingoli', 'Jalgaon', 'Jalna', 'Kolhapur', 'Latur', 'Mumbai City', 'Mumbai Suburban', 'Nagpur', 'Nanded', 'Nandurbar', 'Nashik', 'Palghar', 'Parbhani', 'Pune', 'Raigad', 'Ratnagiri', 'Sangli', 'Satara', 'Sindhudurg', 'Solapur', 'Thane', 'Wardha', 'Washim', 'Yavatmal'];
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
  const stv = (t.form && t.form.elements.state ? t.form.elements.state.value : '').trim().toLowerCase();
  const src = k === 'districts' ? [...new Set([...(A.data ? A.data.places : []), ...DESTINATIONS].filter(x => !stv || (x.state || '').toLowerCase() === stv).map(x => x.district).filter(Boolean).concat(stv === 'maharashtra' ? MH_DISTRICTS : []))].sort() : k === 'cities' ? CITIES : k === 'places' ? DESTINATIONS.map(d => d.name) : [...new Set([...(A.data ? A.data.places : []), ...DESTINATIONS].map(x => x.state).concat(Object.keys(REGION_OF)))].sort();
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
  g.style.opacity = 1; g.style.transform = `translateX(${ar.left - nr.left + ar.width / 2 - 14}px)`;
}
addEventListener('resize', () => { const g = $('#navGlass'); g.style.transition = 'none'; moveGlass(); requestAnimationFrame(() => g.style.transition = ''); });
render();
startAuth();
syncLive();
