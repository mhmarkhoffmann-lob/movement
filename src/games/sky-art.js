// Aussehen von Wolkenjäger: fünf Welten von oben, Flugzeuge, Gegner, Endgegner, Geschosse und Extras.
import { THREE, G, part, fuse, mesh, clay, shiny, glow, rng } from '../kit.js';
import { Hero, HEROES } from '../characters.js';

const keep = (g) => { g.userData.keep = true; return g; };
const box = new THREE.BoxGeometry(1, 1, 1), PI = Math.PI;
export const CHUNK = 48, TILT = 0.45, FLOOR = -16, SPEED = 8.3; // Länge eines Bodenstücks, Neigung und Tiefe des Bodens, Tempo

// Welten: a/b Grundfarben, c Farbe der Adern (Schaum, Lava, Blitzlicht), heat: wie stark sie leuchten, fog: Farbe in der Ferne
export const LANDS = [
  { name: 'Inselmeer', a: '#0c6fae', b: '#27b8cf', c: '#8fe6ee', heat: 0.75, scale: 0.16, fog: '#9fdcf0', sky: '#e6f7ff', ground: '#4fa0b8', sun: '#fff0cf', cloud: ['#ffffff', 0.3] },
  { name: 'Dschungelfluss', a: '#1f6b34', b: '#5da83c', c: '#4fd0e0', heat: 0.75, scale: 0.075, fog: '#b9dc9a', sky: '#f4ffd8', ground: '#3f7a3a', sun: '#ffe9b0', cloud: ['#f4ffe6', 0.24] },
  { name: 'Gewitterfront', a: '#241f52', b: '#574a96', c: '#a8a0ff', heat: 0.7, scale: 0.09, fog: '#4a4488', sky: '#cfc8ff', ground: '#4a3a90', sun: '#d8d4ff', cloud: ['#8a80c8', 0.35], flash: true },
  { name: 'Lavafelder', a: '#2c1a20', b: '#573028', c: '#ff5a14', heat: 1.25, scale: 0.11, fog: '#7a3424', sky: '#ffd0a8', ground: '#a03a1a', sun: '#ffc890', cloud: ['#5a3a3a', 0.4] },
  { name: 'Sternenmeer', a: '#090a24', b: '#3a1a62', c: '#6a5af0', heat: 0.4, scale: 0.05, fog: '#1a1244', sky: '#cfe0ff', ground: '#5a3aa8', sun: '#e8ecff', cloud: ['#7a4ae0', 0.3], stars: 1 },
];

// Boden: wanderndes Rauschen mit leuchtenden Adern, je nach Farben Meer, Wald, Wolken, Lava oder Sternennebel
export function floor(L) {
  const u = (v) => ({ value: v }), col = (c) => u(new THREE.Color(c));
  const m = new THREE.Mesh(new THREE.PlaneGeometry(170, 130), new THREE.ShaderMaterial({ uniforms: { a: col(L.a), b: col(L.b), c: col(L.c), fog: col(L.fog), heat: u(L.heat), k: u(L.scale), run: u(0), t: u(0), stars: u(L.stars || 0) },
    vertexShader: 'varying vec2 q; varying float d; void main() { q = position.xy; vec4 p = modelViewMatrix * vec4(position, 1.0); d = -p.z; gl_Position = projectionMatrix * p; }',
    fragmentShader: `uniform vec3 a, b, c, fog; uniform float heat, k, run, t, stars; varying vec2 q; varying float d;
      float h(vec2 p) { vec3 r = fract(vec3(p.xyx) * 0.1031); r += dot(r, r.yzx + 33.33); return fract((r.x + r.y) * r.z); }
      float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0)), f.x), f.y); }
      void main() { vec2 p = vec2(q.x, q.y + run) * k; vec2 w = vec2(n(p + t * 0.05), n(p + 7.3 - t * 0.04)); float v = n(p * 1.3 + w * 1.6), e = n(p * 3.1 - w + 3.0);
        vec3 o = mix(a, b, smoothstep(0.25, 0.8, v * 0.75 + e * 0.25)); float r = abs(v + (e - 0.5) * 0.22 - 0.5); o = mix(o, c * heat, smoothstep(0.04, 0.012, r) * 0.8 + smoothstep(0.14, 0.0, r) * 0.16);
        if (stars > 0.5) { vec2 g = vec2(q.x, q.y + run * 0.55) * 0.8, i = floor(g), f = fract(g) - 0.5; float s = h(i); vec2 z = vec2(h(i + 3.1), h(i + 9.7)) - 0.5; o += smoothstep(0.1 * s, 0.0, length(f - z * 0.7)) * step(0.72, s) * (0.7 + 0.6 * sin(t * 3.0 + s * 90.0)) * 1.6; }
        gl_FragColor = vec4(mix(o, fog, smoothstep(50.0, 74.0, d)), 1.0);
        #include <colorspace_fragment>
      }` }));
  m.position.y = 20; m.renderOrder = -5; return m;
}

