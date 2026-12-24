// Blitzgleiter: Schwebegleiter rasen durch Leuchttore. Jedes Tor zeigt erst kurz vorher, wo es offen ist: links, rechts, oben oder unten.
// Der Gleiter bleibt bei z = 0, die Strecke kommt auf ihn zu. Tore laufen nach Zeit, nicht nach Metern. So bleibt die Reaktionszeit auch im Turbo gleich.
import { THREE, G, part, fuse, mesh, clay, shiny, glow, bend, rng, sun, Confetti, backdrop, clamp, damp, mix, dispose } from '../kit.js';
import { Hero, HEROES } from '../characters.js';
import { Level } from '../levels.js';
import { Answer, BLINK, CRASH, Course, FINAL, FLIP, GUARD, HIT, Orb, ROUND, STAGES, STEAL, Steer, TWICE, lead, measure, offer, opened, points, stars } from './glide-rules.js';
import { CHUNK, LANDS, terrain } from './glide-lands.js';

const X = 4.4, Y = 3.1, HW = 7.4, HH = 5.2; // Ausschlag des Gleiters und halbe Größe der Tore
const VIEW = 5, ZONE = 960, TURBO = 5, FAIL = 100; // Punkte weg, wenn alle Herzen verloren sind
const COME = 0.8, STAY = 1.7, THINK = 0.5; // Sekunden: Leuchtkugel fliegt heran und wartet auf den Schlag (plus Verzögerung), bei zweien etwas länger
// Name, Farbe und Ring der Extras
const EXTRAS = { turbo: ['Turbo', '#ff4ab8'], zap: ['Blitz', '#ffe01a'], splat: ['Klecks', '#7dff5a'], shield: ['Schild', '#46c8ff'], twice: ['Doppelt', '#ffb02e'] };
const CUES = { left: 'left', right: 'right', up: 'up', down: 'down' };
const box = new THREE.BoxGeometry(1, 1, 1);
const keep = (g) => { g.userData.keep = true; return g; };

