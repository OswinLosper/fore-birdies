// "1 pt", "3 pts".
export const pts = (n) => n + (n === 1 ? ' pt' : ' pts');

export function toPar(n) {
  return n === 0 ? 'E' : n > 0 ? '+' + n : '−' + Math.abs(n);
}

// Stableford: 2 for a net par, +1 per stroke under, never below 0. `extra` is the handicap
// strokes this player gets on the hole (0 without handicaps).
export function stablefordPoints(s, par, extra = 0) {
  return Math.max(0, 2 + par + extra - s);
}

// Handicaps: r.hcps[p] is each player's playing handicap, r.si[h] each hole's stroke index.
// Neither is required: without a full stroke index the strokes can't go on particular holes.
export const hasHcp = (r) => !!r.hcps?.some((x) => x > 0);
export function siComplete(r) {
  const si = (r.si || []).filter((x) => x != null);
  return si.length === r.pars.length && new Set(si).size === si.length;
}

// Handicap strokes a player gets on a hole: the hardest holes (lowest stroke index among the
// holes being played) get one first, then round again past the number of holes.
export function received(r, p, h) {
  const hcp = r.hcps?.[p] || 0;
  if (!hcp || !siComplete(r)) return 0;
  const n = r.pars.length;
  const rank = r.si.filter((x) => x != null && x < r.si[h]).length;
  return Math.floor(hcp / n) + (rank < hcp % n ? 1 : 0);
}

// The highest score worth entering on a hole. In Stableford that's net double bogey (par + 2 +
// the player's handicap strokes there): it already scores 0 points, so players pick up.
export const MAX_STROKES = 15;
export function maxScore(r, p, h) {
  return r.format === 'stableford' ? r.pars[h] + 2 + received(r, p, h) : MAX_STROKES;
}

export function stats(r, p) {
  let strokes = 0, diff = 0, pts = 0, played = 0, net = 0;
  r.pars.forEach((par, h) => {
    const s = r.scores[p][h];
    if (s != null) {
      const extra = received(r, p, h);
      strokes += s; diff += s - par; net += s - extra - par; pts += stablefordPoints(s, par, extra); played++;
    }
  });
  // Without a full stroke index, the handicap comes off the total instead, in step with the holes
  // played (all of it once the round is done). Stableford points then stay gross.
  if (hasHcp(r) && !siComplete(r)) net = diff - Math.round(((r.hcps[p] || 0) * played) / r.pars.length);
  // netDiff: to par after handicap strokes on the holes played so far.
  return { strokes, diff, pts, played, netDiff: net, netStrokes: strokes - (diff - net) };
}

export function label(s, par) {
  if (s === 1) return 'Hole in one';
  const d = s - par;
  const names = { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', '0': 'Par', '1': 'Bogey', '2': 'Double bogey', '3': 'Triple bogey' };
  if (names[d]) return names[d];
  return d < -3 ? 'Unreal' : '+' + d;
}

export function totalText(r, p) {
  const st = stats(r, p);
  if (!st.played) return r.format === 'stableford' ? pts(0) : '–';
  // Stableford still shows the strokes, so you know your actual score too.
  if (r.format === 'stableford') return pts(st.pts) + ' · ' + st.strokes + ' strokes (' + toPar(st.diff) + ')';
  if (hasHcp(r)) return 'net ' + toPar(st.netDiff) + ' (gross ' + st.strokes + ')';
  return st.strokes + ' (' + toPar(st.diff) + ')';
}

export function holeDone(r, h) {
  return r.scores.every((row) => row[h] != null);
}

// The hole to show when a round is opened, so a phone that was put away catches up with
// whoever kept scoring: the furthest hole anyone has a score on, or the one after it once
// everyone has a score there. Never earlier than the hole this phone was already on.
export function catchUpHole(r) {
  let far = -1;
  r.scores.forEach((row) => row.forEach((s, h) => { if (s != null && h > far) far = h; }));
  const next = far >= 0 && holeDone(r, far) ? far + 1 : far;
  return Math.max(r.hole || 0, Math.min(Math.max(next, 0), r.pars.length - 1));
}

export function leaderboard(r) {
  const stab = r.format === 'stableford';
  const rows = r.players.map((name, p) => ({ name, p, st: stats(r, p) }));
  const net = hasHcp(r);
  rows.sort((a, b) => (stab ? b.st.pts - a.st.pts : net ? a.st.netDiff - b.st.netDiff : a.st.diff - b.st.diff));
  return rows;
}

export function shareText(r) {
  const stab = r.format === 'stableford';
  const net = hasHcp(r);
  const lines = ['Fore Birdies: ' + r.course + ' (' + (stab ? 'Stableford' : 'stroke play') + (net ? ', with handicaps' : '') + ')'];
  leaderboard(r).forEach((x, i) => {
    const hcp = net ? ' [' + (r.hcps[x.p] || 0) + ']' : '';
    lines.push((i + 1) + '. ' + x.name + hcp + ': ' + (stab ? pts(x.st.pts)
      : net ? 'net ' + toPar(x.st.netDiff) + ', gross ' + x.st.strokes
        : x.st.strokes + ' (' + toPar(x.st.diff) + ')'));
  });
  return lines.join('\n');
}

export function fmtDate(t) {
  try { return new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }); } catch (e) { return ''; }
}
