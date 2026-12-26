// Möwenjagd: ein ausgestreckter Arm zielt, die freie Hand schwingt hoch (oder boxt) und wirft den Wasserballon.
import { HEROES } from '../characters.js';
import { clamp, damp, mix } from '../kit.js';
import { Goal, missingText, outcome, stageOf, unlockable } from '../stages.js';
import { H, KINDS, W, ROUND_MS, STAGES, STEPS, STOLEN, goalFor, gust, multiplier, newRound, strike, throwAt, tick } from './gulls-rules.js';
import { drawBalloon, drawCrosshair, drawFeathers, drawFlash, drawFries, drawImpact, drawPoints, drawSpray } from './gulls-art.js';
import { SHORES, drawFront, drawMood, drawPrey, drawShore, loadShore } from './gulls-shores.js';
import { BIG, drawBig, drawEvening, drawGlow, drawLights, moveBig, newBig } from './gulls-show.js';

const BIG_AT = 17, BIG_BONUS = 200, DOUBLE = 8; // Sekunden vor Schluss, Punkte für den Sieg, Sekunden mit doppelten Punkten
const FLIGHT = 0.25, BACK = ['seal', 'surfer', 'far', 'mid'];
const OWN = ['score', 'streak', 'bestStreak', 'throws', 'hits'];

// Sucht den Eintrag, der zum Zeitpunkt t gültig war.
export function at(list, t) { let best = list[0]; for (const e of list) { if (e.t <= t) best = e; else break; } return best; }

// Welche Hand zielt: die gestreckte. Danach bleibt sie es, auch wenn die freie Hand zum Schießen hochgeht oder oben bleibt.
// Gewechselt wird, wenn die Zielhand sinkt und die andere oben ist. Vor dem ersten Wurf darf auch die weiter gestreckte übernehmen.
export function aimHand(p, l, r, dt) {
  const far = (h) => (h.reach ?? 0) * 0.8 - h.rel.y, d = far(l) - far(r);
  if (!p.side) return d > 0 ? 'l' : 'r';
  const own = p.side === 'l' ? l : r, lead = p.side === 'l' ? -d : d;
  p.other = lead > 0.35 ? (p.other || 0) + dt : 0;
  if (p.other < (own.rel.y > 0.7 ? 0.35 : p.sure ? 1e9 : 0.8)) return p.side;
  p.other = 0; return p.side === 'l' ? 'r' : 'l';
}
// Welche Hand ist die freie? Jeder Schlag und jeder Schwung mit Rückweg ist eine Stimme für diese Hand, wenn die andere dabei
// ruhig oben bleibt. Spricht es klar gegen die bisherige Zuordnung, wird getauscht. Liefert true, wenn getauscht wurde.
export function vote(p, hand, other, t) {
  if (!(p.upT > 0.6) || other.speed > 1.3) return false;
  p.votes = clamp((p.votes || 0) * Math.exp((p.voteT - t || 0) / 6) + (hand === p.side ? -1 : 1), -2, 3); p.voteT = t;
  if (p.votes > 0.9) p.sure = true;
  if (p.votes > -1.5) return false;
  p.side = hand === 'l' ? 'r' : 'l'; p.sure = true; p.votes = 1; p.other = 0; return true;
}
// Entscheidet, ob ein Ereignis der Bewegungserkennung ein Wurf ist.
export function isThrow(p, e, t) {
  if (!['flick', 'return', 'punch'].includes(e.type)) return false;
  const free = e.hand !== p.side, other = p.m.hand[e.hand === 'l' ? 'r' : 'l'];
  if (!p.side || !p.m.hand[e.hand]) return e.type === 'punch';
  if (e.type === 'flick') { p.held = p.upT > 0.6; if (free) p.flung = t; return free; }
  if (e.type === 'return' && !p.held) return false; // das war nur das Heben des Arms
  if (e.type === 'punch' && t - (p.flung ?? -9) < 0.7) return false; // das Zurückholen der Hand ist kein zweiter Wurf
  const swapped = !e.soft && vote(p, e.hand, other, t); // schwache Rucke sind zu unsicher für eine Stimme
  if (e.type === 'return') return swapped;
  return free || swapped || (p.upT === 0 && !(e.soft && e.straight < 0.5)); // mit nur einer Hand oben darf auch die zielende boxen
}
export function aimPoint(side, rel) {
  // Schulter ist die Mitte, mit bequemen Armbewegungen kommt man in jede Ecke
  return { x: clamp(W / 2 + (rel.x - (side === 'l' ? -0.42 : 0.42)) * W * 0.76, 30, W - 30), y: clamp(H * 0.52 + (rel.y - 0.02) * H * 0.7, 40, H - 60) };
}

