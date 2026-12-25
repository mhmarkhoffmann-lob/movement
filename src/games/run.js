// Abenteuerlauf: auf der Stelle laufen, hüpfen, ducken, zur Seite springen. Zu zweit als Rennen.
import { THREE, G, part, fuse, mesh, clay, shiny, glow, bend, rng, sun, Confetti, backdrop, clamp, damp, mix, dispose } from '../kit.js';
import { Hero } from '../characters.js';
import { Level } from '../levels.js';
import { CHASERS, LAND, SETS, WORLDS } from './worlds.js';

const LENGTH = 720, BIOME = 240, LANE = 2.1, CHUNK = 60, AHEAD = 130;
const LONGER = 180, FAR = AHEAD + 12; // So viel länger wird die Strecke je Level, umgebaut wird nur außer Sicht
const PENG = 30; // Punktabzug beim Zusammenstoß
const CHASE = [[196, 262], [426, 492], [628, 694]]; // Streckenteile, in denen der Verfolger kommt

const SKY_DOWN = { volcano: 44, lab: 26, space: 28, jungle: 8 }; // So weit rutscht das Himmelsbild nach unten, damit sein Horizont zur Strecke passt

let geo, landGeo = {}; // Bauteile werden einmal erzeugt und von beiden Bildschirmhälften genutzt
function parts() {
  if (geo) return geo;
  const r = rng(5);
  const tree = (c1, c2) => fuse([part(G.cyl, '#8a4b2b', [0, 1, 0], [0, 0, 0], [0.28, 2, 0.28]), part(G.lowBall, c1, [0, 2.9, 0], [0, 0, 0], [1.5, 1.35, 1.5]), part(G.lowBall, c2, [0.8, 2.3, 0.4], [0, 0, 0], 0.85), part(G.lowBall, c2, [-0.85, 2.5, -0.2], [0, 0, 0], 0.9), part(G.lowBall, '#ff4f6d', [0.5, 3, 1.3], [0, 0, 0], 0.17), part(G.lowBall, '#ff4f6d', [-0.7, 2.7, 0.95], [0, 0, 0], 0.17), part(G.lowBall, '#ff4f6d', [0.1, 3.7, 1.05], [0, 0, 0], 0.17)]);
  const lolly = (a, b) => fuse([part(G.cyl, '#ffffff', [0, 1.1, 0], [0, 0, 0], [0.09, 2.2, 0.09]), part(G.cyl, a, [0, 2.6, 0], [Math.PI / 2, 0, 0], [0.85, 0.24, 0.85]), part(G.torus, b, [0, 2.6, 0], [0, 0, 0], [0.5, 0.5, 0.55])]);
  const shroom = (c) => fuse([part(G.cyl, '#fff3dc', [0, 0.55, 0], [0, 0, 0], [0.32, 1.1, 0.32]), part(new THREE.SphereGeometry(1, 18, 10, 0, 6.3, 0, 1.6), c, [0, 1, 0], [0, 0, 0], [1.1, 0.8, 1.1]), ...[[0.5, 1.6, 0.5], [-0.6, 1.55, 0.3], [0, 1.78, 0.1]].map((p) => part(G.lowBall, '#ffffff', p, [0, 0, 0], [0.2, 0.12, 0.2]))]);
  const crystal = (c, d) => fuse([[0, 0, 1.0, 3.2, 0], [0.8, 0.2, 0.6, 2.0, -0.35], [-0.8, 0.1, 0.65, 2.3, 0.35], [0.2, 0.8, 0.45, 1.3, 0.1]].flatMap(([x, z, w, h, t], i) => { const g = new THREE.CylinderGeometry(0.5, 0.62, 1, 6), tip = new THREE.ConeGeometry(0.5, 1, 6); const cc = i % 2 ? d : c; const s = Math.sin(t), k = Math.cos(t); return [part(g, cc, [x - s * h * 0.35, h * 0.35 * k, z], [0, 0, t], [w, h * 0.7, w]), part(tip, '#eafcff', [x - s * h * 0.85, h * 0.85 * k, z], [0, 0, t], [w, h * 0.3, w])]; }));
  const pine = () => fuse([part(G.cyl, '#6b3f2a', [0, 0.5, 0], [0, 0, 0], [0.25, 1, 0.25]), ...[0, 1, 2].flatMap((i) => [part(G.cone, '#2f8f6b', [0, 1.6 + i * 0.95, 0], [0, 0, 0], [1.45 - i * 0.36, 1.7, 1.45 - i * 0.36]), part(G.cone, '#ffffff', [0, 1.98 + i * 0.95, 0], [0, 0, 0], [1.08 - i * 0.3, 1.0, 1.08 - i * 0.3])])]);
  const snowman = () => fuse([part(G.ball, '#ffffff', [0, 0.7, 0], [0, 0, 0], 0.85), part(G.ball, '#ffffff', [0, 1.85, 0], [0, 0, 0], 0.6), part(G.ball, '#ffffff', [0, 2.7, 0], [0, 0, 0], 0.44), part(G.cone, '#ff8a1f', [0, 2.7, 0.62], [Math.PI / 2, 0, 0], [0.1, 0.5, 0.1]), part(G.lowBall, '#22193c', [-0.16, 2.84, 0.38], [0, 0, 0], 0.06), part(G.lowBall, '#22193c', [0.16, 2.84, 0.38], [0, 0, 0], 0.06), part(G.torus, '#ff3d5a', [0, 2.32, 0], [Math.PI / 2, 0, 0], [0.42, 0.42, 0.5]), part(G.cyl, '#22193c', [0, 3.2, 0], [0, 0, 0], [0.33, 0.5, 0.33]), part(G.cyl, '#22193c', [0, 3, 0], [0, 0, 0], [0.52, 0.07, 0.52])]);
  const hill = (c) => fuse([part(G.ball, c, [0, 0, 0], [0, 0, 0], [7, 3.6, 6])]);

  const bones = () => fuse([...[0, 1, 2, 3].flatMap((k) => [-1, 1].map((q) => part(new THREE.TorusGeometry(1, 0.1, 6, 12, 1.7), '#fff3dc', [0, 0.2, k * 0.6 - 0.9], [0, 0, q < 0 ? 1.44 : 0], [1.0 - k * 0.12, 1.2 - k * 0.12, 1.2]))), part(G.box, '#fff3dc', [0, 1.4, 0], [0.1, 0, 0], [0.2, 0.2, 2.4])]);
  const log = (bark, cut, moss) => fuse([part(G.cyl, bark, [0, 0.42, 0], [0, 0, Math.PI / 2], [0.42, 6.6, 0.42]), part(G.cyl, cut, [3.31, 0.42, 0], [0, 0, Math.PI / 2], [0.34, 0.04, 0.34]), part(G.cyl, cut, [-3.31, 0.42, 0], [0, 0, Math.PI / 2], [0.34, 0.04, 0.34]), ...[-2, 0.4, 2.2].map((x) => part(G.lowBall, moss, [x, 0.74, 0.05], [0, 0, 0], [0.6, 0.18, 0.36]))]);
  const arch = (post, bar, deco) => fuse([part(G.cyl, post, [-3.6, 1.8, 0], [0, 0, 0], [0.34, 3.6, 0.34]), part(G.cyl, post, [3.6, 1.8, 0], [0, 0, 0], [0.34, 3.6, 0.34]), part(G.box, bar, [0, 2.35, 0], [0, 0, 0], [7.4, 1.5, 0.6]), ...[-2.4, -0.8, 0.8, 2.4].map((x, i) => part(G.box, i % 2 ? '#ffffff' : deco, [x, 2.35, 0.27], [0, 0, 0.5], [0.55, 1.75, 0.16])), part(G.lowBall, deco, [-3.6, 3.7, 0], [0, 0, 0], 0.5), part(G.lowBall, deco, [3.6, 3.7, 0], [0, 0, 0], 0.5)]);
  const block = (c, d, s) => fuse([part(G.box, c, [0, 1.1, 0], [0, 0, 0], [1.9, 2.2, 1.5]), part(G.box, d, [0, 2.15, 0], [0, 0, 0], [2.05, 0.35, 1.65]), part(G.ball, '#ffffff', [-0.38, 1.35, 0.76], [0, 0, 0], [0.27, 0.32, 0.1]), part(G.ball, '#ffffff', [0.38, 1.35, 0.76], [0, 0, 0], [0.27, 0.32, 0.1]), part(G.ball, '#1c1430', [-0.33, 1.3, 0.84], [0, 0, 0], [0.12, 0.16, 0.06]), part(G.ball, '#1c1430', [0.33, 1.3, 0.84], [0, 0, 0], [0.12, 0.16, 0.06]), part(G.box, s, [-0.4, 1.8, 0.8], [0, 0, -0.35], [0.6, 0.14, 0.12]), part(G.box, s, [0.4, 1.8, 0.8], [0, 0, 0.35], [0.6, 0.14, 0.12]), part(G.box, '#1c1430', [0, 0.72, 0.76], [0, 0, 0], [0.75, 0.16, 0.08])]);
  const gate = (c, d) => fuse([part(G.cyl, c, [-5, 3, 0], [0, 0, 0], [0.7, 6, 0.7]), part(G.cyl, c, [5, 3, 0], [0, 0, 0], [0.7, 6, 0.7]), part(new THREE.TorusGeometry(5, 0.7, 10, 24, Math.PI), d, [0, 6, 0]), part(G.star, '#ffd21f', [0, 11.2, 0.6], [0, 0, 0], 1.3), part(G.ball, d, [-5, 0.3, 0], [0, 0, 0], [1.3, 0.8, 1.3]), part(G.ball, d, [5, 0.3, 0], [0, 0, 0], [1.3, 0.8, 1.3])]);
  const check = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) check.push(part(G.box, (i + j) % 2 ? '#ffffff' : '#1c1430', [-5.5 + i, 6.2 + j * 0.8, 0], [0, 0, 0], [1, 0.8, 0.4]));

  const blade = new THREE.ConeGeometry(1, 1, 5), dot = new THREE.IcosahedronGeometry(1, 1);
  const ground = (b) => {
    const a = [], c = LAND[b], rr = rng(c.name.length + 9);
    const flat = (w, x, y, col, n) => { for (let i = 0; i < n; i++) { const g = new THREE.PlaneGeometry(w, CHUNK / n, w > 20 ? 6 : 1, Math.max(1, Math.round(30 / n))); a.push(part(g, Array.isArray(col) ? col[i % 2] : col, [x, y, -CHUNK / n * (i + 0.5)], [-Math.PI / 2, 0, 0])); } };
    flat(110, 0, -0.06, c.grass, 10);
    flat(LANE * 3 + 0.9, 0, 0, c.gap, 1);
    // Pflastersteine, jeder etwas anders
    const stone = new THREE.CylinderGeometry(0.86, 1, 1, 9), tint = c.path.concat(c.path[2] ? [] : c.path);
    for (let i = 0; i < 40; i++) for (let j = 0; j < 5; j++) { const x = (j - 2) * 1.36 + (i % 2 ? 0.34 : -0.34) + (rr() - 0.5) * 0.16; a.push(part(stone, tint[Math.floor(rr() * tint.length)], [clamp(x, -3.05, 3.05), 0.02, -i * 1.5 - 0.75 + (rr() - 0.5) * 0.14], [0, rr() * 6, 0], [0.7 + rr() * 0.07, 0.09, 0.74 + rr() * 0.06])); }
    for (let i = 0; i < 150; i++) { const s = i % 2 ? 1 : -1, x = s * (4.4 + rr() * rr() * 16), z = -rr() * CHUNK; if (i % 3) a.push(...[-0.25, 0.05, 0.3].map((t) => part(blade, c.tuft, [x + t * 0.35, 0.12, z], [0, 0, -t], [0.07, 0.42, 0.07]))); else a.push(part(dot, c.dots[i % c.dots.length], [x, 0.16, z], [0, 0, 0], [0.15, 0.13, 0.15])); }
    for (const s of [-1, 1]) for (let i = 0; i < 30; i++) a.push(part(G.box, c.edge, [s * (LANE * 1.5 + 0.55), 0.1, -i * 2 - 1], [0, rr() * 0.3, 0], [0.5, 0.34, 1.5]));
    return fuse(a);
  };
  const coin = fuse([part(G.star, '#ffcf1a', [0, 0, 0], [0, 0, 0], 0.4)]);
  const turbo = fuse([part(G.star, '#ff3d9a', [0, 0, 0], [0, 0, 0], 0.62), part(G.star, '#ffffff', [0, 0, 0.02], [0, 0, 0], [0.34, 0.34, 0.75])]);
  geo = {
    ground,
    props: {
      meadow: [tree('#4fbf4a', '#79d455'), tree('#ff9ed0', '#ffc2e2'), lolly('#ff5d8f', '#ffffff'), lolly('#36c5f0', '#fff36b'), shroom('#ff4d5e'), hill('#86d24c')],
      cave: [crystal('#4be0ff', '#a26bff'), crystal('#ff6bd0', '#8f7bff'), crystal('#7dffcf', '#49b5ff'), shroom('#36e0ff'), shroom('#ff70e0'), hill('#41298a')],
      snow: [pine(), pine(), snowman(), pine(), crystal('#c9f1ff', '#9adcff'), hill('#ffffff')],
      ice: [pine(), crystal('#8fe6ff', '#c9f6ff'), snowman(), bones(), crystal('#b8c6ff', '#e6f6ff'), hill('#eaf5ff')],
    },
    log: { meadow: log('#9a5530', '#f3c98b', '#6cc24a'), cave: log('#7f6bff', '#d7f8ff', '#46e6ff'), snow: log('#7a4a33', '#f0cfa0', '#ffffff'), ice: log('#7a4a33', '#f0cfa0', '#ffffff') },
    arch: { meadow: arch('#ff5d8f', '#ffd23d', '#ff5d8f'), cave: arch('#46e6ff', '#5b3fd0', '#ff70e0'), snow: arch('#d9483b', '#3aa6e8', '#d9483b'), ice: arch('#fff3dc', '#4fb4e8', '#ff7a1f') },
    block: { meadow: block('#ff7a3d', '#ffd23d', '#a83212'), cave: block('#e14fd0', '#46e6ff', '#5c1470'), snow: block('#58b8f5', '#ffffff', '#1d4f8f'), ice: block('#6fd3f7', '#ffffff', '#1d4f8f') },
    gate: { meadow: gate('#ff8ac0', '#ffd23d'), cave: gate('#5b3fd0', '#46e6ff'), snow: gate('#ffffff', '#7cc8f5'), ice: gate('#fff3dc', '#7cc8f5') },
    finish: fuse([part(G.cyl, '#ff3d6e', [-6, 4.3, 0], [0, 0, 0], [0.4, 8.6, 0.4]), part(G.cyl, '#ff3d6e', [6, 4.3, 0], [0, 0, 0], [0.4, 8.6, 0.4]), ...check, part(G.star, '#ffd21f', [0, 9.6, 0], [0, 0, 0], 1.1)]),
    coin, turbo,
  };
  const keep = (g) => { if (g.isBufferGeometry) g.userData.keep = true; else if (typeof g === 'object') Object.values(g).forEach(keep); };
  keep(geo);
  return geo;
}
// Extras: Turbo, Magnet und Schutzblase wechseln sich ab, jedes schwebt in einer leuchtenden Blase
const POWER = {
  turbo: { name: 'Turbo!', c: '#ff3d9a', geo: () => parts().turbo },
  magnet: { name: 'Magnet!', c: '#46b4ff', sec: 8, geo: () => fuse([part(new THREE.TorusGeometry(0.36, 0.13, 10, 20, Math.PI), '#ff3d4a', [0, 0.05, 0]), ...[-0.36, 0.36].flatMap((x) => [part(G.cyl, '#ff3d4a', [x, -0.08, 0], [0, 0, 0], [0.13, 0.28, 0.13]), part(G.cyl, '#f4f8ff', [x, -0.32, 0], [0, 0, 0], [0.135, 0.22, 0.135])])]) },
  shield: { name: 'Schutzblase!', c: '#5ff0c8', geo: () => fuse([part(G.ball, '#5ff0c8', [0, 0, 0], [0, 0, 0], [0.42, 0.46, 0.16]), part(G.star, '#ffffff', [0, 0.02, 0.14], [0, 0, 0], 0.24)]) },
};
const BUB = {}, POWERS = Object.keys(POWER), gemGeo = () => fuse([part(new THREE.OctahedronGeometry(1, 0), '#5ae6ff', [0, 0, 0], [0, 0, 0], [0.4, 0.56, 0.4]), part(new THREE.OctahedronGeometry(1, 0), '#e6fcff', [0, 0.1, 0], [0, 0.8, 0], [0.3, 0.4, 0.3])]);
const bonus = {}; // einmal gebaut
const bonusGeo = (k) => { const g = (bonus[k] ||= k === 'gem' ? gemGeo() : POWER[k].geo()); g.userData.keep = true; return g; };
const bubble = (color, k = 1) => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uBend: bend, c: { value: new THREE.Color(color) }, k: { value: k } },
  vertexShader: 'uniform vec2 uBend; varying vec3 n, e; void main() { n = normalMatrix * normal; vec4 p = modelViewMatrix * vec4(position, 1.0); e = -p.xyz; float zz = p.z * p.z; p.x += uBend.x * zz; p.y -= uBend.y * zz; gl_Position = projectionMatrix * p; }',
  fragmentShader: 'uniform vec3 c; uniform float k; varying vec3 n, e; void main() { float f = 1.0 - abs(dot(normalize(n), normalize(e))); gl_FragColor = vec4(c * (pow(f, 2.2) * 1.5 + 0.1) * k, 1.0); }' });
