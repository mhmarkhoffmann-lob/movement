// Aussehen von Klotz-Wumms: pummelige Klötze mit Gesichtern, der Blumentrog, die zehn Welten.
import { THREE, clay, fuse, G, glow, mesh, part, rng, shiny } from '../kit.js';
import { RoundedBoxGeometry } from '../../vendor/RoundedBoxGeometry.js';

const PI = Math.PI;
export const JELLY = ['#ff3f8a', '#ff8a2a', '#2fcf7c', '#35a8ff', '#9a68ff', '#9fd420', '#1fd0c8'].map((c) => new THREE.Color(c));
export const GOLD = new THREE.Color('#ffc400'), FIRE = new THREE.Color('#ff2a08');

// img: Hintergrund, tint: wie hell er ist, trough und lip: Trog, deco: Schmuck am Trog, stone: Mauersteine, back: Rückwand
export const LANDS = [
  { img: 'day', tint: '#ffffff', trough: '#9a6236', lip: '#b87a45', deco: ['#ffffff', '#ff8ac0', '#ffd23d'], stone: ['#b9ab9a', '#a99b8c', '#c7baa8'], back: '#24506e', kind: 'flower' },
  { img: 'glide-clouds', tint: '#f4ecff', trough: '#c9b4e6', lip: '#efe4ff', deco: ['#ffffff', '#ffd9ec', '#fff3b8'], stone: ['#cfc6e2', '#bdb3d6', '#ddd6ec'], back: '#4a3f86', kind: 'puff' },
  { img: 'cave', tint: '#ffffff', trough: '#5b3d86', lip: '#7b57b0', deco: ['#46e6ff', '#ff8af0', '#ffd21f'], stone: ['#7a6a9c', '#69598c', '#8b7bad'], back: '#1c1040', kind: 'gem' },
  { img: 'jungle', tint: '#e8f0e0', trough: '#6d6a4a', lip: '#8d8a62', deco: ['#59b84a', '#3f9a3a', '#ff8a5a'], stone: ['#a39a78', '#8f8768', '#b3aa88'], back: '#1d3d33', kind: 'puff' },
  { img: 'snow', tint: '#eef6ff', trough: '#5f9ccf', lip: '#dff3ff', deco: ['#ffffff', '#bfeaff', '#ffffff'], stone: ['#8d9ab8', '#7c89a8', '#9ba8c4'], back: '#1d4676', kind: 'puff' },
  { img: 'volcano', tint: '#ffffff', trough: '#3d2b33', lip: '#5b3c42', deco: ['#ff6a1f', '#ffb02e', '#ff3d2a'], stone: ['#6a5560', '#594650', '#7a6470'], back: '#2a1220', kind: 'gem' },
  { img: 'lab', tint: '#e6e0f0', trough: '#4c5a78', lip: '#7c8cb0', deco: ['#7dff5a', '#ff5ad0', '#46e6ff'], stone: ['#8891a8', '#767f98', '#9aa3b8'], back: '#161c3a', kind: 'puff' },
  { img: 'glide-candy', tint: '#fff4f8', trough: '#c26a3f', lip: '#ffd0e4', deco: ['#ff5d9a', '#7de0c0', '#ffe14a'], stone: ['#e0b48a', '#cf9f74', '#ecc8a2'], back: '#6a2a5c', kind: 'puff' },
  { img: 'glide-neon', tint: '#cfc6ff', trough: '#1c1c3c', lip: '#34346a', deco: ['#46e6ff', '#ff4ad0', '#7dff9a'], stone: ['#6a6c92', '#5a5c82', '#7c7ea4'], back: '#0a0a22', kind: 'gem' },
  { img: 'space', tint: '#ffffff', trough: '#54489a', lip: '#8a7ad8', deco: ['#ffd21f', '#ff8af0', '#8fe4ff'], stone: ['#8f86bd', '#7d74ac', '#a198cc'], back: '#140f38', kind: 'star' },
];

