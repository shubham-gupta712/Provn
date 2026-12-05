/* India map: MapLibre GL JS drawing our own state boundaries (data/states.json, LGD, CC0).
   No tile server or API key. The library is loaded only when a map is first shown. */
const LIB = 'https://cdn.jsdelivr.net/npm/maplibre-gl@5.24.1/dist/maplibre-gl';
const INDIA = [[68.1, 6.7], [97.4, 37.1]];
let libP, statesP;

function loadLib() {
  if (window.maplibregl) return Promise.resolve();
  return libP || (libP = new Promise((res, rej) => {
    const css = document.createElement('link'); css.rel = 'stylesheet'; css.href = LIB + '.css'; document.head.appendChild(css);
    const s = document.createElement('script'); s.src = LIB + '.js'; s.onload = res; s.onerror = () => { libP = null; rej(new Error('map library')); };
    document.head.appendChild(s);
  }));
}
const loadStates = () => statesP || (statesP = fetch('data/states.json').then(r => { if (!r.ok) throw new Error('states'); return r.json(); }).catch(e => { statesP = null; throw e; }));
const reduce = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

/* opts: { places, interactive, pad: () => {top,bottom,left,right}, onPick(place), route: bool } */
export async function createMap(el, opts) {
  await Promise.all([loadLib(), loadStates()]);
  const states = await loadStates();
  const map = new maplibregl.Map({
    container: el, interactive: opts.interactive !== false, attributionControl: false,
    style: { version: 8, sources: { st: { type: 'geojson', data: states }, rt: { type: 'geojson', data: { type: 'FeatureCollection', features: [] } } },
      layers: [
        { id: 'bg', type: 'background', paint: { 'background-color': '#F3DDB8' } },
        { id: 'st', type: 'fill', source: 'st', paint: { 'fill-color': '#FFF8EA' } },
        { id: 'stl', type: 'line', source: 'st', paint: { 'line-color': '#E8B978', 'line-width': 0.9 } },
        { id: 'rt', type: 'line', source: 'rt', layout: { 'line-cap': 'round' }, paint: { 'line-color': '#4B2E5C', 'line-width': 2, 'line-dasharray': [1.5, 1.8], 'line-opacity': 0.8 } }
      ] },
    bounds: INDIA, fitBoundsOptions: { padding: 16 }, dragRotate: false, pitchWithRotate: false, touchPitch: false, maxPitch: 0, renderWorldCopies: false, minZoom: 2
  });
  if (opts.interactive !== false) { map.touchZoomRotate.disableRotation(); map.keyboard.disableRotation(); }
  map.addControl(new maplibregl.AttributionControl({ compact: true, customAttribution: 'Boundaries: LGD, Government of India' }), 'bottom-right');
  await new Promise(r => map.loaded() ? r() : map.once('load', r));
  const attr = el.querySelector('.maplibregl-ctrl-attrib'); if (attr) attr.classList.remove('maplibregl-compact-show');

  const markers = new Map();
  let sel = null;
  const api = {
    map,
    setPlaces(list, numbered) {
      markers.forEach(m => m.remove()); markers.clear();
      list.forEach((p, i) => {
        const b = document.createElement(opts.interactive === false ? 'span' : 'button');
        b.className = 'mk' + (numbered ? ' num' : ''); if (numbered) b.textContent = i + 1;
        if (b.tagName === 'BUTTON') { b.type = 'button'; b.setAttribute('aria-label', p.name); b.onclick = e => { e.stopPropagation(); api.select(p.id); opts.onPick && opts.onPick(p); }; }
        markers.set(p.id, new maplibregl.Marker({ element: b }).setLngLat([p.lng, p.lat]).addTo(map));
      });
      if (sel && !markers.has(sel)) sel = null;
    },
    select(id) { markers.forEach((m, k) => m.getElement().classList.toggle('on', k === id)); sel = id; },
    route(list) { map.getSource('rt').setData({ type: 'FeatureCollection', features: list.length > 1 ? [{ type: 'Feature', properties: {}, geometry: { type: 'LineString', coordinates: list.map(p => [p.lng, p.lat]) } }] : [] }); },
    fit(list, instant) {
      const pad = opts.pad ? opts.pad() : { top: 24, bottom: 24, left: 24, right: 24 };
      let b = INDIA;
      if (list && list.length) { const xs = list.map(p => p.lng), ys = list.map(p => p.lat); b = [[Math.min(...xs) - .6, Math.min(...ys) - .6], [Math.max(...xs) + .6, Math.max(...ys) + .6]]; }
      const { clientWidth: w, clientHeight: h } = el;
      if (!w || pad.top + pad.bottom > h - 40 || pad.left + pad.right > w - 40) return;
      map.fitBounds(b, { padding: pad, maxZoom: 9, duration: instant || reduce() ? 0 : 450 });
    },
    flyTo(p) { const pad = opts.pad ? opts.pad() : null; map.easeTo({ center: [p.lng, p.lat], zoom: Math.max(map.getZoom(), 5.5), offset: pad ? [(pad.left - pad.right) / 2, (pad.top - pad.bottom) / 2] : [0, 0], duration: reduce() ? 0 : 450 }); },
    zoom(d) { map.easeTo({ zoom: map.getZoom() + d, duration: reduce() ? 0 : 250 }); },
    locate() {
      return new Promise((res, rej) => {
        if (!navigator.geolocation) return rej(new Error('unsupported'));
        navigator.geolocation.getCurrentPosition(pos => {
          const c = [pos.coords.longitude, pos.coords.latitude];
          if (!api.me) { const d = document.createElement('span'); d.className = 'me'; api.me = new maplibregl.Marker({ element: d }).setLngLat(c).addTo(map); } else api.me.setLngLat(c);
          map.easeTo({ center: c, zoom: Math.max(map.getZoom(), 6), duration: reduce() ? 0 : 450 }); res(c);
        }, rej, { timeout: 10000, maximumAge: 60000 });
      });
    },
    destroy() { map.remove(); }
  };
  map.on('click', e => { const t = e.originalEvent && e.originalEvent.target; if (t && t.closest && t.closest('.mk')) return; if (opts.onEmpty) opts.onEmpty(); });
  return api;
}