export default class GullGame {
  static id = 'gulls'; static title = 'Möwenjagd'; static song = 'gulls'; static shared = true;
  static how = [['aim2', 'Ein Arm nach vorne zielt'], ['fling', 'Freie Hand schnell hoch: Wurf!'], ['ball', 'Nicht den Ball treffen']];
  constructor(app, id) {
    this.n = stageOf(id); this.set = STAGES[this.n - 1]; this.song = `gulls${this.n}`; app.sound.heat = (this.n - 1) / 12; loadShore(this.n);
    this.app = app; this.over = false; this.t = 0; this.bigs = []; this.fx = []; this.past = [];
    this.s = newRound(Math.random, this.n); this.warm = 10; // Probewürfe: Die Uhr läuft erst, wenn jeder einmal geworfen hat, spätestens nach 10 Sekunden
    this.pl = Array.from({ length: app.count }, (_, i) => ({ i, m: app.tracker.players[i], side: null, x: W * (app.count === 2 ? 0.35 + i * 0.3 : 0.5), y: H * 0.55, trail: [], kick: 0, wait: 0, exact: 0, seen: false, score: 0, streak: 0, bestStreak: 0, throws: 0, hits: 0, level: new Goal(app, i, 'gulls', this.n, goalFor(this.n, app.count), STEPS) }));
    this.pl.forEach((p) => { p.rx = p.x; p.ry = p.y; });
    this.pace = app.easy ? 0.72 : 1; // leicht: alles fliegt langsamer, die Uhr läuft normal
  }

