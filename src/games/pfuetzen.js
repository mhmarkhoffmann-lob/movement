// Pfützen-Platschen (ab 3): Zu Füßen der Kinder liegen Pfützen. Wer hineinhüpft oder stampft, macht den ganzen Bildschirm nass.
// 60 Sekunden, alle sammeln zusammen Punkte. Am Ende regnet es, dann zählt jeder Hüpfer doppelt. Regeln in pfuetzen-rules.js.
import { THREE, G, clamp, mesh, part, rng, shiny } from '../kit.js';
import { ICON } from '../ui.js';
import { Puddles, Stomp } from './pfuetzen-rules.js';
import { beast } from './klein-tiere.js';
import { MIRROR, PARTY, picture, screen, stagePicture, Tiny } from './klein-kit.js';

const WORLDS = [
  { img: 'sky-day', edge: '#bfe9ff', water: '#38a8ff' },
  { img: 'sky-glide-candy', edge: '#ffb8e6', water: '#ff5fb0' }, // Limonade
  { img: 'sky-jungle', edge: '#b8f5a0', water: '#1fc4b0' },
];
const MUD = '#6b4226', GOLD = '#ffd000', DW = 320, DH = 180;

export default class PuddleGame {
  static id = 'pfuetzen'; static title = 'Pfützen-Platschen'; static note = 'Hüpf rein, 60 Sekunden'; static tiny = true; static points = true; static clock = true; static shared = true; static song = 'klein5';
  static how = [['puddle', 'Hüpf in die Pfützen!']]; static hello = 'Hüpf in die Pfützen!';

