// Ballon-Platzen (ab 3): Die Kinder sehen sich selbst wie im Spiegel, rundherum eine bunte Welt. Ballons steigen auf, jede Berührung
// lässt sie platzen. Manche enthalten ein Tier. Am Ende kommt der Riesenballon für alle. Regeln in ballons-rules.js.
import { THREE, G, clay, mesh, part, rng, shiny, glow } from '../kit.js';
import { Balloons } from './ballons-rules.js';
import { beast } from './klein-tiere.js';
import { COVER, MIRROR, PARTY, picture, screen, Tiny } from './klein-kit.js';

const PI = Math.PI, COLORS = ['#ff3d5e', '#ffb400', '#22c46a', '#2f8dff', '#a05aff', '#ff5ab8'];
// Jede Berührung spielt den nächsten Ton eines Kinderlieds
const TUNES = [
  [60, 62, 64, 65, 67, 67, 69, 69, 69, 69, 67, 69, 69, 69, 69, 67, 65, 65, 65, 65, 64, 64, 62, 62, 62, 62, 60], // Alle meine Entchen
  [67, 64, 64, 65, 62, 62, 60, 62, 64, 65, 67, 67, 67, 67, 64, 64, 65, 62, 62, 60, 64, 67, 67, 60], // Hänschen klein
  [60, 62, 64, 60, 60, 62, 64, 60, 64, 65, 67, 64, 65, 67, 67, 69, 67, 65, 64, 60, 67, 69, 67, 65, 64, 60, 60, 55, 60, 60, 55, 60], // Bruder Jakob
];
const WORLDS = [
  { img: 'sky-day', song: 'klein1', edge: '#bfe9ff', ground: '#5cb544', zoo: [['kuh', 'Eine Kuh! Muuuh!'], ['hund', 'Ein Hund! Wuff, wuff!'], ['schwein', 'Ein Schwein! Oink, oink!'], ['ente', 'Eine Ente! Quak, quak!'], ['schaf', 'Ein Schaf! Määäh!'], ['katze', 'Eine Katze! Miau!']] },
  { img: 'sky-glide-reef', song: 'klein2', edge: '#36b8e8', ground: '#e8c886', tint: [0.72, 1.0, 1.12], zoo: [['fisch', 'Ein Fisch! Blubb, blubb!'], ['krake', 'Ein Krake! Acht lange Arme!'], ['krebs', 'Ein Krebs! Zwick, zwick!']] },
  { img: 'sky-space', song: 'klein3', edge: '#5a3ab8', ground: '#8a7ac0', tint: [0.98, 0.88, 1.14], zoo: [['alien', 'Ein Außerirdischer! Bip, bip!'], ['rakete', 'Eine Rakete! Zisch!'], ['roboter', 'Ein Roboter! Piep, piep!']] },
];

const skin = (color) => { const g = [part(G.ball, color, [0, 0, 0], [0, 0, 0], [1, 1.14, 1]), part(G.cone, color, [0, -1.2, 0], [0, 0, 0], [0.17, 0.2, 0.17])]; return g; };
const string = () => [0, 1, 2, 3, 4, 5].map((k) => part(G.cyl, '#ffffff', [Math.sin(k * 1.2) * 0.07, -1.38 - k * 0.2, 0], [0, 0, Math.cos(k * 1.2) * 0.35], [0.022, 0.23, 0.022]));

export default class BalloonGame {
  static id = 'ballons'; static title = 'Ballon-Platzen'; static note = 'Luftballons zerpatschen'; static tiny = true; static shared = true; static song = 'klein1';
  static how = [['pop', 'Patsch die Ballons!']]; static hello = 'Patsch die Ballons kaputt!';

