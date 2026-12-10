// Tennis scoring. One instance lives on the host (or in solo play) and is the only source of truth;
// guests just render the snapshot it sends.
import { COURT } from './physics.js';
const CALL = ['Love', 'Fifteen', 'Thirty', 'Forty'];
export const FORMATS = {
  short: { label: 'Quick match · first to 3 games', games: 3, tbAt: 99 },
  set: { label: 'Full set · 6 games, tiebreak at 6–6', games: 6, tbAt: 6 },
  tb: { label: 'Tiebreak · first to 7 points', games: 1, tbAt: 0 },
};

export class Match {
  constructor(format = 'short', firstServer = 0) {
    this.format = FORMATS[format] ? format : 'short';
    this.s = { pts: [0, 0], games: [0, 0], server: firstServer, tbFirst: firstServer, tb: FORMATS[this.format].tbAt === 0, serveNo: 1, winner: -1, n: 0, call: '' };
  }
  get state() { return this.s; }
  // in a tiebreak the serve changes after the first point, then every two
  serverNow() {
    const s = this.s; if (!s.tb) return s.server;
    const n = s.pts[0] + s.pts[1];
    return Math.floor((n + 1) / 2) % 2 === 0 ? s.tbFirst : 1 - s.tbFirst;
  }
  fault() {
    const s = this.s;
    if (s.serveNo === 1) { s.serveNo = 2; s.call = 'Fault'; s.n++; return false; }
    return true; // double fault: caller awards the point
  }
  point(w) {
    const s = this.s, l = 1 - w; s.serveNo = 1; s.n++;
    s.pts[w]++;
    const f = FORMATS[this.format];
    const need = s.tb ? 7 : 4;
    if (s.pts[w] >= need && s.pts[w] - s.pts[l] >= 2) {
      s.games[w]++; s.pts = [0, 0];
      const g = s.games;
      const done = s.tb || (g[w] >= f.games && (g[w] - g[l] >= 2 || f.tbAt >= 99 && g[w] >= f.games)) || (f.tbAt < 99 && g[w] === f.tbAt + 1 && g[l] === f.tbAt);
      if (s.tb) { s.tb = false; s.server = 1 - s.tbFirst; }
      else s.server = 1 - s.server;
      if (done) { s.winner = w; s.call = 'Game, set and match'; return; }
      if (f.tbAt < 99 && g[0] === f.tbAt && g[1] === f.tbAt) { s.tb = true; s.tbFirst = s.server; s.call = 'Game. Tiebreak'; return; }
      s.call = 'Game'; return;
    }
    s.call = this.scoreCall();
  }
  scoreCall() {
    const s = this.s, srv = this.serverNow(), [a, b] = [s.pts[srv], s.pts[1 - srv]];
    if (s.tb) return `${a} ${b}`;
    if (a >= 3 && b >= 3) return a === b ? 'Deuce' : 'Advantage';
    if (a === b) return CALL[a] + ' all';
    return CALL[a] + ' ' + CALL[b];
  }
}

// What the scoreboard shows for one player's points this game
export function pointLabel(s, i) {
  if (s.tb) return String(s.pts[i]);
  const [a, b] = [s.pts[i], s.pts[1 - i]];
  if (a >= 3 && b >= 3) return a > b ? 'AD' : (a === b ? '40' : '40');
  return ['0', '15', '30', '40'][Math.min(a, 3)];
}
// deuce court (server's right) when an even number of points has been played this game
export function serveSide(s) { return (s.pts[0] + s.pts[1]) % 2 === 0 ? 1 : -1; }
// where to stand. Player 0 faces -z (right is +x); player 1 faces +z (right is -x).
export function standSpot(player, serving, side) {
  const face = player === 0 ? 1 : -1;
  const right = face; // +x for player 0
  if (serving) return { x: right * side * 0.8, z: face * (COURT.halfLen + 0.35) };
  // the receiver stands diagonally opposite the server
  return { x: right * side * 2.6, z: face * (COURT.halfLen + 0.9) };
}
