// Regeln für Beat-Party ohne Grafik: Takt-Muster, Erkennung von Schlägen und Tritten, Ausgleich der Verzögerung, Punkte.
// Zeiten im Muster zählen in Achteln (2 je Schlag, 8 je Takt), alles andere in Sekunden.
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const LIMBS = ['lh', 'rh', 'lf', 'rf'];
export const flip = (l) => (l[0] === 'l' ? 'r' : 'l') + l[1];
export const PHRASE = 32; // vier Takte
export const HAND_GAP = 0.2; // so schnell nacheinander zählt dieselbe Hand

// Rhythmen je Takt, nach Schwierigkeit. Der erste ist ruhig, spätere haben Schläge zwischen den Zählzeiten.
const RHYTHMS = [
  [[0, 4], [0, 2, 4], [0, 4, 6]],
  [[0, 2, 4], [0, 4, 6], [0, 2, 4, 6]],
  [[0, 2, 4, 6], [0, 3, 6], [0, 2, 3, 4], [0, 2, 4, 5, 6]],
  [[0, 2, 3, 4, 6], [0, 3, 4, 6], [0, 1, 2, 4, 6], [0, 2, 3, 4, 5, 6]],
  [[0, 1, 2, 4, 5, 6], [0, 2, 3, 4, 6, 7], [0, 1, 3, 4, 6], [0, 2, 3, 4, 5, 6]],
];
// Reihenfolge von Händen und Füßen. Ein Rhythmus holt sich daraus der Reihe nach, was dran ist.
const MOVES = [
  [['lh', 'rh'], ['lf', 'rf'], ['lh', 'rh', 'lf', 'rf'], ['rh', 'rh', 'lh', 'lh']],
  [['lh', 'rh', 'lf', 'rf'], ['lf', 'rf'], ['lh', 'lh', 'rh', 'rh'], ['lh', 'rf', 'rh', 'lf'], ['lf', 'lf', 'rh', 'rh']],
  [['lh', 'rh', 'lf'], ['lf', 'rh', 'rf', 'lh'], ['lh', 'rh', 'lh', 'rf'], ['rf', 'lh', 'rh', 'lf']],
];
export const POSES = ['up', 'wide', 'discoL', 'discoR', 'duck', 'legL', 'legR'];

export class Chart {
  // full: Achtel im ganzen Lied, start: Vorspiel, danach vier Takte zum Einspielen
  constructor(rand, full, start = 16) { this.r = rand; this.at = start; this.full = full; this.k = 0; this.poses = []; }
  pick(list) { return list[Math.floor(this.r() * list.length)]; }
  get done() { return this.at + PHRASE > this.full; }
  // Nächste vier Takte: Motiv, gespiegelt, Motiv, dann ein Strahl zum Stillhalten. Wiederholung macht den Rhythmus.
  next(level) {
    const s = this.at, out = []; this.at += PHRASE; const k = this.k++;
    if (!k) { for (let i = 0; i < 8; i++) out.push({ at: s + i * 4, limb: i % 2 ? 'rh' : 'lh', warm: true }); return out; }
    const L = Math.min(4, level - 1), rhythm = this.pick(RHYTHMS[L]), all = MOVES[Math.min(2, L)];
    const moves = k === 1 ? ['lf', 'rf'] : this.pick(all), last = this.done, bars = [rhythm, rhythm, L > 1 ? this.pick(RHYTHMS[L]) : rhythm];
    const free = { lh: -99, rh: -99, lf: -99, rf: -99 }; let n = 0;
    const put = (at, limb) => {
      const foot = limb[1] === 'f', other = flip(limb);
      // Ein Fuß braucht einen Schlag, bis der andere dran ist, dieselbe Hand auch. Passt es nicht, übernimmt eine Hand.
      if (at - free[limb] < 2 || (foot && at - free[other] < 2)) { const h = ['lh', 'rh'].find((q) => at - free[q] >= 2); if (!h) return; limb = h; }
      free[limb] = at; out.push({ at, limb });
    };
    bars.forEach((bar, b) => {
      if (b < 2) n = 0;
      bar.forEach((q) => {
        const at = s + b * 8 + q; let limb = moves[n++ % moves.length]; if (b === 1) limb = flip(limb);
        put(at, limb);
        // Auf betonten Schlägen kommt später beides zugleich
        const end = q === bar.at(-1) && q % 2 === 0;
        if (end && b === 2 && level >= 2 && at - free.lh >= 0 && at - free.rh >= 0) { const l = out.at(-1).limb; if (l[1] === 'h') put2(at, flip(l)); else if (level >= 4) put2(at, l[0] === 'l' ? 'rh' : 'lh'); }
      });
    });
    function put2(at, limb) { if (at - free[limb] >= 2) { free[limb] = at; out.push({ at, limb, pair: true }); } }
    const pose = last ? 'up' : this.pose(level), len = last ? 6 : k % 2 ? 4 : 6;
    out.push({ at: s + 24, len, pose });
    return out;
  }
  pose(level) {
    if (!this.poses.length) { const l = ['up', 'wide', this.r() < 0.5 ? 'discoL' : 'discoR', ...(level > 1 ? ['duck'] : []), ...(level > 2 ? [this.r() < 0.5 ? 'legL' : 'legR'] : [])]; while (l.length) this.poses.push(l.splice(Math.floor(this.r() * l.length), 1)[0]); }
    return this.poses.pop();
  }
}

