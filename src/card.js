import { leaderboard, stats, toPar, hasHcp, fmtDate, received, stablefordPoints } from './scoring.js';
import { roundHighlights } from './stats.js';

// The scorecard picture you share after a round: the course, the total, and each hole with the
// usual golf marks (circle for a birdie, two for an eagle or better, square for a bogey, two for
// a double or worse). "mine" is one player's card; "all" is every player, best first.

const W = 1080;
const PAD = 64;
const GREEN = '#1F5D3A', DARK = '#143D26', YELLOW = '#F2C230', WHITE = '#FFFFFF';
const BG = '#FFFFFF';
// Two looks: white with the logo behind, or your own photo from the round darkened, with white text.
const LOOKS = {
  light: { INK: '#1C2A21', SOFT: '#5B6B60', LINE: '#DCE4DD', ACC: GREEN, CIRC: GREEN, HIL: GREEN, BADGE: '#E3EEE6',
    TILE: 'rgba(243,246,241,0.92)', TRACK: '#E3EEE6', BARS: { eagle: YELLOW, birdie: YELLOW, par: GREEN, bogey: 'rgba(31,93,58,0.6)', double: '#B5452A' } },
  photo: { INK: WHITE, SOFT: 'rgba(255,255,255,0.82)', LINE: 'rgba(255,255,255,0.35)', ACC: WHITE, CIRC: YELLOW, HIL: YELLOW, BADGE: 'rgba(255,255,255,0.2)',
    TILE: 'rgba(255,255,255,0.12)', TRACK: 'rgba(255,255,255,0.18)', BARS: { eagle: YELLOW, birdie: YELLOW, par: WHITE, bogey: 'rgba(255,255,255,0.6)', double: '#F08A6C' } },
};
let INK, SOFT, LINE, ACC, CIRC, HIL, BADGE, TILE, TRACK, BARS;
function look(name) { ({ INK, SOFT, LINE, ACC, CIRC, HIL, BADGE, TILE, TRACK, BARS } = LOOKS[name]); }
look('light');
const HEAD = "'Fredoka', system-ui, -apple-system, sans-serif";
const BODY = "'Nunito', system-ui, -apple-system, sans-serif";

// The mark a score gets, from strokes against par.
export function mark(s, par) {
  if (s == null) return 'none';
  const d = s - par;
  if (d <= -2) return 'circle2';
  if (d === -1) return 'circle';
  if (d === 0) return 'par';
  if (d === 1) return 'square';
  return 'square2';
}

// The big number on a player's card, and the small one beside it.
export function headline(r, p) {
  const st = stats(r, p);
  if (r.format === 'stableford') return { big: String(st.pts), unit: st.pts === 1 ? 'pt' : 'pts', small: st.strokes + ' strokes' };
  if (hasHcp(r)) return { big: String(st.strokes), unit: '', small: 'net ' + toPar(st.netDiff) };
  return { big: String(st.strokes), unit: '', small: st.played ? toPar(st.diff) : '' };
}

// The holes in rows of nine, each with its own total (strokes, or points in Stableford).
export function nines(r, p) {
  const stab = r.format === 'stableford';
  const rows = [];
  for (let from = 0; from < r.pars.length; from += 9) {
    const to = Math.min(from + 9, r.pars.length);
    let total = 0;
    const holes = [];
    for (let h = from; h < to; h++) {
      const s = r.scores[p][h];
      holes.push({ n: h + 1, s, par: r.pars[h] });
      if (s != null) total += stab ? stablefordPoints(s, r.pars[h], received(r, p, h)) : s;
    }
    rows.push({ holes, total });
  }
  return rows;
}

// White, with the flag and bird large and faint behind the scores.
function background(ctx, h) {
  ctx.fillStyle = BG; ctx.fillRect(0, 0, W, h);
  ctx.fillStyle = GREEN; ctx.fillRect(0, 0, W, 12);
  const size = Math.min(W * 0.95, h * 0.9);
  ctx.save(); ctx.globalAlpha = 0.06;
  logo(ctx, W / 2, h / 2 + 30, size, { pole: GREEN, flag: GREEN, bird: GREEN, eye: BG, shadow: GREEN });
  ctx.restore();
}

