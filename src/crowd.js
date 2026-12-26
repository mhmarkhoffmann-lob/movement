// Offene Runde für kleine Kinder: Wer im Bild ist, spielt mit. Niemand muss sich anmelden, stillstehen oder auf einem Platz bleiben.
import { torso } from './crew.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class Crowd {
  constructor(n = 4) { this.n = n; this.slots = Array.from({ length: n }, () => ({ x: 0, y: 0, S: 0, seen: -1e9 })); }
  // Jeder Körper behält seinen Platz in der Liste, solange er in der Nähe wieder auftaucht. Wer neu kommt, nimmt einen freien.
  assign(poses, aspect, t) {
    const obs = poses.map((l, j) => ({ j, x: 1 - (l[11].x + l[12].x + l[23].x + l[24].x) / 4, y: (l[11].y + l[12].y) / 2, S: torso(l, aspect), v: Math.max(l[11].visibility ?? 1, l[12].visibility ?? 1) })).filter((o) => o.S > 0.035 && o.v > 0.4);
    const out = Array(this.n).fill(-1), used = new Set(), pairs = [];
    this.slots.forEach((s, i) => { const gap = t - s.seen; if (gap > 1.2) return; for (const o of obs) { const d = Math.hypot((o.x - s.x) * aspect, o.y - s.y) / Math.max(o.S, s.S); if (d < 1.6 + gap * 2.5) pairs.push([d, i, o]); } });
    for (const [, i, o] of pairs.sort((a, b) => a[0] - b[0])) if (out[i] < 0 && !used.has(o)) { out[i] = o.j; used.add(o); this.put(i, o, t); }
    for (const o of obs.filter((q) => !used.has(q)).sort((a, b) => b.S - a.S)) { const i = this.slots.findIndex((s, k) => out[k] < 0 && t - s.seen > 1.2); if (i < 0) break; out[i] = o.j; this.put(i, o, t); }
    return out;
  }
  put(i, o, t) { Object.assign(this.slots[i], { x: o.x, y: o.y, S: o.S, seen: t }); }
}

// Bildausschnitt: Kleine Kinder sind im Kamerabild klein. Die Lupe holt alle Kinder samt Armlänge langsam heran, damit jede Hand weit reicht.
// Alles in gespiegelten Bildkoordinaten von 0 bis 1.
export const ZOOM = 1.8;
export class Lens {
  constructor() { this.x = this.y = 0.5; this.k = 1; this.cw = this.ch = 1; }
  // video und screen: Seitenverhältnisse. Das Bild füllt den Bildschirm, was übersteht, wird abgeschnitten.
  fit(video, screen) { this.cw = Math.min(1, screen / video); this.ch = Math.min(1, video / screen); }
  get w() { return this.cw / this.k; }
  get h() { return this.ch / this.k; }
  follow(bodies, aspect, dt, speed = 0.7) {
    if (bodies.length) {
      const l = Math.min(...bodies.map((b) => b.x - 3 * b.S / aspect)), r = Math.max(...bodies.map((b) => b.x + 3 * b.S / aspect)), t = Math.min(...bodies.map((b) => b.top - 1.5 * b.S)), b = Math.max(...bodies.map((q) => q.low + 0.55 * q.S));
      const k = clamp(Math.min(this.cw / Math.max(0.05, r - l), this.ch / Math.max(0.05, b - t)), 1, ZOOM), e = 1 - Math.exp(-dt * (k < this.k ? speed * 3 : speed)); // hinaus schneller als hinein, damit niemand abgeschnitten wird
      this.k += (k - this.k) * e; this.x += ((l + r) / 2 - this.x) * e; this.y += ((t + b) / 2 - this.y) * e;
    }
    this.x = clamp(this.x, this.w / 2, 1 - this.w / 2); this.y = clamp(this.y, this.h / 2, 1 - this.h / 2);
  }
  // Vom Kamerabild auf den Bildschirm, 0..1 mit Ursprung oben links
  at(x, y) { return [(x - this.x) / this.w + 0.5, (y - this.y) / this.h + 0.5]; }
}

// Hände, Füße und Kopf eines Körpers. Die Handfläche liegt etwas hinter dem Handgelenk, in Verlängerung des Unterarms.
export function limbs(l) {
  const v = (i) => l[i].visibility ?? 1, P = (i) => ({ x: 1 - l[i].x, y: l[i].y }), hand = (w, e) => { const a = P(w), b = P(e); return { x: a.x + (a.x - b.x) * 0.35, y: a.y + (a.y - b.y) * 0.35, ok: v(w) > 0.35 }; };
  return { l: hand(15, 13), r: hand(16, 14), fl: { ...P(27), ok: v(27) > 0.5 && l[27].y < 1 }, fr: { ...P(28), ok: v(28) > 0.5 && l[28].y < 1 }, head: { ...P(0), ok: v(0) > 0.5 } };
}
export function frameOf(l, aspect) {
  const S = torso(l, aspect), low = Math.max(...[23, 24, 27, 28].filter((i) => i < 25 || (l[i].visibility ?? 1) > 0.4).map((i) => l[i].y));
  return { x: 1 - (l[11].x + l[12].x + l[23].x + l[24].x) / 4, y: (l[11].y + l[12].y) / 2, S, top: l[0].y, low: Math.min(1, low) };
}
