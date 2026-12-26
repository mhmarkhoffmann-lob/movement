// Regeln von Fenster putzen, ohne Grafik. Koordinaten 0..1, Ursprung oben links. Das Fenster besteht aus GX mal GY Feldern.
export const GX = 32, GY = 18, WINDOWS = 4, SHOW = 5;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// Wohin ein Schwamm gehört: vom Platz des Kindes aus, Armbewegungen werden vergrößert. So kommen kurze Arme bis in die Ecken.
// x: Platz des Kindes 0..1, hand: relativ zur Schultermitte in Rumpflängen (y nach unten)
export function sponge(x, hand, kids = 1) { const wide = kids > 1 ? 0.19 : 0.27; return { x: clamp(0.5 + (x - 0.5) * 1.35 + hand.x * wide, 0.01, 0.99), y: clamp(0.56 + hand.y * (hand.y < 0 ? 0.5 : 0.42), 0.02, 0.98) }; }

export class Pane {
  constructor() { this.g = new Uint8Array(GX * GY); this.t = 0; this.clean = 0; this.wiped = 0; }
  // Der Schwamm wächst mit der Zeit, und es muss immer weniger sauber sein. Hängen bleiben kann niemand.
  get size() { return 0.115 * (1 + 0.6 * clamp((this.t - 6) / 14, 0, 1)); } // Radius, Anteil der Bildhöhe
  get need() { return this.t > 35 ? 0 : 0.8 - 0.4 * clamp((this.t - 10) / 18, 0, 1); }
  get share() { return this.clean / this.g.length; }
  get done() { return this.share >= this.need; }
  wipe(a, b, aspect) {
    const r = this.size, dx = (b.x - a.x) * aspect, dy = b.y - a.y, d = dx * dx + dy * dy; let n = 0;
    for (let y = 0; y < GY; y++) for (let x = 0; x < GX; x++) { const i = y * GX + x; if (this.g[i]) continue; const px = ((x + 0.5) / GX - a.x) * aspect, py = (y + 0.5) / GY - a.y, k = d ? clamp((px * dx + py * dy) / d, 0, 1) : 0; if (Math.hypot(px - dx * k, py - dy * k) < r) { this.g[i] = 1; n++; } }
    this.clean += n; return n;
  }
}