// Erkennt Schläge und Tritte. Hände: Ereignisse aus motion.js oder ein schneller Weg von der Schulter weg.
// Füße: Alles, was wie ein Tritt aussieht, zählt: Knöchel oder Knie geht hoch, der Fuß geht zur Seite, nach vorn oder zuckt schnell.
// Kinder stehen schief, und der tretende Fuß verwischt im Bild. Darum lernt das Spiel die ruhige Haltung laufend mit, und ein
// sichtbares Knie reicht. lift zeigt je Fuß, wie weit er oben ist.
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);
export class Limbs {
  constructor() { this.hand = { l: { t: -9, low: 0 }, r: { t: -9, low: 0 } }; this.foot = { l: { up: false, t: -9, way: [] }, r: { up: false, t: -9, way: [] } }; this.lift = { l: 0, r: 0 }; this.rest = {}; this.now = {}; this.seen = 0; }
  // Sind die Beine gut genug zu sehen, um Tritte zu verlangen?
  get legs() { return this.seen > 0.4; }
  // Abweichung von der ruhigen Haltung. Kleine Abweichungen gehören bald zur Haltung, große erst nach längerer Zeit.
  dev(key, v, dt) {
    if (v === null) return null; const n = (this.now[key] = this.now[key] === undefined ? v : this.now[key] + (v - this.now[key]) * ease(dt, 0.03)); this.rest[key] ??= n;
    const d = n - this.rest[key]; this.rest[key] += d * ease(dt, Math.abs(d) < 0.1 ? 0.8 : 5); return d;
  }
  // Liefert Ereignisse { limb, type: 'hit' | 'land', t }
  read(m, events, t, dt) {
    const out = [], strike = (s) => { const h = this.hand[s]; if (t - h.t < HAND_GAP) return; h.t = t; h.low = 9; out.push({ limb: s + 'h', type: 'hit', t }); };
    if (events.some((e) => e.type === 'jump')) out.push({ limb: 'lf', type: 'hit', t }); // Hüpfen zählt auch als Tritt
    for (const e of events) if ((e.type === 'punch' || e.type === 'flick') && !(m.p && m.hand[e.hand].rel.y > 0.45)) strike(e.hand); // tiefe Hände pendeln nur mit
    const p = m.p; if (!m.present || !p || m.lastSeen === this.last) return out; this.last = m.lastSeen;
    for (const s of ['l', 'r']) {
      const h = this.hand[s], r = m.hand[s].rel, sh = s === 'l' ? -0.33 : 0.33, reach = Math.hypot(r.x - sh, Math.min(0.2, r.y)) - Math.max(0, r.y - 0.2) * 0.6;
      // tiefster Stand der letzten Zeit wandert langsam nach, damit nur ein flotter Weg nach außen zählt
      h.low = Math.min(reach, h.low + dt * 1.2); if (reach - h.low > 0.4 && r.y < 0.55 && !m.hand[s].glitch) { strike(s); h.low = reach; }
    }
    const q = m.lm || [], S = m.S || 1, A = m.aspect || 16 / 9, W = m.world, ok = (i) => q[i] && (q[i].visibility ?? 1) > 0.2 && q[i].y < 1.04;
    const ankles = ok(27) && ok(28), knees = ok(25) && ok(26); this.seen = clamp(this.seen + (ankles || knees ? dt * 2 : -dt), 0, 1);
    const dA = this.dev('a', ankles ? (q[28].y - q[27].y) / S : null, dt), dK = this.dev('k', knees ? (q[26].y - q[25].y) / S : null, dt);
    const dZ = this.dev('z', ankles && W ? (W[28].z - W[27].z) / Math.max(0.2, Math.hypot(W[11].x - W[23].x, W[11].y - W[23].y)) : null, dt);
    const oL = this.dev('l', ankles ? ((q[27].x - q[23].x) * A) / S : null, dt), oR = this.dev('r', ankles ? ((q[24].x - q[28].x) * A) / S : null, dt), hx = q[23] ? (q[23].x + q[24].x) / 2 : 0, moved = {};
    for (const s of ['l', 'r']) { // Weg des Knöchels in der letzten Fünftelsekunde
      const f = this.foot[s], c = q[s === 'l' ? 27 : 28]; if (!ankles) { f.way.length = 0; moved[s] = 0; continue; }
      f.way.push({ t, x: ((c.x - hx) * A) / S, y: c.y / S }); while (f.way[0].t < t - 0.2) f.way.shift(); const e = f.way.at(-1); moved[s] = f.way.length < 3 ? 0 : Math.max(...f.way.map((w) => Math.hypot(w.x - e.x, w.y - e.y)));
    }
    const need = m.easy ? 0.12 : 0.17;
    for (const s of ['l', 'r']) {
      const o = s === 'l' ? 'r' : 'l', k = s === 'l' ? 1 : -1, f = this.foot[s], out1 = (s === 'l' ? oL : oR) ?? 0;
      const up = (this.lift[s] = Math.max(0, (dA ?? 0) * k, (dK ?? 0) * k * 1.15, out1 * 0.6 - 0.08, Math.abs(dZ ?? 0) > 0.2 ? (dZ * k - 0.2) * 0.45 : 0));
      const quick = moved[s] > need * 2 && moved[s] > moved[o] * 1.8;
      if (!f.up && (up > need || quick) && up >= this.lift[o]) { f.up = true; if (t - f.t > 0.22) { f.t = t; out.push({ limb: s + 'f', type: 'hit', t }); } }
      else if (f.up && up < need * 0.6 && moved[s] < need * 1.2) { f.up = false; out.push({ limb: s + 'f', type: 'land', t }); }
    }
    return out;
  }
}

