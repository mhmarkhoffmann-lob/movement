// Drei oder vier Kinder gleichzeitig: Wer steht auf welchem Platz, wer ist gerade nach vorne gerannt, wer bewegt sich?
// Der Platz gehört zur Farbe. Ganz links im Bild steht immer Spieler 1, rechts daneben Spieler 2 und so weiter.
import { behind, blend, unlike } from './lock.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);

// Die Erkennung sucht Körper in einem kleinen quadratischen Bild. Stehen vier nebeneinander, sind sie darin zu klein und
// fehlen oft. Darum bekommt sie zwei quadratische Ausschnitte, links und rechts, die sich in der Mitte überlappen.
export const cuts = (w, h) => (w > h * 1.05 ? [0, w - h] : [0]);

// Fügt die Funde beider Ausschnitte zusammen. Wer in beiden steht, zählt einmal: Es gilt der Fund, der weiter vom Schnitt entfernt ist.
// parts: je Ausschnitt { left, poses, world }, size: Kantenlänge, w: Breite des ganzen Bilds
export function join(parts, size, w) {
  const all = parts.flatMap(({ left, poses, world }) => poses.map((l, j) => {
    const lm = l.map((q) => ({ ...q, x: (q.x * size + left) / w })), cx = (lm[11].x + lm[12].x + lm[23].x + lm[24].x) / 4, x = cx * w - left;
    const y = (lm[11].y + lm[12].y + lm[23].y + lm[24].y) / 4;
    return { lm, world: world[j], cx, y, S: torso(lm, w / size), safe: Math.min(left ? x : 1e9, left + size < w ? size - x : 1e9) };
  })).sort((a, b) => b.safe - a.safe);
  const out = [];
  for (const a of all) if (!out.some((b) => Math.hypot((a.cx - b.cx) * (w / size), a.y - b.y) < 0.45 * Math.max(a.S, b.S) && Math.abs(Math.log(a.S / b.S)) < 0.7)) out.push(a);
  return { poses: out.map((o) => o.lm), world: out.map((o) => o.world) };
}

// Rumpflänge als Anteil der Bildhöhe. Seitlich gedrehte oder gebückte Kinder wirken kürzer, dann hilft der Abstand Nase bis Hüfte.
export function torso(l, aspect) {
  const sx = (l[11].x + l[12].x) / 2, sy = (l[11].y + l[12].y) / 2, hx = (l[23].x + l[24].x) / 2, hy = (l[23].y + l[24].y) / 2;
  return Math.max(Math.hypot((sx - hx) * aspect, sy - hy), Math.hypot((l[0].x - hx) * aspect, l[0].y - hy) * 0.6, 0.001);
}

const JOINTS = [0, 11, 12, 13, 14, 15, 16, 25, 26];
export const FRONT = 1.32; // so viel größer als auf dem Platz: Das Kind ist vorne. Aus 3 Metern sind das gut 70 Zentimeter.

export class Crew {
  constructor(n) { this.n = n; this.slots = Array.from({ length: n }, () => ({ hx: null, hS: 0, x: 0.5, S: 0, seen: -1e9, near: 1, front: false, move: 0, q: null })); this.homing = true; this.count = 0; this.t = 0; this.crossed = 0; }
  // Neue Plätze lernen, solange alle ruhig nebeneinander stehen
  home(on) { this.homing = on; }
  here(i, gap = 0.6) { return this.t - this.slots[i].seen < gap; }
  // Zurück am Platz?
  back(i) { const s = this.slots[i]; return s.near < 1.17; }

  // lock: weiß, wer nur zuschaut (siehe lock.js)
  assign(poses, aspect, t, lock) {
    const dt = clamp(t - this.t, 0.005, 0.3), n = this.n; this.t = t;
    let obs = poses.map((l, j) => ({ j, l, x: 1 - (l[11].x + l[12].x + l[23].x + l[24].x) / 4, S: torso(l, aspect) })).filter((o) => o.S > 0.045 && o.x > -0.05 && o.x < 1.05);
    if (lock) { // Auf der Couch zählt niemand mit. Wer sich aber auf einen freien Platz stellt, ist dabei.
      const who = (o) => lock.people.find((k) => k.j === o.j), field = this.homing && lock.field();
      for (const o of obs) o.k = who(o);
      if (field) obs = obs.filter((o) => field.includes(who(o))).sort((a, b) => field.indexOf(who(a)) - field.indexOf(who(b))).slice(0, n);
      else obs = obs.filter((o) => { const k = who(o); if (!k) return false; const free = k.sit < 0.35 && this.slots.some((s) => t - s.seen > 1.5 && s.hx !== null && Math.abs(s.hx - k.x) < 0.1 && !behind(k, s.foot, s.hS)); k.stand = free ? k.stand + dt : 0; k.fits = k.stand > 1.2; if (k.fits) k.watch = 0; return k.watch < 0.5; });
    }
    this.count = obs.length;
    const out = Array(n).fill(-1);
    if (this.homing) {
      // Zu viele im Bild: Die größten zählen, das sind die, die vorne stehen
      if (obs.length > n) obs = [...obs].sort((a, b) => b.S - a.S).slice(0, n);
      obs.sort((a, b) => a.x - b.x);
      if (obs.length === n) obs.forEach((o, i) => { out[i] = o.j; this.see(i, o, dt, t, aspect, true); });
      else this.match(obs, t).forEach((o, i) => { if (o) { out[i] = o.j; this.see(i, o, dt, t, aspect, true); } });
    } else {
      this.match(obs, t).forEach((o, i) => { if (o) { out[i] = o.j; this.see(i, o, dt, t, aspect, false); } });
      this.swap(dt);
    }
    this.slots.forEach((s, i) => { if (out[i] < 0) { s.move *= Math.exp(-dt / 0.4); if (t - s.seen > 1) { s.near += (1 - s.near) * ease(dt, 0.4); s.q = null; } s.front = s.near > (s.front ? 1.2 : FRONT); } });
    return out;
  }