// Ein Bauteil auf dem Boden: x zur Seite, s nach vorn, h in die Höhe. size: Breite, Höhe, Länge
const up = (geo, c, x, s, h, size, turn = 0) => part(geo, c, [x, s, h], [PI / 2, turn, 0], typeof size === 'number' ? [size, size, size] : size);
const spots = (r, n, gap) => { const l = []; for (let k = 0; k < n * 12 && l.length < n; k++) { const x = (r() - 0.5) * 66, s = r() * CHUNK; if (l.every(([a, b]) => Math.hypot(a - x, Math.min(Math.abs(b - s), CHUNK - Math.abs(b - s))) > gap)) l.push([x, s]); } return l; };
const BUILD = [
  (r) => { // Inseln mit Palmen und Hütten, dazu Segelboote
    const o = []; for (const [x, s] of spots(r, 8, 11)) {
      const k = 1.6 + r() * 2.4; if (r() < 0.3) { o.push(up(G.ball, '#b5482f', x, s, 0.35, [0.7, 0.5, 1.7]), up(G.ball, '#ffe9c4', x, s, 0.6, [0.5, 0.3, 1.3]), up(G.cyl, '#7a4a2a', x, s, 2, [0.09, 3.4, 0.09]), part(G.cone, '#ffffff', [x + 0.5, s - 0.2, 2.2], [PI / 2, 0, 0.3], [1.1, 2.6, 0.16])); continue; }
      o.push(up(G.ball, '#8ff0e6', x, s, -0.28, [k * 1.5, 0.35, k * 1.35]), up(G.ball, '#f6dc9a', x, s, 0, [k * 1.15, 0.55, k]), up(G.ball, '#62b84a', x - k * 0.1, s + k * 0.1, 0.35, [k * 0.8, 0.7, k * 0.68]));
      for (let j = 0; j < 3 + k; j++) { const a = r() * 6.3, q = r() * k * 0.75, px = x + Math.cos(a) * q, ps = s + Math.sin(a) * q; o.push(up(G.cyl, '#9a6a3a', px, ps, 1.5, [0.13, 1.7, 0.13]), ...[0, 1, 2, 3, 4].map((n) => part(G.lowBall, n % 2 ? '#2f9a44' : '#46b852', [px + Math.cos(n * 1.257) * 0.6, ps + Math.sin(n * 1.257) * 0.6, 2.35], [0, 0, n * 1.257], [0.72, 0.24, 0.12]))); }
      if (k > 2.7) o.push(up(G.cyl, '#e8c48a', x, s, 1.2, [0.6, 1, 0.6]), up(G.cone, '#c4513f', x, s, 2.1, [1, 1, 1]));
    } return [o, []]; },
  (r) => { // dichter Wald mit Stufentempeln
    const o = [], g = []; for (const [x, s] of spots(r, 46, 3.4)) { const k = 1 + r() * 1.3, c = ['#2f8a3a', '#46a03a', '#6fbf3f', '#1f7040'][Math.floor(r() * 4)]; o.push(up(G.lowBall, c, x, s, k * 0.7, [k * 1.15, k, k * 1.1]), up(G.lowBall, r() < 0.15 ? '#ff7ab8' : '#8fd04a', x - k * 0.25, s + k * 0.3, k * 1.25, k * 0.55)); }
    for (const [x, s] of spots(r, 2, 20)) { for (let j = 0; j < 4; j++) o.push(up(G.box, j % 2 ? '#c9b27a' : '#ddc890', x, s, 0.6 + j * 1.1, [7 - j * 1.6, 1.2, 7 - j * 1.6])); o.push(up(G.box, '#8a4a30', x, s, 5.2, [1.5, 1.4, 1.5])); g.push(up(G.ball, '#ffb02e', x, s, 6.2, 0.35)); } return [o, g]; },
  (r) => { // Wolkengebirge, aus dem Felsspitzen ragen
    const o = [], g = []; for (const [x, s] of spots(r, 15, 7)) for (let j = 0; j < 5; j++) { const k = 1.3 + r() * 1.9; o.push(up(G.lowBall, ['#6a5fae', '#7f74c4', '#544a92', '#958ad6'][Math.floor(r() * 4)], x + (r() - 0.5) * 6, s + (r() - 0.5) * 4, k * 0.3, [k * 1.25, k * 0.8, k])); }
    for (const [x, s] of spots(r, 4, 14)) { o.push(up(G.tip, '#3a3560', x, s, 2.5, [2.2, 6, 2.2]), up(G.tip, '#d8d4ff', x, s, 4.7, [0.85, 2.3, 0.85])); g.push(up(G.lowBall, '#ffe14a', x, s, 6, 0.22)); } return [o, g]; },
  (r) => { // Vulkane und Basaltsäulen
    const o = [], g = []; for (const [x, s] of spots(r, 26, 4.6)) { const k = 0.7 + r() * 1.2; for (let j = 0; j < 3; j++) o.push(up(G.hex, ['#4a3038', '#5f3c3c', '#38242c'][j], x + (r() - 0.5) * 2.4, s + (r() - 0.5) * 2.4, k * (0.5 + r()), [k * 0.8, k * (1.4 + r() * 2), k * 0.8])); }
    for (const [x, s] of spots(r, 2, 22)) { o.push(up(new THREE.CylinderGeometry(0.36, 1, 1, 12), '#5a3230', x, s, 2, [4.6, 4.4, 4.6]), ...[0, 1, 2, 3, 4].map((j) => part(G.box, '#ff5a1a', [x + Math.cos(j * 1.3) * 3.2, s + Math.sin(j * 1.3) * 3.2, 1.9], [0, 0.85 * Math.cos(j * 1.3), j * 1.3], [0.1, 0.1, 0.1]))); g.push(up(G.cyl, '#ff7a1a', x, s, 4.15, [1.45, 0.2, 1.45]), up(G.cyl, '#ffd24a', x, s, 4.22, [0.8, 0.2, 0.8])); } return [o, g]; },
  (r) => { // Asteroiden, Kristalle und Raumstationen
    const o = [], g = []; for (const [x, s] of spots(r, 20, 5.5)) { const k = 0.5 + r() * 1.7, h = 1 + r() * 5; o.push(part(G.lowBall, ['#6a6088', '#857aa8', '#4f4870'][Math.floor(r() * 3)], [x, s, h], [r() * 3, r() * 3, 0], [k * 1.2, k, k * 0.9]), part(G.lowBall, '#544c78', [x + k * 0.4, s + k * 0.2, h + k * 0.62], [0, 0, 0], [k * 0.34, k * 0.3, k * 0.2])); if (r() < 0.3) g.push(...[0, 1, 2].map((j) => part(G.cone, j % 2 ? '#ff5ad0' : '#46e6ff', [x + (j - 1) * 0.4, s + k * 0.5, h + k * 0.8], [0.9, (j - 1) * 0.5, 0], [0.18, 1.3, 0.18]))); }
    for (const [x, s] of spots(r, 1, 30)) { o.push(part(G.torus, '#c9d4f0', [x, s, 3], [0.3, 0.2, 0], [4, 4, 2.4]), part(G.ball, '#e8eefc', [x, s, 3], [0, 0, 0], 1.6), ...[0, 1, 2].map((j) => part(G.cyl, '#8f9cc4', [x, s, 3], [0.3, 0.2, j * PI / 3], [0.2, 8, 0.2]))); for (let j = 0; j < 12; j++) g.push(part(G.lowBall, j % 2 ? '#ffd23d' : '#46e6ff', [x + Math.cos(j * PI / 6) * 4, s + Math.sin(j * PI / 6) * 4, 4.1], [0, 0, 0], 0.22)); } return [o, g]; },
];
export function chunks(n) { return [0, 1, 2].map((k) => BUILD[n - 1](rng(n * 100 + k * 17 + 3)).map((l) => (l.length ? fuse(l) : null))); }