const shell = new THREE.SphereGeometry(1, 24, 16); shell.userData.keep = true;

// Was am Himmel vorbeizieht: Ballons, Vögel oder Sternschnuppen, je nach Welt
const FLY = { stars: ['balloon', ['#ff5d7a', '#ffd23d', '#36c5f0']], ice: ['bird', ['#ffffff', '#bfe6ff', '#ffffff']], volcano: ['comet', ['#ff8a2a', '#ffd23d', '#ff5a2a']], lab: ['balloon', ['#b58bff', '#ff8ac8', '#5af0b0']], space: ['comet', ['#7df0ff', '#ff9ae0', '#fff3b0']], jungle: ['bird', ['#ff4d5e', '#36c5f0', '#ffd23d']] };
class Flyers {
  constructor(scene, world, seed) {
    const [kind, cols] = FLY[Object.keys(WORLDS).find((k) => WORLDS[k] === world)]; this.kind = kind; const r = rng(seed + 77);
    this.l = Array.from({ length: kind === 'comet' ? 3 : 6 }, (_, i) => {
      const c = cols[i % 3], g = new THREE.Group(), u = (g.userData = { x: (i % 2 ? 1 : -1) * (9 + r() * 22), y: 9 + r() * 9, z: 30 + r() * 80, p: r() * 6, v: 0.7 + r() * 0.6, c });
      if (kind === 'balloon') g.add(mesh([...Array.from({ length: 8 }, (_, k) => part(new THREE.SphereGeometry(1.7, 5, 12, k * Math.PI / 4, Math.PI / 4), k % 2 ? c : '#fff6e0', [0, 0, 0], [0, 0, 0], [1, 1.15, 1])), part(G.cone, c, [0, -1.9, 0], [Math.PI, 0, 0], [0.7, 0.8, 0.7]), part(G.box, '#9a5a30', [0, -2.9, 0], [0, 0, 0], [0.8, 0.55, 0.8])], shiny, false));
      else if (kind === 'bird') { g.add(mesh([part(G.ball, c, [0, 0, 0], [0, 0, 0], [0.3, 0.27, 0.62]), part(G.ball, c, [0, 0.2, 0.6], [0, 0, 0], 0.26), part(G.cone, '#ffb02e', [0, 0.17, 0.95], [Math.PI / 2, 0, 0], [0.09, 0.32, 0.09]), part(G.ball, c, [0, 0.02, -0.75], [0, 0, 0], [0.2, 0.05, 0.36])], clay, false)); u.wings = [-1, 1].map((s) => { const w = new THREE.Group(); w.add(mesh([part(G.ball, c, [s * 0.68, 0, 0], [0, s * 0.25, 0], [0.75, 0.05, 0.3]), part(G.ball, '#fff6e0', [s * 1.15, 0.01, -0.1], [0, s * 0.35, 0], [0.36, 0.045, 0.2])], clay, false)); g.add(w); return w; }); }
      else g.add(mesh([part(G.lowBall, c, [0, 0, 0], [0, 0, 0], 0.42)], glow, false));
      scene.add(g); return g;
    });
  }
  update(dt, t, z, fx) {
    for (const g of this.l) {
      const u = g.userData;
      if (this.kind === 'comet') { u.t = (u.t ?? u.p * 0.7) - dt; const k = u.t; g.visible = k < 0; if (k < -1.7) { u.t = 1.5 + Math.random() * 4; u.x = (Math.random() - 0.3) * 50; u.z = 50 + Math.random() * 40; } if (k < 0) { g.position.set(u.x + k * 22, 24 + k * 9, z - u.z); fx.sparks.one(g.position.x, g.position.y, g.position.z, 3, 1, 0, u.c, 1.1, 0.7, 0); } continue; }
      const fly = this.kind === 'bird'; u.x += dt * u.v * (fly ? 5 : 0.6); if (u.x > 38) u.x = -38;
      const d = ((u.z - (fly ? t * 2 : 0) + z) % 95 + 95) % 95; g.position.set(u.x, u.y + Math.sin(t * u.v + u.p) * 0.7, z - 24 - d);
      if (fly) { g.rotation.y = Math.PI / 2; u.wings.forEach((w, i) => { w.rotation.z = (i ? 1 : -1) * Math.sin(t * 9 * u.v + u.p) * 0.65; }); } else g.rotation.y = t * 0.2 + u.p;
    }
  }
}
// Fahrtstreifen links und rechts, sie zeigen das Tempo
class Rush {
  constructor(scene, n = 44) {
    this.n = n; this.seed = Array.from({ length: n }, () => [Math.random() * 6.283, 3.6 + Math.random() * 3.5, Math.random() * 40]); const g = new THREE.BufferGeometry(); this.p = new THREE.BufferAttribute(new Float32Array(n * 6), 3); g.setAttribute('position', this.p);
    this.m = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.m.frustumCulled = false; scene.add(this.m);
  }
  update(dt, k, cam, dist, boost) {
    this.k = damp(this.k || 0, k, 5, dt); this.m.visible = this.k > 0.03; if (!this.m.visible) return; this.m.material.opacity = this.k * 0.5; this.m.material.color.set(boost ? '#ff9ad8' : '#ffffff');
    this.seed.forEach(([a, r, o], i) => { const z = 8 - (((o - dist * 1.7) % 40) + 40) % 40, x = Math.cos(a) * r * 1.3, y = Math.abs(Math.sin(a)) * r * 0.9 - 1.2; this.p.array.set([cam.x + x, cam.y + y, cam.z + z - 8, cam.x + x, cam.y + y, cam.z + z - 8 - 1.5 - this.k * 3], i * 6); }); this.p.needsUpdate = true;
  }
}

