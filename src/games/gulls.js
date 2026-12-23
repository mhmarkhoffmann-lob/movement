// Möwenjagd: ein ausgestreckter Arm zielt, eine Boxbewegung wirft den Wasserballon.
import { HEROES } from '../characters.js';
import { clamp, damp } from '../kit.js';
import { H, KINDS, W, ROUND_MS, multiplier, newRound, throwAt, tick } from './gulls-rules.js';
import { drawBalloon, drawBeach, drawCrosshair, drawFeathers, drawForeground, drawFries, drawImpact, drawPoints, drawSpray, drawTarget } from './gulls-art.js';

const FLIGHT = 0.25, BACK = ['seal', 'surfer', 'far', 'mid'];
const OWN = ['score', 'streak', 'bestStreak', 'throws', 'hits'];

// Sucht den Eintrag, der zum Zeitpunkt t gültig war.
export function at(list, t) { let best = list[0]; for (const e of list) { if (e.t <= t) best = e; else break; } return best; }

// Welche Hand zielt: die, die weiter oben ist. Gewechselt wird erst bei klarem Unterschied.
export function aimHand(now, l, r) {
  if (now === 'l') return r.y < l.y - 0.5 ? 'r' : 'l';
  if (now === 'r') return l.y < r.y - 0.5 ? 'l' : 'r';
  return l.y < r.y ? 'l' : 'r';
}
export function aimPoint(side, rel) {
  // Schulter ist die Mitte, mit bequemen Armbewegungen kommt man in jede Ecke
  return { x: clamp(W / 2 + (rel.x - (side === 'l' ? -0.42 : 0.42)) * W * 0.66, 30, W - 30), y: clamp(H * 0.52 + (rel.y - 0.02) * H * 0.62, 40, H - 60) };
}

export default class GullGame {
  static id = 'gulls'; static title = 'Möwenjagd'; static song = 'gulls'; static shared = true;
  static how = [['aim2', 'Ein Arm nach vorne zielt'], ['punch', 'Der andere boxt und wirft'], ['ball', 'Nicht den Ball treffen']];
  constructor(app) {
    this.app = app; this.over = false; this.t = 0; this.fx = []; this.past = [];
    this.s = newRound(Math.random);
    this.pl = Array.from({ length: app.count }, (_, i) => ({ i, m: app.tracker.players[i], side: null, x: W * (app.count === 2 ? 0.35 + i * 0.3 : 0.5), y: H * 0.55, trail: [], kick: 0, wait: 0, exact: 0, seen: false, score: 0, streak: 0, bestStreak: 0, throws: 0, hits: 0 }));
    this.pace = app.easy ? 0.72 : 1; // leicht: alles fliegt langsamer, die Runde dauert dafür länger
  }

  update(dt, playing) {
    const t = (this.t += dt), S = this.app.sound, ui = this.app.ui, lag = this.app.lag;
    if (playing) this.s = tick(this.s, dt * 1000 * this.pace, Math.random);
    this.past.push({ t, targets: this.s.targets }); while (this.past.length > 2 && this.past[0].t < t - 0.8) this.past.shift();
    for (const p of this.pl) {
      const l = p.m.hand.l.rel, r = p.m.hand.r.rel, mouse = this.app.tracker.keyboard && this.app.mouse && p.i === 0;
      p.seen = p.m.present && (mouse || Math.min(l.y, r.y) < 0.62);
      if (p.seen) {
        let a;
        if (mouse) a = this.app.mouse;
        else if (this.app.tracker.keyboard) a = { x: W / 2 + p.m.offset * 700, y: H * (0.5 + (p.m.duck ? 0.25 : 0) - p.m.effort * 0.3) };
        else { p.side = aimHand(p.side, l, r); a = aimPoint(p.side, p.m.hand[p.side].rel); }
        const far = Math.hypot(a.x - p.x, a.y - p.y), k = clamp(5 + far * 0.04, 5, 18); // ruhig beim Zielen, schnell beim Schwenken
        p.x = damp(p.x, a.x, k, dt); p.y = damp(p.y, a.y, k, dt);
      }
      p.trail.push({ t, x: p.x, y: p.y }); while (p.trail.length > 2 && p.trail[0].t < t - 0.9) p.trail.shift();
      p.kick = Math.max(0, p.kick - dt * 4); p.wait -= dt;
      for (const e of p.m.take()) if (playing && e.type === 'punch' && p.seen && p.wait <= 0) this.shoot(p, e, t, lag);
      ui.score(p.i, p.score); ui.cue(p.i, !playing ? '' : !p.m.present ? 'lost' : !p.seen ? 'aim2' : t - (p.last ?? t0(this)) > 7 ? 'punch' : '');
    }
    this.fx = this.fx.filter((e) => t - e.t0 < 1.2);
    ui.clock(Math.ceil(this.s.timeLeft / 1000 / this.pace));
    if (this.s.over && playing) { this.end = (this.end || 0) + dt; if (this.end > 0.8) this.over = true; }
  }