// Steht das Kind in der Pose?
export function holds(pose, m, limbs) {
  const l = m.hand.l.rel, r = m.hand.r.rel, wide = (h, s) => h.x * s > 0.72 && Math.abs(h.y) < 0.55;
  return { up: () => l.y < -0.4 && r.y < -0.4, wide: () => wide(l, -1) && wide(r, 1), discoL: () => l.y < -0.35 && r.y > -0.15, discoR: () => r.y < -0.35 && l.y > -0.15, duck: () => m.duck || m.lift < -0.3, legL: () => limbs.lift.l > 0.13, legR: () => limbs.lift.r > 0.13 }[pose]();
}

// Verzögerung vom Lied im Mac bis zur erkannten Bewegung: Bild und Ton zum Fernseher, Kamera, Erkennung.
// Beim Einspielen wird sie aus acht abwechselnden Schlägen gemessen, danach zieht sie langsam nach.
export const EARLY = 0.2, LATE = 0.8;
export class Delay {
  constructor(start) { this.v = start; this.list = []; }
  warm(d) { this.list.push(d); if (this.list.length >= 3) this.settle(); }
  settle() {
    const l = [...this.list].sort((a, b) => a - b), mid = l[l.length >> 1], near = l.filter((d) => Math.abs(d - mid) < 0.2);
    this.v = clamp(near.reduce((a, b) => a + b, 0) / near.length, 0, 0.75);
  }
  drift(err) { this.v = clamp(this.v + clamp(err, -0.12, 0.12) * 0.12, 0, 0.75); }
}

