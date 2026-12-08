/* Maps: OpenStreetMap tiles drawn with MapLibre (lib/maplibre), loaded only when a map is on screen. No key, no billing. */
let lib;
const load = () => lib || (lib = new Promise((ok, no) => {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'lib/maplibre/maplibre-gl.css'; document.head.append(l);
  const s = document.createElement('script'); s.src = 'lib/maplibre/maplibre-gl.js'; s.onload = () => ok(window.maplibregl); s.onerror = () => { lib = null; no(new Error('map library failed to load')); }; document.head.append(s);
}));
/* shortcut: public OSM tiles suit light use only (their usage policy); move to a paid/hosted tile service if traffic grows */
const STYLE = { version: 8, sources: { osm: { type: 'raster', tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'], tileSize: 256, maxzoom: 19,
  attribution: '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors' } }, layers: [{ id: 'osm', type: 'raster', source: 'osm' }] };
const live = new Set();
export const clearMaps = () => { live.forEach(m => m.remove()); live.clear(); };
/* pts: [{lat,lng,name,id}] · route: number the stops and join them · still: a preview you can't pan (taps go to the link around it) */
export async function drawMap(el, pts, { route = false, still = false, onPick } = {}) {
  pts = pts.filter(p => p && p.lat != null && p.lng != null);
  if (!el || !pts.length) { if (el) el.closest('.mapc, .fmap')?.setAttribute('hidden', ''); return null; }
  let gl; try { gl = await load(); } catch (e) { el.innerHTML = '<p class="mapx">The map could not load. Check your connection.</p>'; return null; }
  if (!el.isConnected) return null;
  let m; try {
    m = new gl.Map({ container: el, style: STYLE, interactive: !still, attributionControl: { compact: true }, dragRotate: false, pitchWithRotate: false, touchPitch: false, renderWorldCopies: false });
  } catch (e) { el.innerHTML = '<p class="mapx">Maps aren’t supported on this device.</p>'; return null; }
  live.add(m); if (!still) m.touchZoomRotate.disableRotation();
  if (pts.length === 1) m.jumpTo({ center: [pts[0].lng, pts[0].lat], zoom: 10 });
  else { const b = new gl.LngLatBounds(); pts.forEach(p => b.extend([p.lng, p.lat])); m.fitBounds(b, { padding: still ? { top: 54, bottom: 22, left: 22, right: 22 } : 56, animate: false, maxZoom: 12 }); }
  if (route && pts.length > 1) m.on('load', () => {
    m.addSource('r', { type: 'geojson', data: { type: 'Feature', geometry: { type: 'LineString', coordinates: pts.map(p => [p.lng, p.lat]) } } });
    m.addLayer({ id: 'r', type: 'line', source: 'r', paint: { 'line-color': '#4B2D50', 'line-width': 2.5, 'line-dasharray': [2, 1.5] } });
  });
  pts.forEach((p, i) => {
    const e = document.createElement(onPick ? 'button' : 'span'); e.className = 'mk' + (route ? ' n' : ''); e.innerHTML = `<i>${route ? i + 1 : ''}</i>`;
    if (onPick) { e.type = 'button'; e.setAttribute('aria-label', p.name); e.onclick = ev => { ev.stopPropagation(); el.querySelectorAll('.mk.on').forEach(x => x.classList.remove('on')); e.classList.add('on'); onPick(p); }; }
    new gl.Marker({ element: e }).setLngLat([p.lng, p.lat]).addTo(m);
  });
  return m;
}