  constructor(app) {
    const T = (this.T = new Tiny(app)), s = T.scene, n = app.store.get('ballons.welt', 0) % WORLDS.length, L = (this.L = WORLDS[n]); app.store.set('ballons.welt', n + 1); this.app = app; this.song = L.song; this.tune = TUNES[n]; this.note = 0;
    this.rules = new Balloons(L.zoo.length); this.live = new Map(); this.free = []; this.over = false; this.bits = [];
    this.art = picture(`assets/${L.img}.jpg`); T.pics = [this.art];
    // In der Mitte das Spiegelbild, am Rand geht es weich in die gemalte Welt über
    s.add(screen({ ...T.eyeU, art: { value: this.art }, tint: { value: new THREE.Vector3(...(L.tint || [1, 1, 1])) }, edge: { value: new THREE.Color(L.edge) } }, `${COVER}${MIRROR} uniform sampler2D art; uniform float scr, time; uniform vec3 tint, edge;
      void main() { vec2 q = (v - vec2(0.5, 0.53)) * 2.0; float w = atan(q.y, q.x); float d = pow(pow(abs(q.x), 4.0) + pow(abs(q.y), 4.0), 0.25) + 0.018 * sin(w * 9.0 + time * 0.5) + 0.012 * sin(w * 17.0 - time * 0.7);
        vec3 a = texture2D(art, cover(v, 2.33, scr)).rgb; float k = smoothstep(0.97, 0.8, d) * has; vec3 c = mix(a, mirror(v) * tint, k); c += edge * exp(-pow((d - 0.9) / 0.035, 2.0)) * 0.55 * has; gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`));
    this.skins = COLORS.map((c) => mesh([...skin(c), ...string()], shiny, false).geometry);
    this.gold = mesh([...skin('#ffc400'), ...string()], shiny, false).geometry;
    this.rain = mesh([...COLORS.map((c, k) => part(new THREE.SphereGeometry(1, 5, 18, (k * PI) / 3, PI / 3), c, [0, 0, 0], [0, 0, 0], [1, 1.14, 1])), part(G.cone, '#ff3d5e', [0, -1.2, 0], [0, 0, 0], [0.17, 0.2, 0.17]), ...string()], shiny, false).geometry;
    this.star = mesh([part(G.star, '#fff6c0', [0, 0.05, 0.98], [0, 0, 0], 0.4)], glow, false).geometry;
    this.glass = new THREE.MeshStandardMaterial({ color: '#8fe0ff', roughness: 0.08, metalness: 0.05, envMap: shiny.envMap, envMapIntensity: 0.9, transparent: true, opacity: 0.36, depthWrite: false }); this.bowl = new THREE.SphereGeometry(1, 28, 20);
    this.beasts = L.zoo.map(([k]) => { const m = beast(k); return m.geometry; });
    this.floor(s, L, n);
    this.big = new THREE.Group(); this.skinB = new THREE.MeshStandardMaterial({ color: '#ff4f8a', roughness: 0.1, envMap: shiny.envMap, envMapIntensity: 0.9, transparent: true, opacity: 0.5, depthWrite: false }); const hull = new THREE.Mesh(this.bowl, this.skinB); hull.scale.set(1, 1.1, 1); hull.renderOrder = 2; this.big.add(hull, mesh([part(G.cone, '#ff4f8a', [0, -1.16, 0], [0, 0, 0], [0.12, 0.16, 0.12])], shiny, false)); this.inner = this.beasts.slice(0, 6).map((g, k) => { const m = new THREE.Mesh(g, shiny); m.scale.setScalar(0.27); m.userData.k = k; this.big.add(m); return m; }); this.big.visible = false; s.add(this.big);
  }
  // Boden mit Blumen, Korallen oder Kratern. Hier versammeln sich die befreiten Tiere.
  floor(s, L, n) {
    const r = rng(5 + n), d = [], shine = [], W = 44; for (let k = 0; k < 9; k++) d.push(part(G.ball, L.ground, [(k - 4) * 5 + r(), -1.6, -1 + (k % 2) * 0.6], [0, 0, 0], [4, 1.9 + r() * 0.5, 1.6]));
    for (let k = 0; k < 46; k++) {
      const x = (k / 45 - 0.5) * W + r() * 0.6, y = 0.1 + r() * 0.5, z = 0.6 + r() * 0.8, c = PARTY[Math.floor(r() * 5)];
      if (n === 0) { d.push(part(G.cyl, '#3f9a3a', [x, y - 0.2, z], [0, 0, 0], [0.04, 0.8, 0.04]), part(G.lowBall, '#ffc21f', [x, y + 0.24, z + 0.1], [0, 0, 0], 0.13), ...[0, 1, 2, 3, 4].map((q) => part(G.lowBall, k % 3 ? '#ffffff' : c, [x + Math.cos(q * 1.257) * 0.2, y + 0.24 + Math.sin(q * 1.257) * 0.2, z], [0, 0, 0], [0.15, 0.15, 0.06])), part(G.cone, '#4fae3f', [x + 0.4, y - 0.1, z - 0.2], [0, 0, -0.2], [0.1, 0.9, 0.05])); }
      if (n === 1) { if (k % 3 === 0) d.push(...[0, 1, 2, 3].map((q) => part(G.ball, ['#2fbf7a', '#1f9f8a'][k % 2], [x + Math.sin(q * 1.4) * 0.16, y + q * 0.42, z - 0.4], [0, 0, Math.cos(q * 1.4) * 0.4], [0.15, 0.36, 0.08]))); else if (k % 3 === 1) shine.push(...[-0.5, 0, 0.5].map((q) => part(G.cap(0.12, 0.6), c, [x + q * 0.6, y + 0.1 - Math.abs(q) * 0.2, z], [0, 0, -q * 1.1]))); else shine.push(part(G.star, '#ffb02e', [x, y - 0.1, z + 0.3], [-0.4, 0, r()], 0.24)); }
      if (n === 2) { if (k % 2) d.push(part(G.torus, '#a99ad8', [x, y - 0.15, z], [PI / 2 - 0.4, 0, 0], [0.4 + r() * 0.3, 0.3, 0.4])); else shine.push(part(G.hex, c, [x, y + 0.1, z], [0, 0, (r() - 0.5) * 0.7], [0.13, 0.7, 0.13]), part(G.tip, c, [x, y + 0.6, z], [0, 0, 0], [0.13, 0.3, 0.13])); }
    }
    this.land = mesh(d, clay, false); s.add(this.land); if (shine.length) { this.gems = mesh(shine, shiny, false); s.add(this.gems); }
  }

