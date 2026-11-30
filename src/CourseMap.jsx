import { useEffect, useRef, useState } from 'react';
import maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { metres, centre } from './geo.js';
import { watchGreens, saveGreen } from './data.js';

const KEY = import.meta.env.VITE_ESRI_KEY;
const TILES = 'https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token=' + KEY;
const IMAGERY_CREDIT = 'Esri, Vantor, GeoEye, Earthstar Geographics, CNES/Airbus DS, USDA, USGS, AeroGRID, IGN, and the GIS User Community';
// Closer than this to another hole's green: probably the wrong green, so ask first.
const SAME_GREEN = 25;
const ll = ([lat, lon]) => [lon, lat];
const el = (cls, html = '') => { const d = document.createElement('div'); d.className = cls; d.innerHTML = html; return d; };

// Map a whole course from home: the satellite photo of the course, a hole at a time. Tap the
// middle of each green and save it; everyone who plays the course gets distances from then on.
// Greens from OpenStreetMap are shown but can't be changed here, same as on the hole map.
export default function CourseMap({ course, mapped, start, me, onClose }) {
  const holes = course.holes || 18;
  const box = useRef(null);
  const map = useRef(null);
  const marks = useRef({});
  const [ready, setReady] = useState(false);
  const [offline, setOffline] = useState(!navigator.onLine);
  const [saved, setSaved] = useState({});
  const [hole, setHole] = useState(0);
  const [pin, setPin] = useState(null);
  const [warn, setWarn] = useState('');
  const [justSaved, setJustSaved] = useState(null);
  const holeRef = useRef(hole);
  holeRef.current = hole;

  useEffect(() => watchGreens(course.key, setSaved), [course.key]);

  const greenOf = (h) => (mapped[String(h + 1)] || saved[String(h + 1)])?.green || null;
  const midOf = (h) => { const g = greenOf(h); return g && (g.length === 1 ? g[0] : centre(g)); };
  const fromMap = !!mapped[String(hole + 1)];
  const done = Array.from({ length: holes }, (_, h) => !!greenOf(h)).filter(Boolean).length;

  useEffect(() => {
    const m = new maplibregl.Map({
      container: box.current,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      style: {
        version: 8,
        sources: { photo: { type: 'raster', tiles: [TILES], tileSize: 256, maxzoom: 19 } },
        layers: [{ id: 'photo', type: 'raster', source: 'photo' }],
      },
      center: start ? ll(start) : [25, -29],
      zoom: start ? 15.5 : 4.5,
      maxZoom: 20,
    });
    map.current = m;
    m.on('error', (e) => { if (e?.sourceId === 'photo' || e?.tile) setOffline(true); });
    m.on('load', () => {
      m.resize();
      // When the map data already has greens, show them all rather than the course's middle point.
      const known = Object.values(mapped).map((x) => (x.green.length === 1 ? x.green[0] : centre(x.green)));
      if (known.length > 1) {
        const lats = known.map((p) => p[0]), lons = known.map((p) => p[1]);
        m.fitBounds([[Math.min(...lons), Math.min(...lats)], [Math.max(...lons), Math.max(...lats)]],
          { padding: { top: 170, bottom: 90, left: 30, right: 30 }, duration: 0, maxZoom: 17 });
      }
      setReady(true);
    });
    m.on('click', (e) => {
      if (mapped[String(holeRef.current + 1)]) return;
      setWarn(''); setJustSaved(null); setPin([e.lngLat.lat, e.lngLat.lng]);
    });
    return () => { m.remove(); map.current = null; };
  }, []);

  useEffect(() => {
    const on = () => setOffline(false), off = () => setOffline(true);
    window.addEventListener('online', on); window.addEventListener('offline', off);
    return () => { window.removeEventListener('online', on); window.removeEventListener('offline', off); };
  }, []);

  // A numbered marker on every green we know; the hole you're on is yellow. Tapping one picks that hole.
  useEffect(() => {
    const m = map.current;
    if (!m || !ready) return;
    for (let h = 0; h < holes; h++) {
      const name = 'g' + h, at = midOf(h);
      if (!at) { marks.current[name]?.remove(); delete marks.current[name]; continue; }
      if (!marks.current[name]) {
        const d = el('cm-green', String(h + 1));
        d.addEventListener('click', (ev) => { ev.stopPropagation(); pick(h); });
        marks.current[name] = new maplibregl.Marker({ element: d }).setLngLat(ll(at)).addTo(m);
      } else marks.current[name].setLngLat(ll(at));
      marks.current[name].getElement().classList.toggle('on', h === hole);
    }
    if (pin) {
      if (!marks.current.pin) {
        marks.current.pin = new maplibregl.Marker({ element: el('hm-pin-wrap', '<div class="hm-pin"></div>'), anchor: 'bottom', draggable: true }).setLngLat(ll(pin)).addTo(m);
        marks.current.pin.on('dragend', () => { const q = marks.current.pin.getLngLat(); setPin([q.lat, q.lng]); setWarn(''); });
      } else marks.current.pin.setLngLat(ll(pin));
    } else { marks.current.pin?.remove(); delete marks.current.pin; }
  }, [ready, saved, hole, pin]);

  // Picking a hole that has a green flies to it; otherwise the map stays put so you can find it.
  function pick(h) {
    setHole(h); setPin(null); setWarn(''); setJustSaved(null);
    const at = midOf(h);
    if (at && map.current) map.current.easeTo({ center: ll(at), zoom: Math.max(map.current.getZoom(), 17) });
  }

  function save(force) {
    if (!force) {
      const near = Array.from({ length: holes }, (_, h) => h).find((h) => h !== hole && midOf(h) && metres(pin, midOf(h)) < SAME_GREEN);
      if (near != null) { setWarn('That’s right next to hole ' + (near + 1) + '’s green. Is it the same green?'); return; }
    }
    saveGreen(me, course.key, hole + 1, pin);
    setSaved((s) => ({ ...s, [String(hole + 1)]: { green: [pin], by: me.uid, byName: me.name } }));
    setPin(null); setWarn(''); setJustSaved(hole);
    // On to the next hole that still needs its green.
    const next = Array.from({ length: holes }, (_, i) => (hole + 1 + i) % holes).find((h) => h !== hole && !greenOf(h));
    if (next != null) setHole(next);
  }

  const n = hole + 1;
  let note;
  if (pin) note = warn || 'Drag the pin to the middle of the green if it’s not quite right, then save.';
  else if (justSaved != null) note = 'Hole ' + (justSaved + 1) + ' saved. ' + (done === holes ? 'Every green is mapped.' : 'Now find hole ' + n + '’s green and tap the middle of it.');
  else if (fromMap) note = 'Hole ' + n + '’s green comes from OpenStreetMap, so it’s already done.';
  else if (greenOf(hole)) note = 'Hole ' + n + ' is saved. Tap the photo to move it.';
  else note = 'Find hole ' + n + '’s green on the photo and tap the middle of it.';

  return (
    <div className="holemap" role="dialog" aria-label={'Map ' + course.name}>
      <div ref={box} className="hm-map" />
      <div className="hm-top">
        <div className="hm-card hm-hole">
          <span>{course.name}</span>
          <div className="cm-step">
            <button type="button" aria-label="Previous hole" onClick={() => pick((hole + holes - 1) % holes)}>‹</button>
            <b>Hole {n}</b>
            <button type="button" aria-label="Next hole" onClick={() => pick((hole + 1) % holes)}>›</button>
          </div>
          <span>{done} of {holes} greens mapped</span>
        </div>
      </div>
      <p className="hm-banner cm-banner">{offline ? 'The map needs signal.' : note}</p>
      <p className="hm-credit">
        Powered by Esri · {IMAGERY_CREDIT}
        {Object.keys(mapped).length > 0 && <> · Greens © OpenStreetMap contributors</>}
      </p>
      <div className="hm-bottom">
        {pin ? (
          <>
            <button className="btn hm-btn-ghost" type="button" onClick={() => { setPin(null); setWarn(''); }}>Cancel</button>
            <button className="btn btn-primary" type="button" disabled={fromMap} onClick={() => save(!!warn)}>
              {fromMap ? 'Already mapped' : warn ? 'Yes, save it' : 'Save hole ' + n}
            </button>
          </>
        ) : (
          <button className="btn hm-btn-ghost" type="button" onClick={onClose}>Done</button>
        )}
      </div>
    </div>
  );
}