  shoot(p, e, t, lag) {
    // Gezählt wird, was das Kind beim Schlag gesehen hat: Bild kommt verspätet an, der Schlag wird etwas verspätet erkannt.
    const same = e.hand === p.side, aim = at(p.trail, t - (same ? 0.2 : 0.06)), then = new Map(at(this.past, t - lag - 0.05).targets.map((x) => [x.id, x]));
    const view = { ...this.s, cans: 6, reloadLeft: 0, targets: this.s.targets.map((x) => { const o = then.get(x.id); return o && x.dazed < 0 ? { ...x, x: o.x, y: o.y } : x; }) };
    for (const k of OWN) view[k] = p[k];
    const { state, result } = throwAt(view, aim.x, aim.y, this.app.easy ? 92 : 58);
    if (!['hit', 'miss', 'penalty'].includes(result.outcome)) return;
    for (const k of OWN) p[k] = state[k];
    const hit = new Set(result.struck.map((x) => x.id));
    this.s = { ...this.s, timeLeft: state.timeLeft, targets: this.s.targets.map((x) => (hit.has(x.id) ? { ...x, dazed: 0 } : x)) };
    let pts = result.points, exact = false;
    if (result.outcome === 'hit') {
      const o = result.struck[0]; exact = Math.hypot(o.x - aim.x, o.y - aim.y) < Math.max(26, KINDS[o.kind].r * 0.45);
      if (exact) { const plus = Math.max(10, Math.round(pts / 2 / 5) * 5); pts += plus; p.score += plus; p.exact++; }
    }
    p.wait = 0.28; p.kick = 1; p.last = t;
    this.effects(result, p, aim, pts, exact, t); const S = this.app.sound, kinds = result.struck.map((x) => x.kind);
    S.play('swing'); if (kinds.length) S.play(kinds.includes('ball') ? 'hit' : kinds.includes('gold') ? 'turbo' : ['near', 'mid', 'far'].includes(kinds[0]) ? 'gull' : kinds[0] === 'crab' ? 'pin' : 'splash', 0.5);
    if (exact) S.play('coin', 4);
  }

  effects(r, p, a, pts, exact, now) {
    const t0 = now + FLIGHT, from = this.pl.length === 2 ? W * (p.i ? 0.75 : 0.25) : W / 2, c = HEROES[p.i].color, add = (o) => this.fx.push({ x: a.x, y: a.y, t0, ...o });
    add({ kind: 'balloon', t0: now, from, c }); add({ kind: 'splash', y: a.y });
    if (r.struck.length) add({ kind: 'impact' });
    for (const o of r.struck) {
      if (o.kind === 'ball') continue;
      const q = { x: o.x, y: o.y };
      if (o.kind === 'crab') add({ kind: 'sand', ...q, y: o.y + 20 });
      else if (o.kind === 'seal' || o.kind === 'surfer') add({ kind: 'splash', ...q, y: o.y + KINDS[o.kind].r * 0.7 });
      else { add({ kind: 'feathers', ...q, gold: o.kind === 'gold' }); add({ kind: 'fries', ...q }); }
    }
    const m = multiplier(p.streak);
    if (r.outcome === 'hit') add({ kind: 'points', y: a.y - 60, text: `${exact ? 'Volltreffer ' : ''}+${pts}${m > 1 ? ` Serie ×${String(m).replace('.', ',')}` : ''}` });
    else if (r.outcome === 'penalty') add({ kind: 'points', y: a.y - 60, text: `${pts}`, bad: true });
  }

  paint(g) {
    const t = this.t, ms = t * 1000;
    drawBeach(g, ms);
    for (const k of BACK) for (const o of this.s.targets) if (o.kind === k) drawTarget(g, o);
    drawForeground(g);
    for (const o of this.s.targets) if (!BACK.includes(o.kind)) drawTarget(g, o);
    for (const e of this.fx) {
      const a = t - e.t0; if (a < 0) continue;
      if (e.kind === 'balloon') { if (a > FLIGHT) continue; const p = a / FLIGHT, y0 = H + 30; drawBalloon(g, e.from + (e.x - e.from) * p, y0 + (e.y - y0) * p - Math.sin(p * Math.PI) * 80, 2.4 - p * 1.4, p * 5, e.c); }
      else if (e.kind === 'impact') drawImpact(g, e.x, e.y, a / 0.26);
      else if (e.kind === 'feathers') drawFeathers(g, e.x, e.y, a / 0.7, !!e.gold);
      else if (e.kind === 'fries') drawFries(g, e.x, e.y, a / 1);
      else if (e.kind === 'points') drawPoints(g, clamp(e.x, 260, W - 260), Math.max(210, e.y), a / 1.1, e.text, !!e.bad);
      else drawSpray(g, e.x, e.y, a / 0.8, e.kind);
    }
    for (const p of this.pl) if (p.seen) drawCrosshair(g, p.x, p.y, HEROES[p.i].color, p.kick);
  }

  result() {
    const [a, b] = this.pl, w = b ? (a.score === b.score ? -1 : a.score > b.score ? 0 : 1) : 0;
    return { title: !b ? 'Zeit um!' : w < 0 ? 'Unentschieden!' : `${this.app.names[w]} gewinnt!`, winner: w, rows: this.pl.map((p) => ({ i: p.i, value: p.score, extra: `${p.hits} Treffer, ${p.exact} Volltreffer, ${p.throws ? Math.round((p.hits / p.throws) * 100) : 0} % Quote` })) };
  }
  dispose() {}
}
const t0 = (g) => (g.began ??= g.t);
export { ROUND_MS };
