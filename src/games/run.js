// Sternenlauf: auf der Stelle laufen, hüpfen, ducken, zur Seite springen. Zu zweit als Rennen.
import { THREE, G, part, fuse, mesh, clay, shiny, glow, bend, rng, sun, Confetti, backdrop, clamp, damp, mix, dispose } from '../kit.js';
import { Hero } from '../characters.js';

const LENGTH = 720, BIOME = 240, LANE = 2.1, CHUNK = 60, AHEAD = 130;
const BIOMES = [
  { name: 'Zuckerwiese', grass: ['#8fd94f', '#7ecb45'], path: ['#ff9ec4', '#ffb4d2', '#ff8ab8', '#ffc4db'], gap: '#e86f9f', tuft: '#5cb531', dots: ['#ffffff', '#ffd23d', '#ff6fa8', '#b58bff'], edge: '#fff3fa', fog: '#cdeee6', sky: '#dff6ff', groundLight: '#7cc152', sun: '#fff0cf', power: 2.7, amb: 1.5 },
  { name: 'Kristallhöhle', grass: ['#3a2478', '#33206c'], path: ['#7a62ea', '#8f79f5', '#6750d2', '#a48fff'], gap: '#3c2796', tuft: '#46e6ff', dots: ['#ff70e0', '#46e6ff', '#b8a6ff'], edge: '#46e6ff', fog: '#2a1b63', sky: '#9c8bff', groundLight: '#4a2ea0', sun: '#bfe4ff', power: 2.0, amb: 2.5 },
  { name: 'Schneeberg', grass: ['#f3f9ff', '#e4f0fd'], path: ['#8ccdf2', '#a9dcf8', '#78c0ec', '#c3e8fb'], gap: '#5aa5da', tuft: '#c6e2f7', dots: ['#ffffff', '#cfe8fb', '#ff6b6b'], edge: '#ffffff', fog: '#d5eafc', sky: '#ffffff', groundLight: '#b9d9f5', sun: '#fff4e0', power: 2.3, amb: 1.5 },
];