// Bauteile einer Umgebung, erst gebaut, wenn eine Welt sie braucht
function kitOf(set) {
  const g = parts(); if (g.props[set]) return;
  const k = SETS[set]();
  for (const n of ['props', 'log', 'arch', 'block', 'gate']) { g[n][set] = k[n]; [k[n]].flat().forEach((q) => { q.userData.keep = true; }); }
  (g.style ||= {})[set] = k;
}
function groundOf(name) { const g = (landGeo[name] ||= parts().ground(name)); g.userData.keep = true; return g; }

// Der n-te Streckenteil, in dem der Verfolger kommt. Die Strecke wiederholt ihre drei Landschaften.
export function chaseZone(n) { return CHASE[n % 3].map((z) => z + LENGTH * Math.floor(n / 3)); }
const chaseAt = (a, b) => { for (let n = 0; ; n++) { const q = chaseZone(n); if (q[0] > b) return null; if (q[1] > a) return q; } };

// Baut die Strecke von from bis to. Höhere Level: Hindernisse stehen dichter, ab Level 3 kommen auch zwei kurz nacheinander.
// Der Abstand bleibt immer groß genug zum Reagieren. Mit gleichem seed und Level entsteht dieselbe Strecke.
export function course(seed, easy, avalanche = false, { from = 0, to = LENGTH, level = 1 } = {}) {
  const r = rng(seed + level * 7919 + Math.round(from)), list = [], gap = Math.max(easy ? 20 : 17, (easy ? 30 : 23) * 0.92 ** (level - 1)), close = Math.max(easy ? 15 : 13, gap * 0.6);
  const coins = (z, lane, n, arc) => { for (let i = 0; i < n; i++) list.push({ type: 'coin', z: z + i * 1.9, lane, y: arc ? 1 + Math.sin(((i + 0.5) / n) * Math.PI) * 1.7 : 1 }); };
  if (!from) coins(16, 0, 6);
  const intro = from ? [] : ['log', 'arch', 'side', 'log', 'side', 'arch'];
  let z = from ? from + 6 : 48, i = 0, lastType = '', pair = false;
  while (z < to - 30) {
    let type = intro[i] || ['log', 'arch', 'side', 'side', 'log'][Math.floor(r() * 5)];
    if (type === lastType && type !== 'side') type = 'side';
    lastType = type;
    if (Math.abs(((z + BIOME / 2) % BIOME) - BIOME / 2) < 9) z += 12; // Platz für das Tor
    const run = avalanche && chaseAt(z - 14, z + 12);
    if (run) { z = run[1] + 16; pair = false; continue; }
    const second = pair; pair = !second && level >= 3 && r() < Math.min(0.5, 0.12 * (level - 1));
    if (type === 'side') {
      const mid = r() < Math.max(0.1, 0.4 - level * 0.05);
      const free = mid ? [-1, 1] : [r() < 0.5 ? -1 : 1];
      const blocked = [-1, 0, 1].filter((l) => !free.includes(l));
      list.push({ type, z, blocked, free });
      coins(z - 5, free[Math.floor(r() * free.length)], pair ? 4 : 6);
    } else {
      list.push({ type, z });
      if (type === 'log') coins(z - 4.6, 0, 6, true); else if (!pair) coins(z + 5, 0, 4);
    }
    if (pair) { z += close; i++; continue; }
    if (i % 6 === 5) list.push({ type: 'turbo', z: z + gap * 0.5, lane: 0, y: 1.1 });
    else if (r() < 0.6) coins(z + gap * 0.42, Math.floor(r() * 3) - 1, gap < 24 ? 3 : 4);
    z += gap * (0.9 + r() * 0.25); i++;
  }
  return list.filter((o) => o.z < to - 8 && !(avalanche && chaseAt(o.z - 6, o.z + 6))).sort((a, b) => a.z - b.z);
}