  update(dt, playing) {
    const t = (this.t += dt), S = this.app.sound, ui = this.app.ui, lag = this.app.lag;
    if (playing && !this.s.over) {
      const left = this.s.timeLeft - (this.warm > 0 ? 0 : dt * 1000); this.s = tick(this.s, dt * 1000 * this.pace, Math.random); this.s.timeLeft = Math.max(0, left); this.s.over = left <= 0;
      if (this.warm > 0) { this.warm -= dt; if (this.warm <= 0 || this.pl.every((p) => p.throws || !p.m.present)) this.begin(); }
    }
    if (playing && this.warm <= 0 && !this.s.over) for (const p of this.pl) p.level.update(p.score);
    if (this.s.stolen > (this.stolen || 0)) this.steal();
    // Endgegner: Seine Kraft richtet sich danach, wie oft die Kinder bisher getroffen haben. So ist er für jedes Alter zu schaffen.
    if (playing && !this.bigs.length && this.warm <= 0 && this.s.timeLeft < BIG_AT * 1000) { const hp = clamp(Math.round(this.pl.reduce((a, p) => a + p.hits, 0) * this.set.big), 3, 18); this.bigs = this.set.two ? [newBig(Math.ceil(hp / 2)), { ...newBig(Math.ceil(hp / 2)), x: W + 260, vx: -230, t: 2, twin: true }] : [newBig(hp)]; this.bigMax = this.bigs.reduce((a, b) => a + b.hp, 0); ui.banner(this.set.two ? 'Zwei Kapitäne!' : `${BIG.name}!`); ui.boss(BIG.name, 1); S.say(`Achtung, ${BIG.name} kommt!`); S.play('rumble'); S.play('level'); S.heat = 1; }
    for (const b of this.bigs) moveBig(b, dt * (this.app.easy ? 0.8 : 1.1) * (1 + (this.n - 1) * 0.05)); this.shake = Math.max(0, (this.shake || 0) - dt * 2.5);
    this.past.push({ t, targets: this.s.targets }); while (this.past.length > 2 && this.past[0].t < t - 0.8) this.past.shift();
    for (const p of this.pl) {
      const l = p.m.hand.l.rel, r = p.m.hand.r.rel, mouse = this.app.tracker.keyboard && this.app.mouse && p.i === 0;
      p.upT = Math.max(l.y, r.y) < 0.55 ? (p.upT || 0) + dt : 0; // beide Hände oben
      p.seen = p.m.present && (mouse || Math.min(l.y, r.y) < 0.62);
      if (p.seen) {
        let a;
        if (mouse) a = this.app.mouse;
        else if (this.app.tracker.keyboard) a = { x: W / 2 + p.m.offset * 700, y: H * (0.5 + (p.m.duck ? 0.25 : 0) - p.m.effort * 0.3) };
        else { p.side = aimHand(p, p.m.hand.l, p.m.hand.r, dt); a = aimPoint(p.side, p.m.hand[p.side].rel); }
        const far = Math.hypot(a.x - p.rx, a.y - p.ry); let k = clamp(3.5 + far * 0.035, 3.5, 18); // ruhig beim Zielen, schnell beim Schwenken
        // Während eines Schlags bleibt das Fadenkreuz fast stehen, sonst verreißt der Körper den Schuss
        const h = p.m.hand, fast = !mouse && p.side && (h[p.side === 'l' ? 'r' : 'l'].speed > 1.3 || (h[p.side].speed > 1.3 && Math.abs(h[p.side].push || 0) > h[p.side].speed * 0.5));
        p.hold = fast ? 0.18 : (p.hold || 0) - dt; if (p.hold > 0) k *= 0.12;
        p.rx = damp(p.rx, a.x, k, dt); p.ry = damp(p.ry, a.y, k, dt);
        // Zielhilfe: In der Nähe eines Ziels zieht es das Fadenkreuz sanft heran
        const n = this.nearest(this.s.targets, p.rx, p.ry, this.app.easy ? 190 : 110), pull = mouse || !n ? 0 : this.app.easy ? 0.7 : 0.45;
        p.x = damp(p.x, n ? mix(p.rx, n.x, pull) : p.rx, 14, dt); p.y = damp(p.y, n ? mix(p.ry, n.y, pull) : p.ry, 14, dt);
        // Automatik: Wer lang genug auf ein Ziel hält, schießt von selbst
        p.lock = n && !mouse && Math.hypot(n.x - p.x, n.y - p.y) < 90 ? (p.lock || 0) + dt : Math.max(0, (p.lock || 0) - dt * 2);
        if (playing && this.app.set.autofire && p.lock > 0.7 && p.wait <= 0) { p.lock = 0; this.shoot(p, { hand: null }, t, lag); }
      }
      p.trail.push({ t, x: p.x, y: p.y }); while (p.trail.length > 2 && p.trail[0].t < t - 0.9) p.trail.shift();
      p.kick = Math.max(0, p.kick - dt * 4); p.wait -= dt;
      for (const e of p.m.take()) if (playing && p.seen && isThrow(p, e, t) && p.wait <= 0) this.shoot(p, e, t, lag);
      p.twice = Math.max(0, (p.twice || 0) - dt); ui.badge(p.i, p.twice > 0 && playing ? 'Punkte ×2' : '', p.twice / DOUBLE, '#ffb02e'); ui.combo(p.i, p.streak, 'Serie');
      ui.score(p.i, p.score); ui.cue(p.i, !playing ? '' : !p.m.present ? 'lost' : !p.seen ? 'aim2' : (this.warm > 0 ? !p.throws : t - (p.last ?? t0(this)) > 6) ? 'fling' : '');
    }
    this.fx = this.fx.filter((e) => t - e.t0 < 1.2);
    ui.clock(Math.ceil(this.s.timeLeft / 1000));
    if (this.s.over && playing) { this.end = (this.end || 0) + dt; if (this.end > 0.8) this.over = true; }
  }