export const window = (easy, foot) => (easy ? 0.27 : 0.19) + (foot ? 0.11 : 0); // Tritte dauern länger als Schläge
const isFoot = (n) => n.limb[1] === 'f';
export function rate(err, easy, foot) {
  const e = (Math.abs(err) / (easy ? 1 : 0.75)) * (foot ? 0.7 : 1);
  return e < 0.1 ? { pts: 20, word: 'Perfekt!', k: 2 } : e < 0.18 ? { pts: 15, word: 'Super!', k: 1 } : { pts: 10, word: 'Gut!', k: 0 };
}
export const times = (combo) => (combo >= 30 ? 3 : combo >= 12 ? 2 : 1); // Serie vervielfacht die Punkte
export const HOLD = 10, HELD = 40; // Punkte je gehaltenem Achtel, Zugabe für eine ganz gehaltene Pose

// Ordnet Bewegungen den Symbolen zu. notes: { t, limb, ... } nach Zeit sortiert, t in Sekunden im Lied.
export class Judge {
  constructor(delay, easy) { this.delay = delay; this.easy = easy; this.notes = []; }
  add(n) { this.notes.push(n); }
  // Liefert die getroffenen Symbole als { note, err }
  move(e) {
    const foot = e.limb[1] === 'f', win = window(this.easy, foot), raw = e.t, adj = raw - this.delay.v, open = this.notes.filter((n) => !n.done);
    if (e.type === 'land') { const n = open.find((q) => q.limb === e.limb && q.early !== undefined); return n && adj > n.t - win ? [this.hit(n, Math.abs(adj - n.t) < Math.abs(n.early) ? adj - n.t : n.early)] : []; }
    const w = open.filter((n) => n.warm && n.limb === e.limb && raw - n.t > -EARLY && raw - n.t < LATE).sort((a, b) => Math.abs(adj - a.t) - Math.abs(adj - b.t))[0];
    if (w) { this.delay.warm(raw - w.t); return [this.hit(w, 0.1)]; }
    const best = (limb) => open.filter((n) => !n.warm && n.limb === limb && n.early === undefined && Math.abs(adj - n.t) < win).sort((a, b) => Math.abs(adj - a.t) - Math.abs(adj - b.t))[0];
    // Rechtes und linkes Bein verwechselt die Kamera leicht. Bei „Leicht“ zählt darum jeder Fuß.
    const n = best(e.limb) || (foot && this.easy ? best(flip(e.limb)) : undefined);
    if (!n) { // Leicht: Die andere Hand zählt auch, aber nur als „Gut“
      const o = this.easy && !foot && best(flip(e.limb)); return o && Math.abs(adj - o.t) < win * 0.8 ? [this.hit(o, win * 0.95)] : [];
    }
    const err = adj - n.t;
    // Wer stampft, hebt den Fuß vor dem Schlag. Dann zählt das Aufsetzen, wenn es besser passt.
    if (foot && err < -0.2) { n.early = err; return []; }
    if (!foot || Math.abs(err) < 0.2) this.delay.drift(err);
    return [this.hit(n, err)];
  }
  hit(note, err) { note.done = true; note.hit = true; return { note, err }; }
  // Verpasste Symbole. Ein früh gehobener Fuß, der beim Schlag noch oben ist, zählt.
  expire(raw) {
    const adj = raw - this.delay.v, hits = [], missed = [];
    for (const n of this.notes) {
      if (n.done) continue;
      if (n.early !== undefined && adj > n.t + 0.12) hits.push(this.hit(n, 0.12));
      else if (n.warm ? raw > n.t + LATE : adj > n.t + window(this.easy, isFoot(n))) { n.done = true; missed.push(n); }
    }
    this.notes = this.notes.filter((n) => !n.done); return { hits, missed };
  }
}