// Weiche Wolkenfetzen zwischen Boden und Flugzeugen
let puff; const soft = () => { if (puff) return puff; const c = document.createElement('canvas'), g = c.getContext('2d'), r = rng(5); c.width = c.height = 256; for (let k = 0; k < 26; k++) { const x = 128 + (r() - 0.5) * 120, y = 128 + (r() - 0.5) * 70, q = 26 + r() * 42, a = g.createRadialGradient(x, y, 0, x, y, q); a.addColorStop(0, 'rgba(255,255,255,.34)'); a.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = a; g.fillRect(0, 0, 256, 256); } return (puff = new THREE.CanvasTexture(c)); };
export function clouds(L, n = 7) { const m = new THREE.MeshBasicMaterial({ map: soft(), color: L.cloud[0], transparent: true, opacity: L.cloud[1], depthWrite: false, fog: false }), g = keep(new THREE.PlaneGeometry(1, 1)); return Array.from({ length: n }, () => { const o = new THREE.Mesh(g, m); o.renderOrder = 1; return o; }); }

// Das Flugzeug eines Kindes: offenes Cockpit, breite Flügel, zwei Düsen. Schaut nach -z.
export function plane(i) {
  const c = HEROES[i], g = new THREE.Group(), tint = i ? '#5affd8' : '#ffb03a';
  g.add(mesh([
    part(G.ball, c.color, [0, -0.15, -0.1], [0, 0, 0], [0.72, 0.5, 2.1]), part(G.ball, '#ffffff', [0, -0.28, -0.3], [0, 0, 0], [0.6, 0.42, 1.95]), part(G.ball, c.dark, [0, 0.12, 0.15], [0, 0, 0], [0.56, 0.32, 0.72]), part(G.ball, '#bfe9ff', [0, 0.26, -0.72], [0.5, 0, 0], [0.42, 0.34, 0.16]), part(G.cone, '#ffffff', [0, -0.18, -2.25], [-PI / 2, 0, 0], [0.34, 0.8, 0.28]),
    ...[-1, 1].flatMap((s) => [part(G.ball, c.color, [s * 1.45, -0.2, 0.15], [0, s * -0.28, 0], [1.5, 0.13, 0.62]), part(G.ball, c.dark, [s * 1.98, -0.13, 0.28], [0, s * -0.28, 0], [0.2, 0.12, 0.54]), part(G.ball, c.accent, [s * 2.75, -0.08, 0.5], [0, s * -0.3, s * 0.4], [0.36, 0.12, 0.42]), part(G.ball, c.accent, [s * 0.62, 0.02, 1.7], [0, s * -0.4, s * 0.15], [0.66, 0.09, 0.32]), part(G.cyl, '#3a3458', [s * 0.98, -0.38, 0.35], [PI / 2, 0, 0], [0.27, 1.1, 0.27]), part(G.cone, '#cfd6ee', [s * 0.98, -0.38, -0.4], [-PI / 2, 0, 0], [0.24, 0.45, 0.24])]),
    part(G.ball, c.color, [0, 0.45, 1.75], [-0.4, 0, 0], [0.09, 0.62, 0.36]), part(G.star, '#ffffff', [-1.3, -0.05, 0.2], [-PI / 2, 0, 0], [0.24, 0.24, 0.1]), part(G.star, '#ffffff', [1.3, -0.05, 0.2], [-PI / 2, 0, 0], [0.24, 0.24, 0.1]),
  ], shiny, false));
  g.add(mesh([-1, 1].map((s) => part(G.torus, tint, [s * 0.98, -0.38, 0.92], [0, 0, 0], [0.23, 0.23, 0.3])), glow, false));
  const flame = mesh([-1, 1].flatMap((s) => [part(G.cone, tint, [s * 0.98, -0.38, 0.6], [PI / 2, 0, 0], [0.21, 1.2, 0.21])]), glow, false); flame.position.z = 0.95; g.add(flame);
  const h = new Hero(i); h.root.scale.setScalar(0.92); h.root.position.set(0, -0.3, 0.2); h.root.rotation.y = PI; h.root.traverse((o) => { o.castShadow = false; }); g.add(h.root);
  const out = new THREE.Group(); out.add(g); out.rotation.x = 0.95; g.userData = { flame, h }; out.userData = { tilt: g, flame, h }; return out;
}

