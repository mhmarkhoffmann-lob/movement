// Blitzgleiter: Schwebegleiter rasen durch Leuchttore. Jedes Tor zeigt erst kurz vorher, wo es offen ist: links, rechts, oben oder unten.
// Der Gleiter bleibt bei z = 0, die Strecke kommt auf ihn zu. Tore laufen nach Zeit, nicht nach Metern. So bleibt die Reaktionszeit auch im Turbo gleich.
import { THREE, G, part, fuse, mesh, clay, shiny, glow, bend, rng, sun, Confetti, backdrop, clamp, damp, mix, dispose } from '../kit.js';
import { Hero, HEROES } from '../characters.js';
import { Level } from '../levels.js';
import { Answer, CRASH, Course, FINAL, Orb, ROUND, Steer, gap, lead, measure, points } from './glide-rules.js';

const X = 4.4, Y = 3.1, HW = 7.4, HH = 5.2; // Ausschlag des Gleiters und halbe Größe der Tore
const CHUNK = 120, VIEW = 5, ZONE = 1440, TURBO = 5;
const COME = 0.8, STAY = 1.7; // Sekunden: Blitzkugel fliegt heran und wartet auf den Schlag (plus Verzögerung)
const CUES = { left: 'left', right: 'right', up: 'up', down: 'down' };
const box = new THREE.BoxGeometry(1, 1, 1), rock = new THREE.CylinderGeometry(0.72, 1, 1, 6), ball = new THREE.IcosahedronGeometry(1, 2);
const keep = (g) => { g.userData.keep = true; return g; };

// Drei Landschaften, je zwei Bauabschnitte. matt: Felsen und Häuser, hell: alles, was leuchtet
const ZONES = [
  { name: 'Leuchtschlucht', fog: '#3b1c78', sky: '#b9a2ff', ground: '#6a3ad0', sun: '#ffb0f0', back: 0, build(r, v) {
    const m = [part(new THREE.PlaneGeometry(130, CHUNK), '#2a1260', [0, -10, -CHUNK / 2], [-Math.PI / 2, 0, 0])], h = [part(new THREE.PlaneGeometry(5, CHUNK), '#0f6fc0', [0, -9.9, -CHUNK / 2], [-Math.PI / 2, 0, 0])];
    for (const s of [-1, 1]) for (let i = 0; i < 13; i++) {
      const z = -i * 9.2 - r() * 4, w = 5 + r() * 4, t = 9 + r() * r() * 34, x = s * (18 + r() * 7);
      m.push(part(rock, ['#5a30a8', '#6f3cc4', '#47248c'][i % 3], [x, t / 2 - 11, z], [0, r() * 3, s * -0.08], [w, t, w]), part(rock, '#8a55dc', [x - s * 3, -7, z + 3], [0, r() * 3, 0], [3.4, 6 + r() * 6, 3.4]));
      if (i % 2) for (let k = 0; k < 3; k++) h.push(part(G.tip, (i + k) % 3 ? '#35e0ff' : '#ff5ad0', [x - s * (4.5 + r() * 2), -8 + k * (3 + r() * 3), z + r() * 5], [r() - 0.5, 0, s * (0.6 + r() * 0.5)], [0.6, 3 + r() * 2.4, 0.6]));
    }
    if (v) m.push(part(new THREE.TorusGeometry(20, 3.4, 7, 14, Math.PI), '#5a30a8', [0, -2, -70], [0, 0.2, 0], [1, 1, 1.4]));
    for (let i = 0; i < 20; i++) for (const s of [-1, 1]) h.push(part(box, '#ff5ad0', [s * 9, -9.6, -i * 6 - 2], [0, 0, 0], [0.35, 0.2, 2.6]));
    return [m, h];
  } },
  { name: 'Kristalltunnel', fog: '#0b3157', sky: '#9fe8ff', ground: '#1c5a8a', sun: '#c8fff0', back: -1, build(r, v) {
    const m = [], h = [];
    for (let i = 0; i < 10; i++) for (let k = 0; k < 14; k++) { const a = (k + (i % 2) / 2) * Math.PI / 7, q = 14.4 + r() * 1.3; m.push(part(box, ['#1d6a92', '#17527c', '#2a86a8', '#124468'][Math.floor(r() * 4)], [Math.sin(a) * q, Math.cos(a) * q * 0.86, -i * 12 - 6], [0, 0, -a], [6.4, 1.2, 11.6])); }
    for (let i = 0; i < 5; i++) h.push(part(new THREE.TorusGeometry(13.1, 0.16, 4, 28), (i + v) % 2 ? '#35ffd0' : '#4a9aff', [0, 0, -i * 24 - 1], [0, 0, 0], [1, 0.86, 1]));
    for (let i = 0; i < 22; i++) { const a = r() * 6.28, z = -r() * CHUNK; for (let k = 0; k < 2; k++) h.push(part(G.tip, i % 3 ? '#46f0ff' : '#c98aff', [Math.sin(a + k * 0.12) * 12.4, Math.cos(a + k * 0.12) * 10.6, z + k], [0, 0, Math.PI - a], [0.5, 2.6 + r() * 1.6, 0.5])); }
    return [m, h];
  } },
  { name: 'Wolkenstadt', fog: '#d98aa6', sky: '#ffe6e0', ground: '#c86a90', sun: '#ffc890', back: 1, build(r, v) {
    const m = [], h = [];
    for (let i = 0; i < 58; i++) { const x = (r() - 0.5) * 120, s = 4 + r() * 6; m.push(part(ball, ['#f3cfd6', '#e8b0c2', '#dc98b4'][i % 3], [x, -14 - r() * 3 + Math.abs(x) * 0.04, -r() * CHUNK], [0, 0, 0], [s * 1.5, s * 0.75, s])); }
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) {
      const x = s * (19 + r() * 22), z = -i * 20 - r() * 8, w = 2.6 + r() * 2, t = 14 + r() * 20, y = -13;
      m.push(part(G.cyl, '#fff8ee', [x, y + t / 2, z], [0, 0, 0], [w, t, w]), part(ball, ['#2fc4c0', '#ff8a5a', '#8a6ae8'][Math.floor(r() * 3)], [x, y + t, z], [0, 0, 0], [w * 1.12, w * 1.2, w * 1.12]), part(G.cone, '#ffd24a', [x, y + t + w * 1.7, z], [0, 0, 0], [0.35, 2.6, 0.35]), part(G.torus, '#ffd9a8', [x, y + t * 0.6, z], [Math.PI / 2, 0, 0], [w * 1.02, w * 1.02, 1.4]));
      for (let k = 0; k < 4; k++) h.push(part(box, '#ffb52e', [x - s * w * 0.96, y + 5 + k * (t - 7) / 4, z + (k % 2 ? 0.6 : -0.6)], [0, 0, 0], [0.4, 1.5, 0.9]));
    }
    for (let i = 0; i < 12; i++) for (const s of [-1, 1]) h.push(part(ball, i % 2 ? '#ffd21f' : '#ff5a9a', [s * 10, -6.5, -i * 10 - 2], [0, 0, 0], 0.42));
    if (v) m.push(part(G.box, '#fff8ee', [0, 12.5, -60], [0, 0, 0], [46, 1.4, 4]), ...[-12, 12].map((x) => part(new THREE.TorusGeometry(6, 0.7, 6, 14, Math.PI), '#ffd9a8', [x, 12.5, -60], [0, 0, Math.PI])));
    return [m, h];
  } },
];
let land;
function lands() { return (land ||= ZONES.map((z, i) => [0, 1].map((v) => z.build(rng(i * 9 + v + 3), v).map((l) => keep(fuse(l)))))); }