  constructor(app) {
    const T = (this.T = new Tiny(app)), s = T.scene, n = app.store.get('pfuetzen.welt', 0) % WORLDS.length, L = (this.L = WORLDS[n]); app.store.set('pfuetzen.welt', n + 1); this.app = app; this.rules = new Puddles(); this.over = false; this.stomps = [0, 1, 2, 3].map(() => new Stomp()); this.pools = new Map(); this.crowns = []; this.frogs = []; this.drops = []; this.wet = 0; this.said = -9;
    this.art = picture(`assets/${L.img}.jpg`); T.pics = [this.art]; s.add(stagePicture(T, this.art, L)); T.fx.gravity = 14;
    this.frog = beast('frosch').geometry; this.crownG = this.crown(); this.disc = new THREE.PlaneGeometry(2, 2);
    // Tropfen auf der Scheibe: Rot ist die Höhe des Wassers, Grün der Anteil Matsch. Dahinter bricht sich das Spiegelbild.
    this.sheet = Object.assign(document.createElement('canvas'), { width: DW, height: DH }); this.g = this.sheet.getContext('2d'); this.tex = new THREE.CanvasTexture(this.sheet); this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; T.pics.push(this.tex);
    s.add((this.glass = screen({ ...T.eyeU, wet: { value: this.tex }, tint: { value: new THREE.Color(L.water) } }, `${MIRROR} uniform sampler2D wet; uniform vec3 tint;
      void main() { vec4 h = texture2D(wet, v); float k = smoothstep(0.3, 0.46, h.r); if (k < 0.01) discard; vec2 e = vec2(1.0 / ${DW}.0, 1.0 / ${DH}.0) * 2.6;
        vec2 g = vec2(texture2D(wet, v + vec2(e.x, 0.0)).r - texture2D(wet, v - vec2(e.x, 0.0)).r, texture2D(wet, v + vec2(0.0, e.y)).r - texture2D(wet, v - vec2(0.0, e.y)).r);
        vec3 c = mix(vec3(0.6, 0.8, 1.0), mirror(clamp(v - g * 0.5, 0.01, 0.99)), 0.3 + 0.7 * has); c = mix(c, tint, 0.28) + pow(max(0.0, dot(normalize(vec3(-g * 3.0, 0.5)), normalize(vec3(-0.5, 0.7, 0.55)))), 14.0) * 0.9;
        c = mix(c, vec3(0.13, 0.055, 0.02) * (1.0 + g.y * 2.0 - g.x), clamp(h.g / max(h.r, 0.01), 0.0, 1.0)); gl_FragColor = vec4(c * (0.95 + 0.25 * smoothstep(0.42, 0.6, h.r)), k * 0.92);
        #include <colorspace_fragment>
      }`, 20, true)));
    this.bow = this.rainbow(); s.add(this.bow);
    this.hud = document.createElement('div'); this.hud.id = 'nass'; this.hud.innerHTML = `${ICON.drop3}<b>0</b>`; document.querySelector('#hud').append(this.hud); this.shown = 0;
  }
  // Wasserkrone: ein Kranz spitzer Tropfen, der aus der Pfütze schießt
  crown() { const r = rng(4); return mesh(Array.from({ length: 15 }, (_, k) => { const a = (k / 15) * Math.PI * 2, h = 0.7 + r() * 0.6; return [part(G.ball, '#ffffff', [Math.cos(a) * 0.8, h * 0.5, Math.sin(a) * 0.3], [0, 0, -Math.cos(a) * 0.5], [0.13, h * 0.62, 0.11]), part(G.lowBall, '#ffffff', [Math.cos(a) * (1.05 + h * 0.22), h * 1.15, Math.sin(a) * 0.3], [0, 0, 0], 0.1 + r() * 0.05)]; }).flat(), shiny, false).geometry; }
  rainbow() {
    const g = new THREE.Group(); ['#ff4a5e', '#ff9a2e', '#ffe14a', '#4fd86a', '#46b4ff', '#a06bff'].forEach((c, k) => { const m = new THREE.Mesh(new THREE.RingGeometry(11.4 - k * 0.42, 11.83 - k * 0.42, 72, 1, 0, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.8, depthWrite: false })); m.renderOrder = -5; g.add(m); }); g.visible = false; return g;
  }
  pool(p) {
    const color = p.kind === 'gold' ? GOLD : p.kind === 'mud' ? MUD : this.L.water, m = new THREE.Mesh(this.disc, new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, depthTest: false, uniforms: { ...this.T.eyeU, color: { value: new THREE.Color(color) }, k: { value: 0 }, hit: { value: 9 }, seed: { value: p.id * 1.7 }, mud: { value: p.kind === 'mud' ? 1 : 0 }, gold: { value: p.kind === 'gold' ? 1 : 0 }, wide: { value: p.kind === 'rain' ? 1 : 0 } },
      vertexShader: 'varying vec2 v; varying vec2 s; varying float mid; void main() { v = position.xy; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); s = gl_Position.xy / gl_Position.w * 0.5 + 0.5; vec4 c = projectionMatrix * modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0); mid = c.y / c.w * 0.5 + 0.5; }',
      fragmentShader: `varying vec2 v; varying vec2 s; varying float mid; uniform float time, k, hit, seed, mud, gold, wide; uniform vec3 color; ${MIRROR}
        void main() { float a = atan(v.y, v.x), r = length(v) / max(0.01, k * (0.86 + 0.07 * sin(a * 3.0 + seed) + 0.05 * sin(a * 5.0 - seed * 2.0))); float in0 = smoothstep(1.0, 0.95, r); if (in0 < 0.01) discard;
          float w = sin(r * 26.0 - time * 5.0) * 0.18 + sin(r * 34.0 - hit * 22.0) * exp(-hit * 2.2) * 1.4; vec2 p = vec2(s.x + w * 0.006, 2.0 * mid - s.y + 0.06 + w * 0.012); vec3 up = mirror(clamp(p, 0.01, 0.99));
          vec3 c = mix(color * (1.5 - 0.35 * mud + 0.4 * v.y), up, (0.34 - 0.26 * mud - 0.2 * gold) * has); c += (w * 0.12 + smoothstep(0.86, 0.93, r) * 0.32 * (1.0 - 0.7 * mud)); float glint = smoothstep(0.985, 1.0, sin(v.x * 9.0 + seed + time) * sin(v.y * 7.0 + time * 1.3)); c += glint * (0.5 + gold);
          c = mix(c * 0.55, c, smoothstep(1.0, 0.9, r)); gl_FragColor = vec4(c, in0 * (0.9 - 0.15 * wide));
          #include <colorspace_fragment>
        }` }));
    m.renderOrder = -4; m.position.set(p.x, this.ground(p.x), 0); this.T.scene.add(m); return m;
  }
  // Höhe des Bodens auf dem Bildschirm: dort, wo das nächste Kind steht
  ground(x) {
    const H = this.T.H, low = -H / 2 + 1.5, ks = this.T.kids.filter((k) => k.floor != null); if (!ks.length) return low;
    return clamp(ks.reduce((a, b) => (Math.abs(b.x - x) < Math.abs(a.x - x) ? b : a)).floor, low, -H * 0.16);
  }

  update(dt, playing) {
    const T = this.T, R = this.rules, H = T.H, W = T.W; T.see(dt); const keys = this.app.tracker.keyboard, hits = [];
    for (const k of T.kids) {
      if (keys) { const m = k.limbs[0].b; k.x = m.x; k.floor = -H / 2 + 2; if (this.app.tracker.players[0].take().some((e) => e.type === 'jump')) hits.push({ i: 0, x: k.x, kind: 'hop' }); continue; }
      const l = k.p.lm, ok = (i) => (l[i].visibility ?? 1) > 0.4 && l[i].y < 1.02, feet = [27, 28].map((i) => (ok(i) ? l[i].y : null)), jump = k.p.take().some((e) => e.type === 'jump'), low = Math.max(...[27, 28].filter(ok).map((i) => l[i].y)), was = (this.floors ||= [])[k.i];
      if (low > 0) this.floors[k.i] = was == null ? low : was + (low - was) * (1 - Math.exp(-dt * (low > was ? 6 : 0.8))); k.floor = low > 0 || was != null ? T.Y(T.lens.at(0, this.floors[k.i])[1]) - k.S * 0.12 : null;
      const what = this.stomps[k.i].update(feet, k.p.S || 0.12, jump, dt); if (what) hits.push({ i: k.i, x: k.x, kind: what });
    }
    if (playing) { R.update(dt, W, T.kids.map((k) => ({ i: k.i, x: k.x, S: k.S })), hits); for (const e of R.take()) this.on(e); this.app.ui.clock(Math.ceil(R.left)); if (R.done) this.over = true; }
    // Pfützen: aufgehen, kleiner werden, austrocknen
    for (const p of R.list) { let m = this.pools.get(p.id); if (!m) { m = this.pool(p); this.pools.set(p.id, m); } m.userData.p = p; }
    for (const [id, m] of this.pools) {
      const p = m.userData.p, u = m.material.uniforms, live = R.list.includes(p), to = !live || R.over ? 0 : p.kind === 'rain' ? 1 : 0.7 + 0.1 * p.hits; u.k.value += (to - u.k.value) * (1 - Math.exp(-dt * (live ? 9 : 5))); u.hit.value += dt; m.position.x = p.x; m.position.y += (this.ground(p.x) - m.position.y) * (1 - Math.exp(-dt * 2)); m.scale.set(p.r, p.kind === 'rain' ? 3.4 : p.r * 0.4, 1);
      if (!live && u.k.value < 0.03) { T.scene.remove(m); m.material.dispose(); this.pools.delete(id); }
      if (live && p.kind === 'frog') this.peek(p, m, dt); else if (live && p.kind === 'gold' && Math.random() < dt * 14) T.fx.sparks.one(p.x + (Math.random() - 0.5) * p.r * 1.6, m.position.y + Math.random(), 1, 0, 2.4, 0, '#ffe14a', 0.5, 0.8, 0);
    }
    for (const c of this.crowns) { c.t += dt; const k = c.t / 0.62; c.m.visible = k < 1; if (k < 1) { const e = Math.sin(Math.min(1, k) * Math.PI); c.m.scale.set(c.s * (0.7 + k * 0.75), c.s * 1.35 * e + 0.01, c.s * (0.7 + k * 0.75)); } }
    for (const f of this.frogs) { f.t += dt; if (!f.free) { f.m.visible = R.list.includes(f.p); if (f.m.visible) continue; f.m.visible = false; f.dead = true; continue; } const k = f.t % 0.75 / 0.75; f.x += f.v * dt; f.m.visible = true; f.m.position.set(f.x, f.y + Math.sin(k * Math.PI) * 4, 2.5); f.m.rotation.set(0, Math.sign(f.v) * 0.7, Math.cos(k * Math.PI) * 0.3 * Math.sign(f.v)); f.m.scale.setScalar(1.5); if (Math.abs(f.x) > W / 2 + 3) f.dead = true; }
    this.frogs = this.frogs.filter((f) => { if (f.dead) T.scene.remove(f.m); return !f.dead; });
    // Regen und Regenbogen
    if (R.rain && !R.over) for (let k = 0; k < 3; k++) if (Math.random() < dt * 50) { const x = (Math.random() - 0.5) * W; T.fx.sparks.one(x, H / 2 + 1, 3, -1.5, -24, 0, '#cfeeff', 0.4, 0.75, 10); if (Math.random() < 0.12) this.drop(Math.random(), Math.random() * 0.8, 5 + Math.random() * 5, 0); }
    if (this.bow.visible) { this.bowT += dt; const e = 1 - (1 - Math.min(1, this.bowT / 0.9)) ** 3; this.bow.position.set(0, -H * 0.5 + (e - 1) * 6, -3); this.bow.scale.setScalar((0.6 + e * 0.4) * (H * 0.94) / 11.8); if (Math.random() < dt * 9) T.fx.burst((Math.random() - 0.5) * W * 0.8, H * 0.2 + Math.random() * 3, 1, 26, PARTY, 7, 2.4); }
    this.glide(dt); T.fx.update(dt); T.shake = Math.max(0, T.shake - dt * 2.4);
    if (this.shown < R.score) { this.shown = Math.min(R.score, this.shown + Math.max(1, Math.ceil((R.score - this.shown) * dt * 9))); this.hud.lastChild.textContent = this.shown; }
  }
  // Der Frosch lugt aus der Pfütze und duckt sich bei jedem Platscher
  peek(p, m, dt) {
    let f = this.frogs.find((q) => q.p === p); if (!f) { f = { p, t: 0, m: new THREE.Mesh(this.frog, shiny) }; this.T.scene.add(f.m); this.frogs.push(f); }
    const up = Math.min(1, m.material.uniforms.hit.value * 1.6) * Math.min(1, p.t * 2); f.m.position.set(p.x, m.position.y + 0.9 * up, 1.2); f.m.scale.set(1.15, 1.15 * up + 0.01, 1.15); f.m.rotation.y = Math.sin(p.t * 2) * 0.5;
  }
  drop(x, y, r, mud) { if (this.drops.length < 54) this.drops.push({ x: x * DW, y: y * DH, r, mud, t: 0, len: 2 + Math.random() * 1.6, v: 4 + r * 1.3 + Math.random() * 8 }); }
  // Tropfen laufen die Scheibe herunter und werden kleiner
  glide(dt) {
    const g = this.g, D = this.drops; if (!D.length && !this.wet) return; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, DW, DH); g.globalCompositeOperation = 'lighter';
    for (const d of D) {
      d.t += dt; if (d.t > 0.25) d.y += d.v * dt * Math.min(1, d.t); const grow = Math.min(1, d.t * 12), r = Math.max(0.5, d.r * grow * (1 - Math.max(0, d.t / d.len - 0.4) / 0.6)), q = g.createRadialGradient(0, 0, 0, 0, 0, r), c = (a) => `rgba(255,${d.mud ? 255 : 0},0,${a})`; q.addColorStop(0, c(0.85)); q.addColorStop(0.6, c(0.6)); q.addColorStop(1, c(0));
      g.fillStyle = q; g.setTransform(0.92, 0, 0, 1.12, d.x, d.y); g.beginPath(); g.arc(0, 0, r, 0, 7); g.fill();
    }
    g.setTransform(1, 0, 0, 1, 0, 0); this.drops = D.filter((d) => d.t < d.len); this.wet = this.drops.length; this.tex.needsUpdate = true; this.glass.visible = !!this.wet;
  }

  on(e) {
    const T = this.T, S = this.app.sound, fx = T.fx, H = T.H, y = this.ground(e.x || 0);
    if (e.type === 'dry') { S.play('boing', 0.2); for (let k = 0; k < 6; k++) fx.sparks.one(e.x + (Math.random() - 0.5) * 2, y, 2, (Math.random() - 0.5) * 5, 3 + Math.random() * 3, 0, '#e8f6ff', 0.4, 0.5, 12); }
    if (e.type === 'rain') { S.say('Es regnet! Alle hüpfen!'); S.play('rise'); this.app.jolt(0.6); }
    if (e.type === 'end') { S.play('win'); S.play('cheer'); S.say('Ihr seid ja ganz nass!'); this.bow.visible = true; this.bowT = 0; this.app.jolt(1); for (let k = 0; k < 22; k++) this.drop(Math.random(), Math.random() * 0.7, 9 + Math.random() * 15, 0); }
    if (e.type !== 'splash') return;
    const mud = e.kind === 'mud', big = e.hop ? 1 : 0.6, color = e.kind === 'gold' ? GOLD : mud ? MUD : this.L.water, light = mud ? '#8a5a36' : e.kind === 'gold' ? '#fff0a0' : '#d8f2ff', pool = this.pools.get(e.id); if (pool) pool.material.uniforms.hit.value = 0;
    S.play('platsch', mud ? 1 : big * 0.5); if (e.kind === 'gold') S.play('coin', 3); T.shake = Math.max(T.shake, 0.5 * big); if (e.hop) this.app.jolt(0.35);
    let c = this.crowns.find((q) => !q.m.visible); if (!c) { const m = new THREE.Mesh(this.crownG, new THREE.MeshStandardMaterial({ roughness: 0.06, envMap: shiny.envMap, envMapIntensity: 0.6, transparent: true, opacity: 0.74 })); T.scene.add(m); c = { m }; this.crowns.push(c); } c.t = 0; c.s = 2.5 * big + 0.5; c.m.visible = true; c.m.material.color.set(color).lerp(new THREE.Color('#ffffff'), mud ? 0.03 : 0.12); c.m.position.set(e.x, y, 2);
    for (let k = 0, n = 60 * big; k < n; k++) { const a = (Math.random() - 0.5) * 2.2, v = (11 + Math.random() * 13) * (0.7 + 0.3 * big); fx.sparks.one(e.x + a, y, 2.5, Math.sin(a) * v * 0.8, Math.cos(a) * v, Math.random() * 3, k % 3 ? color : light, 0.5 + Math.random() * 0.7, 1.3, 22); }
    for (let k = 0, n = e.hop ? 9 : 4; k < n; k++) this.drop(clamp(e.x / T.W + 0.5 + (Math.random() - 0.5) * 0.75, 0.02, 0.98), 0.05 + Math.random() * 0.75, (mud ? 9 : 7) + Math.random() ** 2 * 17 * big, mud ? 1 : 0);
    const old = document.querySelectorAll('.plus'); if (old.length > 3) old[0].remove(); const d = document.createElement('span'); d.className = `plus${e.kind === 'gold' ? ' gold' : ''}`; d.textContent = `+${e.value}`; d.style.left = `${clamp(e.x / T.W + 0.5, 0.06, 0.94) * 100}%`; d.style.top = `${(0.5 - y / H) * 100 - 12}%`; d.onanimationend = () => d.remove(); document.querySelector('#hud').append(d); this.hud.classList.remove('hit'); void this.hud.offsetWidth; this.hud.classList.add('hit');
    if (e.kind === 'frog' && e.last) { const f = this.frogs.find((q) => !q.free && q.p.id === e.id); if (f) Object.assign(f, { free: true, t: 0, x: e.x, y, v: e.x > 0 ? -7 : 7 }); S.say('Ein Frosch! Quak, quak!'); fx.burst(e.x, y + 2, 1, 40, PARTY, 9, 2.4); }
    else if (T.t - this.said > 7 && (mud || e.kind === 'gold' || this.rules.hits === 1 || this.rules.hits % 9 === 0)) { this.said = T.t; S.say(mud ? 'Ihh, Matsch!' : e.kind === 'gold' ? 'Eine goldene Pfütze!' : 'Platsch!'); }
  }
  get cam() { return this.T.cam; }
  render(r) { this.T.render(r); }
  // Alle zusammen haben ein Ergebnis. Die Bestenliste gilt für gleich viele Kinder.
  result() {
    const R = this.rules, n = R.most, name = ['', 'Allein', 'Zu zweit', 'Zu dritt', 'Zu viert'][n];
    return { title: 'Super geplatscht!', say: 'Super geplatscht!', team: true, board: n, winner: 0, rows: [{ i: 0, name, value: R.score, stars: R.stars, badge: `${R.hits} Platscher`, extra: '' }] };
  }
  dispose() { this.hud.remove(); document.querySelectorAll('.plus').forEach((d) => d.remove()); for (const m of this.pools.values()) m.material.dispose(); for (const c of this.crowns) c.m.material.dispose(); this.frog.dispose(); this.crownG.dispose(); this.disc.dispose(); this.bow.children.forEach((m) => { m.geometry.dispose(); m.material.dispose(); }); this.glass.material.dispose(); this.T.dispose(); }
}