  update(dt, playing) {
    const T = this.T, R = this.rules, S = this.app.sound; T.see(dt); this.kids = T.kids; const H = T.H, W = T.W, base = -H / 2; this.land.position.y = base + 0.1; if (this.gems) this.gems.position.y = base + 0.1;
    if (playing) { R.update(dt, W, H, T.kids.map((k) => ({ x: k.x, S: k.S })), T.kids.flatMap((k) => k.limbs)); for (const e of R.take()) this.on(e); if (R.done) this.over = true; }
    // Ballons
    for (const b of R.list) {
      let m = this.live.get(b.id); if (!m) {
        m = new THREE.Group(); if (b.kind === 'animal') { const h = new THREE.Mesh(this.bowl, this.glass); h.scale.set(1, 1.1, 1); h.renderOrder = 2; const a = new THREE.Mesh(this.beasts[b.beast], shiny); a.scale.setScalar(0.55); m.add(h, a); m.userData.a = a; } else { m.add(new THREE.Mesh(b.kind === 'star' ? this.gold : b.kind === 'rainbow' ? this.rain : this.skins[b.c], shiny)); if (b.kind === 'star') m.add(new THREE.Mesh(this.star, glow)); }
        T.scene.add(m); this.live.set(b.id, m);
      }
      m.position.set(b.x, b.y, 0); const k = b.r * (1 + Math.sin(b.t * 3 + b.id) * 0.02); m.scale.setScalar(k); m.rotation.z = Math.sin(b.t * 1.3 + b.id) * 0.1; if (b.kind === 'rainbow') m.children[0].rotation.y = b.t; if (m.userData.a) m.userData.a.rotation.set(0, Math.sin(b.t * 2) * 0.4, Math.sin(b.t * 5) * 0.12);
    }
    for (const [id, m] of this.live) if (!R.list.some((b) => b.id === id)) { T.scene.remove(m); this.live.delete(id); }
    // Riesenballon
    const g = R.giant; this.big.visible = !!g && !g.burst; if (this.big.visible) { const w = Math.sin(g.t * 26) * g.wob * 0.07; this.big.position.set(g.x, g.y, -2); this.big.scale.set(g.r * (1 + w), g.r * (1 - w), g.r); this.skinB.color.setHSL(0.93 - Math.min(1, g.hits / g.need) * 0.1 + Math.sin(g.t) * 0.02, 1, 0.62); this.inner.forEach((m, k) => { const a = (k / this.inner.length) * PI * 2 + g.t * 0.4; m.position.set(Math.cos(a) * 0.55, Math.sin(a) * 0.55 + Math.abs(Math.sin(g.t * 5 + k)) * 0.06, 0.1); m.rotation.y = Math.sin(g.t * 2 + k) * 0.4; }); }
    // Befreite Tiere hüpfen nach unten und tanzen am Rand
    const jump = g?.burst ? 2.2 : 1; this.free.forEach((a, k) => {
      a.t += dt; const m = a.m, seat = ((k % 2 ? 1 : -1) * (Math.floor(k / 2) + 0.7) * (W - 4)) / Math.max(9, this.free.length + 2), k1 = Math.min(1, Math.max(0, (a.t - 1.9) / 0.9)), e = k1 * k1 * (3 - 2 * k1), y0 = Math.min(a.y, H / 2 - 4), hop = Math.abs(Math.sin(a.t * 5 + k)) * 0.5 * jump * k1;
      m.position.set(a.x + (seat - a.x) * e, y0 + (base + 1.9 - y0) * e + Math.sin(k1 * PI) * 3 + hop, 3 - e * 1.2); m.scale.setScalar((a.t < 0.25 ? a.t * 4 * 2.1 : 2.1) * (1 - e * 0.5)); m.rotation.set(0, Math.sin(a.t * 3) * 0.35, Math.sin(a.t * 7) * 0.14 + (k1 > 0 && k1 < 1 ? e * PI * 2 : 0));
    });
    T.fx.update(dt); T.gloves(dt); T.shake = Math.max(0, T.shake - dt * 2.4);
  }