// Viele gleiche Teile in einem Zug, jedes mit eigener Farbe
export class Swarm {
  constructor(scene, geo, mat, n) { this.n = n; this.k = 0; this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; this.o = new THREE.Object3D(); this.c = new THREE.Color(); this.m.setColorAt(0, this.c); scene.add(this.m); }
  begin() { this.k = 0; }
  put(x, y, z, sx, sy, sz, color, light = 1, rz = 0, ry = 0) { if (this.k >= this.n) return; const o = this.o; o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.set(0, ry, rz); o.updateMatrix(); this.m.setMatrixAt(this.k, o.matrix); this.m.setColorAt(this.k++, this.c.copy(color).multiplyScalar(light)); }
  end() { this.m.count = this.k; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true; }
}
// Pummeliger Würfel, unten etwas dunkler als oben
export function cube(r = 0.27, fine = 3) {
  const g = part(new RoundedBoxGeometry(1, 1, 1, fine, r), '#ffffff'), p = g.attributes.position, c = g.attributes.color; for (let i = 0; i < p.count; i++) { const k = 0.74 + (p.getY(i) + 0.5) * 0.34; c.setXYZ(i, k, k, k); } return g;
}
const smile = (y, w, open) => (open ? part(G.lowBall, '#5a1030', [0, y, 0.5], [0, 0, 0], [w * 0.7, w * 0.85, 0.04]) : part(new THREE.TorusGeometry(w, 0.026, 6, 12, PI), '#1c1430', [0, y + w * 0.5, 0.5], [0, 0, PI]));
const cheeks = [-1, 1].map((s) => part(G.lowBall, '#ff9ab8', [s * 0.32, -0.09, 0.47], [0, 0, 0], [0.075, 0.05, 0.03]));
const eye = (s, big) => [part(G.lowBall, '#ffffff', [s * 0.18, 0.1, 0.47], [0, 0, 0], [0.125 * big, 0.155 * big, 0.07]), part(G.lowBall, '#1c1430', [s * 0.165, 0.09, 0.525], [0, 0, 0], [0.066 * big, 0.09 * big, 0.04]), part(G.lowBall, '#ffffff', [s * 0.165 + 0.028, 0.135, 0.56], [0, 0, 0], [0.025, 0.03, 0.015])];
export const awake = () => fuse([...eye(-1, 1), ...eye(1, 1), smile(-0.12, 0.1), ...cheeks]);
export const scared = () => fuse([...eye(-1, 1.22), ...eye(1, 1.22), smile(-0.2, 0.12, true), ...cheeks]);
export const asleep = () => fuse([...[-1, 1].map((s) => part(new THREE.TorusGeometry(0.085, 0.026, 6, 10, PI), '#1c1430', [s * 0.18, 0.12, 0.5], [0, 0, PI])), smile(-0.12, 0.065), ...cheeks]);
// Rahmen, der zeigt, wo der Klotz landet
export const frame = () => fuse([[0, 0.43, 0.86, 0.1], [0, -0.43, 0.86, 0.1], [0.43, 0, 0.1, 0.86], [-0.43, 0, 0.1, 0.86]].map(([x, y, w, h]) => part(G.box, '#ffffff', [x, y, 0.1], [0, 0, 0], [w, h, 0.07])));
// Ein Strich der gestrichelten Landelinie
export const dash = () => fuse([part(G.box, '#ffffff', [0, 0, 0], [0, 0, 0], [1, 1, 0.05])]);
export const badge = () => fuse([part(G.star, '#ffffff', [0, 0, 0.5], [0, 0, 0], 0.24)]);
export const flake = () => fuse([0, 1, 2].map((k) => part(G.box, '#ffffff', [0, 0, 0.56], [0, 0, k * PI / 3], [0.08, 0.62, 0.05])));
export const frost = () => new THREE.MeshStandardMaterial({ color: '#6fdcff', transparent: true, opacity: 0.72, roughness: 0.08, metalness: 0, emissive: '#1f9ae0', emissiveIntensity: 0.45 });
export function bomb() {
  const g = new THREE.Group(); g.add(mesh([part(G.ball, '#2b2f55', [0, 0, 0], [0, 0, 0], 0.5), part(G.cyl, '#4a5088', [0.2, 0.46, 0], [0, 0, -0.4], [0.16, 0.16, 0.16]), part(G.torus, '#e8c88a', [0.33, 0.62, 0], [0, 0, 0.6], [0.12, 0.12, 0.12]), ...eye(-1, 1), ...eye(1, 1), smile(-0.12, 0.1)], shiny, false)); g.visible = false; return g;
}