// The flag and bird from the app icon (same shapes as the loading screen), centred on cx, cy
// and size tall.
function logo(ctx, cx, cy, size, c) {
  const k = size / 186;
  ctx.save(); ctx.translate(cx, cy); ctx.scale(k, k); ctx.translate(-154, -155);
  if (c.shadow) { ctx.fillStyle = c.shadow; ctx.beginPath(); ctx.ellipse(128, 238, 46, 10, 0, 0, Math.PI * 2); ctx.fill(); }
  ctx.strokeStyle = c.pole; ctx.lineWidth = 12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(128, 236); ctx.lineTo(128, 104); ctx.stroke();
  ctx.fillStyle = c.flag; ctx.fill(new Path2D('M132 108 L214 130 L132 154 Z'));
  ctx.fillStyle = c.bird;
  ctx.fill(new Path2D('M112 88 L94 78 L100 96 Z'));
  ctx.beginPath(); ctx.ellipse(124, 88, 22, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(146, 74, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = c.flag; ctx.fill(new Path2D('M156 70 L170 75 L156 80 Z'));
  ctx.fillStyle = c.eye; ctx.beginPath(); ctx.arc(149, 72, 3, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

// The app icon: the white flag and bird on a green tile.
// Your photo filling the card, darkened so white text reads on it, a little more at the top and
// bottom where the words are.
function photoBackground(ctx, h, photo) {
  const k = Math.max(W / photo.width, h / photo.height);
  const pw = photo.width * k, ph = photo.height * k;
  ctx.drawImage(photo, (W - pw) / 2, (h - ph) / 2, pw, ph);
  ctx.fillStyle = 'rgba(10,30,18,0.5)'; ctx.fillRect(0, 0, W, h);
  const g = ctx.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(0,0,0,0.35)'); g.addColorStop(0.3, 'rgba(0,0,0,0)'); g.addColorStop(0.75, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.45)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, h);
}

function icon(ctx, x, y, size) {
  ctx.fillStyle = GREEN; rr(ctx, x, y, size, size, size * 0.22); ctx.fill();
  logo(ctx, x + size / 2 - size * 0.04, y + size / 2, size * 0.74, { pole: WHITE, flag: YELLOW, bird: WHITE, eye: DARK });
}

function fit(ctx, text, max) {
  if (ctx.measureText(text).width <= max) return text;
  let t = text;
  while (t.length > 1 && ctx.measureText(t + '…').width > max) t = t.slice(0, -1);
  return t.trimEnd() + '…';
}

function rr(ctx, x, y, w, h, rad) {
  ctx.beginPath(); ctx.roundRect(x, y, w, h, rad);
}

// One hole: its number above, the score in its mark below.
function hole(ctx, x, y, cell, { n, s, par }) {
  const c = x + cell / 2;
  ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = SOFT; ctx.font = '700 ' + Math.round(cell * 0.3) + 'px ' + BODY;
  ctx.fillText(String(n), c, y + cell * 0.3);
  const top = y + cell * 0.42, size = cell * 0.78, cy = top + size / 2;
  const m = mark(s, par);
  ctx.strokeStyle = INK; ctx.lineWidth = Math.max(2, cell * 0.035);
  const sq = (inset) => { rr(ctx, c - size / 2 + inset, top + inset, size - inset * 2, size - inset * 2, size * 0.2); ctx.stroke(); };
  const ci = (inset) => { ctx.beginPath(); ctx.arc(c, cy, size / 2 - inset, 0, Math.PI * 2); ctx.stroke(); };
  const gap = cell * 0.09;
  if (m === 'square') sq(0);
  if (m === 'square2') { sq(0); sq(gap); }
  if (m === 'circle') { ctx.strokeStyle = CIRC; ci(0); }
  if (m === 'circle2') { ctx.strokeStyle = CIRC; ci(0); ci(gap); }
  ctx.fillStyle = m === 'none' ? SOFT : m.startsWith('circle') ? CIRC : INK;
  ctx.font = '600 ' + Math.round(cell * (m === 'square2' || m === 'circle2' ? 0.4 : 0.46)) + 'px ' + HEAD;
  ctx.textBaseline = 'middle';
  ctx.fillText(s == null ? '–' : String(s), c, cy + 1);
  ctx.textBaseline = 'alphabetic';
}

// A player's holes, nine to a row, with the row's total at the end.
function holeRows(ctx, r, p, y, cell) {
  const rowsOf = nines(r, p);
  const totalW = W - PAD * 2 - cell * 9;
  rowsOf.forEach((row, i) => {
    const ry = y + i * (cell * 1.35);
    row.holes.forEach((h, j) => hole(ctx, PAD + j * cell, ry, cell, h));
    const tx = PAD + cell * 9;
    ctx.strokeStyle = LINE; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tx + 10, ry + cell * 0.1); ctx.lineTo(tx + 10, ry + cell * 1.2); ctx.stroke();
    ctx.textAlign = 'center'; ctx.fillStyle = ACC; ctx.textBaseline = 'middle';
    ctx.font = '600 ' + Math.round(cell * 0.5) + 'px ' + HEAD;
    ctx.fillText(String(row.total), tx + 10 + (totalW - 10) / 2, ry + cell * 0.81);
    ctx.textBaseline = 'alphabetic';
  });
  return rowsOf.length * cell * 1.35;
}

function header(ctx, r, top) {
  icon(ctx, PAD, top, 60);
  ctx.textAlign = 'left'; ctx.fillStyle = ACC; ctx.font = '600 34px ' + HEAD;
  ctx.fillText('Fore Birdies', PAD + 76, top + 42);
  ctx.textAlign = 'right'; ctx.fillStyle = SOFT; ctx.font = '700 26px ' + BODY;
  ctx.fillText(fmtDate(r.date), W - PAD, top + 44);
}

function courseLine(ctx, r, y, maxW) {
  const par = r.pars.reduce((a, b) => a + b, 0);
  // Long names get a smaller size before they get cut short.
  ctx.textAlign = 'left'; ctx.fillStyle = INK;
  let size = 58;
  do { ctx.font = '600 ' + size + 'px ' + HEAD; size -= 2; } while (size >= 42 && ctx.measureText(r.course || 'Golf').width > maxW);
  ctx.fillText(fit(ctx, r.course || 'Golf', maxW), PAD, y);
  ctx.fillStyle = SOFT; ctx.font = '800 26px ' + BODY;
  const bits = [r.pars.length + ' holes', 'Par ' + par, r.format === 'stableford' ? 'Stableford' : 'Stroke play'];
  if (hasHcp(r)) bits.push('With handicaps');
  ctx.fillText(bits.join('  ·  ').toUpperCase(), PAD, y + 46);
}

function bigTotal(ctx, r, p, x, y) {
  const t = headline(r, p);
  ctx.textAlign = 'right'; ctx.fillStyle = ACC;
  ctx.font = '600 124px ' + HEAD;
  const unitW = t.unit ? (ctx.font = '700 34px ' + BODY, ctx.measureText(t.unit).width + 10) : 0;
  ctx.font = '600 124px ' + HEAD;
  ctx.fillText(t.big, x - unitW, y);
  if (t.unit) { ctx.font = '700 34px ' + BODY; ctx.fillStyle = SOFT; ctx.fillText(t.unit, x, y); }
  if (t.small) { ctx.font = '700 28px ' + BODY; ctx.fillStyle = SOFT; ctx.fillText(t.small, x, y + 44); }
}

function footer(ctx, h) {
  ctx.textAlign = 'center'; ctx.fillStyle = SOFT; ctx.font = '700 24px ' + BODY;
  ctx.fillText('Scored with Fore Birdies  ·  fore-birdies.vercel.app', W / 2, h - 40);
}

function key(ctx, y) {
  const items = [['circle', 'Birdie'], ['circle2', 'Eagle'], ['square', 'Bogey'], ['square2', 'Double+']];
  const s = 26;
  ctx.font = '700 22px ' + BODY;
  const widths = items.map(([, t]) => s + 10 + ctx.measureText(t).width);
  let x = W / 2 - (widths.reduce((a, b) => a + b, 0) + 34 * (items.length - 1)) / 2;
  items.forEach(([m, t], i) => {
    const cy = y - 8;
    ctx.lineWidth = 2.5;
    if (m.startsWith('circle')) {
      ctx.strokeStyle = CIRC; ctx.beginPath(); ctx.arc(x + s / 2, cy, s / 2, 0, Math.PI * 2); ctx.stroke();
      if (m === 'circle2') { ctx.beginPath(); ctx.arc(x + s / 2, cy, s / 2 - 5, 0, Math.PI * 2); ctx.stroke(); }
    } else {
      ctx.strokeStyle = INK; rr(ctx, x, cy - s / 2, s, s, 5); ctx.stroke();
      if (m === 'square2') { rr(ctx, x + 5, cy - s / 2 + 5, s - 10, s - 10, 3); ctx.stroke(); }
    }
    ctx.textAlign = 'left'; ctx.fillStyle = SOFT; ctx.textBaseline = 'middle';
    ctx.fillText(t, x + s + 10, cy + 1); ctx.textBaseline = 'alphabetic';
    x += widths[i] + 34;
  });
}

// Under your holes on "Just mine": how the holes went, then par 3/4/5 averages and the best hole.
export function statLines(r, p) {
  const x = roundHighlights(r, p);
  if (!x.holes) return null;
  const k = x.kinds;
  const n = (c, one, many) => c + ' ' + (c === 1 ? one : many);
  const counts = [k.eagle ? n(k.eagle, 'Eagle+', 'Eagles+') : null, n(k.birdie, 'Birdie', 'Birdies'), n(k.par, 'Par', 'Pars'),
    n(k.bogey, 'Bogey', 'Bogeys'), n(k.double, 'Double+', 'Doubles+')].filter(Boolean);
  const avgs = Object.entries(x.byPar).map(([par, a]) => 'Par ' + par + 's ' + (Math.round(a * 10) / 10).toFixed(1));
  if (x.best && x.best.d <= 0) avgs.push('Best hole ' + x.best.hole);
  return [counts.join('   ·   '), avgs.join('   ·   ')];
}

function statStrip(ctx, r, p, y, line = true) {
  const lines = statLines(r, p);
  if (!lines) return;
  if (line) { ctx.strokeStyle = LINE; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke(); }
  ctx.textAlign = 'center';
  ctx.fillStyle = INK; ctx.font = '800 28px ' + BODY;
  ctx.fillText(fit(ctx, lines[0], W - PAD * 2), W / 2, y + 52);
  ctx.fillStyle = SOFT; ctx.font = '700 24px ' + BODY;
  ctx.fillText(fit(ctx, lines[1], W - PAD * 2), W / 2, y + 94);
}

// The Round stats section from the round-finished screen, drawn under your holes on "Just mine":
// best hole and the two nines as tiles, how the holes went as bars, par 3/4/5 averages as tiles.
const TILE_H = 160, GAP = 22, BAR_ROW = 52;
const HOLE_NAMES = { '-3': 'Albatross', '-2': 'Eagle', '-1': 'Birdie', 0: 'Par', 1: 'Bogey', 2: 'Double bogey' };
const KIND_LABELS = { eagle: 'Eagle +', birdie: 'Birdie', par: 'Par', bogey: 'Bogey', double: 'Double +' };
const oneDp = (x) => (Math.round(x * 10) / 10).toFixed(1);

function statsLayout(r, p) {
  const x = roundHighlights(r, p);
  if (!x.holes) return null;
  const top = [];
  if (x.best) top.push(['Best hole', String(x.best.hole), x.best.s === 1 ? 'Hole in one' : HOLE_NAMES[x.best.d] || toPar(x.best.d)]);
  if (x.front) top.push(['Front 9', String(x.front.strokes), toPar(x.front.diff)]);
  if (x.back) top.push(['Back 9', String(x.back.strokes), toPar(x.back.diff)]);
  const kinds = ['eagle', 'birdie', 'par', 'bogey', 'double'].filter((k) => k !== 'eagle' || x.kinds.eagle);
  const vsPar = (d) => (Math.round(d * 10) === 0 ? 'Level par' : (d > 0 ? '+' : '−') + oneDp(Math.abs(d)) + ' average');
  const pars = Object.entries(x.byPar).map(([par, a]) => ['Par ' + par + 's', oneDp(a), vsPar(a - par)]);
  const height = TILE_H + GAP + 70 + kinds.length * BAR_ROW + 20 + GAP + (pars.length ? TILE_H + GAP : 0);
  return { x, top, kinds, pars, height };
}

function tiles(ctx, list, y) {
  const w = (W - PAD * 2 - GAP * (list.length - 1)) / list.length;
  list.forEach(([label, big, small], i) => {
    const x = PAD + i * (w + GAP);
    ctx.fillStyle = TILE; rr(ctx, x, y, w, TILE_H, 28); ctx.fill();
    ctx.strokeStyle = LINE; ctx.lineWidth = 2; rr(ctx, x, y, w, TILE_H, 28); ctx.stroke();
    ctx.textAlign = 'center';
    ctx.fillStyle = SOFT; ctx.font = '800 24px ' + BODY; ctx.fillText(label, x + w / 2, y + 42);
    ctx.fillStyle = INK; ctx.font = '600 54px ' + HEAD; ctx.fillText(big, x + w / 2, y + 102);
    ctx.fillStyle = SOFT; ctx.font = '700 22px ' + BODY; ctx.fillText(small, x + w / 2, y + 136);
  });
}

function fullStats(ctx, r, p, y) {
  const L = statsLayout(r, p);
  if (!L) return;
  tiles(ctx, L.top, y);
  let by = y + TILE_H + GAP;
  const boxH = 70 + L.kinds.length * BAR_ROW + 20;
  ctx.fillStyle = TILE; rr(ctx, PAD, by, W - PAD * 2, boxH, 28); ctx.fill();
  ctx.strokeStyle = LINE; ctx.lineWidth = 2; rr(ctx, PAD, by, W - PAD * 2, boxH, 28); ctx.stroke();
  ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = '600 32px ' + HEAD;
  ctx.fillText('How the holes went', PAD + 30, by + 52);
  const trackX = PAD + 200, trackW = W - PAD * 2 - 200 - 90;
  L.kinds.forEach((k, i) => {
    const ry = by + 70 + i * BAR_ROW + BAR_ROW / 2;
    const n = L.x.kinds[k];
    ctx.textAlign = 'left'; ctx.fillStyle = INK; ctx.font = '800 26px ' + BODY; ctx.textBaseline = 'middle';
    ctx.fillText(KIND_LABELS[k], PAD + 30, ry);
    ctx.fillStyle = TRACK; rr(ctx, trackX, ry - 10, trackW, 20, 10); ctx.fill();
    if (n) { ctx.fillStyle = BARS[k]; rr(ctx, trackX, ry - 10, Math.max(20, trackW * (n / L.x.holes)), 20, 10); ctx.fill(); }
    ctx.textAlign = 'right'; ctx.fillStyle = SOFT; ctx.fillText(String(n), W - PAD - 30, ry);
    ctx.textBaseline = 'alphabetic';
  });
  by += boxH + GAP;
  if (L.pars.length) tiles(ctx, L.pars, by);
}

// Draws the card on a canvas and returns it. who: 'mine' (with p) or 'all'.
export function drawCard(canvas, r, who, p, photo = null) {
  const ctx = canvas.getContext('2d');
  const cell = 96;
  const rowsH = Math.ceil(r.pars.length / 9) * cell * 1.35;
  const board = leaderboard(r);
  const single = who === 'mine';
  const statsH = single ? statsLayout(r, p)?.height || 0 : 0;
  const stripH = 104;
  const h = single ? 300 + 40 + rowsH + 24 + statsH + 150 : 330 + board.length * (110 + rowsH + stripH + 30) + 150;
  canvas.width = W; canvas.height = Math.round(h);
  look(photo ? 'photo' : 'light');
  if (photo) photoBackground(ctx, h, photo); else background(ctx, h);
  header(ctx, r, 36);

  if (single) {
    ctx.textAlign = 'left';
    courseLine(ctx, r, 200, W - PAD * 2 - 330);
    bigTotal(ctx, r, p, W - PAD, 230);
    ctx.textAlign = 'left'; ctx.fillStyle = HIL; ctx.font = '800 30px ' + BODY;
    const hcp = hasHcp(r) ? '   ·   Hcp ' + (r.hcps[p] || 0) : '';
    ctx.fillText(fit(ctx, (r.players[p] || '') + hcp, W - PAD * 2 - 330), PAD, 296);
    holeRows(ctx, r, p, 340, cell);
    fullStats(ctx, r, p, 340 + rowsH + 24);
  } else {
    courseLine(ctx, r, 200, W - PAD * 2);
    let y = 330;
    board.forEach((x, i) => {
      ctx.strokeStyle = LINE; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(PAD, y); ctx.lineTo(W - PAD, y); ctx.stroke();
      const t = headline(r, x.p);
      // Rank badge, gold for the winner.
      ctx.fillStyle = i === 0 ? YELLOW : BADGE;
      ctx.beginPath(); ctx.arc(PAD + 26, y + 58, 26, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = i === 0 ? '#1C2A21' : ACC; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.font = '600 30px ' + HEAD; ctx.fillText(String(i + 1), PAD + 26, y + 60); ctx.textBaseline = 'alphabetic';
      ctx.textAlign = 'right'; ctx.font = '600 56px ' + HEAD;
      const unit = t.unit ? ' ' + t.unit : '';
      ctx.font = '700 26px ' + BODY; const uw = unit ? ctx.measureText(unit).width : 0;
      ctx.fillStyle = SOFT; if (unit) ctx.fillText(unit, W - PAD, y + 78);
      ctx.fillStyle = ACC; ctx.font = '600 56px ' + HEAD; ctx.fillText(t.big, W - PAD - uw, y + 78);
      const bigW = ctx.measureText(t.big).width + uw;
      ctx.textAlign = 'left'; ctx.font = '600 40px ' + HEAD; ctx.fillStyle = INK;
      const hcp = hasHcp(r) ? ' ' + (r.hcps[x.p] || 0) : '';
      const nameMax = W - PAD * 2 - 70 - bigW - 200;
      ctx.fillText(fit(ctx, x.name, nameMax), PAD + 70, y + 72);
      const nameW = ctx.measureText(fit(ctx, x.name, nameMax)).width;
      ctx.font = '700 24px ' + BODY; ctx.fillStyle = SOFT;
      ctx.fillText((hcp ? 'Hcp' + hcp + '  ·  ' : '') + t.small, PAD + 70 + nameW + 16, y + 70);
      holeRows(ctx, r, x.p, y + 108, cell);
      statStrip(ctx, r, x.p, y + 108 + rowsH - 12, false);
      y += 110 + rowsH + stripH + 30;
    });
  }
  key(ctx, h - 104);
  footer(ctx, h);
  look('light');
  return canvas;
}

// The card as a PNG file, ready for the share sheet.
export async function cardFile(r, who, p, photo = null) {
  try { await Promise.all(['600 40px Fredoka', '700 20px Nunito', '800 20px Nunito'].map((f) => document.fonts.load(f))); } catch (e) { /* system font then */ }
  const canvas = drawCard(document.createElement('canvas'), r, who, p, photo);
  const blob = await new Promise((res) => canvas.toBlob(res, 'image/png'));
  const name = ('fore-birdies-' + (r.course || 'round')).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/-+$/, '') + '.png';
  return new File([blob], name, { type: 'image/png' });
}

// A photo picked from the phone, ready to draw. null if it can't be read.
export async function loadPhoto(file) {
  try {
    if (globalThis.createImageBitmap) return await createImageBitmap(file);
  } catch (e) { /* try the slower way */ }
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    await new Promise((res, rej) => { img.onload = res; img.onerror = rej; img.src = url; });
    return img;
  } catch (e) { return null; } finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
}