  on(e) {
    const S = this.app.sound, T = this.T, fx = T.fx;
    if (e.type === 'pop') {
      const c = e.kind === 'star' ? '#ffd21f' : e.kind === 'animal' ? '#8fe0ff' : COLORS[e.c]; S.play('plopp', this.tune[this.note++ % this.tune.length]); fx.flash(e.x, e.y, 1, '#ffffff', e.r * 1.7, 0.2); fx.ring(e.x, e.y, 1, c, e.r * 2.2, false, 0.4); fx.burst(e.x, e.y, 1, e.kind === 'plain' ? 26 : 60, e.kind === 'plain' ? [c, c, '#ffffff'] : PARTY, 8, 2.4);
      if (e.kind === 'star') { S.play('sparkle'); for (let k = 0; k < 60; k++) fx.sparks.one(e.x + (Math.random() - 0.5) * 9, e.y + 2 + Math.random() * 5, 1, 0, -2, 0, k % 2 ? '#ffe14a' : '#ffffff', 0.6 + Math.random() * 0.5, 1.4, 2); }
      if (e.kind === 'rainbow') { S.play('level'); T.shake = 0.6; }
      if (e.kind === 'animal') { const [, text] = this.L.zoo[e.beast]; S.say(text); S.play('sparkle'); this.release(e.beast, e.x, e.y); }
    }
    if (e.type === 'giant') { S.say('Oh, ein Riesenballon! Alle zusammen!'); S.play('rise'); }
    if (e.type === 'bonk') { S.play('boing', e.k); fx.ring(e.x, e.y, 2, '#ffffff', 2.4, false, 0.35); fx.sparks.burst(e.x, e.y, 2, 14, PARTY, 7, 2.4); T.shake = Math.max(T.shake, 0.25); }
    if (e.type === 'burst') {
      S.play('peng'); S.play('cheer'); S.play('win'); S.say('Juhu, wir feiern!'); T.shake = 1.4; this.app.jolt(1); fx.flash(e.x, e.y, 2, '#fff0b0', 14, 0.5); fx.ring(e.x, e.y, 2, '#ffd21f', 16, false, 0.8); for (let k = 0; k < 7; k++) fx.burst(e.x + (Math.random() - 0.5) * 8, e.y + (Math.random() - 0.5) * 6, 1, 60, PARTY, 16, 3.2);
      this.inner.forEach((m, k) => { const a = (k / this.inner.length) * PI * 2; this.release(k, e.x + Math.cos(a) * 4, e.y + Math.sin(a) * 3); });
    }
  }
  release(k, x, y) { const m = new THREE.Mesh(this.beasts[k], shiny); m.scale.setScalar(0.01); this.T.scene.add(m); this.free.push({ m, x, y, t: 0 }); if (this.free.length > 14) this.T.scene.remove(this.free.shift().m); }
  get cam() { return this.T.cam; }
  render(r) { this.T.render(r); }
  result() { return this.T.result(); }
  dispose() { for (const g of [...this.skins, this.gold, this.rain, this.star, this.bowl, ...this.beasts]) g.dispose(); this.glass.dispose(); this.skinB.dispose(); this.T.dispose(); }
}