const eye = (x, y, z, r, c = '#1c1430') => [part(G.ball, '#ffffff', [x, y, z], [0, 0, 0], [r, r * 1.15, r * 0.6]), part(G.lowBall, c, [x * 0.9, y - r * 0.2, z + r * 0.45], [0, 0, 0], [r * 0.5, r * 0.6, r * 0.35])];
const brow = (x, y, z, w, c) => part(G.box, c, [x, y, z], [0, 0, x > 0 ? 0.45 : -0.45], [w, w * 0.32, w * 0.4]);
const both = (f) => [-1, 1].flatMap(f);
// Gegner schauen zu uns (+z). body: feste Teile, light: leuchtende Teile, wing: schlägt auf und ab, spin: dreht sich
const FOES = {
  bat: () => ({ body: [part(G.ball, '#7b4dd8', [0, 0, 0], [0, 0, 0], [0.62, 0.6, 0.52]), part(G.ball, '#c9a6ff', [0, -0.2, 0.28], [0, 0, 0], [0.36, 0.3, 0.3]), ...both((s) => [part(G.cone, '#5a2fb0', [s * 0.35, 0.62, 0], [0, 0, s * -0.3], [0.2, 0.55, 0.14]), ...eye(s * 0.24, 0.16, 0.46, 0.17), brow(s * 0.25, 0.38, 0.52, 0.3, '#3a1a80'), part(G.cone, '#ffffff', [s * 0.12, -0.36, 0.5], [PI, 0, 0], [0.06, 0.18, 0.06])])], wing: both((s) => [part(G.ball, '#5a2fb0', [s * 1.05, 0.12, -0.05], [0, 0, s * 0.3], [0.66, 0.3, 0.06]), part(G.ball, '#7b4dd8', [s * 1.45, -0.02, -0.03], [0, 0, s * -0.5], [0.42, 0.24, 0.06])]) }),
  disc: () => ({ body: [part(G.ball, '#ff5d7a', [0, -0.1, 0], [0, 0, 0], [1.25, 0.36, 1.1]), part(G.ball, '#ffd6de', [0, -0.28, 0.1], [0, 0, 0], [0.75, 0.26, 0.8]), part(G.ball, '#8ff0ff', [0, 0.26, 0.05], [0, 0, 0], [0.6, 0.55, 0.55]), ...both((s) => eye(s * 0.2, 0.34, 0.55, 0.15)), part(G.cyl, '#5a5f8a', [0, 0.92, 0], [0, 0, 0], [0.04, 0.4, 0.04])], light: [part(G.lowBall, '#ffe14a', [0, 1.15, 0], [0, 0, 0], 0.12), ...[-2, -1, 0, 1, 2].map((k) => part(G.lowBall, k % 2 ? '#46e6ff' : '#ffe14a', [Math.sin(k * 0.55) * 1.14, -0.12, Math.cos(k * 0.55) * 1], [0, 0, 0], 0.12))] }),
  wasp: () => ({ body: [part(G.ball, '#ffc21f', [0, 0, 0], [0, 0, 0], [0.52, 0.85, 0.48]), ...[-0.15, 0.22, 0.52].map((y) => part(G.torus, '#2a2030', [0, y, 0], [PI / 2, 0, 0], [0.49 - Math.max(0, y) * 0.32, 0.46 - Math.max(0, y) * 0.3, 0.42])), part(G.cone, '#2a2030', [0, 1.05, 0], [0, 0, 0], [0.12, 0.5, 0.12]), part(G.ball, '#ffc21f', [0, -0.72, 0.08], [0, 0, 0], [0.42, 0.36, 0.4]), ...both((s) => [...eye(s * 0.2, -0.72, 0.42, 0.15, '#c01030'), brow(s * 0.2, -0.52, 0.48, 0.28, '#2a2030'), part(G.cap(0.03, 0.3), '#2a2030', [s * 0.2, -1.12, 0.1], [0, 0, s * 0.5])])], wing: both((s) => [part(G.ball, '#dff6ff', [s * 0.85, 0.2, -0.1], [0, 0, s * 0.4], [0.62, 0.22, 0.05]), part(G.ball, '#dff6ff', [s * 0.72, -0.12, -0.1], [0, 0, s * -0.2], [0.45, 0.17, 0.05])]) }),
  puff: () => ({ body: [part(G.ball, '#3fb8a0', [0, 0, 0], [0, 0, 0], 0.86), part(G.ball, '#d8fff0', [0, -0.3, 0.4], [0, 0, 0], [0.55, 0.42, 0.5]), ...Array.from({ length: 16 }, (_, k) => { const y = 1 - (k + 0.5) / 8, q = Math.sqrt(1 - y * y), a = k * 2.4, v = new THREE.Vector3(Math.cos(a) * q, y, Math.sin(a) * q), e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), v)); return part(G.cone, '#ff8a1f', v.multiplyScalar(1).toArray(), [e.x, e.y, e.z], [0.14, 0.5, 0.14]); }), ...both((s) => [...eye(s * 0.3, 0.18, 0.74, 0.22), brow(s * 0.32, 0.46, 0.76, 0.36, '#1a6a5a')])] }),
  bomber: () => ({ body: [part(G.ball, '#5b6fa8', [0, 0, 0], [0, 0, 0], [0.95, 2.1, 0.75]), part(G.ball, '#93a7dc', [0, -0.5, 0.35], [0, 0, 0], [0.7, 1.25, 0.55]), part(G.ball, '#46578c', [0, 0.35, -0.1], [0, 0, 0], [3.1, 0.62, 0.2]), part(G.ball, '#46578c', [0, 1.85, 0], [0, 0, 0], [1.25, 0.34, 0.16]), part(G.ball, '#ff5d5d', [0, 1.9, 0.35], [0, 0, 0], [0.1, 0.42, 0.5]), ...both((s) => [part(G.cyl, '#2f3a62', [s * 1.35, -0.05, 0.2], [0, 0, 0], [0.34, 1.1, 0.34]), part(G.cyl, '#2f3a62', [s * 2.3, 0.15, 0.2], [0, 0, 0], [0.27, 0.9, 0.27]), ...eye(s * 0.32, -1.1, 0.78, 0.26), brow(s * 0.34, -0.76, 0.86, 0.46, '#26305a'), part(G.star, '#ffd23d', [s * 1.85, 0.45, 0.24], [0, 0, 0], [0.22, 0.22, 0.12])]), part(G.box, '#ffffff', [0, -1.62, 0.6], [0.4, 0, 0], [0.6, 0.16, 0.12])], light: both((s) => [part(G.ball, '#ff8a1f', [s * 1.35, 0.6, 0.2], [0, 0, 0], [0.22, 0.24, 0.22]), part(G.ball, '#ff8a1f', [s * 2.3, 0.68, 0.2], [0, 0, 0], [0.17, 0.2, 0.17])]) }),
  gold: () => ({ body: [part(G.box, '#ffcf1a', [0, -0.1, 0], [0, 0, 0], [1.3, 1.15, 1.15]), part(G.box, '#ff3d6e', [0, -0.1, 0], [0, 0, 0], [0.3, 1.2, 1.2]), part(G.box, '#ff3d6e', [0, 0.28, 0], [0, 0, 0], [1.38, 0.24, 1.22]), ...both((s) => [part(G.torus, '#ff3d6e', [s * 0.28, 0.72, 0.1], [0, 0, s * 0.6], [0.24, 0.17, 0.3])]), part(G.star, '#ffffff', [0, -0.25, 0.64], [0, 0, 0], 0.26)], wing: both((s) => [part(G.ball, '#fffbe6', [s * 1.15, 0.2, 0], [0, 0, s * 0.45], [0.6, 0.24, 0.1]), part(G.ball, '#ffe9a0', [s * 1.05, -0.05, 0.02], [0, 0, s * 0.1], [0.42, 0.17, 0.09])]) }),
  tower: () => ({ body: [part(G.hex, '#6f7894', [0, 0, 0.35], [PI / 2, 0, 0], [1.3, 0.7, 1.3]), part(G.cyl, '#aeb8d6', [0, 0, 0.85], [PI / 2, 0, 0], [0.95, 0.5, 0.95]), part(G.ball, '#ff6a4a', [0, 0, 1.15], [0, 0, 0], [0.75, 0.75, 0.6]), ...both((s) => eye(s * 0.24, 0.02, 1.62, 0.16))], light: Array.from({ length: 6 }, (_, k) => part(G.lowBall, '#ff3d3d', [Math.cos(k * PI / 3) * 1.12, Math.sin(k * PI / 3) * 1.12, 0.74], [0, 0, 0], 0.11)), spin: [part(G.cyl, '#3a4058', [0, -0.85, 1.1], [0, 0, 0], [0.2, 1.2, 0.2]), part(G.cyl, '#ffd23d', [0, -1.4, 1.1], [0, 0, 0], [0.27, 0.22, 0.27])] }),
};
const BOSSES = [
  () => ({ // Baron Brumm: dickes Brummluftschiff mit Zylinder, Monokel und Schnurrbart
    body: [part(G.ball, '#ffb52e', [0, 0, 0], [0, 0, 0], [3.5, 2.5, 2]), ...[-2.1, -0.95, 0.95, 2.1].map((x) => part(G.torus, '#4a2c1a', [x, 0, -0.1], [0, PI / 2, 0], [1.9 * Math.sqrt(1 - (x / 3.5) ** 2), 2.4 * Math.sqrt(1 - (x / 3.5) ** 2), 0.8])), part(G.ball, '#ffe2a0', [0, -0.75, 1.15], [0, 0, 0], [1.35, 1.05, 1]), part(G.ball, '#ff7a5a', [0, -0.25, 2.15], [0, 0, 0], [0.42, 0.34, 0.32]), ...both((s) => [...eye(s * 0.72, 0.55, 1.75, 0.46), brow(s * 0.78, 1.18, 1.75, 0.95, '#4a2c1a'), part(G.ball, '#4a2c1a', [s * 0.62, -0.72, 2.05], [0, 0, s * 0.35], [0.7, 0.22, 0.2]), part(G.ball, '#4a2c1a', [s * 1.25, -0.5, 1.9], [0, 0, s * 0.95], [0.36, 0.15, 0.15]), part(G.cyl, '#7a4a2a', [s * 3.6, -0.2, 0], [0, 0, PI / 2], [0.3, 0.9, 0.3])]), part(G.torus, '#ffe14a', [0.72, 0.55, 2.02], [0, 0, 0], [0.6, 0.6, 0.35]), part(G.cyl, '#2a2030', [0, 2.35, 0.2], [0, 0, 0], [1.35, 0.16, 1.2]), part(G.cyl, '#2a2030', [0, 3, 0.2], [0, 0, 0], [0.85, 1.25, 0.8]), part(G.cyl, '#ff3d6e', [0, 2.62, 0.2], [0, 0, 0], [0.88, 0.28, 0.83])],
    props: both((s) => [[s * 4.1, -0.2, 0.3]]).map((q) => q) }),
  () => ({ // Käpt’n Käfer: Hirschkäfer mit Mütze
    body: [part(G.ball, '#2fa84a', [0, 0.5, 0], [0, 0, 0], [2.9, 2.4, 1.7]), part(G.box, '#166a30', [0, 0.75, 1.5], [-0.2, 0, 0], [0.12, 3, 0.4]), part(G.ball, '#8fe05a', [-1.35, 1, 1.05], [0, 0, 0.4], [0.7, 0.42, 0.4]), part(G.ball, '#8fe05a', [1.35, 1, 1.05], [0, 0, -0.4], [0.7, 0.42, 0.4]), part(G.ball, '#1a5a34', [0, -1.35, 0.6], [0, 0, 0], [1.6, 1.15, 1.2]), ...both((s) => [...eye(s * 0.62, -1.15, 1.6, 0.42), brow(s * 0.66, -0.62, 1.7, 0.85, '#0c3a1e'), part(G.cap(0.2, 1), '#7a3a1a', [s * 1.15, -2.5, 0.6], [0, 0, s * 0.45]), part(G.cap(0.17, 0.6), '#7a3a1a', [s * 1.0, -3.2, 0.6], [0, 0, s * -0.7]), ...[-0.5, 0.5, 1.5].map((y) => part(G.cap(0.15, 1.1), '#0f4a26', [s * 3, y, -0.2], [0, 0, s * (1.2 - y * 0.35)]))]), part(G.cyl, '#24386e', [0, -0.35, 1.35], [0.5, 0, 0], [1.05, 0.34, 0.8]), part(G.ball, '#ffffff', [0, 0.02, 1.3], [0.3, 0, 0], [1.2, 0.48, 0.85]), part(G.star, '#ffd23d', [0, -0.1, 2.12], [0, 0, 0], [0.26, 0.26, 0.2])],
    wing: both((s) => [part(G.ball, '#d8ffe6', [s * 3.5, 1.4, -0.7], [0, 0, s * 0.5], [2, 0.6, 0.08])]) }),
  () => ({ // Donnerqualle: Glocke mit leuchtenden Fangarmen
    body: [part(new THREE.SphereGeometry(1, 28, 14, 0, PI * 2, 0, PI / 2 + 0.25), '#8a5cf0', [0, 0.1, 0], [0, 0, 0], [3, 2.7, 2.1]), part(G.torus, '#c9a6ff', [0, -0.4, 0], [PI / 2, 0, 0], [2.75, 1.95, 1.2]), part(G.ball, '#5a34b8', [0, -0.4, 0], [0, 0, 0], [2.6, 0.5, 1.8]), ...both((s) => [...eye(s * 0.85, 0.75, 1.85, 0.5), brow(s * 0.9, 1.42, 1.72, 1, '#3a1a80'), part(G.ball, '#ff9ad0', [s * 1.6, 0.05, 1.65], [0, 0, 0], [0.34, 0.22, 0.2])]), part(new THREE.SphereGeometry(1, 16, 8, 0, PI * 2, PI / 2, PI / 2), '#2a1060', [0, 0.15, 2], [-0.2, 0, 0], [0.5, 0.45, 0.25])],
    light: [...[-2, -1, 0, 1, 2].map((k) => part(G.lowBall, '#ffe14a', [k * 0.75, 2.2 - k * k * 0.26, 1.05], [0, 0, 0], 0.2))], arms: [-2, -1.2, -0.4, 0.4, 1.2, 2] }),
  () => ({ // Magmaul: Felsenkopf mit glühendem Maul
    body: [part(G.ball, '#4a3038', [0, 0.2, 0], [0, 0, 0], [2.9, 2.6, 2]), ...Array.from({ length: 13 }, (_, k) => part(G.hex, k % 2 ? '#5f3c3c' : '#38242c', [Math.cos(k * 0.483) * 2.7, 0.3 + Math.sin(k * 0.483) * 2.4, (k % 3) * 0.3], [0.3, 0.2, k * 0.483 - PI / 2], [0.75, 1, 0.75])), ...both((s) => [part(G.cone, '#d8c8b0', [s * 1.9, 2.7, 0.3], [0, 0, s * -0.55], [0.5, 1.9, 0.5]), brow(s * 1, 1.6, 1.75, 1.2, '#241418'), ...[0.35, 1.05].map((x) => part(G.cone, '#fff0d8', [s * x, -0.32, 1.98], [PI, 0, 0], [0.24, 0.62, 0.2])), ...[0.35, 1].map((x) => part(G.cone, '#fff0d8', [s * x, -1.55, 1.7], [0, 0, 0], [0.22, 0.5, 0.2]))])],
    light: [part(G.ball, '#ff6a1a', [0, -0.95, 1.35], [0, 0, 0], [1.55, 0.78, 0.6]), part(G.ball, '#ffd24a', [0, -1, 1.62], [0, 0, 0], [0.95, 0.42, 0.45]), ...both((s) => [part(G.ball, '#ffb02e', [s * 0.95, 0.95, 1.72], [0, 0, s * 0.35], [0.48, 0.3, 0.25]), part(G.box, '#ff5a1a', [s * 2, -0.4, 1.35], [0, s * 0.6, s * 0.6], [0.12, 1.2, 0.15]), part(G.box, '#ff5a1a', [s * 1.7, -1.3, 1.1], [0, s * 0.6, s * -0.4], [0.1, 0.8, 0.15])])] }),
  () => ({ // Kaiser Komet: gekrönter Eisstern mit Ring
    body: [part(G.ball, '#3f7ae8', [0, 0, 0], [0, 0, 0], [2.4, 2.4, 1.8]), part(G.ball, '#8fd0ff', [0, -0.55, 0.9], [0, 0, 0], [1.6, 1.4, 1.1]), ...both((s) => [...eye(s * 0.8, 0.45, 1.65, 0.5, '#7a1fd0'), brow(s * 0.85, 1.12, 1.6, 1, '#1a2f8a'), part(G.ball, '#ffffff', [s * 0.5, -1.35, 1.6], [0, 0, s * -0.5], [0.62, 0.24, 0.22])]), part(G.ball, '#1a2f8a', [0, -0.75, 1.95], [0, 0, 0], [0.62, 0.3, 0.2]), part(G.cyl, '#ffd21f', [0, 2.2, 0.1], [0, 0, 0], [1.35, 0.6, 1.1]), ...[-2, -1, 0, 1, 2].flatMap((k) => [part(G.cone, '#ffd21f', [k * 0.58, 2.95 - Math.abs(k) * 0.06, 0.6 - k * k * 0.14], [0, 0, k * -0.08], [0.27, 1.1, 0.25]), part(G.lowBall, k % 2 ? '#46e6ff' : '#ff3d6e', [k * 0.62, 3.55 - Math.abs(k) * 0.08, 0.6 - k * k * 0.14], [0, 0, 0], 0.16)])],
    light: [], ring: true }),
];
const cache = {};
// body, light, wing und spin werden je Art nur einmal gebaut
function blueprint(key, make) { if (cache[key]) return cache[key]; const m = make(), o = { ...m }; for (const k of ['body', 'light', 'wing', 'spin']) o[k] = m[k]?.length ? keep(fuse(m[k])) : null; return (cache[key] = o); }
// Getroffen: kurz heller, aber nie ganz weiß. Der Endgegner wird dauernd getroffen und soll nicht flackern.
const lit = new THREE.MeshBasicMaterial({ vertexColors: true }), warm = new THREE.MeshBasicMaterial({ vertexColors: true }); lit.color.setScalar(1.9); warm.color.setScalar(1.12);
export class Figure {
  constructor(scene, key, make) {
    const b = blueprint(key, make); this.g = new THREE.Group(); this.key = key; const add = (geo, mat) => { if (!geo) return null; const m = new THREE.Mesh(geo, mat); this.g.add(m); return m; };
    this.body = add(b.body, shiny); this.light = add(b.light, glow); this.wing = add(b.wing, clay); this.spin = add(b.spin, shiny); scene.add(this.g);
    if (b.props) this.props = b.props.map((p) => { const m = mesh([part(box, '#fff0c8', [0, 0, 0], [0.3, 0, 0], [0.16, 2.6, 0.4]), part(G.ball, '#ff3d6e', [0, 0, 0], [0, 0, 0], 0.26)], shiny, false); m.position.set(...(Array.isArray(p[0]) ? p[0] : p)); this.g.add(m); return m; });
    if (b.arms) this.arms = b.arms.map((x) => { const l = Array.from({ length: 6 }, (_, k) => { const m = mesh([part(G.lowBall, k % 2 ? '#c9a6ff' : '#8a5cf0', [0, 0, 0], [0, 0, 0], 0.32 - k * 0.03)], shiny, false); this.g.add(m); return m; }), tip = mesh([part(G.lowBall, '#ffe14a', [0, 0, 0], [0, 0, 0], 0.24)], glow, false); this.g.add(tip); return { x, l: [...l, tip] }; });
    if (b.ring) { this.ring = new THREE.Group(); this.ring.add(mesh([part(new THREE.TorusGeometry(3.6, 0.13, 8, 48), '#46e6ff'), part(new THREE.TorusGeometry(4, 0.06, 6, 48), '#ff5ad0')], glow, false), mesh(Array.from({ length: 10 }, (_, k) => part(G.lowBall, '#cfe8ff', [Math.cos(k * 0.628) * 3.8, Math.sin(k * 0.628) * 3.8, 0], [k, k, 0], [0.34, 0.26, 0.28])), shiny, false)); this.g.add(this.ring); }
  }
  flash(on) { if (this.lit === on) return; this.lit = on; const m = this.key.startsWith('boss') ? warm : lit; this.body.material = on ? m : shiny; if (this.wing) this.wing.material = on ? m : clay; }
  move(t, speed = 1) {
    if (this.wing) { const s = Math.sin(t * 16 * speed); this.wing.scale.set(1, 1 + s * 0.35, 1); this.wing.rotation.x = s * 0.55; }
    this.props?.forEach((m, k) => { m.rotation.x = 0; m.rotation.z = t * 17 * (k ? 1 : -1); });
    this.arms?.forEach(({ x, l }, a) => l.forEach((m, k) => m.position.set(x * (1 + k * 0.05) + Math.sin(t * 2.6 + a + k * 0.7) * 0.12 * k, -0.85 - k * 0.46, 0.3)));
    if (this.ring) this.ring.rotation.set(1.15 + Math.sin(t * 0.6) * 0.15, 0.25, t * 0.8);
  }
}
export const foe = (scene, kind) => new Figure(scene, kind, FOES[kind]);
export const chief = (scene, n) => new Figure(scene, `boss${n}`, BOSSES[n - 1]);