  // Günstigste Zuordnung über alle Möglichkeiten. Wer kurz verdeckt war, taucht dort wieder auf, wo er war, oder an seinem Platz.
  match(obs, t) {
    const n = this.n, cost = this.slots.map((s) => obs.map((o) => {
      if (s.hx === null && s.seen < -1e8) return 0.3;
      const k = this.homing ? null : o.k, gap = t - s.seen;
      if (k && !k.fits && s.look) { // Andere Kleidung oder ein Platz weiter hinten: Das ist ein Zuschauer
        const d = unlike(s.look, k.look); if (d > 0.25 || (d === null && (gap > 0.25 || Math.abs(o.x - s.x) > 0.02 || Math.abs(Math.log(o.S / (s.S || o.S))) > 0.15)) || (gap > 0.25 && d > 0.12 && behind(k, s.foot, s.hS))) return 9;
      }
      const last = Math.abs(o.x - s.x) + 0.3 * Math.abs(Math.log(o.S / (s.S || o.S)));
      const home = s.hx === null ? 9 : Math.abs(o.x - s.hx) + 0.3 * Math.abs(Math.log(o.S / s.hS)) + 0.02;
      const c = gap < 0.25 ? last : Math.min(last + Math.min(0.1, gap * 0.05), home);
      return c > 0.17 + Math.min(0.2, Math.max(0, gap) * 0.25) ? 9 : c;
    }));
    let best = null, low = Infinity; const pick = Array(n).fill(-1), used = new Set();
    const go = (i, sum) => {
      if (sum >= low) return;
      if (i === n) { low = sum; best = [...pick]; return; }
      for (let j = 0; j < obs.length; j++) if (!used.has(j) && cost[i][j] < 9) { used.add(j); pick[i] = j; go(i + 1, sum + cost[i][j]); used.delete(j); }
      pick[i] = -1; go(i + 1, sum + 0.6);
    };
    go(0, 0);
    return best.map((j) => (j < 0 ? null : obs[j]));
  }

  see(i, o, dt, t, aspect, learn) {
    const s = this.slots[i], fresh = t - s.seen > 0.6; s.x = o.x; s.S = fresh || !s.S ? o.S : s.S + (o.S - s.S) * ease(dt, 0.07); s.seen = t;
    if (learn) { const k = s.hx === null ? 1 : ease(dt, 0.4); s.hx = s.hx === null ? o.x : s.hx + (o.x - s.hx) * k; s.hS = s.hS ? s.hS + (o.S - s.hS) * k : o.S; }
    if (o.k) { if (learn || o.k.fits) { s.look = o.k.look; s.foot = o.k.foot; } else if (!(unlike(s.look, o.k.look) > 0.15)) s.look = blend(s.look, o.k.look, ease(dt, 8)); }
    const near = s.hS ? s.S / s.hS : 1; s.near = near;
    // Kinder wandern mit der Zeit etwas, der Platz wandert langsam mit
    if (!learn && s.hx !== null && near > 0.5 && near < 1.12 && s.move < 0.8) { const k = ease(dt, near < 0.88 ? 3 : 9); // stand jemand beim Einmessen zu weit vorne, rückt der Platz nach hinten
      s.hx += (o.x - s.hx) * k; s.hS += (o.S - s.hS) * k; }
    s.front = near > (s.front ? 1.2 : FRONT);
    // Wie viel bewegt sich der Körper? Gemessen in Rumpflängen je Sekunde, die drei schnellsten Gelenke zählen.
    const q = JOINTS.map((k) => ({ x: o.l[k].x * aspect, y: o.l[k].y, v: (o.l[k].visibility ?? 1) > 0.5 && o.l[k].y < 1 }));
    if (s.q) {
      const k = ease(dt, 0.09), v = [];
      q.forEach((p, j) => { const a = s.q[j], x = a.x + (p.x - a.x) * k, y = a.y + (p.y - a.y) * k; if (p.v && a.v) v.push(Math.hypot(x - a.x, y - a.y) / dt / s.S); p.x = x; p.y = y; });
      v.sort((a, b) => b - a); const m = v.length > 2 ? (v[0] + v[1] + v[2]) / 3 : 0; s.move += (Math.min(m, 8) - s.move) * ease(dt, 0.1);
    }
    s.q = q;
  }

  // Haben zwei Kinder die Plätze getauscht und stehen wieder ruhig hinten, bekommt jedes die Farbe seines neuen Platzes
  swap(dt) {
    const S = this.slots, calm = S.every((s, i) => this.here(i, 0.3) && s.near < 1.2);
    const wrong = calm && S.some((s, i) => i && s.x < S[i - 1].x - 0.05);
    this.crossed = wrong ? this.crossed + dt : 0; if (this.crossed < 0.8) return;
    this.crossed = 0; const now = S.map(({ x, S: size, look, foot }) => ({ x, size, look, foot })).sort((a, b) => a.x - b.x);
    S.forEach((s, i) => { s.x = s.hx = now[i].x; s.S = s.hS = now[i].size; s.near = 1; s.q = null; s.look = now[i].look; s.foot = now[i].foot; }); this.swapped = true;
  }
}
