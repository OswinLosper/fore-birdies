import { lazy, Suspense, useEffect, useState } from 'react';
import Header from '../Header.jsx';
import { courseIndex, courseHoles, hereOnce } from '../geo.js';
import { greenKey } from '../data.js';

// The map library only downloads when someone opens the map.
const CourseMap = lazy(() => import('../CourseMap.jsx').catch(() => ({
  default: ({ onClose }) => (
    <div className="holemap">
      <p className="hm-banner">The map needs signal.</p>
      <div className="hm-bottom"><button className="btn hm-btn-ghost" type="button" onClick={onClose}>Back</button></div>
    </div>
  ),
})));

// Pick a course to map its greens from home, before you play it.
export default function MapCourse({ me, courses, onBack }) {
  const [list, setList] = useState([]);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(null);
  const [loading, setLoading] = useState(false);
  useEffect(() => { courseIndex().then(setList); }, []);

  // A course on the list opens on the course. One that isn't (typed or saved by name) opens where
  // you are, so you can find it on the photo.
  async function pick({ name, ref, holes }) {
    setLoading(true);
    const listed = ref && list.find((c) => c.id === ref);
    const [mapped, here] = await Promise.all([courseHoles(ref), listed ? null : hereOnce()]);
    setLoading(false);
    setOpen({
      course: { name, holes: holes || 18, key: greenKey({ course: name, courseRef: ref || null }) },
      mapped,
      start: listed ? [listed.lat, listed.lon] : here,
    });
  }

  const term = q.trim().toLowerCase();
  const matches = term.length >= 2 ? list.filter((c) => c.name.toLowerCase().includes(term)).slice(0, 8) : [];
  const typedKey = term && greenKey({ course: q.trim() });

  return (
    <>
      <Header />
      <div className="stack">
        <p><button className="btn-text" type="button" style={{ paddingLeft: 0 }} onClick={onBack}>‹ Home</button></p>
        <h1>Map a course</h1>
        <p className="hint">Find the course on the satellite photo and tap each green once. Everyone who plays it gets distances to the green from then on.</p>
        {courses.length > 0 && (
          <div className="stack">
            <p className="hint">Your saved courses</p>
            <div className="chips">
              {courses.map((c) => (
                <button key={c.id} className="chip" type="button" disabled={loading}
                  onClick={() => pick({ name: c.name, ref: c.courseRef, holes: c.pars.length })}>{c.name}</button>
              ))}
            </div>
          </div>
        )}
        <label className="field">Course name
          <input type="text" autoComplete="off" placeholder="Search for a course" value={q} onChange={(e) => setQ(e.target.value)} />
        </label>
        {matches.length > 0 && (
          <div className="list">
            {matches.map((c) => (
              <button key={c.id} className="item" type="button" disabled={loading} onClick={() => pick({ name: c.name, ref: c.id })}>
                <span>
                  <strong>{c.name}</strong>
                  <small>{c.greens ? c.greens + (c.greens === 1 ? ' green' : ' greens') + ' already mapped' : 'No greens mapped yet'}</small>
                </span>
                <span className="chev" aria-hidden="true">›</span>
              </button>
            ))}
          </div>
        )}
        {term.length >= 2 && typedKey && (
          <button className="btn btn-ghost" type="button" disabled={loading} onClick={() => pick({ name: q.trim() })}>
            {matches.length ? 'Not on the list? ' : ''}Map “{q.trim()}” from where I am
          </button>
        )}
        {loading && <p className="muted">Opening the map…</p>}
      </div>
      {open && (
        <Suspense fallback={<div className="holemap"><p className="hm-banner">Loading the map…</p></div>}>
          <CourseMap {...open} me={me} onClose={() => setOpen(null)} />
        </Suspense>
      )}
    </>
  );
}
