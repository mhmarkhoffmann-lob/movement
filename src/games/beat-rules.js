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
// Füße: Ein Fuß geht hoch, zur Seite oder das Knie kommt hoch. lift zeigt je Fuß, wie weit er oben ist.
export class Limbs {
  constructor() { this.hand = { l: { t: -9, low: 0 }, r: { t: -9, low: 0 } }; this.foot = { l: { up: false, t: -9 }, r: { up: false, t: -9 } }; this.lift = { l: 0, r: 0 }; this.rest = null; this.seen = 0; }
  // Liefert Ereignisse { limb, type: 'hit' | 'land', t }
  read(m, events, t, dt) {
    const out = [], strike = (s) => { const h = this.hand[s]; if (t - h.t < HAND_GAP) return; h.t = t; h.low = 9; out.push({ limb: s + 'h', type: 'hit', t }); };
    for (const e of events) if ((e.type === 'punch' || e.type === 'flick') && !(m.p && m.hand[e.hand].rel.y > 0.45)) strike(e.hand); // tiefe Hände pendeln nur mit
    const p = m.p; if (!m.present || !p || m.lastSeen === this.last) return out; this.last = m.lastSeen;
    for (const s of ['l', 'r']) {
      const h = this.hand[s], r = m.hand[s].rel, sh = s === 'l' ? -0.33 : 0.33, reach = Math.hypot(r.x - sh, Math.min(0.2, r.y)) - Math.max(0, r.y - 0.2) * 0.6;
      // tiefster Stand der letzten Zeit wandert langsam nach, damit nur ein flotter Weg nach außen zählt
      h.low = Math.min(reach, h.low + dt * 1.2); if (reach - h.low > 0.4 && r.y < 0.55 && !m.hand[s].glitch) { strike(s); h.low = reach; }
    }
    this.seen = m.legsVisible ? Math.min(1, this.seen + dt * 2) : Math.max(0, this.seen - dt);
    const S = m.S || 1, w = { l: p.la.x - p.lh.x, r: p.ra.x - p.rh.x }; this.rest ||= { ...w };
    for (const s of ['l', 'r']) {
      const o = s === 'l' ? 'r' : 'l', side = s === 'l' ? -1 : 1, f = this.foot[s], sure = Math.min(p[s + 'a'].v, p[s + 'k'].v) > 0.35;
      const out1 = (w[s] - this.rest[s]) * side / S; if (Math.abs(out1) < 0.25) this.rest[s] += (w[s] - this.rest[s]) * Math.min(1, dt / 1.5);
      const up = Math.max((p[o + 'a'].y - p[s + 'a'].y) / S, (p[o + 'k'].y - p[s + 'k'].y) / S * 1.1, out1 * 0.6 - 0.08); this.lift[s] = sure ? up : 0;
      const need = m.easy ? 0.15 : 0.2;
      if (sure && !f.up && up > need && !this.foot[o].up) { f.up = true; if (t - f.t > 0.2) { f.t = t; out.push({ limb: s + 'f', type: 'hit', t }); } }
      else if (f.up && up < need * 0.6) { f.up = false; out.push({ limb: s + 'f', type: 'land', t }); }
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

export const window = (easy) => (easy ? 0.27 : 0.19);
export function rate(err, easy) {
  const e = Math.abs(err) / (easy ? 1 : 0.75);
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
    const win = window(this.easy), foot = e.limb[1] === 'f', raw = e.t, adj = raw - this.delay.v, open = this.notes.filter((n) => !n.done);
    if (e.type === 'land') { const n = open.find((q) => q.limb === e.limb && q.early !== undefined); return n && adj > n.t - win ? [this.hit(n, Math.abs(adj - n.t) < Math.abs(n.early) ? adj - n.t : n.early)] : []; }
    const w = open.filter((n) => n.warm && n.limb === e.limb && raw - n.t > -EARLY && raw - n.t < LATE).sort((a, b) => Math.abs(adj - a.t) - Math.abs(adj - b.t))[0];
    if (w) { this.delay.warm(raw - w.t); return [this.hit(w, 0.1)]; }
    const best = (limb) => open.filter((n) => !n.warm && n.limb === limb && n.early === undefined && Math.abs(adj - n.t) < win + (foot ? 0.12 : 0)).sort((a, b) => Math.abs(adj - a.t) - Math.abs(adj - b.t))[0];
    const n = best(e.limb);
    if (!n) { // Leicht: Die andere Hand zählt auch, aber nur als „Gut“
      const o = this.easy && !foot && best(flip(e.limb)); return o && Math.abs(adj - o.t) < win * 0.8 ? [this.hit(o, win * 0.95)] : [];
    }
    const err = adj - n.t;
    // Wer stampft, hebt den Fuß vor dem Schlag. Dann zählt das Aufsetzen, wenn es besser passt.
    if (foot && err < -0.1) { n.early = err; return []; }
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
      else if (n.warm ? raw > n.t + LATE : adj > n.t + window(this.easy)) { n.done = true; missed.push(n); }
    }
    this.notes = this.notes.filter((n) => !n.done); return { hits, missed };
  }
}