  begin() {
    if (!this.pl.some((p) => p.throws) && this.warm > 0) return;
    this.warm = 0; for (const p of this.pl) { for (const k of OWN) p[k] = 0; p.exact = 0; p.score = 0; } this.stolen = this.s.stolen;
    this.app.ui.banner('Los!'); this.app.sound.play('go');
  }

  // Ein Dieb ist durchgekommen: Alle verlieren gleich viel
  steal() {
    this.stolen = this.s.stolen; if (this.warm > 0) return; this.app.sound.play('squeak', 0); this.shake = Math.max(this.shake || 0, 0.4);
    for (const p of this.pl) { const minus = Math.min(STOLEN, p.score); p.score -= minus; p.streak = 0; this.app.ui.pop(p.i, `Pommes geklaut! ${minus ? `-${minus}` : ''}`, '#ff8a7a'); }
  }
  nearest(list, x, y, max) {
    let best = null, d = max;
    for (const o of list) { if (o.dazed >= 0 || o.kind === 'ball') continue; const q = Math.hypot(o.x - x, o.y - y) - KINDS[o.kind].r * o.size * 0.5; if (q < d) { d = q; best = o; } }
    return best;
  }

  shoot(p, e, t, lag) {
    // Gezählt wird, was das Kind beim Schlag gesehen hat: Bild kommt verspätet an, der Schlag wird etwas verspätet erkannt.
    const same = e.hand === p.side, seen = at(p.trail, t - (same ? 0.25 : 0.12) - lag * 0.8), aim = { ...seen }, then = new Map(at(this.past, t - lag * 0.8 - (same ? 0.25 : 0.12)).targets.map((x) => [x.id, x]));
    const G = this.bigs.find((b) => b.down < 0 && Math.hypot(aim.x - b.x, (aim.y - b.y) * 1.25) < BIG.r + (this.app.easy ? 50 : 0)); // Zuerst der Endgegner, wenn das Fadenkreuz auf ihm liegt
    if (G) return this.hitBig(p, aim, t, G);
    const view = { ...this.s, cans: 6, reloadLeft: 0, targets: this.s.targets.map((x) => { const o = then.get(x.id); return o && x.dazed < 0 ? { ...x, x: o.x, y: o.y } : x; }) };
    for (const k of OWN) view[k] = p[k];
    // Der Ballon fliegt auf das nächste Ziel in der Nähe. Volltreffer gibt es nur für wirklich genaues Zielen.
    const near = this.nearest(view.targets, aim.x, aim.y, this.app.easy ? 170 : 80) || this.nearest(this.s.targets, aim.x, aim.y, this.app.easy ? 130 : 50);
    if (near) { const o = view.targets.find((q) => q.id === near.id); aim.x = o.x; aim.y = o.y; }
    const { state, result } = throwAt(view, aim.x, aim.y, near ? 0 : this.app.easy ? 60 : 40);
    if (!['hit', 'miss', 'penalty'].includes(result.outcome)) return;
    for (const k of OWN) p[k] = state[k];
    const hit = new Set(result.struck.map((x) => x.id));
    this.s = { ...this.s, timeLeft: state.timeLeft, targets: this.s.targets.map((x) => (hit.has(x.id) ? strike(x) : x)) };
    let pts = result.points, exact = false;
    if (result.outcome === 'hit') {
      const o = result.struck[0]; exact = Math.hypot(o.x - seen.x, o.y - seen.y) < Math.max(26, KINDS[o.kind].r * o.size * 0.45);
      if (exact) { const plus = Math.max(10, Math.round(pts / 2 / 5) * 5); pts += plus; p.score += plus; p.exact++; }
    }
    if (pts > 0 && p.twice > 0) { p.score += pts; pts *= 2; }
    if (result.struck.some((o) => o.kind === 'gold')) { p.twice = DOUBLE; this.app.ui.pop(p.i, 'Goldmöwe! Punkte ×2', '#ffd21f'); this.app.ui.edge(p.i, '#ffd21f'); this.app.sound.play('sparkle'); this.app.sound.play('cheer'); }
    const bang = result.struck.find((o) => o.kind === 'bomb'); if (bang) { this.app.ui.pop(p.i, result.struck.length > 2 ? `Knall! ${result.struck.length - 1} auf einmal` : 'Knall!', '#c9a0ff'); this.app.sound.play('boom'); this.shake = 1.2; this.fx.push({ kind: 'glow', x: bang.x, y: bang.y, t0: t + FLIGHT, c: '#c9a0ff', r: 430 }); }
    if (result.struck.some((o) => o.helm)) this.app.ui.pop(p.i, 'Helm ab!', '#ffffff');
    if (result.outcome === 'hit') this.shake = Math.max(this.shake, exact ? 0.5 : 0.25);
    p.wait = 0.38; p.kick = 1; p.last = t;
    this.effects(result, p, aim, pts, exact, t); const S = this.app.sound, kinds = result.struck.map((x) => x.kind);
    S.play('swing'); S.play('punch', 0.8); if (kinds.length) S.play(kinds.includes('ball') ? 'hit' : kinds.includes('gold') ? 'turbo' : ['near', 'mid', 'far'].includes(kinds[0]) ? 'gull' : kinds[0] === 'crab' ? 'pin' : 'splash', 0.5);
    if (exact) S.play('coin', 4);
  }

