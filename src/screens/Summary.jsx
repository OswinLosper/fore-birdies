import { useEffect, useState } from 'react';
import { cardFile, loadPhoto } from '../card.js';
import Header from '../Header.jsx';
import { saveUi } from '../data.js';
import { strangers } from '../mates.js';
import { roundHighlights, KINDS, KIND_NAMES } from '../stats.js';
import { GameResults } from '../GameLines.jsx';
import { gamesText } from '../games.js';
import { leaderboard, shareText, toPar, stats, fmtDate, hasHcp, received, pts, siComplete, stablefordPoints } from '../scoring.js';

// Only the starter re-opens or deletes a round. Everyone else can go back to scoring
// (while it's still being played) or leave it.
export default function Summary({ round: r, starter, user, mates, crews, onAddMate, onEdit, onBack, onDone, onDelete, onLeave }) {
  const stab = r.format === 'stableford';
  const net = hasHcp(r);
  const rows = leaderboard(r);
  const text = [shareText(r), ...gamesText(r)].join('\n');
  const me = r.claims?.[user.uid];
  const [photo, setPhoto] = useState(null);
  const pics = useCards(r, me, photo);
  const [picking, setPicking] = useState(false);
  async function pickPhoto(e) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const img = await loadPhoto(file);
    if (img) setPhoto(img);
  }
  // The pictures are made ahead, so the share sheet opens straight from the tap (iPhones insist).
  function sharePic(file) {
    setPicking(false);
    if (navigator.canShare?.({ files: [file] })) navigator.share({ files: [file], title: 'Fore Birdies' }).catch(() => {});
    else { const a = document.createElement('a'); a.href = URL.createObjectURL(file); a.download = file.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 10000); }
  }

  return (
    <>
      <Header />
      <div className="stack">
        <h1>{r.done ? 'Round finished' : 'Leaderboard'}</h1>
        <p className="muted">{r.course}, {fmtDate(r.date)}, {stab ? 'Stableford' : 'stroke play'}{net ? ', with handicaps' : ''}</p>
        {net && !siComplete(r) && (
          <p className="hint">{stab
            ? 'No stroke index on every hole, so these Stableford points are without handicaps.'
            : 'No stroke index on every hole, so handicaps came off the total.'}</p>
        )}
        <div className="board">
          {rows.map((x, i) => (
            <div key={x.p} className={'brow' + (i === 0 ? ' first' : '')}>
              <span className="rank">{i + 1}</span>
              <span className="pname">{x.name}{net && <small className="muted"> ({r.hcps[x.p] || 0})</small>}</span>
              <span className="bscore">
                {stab ? pts(x.st.pts) : !x.st.played ? '–' : net ? 'net ' + toPar(x.st.netDiff) : toPar(x.st.diff)}
                <small>
                  {net && !stab ? 'gross ' + x.st.strokes : x.st.strokes + ' strokes'}
                  {!stab && x.st.played > 0 && ' · ' + pts(x.st.pts)}
                </small>
              </span>
            </div>
          ))}
        </div>
        {starter && r.done && !user.guest && <NewMates round={r} user={user} mates={mates} crews={crews} onAdd={onAddMate} />}
        <GameResults round={r} />
        <div className="stack">
          {pics.all && !picking && (
            <button className="btn btn-accent btn-block" type="button"
              onClick={() => setPicking(true)}>
              Share scorecard
            </button>
          )}
          {picking && (
            <div className="share-pick" role="group" aria-label="Share your scorecard">
              <label className="photo-pick">
                <input type="file" accept="image/*" onChange={pickPhoto} />
                {photo ? <>Photo added: tap to change</> : <>＋ Add a photo from the round</>}
              </label>
              {photo && <button className="btn-text" type="button" onClick={() => setPhoto(null)}>Remove the photo</button>}
              {pics.photo !== photo ? (
                <p className="hint">Getting the card ready…</p>
              ) : pics.mine ? (
                <>
                  <p className="hint">Share whose scores?</p>
                  <div className="seg">
                    <button type="button" onClick={() => sharePic(pics.all)}>Everyone’s</button>
                    <button type="button" onClick={() => sharePic(pics.mine)}>Just mine</button>
                  </div>
                </>
              ) : (
                <button className="btn btn-accent btn-block" type="button" onClick={() => sharePic(pics.all)}>Share</button>
              )}
              <button className="btn-text" type="button" onClick={() => setPicking(false)}>Cancel</button>
            </div>
          )}
          <a className="btn btn-block btn-ghost"
            href={'https://wa.me/?text=' + encodeURIComponent(text)} target="_blank" rel="noopener">
            Send on WhatsApp
          </a>
        </div>
        <RoundStats round={r} start={me ?? rows[0]?.p ?? 0} />
        <section className="section">
          <h2>Scorecard</h2>
          <div className="table-box">
            <table>
              <thead>
                <tr>
                  <th scope="col">Hole</th>
                  {r.pars.map((_, i) => <th key={i} scope="col">{i + 1}</th>)}
                  <th scope="col">Total</th>
                </tr>
                <tr>
                  <td>Par</td>
                  {r.pars.map((p, i) => <td key={i}>{p}</td>)}
                  <td>{r.pars.reduce((a, b) => a + b, 0)}</td>
                </tr>
                {r.si?.some((x) => x != null) && (
                  <tr>
                    <td>SI</td>
                    {r.pars.map((_, i) => <td key={i} className="muted">{r.si[i] ?? ''}</td>)}
                    <td />
                  </tr>
                )}
              </thead>
              <tbody>
                {r.players.map((name, p) => [
                  <tr key={p} className="strokes-row">
                    <td>{name}</td>
                    {r.pars.map((par, i) => {
                      const s = r.scores[p][i];
                      const extra = received(r, p, i);
                      return (
                        <td key={i} className={s != null && s < par ? 'under' : undefined}>
                          {s == null ? '–' : s}{extra > 0 && <sup className="dots">{'●'.repeat(extra)}</sup>}
                          {r.mull?.[p]?.[i] && <sup className="mull-mark" aria-label="mulligan taken">M</sup>}
                        </td>
                      );
                    })}
                    <td>{stats(r, p).strokes}</td>
                  </tr>,
                  // Stableford points under the strokes, like a club card, in any format.
                  <tr key={p + 'pts'} className="pts-row">
                    <td>Points</td>
                    {r.pars.map((par, i) => {
                      const s = r.scores[p][i];
                      return <td key={i}>{s == null ? '' : stablefordPoints(s, par, received(r, p, i))}</td>;
                    })}
                    <td>{stats(r, p).pts}</td>
                  </tr>,
                ])}
              </tbody>
            </table>
          </div>
        </section>
        <div className="nav">
          {starter ? (
            <button className="btn btn-ghost" type="button" onClick={onEdit}>Edit scores</button>
          ) : (
            <button className="btn btn-ghost" type="button" disabled={r.done} onClick={onBack}>Back to scores</button>
          )}
          <button className="btn btn-primary" type="button" onClick={onDone}>Done</button>
        </div>
        {!starter && !r.done && <p className="hint" style={{ textAlign: 'center' }}>The starter finishes the round.</p>}
        <p style={{ textAlign: 'center', marginTop: 6 }}>
          {starter
            ? <button className="btn-text" type="button" onClick={onDelete}>Delete this round</button>
            : <button className="btn-text" type="button" onClick={onLeave}>Leave this round</button>}
        </p>
      </div>
    </>
  );
}