// Tore: dunkler Rahmen, rote Sperre, grüne Öffnung mit Pfeilen
const OPEN = { left: [-(HW + 1.7) / 2, 0, HW - 1.7, HH * 2], right: [(HW + 1.7) / 2, 0, HW - 1.7, HH * 2], up: [0, (HH + 1.1) / 2, HW * 2, HH - 1.1], down: [0, -(HH + 1.1) / 2, HW * 2, HH - 1.1] };
const SHUT = { left: [(HW - 1.7) / 2, 0, HW + 1.7, HH * 2], right: [-(HW - 1.7) / 2, 0, HW + 1.7, HH * 2], up: [0, -(HH - 1.1) / 2, HW * 2, HH + 1.1], down: [0, (HH - 1.1) / 2, HW * 2, HH + 1.1] };
const TURN = { up: 0, right: -Math.PI / 2, down: Math.PI, left: Math.PI / 2 };
let gateGeo;
function gates() {
  if (gateGeo) return gateGeo;
  const line = [];
  for (const s of [-1, 1]) { line.push(part(box, '#cfe4ff', [s * (HW + 0.02), 0, 0.5], [0, 0, 0], [0.16, HH * 2, 0.3]), part(box, '#cfe4ff', [0, s * (HH + 0.02), 0.5], [0, 0, 0], [HW * 2, 0.16, 0.3])); }
  const mark = {}, col = '#22e07a';
  for (const [d, [cx, cy, w, h]] of Object.entries(OPEN)) {
    const l = []; for (const s of [-1, 1]) l.push(part(box, col, [cx + s * (w / 2 - 0.25), cy, 0.4], [0, 0, 0], [0.4, h - 0.3, 0.4]), part(box, col, [cx, cy + s * (h / 2 - 0.25), 0.4], [0, 0, 0], [w - 0.3, 0.4, 0.4]));
    mark[d] = keep(fuse(l));
  }
  const arrow = keep(fuse([0, 1].flatMap((k) => [-1, 1].map((s) => part(box, '#ffe14a', [s * 0.72, k * 1.25 - 0.6, 0.3], [0, 0, s * -0.8], [2.1, 0.55, 0.3])))));
  return (gateGeo = { line: keep(fuse(line)), mark, arrow, plane: keep(new THREE.PlaneGeometry(1, 1)) });
}
// Der Rahmen trägt die Farben der Welt
const frame = (L) => fuse([-1, 1].flatMap((s) => [part(G.box, L.frame, [s * (HW + 0.7), 0, 0], [0, 0, 0], [1.3, HH * 2 + 2.6, 1.3]), part(G.box, L.frame, [0, s * (HH + 0.7), 0], [0, 0, 0], [HW * 2 + 2.6, 1.3, 1.3]), ...[-1, 1].map((q) => part(G.ball, L.knob, [s * (HW + 0.7), q * (HH + 0.7), 0.3], [0, 0, 0], 1.05))]));
const field = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uBend: bend, c: { value: new THREE.Color() }, size: { value: new THREE.Vector2(1, 1) }, t: { value: 0 }, hot: { value: 0 }, dim: { value: 1 } },
  vertexShader: 'uniform vec2 uBend, size; varying vec2 q, e; void main() { e = uv; q = uv * size; vec4 p = modelViewMatrix * vec4(position, 1.0); float zz = p.z * p.z; p.x += uBend.x * zz; p.y -= uBend.y * zz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform vec3 c; uniform vec2 size; uniform float t, hot, dim; varying vec2 q, e; void main() {
    vec2 b = min(e, 1.0 - e) * size; float edge = smoothstep(0.7, 0.1, min(b.x, b.y)), s = smoothstep(0.42, 0.5, abs(fract((q.x + q.y) * 0.22 - t * 0.5) - 0.5) * 2.0);
    float a = mix(0.3 + edge * 0.4, 0.74 + edge * 0.26, hot); vec3 k = mix(c * (0.75 + edge * 0.7), mix(c * 0.4, c * 1.05, s) + c * edge * 0.6, hot); gl_FragColor = vec4(k, a * dim); }` });

class Gate {
  constructor(scene, rim, far) {
    const g = gates(); this.far = far; this.g = new THREE.Group(); this.g.add(mesh(rim, clay, false), mesh(g.line, glow, false));
    this.shut = new THREE.Mesh(g.plane, field()); this.shut.renderOrder = 2; this.way = new THREE.Mesh(g.plane, field()); this.way.material.uniforms.c.value.set('#22e07a'); this.way.renderOrder = 2; this.mark = new THREE.Mesh(g.mark.left, glow); this.arrow = new THREE.Mesh(g.arrow, glow); this.g.add(this.shut, this.way, this.mark, this.arrow); this.g.visible = false; scene.add(this.g); this.on = false;
  }
  set(dir, at, smash = false, { spin = false, blink = false, flip = '' } = {}) {
    Object.assign(this, { dir, at, smash, spin, blink, flip, tease: false, hidden: false, on: true, open: false, k: 0, done: false, missed: false, react: undefined, openAt: 0 }); this.g.rotation.z = 0;
    this.mark.geometry = gates().mark[dir]; this.mark.visible = this.arrow.visible = this.way.visible = false; this.answer = new Answer(dir); return this;
  }
  // Umspringer: erst eine falsche Seite in Gelb, dann die richtige in Grün
  show(dir, tease) { this.dir = dir; this.tease = tease; this.k = 0; this.react = undefined; this.mark.geometry = gates().mark[dir]; this.answer = new Answer(dir); this.way.material.uniforms.c.value.set(tease ? '#ffc81f' : '#22e07a'); }
  off() { this.on = this.g.visible = false; }
  // turn: Sekunden bis zum Öffnen, so lange dreht sich ein Drehtor. seen: so lange leuchtet ein Blinktor
  draw(dt, t, z, turn = 0, seen = 9) {
    this.hidden = this.blink && this.open && !this.done && t - this.openAt > seen; if (this.spin) this.g.rotation.z = Math.max(0, turn) * 2.4;
    this.g.visible = z < 6 && z > -this.far; const dim = clamp((this.far + z) / 40, 0, 1); this.shut.material.uniforms.dim.value = this.way.material.uniforms.dim.value = dim;
    this.g.position.z = z; this.k = this.open && !this.hidden ? Math.min(1, this.k + dt / 0.14) : Math.max(0, this.k - dt / 0.2); const k = 1 - (1 - this.k) ** 3, s = SHUT[this.dir], u = this.shut.material.uniforms;
    const w = mix(HW * 2, s[2], k), h = mix(HH * 2, s[3], k); this.shut.position.set(s[0] * k, s[1] * k, 0); this.shut.scale.set(w, h, 1); u.size.value.set(w, h); u.t.value = t; u.hot.value = this.smash ? 0.6 : k; u.c.value.set(this.smash ? '#ff9a1f' : k > 0.05 ? '#ff2348' : '#7fa6ff');
    if (!this.open || this.k <= 0) { this.mark.visible = this.arrow.visible = this.way.visible = false; return; }
    const o = OPEN[this.dir], push = (t * 2.2) % 1; this.mark.visible = !this.tease; this.arrow.visible = this.way.visible = true; this.way.position.set(o[0], o[1], 0); this.way.scale.set(o[2], o[3], 1); this.way.material.uniforms.size.value.set(o[2], o[3]); this.arrow.rotation.z = TURN[this.dir]; const a = this.arrow.rotation.z + Math.PI / 2, q = (push - 0.5) * 1.1;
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

// Leuchtkugeln und die beiden Hände des Kindes. Hände und Kugeln liegen im selben Maßstab, damit Zielen klappt.
const spot = (x, y) => [x * 3.5, 0.75 - y * 3.1];
const plate = (points, depth = 0.24) => { const g = new THREE.ExtrudeGeometry(new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y))), { depth, bevelEnabled: true, bevelSize: 0.07, bevelThickness: 0.06, bevelSegments: 1 }); g.translate(0, 0, -depth / 2); return g; };
const SIGNS = {
  turbo: () => [mesh([part(G.ball, '#ffffff', [0, 0.1, 0], [0, 0, 0], [0.42, 0.85, 0.42]), part(G.cone, '#ff3d6e', [0, 0.92, 0], [0, 0, 0], [0.3, 0.6, 0.3]), part(G.ball, '#46c8ff', [0, 0.3, 0.34], [0, 0, 0], 0.17), ...[-1, 1].map((q) => part(G.cone, '#ff3d6e', [q * 0.42, -0.45, 0], [0, 0, q * 0.5], [0.24, 0.6, 0.12]))], shiny, false), mesh([part(G.cone, '#ffb02e', [0, -0.98, 0], [Math.PI, 0, 0], [0.28, 0.7, 0.28])], glow, false)],
  zap: () => [mesh([part(plate([[0.15, 0.95], [-0.5, -0.1], [-0.05, -0.1], [-0.2, -0.95], [0.5, 0.2], [0.05, 0.2], [0.42, 0.95]]), '#ffe01a')], glow, false)],
  splat: () => [mesh([part(G.ball, '#4fd12e', [0, 0, 0], [0, 0, 0], [0.62, 0.58, 0.4]), ...Array.from({ length: 7 }, (_, k) => { const a = k * 0.898, d = k % 2 ? 0.92 : 0.74; return part(G.ball, k % 2 ? '#7dff5a' : '#4fd12e', [Math.sin(a) * d, Math.cos(a) * d, 0], [0, 0, 0], k % 2 ? 0.18 : 0.29); })], shiny, false)],
  shield: () => [mesh([part(plate([[-0.7, 0.8], [0, 0.95], [0.7, 0.8], [0.66, 0], [0.4, -0.55], [0, -0.95], [-0.4, -0.55], [-0.66, 0]]), '#2f8cff'), part(G.star, '#ffffff', [0, 0.08, 0.25], [0, 0, 0], 0.4)], shiny, false)],
  twice: () => [mesh([part(G.star, '#ffcf1a', [-0.42, 0.25, 0], [0, 0, 0.2], 0.62), part(G.star, '#ff9a1f', [0.45, -0.28, 0.2], [0, 0, -0.2], 0.62)], shiny, false)],
};
const labels = {};
function label(kind) {
  if (labels[kind]) return labels[kind];
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 320; c.height = 96; x.font = '64px Bagel, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 16; x.strokeStyle = '#1d1633'; x.fillStyle = '#ffffff'; x.strokeText(EXTRAS[kind][0], 160, 50); x.fillText(EXTRAS[kind][0], 160, 50);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (labels[kind] = t);
}
function pod() {
  const g = new THREE.Group(), signs = {}, sign = new THREE.Group(); g.add(sign);
  for (const [k, make] of Object.entries(SIGNS)) { signs[k] = new THREE.Group(); signs[k].add(...make()); sign.add(signs[k]); }
  const rings = {}; for (const [k, [, c]] of Object.entries(EXTRAS)) { rings[k] = [0, 1].map((n) => { const m = mesh([part(new THREE.TorusGeometry(1.5 + n * 0.25, n ? 0.035 : 0.075, 8, 36), n ? '#ffffff' : c)], glow, false); g.add(m); return m; }); }
  const name = new THREE.Sprite(new THREE.SpriteMaterial({ fog: false, depthTest: false, transparent: true, color: '#e8e8e8' })); name.scale.set(3.3, 1, 1); name.position.y = -2.25; name.renderOrder = 8; g.add(name);
  g.userData = { sign, signs, rings, name, show(kind) { if (this.kind === kind) return; this.kind = kind; for (const k in signs) { signs[k].visible = k === kind; rings[k].forEach((m) => { m.visible = k === kind; }); } name.material.map = label(kind); name.material.needsUpdate = true; } }; g.visible = false; return g;
}
// Gezackter Blitz zwischen zwei Punkten, zuckt kurz und verschwindet
class Arc {
  constructor(scene) { this.t = 0; this.l = Array.from({ length: 18 }, () => { const m = mesh([part(box, '#fff3a0', [0, 0, 0.5])], glow, false); m.visible = false; m.frustumCulled = false; scene.add(m); return m; }); this.p = new THREE.Vector3(); this.q = new THREE.Vector3(); }
  fire(a, b) { this.a = a; this.b = b; this.t = 0.4; this.next = 0; }
  update(dt) {
    if (this.t <= 0) return; this.t -= dt; this.next -= dt; const on = this.t > 0; this.l.forEach((m) => { m.visible = on; }); if (!on || this.next > 0) return; this.next = 0.07;
    for (let n = 0; n < 2; n++) { this.p.set(...this.a); for (let k = 0; k < 9; k++) { const f = (k + 1) / 9, w = k < 8 ? 1.5 : 0, m = this.l[n * 9 + k]; this.q.set(...this.a.map((v, j) => mix(v, this.b[j], f) + (Math.random() - 0.5) * 2 * w)); m.position.copy(this.p); m.lookAt(this.q); m.scale.set(n ? 0.1 : 0.24, n ? 0.1 : 0.24, this.p.distanceTo(this.q)); this.p.copy(this.q); } }
  }
}
const glove = (i) => { const g = mesh([part(G.ball, HEROES[i].color, [0, 0, 0], [0, 0, 0], [0.5, 0.52, 0.42]), part(G.ball, HEROES[i].color, [0.4, -0.05, 0.1], [0, 0, 0.5], [0.17, 0.3, 0.18]), part(G.torus, '#ffffff', [0, -0.5, 0], [Math.PI / 2, 0, 0], [0.32, 0.32, 0.5]), part(G.star, '#ffffff', [0, 0.05, 0.42], [0, 0, 0], 0.2)], shiny, false); g.visible = false; return g; };

// Fortschritt auf einer Strecke: Der Balken läuft bis zum nächsten Stern. Einmal erreichte Sterne bleiben.
class Goal extends Level {
  constructor(app, i, n) { super(app, i, 'glide'); this.first = this.n = n; this.stars = 0; }
  get base() { return 0; }
  update(points) {
    const { goal } = STAGES[this.n - 1], at = [0, 1, 1.5, 2].map((k) => k * goal), was = this.stars; this.stars = Math.max(was, stars(this.n, points));
    const k = this.stars > 2 ? 1 : (points - at[this.stars]) / (at[this.stars + 1] - at[this.stars]);
    this.app.ui.level(this.i, this.n, clamp(k, 0, 1), this.stars); this.app.ui.hearts(this.i, this.hearts, this.max);
    if (this.stars === was) return false;
    const S = this.app.sound; this.app.ui.star(this.i, this.stars); S.play('level'); S.play('cheer'); S.play('star', this.stars); if (!was) { this.hearts = this.max; S.say('Geschafft!'); }
    return true;
  }
}

class Flight {
  constructor(app, i, seed, n) {
    this.app = app; this.i = i; this.motion = app.tracker.players[i]; this.level = new Goal(app, i, n); const land = (this.land = LANDS[n - 1]), made = (this.made = terrain(n)); const s = (this.scene = new THREE.Scene());
    this.fog = new THREE.Color(land.fog); s.background = this.fog; s.fog = new THREE.Fog(land.fog, land.far ? 20 : 70, land.far || 430); s.fog.color = this.fog;
    this.light = sun(s, { sky: land.sky, ground: land.ground, color: land.sun, power: 2.3, ambient: 1.6 }); this.light.d.castShadow = false;
    this.back = land.img && backdrop(s, `assets/sky-${land.img}.jpg`, { radius: 600, height: 900, y: 30, arc: Math.PI * 1.25 });
    this.flyers = Array.from({ length: 4 }, (_, k) => { const g = new THREE.Group(); made.flyer.forEach((q, j) => { if (q) { const o = new THREE.Mesh(q, [clay, glow][j]); o.frustumCulled = false; g.add(o); } }); s.add(g); return g; });
    this.chunks = Array.from({ length: VIEW }, (_, k) => { const m = [clay, glow].map((q) => { const o = new THREE.Mesh(made.chunks[0][0], q); o.frustumCulled = false; s.add(o); return o; }); m.k = -1; return m; });
    this.portal = mesh([part(new THREE.TorusGeometry(12, 0.5, 8, 40), '#ffe14a'), part(new THREE.TorusGeometry(13.2, 0.22, 6, 40), '#ff5ad0')], glow, false); this.portal.scale.y = 0.86; s.add(this.portal);
    this.craft = craft(i); s.add(this.craft); this.rival = craft(1 - i); s.add(this.rival); // allein fliegt er als Rivale neben der Strecke mit
    this.pods = [pod(), pod()]; this.arc = new Arc(s); this.bubble = new THREE.Mesh(new THREE.SphereGeometry(2.7, 20, 14), new THREE.MeshBasicMaterial({ color: '#46c8ff', transparent: true, opacity: 0.24, depthWrite: false, blending: THREE.AdditiveBlending })); this.bubble.visible = false; s.add(this.bubble); this.hands = [glove(i), glove(i)]; this.hands[0].scale.x = -1; s.add(...this.pods, ...this.hands);
    this.fx = new Confetti(s, 200); const rim = frame(land); this.pool = Array.from({ length: 9 }, () => new Gate(s, rim, land.far ? land.far * 0.8 : 420));
    const star = keep(fuse([part(G.star, '#ffcf1a', [0, 0, 0], [0, 0, 0], 0.62)])); this.stars = Array.from({ length: 26 }, () => { const m = new THREE.Mesh(star, shiny); m.visible = false; s.add(m); return m; });
    // Fahrtstreifen rundum zeigen das Tempo
    this.seed = Array.from({ length: 70 }, () => [Math.random() * 6.283, 6 + Math.random() * 8, Math.random() * 120]); const lg = new THREE.BufferGeometry(); this.lp = new THREE.BufferAttribute(new Float32Array(420), 3); lg.setAttribute('position', this.lp);
    this.lines = new THREE.LineSegments(lg, new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.4, blending: THREE.AdditiveBlending, depthWrite: false, fog: false })); this.lines.frustumCulled = false; s.add(this.lines);
    this.cam = new THREE.PerspectiveCamera(66, 1, 0.1, 1400);
    this.course = new Course(rng(seed), STAGES[n - 1]); this.steer = new Steer(); this.base = app.set.delay ?? app.lag; this.times = [];
    this.f = 0; this.rate = 1; this.v = 40; this.m = 0; this.x = 0; this.y = 0; this.vx = 0; this.vy = 0; this.spin = 0; this.shake = 0; this.nextAt = 0; this.lastDir = '';
    this.points = this.level.base; this.charge = 0; this.turbo = 0; this.combo = 0; this.passed = 0; this.crashes = 0; this.best = null; this.turbos = 0; this.extras = 0; this.offers = 0; this.guard = 0; this.twice = 0; this.down = 0; this.gone = 24; this.side = seed % 2 ? 1 : -1; this.out = 0; this.top = 0; this.zone = 0; this.safe = 0;
  }
  get delay() { return measure(this.times.slice(-8), this.base); }
  add(dir, at, smash, extra) { const g = this.pool.find((q) => !q.on); return g?.set(dir, at, smash, extra); }
  // Vier Sterne liegen in der Öffnung des nächsten Tores. Wer früh reagiert, sammelt alle ein.
  trail(dir, at) { const free = this.stars.filter((m) => !m.visible); for (let k = 0; k < 4 && free[k]; k++) { free[k].userData = { at: at - 0.7 + k * 0.16, x: dir === 'left' ? -X : dir === 'right' ? X : 0, y: dir === 'up' ? Y : dir === 'down' ? -Y : 0 }; free[k].visible = true; } }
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
    const ox = this.x, oy = this.y; const act = fly && this.turbo <= 0 && this.pool.filter((g) => g.on && g.open && !g.tease && !g.missed && g.answer.ok).sort((p, q) => p.at - q.at)[0], way = act ? act.dir : ''; // bleibt in der Öffnung, bis das Tor vorbei ist
    this.x = damp(this.x, way === 'left' ? -X : way === 'right' ? X : way ? 0 : st.x * X, 13, dt); this.y = damp(this.y, way === 'up' ? Y : way === 'down' ? -Y : way ? 0 : st.y * Y, 12, dt); this.vx = damp(this.vx, (this.x - ox) / dt, 14, dt); this.vy = damp(this.vy, (this.y - oy) / dt, 14, dt);

    if (fly) this.run(dt, t, easy, L, final);
    else if (ended && !this.cleared) { this.cleared = true; this.clear(); this.turbo = 0; }
    let cue = ''; const soon = this.pool.filter((g) => g.on && g.open && !g.done && !g.smash).sort((p, q) => p.at - q.at)[0]; if (soon && !soon.tease && !soon.hidden && fly && this.turbo <= 0) cue = CUES[soon.dir]; if (this.orb?.ready) cue = this.orb.list.length > 1 ? 'smash2' : this.orb.list[0].side < 0 ? 'smashL' : 'smashR';
    ui.cue(this.i, playing && !this.motion.present && !ended ? 'lost' : cue);
    if (fly) { this.twice = Math.max(0, this.twice - dt); this.guard = Math.max(0, this.guard - dt); } this.down = Math.max(0, this.down - dt);
    const b = !fly ? null : this.turbo > 0 ? ['Turbo', this.turbo / TURBO, '#ff3d9a'] : this.twice > 0 ? ['Doppelt', this.twice / TWICE, '#ff9a1f'] : this.guard > 0 ? ['Schild', this.guard / GUARD, '#2f8cff'] : null; ui.badge(this.i, ...(b || [''])); ui.speed(this.i, go * 4, this.turbo > 0 ? this.turbo / TURBO : this.charge);
    this.draw(dt, t, other, ended);
  }

  run(dt, t, easy, L, final) {
    const S = this.app.sound, ui = this.app.ui, D = this.delay, ahead = lead(L, easy, D), late = 0.1 + D * 0.6, st = this.steer, many = (final ? 2 : 1) * (this.twice > 0 ? 2 : 1);
    if (!this.nextAt) this.nextAt = this.f + ahead + 1.9;
    if (this.orb) this.strike(dt, t, D);
    while (this.turbo <= 0 && !this.orb && this.nextAt < this.f + 4.2) { if (!this.pool.some((g) => !g.on)) break; const d = this.course.next(); this.add(d, this.nextAt, false, this.course.now); if (this.course.stage.trail) this.trail(d, this.nextAt); this.nextAt += this.course.space(L, easy); }
    if (this.turbo > 0) { this.turbo -= dt; if (this.turbo <= 0) { this.pool.forEach((g) => { if (g.on && g.at > this.f) g.off(); }); this.nextAt = this.f + ahead + 0.6; S.play('go'); } }
    for (const g of this.pool) {
      if (!g.on) continue; const left = g.at - this.f;
      if (g.smash) { if (left <= 0) { g.off(); this.points += 25 * many; ui.pop(this.i, `Durchbruch! +${25 * many}`, '#ffb02e'); S.play('boom'); S.play('punch', 0.5); this.burst(['#ff9a1f', '#ffd21f', '#ffffff'], 46); this.shake = 0.5; } continue; }
      if (!g.open && g.flip && left <= ahead + FLIP && left > ahead) { const real = g.dir; g.show(g.flip, true); g.real = real; g.open = true; S.play('squeak', 0); }
      if (g.tease && left <= ahead) { g.show(g.real, false); g.open = false; }
      if (!g.open && left <= ahead) { g.open = true; g.openAt = t; g.free = st.ok(g.dir); S.play('gate', ['down', 'left', 'right', 'up'].indexOf(g.dir)); }
      // Die Reaktion zählt ab dem Öffnen. Auch eine zu späte wird gemessen, daraus lernt das Spiel die Verzögerung.
      if (g.open && !g.tease && !g.done) g.answer.read(st, dt);
      if (g.open && !g.tease && g.react === undefined && st.ok(g.dir)) { g.react = g.free ? null : t - g.openAt; if (g.react !== null) this.times.push(g.react); }
      if (g.missed) { if (left < -1.1) g.off(); continue; }
      if (g.done) { if (left < -0.12) g.off(); continue; }
      if (left <= 0 && g.answer.ok) this.pass(g, ahead, D, many); else if (left < -late) this.crash(g);
    }
    for (const m of this.stars) if (m.visible) { const z = -(m.userData.at - this.f) * this.v; if (z > -2 && z < 3 && Math.abs(m.userData.x - this.x) < 2.3 && Math.abs((m.userData.y || 0) - this.y) < 2.6) { m.visible = false; this.points += 10 * many; S.play('coin', this.run5 = ((this.run5 || 0) + 1) % 6); this.fx.sparks.burst(m.userData.x, m.userData.y || this.y, 0, 7, ['#ffd21f', '#fff3a0'], 4, 1.2); } }
  }
  burst(colors, n) { this.fx.burst(this.x, this.y, -2, n, colors, 13, 2); this.fx.flash(this.x, this.y, -2.5, colors[0], 3.4, 0.3); }
  pass(g, ahead, D, many) {
    const S = this.app.sound, ui = this.app.ui, r = g.react == null ? null : Math.max(0.15, g.react - D), q = points(r, ahead - D); g.done = true; this.passed++; this.combo++;
    if (r !== null) this.best = Math.min(this.best ?? 9, r); const pts = q.pts * many; this.points += pts; ui.pop(this.i, `${q.word} +${pts}`, q.pts > 80 ? '#ffd21f' : '#7dffb0'); ui.combo(this.i, this.combo, 'Tore');
    S.play('pass'); S.play('swing'); if (q.pts > 80) { S.play('star', Math.min(3, this.combo % 4)); this.app.jolt(0.3); }
    this.fx.ring(this.x, this.y, -1.5, q.pts > 80 ? '#ffd21f' : '#2dff9a', 3.4, false, 0.4); this.fx.sparks.burst(this.x, this.y, -2, 16, ['#2dff9a', '#ffffff', HEROES[this.i].accent], 7, 1.4);
    if (this.combo % 10 === 0) { this.points += 100; ui.pop(this.i, `Serie ×${this.combo}! +100`, '#ffd21f'); ui.edge(this.i, '#ffd21f'); S.play('sparkle'); }
    this.charge += 0.17 + q.pts / 1000; if (this.charge >= 1 && !this.orb) this.lure();
  }
  // Voller Balken: Die Leuchtkugeln kommen. In der Zeit gibt es keine Tore, das Kind hat beide Hände frei.
  lure() {
    let from = this.f + 0.35; for (const g of this.pool) if (g.on && !g.done) { if (g.open) from = Math.max(from, g.at + 0.45); else g.off(); }
    this.side *= -1; if (Math.random() < 0.3) this.side *= -1; this.orb = { from, list: offer(this.offers++, this.app.count === 2, this.guard > 0).map((k, n) => new Orb(n ? -this.side : this.side, this.level.n, this.app.easy, k)) }; this.charge = 1;
  }
  strike(dt, t, D) {
    const o = this.orb, S = this.app.sound, ui = this.app.ui; if (this.f < o.from) return;
    if (!o.seen) { o.seen = true; S.play('shield'); }
    const k = this.f - o.from; if (k < COME) { o.list.forEach((q) => q.hit(this.motion, 0)); return; }
    if (!o.ready) { o.ready = true; o.at = t; S.play('gate', 3); }
    let got = null; for (const q of o.list) if (q.hit(this.motion, dt)) got ??= q; if (this.tap) got = o.list.find((q) => q.side === Math.sign(Math.round(this.motion.offset * 2))) || o.list[0]; // Tastatur: Pfeil halten wählt die Seite
    if (got) { const q = clamp(1 - (t - o.at - D - 0.3) / 1.2, 0, 1), [x, y] = spot(got.x, got.y), c = EXTRAS[got.kind][1]; this.fx.flash(x, y, 0, c, 4, 0.35); this.fx.ring(x, y, 0, c, 5, false, 0.5); this.fx.burst(x, y, 0, 50, [c, '#ffffff', '#ffe01a'], 10, 1.5); S.play('punch', 0.9); if (this.app.count === 1) this.app.stop(0.07); this.orb = null; this.take(got.kind, q); return; }
    if (k > COME + STAY + D + (o.list.length > 1 ? THINK : 0)) { this.orb = null; this.charge = 0.4; ui.pop(this.i, 'Verpasst!', '#ffffff'); S.play('slide'); this.nextAt = this.f + lead(this.level.n, this.app.easy, D) + 0.4; }
  }
  take(kind, q) {
    const S = this.app.sound, ui = this.app.ui; this.extras++; if (kind === 'turbo') { this.boost(3.5 + q * 1.5, q > 0.6); return; }
    this.charge = 0; this.nextAt = this.f + lead(this.level.n, this.app.easy, this.delay) + 0.5; ui.edge(this.i, EXTRAS[kind][1]);
    if (kind === 'shield') { this.guard = GUARD; ui.pop(this.i, 'SCHILD!', '#7ad8ff'); S.play('shield'); S.say('Schild!'); }
    if (kind === 'twice') { this.twice = TWICE; ui.pop(this.i, 'DOPPELTE PUNKTE!', '#ffb02e'); S.play('sparkle'); S.say('Doppelte Punkte!'); }
    if (kind === 'zap' || kind === 'splat') this.shoot(kind);
  }
  // Angriff auf den anderen Gleiter. Er kostet nie ein Herz, sonst wäre der Schwächere schnell raus.
  shoot(kind) {
    const S = this.app.sound, ui = this.app.ui, r = this.rival, seen = r.visible, to = seen ? r.position.toArray() : [this.x + 7, 9, 6], from = [this.x, this.y + 0.6, -1.6], zap = kind === 'zap';
    if (zap) { this.arc.fire(from, to); S.play('zap'); } else { S.play('splat'); for (let k = 0; k < 26; k++) this.fx.sparks.one(...from, (to[0] - from[0]) * 2 + (Math.random() - 0.5) * 6, (to[1] - from[1]) * 2 + Math.random() * 4, (to[2] - from[2]) * 2, '#7dff5a', 0.5, 0.6, 3); }
    S.say(zap ? 'Blitz!' : 'Klecks!'); if (seen) { this.fx.flash(...to, EXTRAS[kind][1], 2.8, 0.35); this.fx.burst(...to, 40, [EXTRAS[kind][1], '#ffffff'], 9, 1.8); }
    const foe = this.foe; if (foe && !foe.struck(kind)) { ui.pop(this.i, 'Abgewehrt!', '#7ad8ff'); return; }
    if (!foe) { this.down = 3; for (let k = 0; k < 10; k++) this.fx.sparks.one(...to, (Math.random() - 0.5) * 14, Math.random() * 10, 12, '#ffd21f', 0.5, 0.9, 8); }
    this.points += HIT; ui.pop(this.i, `Volltreffer! +${HIT}`, EXTRAS[kind][1]);
  }
  // Liefert false, wenn das Schild den Angriff abfängt
  struck(kind) {
    const S = this.app.sound, ui = this.app.ui; if (this.guard > 0) { this.parry(); return false; }
    if (this.out > 0) return true;
    if (kind === 'splat') { ui.splat(this.i); ui.pop(this.i, 'Platsch!', '#7dff5a'); return true; }
    this.arc.fire([this.x + 2, 16, -9], [this.x, this.y + 0.4, 0]); this.fx.flash(this.x, this.y, -1, '#ffe01a', 2.6, 0.35); this.burst(['#ffe01a', '#ffffff'], 40);
    this.rate = 0.35; this.spin = 1; this.shake = 0.8; this.points = Math.max(this.level.base, this.points - STEAL); ui.edge(this.i, '#ffe01a'); ui.pop(this.i, 'Erwischt!', '#ffe01a'); return true;
  }
  parry() { this.guard = 0; this.shake = 0.4; this.fx.ring(this.x, this.y, 0.5, '#46c8ff', 6, false, 0.6); this.burst(['#46c8ff', '#ffffff'], 40); this.app.sound.play('shield'); this.app.sound.play('punch', 0.4); this.app.ui.edge(this.i, '#46c8ff'); this.app.ui.pop(this.i, 'Schild hält!', '#7ad8ff'); }
  // Getroffen: Turbo. In der Zeit hält nichts den Gleiter auf, dafür gibt es Sterne zum Einsammeln.
  boost(sec, mega) {
    const S = this.app.sound; this.charge = 0; this.turbo = sec; this.turbos++; this.clear(); S.play('turbo'); S.play('fire'); S.say(mega ? 'Mega-Turbo!' : 'Turbo!'); this.app.ui.pop(this.i, mega ? 'MEGA-TURBO!' : 'TURBO!', '#ff8ad0'); this.app.ui.edge(this.i, '#ff3d9a'); this.app.jolt(1.2);
    for (let k = 0; 0.9 + k * 0.85 < sec - 0.2; k++) this.add('left', this.f + 0.9 + k * 0.85, true); const p = Math.random() * 6;
    this.stars.forEach((m, k) => { m.userData = { at: this.f + 0.5 + k * 0.13, x: Math.sin(p + k * 0.32) * X }; m.visible = 0.5 + k * 0.13 < sec; });
  }
  crash(g) {
    if (this.guard > 0) { g.done = g.missed = true; g.g.visible = false; this.parry(); return; }
    const S = this.app.sound, ui = this.app.ui, was = this.points; g.done = g.missed = true; g.g.visible = false; this.crashes++; this.combo = 0; ui.combo(this.i, 0); this.points = Math.max(this.level.base, this.points - CRASH); this.charge = Math.max(0, this.charge - 0.25);
    this.rate = 0.3; this.spin = 1; this.shake = 1; S.play('peng'); this.app.jolt(1); ui.peng(this.i, was - this.points || CRASH); this.burst(['#ff2348', '#ff7a9a', '#ffffff'], 60); if (this.app.count === 1) this.app.stop(0.05);
    if (this.level.lose()) { this.out = 2.6; this.points = Math.max(0, this.points - FAIL); this.charge = 0; this.clear(); }
  }

  draw(dt, t, other, ended) {
    const c = this.craft, u = c.userData, boost = this.turbo > 0;
    for (const g of this.pool) if (g.on && !g.missed) { const left = g.at - this.f, held = left < 0 && !g.done; g.draw(dt, t, held ? -2.6 : -left * this.v, left - lead(this.level.n, this.app.easy, this.delay), BLINK + this.delay); }
    for (const m of this.stars) if (m.visible) { const z = -(m.userData.at - this.f) * this.v; if (z > 8) m.visible = false; m.position.set(m.userData.x, m.userData.y || 0, z); m.rotation.y = t * 4 + z * 0.02; }
    const o = this.orb, near = o && this.f >= o.from; this.pods.forEach((p, n) => { p.visible = !!near && n < o.list.length; }); this.hands.forEach((h) => { h.visible = !!near && this.motion.present; });
    if (near) {
      const k = clamp((this.f - o.from) / COME, 0, 1), e = 1 - (1 - k) ** 3;
      o.list.forEach((q, n) => {
        const p = this.pods[n], u = p.userData, [x, y] = spot(q.x, q.y); u.show(q.kind); p.position.set(x * (0.4 + 0.6 * e), y, -140 * (1 - e)); p.scale.setScalar(q.size * 2.2 * (1 + (o.ready ? Math.sin(t * 12 + n * 3) * 0.08 : 0)));
        u.sign.rotation.y = Math.sin(t * 5 + n) * 0.5; u.rings[q.kind].forEach((m, j) => { m.rotation.set(Math.sin(t * 3 + j) * 0.5, Math.cos(t * 2.6 + j * 2) * 0.5, 0); });
        if (Math.random() < dt * 24) this.fx.sparks.one(p.position.x + (Math.random() - 0.5) * 2, y + (Math.random() - 0.5) * 2, p.position.z, 0, 1, 4, EXTRAS[q.kind][1], 0.3, 0.5, 0);
      });
      ['l', 'r'].forEach((n, j) => { const h = this.motion.hand[n].rel, [hx, hy] = spot(clamp(h.x, -1.7, 1.7), clamp(h.y, -1.4, 0.9)); this.hands[j].position.set(hx, hy, 0.6); });
    }
    this.spin = Math.max(0, this.spin - dt * 1.5); this.shake = Math.max(0, this.shake - dt * 2);
    const hum = Math.sin(t * 3 + this.i) * 0.12, e = this.spin * this.spin * (3 - 2 * this.spin);
    c.position.set(this.x, this.y + hum, 0); c.rotation.set(clamp(this.vy * 0.02, -0.5, 0.5), clamp(-this.vx * 0.008, -0.3, 0.3), clamp(-this.vx * 0.028, -0.85, 0.85) - this.x * 0.05 + e * Math.PI * 2);
    ended ? u.h.cheer(dt, t) : u.h.mimic(dt, this.motion, t, true); u.h.hips.position.y = Math.max(0.5, u.h.hips.position.y); u.flame.scale.z = 1; u.flame.scale.set(1, 1, (boost ? 1.5 : 0.95) + Math.sin(t * 50) * 0.12); u.flame.position.z = (1 - u.flame.scale.z) * 1.65;
    for (const s of [-1, 1]) if (Math.random() < dt * (boost ? 50 : 20)) this.fx.sparks.one(this.x + s * 0.62, this.y, 2.6, 0, 0, 24, boost ? '#ff5ab0' : this.i ? '#3affe0' : '#ff8a1f', 0.2, 0.3, 0);
    this.bubble.visible = this.guard > 0 && !ended && (this.guard > 3 || Math.sin(t * 16) > 0); this.bubble.position.copy(c.position); this.bubble.scale.setScalar(1 + Math.sin(t * 4) * 0.03); this.arc.update(dt);
    if (other) this.race(dt, t, other); else this.lone(dt, t);
    // Landschaft: Jeder Abschnitt weiß, wie weit er schon vorbeigezogen ist
    const n0 = Math.floor((this.m - 20) / CHUNK);
    for (let k = 0; k < VIEW; k++) { const n = n0 + k, o = this.chunks[((n % VIEW) + VIEW) % VIEW]; if (o.k !== n) { o.k = n; o.forEach((q, j) => { const g = this.made.chunks[((n % 3) + 3) % 3][j]; q.visible = !!g; if (g) q.geometry = g; }); } o.forEach((q) => { q.position.z = this.m - n * CHUNK; }); }
    // Alle 960 Meter führt ein Ring in die nächste Etappe, dort wechselt das Licht
    const L = this.land, z = Math.floor(this.m / ZONE), odd = z % 2, edge = (z + 1) * ZONE - this.m; this.portal.visible = edge < (L.far || 420); this.portal.position.z = -edge; this.portal.rotation.z = t * 0.6;
    if (z !== this.zone) { this.zone = z; this.app.sound.play('sparkle'); this.app.sound.play('rise'); this.app.jolt(0.7); this.fx.ring(0, 0, -4, '#ffe14a', 9, false, 0.7); }
    const w = 1 - Math.exp(-2.2 * dt), tmp = (this.tmp ||= new THREE.Color()); this.fog.lerp(tmp.set(odd ? L.fog2 : L.fog), w); this.light.hemi.color.lerp(tmp.set(odd ? L.sky2 : L.sky), w); this.back?.material.color.lerp(tmp.set(odd ? L.sky2 : '#ffffff'), w);
    this.flyers.forEach((g, k) => { const s = k % 2 ? 1 : -1, d = ((k * 57 - this.m * 0.22 - t * 3) % 230 + 230) % 230; g.position.set(s * (13 + (k % 3) * 2 + Math.sin(t * 0.9 + k) * 1.5), Math.sin(t * 1.1 + k * 2) * 2 + 1 + k * 1.4, -d + 12); g.rotation.set(Math.sin(t * 1.7 + k) * 0.12, 0, Math.sin(t * 2.6 + k * 1.3) * 0.3); g.scale.setScalar(1.25); });
    const [colors, up, size, many] = L.air; for (let n = many * dt * 1.6 + Math.random(); n >= 1; n--) this.fx.sparks.one((Math.random() - 0.5) * 34, (Math.random() - 0.5) * 22 - up, -46 - Math.random() * 20, (Math.random() - 0.5) * 3, up, 46, colors[Math.floor(Math.random() * colors.length)], size, 1.3, 0);
    const lp = this.lp.array, len = this.v * 0.05; this.seed.forEach(([a, r, o], i) => { const q = 10 - ((((o - this.m * 1.25) % 120) + 120) % 120); lp.set([Math.cos(a) * r, Math.sin(a) * r * 0.8, q, Math.cos(a) * r, Math.sin(a) * r * 0.8, q - len], i * 6); }); this.lp.needsUpdate = true; this.lines.material.opacity = damp(this.lines.material.opacity, boost ? 0.75 : 0.26, 5, dt);
    this.fx.update(dt);
    const two = this.app.count === 2, k = this.shake * 0.5; this.cam.fov = damp(this.cam.fov, (two ? 74 : 62) + clamp((this.v - 60) * 0.2, 0, 15), 4, dt);
    this.cam.position.set(this.x * 0.42 + Math.sin(t * 61) * k, this.y * 0.4 + 1.9 + Math.sin(t * 73) * k, 8.4); this.cam.lookAt(this.x * 0.5, this.y * 0.42 + 0.4, -14); this.cam.rotateZ(-this.x * 0.012 - this.vx * 0.002);
  }
  // Allein: Der Rivale fliegt neben der Strecke voraus, damit er kein Tor verdeckt. Getroffen fällt er zurück und holt wieder auf.
  lone(dt, t) {
    const r = this.rival, hit = this.down > 0; this.gone = damp(this.gone, hit ? -14 : 24 + Math.sin(t * 0.6) * 6, hit ? 1.6 : 1.1, dt); r.visible = this.gone > -7;
    r.position.set((this.i ? -1 : 1) * 9.4 + Math.sin(t * 1.3) * 0.8, 4.6 + Math.sin(t * 1.9) * 0.7 - (hit ? 2 : 0), -this.gone); r.rotation.set(0, 0, hit ? t * 9 : Math.sin(t * 1.3 + 1.5) * 0.25); r.userData.h.cheer(dt, t); r.userData.h.hips.position.y = 0.5;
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
  static stages = true; static ask = 'Welche Strecke?'; static variants = LANDS.map((l, k) => ({ id: `s${k + 1}`, title: `Level ${k + 1}: ${l.name}` }));
  static get note() { return 'Zehn Level'; }
  // Kacheln der Levelauswahl: offene mit Sternen, die übrigen mit Schloss
  static tiles(app) {
    const got = app.store.get('glide.stars', {});
    return LANDS.map((l, k) => { const n = k + 1, open = !!app.set.open || opened(n, got); return { id: `s${n}`, img: `glide-${n}`, n, title: l.name, locked: !open, stars: open ? got[n] || 0 : null, note: open ? '' : `Erst Level ${k} schaffen` }; });
  }
  static hints(id) { const n = +id.slice(1); return n === 1 ? this.how : [STAGES[n - 1].new, this.how[3]]; }
  static how = [['side', 'Lehn dich nach links oder rechts'], ['up', 'Hüpf oder Arme hoch'], ['duck', 'Duck dich'], ['smash', 'Hau auf die Kugeln: Extras!']];
  constructor(app, id = 's1') {
    this.app = app; this.n = +id.slice(1); this.song = `glide${this.n}`; app.sound.heat = (this.n - 1) / 14; const seed = 1 + Math.floor(Math.random() * 1e6); this.flights = Array.from({ length: app.count }, (_, i) => new Flight(app, i, seed, this.n)); this.flights.forEach((f, i, l) => { f.foe = l[1 - i]; }); this.views = this.flights; this.t = 0; this.left = ROUND; this.end = 0; this.over = false;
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
    const F = this.flights, one = F.length === 1, tie = !one && F[0].points === F[1].points, w = !one && F[1].points > F[0].points ? 1 : 0, n = this.n, best = Math.max(...F.map((f) => f.level.stars)), { goal } = STAGES[n - 1];
    // Zu zweit genügt es, wenn einer das Ziel erreicht
    const got = this.app.store.get('glide.stars', {}), fresh = best > 0 && !got[n]; if (best > (got[n] || 0)) { got[n] = best; this.app.store.set('glide.stars', got); }
    const next = n < STAGES.length && (best > 0 || got[n] || this.app.set.open) ? { id: `s${n + 1}`, text: fresh ? `Neu: Level ${n + 1}` : `Weiter: Level ${n + 1}` } : null;
    return { title: one ? (!best ? 'Fast geschafft!' : n === STAGES.length ? 'Alle zehn geschafft!' : `Level ${n} geschafft!`) : tie ? 'Unentschieden!' : `${this.app.names[w]} gewinnt!`, say: one ? (best ? 'Geschafft!' : 'Zeit um!') : null, next, winner: tie ? -1 : w, rows: F.map((f) => ({ i: f.i, value: f.points, level: f.level, stars: f.level.stars, unit: 'Punkte', extra: `${f.level.stars ? '' : `Noch ${goal - f.points} Punkte bis zum Ziel. `}${f.passed} Tore, ${f.extras} Extras, ${f.crashes}-mal Peng${f.best ? `, Reaktion ${f.best.toFixed(2).replace('.', ',')}\u00a0s` : ''}` })) };
  }
  dispose() { this.flights.forEach((f) => dispose(f.scene)); }
}