  hitBig(p, aim, t, G) {
    const S = this.app.sound, ui = this.app.ui, pts = 30 * (p.twice > 0 ? 2 : 1); p.score += pts; p.hits++; p.throws++; p.streak++; p.bestStreak = Math.max(p.bestStreak, p.streak); p.wait = 0.38; p.kick = 1; p.last = t; G.hp--; G.hurt = 0.3; ui.boss(BIG.name, this.bigs.reduce((a, b) => a + Math.max(0, b.hp), 0) / this.bigMax); this.shake = 0.6;
    this.effects({ struck: [{ kind: 'near', x: aim.x, y: aim.y }], outcome: 'hit' }, p, aim, pts, false, t); S.play('swing'); S.play('punch', 0.9); S.play('gull');
    if (G.hp > 0) return; G.down = 0; this.shake = 1.2; if (this.bigs.some((b) => b.down < 0)) { S.play('ko'); ui.pop(p.i, 'Einer weg!', '#ffd21f'); return; } S.play('ko'); S.play('cheer'); S.say(`${BIG.name} ist besiegt!`); this.app.ui.banner('Besiegt!');
    for (const q of this.pl) { q.score += BIG_BONUS; this.app.ui.pop(q.i, `Bonus +${BIG_BONUS}`, '#ffd21f'); this.app.ui.edge(q.i, '#ffd21f'); }
    for (let k = 0; k < 9; k++) this.fx.push({ kind: k % 3 ? 'feathers' : 'fries', x: G.x + (Math.random() - 0.5) * 420, y: G.y + (Math.random() - 0.5) * 260, t0: t + FLIGHT + k * 0.07 }); this.fx.push({ kind: 'glow', x: G.x, y: G.y, t0: t + FLIGHT, c: '#ffd21f', r: 420 });
  }