// Leuchtgeschosse: weißer Kern, farbiger Ring, weicher Schein. Alle in einem Zug gezeichnet.
export class Orbs {
  constructor(scene, n = 260) {
    this.n = n; const g = new THREE.PlaneGeometry(2, 2), m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false,
      vertexShader: 'attribute vec3 tint; varying vec3 c; varying vec2 q; void main() { c = tint; q = position.xy; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
      fragmentShader: 'varying vec3 c; varying vec2 q; void main() { float d = length(q); if (d > 1.0) discard; float core = smoothstep(0.34, 0.22, d), ring = smoothstep(0.58, 0.5, d), halo = pow(1.0 - d, 2.0); gl_FragColor = vec4(mix(c * 1.5, vec3(1.7), core), max(ring, halo * 0.75)); }' });
    this.tint = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); g.setAttribute('tint', this.tint); this.m = new THREE.InstancedMesh(g, m, n); this.m.frustumCulled = false; this.m.renderOrder = 7; scene.add(this.m); this.k = 0; this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  begin() { this.k = 0; }
  put(x, y, sx, sy, color, turn = 0, z = 0.5) { if (this.k >= this.n) return; const o = this.o; o.position.set(x, y, z); o.rotation.z = turn; o.scale.set(sx, sy, 1); o.updateMatrix(); this.m.setMatrixAt(this.k, o.matrix); this.c.set(color).toArray(this.tint.array, this.k * 3); this.k++; }
  end() { this.m.count = this.k; this.m.instanceMatrix.needsUpdate = this.tint.needsUpdate = true; }
}
// Viele gleiche Teile in einem Zug: Sterne, Raketen, Brocken
export class Crowd {
  constructor(scene, geo, mat, n) { this.n = n; this.m = new THREE.InstancedMesh(geo, mat, n); this.m.frustumCulled = false; scene.add(this.m); this.k = 0; this.o = new THREE.Object3D(); }
  begin() { this.k = 0; }
  put(x, y, z, rx, ry, rz, s) { if (this.k >= this.n) return; const o = this.o; o.position.set(x, y, z); o.rotation.set(rx, ry, rz); o.scale.setScalar(s); o.updateMatrix(); this.m.setMatrixAt(this.k++, o.matrix); }
  end() { this.m.count = this.k; this.m.instanceMatrix.needsUpdate = true; }
}
export const star = () => part(G.star, '#ffcf1a', [0, 0, 0], [0, 0, 0], 0.5);
export const missile = () => fuse([part(G.ball, '#ffffff', [0, 0, 0], [0, 0, 0], [0.2, 0.55, 0.2]), part(G.cone, '#ff3d6e', [0, 0.55, 0], [0, 0, 0], [0.16, 0.35, 0.16]), ...both((s) => [part(G.cone, '#ff3d6e', [s * 0.2, -0.35, 0], [0, 0, 0], [0.14, 0.35, 0.06])])]);
export const rock = () => fuse([part(G.lowBall, '#6a4038', [0, 0, 0], [0, 0, 0], [0.7, 0.8, 0.7]), part(G.lowBall, '#8a5548', [0.25, 0.25, 0.3], [0, 0, 0], 0.4), part(G.lowBall, '#4a2a28', [-0.3, -0.25, 0.3], [0, 0, 0], 0.36)]);
export const shell = () => fuse([part(G.ball, '#2f3450', [0, 0, 0], [0, 0, 0], 0.46), part(G.torus, '#ff5d5d', [0, 0, 0], [PI / 2, 0, 0], [0.42, 0.42, 0.4])]);
// Begleiter: kleiner Stern mit Düsen
export const buddy = (i) => { const g = mesh([part(G.star, '#ffd21f', [0, 0, 0], [0, 0, 0], [0.62, 0.62, 0.8]), ...both((s) => [part(G.ball, HEROES[i].color, [s * 0.62, -0.1, 0], [0, 0, s * 0.4], [0.32, 0.16, 0.12]), part(G.lowBall, '#1c1430', [s * 0.16, 0.05, 0.26], [0, 0, 0], [0.06, 0.09, 0.05])])], shiny, false); g.visible = false; return g; };