let geo; // Bauteile werden einmal erzeugt und von beiden Bildschirmhälften genutzt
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

  const log = (bark, cut, moss) => fuse([part(G.cyl, bark, [0, 0.42, 0], [0, 0, Math.PI / 2], [0.42, 6.6, 0.42]), part(G.cyl, cut, [3.31, 0.42, 0], [0, 0, Math.PI / 2], [0.34, 0.04, 0.34]), part(G.cyl, cut, [-3.31, 0.42, 0], [0, 0, Math.PI / 2], [0.34, 0.04, 0.34]), ...[-2, 0.4, 2.2].map((x) => part(G.lowBall, moss, [x, 0.74, 0.05], [0, 0, 0], [0.6, 0.18, 0.36]))]);
  const arch = (post, bar, deco) => fuse([part(G.cyl, post, [-3.6, 1.8, 0], [0, 0, 0], [0.34, 3.6, 0.34]), part(G.cyl, post, [3.6, 1.8, 0], [0, 0, 0], [0.34, 3.6, 0.34]), part(G.box, bar, [0, 2.35, 0], [0, 0, 0], [7.4, 1.5, 0.6]), ...[-2.4, -0.8, 0.8, 2.4].map((x, i) => part(G.box, i % 2 ? '#ffffff' : deco, [x, 2.35, 0.27], [0, 0, 0.5], [0.55, 1.75, 0.16])), part(G.lowBall, deco, [-3.6, 3.7, 0], [0, 0, 0], 0.5), part(G.lowBall, deco, [3.6, 3.7, 0], [0, 0, 0], 0.5)]);
  const block = (c, d, s) => fuse([part(G.box, c, [0, 1.1, 0], [0, 0, 0], [1.9, 2.2, 1.5]), part(G.box, d, [0, 2.15, 0], [0, 0, 0], [2.05, 0.35, 1.65]), part(G.ball, '#ffffff', [-0.38, 1.35, 0.76], [0, 0, 0], [0.27, 0.32, 0.1]), part(G.ball, '#ffffff', [0.38, 1.35, 0.76], [0, 0, 0], [0.27, 0.32, 0.1]), part(G.ball, '#1c1430', [-0.33, 1.3, 0.84], [0, 0, 0], [0.12, 0.16, 0.06]), part(G.ball, '#1c1430', [0.33, 1.3, 0.84], [0, 0, 0], [0.12, 0.16, 0.06]), part(G.box, s, [-0.4, 1.8, 0.8], [0, 0, -0.35], [0.6, 0.14, 0.12]), part(G.box, s, [0.4, 1.8, 0.8], [0, 0, 0.35], [0.6, 0.14, 0.12]), part(G.box, '#1c1430', [0, 0.72, 0.76], [0, 0, 0], [0.75, 0.16, 0.08])]);
  const gate = (c, d) => fuse([part(G.cyl, c, [-5, 3, 0], [0, 0, 0], [0.7, 6, 0.7]), part(G.cyl, c, [5, 3, 0], [0, 0, 0], [0.7, 6, 0.7]), part(new THREE.TorusGeometry(5, 0.7, 10, 24, Math.PI), d, [0, 6, 0]), part(G.star, '#ffd21f', [0, 11.2, 0.6], [0, 0, 0], 1.3), part(G.ball, d, [-5, 0.3, 0], [0, 0, 0], [1.3, 0.8, 1.3]), part(G.ball, d, [5, 0.3, 0], [0, 0, 0], [1.3, 0.8, 1.3])]);
  const check = []; for (let i = 0; i < 12; i++) for (let j = 0; j < 3; j++) check.push(part(G.box, (i + j) % 2 ? '#ffffff' : '#1c1430', [-5.5 + i, 6.2 + j * 0.8, 0], [0, 0, 0], [1, 0.8, 0.4]));

  const blade = new THREE.ConeGeometry(1, 1, 5), dot = new THREE.IcosahedronGeometry(1, 1);
  const ground = (b) => {
    const a = [], c = BIOMES[b], rr = rng(b + 9);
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
  const flake = part(G.lowBall, '#ffffff', [0, 0, 0], [0, 0, 0], 0.06);
  geo = {
    ground: [0, 1, 2].map(ground),
    props: [
      [tree('#4fbf4a', '#79d455'), tree('#ff9ed0', '#ffc2e2'), lolly('#ff5d8f', '#ffffff'), lolly('#36c5f0', '#fff36b'), shroom('#ff4d5e'), hill('#86d24c')],
      [crystal('#4be0ff', '#a26bff'), crystal('#ff6bd0', '#8f7bff'), crystal('#7dffcf', '#49b5ff'), shroom('#36e0ff'), shroom('#ff70e0'), hill('#41298a')],
      [pine(), pine(), snowman(), pine(), crystal('#c9f1ff', '#9adcff'), hill('#ffffff')],
    ],
    log: [log('#9a5530', '#f3c98b', '#6cc24a'), log('#7f6bff', '#d7f8ff', '#46e6ff'), log('#7a4a33', '#f0cfa0', '#ffffff')],
    arch: [arch('#ff5d8f', '#ffd23d', '#ff5d8f'), arch('#46e6ff', '#5b3fd0', '#ff70e0'), arch('#d9483b', '#3aa6e8', '#d9483b')],
    block: [block('#ff7a3d', '#ffd23d', '#a83212'), block('#e14fd0', '#46e6ff', '#5c1470'), block('#58b8f5', '#ffffff', '#1d4f8f')],
    gate: [gate('#ff8ac0', '#ffd23d'), gate('#5b3fd0', '#46e6ff'), gate('#ffffff', '#7cc8f5')],
    finish: fuse([part(G.cyl, '#ff3d6e', [-6, 4.3, 0], [0, 0, 0], [0.4, 8.6, 0.4]), part(G.cyl, '#ff3d6e', [6, 4.3, 0], [0, 0, 0], [0.4, 8.6, 0.4]), ...check, part(G.star, '#ffd21f', [0, 9.6, 0], [0, 0, 0], 1.1)]),
    coin, turbo, flake,
  };
  Object.values(geo).flat(2).forEach((g) => { g.userData.keep = true; });
  return geo;
}