// Was den Kindern nachrollt: Lawine, Lava, Schaum, Asteroiden oder Rollsteine. In der Zeit schaut die Kamera nach hinten.
class Chaser {
  constructor(scene, info) {
    const look = CHASERS[info.look], geo = look.geo(), r = rng(12), rows = look.rows || 4, [lo, hi] = look.size;
    this.info = info; this.g = new THREE.Group(); this.g.visible = false; scene.add(this.g); this.balls = [];
    for (let i = 0; i < look.n; i++) {
      const row = i % rows, big = rows < 4, x = big ? ((i / look.n) * 2 - 1) * 15 + (r() - 0.5) : (r() - 0.5) * 30, s = lo + r() * (hi - lo), m = new THREE.Mesh(geo[i % 3], look.shiny ? shiny : clay);
      m.position.set(x, big ? s * 0.95 + row * 2.6 : row * 1.9 + s * 0.6 - Math.abs(x) * 0.06 + (look.air || 0) * r(), row * 1.7 + r()); m.scale.setScalar(s); m.castShadow = row < 2;
      m.userData = { y: m.position.y, v: big ? 3.2 : 2 + r() * 3, p: r() * 6, hop: big ? 0.18 : 0.35 }; this.g.add(m); this.balls.push(m);
    }
    this.gap = 0; this.on = false; this.next = 0; this.view = 0;
  }
}