// After a round you started: players you typed in who aren't your mates yet, to add in one tap.
// If you started from a crew, they can go into that crew too. "Not now" doesn't ask again for this round.
function NewMates({ round: r, user, mates, crews, onAdd }) {
  const [asked, setAsked] = useState(r.askedMates);
  const crew = crews.find((c) => c.id === r.crew);
  const [toCrew, setToCrew] = useState(true);
  const people = strangers(r, mates, user);
  if (asked || !people.length) return null;
  const one = people.length === 1;
  function notNow() { saveUi(r.id, { askedMates: true }); setAsked(true); }
  return (
    <div className="prompt" role="region" aria-label="Add to your mates">
      <p><strong>{one ? people[0].name + ' isn’t one of your mates yet.' : people.map((x) => x.name).join(', ') + ' aren’t your mates yet.'}</strong> Add them so next time you just tap {one ? 'their name' : 'their names'}.</p>
      {crew && (
        <label className="toggle">
          <input type="checkbox" checked={toCrew} onChange={(e) => setToCrew(e.target.checked)} />
          Also add to {crew.name}
        </label>
      )}
      <div className="prompt-btns">
        {one ? (
          <button className="btn btn-primary" type="button" onClick={() => onAdd(people[0], crew && toCrew ? crew.id : null)}>Add {people[0].name}</button>
        ) : (
          <button className="btn btn-primary" type="button" onClick={() => people.forEach((x) => onAdd(x, crew && toCrew ? crew.id : null))}>Add all {people.length}</button>
        )}
        <button className="btn btn-ghost" type="button" onClick={notNow}>Not now</button>
      </div>
    </div>
  );
}