// Beide Kinder bekommen exakt dieselbe Strecke.
export function course(seed, easy) {
  const r = rng(seed), list = [], gap = easy ? 30 : 23;
  const coins = (z, lane, n, arc) => { for (let i = 0; i < n; i++) list.push({ type: 'coin', z: z + i * 1.9, lane, y: arc ? 1 + Math.sin(((i + 0.5) / n) * Math.PI) * 1.7 : 1 }); };
  coins(16, 0, 6);
  const intro = ['log', 'arch', 'side', 'log', 'side', 'arch'];
  let z = 48, i = 0, lane = 0, lastType = '';
  while (z < LENGTH - 30) {
    let type = intro[i] || ['log', 'arch', 'side', 'side', 'log'][Math.floor(r() * 5)];
    if (type === lastType && type !== 'side') type = 'side';
    lastType = type;
    if (Math.abs(((z + BIOME / 2) % BIOME) - BIOME / 2) < 9) z += 12; // Platz für das Tor
    if (type === 'side') {
      const mid = r() < 0.4;
      const free = mid ? [-1, 1] : [r() < 0.5 ? -1 : 1];
      const blocked = [-1, 0, 1].filter((l) => !free.includes(l));
      list.push({ type, z, blocked, free });
      lane = free[Math.floor(r() * free.length)];
      coins(z - 5, lane, 6);
    } else {
      list.push({ type, z });
      if (type === 'log') coins(z - 4.6, 0, 6, true); else coins(z + 5, 0, 4);
    }
    if (i % 6 === 5) list.push({ type: 'turbo', z: z + gap * 0.5, lane: 0, y: 1.1 });
    else if (r() < 0.6) coins(z + gap * 0.42, Math.floor(r() * 3) - 1, 4);
    z += gap * (0.9 + r() * 0.25); i++;
  }
  return list.sort((a, b) => a.z - b.z);
}

class Track {
  constructor(app, i, list, seed) {
    const g = parts();
    this.app = app; this.i = i; this.motion = app.tracker.players[i];
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(BIOMES[0].fog);
    this.scene.fog = new THREE.Fog(BIOMES[0].fog, 45, AHEAD);
    this.light = sun(this.scene);
    this.skies = ['day', 'cave', 'snow'].map((n, i) => { const m = backdrop(this.scene, `assets/sky-${n}.jpg`, { radius: 200, height: 172, y: 58, arc: Math.PI * 1.25 }); m.material.transparent = true; m.material.opacity = i ? 0 : 1; return m; });
    this.cam = new THREE.PerspectiveCamera(60, 1, 0.1, 420);
    this.hero = new Hero(i); this.hero.root.rotation.y = Math.PI; this.scene.add(this.hero.root);
    this.fx = new Confetti(this.scene);
    this.items = list.map((o) => ({ ...o, done: false }));
    for (const o of this.items) {
      const b = Math.min(2, Math.floor(o.z / BIOME));
      if (o.type === 'coin' || o.type === 'turbo') { o.m = new THREE.Mesh(g[o.type], shiny); o.m.position.set(o.lane * LANE, o.y, -o.z); o.m.castShadow = true; }
      else if (o.type === 'side') { o.m = new THREE.Group(); for (const l of o.blocked) { const k = new THREE.Mesh(g.block[b], clay); k.position.x = l * LANE; k.castShadow = true; o.m.add(k); } o.m.position.z = -o.z; }
      else { o.m = new THREE.Mesh(g[o.type][b], clay); o.m.castShadow = true; o.m.position.z = -o.z; }
      o.m.visible = false; this.scene.add(o.m);
    }
    this.chunks = [];
    for (let k = -1; k * CHUNK < LENGTH + 200; k++) { const b = clamp(Math.floor((k * CHUNK) / BIOME), 0, 2); const m = new THREE.Mesh(g.ground[b], clay); m.receiveShadow = true; m.position.z = -k * CHUNK; this.scene.add(m); this.chunks.push(m); }
    const r = rng(seed + 3); this.props = [];
    for (let z = -10; z < LENGTH + 150; z += 4.2) for (const s of [-1, 1]) {
      const b = clamp(Math.floor(z / BIOME), 0, 2), far = r();
      const k = far > 0.75 ? 5 : Math.floor(r() * 5);
      const m = new THREE.Mesh(g.props[b][k], b === 1 && k < 3 ? shiny : clay);
      m.position.set(s * (k === 5 ? 17 + r() * 16 : 6 + r() * r() * 17), k === 5 ? -0.8 : 0, -z - r() * 4);
      m.rotation.y = k === 2 || k === 3 ? (r() - 0.5) * 0.7 : r() * 6; m.scale.setScalar(0.75 + r() * 0.6); m.castShadow = k !== 5 && Math.abs(m.position.x) < 12;
      this.scene.add(m); this.props.push(m);
    }
    [1, 2].forEach((b) => { const m = new THREE.Mesh(g.gate[b], clay); m.position.z = -b * BIOME; m.castShadow = true; this.scene.add(m); this.props.push(m); });
    const f = new THREE.Mesh(g.finish, clay); f.position.z = -LENGTH; f.castShadow = true; this.scene.add(f); this.props.push(f);
    this.snow = new THREE.InstancedMesh(g.flake, glow, 160); this.snow.frustumCulled = false; this.snow.visible = false; this.scene.add(this.snow);
    this.flakes = Array.from({ length: 160 }, () => [Math.random() * 30 - 15, Math.random() * 12, Math.random() * 34, 1 + Math.random() * 1.5]);

    this.dist = 0; this.speed = 0; this.x = 0; this.y = 0; this.air = -1; this.stun = 0; this.turbo = 0; this.coins = 0; this.hits = 0; this.steps = 0;
    this.lastAir = -9; this.lastDuck = -9; this.laneAt = [[0, 0]]; this.finished = 0; this.combo = 0; this.shake = 0; this.points = 0; this.perfect = 0; this.top = 0;
  }

