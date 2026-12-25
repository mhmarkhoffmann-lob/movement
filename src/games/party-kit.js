// Gemeinsames für die Spiele zu mehreren: Spieler, Bühne, Kulissen
import { THREE, G, part, mesh, clay, glow, bend, sun, backdrop, Confetti, dispose, fit } from '../kit.js';
import { Hero, HEROES } from '../characters.js';
export const PARTYCOL = ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#b58bff', '#ffffff'];

export class Party {
  constructor(app, { sky, light = {}, fog, fov = 40, back = {} }) {
    this.app = app; this.n = app.count; this.t = 0; this.over = false; this.pl = Array.from({ length: this.n }, (_, i) => ({ i, m: app.tracker.players[i], points: 0 }));
    const s = (this.scene = new THREE.Scene()); if (fog) { s.fog = new THREE.Fog(...fog); s.background = new THREE.Color(fog[0]); }
    this.light = sun(s, { size: 11, ...light }); if (sky) this.sky = backdrop(s, `assets/${sky}.jpg`, back); this.fx = new Confetti(s, 420); this.cam = new THREE.PerspectiveCamera(fov, 1.78, 0.1, 500); this.fov = fov; this.shake = 0;
  }
  get crew() { return this.app.tracker.crew; }
  slot(i) { return this.crew.slots[i]; }
  hero(i, x, z = 0, k = 1) { const h = new Hero(i); h.root.position.set(x, 0, z); h.root.scale.setScalar(k); this.scene.add(h.root); return h; }
  add(i, v, text, color = '#ffffff') { const p = this.pl[i]; p.points = Math.max(0, p.points + v); if (text) this.app.ui.pop(i, text, color); }
  look(dt, [x, y, z], [a, b, c]) { this.shake = Math.max(0, this.shake - dt * 1.6); const q = this.shake * 0.25, t = this.t; this.cam.position.set(x + Math.sin(t * 61) * q, y + Math.sin(t * 53) * q, z); this.cam.lookAt(a, b, c); this.cam.fov = fit(this.fov, this.cam.aspect); this.cam.updateProjectionMatrix(); }
  scores() { this.pl.forEach((p) => this.app.ui.score(p.i, p.points)); }
  // Zeile unter der Uhr: gemeinsamer Stand
  team(text) { if (this.said === text) return; this.said = text; if (!this.box) { this.box = document.createElement('div'); this.box.id = 'team'; document.querySelector('#hud').append(this.box); } this.box.textContent = text; }
  best() { const top = Math.max(...this.pl.map((p) => p.points)); return this.pl.filter((p) => p.points === top).map((p) => p.i); }
  render(r) { bend.value.set(0, 0); r.render(this.scene, this.cam); }
  dispose() { this.app.ui.call(''); this.box?.remove(); dispose(this.scene); }
}
// Bild einer Figur für Karten
const faces = [];
export function face(app, i) { return (faces[i] ||= app.menu.portrait(app.r, [['fox', 'dragon', 'bunny', 'elephant'][i]])); }
export const disc = (color, x, z, r = 0.85) => [part(new THREE.CylinderGeometry(r, r * 1.08, 0.16, 40), color, [x, 0.02, z]), part(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.02, 40), '#ffffff', [x, 0.11, z])];
export { THREE, G, part, mesh, clay, glow, HEROES };