class Track {
  constructor(app, i, seed, world) {
    this.seed = seed; this.end = LENGTH; this.level = new Level(app, i, 'run'); this.levelAt = 0; this.out = 0;
    world.lands.forEach((n) => kitOf(LAND[n].set)); const g = parts();
    const lands = (this.lands = world.lands.map((n) => LAND[n])); this.world = world;
    this.app = app; this.i = i; this.motion = app.tracker.players[i];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(this.lands[0].fog);
    this.scene.fog = new THREE.Fog(this.lands[0].fog, 45, AHEAD);
    this.light = sun(this.scene);
    this.skies = lands.map((l, i) => { const m = backdrop(this.scene, `assets/sky-${l.back}.jpg`, { radius: 200, height: 186, y: 65 - (SKY_DOWN[l.back] || 0), arc: Math.PI * 1.25 }); m.material.transparent = true; m.material.opacity = i ? 0 : 1; if (l.tint) m.material.color.set(l.tint); m.userData.y = m.position.y; return m; });
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.1, 420);
    this.hero = new Hero(i, world.cast[i]); this.hero.root.rotation.y = Math.PI; this.scene.add(this.hero.root);
    this.fx = new Confetti(this.scene);
    this.items = []; this.add(course(seed, app.easy, !!world.chase, { level: this.level.n }));
    this.chunks = [];
    // Boden, Deko und Tore wiederholen sich alle 720 Meter, darum kann die Strecke beliebig lang werden
    for (let k = -1; k * CHUNK < LENGTH; k++) { const b = clamp(Math.floor((k * CHUNK) / BIOME), 0, 2); const m = new THREE.Mesh(groundOf(world.lands[b]), clay); m.receiveShadow = true; m.userData.z = k * CHUNK; m.userData.once = k < 0; this.scene.add(m); this.chunks.push(m); }
    const r = rng(seed + 3); this.props = [];
    for (let z = 0; z < LENGTH - 2; z += 4.2) for (const s of [-1, 1]) {
      const b = clamp(Math.floor(z / BIOME), 0, 2), far = r();
      const k = far > 0.75 ? 5 : Math.floor(r() * 5);
      const kind = lands[b].set, m = new THREE.Mesh(g.props[kind][k], (kind === 'cave' && k < 3) || (kind === 'ice' && (k === 1 || k === 4)) || g.style?.[kind]?.shiny.includes(k) ? shiny : clay), style = g.style?.[kind];
      if (style?.turn?.includes(k)) m.userData.turn = (r() < 0.5 ? -1 : 1) * (0.5 + r() * 0.5); if (style?.float.includes(k)) m.userData.float = r() * 6;
      m.position.set(s * (k === 5 ? 17 + r() * 16 : 6 + r() * r() * 17), k === 5 ? -0.8 : 0, 0); m.userData.z = z + r() * 4;
      m.rotation.y = k === 2 || k === 3 || (style && k === 4) ? (r() - 0.5) * 0.7 : r() * 6; if (style && k === 5) m.rotation.y = 0; m.scale.setScalar(0.75 + r() * 0.6); if (m.userData.turn) m.position.y = 1.1; m.userData.y = m.position.y; m.castShadow = k !== 5 && Math.abs(m.position.x) < 12;
      this.scene.add(m); this.props.push(m);
    }
    [1, 2, 3].forEach((b) => { const m = new THREE.Mesh(g.gate[lands[b % 3].set], clay); m.userData.z = b * BIOME; m.userData.gate = true; m.castShadow = true; this.scene.add(m); this.props.push(m); });
    const f = (this.finish = new THREE.Mesh(g.finish, clay)); f.userData.z = LENGTH; f.userData.once = true; f.castShadow = true; this.scene.add(f); this.props.push(f);
    this.snow = new THREE.InstancedMesh(part(G.lowBall, world.air.color, [0, 0, 0], [0, 0, 0], world.air.size), glow, 160); this.snow.frustumCulled = false; this.snow.visible = false; this.scene.add(this.snow);
    this.flakes = Array.from({ length: 160 }, () => [Math.random() * 30 - 15, Math.random() * 12, Math.random() * 34, 1 + Math.random() * 1.5]);