// Tore: dunkler Rahmen, rote Sperre, grüne Öffnung mit Pfeilen
const OPEN = { left: [-(HW + 1.7) / 2, 0, HW - 1.7, HH * 2], right: [(HW + 1.7) / 2, 0, HW - 1.7, HH * 2], up: [0, (HH + 1.1) / 2, HW * 2, HH - 1.1], down: [0, -(HH + 1.1) / 2, HW * 2, HH - 1.1] };
const SHUT = { left: [(HW - 1.7) / 2, 0, HW + 1.7, HH * 2], right: [-(HW - 1.7) / 2, 0, HW + 1.7, HH * 2], up: [0, -(HH - 1.1) / 2, HW * 2, HH + 1.1], down: [0, (HH - 1.1) / 2, HW * 2, HH + 1.1] };
const TURN = { up: 0, right: -Math.PI / 2, down: Math.PI, left: Math.PI / 2 };
let gateGeo;
function gates() {
  if (gateGeo) return gateGeo;
  const frame = [], line = [];
  for (const s of [-1, 1]) { frame.push(part(G.box, '#2c2358', [s * (HW + 0.7), 0, 0], [0, 0, 0], [1.3, HH * 2 + 2.6, 1.3]), part(G.box, '#2c2358', [0, s * (HH + 0.7), 0], [0, 0, 0], [HW * 2 + 2.6, 1.3, 1.3])); line.push(part(box, '#cfe4ff', [s * (HW + 0.02), 0, 0.5], [0, 0, 0], [0.16, HH * 2, 0.3]), part(box, '#cfe4ff', [0, s * (HH + 0.02), 0.5], [0, 0, 0], [HW * 2, 0.16, 0.3])); for (const q of [-1, 1]) frame.push(part(G.ball, '#ffd21f', [s * (HW + 0.7), q * (HH + 0.7), 0.3], [0, 0, 0], 1.05)); }
  const mark = {}, col = '#22e07a';
  for (const [d, [cx, cy, w, h]] of Object.entries(OPEN)) {
    const l = []; for (const s of [-1, 1]) l.push(part(box, col, [cx + s * (w / 2 - 0.25), cy, 0.4], [0, 0, 0], [0.4, h - 0.3, 0.4]), part(box, col, [cx, cy + s * (h / 2 - 0.25), 0.4], [0, 0, 0], [w - 0.3, 0.4, 0.4]));
    mark[d] = keep(fuse(l));
  }
  const arrow = keep(fuse([0, 1].flatMap((k) => [-1, 1].map((s) => part(box, '#ffe14a', [s * 0.72, k * 1.25 - 0.6, 0.3], [0, 0, s * -0.8], [2.1, 0.55, 0.3])))));
  return (gateGeo = { frame: keep(fuse(frame)), line: keep(fuse(line)), mark, arrow, plane: keep(new THREE.PlaneGeometry(1, 1)) });
}
const field = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uBend: bend, c: { value: new THREE.Color() }, size: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, hot: { value: 0 } },
  vertexShader: 'uniform vec2 uBend, size; varying vec2 q, e; void main() { e = uv; q = uv * size; vec4 p = modelViewMatrix * vec4(position, 1.0); float zz = p.z * p.z; p.x += uBend.x * zz; p.y -= uBend.y * zz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform vec3 c; uniform vec2 size; uniform float t, hot; varying vec2 q, e; void main() {
    vec2 b = min(e, 1.0 - e) * size; float edge = smoothstep(0.7, 0.1, min(b.x, b.y)), s = smoothstep(0.42, 0.5, abs(fract((q.x + q.y) * 0.22 - t * 0.5) - 0.5) * 2.0);
    float a = mix(0.3 + edge * 0.4, 0.74 + edge * 0.26, hot); vec3 k = mix(c * (0.75 + edge * 0.7), mix(c * 0.4, c * 1.05, s) + c * edge * 0.6, hot); gl_FragColor = vec4(k, a); }` });

class Gate {
  constructor(scene) {
    const g = gates(); this.g = new THREE.Group(); this.g.add(mesh(g.frame, clay, false), mesh(g.line, glow, false));
    this.shut = new THREE.Mesh(g.plane, field()); this.shut.renderOrder = 2; this.way = new THREE.Mesh(g.plane, field()); this.way.material.uniforms.c.value.set('#22e07a'); this.way.renderOrder = 2; this.mark = new THREE.Mesh(g.mark.left, glow); this.arrow = new THREE.Mesh(g.arrow, glow); this.g.add(this.shut, this.way, this.mark, this.arrow); this.g.visible = false; scene.add(this.g); this.on = false;
  }
  set(dir, at, smash = false) { Object.assign(this, { dir, at, smash, on: true, open: false, k: 0, done: false, missed: false, react: undefined, openAt: 0 }); this.mark.geometry = gates().mark[dir]; this.mark.visible = this.arrow.visible = this.way.visible = false; this.answer = new Answer(dir); return this; }
  off() { this.on = this.g.visible = false; }
  draw(dt, t, z) {
    this.g.visible = z < 6 && z > -420; this.g.position.z = z; this.k = this.open ? Math.min(1, this.k + dt / 0.14) : 0; const k = 1 - (1 - this.k) ** 3, s = SHUT[this.dir], u = this.shut.material.uniforms;
    const w = mix(HW * 2, s[2], k), h = mix(HH * 2, s[3], k); this.shut.position.set(s[0] * k, s[1] * k, 0); this.shut.scale.set(w, h, 1); u.size.value.set(w, h); u.t.value = t; u.hot.value = this.smash ? 0.6 : k; u.c.value.set(this.smash ? '#ff9a1f' : k > 0.05 ? '#ff2348' : '#7fa6ff');
    if (!this.open) return;
    const o = OPEN[this.dir], push = (t * 2.2) % 1; this.mark.visible = this.arrow.visible = this.way.visible = true; this.way.position.set(o[0], o[1], 0); this.way.scale.set(o[2], o[3], 1); this.way.material.uniforms.size.value.set(o[2], o[3]); this.arrow.rotation.z = TURN[this.dir]; const a = this.arrow.rotation.z + Math.PI / 2, q = (push - 0.5) * 1.1;
    this.arrow.position.set(o[0] + Math.cos(a) * q, o[1] + Math.sin(a) * q, 0); this.arrow.scale.setScalar(1 + (1 - k) * 1.5);
  }
}

// Der Gleiter: flach wie ein Rochen, mit zwei Triebwerken
function craft(i) {
  const c = HEROES[i], g = new THREE.Group();
  g.add(mesh([
    part(G.ball, c.color, [0, -0.1, 0], [0, 0, 0], [0.85, 0.36, 1.7]), part(G.ball, '#ffffff', [0, -0.02, -0.75], [0, 0, 0], [0.5, 0.27, 0.95]), part(G.ball, c.dark, [0, 0.1, 0.25], [0, 0, 0], [0.55, 0.26, 0.62]),
    ...[-1, 1].flatMap((s) => [part(G.ball, c.color, [s * 1.15, -0.12, 0.35], [0, s * 0.5, s * 0.12], [1.2, 0.13, 0.62]), part(G.ball, c.accent, [s * 2.02, 0, 0.78], [0, s * 0.6, s * 0.35], [0.48, 0.1, 0.34]), part(G.cone, c.accent, [s * 0.5, 0.3, 1.2], [-0.5, 0, s * -0.25], [0.1, 0.8, 0.32]), part(G.cyl, '#3a3458', [s * 0.62, -0.1, 1.25], [Math.PI / 2, 0, 0], [0.3, 0.8, 0.3]), part(G.lowBall, '#ffffff', [s * 0.42, 0.05, -1.42], [0, 0, 0], [0.13, 0.11, 0.13])]),
  ], shiny, false));
  g.add(mesh([-1, 1].flatMap((s) => [part(G.torus, i ? '#5affd8' : '#ffb03a', [s * 0.62, -0.1, 1.64], [0, 0, 0], [0.25, 0.25, 0.3]), part(box, i ? '#5affd8' : '#ffb03a', [s * 1.3, -0.02, 0.62], [0, s * 0.5, s * 0.12], [1.1, 0.05, 0.07])]), glow, false));
  const flame = mesh([-1, 1].map((s) => { const q = part(G.cone, i ? '#3affe0' : '#ff8a1f', [s * 0.62, -0.1, 2.35], [Math.PI / 2, 0, 0], [0.22, 1.4, 0.22]); return q; }), glow, false); g.add(flame);
  const h = new Hero(i); h.root.scale.setScalar(0.92); h.root.position.set(0, -0.28, 0.3); h.root.rotation.y = Math.PI; g.add(h.root); g.userData = { flame, h };
  return g;
}

// Blitzkugel und die beiden Hände des Kindes. Hände und Kugel liegen im selben Maßstab, damit Zielen klappt.
const spot = (x, y) => [x * 3.5, 0.75 - y * 3.1];
function bolt() {
  const g = new THREE.Group(), z = [[0.15, 0.95], [-0.5, -0.1], [-0.05, -0.1], [-0.2, -0.95], [0.5, 0.2], [0.05, 0.2], [0.42, 0.95]], s = new THREE.Shape(z.map(([x, y]) => new THREE.Vector2(x, y))), b = new THREE.ExtrudeGeometry(s, { depth: 0.24, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.06, bevelSegments: 1 }); b.translate(0, 0, -0.12);
  g.add(mesh([part(b, '#ffe01a')], glow, false)); g.userData.rings = [0, 1].map((k) => { const m = mesh([part(new THREE.TorusGeometry(1.45 + k * 0.28, 0.09, 8, 36), k ? '#ff4ab8' : '#ffe98a')], glow, false); g.add(m); return m; }); g.visible = false; return g;
}
const glove = (i) => { const g = mesh([part(G.ball, HEROES[i].color, [0, 0, 0], [0, 0, 0], [0.5, 0.52, 0.42]), part(G.ball, HEROES[i].color, [0.4, -0.05, 0.1], [0, 0, 0.5], [0.17, 0.3, 0.18]), part(G.torus, '#ffffff', [0, -0.5, 0], [Math.PI / 2, 0, 0], [0.32, 0.32, 0.5]), part(G.star, '#ffffff', [0, 0.05, 0.42], [0, 0, 0], 0.2)], shiny, false); g.visible = false; return g; };

class Flight {
  constructor(app, i, seed) {
    this.app = app; this.i = i; this.motion = app.tracker.players[i]; this.level = new Level(app, i, 'glide'); const s = (this.scene = new THREE.Scene());
    this.fog = new THREE.Color(ZONES[0].fog); s.background = this.fog; s.fog = new THREE.Fog(ZONES[0].fog, 70, 430); s.fog.color = this.fog;
    this.light = sun(s, { sky: ZONES[0].sky, ground: ZONES[0].ground, color: ZONES[0].sun, power: 2.3, ambient: 1.6 }); this.light.d.castShadow = false;
    this.skies = ['glide-canyon', 'glide-clouds'].map((n) => { const m = backdrop(s, `assets/sky-${n}.jpg`, { radius: 600, height: 900, y: 30, arc: Math.PI * 1.25 }); m.material.transparent = true; m.material.opacity = n === 'glide-canyon' ? 1 : 0; return m; });
    this.chunks = Array.from({ length: VIEW }, (_, k) => { const m = [clay, glow].map((q) => { const o = new THREE.Mesh(lands()[0][0][0], q); o.frustumCulled = false; s.add(o); return o; }); m.k = -1; return m; });
    this.portal = mesh([part(new THREE.TorusGeometry(12, 0.5, 8, 40), '#ffe14a'), part(new THREE.TorusGeometry(13.2, 0.22, 6, 40), '#ff5ad0')], glow, false); this.portal.scale.y = 0.86; s.add(this.portal);
    this.craft = craft(i); s.add(this.craft); if (app.count === 2) { this.rival = craft(1 - i); s.add(this.rival); }
    this.bolt = bolt(); this.hands = [glove(i), glove(i)]; this.hands[0].scale.x = -1; s.add(this.bolt, ...this.hands);
    this.fx = new Confetti(s, 200); this.pool = Array.from({ length: 9 }, () => new Gate(s));
    const star = keep(fuse([part(G.star, '#ffcf1a', [0, 0, 0], [0, 0, 0], 0.62)])); this.stars = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(star, shiny); m.visible = false; s.add(m); return m; });
    // Fahrtstreifen rundum zeigen das Tempo
    this.seed = Array.from({ length: 70 }, () => [Math.random() * 6.283, 6 + Math.random() * 8, Math.random() * 120]); const lg = new THREE.BufferGeometry(); this.lp = new THREE.BufferAttribute(new Float32Array(420), 3); lg.setAttribute('position', this.lp);
    this.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.lines.frustumCulled = false; s.add(this.lines);
    this.cam = new THREE.PerspectiveCamera(66, 1, 0.1, 1400);
    this.course = new Course(rng(seed)); this.steer = new Steer(); this.base = app.set.delay ?? app.lag; this.times = [];
    this.f = 0; this.rate = 1; this.v = 40; this.m = 0; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.spin = 0; this.shake = 0; this.nextAt = 0; this.lastDir = '';
    this.points = this.level.base; this.charge = 0; this.turbo = 0; this.combo = 0; this.passed = 0; this.crashes = 0; this.best = null; this.turbos = 0; this.side = seed % 2 ? 1 : -1; this.out = 0; this.top = 0; this.zone = 0; this.safe = 0;
  }
  get delay() { return measure(this.times.slice(-8), this.base); }
  add(dir, at, smash) { const g = this.pool.find((q) => !q.on); return g?.set(dir, at, smash); }
  clear() { this.orb = null; this.pool.forEach((g) => g.off()); this.stars.forEach((m) => { m.visible = false; }); }

  update(dt, t, playing, other, final, ended) {
    const a = this.app, S = a.sound, ui = a.ui, easy = a.easy, L = this.level.n; let jumped = false;
    this.tap = false; for (const e of this.motion.take()) if (e.type === 'jump') jumped = true; else if (e.type === 'punch' && a.tracker.keyboard) this.tap = true; // Tastatur: Eingabetaste statt Hand
    if (this.out > 0 && playing) { this.out -= dt; if (this.out <= 0) { this.level.refill(); this.nextAt = this.f + lead(L, easy, this.delay) + 0.7; S.play('go'); } }
    const fly = playing && this.out <= 0 && !ended, st = this.steer;
    if (fly && this.motion.present) st.read(this.motion, dt, jumped); if (!fly || !this.motion.present || (this.orb && this.f > this.orb.from)) { st.x = st.y = 0; }
    // Tempo: steigt mit Level, Endspurt und Turbo
    const want = !playing ? 44 : (62 + 6 * Math.min(8, L - 1) + (final ? 12 : 0)) * (this.turbo > 0 ? 1.7 : 1);
    this.v = damp(this.v, want, 2.4, dt); this.rate = damp(this.rate, this.out > 0 ? 0.5 : 1, 2.2, dt); const go = this.v * this.rate; this.top = Math.max(this.top, playing ? go : 0); this.m += go * dt; this.f += dt * this.rate;
    const ox = this.x, oy = this.y; const act = fly && this.turbo <= 0 && this.pool.filter((g) => g.on && g.open && !g.missed && g.answer.ok).sort((p, q) => p.at - q.at)[0], way = act ? act.dir : ''; // bleibt in der Öffnung, bis das Tor vorbei ist
    this.x = damp(this.x, way === 'left' ? -X : way === 'right' ? X : way ? 0 : st.x * X, 13, dt); this.y = damp(this.y, way === 'up' ? Y : way === 'down' ? -Y : way ? 0 : st.y * Y, 12, dt); this.vx = damp(this.vx, (this.x - ox) / dt, 14, dt); this.vy = damp(this.vy, (this.y - oy) / dt, 14, dt);

    if (fly) this.run(dt, t, easy, L, final);
    else if (ended && !this.cleared) { this.cleared = true; this.clear(); this.turbo = 0; }
    let cue = ''; const soon = this.pool.filter((g) => g.on && g.open && !g.done && !g.smash).sort((p, q) => p.at - q.at)[0]; if (soon && fly && this.turbo <= 0) cue = CUES[soon.dir]; if (this.orb?.ready) cue = this.orb.side < 0 ? 'smashL' : 'smashR';
    ui.cue(this.i, playing && !this.motion.present && !ended ? 'lost' : cue);
    ui.badge(this.i, this.turbo > 0 && fly ? 'Turbo' : '', this.turbo / TURBO, '#ff3d9a'); ui.speed(this.i, go * 4, this.turbo > 0 ? this.turbo / TURBO : this.charge);
    this.draw(dt, t, other, ended);
  }

  run(dt, t, easy, L, final) {
    const S = this.app.sound, ui = this.app.ui, D = this.delay, ahead = lead(L, easy, D), late = 0.1 + D * 0.6, st = this.steer, many = final ? 2 : 1;
    if (!this.nextAt) this.nextAt = this.f + ahead + 1.9;
    if (this.orb) this.strike(dt, t, D);
    while (this.turbo <= 0 && !this.orb && this.nextAt < this.f + 4.2) { const d = this.course.next(L); if (!this.add(d, this.nextAt)) break; this.peek = this.course.queue[0]; this.nextAt += gap(L, easy, d, this.peek || 'up'); }
    if (this.turbo > 0) { this.turbo -= dt; if (this.turbo <= 0) { this.pool.forEach((g) => { if (g.on && g.at > this.f) g.off(); }); this.nextAt = this.f + ahead + 0.6; S.play('go'); } }
    for (const g of this.pool) {
      if (!g.on) continue; const left = g.at - this.f;
      if (g.smash) { if (left <= 0) { g.off(); this.points += 25 * many; ui.pop(this.i, `Durchbruch! +${25 * many}`, '#ffb02e'); S.play('boom'); S.play('punch', 0.5); this.burst(['#ff9a1f', '#ffd21f', '#ffffff'], 46); this.shake = 0.5; } continue; }
      if (!g.open && left <= ahead) { g.open = true; g.openAt = t; g.free = st.ok(g.dir); S.play('gate', ['down', 'left', 'right', 'up'].indexOf(g.dir)); }
      // Die Reaktion zählt ab dem Öffnen. Auch eine zu späte wird gemessen, daraus lernt das Spiel die Verzögerung.
      if (g.open && !g.done) g.answer.read(st, dt);
      if (g.open && g.react === undefined && st.ok(g.dir)) { g.react = g.free ? null : t - g.openAt; if (g.react !== null) this.times.push(g.react); }
      if (g.missed) { if (left < -1.1) g.off(); continue; }
      if (g.done) { if (left < -0.12) g.off(); continue; }
      if (left <= 0 && g.answer.ok) this.pass(g, ahead, D, many); else if (left < -late) this.crash(g);
    }
    for (const m of this.stars) if (m.visible) { const z = -(m.userData.at - this.f) * this.v; if (z > -2 && z < 3 && Math.abs(m.userData.x - this.x) < 2.3) { m.visible = false; this.points += 10 * many; S.play('coin', this.run5 = ((this.run5 || 0) + 1) % 6); this.fx.sparks.burst(m.userData.x, this.y, 0, 7, ['#ffd21f', '#fff3a0'], 4, 1.2); } }
  }
  burst(colors, n) { this.fx.burst(this.x, this.y, -2, n, colors, 13, 2); this.fx.flash(this.x, this.y, -2.5, colors[0], 3.4, 0.3); }
  pass(g, ahead, D, many) {
    const S = this.app.sound, ui = this.app.ui, r = g.react == null ? null : Math.max(0.15, g.react - D), q = points(r, ahead - D); g.done = true; this.passed++; this.combo++;
    if (r !== null) this.best = Math.min(this.best ?? 9, r); const pts = q.pts * many; this.points += pts; ui.pop(this.i, `${q.word} +${pts}`, q.pts > 80 ? '#ffd21f' : '#7dffb0'); ui.combo(this.i, this.combo, 'Tore');
    S.play('pass'); S.play('swing'); if (q.pts > 80) { S.play('star', Math.min(3, this.combo % 4)); this.app.jolt(0.3); }
    this.fx.ring(this.x, this.y, -1.5, q.pts > 80 ? '#ffd21f' : '#2dff9a', 3.4, false, 0.4); this.fx.sparks.burst(this.x, this.y, -2, 16, ['#2dff9a', '#ffffff', HEROES[this.i].accent], 7, 1.4);
    if (this.combo % 10 === 0) { this.points += 100; ui.pop(this.i, `Serie ×${this.combo}! +100`, '#ffd21f'); ui.edge(this.i, '#ffd21f'); S.play('sparkle'); }
    this.charge += 0.1 + q.pts / 1000; if (this.charge >= 1 && !this.orb) this.lure();
  }
  // Voller Balken: Die Blitzkugel kommt. In der Zeit gibt es keine Tore, das Kind hat beide Hände frei.
  lure() {
    let from = this.f + 0.35; for (const g of this.pool) if (g.on && !g.done) { if (g.open) from = Math.max(from, g.at + 0.45); else g.off(); }
    this.side *= -1; if (Math.random() < 0.3) this.side *= -1; this.orb = new Orb(this.side, this.level.n, this.app.easy); this.orb.from = from; this.charge = 1;
  }
  strike(dt, t, D) {
    const o = this.orb, S = this.app.sound, ui = this.app.ui; if (this.f < o.from) return;
    if (!o.seen) { o.seen = true; S.play('shield'); }
    const k = this.f - o.from; if (k < COME) { o.hit(this.motion, 0); return; }
    if (!o.ready) { o.ready = true; o.at = t; S.play('gate', 3); }
    const hand = o.hit(this.motion, dt) || (this.tap ? 'l' : '');
    if (hand) { const q = clamp(1 - (t - o.at - D - 0.3) / 1.2, 0, 1), [x, y] = spot(o.x, o.y); this.fx.flash(x, y, 0, '#ffe01a', 4, 0.35); this.fx.ring(x, y, 0, '#ff4ab8', 5, false, 0.5); this.fx.burst(x, y, 0, 50, ['#ffe01a', '#ff4ab8', '#ffffff'], 10, 1.5); S.play('punch', 0.9); if (this.app.count === 1) this.app.stop(0.07); this.orb = null; this.boost(3.5 + q * 1.5, q > 0.6); return; }
    if (k > COME + STAY + D) { this.orb = null; this.charge = 0.4; ui.pop(this.i, 'Verpasst!', '#ffffff'); S.play('slide'); this.nextAt = this.f + lead(this.level.n, this.app.easy, D) + 0.4; }
  }
  // Getroffen: Turbo. In der Zeit hält nichts den Gleiter auf, dafür gibt es Sterne zum Einsammeln.
  boost(sec, mega) {
    const S = this.app.sound; this.charge = 0; this.turbo = sec; this.turbos++; this.clear(); S.play('turbo'); S.play('fire'); S.say(mega ? 'Mega-Turbo!' : 'Turbo!'); this.app.ui.pop(this.i, mega ? 'MEGA-TURBO!' : 'TURBO!', '#ff8ad0'); this.app.ui.edge(this.i, '#ff3d9a'); this.app.jolt(1.2);
    for (let k = 0; 0.9 + k * 0.85 < sec - 0.2; k++) this.add('left', this.f + 0.9 + k * 0.85, true); const p = Math.random() * 6;
    this.stars.forEach((m, k) => { m.userData = { at: this.f + 0.5 + k * 0.13, x: Math.sin(p + k * 0.32) * X }; m.visible = 0.5 + k * 0.13 < sec; });
  }
  crash(g) {
    const S = this.app.sound, ui = this.app.ui, was = this.points; g.done = g.missed = true; g.g.visible = false; this.crashes++; this.combo = 0; ui.combo(this.i, 0); this.points = Math.max(this.level.base, this.points - CRASH); this.charge = Math.max(0, this.charge - 0.25);
    this.rate = 0.3; this.spin = 1; this.shake = 1; S.play('peng'); this.app.jolt(1); ui.peng(this.i, was - this.points || CRASH); this.burst(['#ff2348', '#ff7a9a', '#ffffff'], 60); if (this.app.count === 1) this.app.stop(0.05);
    if (this.level.lose()) { this.out = 2.6; this.points = this.level.base; this.charge = 0; this.clear(); }
  }

  draw(dt, t, other, ended) {
    const c = this.craft, u = c.userData, boost = this.turbo > 0;
    for (const g of this.pool) if (g.on && !g.missed) { const left = g.at - this.f, held = left < 0 && !g.done; g.draw(dt, t, held ? -2.6 : -left * this.v); }
    for (const m of this.stars) if (m.visible) { const z = -(m.userData.at - this.f) * this.v; if (z > 8) m.visible = false; m.position.set(m.userData.x, 0, z); m.rotation.y = t * 4 + z * 0.02; }
    const o = this.orb, near = o && this.f >= o.from; this.bolt.visible = !!near; this.hands.forEach((h) => { h.visible = !!near && this.motion.present; });
    if (near) {
      const k = clamp((this.f - o.from) / COME, 0, 1), e = 1 - (1 - k) ** 3, [x, y] = spot(o.x, o.y), q = o.size * 3.3 / 1.5; this.bolt.position.set(x * (0.4 + 0.6 * e), y, -140 * (1 - e)); this.bolt.scale.setScalar(q * (1 + (o.ready ? Math.sin(t * 12) * 0.08 : 0))); this.bolt.children[0].rotation.y = Math.sin(t * 5) * 0.6; this.bolt.userData.rings.forEach((m, n) => { m.rotation.set(Math.sin(t * 3 + n) * 0.5, Math.cos(t * 2.6 + n * 2) * 0.5, 0); });
      if (Math.random() < dt * 40) this.fx.sparks.one(this.bolt.position.x + (Math.random() - 0.5) * 2, y + (Math.random() - 0.5) * 2, this.bolt.position.z, 0, 1, 4, '#ffe98a', 0.3, 0.5, 0);
      ['l', 'r'].forEach((n, j) => { const h = this.motion.hand[n].rel, [hx, hy] = spot(clamp(h.x, -1.7, 1.7), clamp(h.y, -1.4, 0.9)); this.hands[j].position.set(hx, hy, 0.6); });
    }
    this.spin = Math.max(0, this.spin - dt * 1.5); this.shake = Math.max(0, this.shake - dt * 2);
    const hum = Math.sin(t * 3 + this.i) * 0.12, e = this.spin * this.spin * (3 - 2 * this.spin);
    c.position.set(this.x, this.y + hum, 0); c.rotation.set(clamp(this.vy * 0.02, -0.5, 0.5), clamp(-this.vx * 0.008, -0.3, 0.3), clamp(-this.vx * 0.028, -0.85, 0.85) - this.x * 0.05 + e * Math.PI * 2);
    ended ? u.h.cheer(dt, t) : u.h.mimic(dt, this.motion, t, true); u.h.hips.position.y = Math.max(0.5, u.h.hips.position.y); u.flame.scale.z = 1; u.flame.scale.set(1, 1, (boost ? 1.5 : 0.95) + Math.sin(t * 50) * 0.12); u.flame.position.z = (1 - u.flame.scale.z) * 1.65;
    for (const s of [-1, 1]) if (Math.random() < dt * (boost ? 50 : 20)) this.fx.sparks.one(this.x + s * 0.62, this.y, 2.6, 0, 0, 24, boost ? '#ff5ab0' : this.i ? '#3affe0' : '#ff8a1f', 0.2, 0.3, 0);
    if (this.rival) this.race(dt, t, other);
    // Landschaft: Jeder Abschnitt weiß, wie weit er schon vorbeigezogen ist
    const n0 = Math.floor((this.m - 20) / CHUNK);
    for (let k = 0; k < VIEW; k++) { const n = n0 + k, o = this.chunks[((n % VIEW) + VIEW) % VIEW]; if (o.k !== n) { o.k = n; const z = Math.floor(Math.max(0, n * CHUNK) / ZONE) % 3; o.forEach((q, j) => { q.geometry = lands()[z][((n % 2) + 2) % 2][j]; }); } o.forEach((q) => { q.position.z = this.m - n * CHUNK; }); }
    const z = Math.floor(this.m / ZONE), Z = ZONES[z % 3], edge = (z + 1) * ZONE - this.m; this.portal.visible = edge < 420; this.portal.position.z = -edge; this.portal.rotation.z = t * 0.6;
    if (z !== this.zone) { this.zone = z; this.app.sound.play('sparkle'); this.app.sound.play('rise'); this.app.jolt(0.7); this.fx.ring(0, 0, -4, '#ffe14a', 9, false, 0.7); if (!this.pool.some((g) => g.on && g.open && !g.done)) this.app.ui.pop(this.i, Z.name, '#ffffff'); }
    const w = 1 - Math.exp(-2.2 * dt); this.fog.lerp((this.tmp ||= new THREE.Color()).set(Z.fog), w); this.light.hemi.color.lerp(this.tmp.set(Z.sky), w); this.light.hemi.groundColor.lerp(this.tmp.set(Z.ground), w); this.light.d.color.lerp(this.tmp.set(Z.sun), w);
    this.skies.forEach((m, i) => { m.material.opacity = damp(m.material.opacity, i === Z.back ? 1 : 0, 2.2, dt); });
    const lp = this.lp.array, len = this.v * 0.05; this.seed.forEach(([a, r, o], i) => { const q = 10 - ((((o - this.m * 1.25) % 120) + 120) % 120); lp.set([Math.cos(a) * r, Math.sin(a) * r * 0.8, q, Math.cos(a) * r, Math.sin(a) * r * 0.8, q - len], i * 6); }); this.lp.needsUpdate = true; this.lines.material.opacity = damp(this.lines.material.opacity, boost ? 0.75 : 0.26, 5, dt);
    this.fx.update(dt);
    const two = this.app.count === 2, k = this.shake * 0.5; this.cam.fov = damp(this.cam.fov, (two ? 74 : 62) + clamp((this.v - 60) * 0.2, 0, 15), 4, dt);
    this.cam.position.set(this.x * 0.42 + Math.sin(t * 61) * k, this.y * 0.4 + 1.9 + Math.sin(t * 73) * k, 8.4); this.cam.lookAt(this.x * 0.5, this.y * 0.42 + 0.4, -14); this.cam.rotateZ(-this.x * 0.012 - this.vx * 0.002);
  }
  // Der andere Gleiter ist im eigenen Bild zu sehen, solange er vorne liegt oder dicht dran ist
  race(dt, t, o) {
    const r = this.rival, d = o.m - this.m, near = Math.abs(d) < 7 ? (d >= 0 ? 1 : -1) * 7 : clamp(d * 0.5 + Math.sign(d) * 3.5, -30, 70); this.gapNow = damp(this.gapNow ?? near, near, 4, dt); r.visible = this.gapNow > 3; r.position.set(o.x * 0.8 + (this.i ? -1.6 : 1.6), o.y * 0.8 + 0.4, -this.gapNow);
    r.rotation.set(0, 0, clamp(-o.vx * 0.03, -0.8, 0.8)); r.userData.h.mimic(dt, o.motion, t, true); r.userData.h.hips.position.y = 0.5; const first = d < -4 ? 1 : d > 4 ? 0 : this.first; if (first && this.first === 0 && this.out <= 0) { this.app.ui.pop(this.i, 'Überholt!', '#ffffff'); this.app.sound.play('turbo'); } this.first = first ?? this.first;
  }
  render(r) { bend.value.set(Math.sin(this.m / 520) * 0.00022, Math.sin(this.m / 710) * 0.00012); r.render(this.scene, this.cam); }
}

export default class GlideGame {
  static id = 'glide'; static title = 'Blitzgleiter'; static song = 'glide';
  static how = [['side', 'Lehn dich nach links oder rechts'], ['up', 'Hüpf oder Arme hoch'], ['duck', 'Duck dich'], ['smash', 'Hau auf den Blitz: Turbo!']];
  constructor(app) {
    this.app = app; const seed = 1 + Math.floor(Math.random() * 1e6); this.flights = Array.from({ length: app.count }, (_, i) => new Flight(app, i, seed)); this.views = this.flights; this.t = 0; this.left = ROUND; this.end = 0; this.over = false;
  }
  update(dt, playing) {
    this.t += dt; const F = this.flights, ui = this.app.ui, S = this.app.sound; if (playing) this.left = Math.max(0, this.left - dt);
    const final = playing && this.left < FINAL && this.left > 0, ended = this.left <= 0;
    if (final && !this.final) { this.final = true; S.heat = 1; ui.banner('Endspurt!'); S.say('Endspurt! Doppelte Punkte!'); S.play('level'); }
    F.forEach((f, i) => f.update(dt, this.t, playing, F[1 - i], final, ended)); ui.clock(Math.ceil(this.left));
    F.forEach((f, i) => { ui.score(i, f.points); if (playing && !ended && f.out <= 0 && f.level.update(f.points)) f.fx.burst(f.x, f.y + 1, -4, 80, ['#ffd21f', '#7b4dff', '#46e6ff', '#ffffff'], 12, 2); });
    if (ended) { if (!this.end) { S.play('go'); S.play('cheer'); ui.banner('Geschafft!'); F.forEach((f) => { f.fx.burst(f.x, f.y, -8, 120, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a'], 14, 2.2); }); } this.end += dt; if (this.end > 2.4) this.done(); }
  }
  done() {
    if (this.over) return; this.over = true; // gemessene Verzögerung für die nächste Runde merken
    const l = this.flights.filter((f) => f.times.length >= 4).map((f) => f.delay); if (l.length) { this.app.set.delay = Math.round(l.reduce((a, b) => a + b) / l.length * 100) / 100; this.app.apply(); }
  }
  result() {
    const F = this.flights, one = F.length === 1, tie = !one && F[0].points === F[1].points, w = !one && F[1].points > F[0].points ? 1 : 0;
    return { title: one ? 'Geschafft!' : tie ? 'Unentschieden!' : `${this.app.names[w]} gewinnt!`, winner: tie ? -1 : w, rows: F.map((f) => ({ i: f.i, value: f.points, level: f.level, unit: 'Punkte', extra: `${f.passed} Tore, ${f.turbos}-mal Turbo, ${f.crashes}-mal Peng${f.best ? `, Reaktion ${f.best.toFixed(2).replace('.', ',')}\u00a0s` : ''}` })) };
  }
  dispose() { this.flights.forEach((f) => dispose(f.scene)); }
}