  update(dt, t, playing, easy, lag, other) {
    const m = this.motion, a = this.app, S = a.sound;
    for (const e of m.take()) if (playing && !this.finished && e.type === 'jump' && this.air < 0) { this.air = 0; S.play('jump'); }
    if (playing && !this.finished) {
      const floor = m.present ? (easy ? 3.2 : 1.2) : 0;
      let want = m.present ? mix(floor, easy ? 13 : 15, m.effort) : 0;
      if (other && other.dist - this.dist > 25) want *= 1.13; // wer hinten liegt, bekommt Rückenwind
      if (this.turbo > 0) want = Math.max(want, 9) * 1.5;
      if (this.stun > 0) want *= 0.3;
      this.speed = damp(this.speed, want, want > this.speed ? 2.6 : 3.2, dt);
    } else this.speed = damp(this.speed, 0, this.finished ? 1.6 : 4, dt);
    this.top = Math.max(this.top, this.speed);
    this.dist += this.speed * dt; this.turbo -= dt; this.stun -= dt;

    if (this.air >= 0) { this.air += dt / 0.78; this.lastAir = t; if (this.air >= 1) this.air = -1; }
    this.y = this.air >= 0 ? Math.sin(this.air * Math.PI) * 1.75 : 0;
    const duck = m.duck && playing && this.air < 0;
    if (duck) { if (t - this.lastDuck > 0.3) { S.play('slide'); this.duckAt = t; } this.lastDuck = t; }
    const lane = playing ? m.lane : 0;
    if (lane !== this.laneAt.at(-1)[1]) { this.laneAt.push([t, lane]); if (this.laneAt.length > 12) this.laneAt.shift(); }
    this.x = damp(this.x, lane * LANE, 11, dt);

    const near = -this.hero.root.position.z;
    for (const o of this.items) {
      const d = o.z - this.dist;
      o.m.visible = !o.gone && d < AHEAD && d > (o.type === 'arch' ? -1.6 : o.type === 'side' ? -2.4 : -9);
      if (o.done || d > 1) continue;
      if (o.type === 'coin' || o.type === 'turbo') {
        if (Math.abs(d) < 1 && Math.abs(o.lane * LANE - this.x) < 1.35 && Math.abs(this.y + 0.9 - o.y) < 1.5) {
          o.done = o.gone = true;
          if (o.type === 'turbo') { this.turbo = 3; S.play('turbo'); a.ui.pop(this.i, 'Turbo!', '#ff3d9a'); this.fx.burst(this.x, 1.2, -this.dist, 30, ['#ff3d9a', '#fff', '#ffd21f'], 7); }
          else { this.coins++; this.points += 10; this.combo = t - (this.coinT || 0) < 0.6 ? this.combo + 1 : 0; this.coinT = t; S.play('coin', this.combo); this.fx.burst(this.x, o.y, -this.dist, 5, ['#ffd21f', '#fff3a0'], 3, 0.7); }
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
        if (exact) { this.perfect++; a.ui.pop(this.i, 'Perfekt! +50', '#7dffb0'); } else if (this.passed % 5 === 0) a.ui.pop(this.i, ['Super!', 'Stark!', 'Klasse!', 'Wow!'][(this.passed / 5 - 1) % 4], '#ffd21f');
      }
      else if (t > o.at + late) {
        o.done = o.gone = true; this.stun = easy ? 0.7 : 1; this.shake = 0.5; this.hits++; S.play('hit');
        this.fx.burst(this.x, 1.2, -o.z, 36, ['#ffd23d', '#ff7a3d', '#ffffff', '#8b5a3a'], 8, 1.7); a.ui.pop(this.i, 'Ups!', '#ffffff');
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
    if (playing && !m.present) cue = 'lost';
    a.ui.cue(this.i, cue);

    if (!this.finished && this.dist >= LENGTH) { this.finished = t; this.bonus = Math.max(0, Math.round(150 - a.game.time)) * 10; this.points += this.bonus + (other && !other.finished ? 300 : 0); S.play('win'); this.fx.burst(this.x, 4, -LENGTH - 4, 120, ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#fff'], 12, 2); }
    this.animate(dt, t, duck);
  }

  animate(dt, t, duck) {
    const h = this.hero, z = -this.dist;
    h.root.position.set(this.x, this.y, z);
    h.root.rotation.z = damp(h.root.rotation.z, clamp((this.x - this.motion.lane * LANE) * 0.12, -0.3, 0.3), 10, dt);
    h.root.rotation.y = damp(h.root.rotation.y, this.finished && this.speed < 2.5 ? 0.25 : Math.PI, 5, dt);
    if (this.finished && this.speed < 2.5) h.cheer(dt, t);
    else if (this.air >= 0) h.jump(dt, this.air); else if (duck) h.slide(dt); else h.run(dt, this.speed);
    if (this.stun > 0) h.root.rotation.z += Math.sin(t * 40) * 0.12;
    if (this.turbo > 0 && Math.random() < 0.6) this.fx.burst(this.x, 0.5, z + 0.8, 2, ['#ff3d9a', '#ffd21f', '#46e6ff'], 3, 1);

    for (const o of this.items) if (o.m.visible) { if (o.type === 'coin' || o.type === 'turbo') o.m.rotation.y = t * 3 + o.z * 0.3; else if (o.type === 'side') o.m.children.forEach((k, i) => { k.scale.y = 1 + Math.sin(t * 5 + i) * 0.05; }); }
    for (const p of this.props) p.visible = p.position.z < z + 14 && p.position.z > z - AHEAD - 20;
    for (const c of this.chunks) c.visible = c.position.z > z - AHEAD - 5 && c.position.z - CHUNK < z + 16;

    const f = clamp(this.dist / BIOME, 0, 2), b = Math.min(2, Math.floor(f + 0.06)), B = BIOMES[b], k = 1 - Math.exp(-2.4 * dt), C = this.tc ||= new THREE.Color();
    this.scene.fog.color.lerp(C.set(B.fog), k); this.scene.background.copy(this.scene.fog.color);
    this.light.hemi.color.lerp(C.set(B.sky), k); this.light.hemi.groundColor.lerp(C.set(B.groundLight), k); this.light.hemi.intensity = mix(this.light.hemi.intensity, B.amb, k);
    this.light.d.color.lerp(C.set(B.sun), k); this.light.d.intensity = mix(this.light.d.intensity, B.power, k);
    this.skies.forEach((m, i) => { m.material.opacity = damp(m.material.opacity, i === b ? 1 : 0, 2.4, dt); m.position.z = z; });
    this.light.follow(this.x * 0.4, z - 5);

    this.snow.visible = b === 2;
    if (b === 2) { const M = this.tm ||= new THREE.Matrix4(); this.flakes.forEach((q, i) => { const y = (((q[1] - t * q[3]) % 12) + 12) % 12, zz = ((q[2] - this.dist) % 34 + 34) % 34; M.makeTranslation(q[0] + Math.sin(t + i), y, z + 5 - (34 - zz)); this.snow.setMatrixAt(i, M); }); this.snow.instanceMatrix.needsUpdate = true; }

    this.shake = Math.max(0, this.shake - dt);
    const s = this.shake * 0.5, wide = this.cam.aspect > 1.2, fast = clamp(this.speed / 16, 0, 1);
    this.cam.fov = damp(this.cam.fov, (wide ? 56 : 66) + fast * 9, 4, dt);
    this.cam.position.set(this.x * 0.55 + Math.sin(t * 55) * s, 3.9 + this.y * 0.18 + Math.sin(t * 47) * s, z + (wide ? 6.6 : 7));
    this.cam.lookAt(this.x * 0.4, 1.55 + this.y * 0.1, z - 7);
    this.cam.updateProjectionMatrix();
    this.fx.update(dt);
  }

  render(renderer) {
    bend.value.set(Math.sin(this.dist * 0.011) * 0.0016, 0.0016);
    renderer.render(this.scene, this.cam);
  }
}

export default class RunGame {
  static id = 'run'; static title = 'Sternenlauf'; static song = 'run';
  static how = [['run', 'Lauf auf der Stelle'], ['jump', 'Hüpf über Stämme'], ['duck', 'Duck dich unter Tore'], ['side', 'Schritt zur Seite']];
  constructor(app) {
    this.app = app; const seed = Math.floor(Math.random() * 1e6), list = course(seed, app.easy);
    this.tracks = Array.from({ length: app.count }, (_, i) => new Track(app, i, list, seed));
    this.views = this.tracks; this.t = 0; this.time = 0; this.over = false;
  }
  update(dt, playing) {
    this.t += dt; const [a, b] = this.tracks;
    if (playing) this.time += dt;
    this.tracks.forEach((k, i) => k.update(dt, this.t, playing, this.app.easy, this.app.lag, this.tracks[1 - i]));
    this.app.ui.progress(this.tracks.map((k) => clamp(k.dist / LENGTH, 0, 1)));
    this.tracks.forEach((k, i) => { this.app.ui.score(i, k.points); this.app.ui.speed(i, k.speed); });
    const done = this.tracks.filter((k) => k.finished);
    if (done.length && !this.firstDone) { this.firstDone = this.t; if (b) { this.app.ui.pop(done[0].i, 'Im Ziel!', '#ffd21f'); this.app.sound.say(`${this.app.names[done[0].i]} ist im Ziel!`); } }
    const wait = done.length === this.tracks.length ? 3.2 : 25;
    if (done.length === this.tracks.length && !this.allDone) this.allDone = this.t;
    if ((this.allDone && this.t - this.allDone > 3.2) || (this.firstDone && this.t - this.firstDone > wait && !this.allDone) || this.time > 240) this.over = true;
  }
  result() {
    const one = this.tracks.length === 1, win = !one && this.tracks[1].points > this.tracks[0].points ? 1 : 0;
    return {
      title: one ? 'Im Ziel!' : `${this.app.names[win]} gewinnt!`,
      rows: this.tracks.map((k) => ({ i: k.i, value: k.points, unit: 'Punkte', extra: `${k.coins} Sterne, ${k.perfect}-mal perfekt, Spitze ${Math.round(k.top * 2)} km/h` })),
      winner: win, 
    };
  }
  dispose() { this.tracks.forEach((t) => dispose(t.scene)); }
}