// Extras in Seifenblasen, mit Namen darunter
const flat = (pts, depth = 0.24) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.06, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return g; };
export const EXTRAS = { gun: ['Feuerkraft', '#ff8a1f'], rocket: ['Raketen', '#ff3d6e'], shield: ['Schild', '#46c8ff'], drone: ['Begleiter', '#ffd21f'], bomb: ['Superbombe', '#b58bff'], heart: ['Herz', '#ff5d7a'] };
const heart = () => { const s = new THREE.Shape(); s.moveTo(0, -0.85); s.bezierCurveTo(-1.3, 0.05, -0.85, 0.95, -0.35, 0.8); s.bezierCurveTo(-0.1, 0.72, 0, 0.5, 0, 0.4); s.bezierCurveTo(0, 0.5, 0.1, 0.72, 0.35, 0.8); s.bezierCurveTo(0.85, 0.95, 1.3, 0.05, 0, -0.85); const g = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 }); g.translate(0, 0, -0.12); return g; };
const ICONS = {
  gun: () => [-1, 0, 1].flatMap((k) => [part(G.cap(0.15, 0.7), '#ffb02e', [k * 0.45, k ? -0.15 : 0.15, 0], [0, 0, 0]), part(G.cone, '#ffffff', [k * 0.45, (k ? -0.15 : 0.15) + 0.6, 0], [0, 0, 0], [0.17, 0.4, 0.17])]),
  rocket: () => [part(G.ball, '#ffffff', [0, 0, 0], [0, 0, 0], [0.36, 0.8, 0.36]), part(G.cone, '#ff3d6e', [0, 0.78, 0], [0, 0, 0], [0.26, 0.5, 0.26]), part(G.ball, '#46c8ff', [0, 0.2, 0.3], [0, 0, 0], 0.14), ...both((s) => [part(G.cone, '#ff3d6e', [s * 0.38, -0.5, 0], [0, 0, s * 0.4], [0.2, 0.5, 0.1])])],
  shield: () => [part(flat([[-0.7, 0.75], [0, 0.9], [0.7, 0.75], [0.66, 0], [0.4, -0.55], [0, -0.9], [-0.4, -0.55], [-0.66, 0]]), '#2f8cff'), part(G.star, '#ffffff', [0, 0.05, 0.25], [0, 0, 0], 0.38)],
  drone: () => [part(G.star, '#ffd21f', [0, 0, 0], [0, 0, 0], 0.72), ...both((s) => [part(G.lowBall, '#1c1430', [s * 0.18, 0.05, 0.26], [0, 0, 0], [0.08, 0.12, 0.05]), part(G.ball, '#ffffff', [s * 0.78, -0.05, 0], [0, 0, s * 0.4], [0.34, 0.17, 0.1])])],
  bomb: () => [part(G.ball, '#4a3a8a', [0, -0.12, 0], [0, 0, 0], 0.68), part(G.cyl, '#cfc4ff', [0.3, 0.52, 0], [0, 0, -0.5], [0.2, 0.25, 0.2]), part(G.lowBall, '#ffd21f', [0.5, 0.82, 0], [0, 0, 0], 0.18), part(G.star, '#ffd21f', [0, -0.12, 0.62], [0, 0, 0], 0.3)],
  heart: () => [part(heart(), '#ff3d6e')],
};
const labels = {};
function label(k) { if (labels[k]) return labels[k]; const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 400; c.height = 96; x.font = '60px Bagel, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#1d1633'; x.fillStyle = '#ffffff'; x.strokeText(EXTRAS[k][0], 200, 50); x.fillText(EXTRAS[k][0], 200, 50); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (labels[k] = t); }
export function bubble() {
  const g = new THREE.Group(), icons = {}, ball = new THREE.Mesh(new THREE.SphereGeometry(1.35, 24, 16), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending })), ring = new THREE.Mesh(new THREE.TorusGeometry(1.38, 0.07, 8, 40), new THREE.MeshBasicMaterial());
  for (const k in ICONS) { icons[k] = mesh(ICONS[k](), shiny, false); g.add(icons[k]); } g.add(ball, ring);
  const name = new THREE.Sprite(new THREE.SpriteMaterial({ transparent: true, depthTest: false, color: '#e8e8e8' })); name.scale.set(4.4, 1.06, 1); name.position.y = -1.85; name.renderOrder = 9; g.add(name); g.visible = false;
  g.userData = { show(kind, t) { if (this.kind !== kind) { this.kind = kind; for (const k in icons) icons[k].visible = k === kind; ball.material.color.set(EXTRAS[kind][1]); ring.material.color.set(EXTRAS[kind][1]).multiplyScalar(1.6); name.material.map = label(kind); name.material.needsUpdate = true; } icons[kind].rotation.y = Math.sin(t * 3) * 0.6; ring.rotation.z = t; g.scale.setScalar(1 + Math.sin(t * 6) * 0.05); } }; return g;
}
// Strahl des Endgegners: erst dünn und blinkend, dann breit
export function ray() { const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending, uniforms: { c: { value: new THREE.Color('#ff3d9a') }, k: { value: 0 }, t: { value: 0 } }, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'uniform vec3 c; uniform float k, t; varying vec2 v; void main() { float d = abs(v.x - 0.5) * 2.0, w = 0.75 + 0.25 * sin(v.y * 60.0 + t * 40.0); gl_FragColor = vec4((c * pow(1.0 - d, 1.5) * 2.0 * w + vec3(2.0) * smoothstep(0.35, 0.1, d) * k) * mix(0.55, 1.0, k), 1.0); }' })); m.renderOrder = 6; m.visible = false; return m; }