// The scorecard pictures for sharing: everyone's, and yours if you're one of the players, with
// your photo behind them if you added one. Made again whenever a score or the photo changes, so
// they're ready the moment Share is tapped.
function useCards(r, me, photo) {
  const [pics, setPics] = useState({});
  const key = JSON.stringify([r.course, r.pars, r.scores, r.hcps, r.players, r.format, r.si]);
  useEffect(() => {
    let live = true;
    Promise.all([cardFile(r, 'all', null, photo), me != null ? cardFile(r, 'mine', me, photo) : null])
      .then(([all, mine]) => { if (live) setPics({ all, mine: r.players.length > 1 ? mine : null, photo }); })
      .catch(() => {});
    return () => { live = false; };
  }, [key, me, photo]);
  return pics;
}

const one = (x) => (Math.round(x * 10) / 10).toFixed(1);
const signed = (x) => (x > 0 ? '+' : x < 0 ? '−' : '') + Math.abs(x);
const PAR_NAMES = { 3: 'Par 3s', 4: 'Par 4s', 5: 'Par 5s' };
const HOLE_NAMES = { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' };

// This round's stats for one player, from the scores alone: best hole, front and back nine,
// how the holes went, and par 3/4/5 averages. Tap a name to see another player's.
function RoundStats({ round: r, start }) {
  const [p, setP] = useState(start);
  const x = roundHighlights(r, p);
  if (!x.holes) return null;
  const best = x.best && (x.best.s === 1 ? 'Hole in one' : HOLE_NAMES[x.best.d] || (x.best.d > 0 ? signed(x.best.d) : 'Under par'));
  return (
    <section className="section stats stack">
      <h2>Round stats</h2>
      {r.players.length > 1 && (
        <div className="chips" role="group" aria-label="Whose stats">
          {r.players.map((name, i) => (
            <button key={i} className="chip" type="button" aria-pressed={i === p} onClick={() => setP(i)}>{name}</button>
          ))}
        </div>
      )}
      <div className={'tiles' + (x.front ? ' tiles-3' : '')}>
        {x.best && <div className="tile centre"><span className="lbl">Best hole</span><b>{x.best.hole}</b><small>{best}</small></div>}
        {x.front && <div className="tile centre"><span className="lbl">Front 9</span><b>{x.front.strokes}</b><small>{toPar(x.front.diff)}</small></div>}
        {x.back && <div className="tile centre"><span className="lbl">Back 9</span><b>{x.back.strokes}</b><small>{toPar(x.back.diff)}</small></div>}
      </div>
      <div className="card stack">
        <h3>How the holes went</h3>
        <div className="kinds">
          {KINDS.filter((k) => k !== 'eagle' || x.kinds.eagle).map((k) => {
            const n = x.kinds[k];
            return (
              <div key={k} className="kind">
                <span>{KIND_NAMES[k]}</span>
                <span className="track" aria-hidden="true"><span className={'fill ' + k} style={{ width: Math.round((n / x.holes) * 100) + '%' }} /></span>
                <span className="pct">{n}</span>
              </div>
            );
          })}
        </div>
        <p className="hint">Holes, by strokes to par before handicaps.</p>
      </div>
      {Object.keys(x.byPar).length > 0 && (
        <div className={'tiles tiles-' + Object.keys(x.byPar).length}>
          {Object.entries(x.byPar).map(([par, a]) => (
            <div key={par} className="tile centre"><span className="lbl">{PAR_NAMES[par]}</span><b>{one(a)}</b><small>{Math.round((a - par) * 10) === 0 ? 'Level par' : (a - par > 0 ? '+' : '−') + one(Math.abs(a - par)) + ' average'}</small></div>
          ))}
        </div>
      )}
    </section>
  );
}