  effects(r, p, a, pts, exact, now) {
    const t0 = now + FLIGHT, from = this.pl.length === 2 ? W * (p.i ? 0.75 : 0.25) : W / 2, c = HEROES[p.i].color, add = (o) => this.fx.push({ x: a.x, y: a.y, t0, ...o });
    add({ kind: 'flash', t0: now, c }); add({ kind: 'balloon', t0: now, from, c }); add({ kind: 'splash', y: a.y });
    if (r.struck.length) { add({ kind: 'impact' }); add({ kind: 'glow', c: r.struck.some((o) => o.kind === 'gold') ? '#ffd21f' : c, r: exact ? 230 : 150 }); }
    for (const o of r.struck) {
      if (o.kind === 'ball' || o.kind === 'bomb') continue;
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
    const t = this.t, k = clamp(1.1 - this.s.timeLeft / (ROUND_MS * 0.85), 0, 1), q = this.shake || 0;
    g.save(); if (q > 0.01) { g.translate(W / 2 + Math.sin(t * 71) * q * 13, H / 2 + Math.sin(t * 57) * q * 11); g.scale(1 + q * 0.03, 1 + q * 0.03); g.translate(-W / 2, -H / 2); }
    const shore = SHORES[this.n - 1], eve = shore.beach ? k * shore.evening : 0; drawShore(g, this.n, t); if (shore.beach) drawEvening(g, eve, t);
    for (const k of BACK) for (const o of this.s.targets) if (o.kind === k) drawPrey(g, o, t);
    drawFront(g, this.n); if (eve > 0.02) { g.save(); g.globalCompositeOperation = 'multiply'; g.globalAlpha = eve * 0.42; g.fillStyle = '#6a68b0'; g.fillRect(0, 470, W, H - 470); g.restore(); } drawLights(g, eve, t);
    for (const b of this.bigs) drawBig(g, b);
    for (const o of this.s.targets) if (!BACK.includes(o.kind)) drawPrey(g, o, t);
    drawMood(g, this.n, t, [...this.pl.filter((p) => p.seen).map((p) => [p.x, p.y, 300]), ...this.bigs.map((b) => [b.x, b.y, 330]), ...this.s.targets.filter((o) => o.kind === 'bomb' || o.kind === 'gold').map((o) => [o.x, o.y, 120]), ...(this.pl.some((p) => p.seen) ? [] : [[W / 2, H / 2, 420]])], gust(this.s.elapsed));
    for (const e of this.fx) {
      const a = t - e.t0; if (a < 0) continue;
      if (e.kind === 'balloon') { if (a > FLIGHT) continue; const p = a / FLIGHT, y0 = H + 30; drawBalloon(g, e.from + (e.x - e.from) * p, y0 + (e.y - y0) * p - Math.sin(p * Math.PI) * 80, 2.4 - p * 1.4, p * 5, e.c); }
      else if (e.kind === 'glow') drawGlow(g, e.x, e.y, a / 0.45, e.c, e.r);
      else if (e.kind === 'flash') drawFlash(g, e.x, e.y, a / 0.3, e.c);
      else if (e.kind === 'impact') drawImpact(g, e.x, e.y, a / 0.26);
      else if (e.kind === 'feathers') drawFeathers(g, e.x, e.y, a / 0.7, !!e.gold);
      else if (e.kind === 'fries') drawFries(g, e.x, e.y, a / 1);
      else if (e.kind === 'points') drawPoints(g, clamp(e.x, 260, W - 260), Math.max(210, e.y), a / 1.1, e.text, !!e.bad);
      else drawSpray(g, e.x, e.y, a / 0.8, e.kind);
    }
    for (const p of this.pl) if (p.seen) drawCrosshair(g, p.x, p.y, HEROES[p.i].color, p.kick);
    g.restore();
  }

  result() {
    const [a, b] = this.pl, w = b ? (a.score === b.score ? -1 : a.score > b.score ? 0 : 1) : 0, r = outcome(this.app, 'gulls', this.n, STAGES.length, Math.max(...this.pl.map((p) => p.level.stars)));
    return { title: !b ? r.title : w < 0 ? 'Unentschieden!' : `${this.app.names[w]} gewinnt!`, say: b ? null : r.say, next: r.next, winner: w, rows: this.pl.map((p) => ({ i: p.i, value: p.score, level: p.level, stars: p.level.stars, extra: `${missingText(p.level, p.score)}${p.hits} Treffer, ${p.exact} Volltreffer, ${p.throws ? Math.min(100, Math.round((p.hits / p.throws) * 100)) : 0} % Quote` })) };
  }
  dispose() {}
}
const t0 = (g) => (g.began ??= g.t);
export { ROUND_MS };
unlockable(GullGame, STAGES, { ask: 'Welcher Strand?' });