    this.fly = new Flyers(this.scene, world, seed); this.rush = new Rush(this.scene); this.magnet = 0; this.shield = false; this.lastGate = 0;
    this.bub = new THREE.Mesh(shell, bubble('#5ff0c8', 1.1)); this.bub.visible = false; this.scene.add(this.bub);
    if (world.chase) this.chaser = new Chaser(this.scene, world.chase);
    this.dist = 0; this.speed = 0; this.x = 0; this.y = 0; this.air = -1; this.stun = 0; this.turbo = 0; this.coins = 0; this.hits = 0; this.steps = 0;
    this.safe = -9; this.lastAir = -9; this.lastDuck = -9; this.laneAt = [[0, 0]]; this.finished = 0; this.combo = 0; this.shake = 0; this.points = this.level.base; this.perfect = 0; this.top = 0;
  }

  add(list) {
    this.coinNo ??= Math.floor(this.seed % 30);
    const g = parts();
    for (const q of list) {
      const o = { ...q, done: false }, b = this.lands[Math.floor(o.z / BIOME) % 3].set; this.items.push(o);
      if (o.type === 'turbo') o.power = POWERS[(this.given = (this.given ?? -1) + 1) % 3]; // Extras der Reihe nach, damit jedes drankommt
      if (o.type === 'coin' && ++this.coinNo % 41 === 0) o.gem = true; // seltener Diamant
      if (o.power) { o.m = new THREE.Group(); const q = new THREE.Mesh(bonusGeo(o.power), shiny), b = new THREE.Mesh(shell, (BUB[o.power] ||= bubble(POWER[o.power].c))); b.scale.setScalar(0.85); o.m.add(q, b); o.m.position.set(o.lane * LANE, o.y, -o.z); }
      else if (o.type === 'coin') { o.m = new THREE.Mesh(o.gem ? bonusGeo('gem') : g.coin, shiny); o.m.position.set(o.lane * LANE, o.y, -o.z); o.m.castShadow = true; }
      else if (o.type === 'side') { o.m = new THREE.Group(); for (const l of o.blocked) { const k = new THREE.Mesh(g.block[b], clay); k.position.x = l * LANE; k.castShadow = true; o.m.add(k); } o.m.position.z = -o.z; }
      else { o.m = new THREE.Mesh(g[o.type][b], clay); o.m.castShadow = true; o.m.position.z = -o.z; }
      o.m.visible = false; this.scene.add(o.m);
    }
  }
  // Baut alles, was noch außer Sicht liegt, passend zum Level neu und verlängert die Strecke bis end
  rebuild(end) {
    const from = this.dist + FAR, last = this.items.filter((o) => o.z <= from && o.type !== 'coin').at(-1)?.z ?? 0, next = Math.max(from, last + 22);
    this.items = this.items.filter((o) => { if (o.z <= from) return true; this.scene.remove(o.m); return false; });
    this.end = end; this.finish.userData.z = end;
    this.add(course(this.seed, this.app.easy, !!this.world.chase, { from: next, to: end, level: this.level.n }));
  }

  // Keine Herzen mehr: kurze Pause, dann beginnt das Level neu. Allein geht es zurück an den Anfang des Levels,
  // zu zweit bleibt das Kind auf der Strecke, damit es den Anschluss nicht verliert.
  fail(t) {
    this.out = 3.4; this.moved = false; this.points = this.level.base; this.combo = 0; this.turbo = this.magnet = 0; this.shield = false; this.safe = t + this.out + 1.5;
    if (this.chaser) { this.chaser.on = this.chaser.hit = false; this.chaser.leave = 0.6; }
  }
  back() {
    this.moved = true;
    this.lastGate = Math.floor((this.levelAt + 1) / BIOME); if (this.app.count === 2) { this.lastGate = Math.floor((this.dist + 1) / BIOME); for (const o of this.items) if (o.z < this.dist + 22 && o.z > this.dist - 9) o.done = o.gone = true; return; }
    this.dist = this.levelAt; for (const o of this.items) this.scene.remove(o.m); this.items = [];
    this.add(course(this.seed, this.app.easy, !!this.world.chase, { from: this.dist && this.dist + 24, to: this.end, level: this.level.n }));
    if (this.chaser) { this.chaser.next = 0; while (chaseZone(this.chaser.next)[0] < this.dist) this.chaser.next++; this.chaser.g.visible = false; this.chaser.view = 0; }
  }

  update(dt, t, playing, easy, lag, other) {
    const m = this.motion, a = this.app, S = a.sound, rest = this.out > 0;
    if (rest && playing) {
      this.out -= dt; this.stun = 0.1; playing = false; if (this.out < 1.9 && !this.moved) this.back();
      if (this.out <= 0) { this.level.refill(); S.play('go'); }
    }
    for (const e of m.take()) if (playing && !this.finished && e.type === 'jump' && this.air < 0) { this.air = 0; S.play('jump'); }
    if (playing && !this.finished) {
      const floor = m.present ? (easy ? 3.2 : 1.2) + Math.min(3, (this.level.n - 1) * 0.5) : 0; // höhere Level laufen von selbst etwas schneller
      let want = m.present ? mix(floor, easy ? 14 : 16, m.effort) : 0;
      if (other && other.dist - this.dist > 25) want *= 1.13; // wer hinten liegt, bekommt Rückenwind
      if (this.turbo > 0) want = Math.max(want, 9) * 1.5;
      if (this.stun > 0) want *= 0.3;
      this.speed = damp(this.speed, want, want > this.speed ? 5 : 3.6, dt);
    } else this.speed = damp(this.speed, 0, this.finished ? 1.6 : 4, dt);
    this.top = Math.max(this.top, this.speed);
    this.dist += this.speed * dt; this.turbo -= dt; this.stun -= dt; this.magnet -= dt;
    a.ui.badge(this.i, !playing || rest ? '' : this.turbo > 0 ? 'Turbo' : this.magnet > 0 ? 'Magnet' : this.shield ? 'Schutzblase' : '', this.turbo > 0 ? this.turbo / 3 : this.magnet > 0 ? this.magnet / 8 : 1, POWER[this.turbo > 0 ? 'turbo' : this.magnet > 0 ? 'magnet' : 'shield'].c);
    if (t - (this.coinT || 0) > 1.2) a.ui.combo(this.i, 0);
    const gate = Math.floor((this.dist + 1) / BIOME); if (gate > this.lastGate) { this.lastGate = gate; if (this.dist < this.end - 20) { S.play('sparkle'); a.ui.pop(this.i, this.lands[gate % 3].name, '#ffffff'); this.fx.ring(0, 3, -this.dist - 4, '#ffd21f', 6, false, 0.9); for (const x of [-4.4, 4.4]) this.fx.burst(x, 5, -this.dist - 5, 34, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a'], 8, 1.1); } }

    if (this.air >= 0) { this.air += dt / 0.78; this.lastAir = t; if (this.air >= 1) { this.air = -1; this.fx.ring(this.x, 0.08, -this.dist, '#ffffff', 1.5, true, 0.4); this.fx.sparks.burst(this.x, 0.15, -this.dist, 8, ['#ffffff', this.lands[Math.floor(this.dist / BIOME) % 3].path[1]], 2.4, 1); } }
    this.y = this.air >= 0 ? Math.sin(this.air * Math.PI) * 1.75 : 0;
    const duck = m.duck && playing && this.air < 0;
    if (duck) { if (t - this.lastDuck > 0.3) { S.play('slide'); this.duckAt = t; } this.lastDuck = t; }
    const lane = playing ? m.lane : 0;
    if (lane !== this.laneAt.at(-1)[1]) { this.laneAt.push([t, lane]); if (this.laneAt.length > 12) this.laneAt.shift(); }
    this.x = damp(this.x, lane * LANE, 11, dt);

    this.chase(dt, t, playing, easy);
    for (const o of this.items) {
      const d = o.z - this.dist;
      o.m.visible = !o.gone && d < AHEAD && d > (o.type === 'arch' ? -1.6 : o.type === 'side' ? -2.4 : -9);
      if (o.done || d > 1) continue;
      if (o.type === 'coin' || o.type === 'turbo') {
        const pull = this.magnet > 0 && o.type === 'coin';
        if (Math.abs(d) < 1 && (pull || (Math.abs(o.lane * LANE - this.x) < 1.35 && Math.abs(this.y + 0.9 - o.y) < 1.5))) {
          o.done = o.gone = true;
if (o.power) {
            const q = POWER[o.power]; if (o.power === 'turbo') this.turbo = 3; else if (o.power === 'magnet') this.magnet = q.sec; else this.shield = true;
            S.play(o.power === 'shield' ? 'shield' : 'turbo'); S.play('sparkle'); a.ui.pop(this.i, q.name, q.c); a.ui.edge(this.i, q.c); this.fx.ring(this.x, 1.2, -this.dist - 0.5, q.c, 2.6); this.fx.burst(this.x, 1.2, -this.dist, 30, [q.c, '#fff', '#ffd21f'], 7);
          } else if (o.gem) { this.coins++; this.points += 100; S.play('sparkle'); a.ui.pop(this.i, 'Diamant! +100', '#7df0ff'); this.fx.flash(this.x, 1.2, -this.dist - 0.4, '#7df0ff', 2.2, 0.4); this.fx.burst(this.x, 1.2, -this.dist, 24, ['#7df0ff', '#ffffff'], 6, 0.9); }
          else { this.coins++; this.points += 10; this.combo = t - (this.coinT || 0) < 0.6 ? this.combo + 1 : 0; this.coinT = t; S.play('coin', this.combo); this.fx.burst(this.x, o.y, -this.dist, 4, ['#ffd21f', '#fff3a0'], 3, 0.55); a.ui.combo(this.i, this.combo + 1, 'Sterne'); }
        } else if (d < -1) o.done = true;
        continue;
      }
      if (d > 0.2) continue;
      // Hindernis erreicht. Etwas zu früh oder zu spät zählt auch, beim kabellosen Spiegeln mehr.
      o.at ??= t;
      const early = 0.3, late = (easy ? 0.3 : 0.18) + lag;
      const ok = o.type === 'log' ? this.lastAir >= o.at - early : o.type === 'arch' ? this.lastDuck >= o.at - early
        : this.laneAt.some(([s, l], i) => o.free.includes(l) && (this.laneAt[i + 1]?.[0] ?? t) >= o.at - early);
      if (ok) {
        o.done = true; this.passed = (this.passed || 0) + 1; S.play('pass');
        // Genau im richtigen Moment gibt es mehr Punkte.
        const exact = o.type === 'log' ? this.air > 0.18 && this.air < 0.85 : o.type === 'arch' ? t - this.duckAt < 0.75 : false;
        this.points += exact ? 50 : 20;
        if (exact) { this.perfect++; this.fx.ring(this.x, this.y + 0.9, -this.dist - 0.3, '#7dffb0', 1.9); S.play('sparkle'); a.ui.pop(this.i, 'Perfekt! +50', '#7dffb0'); } else if (this.passed % 5 === 0) a.ui.pop(this.i, ['Super!', 'Stark!', 'Klasse!', 'Wow!'][(this.passed / 5 - 1) % 4], '#ffd21f');
      }
      else if (t > o.at + late) {
        o.done = o.gone = true; if (t < this.safe) continue; // gerade erst angestoßen: Das nächste Hindernis zählt noch nicht
        if (this.shield) { this.shield = false; this.safe = t + 0.8; S.play('shield'); S.play('punch', 0.5); a.ui.pop(this.i, 'Beschützt!', '#5ff0c8'); this.fx.ring(this.x, 1.1, -this.dist - 0.5, '#5ff0c8', 3.2); this.fx.burst(this.x, 1.2, -o.z, 40, ['#5ff0c8', '#ffffff'], 8, 1.2); continue; }
        const minus = Math.min(PENG, this.points); this.points -= minus; this.safe = t + 1.6;
        this.stun = easy ? 0.7 : 1; this.shake = 0.8; this.hits++; S.play('peng');
        this.fx.burst(this.x, 1.2, -o.z, 36, ['#ffd23d', '#ff7a3d', '#ffffff', '#8b5a3a'], 8, 1.7); a.ui.peng(this.i, minus); a.jolt(this.app.count === 1 ? 1 : 0.5); this.fx.flash(this.x, 1.3, -this.dist - 0.8, '#ffd21f', 2.8, 0.3); this.fx.ring(this.x, 1.2, -this.dist - 0.6, '#ff7a3d', 3); if (this.level.lose()) { this.fail(t); break; }
      }
    }

    // Ansage für das nächste Hindernis
    const lead = Math.max(13, this.speed * (1.7 + lag));
    const next = this.items.find((o) => !o.done && !o.at && (o.type === 'log' || o.type === 'arch' || o.type === 'side') && o.z > this.dist);
    let cue = '';
    if (playing && !this.finished && next && next.z - this.dist < lead) {
      if (next.type === 'log') cue = 'jump'; else if (next.type === 'arch') cue = 'duck';
      else if (!next.free.includes(m.lane)) cue = next.free.length === 2 ? 'both' : next.free[0] < 0 ? 'left' : 'right';
      if (cue && !next.said) { next.said = true; if (!(this.app.count === 2 && this.i === 1 && other && Math.abs(other.dist - this.dist) < 25)) S.say({ jump: 'Hüpf!', duck: 'Ducken!', left: 'Nach links!', right: 'Nach rechts!', both: 'Zur Seite!' }[cue]); }
    } else if (playing && !this.finished && m.present && m.effort < 0.12 && this.dist > 3) cue = 'run';
    if (this.chaser?.on) cue = 'fast';
    if (playing && !m.present) cue = 'lost'; if (rest) cue = '';
    a.ui.cue(this.i, t < this.safe - 0.7 && !rest && this.stun > 0 ? '' : cue); // kurz Platz für das PENG

    if (!this.finished && this.dist >= this.end) { this.finished = t; this.bonus = Math.max(0, Math.round(150 + (this.end - LENGTH) / 8 - a.game.time)) * 10; this.points += this.bonus + (other && !other.finished ? 300 : 0); S.play('win'); S.play('cheer'); this.fx.burst(this.x, 4, -this.end - 4, 120, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#fff'], 12, 2); this.fx.ring(0, 3, -this.end - 3, '#ffd21f', 8, false, 1); }
    if (this.finished && t - this.finished < 3.5 && t - (this.boomT || 0) > 0.35) { this.boomT = t; const c = ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a'][Math.floor(Math.random() * 4)], x = (Math.random() - 0.5) * 16; S.play('boom'); this.fx.sparks.burst(x, 8 + Math.random() * 4, -this.dist - 14, 40, [c, '#ffffff'], 8, 3); }
    this.animate(dt, t, duck);
  }

  chase(dt, t, playing, easy) {
    const v = this.chaser; if (!v) return; const I = v.info;
    const S = this.app.sound, zone = chaseZone(v.next);
    if (!v.on && zone && this.dist > zone[0] && zone[1] < this.end - 20 && playing && !this.finished) { v.on = true; v.gap = 15; v.g.visible = true; S.play('rumble'); S.play('growl'); S.say(I.say); this.app.ui.pop(this.i, I.name, '#ffffff'); v.boom = t; }
    if (v.on) {
      // Der Verfolger rollt gleichmäßig. Nur schnelle Beine halten Abstand.
      v.gap = Math.min(20, v.gap + (this.speed - Math.min(easy ? 10 : 12, (easy ? 7.6 : 9.6) + (this.level.n - 1) * 0.4)) * dt); this.shake = Math.max(this.shake, 0.12);
      if (t - v.boom > 1.4) { v.boom = t; S.play('rumble'); }
      if (v.gap < 2.6) { v.hit = true; this.stun = 1; this.hits++; this.shake = 0.7; S.play('hit'); this.app.ui.pop(this.i, I.caught, '#ffffff'); if (this.level.lose()) { this.fail(t); return; } this.fx.burst(this.x, 1.4, -this.dist + 0.5, 110, I.dust, 9, 2.2); }
      if (v.hit || this.dist > zone[1]) { if (!v.hit) { this.points += 200; S.play('win'); this.app.ui.pop(this.i, 'Entkommen! +200', '#7dffb0'); } v.on = v.hit = false; v.next++; v.leave = 0.9; }
    }
    if (!v.on && v.g.visible) { v.leave -= dt; v.gap += 9 * dt; if (v.leave < 0) v.g.visible = false; }
    if (v.g.visible) { v.g.position.z = -this.dist + v.gap; for (const m of v.balls) { m.rotation.x -= dt * m.userData.v; m.position.y = m.userData.y + Math.sin(t * m.userData.v * 1.6 + m.userData.p) * m.userData.hop; } if (Math.random() < 0.7) this.fx.burst((Math.random() - 0.5) * 16, 0.6, -this.dist + v.gap - 1.5, 3, I.dust, 4, 1.8); }
    v.view = damp(v.view, v.on ? 1 : 0, 4.5, dt);
  }

  animate(dt, t, duck) {
    const h = this.hero, z = -this.dist, back = this.chaser?.view || 0;
    h.root.position.set(this.x, this.y, z);
    h.root.rotation.z = damp(h.root.rotation.z, clamp((this.x - this.motion.lane * LANE) * 0.12, -0.3, 0.3), 10, dt);
    h.root.rotation.y = damp(h.root.rotation.y, this.finished && this.speed < 2.5 ? 0.25 : Math.PI, 5, dt);
    if (this.finished && this.speed < 2.5) h.cheer(dt, t);
    else if (this.air >= 0) h.jump(dt, this.air); else if (duck) h.slide(dt); else h.run(dt, this.speed);
    if (this.stun > 0) h.root.rotation.z += Math.sin(t * 40) * 0.12;
    if (this.turbo > 0) if (Math.random() < dt * 34) this.fx.sparks.one(this.x + (Math.random() - 0.5) * 0.9, 0.3 + Math.random() * 1.1, z + 0.4, 0, 0.5, 4, ['#ff3d9a', '#ffd21f', '#46e6ff'][Math.floor(Math.random() * 3)], 0.3, 0.5, 0);
    // Staub unter schnellen Füßen
    if (this.speed > 5 && this.air < 0 && Math.random() < dt * this.speed * 1.6) this.fx.sparks.one(this.x + (Math.random() - 0.5) * 0.5, 0.12, z + 0.3, (Math.random() - 0.5) * 1.2, 0.9, 1.5, this.lands[Math.floor(this.dist / BIOME) % 3].path[3] || '#ffffff', 0.16, 0.4, 1);
    this.bub.visible = this.shield; if (this.shield) { this.bub.position.set(this.x, this.y + 1.05, z); this.bub.scale.setScalar(1.35 + Math.sin(t * 4) * 0.05); }
    this.fly.update(dt, t, z, this.fx); if (back > 0.02) this.rush.update(dt, 0, this.cam.position, this.dist); else this.rush.update(dt, this.turbo > 0 ? 1 : clamp((this.speed - 10) / 7, 0, 0.7), this.cam.position, this.dist, this.turbo > 0);

    for (const o of this.items) if (o.m.visible) { if (o.type === 'coin' || o.type === 'turbo') { o.m.rotation.y = t * 3 + o.z * 0.3; const d = o.z - this.dist; if (o.power) o.m.position.y = o.y + Math.sin(t * 3) * 0.12;
      else if (this.magnet > 0 && !o.done && d < 11 && d > -1) { const k = 1 - Math.exp(-dt * (13 - d)); o.m.position.x = mix(o.m.position.x, this.x, k); o.m.position.y = mix(o.m.position.y, this.y + 1, k); } } else if (o.type === 'side') o.m.children.forEach((k, i) => { k.scale.y = 1 + Math.sin(t * 5 + i) * 0.05; }); }
    const place = (m, long) => { const u = m.userData; m.position.z = -(u.once ? u.z : u.z + LENGTH * Math.max(0, Math.ceil((this.dist - 92 - long - u.z) / LENGTH))); };
    for (const c of this.chunks) place(c, CHUNK);
    for (const p of this.props) {
      place(p, 0);
      p.visible = p.position.z < z + (back > 0.02 ? 75 : 14) && p.position.z > z - AHEAD - 20 && !(p.userData.gate && Math.abs(p.position.z + this.end) < 12); if (!p.visible) continue;
      if (p.userData.turn) p.rotation.z = t * p.userData.turn; else if (p.userData.float !== undefined) p.position.y = p.userData.y + Math.sin(t * 1.2 + p.userData.float) * 0.35;
    }
    for (const c of this.chunks) c.visible = c.position.z > z - AHEAD - 5 && c.position.z - CHUNK < z + (back > 0.02 ? 90 : 16);

    const b = Math.floor(this.dist / BIOME + 0.06) % 3, B = this.lands[b], k = 1 - Math.exp(-2.4 * dt), C = this.tc ||= new THREE.Color();
    this.scene.fog.color.lerp(C.set(B.fog), k); this.scene.background.copy(this.scene.fog.color);
    this.light.hemi.color.lerp(C.set(B.sky), k); this.light.hemi.groundColor.lerp(C.set(B.groundLight), k); this.light.hemi.intensity = mix(this.light.hemi.intensity, B.amb, k);
    this.light.d.color.lerp(C.set(B.sun), k); this.light.d.intensity = mix(this.light.d.intensity, B.power, k);
    this.skies.forEach((m, i) => { m.material.opacity = damp(m.material.opacity, i === b ? 1 : 0, 2.4, dt); m.position.z = z; m.rotation.y = back * Math.PI; m.position.y = m.userData.y + back * 24; });
    this.light.follow(this.x * 0.4, z - 5);

    this.snow.visible = !!B.air;
    if (B.air) { const M = this.tm ||= new THREE.Matrix4(); this.flakes.forEach((q, i) => { const y = (((q[1] - t * q[3] * this.world.air.v) % 12) + 12) % 12, zz = ((q[2] - this.dist) % 34 + 34) % 34; const fz = z + 5 - (34 - zz), near = Math.abs(fz - this.cam.position.z) < 4 ? 0 : 1; M.makeScale(near, near, near).setPosition(q[0] + Math.sin(t + i), y, fz); this.snow.setMatrixAt(i, M); }); this.snow.instanceMatrix.needsUpdate = true; }

    this.shake = Math.max(0, this.shake - dt);
    const s = this.shake * 0.5, wide = this.cam.aspect > 1.2, fast = clamp(this.speed / 16, 0, 1);
    this.cam.fov = damp(this.cam.fov, (wide ? 56 : 66) + fast * 9, 4, dt);
    this.cam.position.set(this.x * 0.55 + Math.sin(t * 55) * s, 3.9 + this.y * 0.18 + Math.sin(t * 47) * s, z + (wide ? 6.6 : 7));
    this.cam.lookAt(this.x * 0.4, 1.55 + this.y * 0.1, z - 7);
    if (back > 0.02) {
      // Schwenk um die Figur herum, bis sie auf uns zuläuft
      const a = back * Math.PI * 0.96, R = (wide ? 6.6 : 7) - Math.sin(back * Math.PI) * 0.6;
      this.cam.position.set(this.x * 0.55 + Math.sin(a) * R + Math.sin(t * 55) * s, 3.9 - back * 1.5 + Math.sin(t * 47) * s, z + Math.cos(a) * R);
      this.cam.lookAt(this.x * 0.6, 1.55 + back * 0.55, z - 7 + back * 9);
    }
    this.cam.updateProjectionMatrix();
    this.fx.update(dt);
  }

  render(renderer) {
    bend.value.set(Math.sin(this.dist * 0.011) * 0.0016, 0.0016);
    renderer.render(this.scene, this.cam);
  }
}

export default class RunGame {
  static id = 'run'; static title = 'Abenteuerlauf'; static song = 'run';
  static how = [['run', 'Lauf auf der Stelle'], ['jump', 'Hüpf drüber'], ['duck', 'Duck dich drunter'], ['side', 'Schritt zur Seite']];
  static cast(id) { return WORLDS[id]?.cast; } static variants = Object.entries(WORLDS).map(([id, w]) => ({ id, title: w.title, img: w.img || id }));
  constructor(app, variant = 'stars') {
    const world = WORLDS[variant];
    this.song = world.song; this.app = app; const seed = Math.floor(Math.random() * 1e6);
    this.tracks = Array.from({ length: app.count }, (_, i) => new Track(app, i, seed, world));
    this.views = this.tracks; this.t = 0; this.time = 0; this.over = false;
  }
  update(dt, playing) {
    this.t += dt; const [a, b] = this.tracks;
    if (playing) this.time += dt;
    this.tracks.forEach((k, i) => k.update(dt, this.t, playing, this.app.easy, this.app.lag, this.tracks[1 - i]));
    this.app.ui.progress(this.tracks.map((k) => clamp(k.dist / k.end, 0, 1)));
    this.tracks.forEach((k, i) => { this.app.ui.score(i, k.points); this.app.ui.speed(i, k.speed, this.app.state === 'play' ? k.motion.effort : 0); });
    if (this.time > 0) this.levels();
    const done = this.tracks.filter((k) => k.finished);
    if (done.length && !this.firstDone) { this.firstDone = this.t; if (b) { this.app.ui.pop(done[0].i, 'Im Ziel!', '#ffd21f'); this.app.sound.say(`${this.app.names[done[0].i]} ist im Ziel!`); } }
    const wait = done.length === this.tracks.length ? 3.2 : 25;
    if (done.length === this.tracks.length && !this.allDone) this.allDone = this.t;
    if ((this.allDone && this.t - this.allDone > 3.2) || (this.firstDone && this.t - this.firstDone > wait && !this.allDone) || this.time > 900) this.over = true;
  }
  // Aufstieg: Die Strecke wird für beide gleich viel länger, schwerer wird sie nur für das Kind mit dem neuen Level
  levels() {
    const up = this.tracks.filter((k) => k.level.update(k.points)); if (!up.length) return;
    up.forEach((k) => { k.levelAt = k.dist; k.safe = Math.max(k.safe, this.t + 1); k.fx.burst(k.x, 2, -k.dist - 3, 90, ['#ffd21f', '#7b4dff', '#46e6ff', '#fff'], 9, 1.4); });
    const far = Math.max(...this.tracks.map((k) => k.dist)), end = this.tracks[0].end;
    if (this.tracks.some((k) => k.finished) || far > end - FAR - 8) return; // das Ziel ist schon zu sehen und bleibt stehen
    const longer = LENGTH + LONGER * Math.max(...this.tracks.map((k) => k.level.gained));
    this.tracks.forEach((k) => { if (up.includes(k) || longer > end) k.rebuild(Math.max(end, longer)); });
  }
  result() {
    const one = this.tracks.length === 1, win = !one && this.tracks[1].points > this.tracks[0].points ? 1 : 0;
    return {
      title: one ? 'Im Ziel!' : `${this.app.names[win]} gewinnt!`,
      rows: this.tracks.map((k) => ({ i: k.i, value: k.points, level: k.level, unit: 'Punkte', extra: `${k.coins} Sterne, ${k.perfect}-mal perfekt, ${k.hits}-mal Peng, Spitze ${Math.round(k.top * 2)} km/h` })),
      winner: win, 
    };
  }
  dispose() { this.tracks.forEach((t) => dispose(t.scene)); }
}
