// Gemeinsames für die Spiele zu mehreren: Spieler, Bühne, Kulissen
import { THREE, G, part, mesh, clay, glow, bend, sun, backdrop, Confetti, dispose, fit } from '../kit.js';
import { Hero, HEROES } from '../characters.js';
import { WORLDS4, opened } from './party-levels.js';
export const PARTYCOL = ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#b58bff', '#ffffff'];

// Macht aus einem Spiel eins mit zehn Leveln zum Freispielen. Sterne gelten für die ganze Gruppe.
export function staged(K, LEVELS) {
  return Object.assign(K, {
    stages: true, ask: 'Welches Level?', levels: LEVELS, variants: LEVELS.map((l, k) => ({ id: `s${k + 1}`, title: `Level ${k + 1}: ${l.name}` })),
    tiles(app) { const got = app.store.get(`${K.id}.stars`, {}); return LEVELS.map((l, k) => { const n = k + 1, open = !!app.set.open || opened(n, got); return { id: `s${n}`, img: `${K.id}-${n}`, n, title: l.name, locked: !open, stars: open ? got[n] || 0 : null, note: open ? '' : `Erst Level ${k} schaffen` }; }); },
    hints: (id) => (id === 's1' ? K.how : [LEVELS[+id.slice(1) - 1].new, ...K.how.slice(0, 3)]),
  });
}
// Kulisse am Rand, je Welt eine andere
export function prop(w, x, z, h, i, r) {
  const c = w.tint[i % 3], k = w.prop;
  if (k === 'tree') return i % 3 ? [part(G.cyl, '#8a5a3a', [x, h * 0.3, z], [0, 0, 0], [0.18, h * 0.7, 0.18]), part(G.lowBall, c, [x, h, z], [0, 0, 0], [h * 0.55, h * 0.6, h * 0.55])] : [0, 1, 2].map((q) => part(G.lowBall, ['#ff5d7a', '#ffd23d', '#ffffff'][q], [x + q * 0.5, 0.22, z + (q % 2) * 0.4], [0, 0, 0], 0.17));
  if (k === 'pine') return [part(G.cyl, '#6a4a38', [x, h * 0.2, z], [0, 0, 0], [0.16, h * 0.5, 0.16]), ...[0, 1, 2].map((q) => part(G.cone, w.tint[q === 2 ? 2 : i % 2], [x, h * (0.45 + q * 0.36), z], [0, 0, 0], [h * (0.46 - q * 0.11), h * 0.55, h * (0.46 - q * 0.11)]))];
  if (k === 'palm') return i % 3 ? [part(G.cyl, '#8a5f3a', [x, h * 0.65, z], [0, 0, x < 0 ? -0.1 : 0.1], [0.2, h * 1.3, 0.2]), ...[0, 1, 2, 3, 4, 5].map((q) => part(G.ball, w.tint[q % 2], [x + Math.sin(q * 1.047), h * 1.3 + 0.05, z + Math.cos(q * 1.047)], [Math.cos(q * 1.047) * 0.45, 0, -Math.sin(q * 1.047) * 0.45], [0.35 + Math.abs(Math.sin(q * 1.047)) * 0.8, 0.09, 0.35 + Math.abs(Math.cos(q * 1.047)) * 0.8]))] : [part(G.lowBall, '#8a90a0', [x, 0.3, z], [0, r(), 0], [0.9, 0.7, 0.8])];
  if (k === 'lolli') return i % 3 ? [part(G.cyl, '#ffffff', [x, h / 2, z], [0, 0, 0], [0.12, h, 0.12]), part(G.ball, c, [x, h + 0.5, z], [0, 0, 0], [0.75, 0.75, 0.25]), part(G.torus, '#ffffff', [x, h + 0.5, z + 0.12], [0, 0, 0], [0.38, 0.38, 0.4])] : [part(G.ball, c, [x, 0.3, z], [0, 0, 0], [0.9, 0.65, 0.9])];
  if (k === 'crystal') return [0, 1, 2].map((q) => part(G.cone, w.tint[(i + q) % 3], [x + (q - 1) * 0.55, h * (q === 1 ? 0.55 : 0.32), z + (q % 2) * 0.3], [0, q, (1 - q) * 0.3], [0.42, h * (q === 1 ? 1.2 : 0.7), 0.42]));
  if (k === 'tower') return [part(G.box, '#2c2560', [x, h * 0.8, z], [0, 0, 0], [1.5, h * 1.6, 1.5]), ...[0, 1, 2, 3].map((q) => part(G.box, c, [x, h * (0.3 + q * 0.38), z], [0, 0, 0], [1.56, 0.12, 1.56]))];
  if (k === 'coral') return [0, 1, 2, 3].map((q) => part(G.ball, c, [x + (q - 1.5) * 0.4, h * 0.35 * (1 + (q % 2) * 0.6), z + (q % 2) * 0.3], [0, 0, (1.5 - q) * 0.35], [0.2, h * 0.42, 0.2]));
  if (k === 'column') return i % 3 ? [part(G.cyl, '#fff4d0', [x, h * 0.7, z], [0, 0, 0], [0.4, h * 1.4, 0.4]), part(G.box, w.tint[1], [x, h * 1.45, z], [0, 0, 0], [1.2, 0.25, 1.2]), part(G.box, w.tint[1], [x, 0.12, z], [0, 0, 0], [1.2, 0.3, 1.2])] : [part(G.ball, w.tint[2], [x, 0.4, z], [0, 0, 0], [0.9, 0.7, 0.9])];
  return [part(G.lowBall, c, [x, h * 0.3, z], [r(), r() * 3, 0], [h * 0.42, h * 0.5, h * 0.4])];
}