// Trog mit Rückwand. Der Nullpunkt liegt unten in der Mitte des Felds, w und h in Feldern.
export function trough(L, w, h, C, seed) {
  const g = new THREE.Group(), W = w * C, HH = h * C, r = rng(seed), wood = [], shine = [];
  const back = new THREE.Mesh(new THREE.PlaneGeometry(W, HH), new THREE.MeshBasicMaterial({ color: L.back, transparent: true, opacity: 0.9, depthWrite: false })); back.position.set(0, HH / 2, -0.62); back.renderOrder = -2; g.add(back);
  const lines = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.07, depthWrite: false }); for (let k = 0; k < w; k += 2) { const m = new THREE.Mesh(new THREE.PlaneGeometry(C, HH), lines); m.position.set((k - (w - 1) / 2) * C, HH / 2, -0.6); m.renderOrder = -1; g.add(m); }
  // Pfosten aus einzelnen Brettern, jedes leicht schief, unten ein Kasten
  for (const s of [-1, 1]) for (let k = 0; k < 6; k++) wood.push(part(G.box, k % 2 ? L.lip : L.trough, [s * (W / 2 + 0.3), (k + 0.5) * HH / 6, 0], [0, 0, (r() - 0.5) * 0.05], [0.5, HH / 6 - 0.06, 1.3]));
  for (let k = 0; k < 4; k++) wood.push(part(G.box, k % 2 ? L.trough : L.lip, [(k - 1.5) * (W + 1.3) / 4, -0.42, 0.25], [0, 0, (r() - 0.5) * 0.02], [(W + 1.3) / 4 - 0.05, 0.78, 1.9]));
  const spots = [...Array.from({ length: 13 }, (_, k) => [(k / 12 - 0.5) * (W + 1.2), -0.1 - r() * 0.45, 1.25]), ...[-1, 1].flatMap((s) => Array.from({ length: 5 }, () => [s * (W / 2 + 0.3), r() * HH, 0.75])), [-W / 2 - 0.3, HH + 0.15, 0], [W / 2 + 0.3, HH + 0.15, 0]];
  spots.forEach(([x, y, z], k) => {
    const c = L.deco[k % L.deco.length], big = 0.7 + r() * 0.5 + (y > HH ? 0.7 : 0);
    if (L.kind === 'flower') wood.push(part(G.lowBall, '#ffc21f', [x, y, z + 0.08], [0, 0, 0], 0.1 * big), ...[0, 1, 2, 3, 4].map((q) => part(G.lowBall, c, [x + Math.cos(q * 1.257) * 0.17 * big, y + Math.sin(q * 1.257) * 0.17 * big, z], [0, 0, 0], [0.11 * big, 0.11 * big, 0.05])), part(G.lowBall, '#4f9f3a', [x + 0.2, y - 0.14, z - 0.1], [0, 0, 0.6], [0.2 * big, 0.08, 0.04]));
    else if (L.kind === 'gem') shine.push(part(G.hex, c, [x, y, z - 0.1], [0.2, 0, (r() - 0.5) * 1.1], [0.09 * big, 0.42 * big, 0.09 * big]), part(G.tip, c, [x, y + 0.29 * big, z - 0.1], [0.2, 0, 0], [0.09 * big, 0.17 * big, 0.09 * big]));
    else if (L.kind === 'star') shine.push(part(G.star, c, [x, y, z], [0, 0, r()], 0.15 * big));
    else wood.push(part(G.lowBall, c, [x, y, z - 0.08], [0, 0, 0], [0.26 * big, 0.2 * big, 0.14]), part(G.lowBall, c, [x + 0.22 * big, y - 0.06, z - 0.08], [0, 0, 0], [0.18 * big, 0.14 * big, 0.12]));
  });
  g.add(mesh(wood, clay, false)); if (shine.length) g.add(mesh(shine, shiny, false)); return { g, back: back.material, base: new THREE.Color(L.back) };
}
// Scheibe, auf der die Figur steht, und das Fensterchen für den nächsten Klotz
export const stand = (L, color) => mesh([part(new THREE.CylinderGeometry(1.25, 1.45, 0.6, 32), L.trough, [0, -0.32, 0]), part(new THREE.CylinderGeometry(1.3, 1.3, 0.12, 32), color, [0, 0, 0])], clay, false);
export const porthole = (L, color) => { const g = new THREE.Group(); g.add(mesh([part(new THREE.TorusGeometry(1.72, 0.2, 10, 40), color, [0, 0, 0]), ...[0, 1, 2, 3, 4, 5].map((k) => part(G.lowBall, '#ffffff', [Math.cos(k * PI / 3) * 1.72, Math.sin(k * PI / 3) * 1.72, 0.2], [0, 0, 0], 0.09))], shiny, false)); const m = new THREE.Mesh(new THREE.CircleGeometry(1.7, 40), new THREE.MeshBasicMaterial({ color: L.back, transparent: true, opacity: 0.8, depthWrite: false })); m.position.z = -0.1; g.add(m); return g; };

const loader = new THREE.TextureLoader();
// Hintergrundbild, das den Bildschirm immer ganz füllt
export function picture(scene, L, z = -16) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: L.tint, fog: false, depthWrite: false })); m.position.z = z; m.renderOrder = -10; m.visible = false; scene.add(m);
  loader.load(`assets/sky-${L.img}.jpg`, (t) => { t.colorSpace = THREE.SRGBColorSpace; m.material.map = t; m.material.needsUpdate = true; m.userData.a = t.image.width / t.image.height; m.visible = true; });
  m.userData.fit = (cam) => { const h = 2 * Math.tan((cam.fov * PI) / 360) * (cam.position.z - z) * 1.06, w = h * cam.aspect, a = m.userData.a || 2.3; m.scale.set(Math.max(w, h * a), Math.max(h, w / a), 1); }; return m;
}
export { glow, shiny, clay };
