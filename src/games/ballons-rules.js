// Regeln von Ballon-Platzen, ohne Grafik. Koordinaten: Mitte des Bildschirms ist 0, W breit, H hoch.
// Verlieren gibt es nicht: Was oben hinausfliegt, ist einfach weg, und der Riesenballon platzt am Ende in jedem Fall.
export const TIME = 60, GIANT = 22, SPEED = 2.3; // Sekunden Runde, längste Zeit für den Riesenballon, Steigen je Sekunde
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Kleinster Abstand eines Punkts zur Strecke, die eine Hand seit dem letzten Bild zurückgelegt hat
export function near(px, py, a, b) { const dx = b.x - a.x, dy = b.y - a.y, d = dx * dx + dy * dy, k = d ? clamp(((px - a.x) * dx + (py - a.y) * dy) / d, 0, 1) : 0; return Math.hypot(px - a.x - dx * k, py - a.y - dy * k); }

export class Balloons {
  constructor(animals = 6, rnd = Math.random) { this.rnd = rnd; this.animals = animals; this.list = []; this.t = 0; this.left = TIME; this.pops = 0; this.made = 0; this.next = 0.3; this.zoo = 3; this.beast = 0; this.id = 0; this.events = []; this.giant = null; this.done = false; this.end = 0; this.cool = {}; }
  take() { const e = this.events; this.events = []; return e; }
  // kids: { x, S } auf dem Bildschirm. touches: { id, a, b, r, speed, foot } mit a = eben, b = jetzt, speed in Rumpflängen je Sekunde
  update(dt, W, H, kids, touches) {
    this.t += dt; this.H = H; if (this.giant) this.big(dt, W, H, kids, touches); else {
      this.left -= dt; this.next -= dt; this.zoo -= dt;
      if (this.next <= 0) { this.next = clamp(0.95 / (0.55 + 0.45 * Math.max(1, kids.length)), 0.42, 0.95); if (this.list.length < 14) this.spawn(W, H, kids); }
      if (this.left <= 0) { this.giant = { x: 0, y: -H / 2 - 6, r: 4, need: 8 + 6 * Math.max(1, kids.length), hits: 0, t: 0, wob: 0, burst: false }; this.events.push({ type: 'giant' }); }
    }
    for (const b of this.list) {
      b.t += dt; b.y += SPEED * b.v * dt * (this.giant ? 2.2 : 1); b.x = clamp(b.x0 + Math.sin(b.t * 0.9 + b.id) * 0.5, -W / 2 + b.r, W / 2 - b.r);
      if (b.y - b.r > H / 2 + 1) b.gone = true;
      if (b.fuse > 0 && (b.fuse -= dt) <= 0) this.pop(b); // Regenbogen: einer nach dem anderen
    }
    // Erst wenn ein Ballon gut zu sehen ist, kann er platzen. Sonst räumen Füße ihn schon am unteren Rand ab.
    if (!this.giant?.burst) for (const q of touches) for (const b of this.list) if (!b.gone && this.seen(b) && (!q.foot || q.speed > 0.9) && near(b.x, b.y, q.a, q.b) < b.r + q.r) this.pop(b, q.id);
    this.list = this.list.filter((b) => !b.gone);
  }
  seen(b) { return b.y > b.r * 0.9 - this.H / 2; }
  spawn(W, H, kids) {
    const r = 1.55 + this.rnd() * 0.4, k = kids.length && this.rnd() < 0.78 ? kids[Math.floor(this.rnd() * kids.length)] : null; let x = 0;
    // Meist in Reichweite eines Kindes, abwechselnd links und rechts, aber nicht zu dicht an einem anderen Ballon
    for (let n = 0; n < 8; n++) { x = k ? k.x + (this.rnd() < 0.5 ? -1 : 1) * (0.9 + this.rnd() * 1.6) * k.S : (this.rnd() - 0.5) * (W - 4); x = clamp(x, -W / 2 + r, W / 2 - r); if (!this.list.some((b) => b.y < -H / 2 + 5 && Math.abs(b.x0 - x) < 3)) break; }
    this.made++; let kind = 'plain'; if (this.zoo <= 0) { kind = 'animal'; this.zoo = 5.5; } else if (this.made % 17 === 0) kind = 'rainbow'; else if (this.made % 7 === 0) kind = 'star';
    this.list.push({ id: this.id++, kind, x, x0: x, y: -H / 2 - r - 0.5, r: kind === 'animal' ? 2.1 : r, v: 0.85 + this.rnd() * 0.35, t: 0, c: Math.floor(this.rnd() * 6), beast: kind === 'animal' ? this.beast++ % this.animals : -1 });
  }
  pop(b, by) {
    if (b.gone) return; b.gone = true; this.pops++; this.events.push({ type: 'pop', kind: b.kind, x: b.x, y: b.y, r: b.r, c: b.c, beast: b.beast, n: this.pops, by });
    if (b.kind === 'rainbow') this.list.filter((o) => !o.gone && !o.fuse && this.seen(o)).forEach((o, k) => { o.fuse = 0.12 + k * 0.13; });
  }
  // Der Riesenballon kommt zu den Kindern. Jeder Schlag macht ihn größer, bis er platzt.
  big(dt, W, H, kids, touches) {
    const g = this.giant; g.t += dt; g.wob = Math.max(0, g.wob - dt * 2.5);
    if (g.burst) { this.end += dt; if (this.end > 5) this.done = true; return; }
    const x = kids.length ? kids.reduce((a, k) => a + k.x, 0) / kids.length : 0, e = 1 - Math.exp(-dt * 1.3); g.x += (clamp(x, -W / 2 + 5, W / 2 - 5) - g.x) * e; g.y += (0.8 - g.y) * e; g.r += (4 + 2.2 * Math.min(1, g.hits / g.need) - g.r) * (1 - Math.exp(-dt * 6));
    if (g.t > 1) for (const q of touches) { const who = String(q.id)[0]; if (q.foot || (this.cool[who] || 0) > this.t || q.speed < 1.2 || near(g.x, g.y, q.a, q.b) > g.r + q.r) continue; this.cool[who] = this.t + 0.35; g.hits += g.t > 11 ? 2 : 1; g.wob = 1; this.events.push({ type: 'bonk', x: q.b.x, y: q.b.y, k: Math.min(1, g.hits / g.need) }); }
    if (g.hits >= g.need || g.t > GIANT) { g.burst = true; this.events.push({ type: 'burst', x: g.x, y: g.y, r: g.r }); }
  }
}
