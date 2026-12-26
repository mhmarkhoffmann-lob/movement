// Regeln von Pfützen-Platschen, ohne Grafik. Koordinaten: Mitte des Bildschirms ist 0, W breit. Alle Punkte gehören der ganzen Gruppe.
export const TIME = 60, RAIN = 12, HOP = 10, STEP = 5, PARTY = 3.6; // Sekunden Runde, davon Regen am Ende, Punkte für Sprung und Tritt, Sekunden Jubel
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const WORTH = { water: 1, mud: 1, frog: 2, gold: 3, rain: 2 };

// Hüpfer und Tritte kleiner Kinder. Sie kommen kaum vom Boden, darum zählt schon ein kurz gehobener Fuß, der wieder aufkommt.
// Füße als Bildhöhe 0..1 nach unten, S ist die geglättete Rumpflänge: Teilt man durch die rohe, täuscht ihr Zittern Hüpfer vor. Beide Füße zugleich oder ein erkannter Sprung zählen als Hüpfer.
export class Stomp {
  constructor() { this.f = [0, 1].map(() => ({ floor: null, up: 0, lift: 0 })); this.rest = 0; this.both = 9; }
  update(feet, S, jump, dt) {
    this.rest -= dt; let down = false, both = jump;
    this.f.forEach((f, i) => {
      const y = feet[i]; if (y == null) { f.floor = null; f.up = f.lift = 0; return; } if (f.floor == null) f.floor = y;
      f.floor += (y - f.floor) * (1 - Math.exp(-dt * (y > f.floor ? 9 : 0.5))); const lift = (f.lift = (f.floor - y) / S);
      if (lift > 0.17) { f.up = Math.max(f.up, lift); f.air = (f.air || 0) + dt; if (f.air > 1.2) { f.floor = y; f.up = f.air = 0; } } else if (f.up && lift < 0.08) { f.up = f.air = 0; down = true; }
    });
    this.both = this.f.every((f) => f.floor != null && f.lift > 0.12) ? 0 : this.both + dt; if (down && this.both < 0.15) both = true; // eben noch beide Füße in der Luft
    if (!(down || jump) || this.rest > 0) return null; this.rest = 0.34; return both ? 'hop' : 'step';
  }
}

export class Puddles {
  constructor(rnd = Math.random) { this.rnd = rnd; this.list = []; this.left = TIME; this.score = 0; this.hits = 0; this.made = 0; this.id = 0; this.next = 0; this.events = []; this.rain = false; this.over = false; this.done = false; this.end = 0; this.most = 1; this.side = 1; }
  take() { const e = this.events; this.events = []; return e; }
  // kids: { i, x, S } auf dem Bildschirm. stomps: { i, x, kind: 'hop' | 'step' }
  update(dt, W, kids, stomps) {
    if (this.over) { this.end += dt; if (this.end > PARTY) this.done = true; return; }
    this.left -= dt; this.next -= dt; this.most = Math.max(this.most, kids.length);
    if (!this.rain && this.left < RAIN) { this.rain = true; for (const p of this.list) p.gone = true; this.list = [{ id: this.id++, kind: 'rain', x: 0, r: W * 0.62, hits: Infinity, t: 0, dry: 0 }]; this.events.push({ type: 'rain' }); }
    if (!this.rain && this.next <= 0 && this.list.length < Math.min(5, Math.max(1, kids.length) + 1)) { this.next = 0.5; this.spawn(W, kids); }
    for (const p of this.list) {
      p.t += dt; if (p.kind === 'rain' || !kids.length) continue;
      // Kommt niemand, rutscht die Pfütze langsam zum nächsten Kind. So trifft auch, wer nur auf der Stelle hüpft.
      p.dry += dt; if (p.dry > 3.5) { const k = kids.reduce((a, b) => (Math.abs(b.x - p.x) < Math.abs(a.x - p.x) ? b : a)); p.x += clamp(k.x - p.x, -2.2 * dt, 2.2 * dt); }
    }
    for (const s of stomps) {
      const p = this.list.filter((q) => q.t > 0.25 && q.hits > 0 && Math.abs(q.x - s.x) < q.r).sort((a, b) => Math.abs(a.x - s.x) - Math.abs(b.x - s.x))[0]; if (!p) { this.events.push({ type: 'dry', ...s }); continue; }
      const value = (s.kind === 'hop' ? HOP : STEP) * WORTH[p.kind]; p.hits--; p.dry = 0; this.score += value; this.hits++; this.events.push({ type: 'splash', kind: p.kind, hop: s.kind === 'hop', x: s.x, i: s.i, value, id: p.id, last: p.hits <= 0 });
    }
    this.list = this.list.filter((p) => p.hits > 0); if (this.left <= 0) { this.left = 0; this.over = true; this.events.push({ type: 'end' }); }
  }
  spawn(W, kids) {
    this.made++; const kind = this.made % 6 === 0 ? 'gold' : this.made % 6 === 3 ? 'frog' : this.made % 4 === 1 && this.made > 1 ? 'mud' : 'water', k = kids.length ? kids[this.made % kids.length] : { x: 0, S: 3 }, r = clamp(k.S * 1.05, 2.6, 4), edge = W / 2 - r * 0.8; let x = 0;
    // Einen Schritt neben dem Kind, abwechselnd links und rechts, nicht auf einer anderen Pfütze. Die erste liegt direkt vor den Füßen.
    for (let n = 0; n < 8; n++) { this.side = -this.side; x = this.made === 1 ? k.x : k.x + this.side * (0.7 + this.rnd() * 0.8) * k.S; if (Math.abs(x) > edge) x = k.x - this.side * k.S; x = clamp(x, -edge, edge); if (!this.list.some((p) => Math.abs(p.x - x) < (p.r + r) * 0.7)) break; }
    this.list.push({ id: this.id++, kind, x, r, hits: 3, t: 0, dry: 0 });
  }
  // Einen Stern gibt es immer, den Rest nach Punkten je Kind
  get stars() { const each = this.score / (0.4 + 0.6 * this.most); return each >= GOALS[1] ? 3 : each >= GOALS[0] ? 2 : 1; }
}
export const GOALS = [180, 420];