export class Party {
  constructor(app, variant, { light = {}, fov = 40, back = {}, near = 30, far = 100 }) {
    const K = this.constructor; this.lv = +(variant || 's1').slice(1); this.L = K.levels[this.lv - 1]; const w = (this.w = WORLDS4[this.L.world]), sky = w.img, fog = [w.fog, near, far]; light = { sky: w.sky, ground: w.ground, color: w.sun, power: 2.4 * (w.dim || 1), ambient: 1.35 * (w.dim || 1), ...light };
    this.stars = 0; this.fine = []; // Sterne der Gruppe, Schwellen dafür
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
  team(text) { if (this.said === text) return; this.said = text; if (!this.box) { this.box = document.createElement('div'); this.box.id = 'team'; this.box.append(document.createElement('span'), Object.assign(document.createElement('div'), { className: 'aim', innerHTML: '<i></i><b>★</b><b>★</b><b>★</b>' })); document.querySelector('#hud').append(this.box); } this.box.firstChild.textContent = text; }
  mean() { return this.pl.reduce((a, p) => a + p.points, 0) / this.n; }
  // Balken mit den drei Sternen der Gruppe, k von 0 bis 3. Neue Sterne werden gefeiert.
  aim(k, quiet) {
    const n = Math.floor(k + 1e-6), box = this.box?.lastChild; if (box) { box.style.setProperty('--k', k / 3); box.querySelectorAll('b').forEach((b, i) => b.classList.toggle('got', i < n)); }
    if (n > this.stars && !quiet) { const S = this.app.sound; S.play('level'); S.play('star', n); if (n === 1) { S.play('cheer'); this.app.ui.banner('Level geschafft!'); } }
    this.stars = quiet ? n : Math.max(this.stars, n);
  }
  // Ergebnis eines Levels: Sterne merken und das nächste anbieten
  stage(r) {
    const K = this.constructor, n = this.lv, best = this.stars, got = this.app.store.get(`${K.id}.stars`, {}), fresh = best > 0 && !got[n]; if (best > (got[n] || 0)) { got[n] = best; this.app.store.set(`${K.id}.stars`, got); }
    r.next = n < K.levels.length && (best > 0 || got[n] || this.app.set.open) ? { id: `s${n + 1}`, text: fresh ? `Neu: Level ${n + 1}` : `Weiter: Level ${n + 1}` } : null;
    if (best && n === K.levels.length) r.title = 'Alle zehn geschafft!'; else if (!r.title) r.title = best ? `Level ${n} geschafft!` : 'Fast geschafft!';
    r.rows.forEach((x) => { x.stars = best; }); return r;
  }
  best() { const top = Math.max(...this.pl.map((p) => p.points)); return this.pl.filter((p) => p.points === top).map((p) => p.i); }
  render(r) { bend.value.set(0, 0); r.render(this.scene, this.cam); }
  dispose() { this.app.ui.call(''); this.box?.remove(); dispose(this.scene); }
}
// Bild einer Figur für Karten
const faces = [];
export function face(app, i) { return (faces[i] ||= app.menu.portrait(app.r, [['fox', 'dragon', 'bunny', 'elephant'][i]])); }
export const disc = (color, x, z, r = 0.85) => [part(new THREE.CylinderGeometry(r, r * 1.08, 0.16, 40), color, [x, 0.02, z]), part(new THREE.CylinderGeometry(r * 0.86, r * 0.86, 0.02, 40), '#ffffff', [x, 0.11, z])];
export { THREE, G, part, mesh, clay, glow, HEROES };
