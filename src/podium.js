// Siegerehrung: Beide Kinder stehen auf dem Treppchen, dazu Scheinwerfer, Konfettiregen und Feuerwerk.
import { THREE, G, part, mesh, clay, shiny, glow, bend, sun, Confetti, backdrop, clamp, damp, dispose } from './kit.js';
import { Hero, HEROES } from './characters.js';

const PARTY = ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#b58bff', '#ffffff'];
const crown = () => mesh([part(G.cyl, '#ffd21f', [0, 0, 0], [0, 0, 0], [0.27, 0.14, 0.27]), ...[0, 1, 2, 3, 4, 5].flatMap((k) => { const a = k * Math.PI / 3; return [part(G.cone, '#ffd21f', [Math.sin(a) * 0.23, 0.17, Math.cos(a) * 0.23], [0, 0, 0], [0.09, 0.26, 0.09]), part(G.lowBall, k % 2 ? '#ff3d6e' : '#46e6ff', [Math.sin(a) * 0.27, 0.01, Math.cos(a) * 0.27], [0, 0, 0], 0.05)]; })], shiny);
const medal = (i) => mesh([part(G.cyl, '#ffd21f', [0, 0.2, 0.36], [Math.PI / 2, 0, 0], [0.13, 0.05, 0.13]), part(G.star, '#fff6c0', [0, 0.2, 0.4], [0, 0, 0], 0.07), part(G.box, HEROES[i].color, [-0.09, 0.42, 0.29], [-0.35, 0, 0.3], [0.05, 0.34, 0.03]), part(G.box, HEROES[i].color, [0.09, 0.42, 0.29], [-0.35, 0, -0.3], [0.05, 0.34, 0.03])], shiny);

export class Podium {
  // kinds: Figuren der gespielten Welt, winner: Nummer, Liste von Nummern oder -1 für alle gemeinsam
  constructor(app, kinds, winner) {
    this.app = app; this.t = 0; this.next = 0.5; const n = kinds.length, s = (this.scene = new THREE.Scene());
    s.background = new THREE.Color('#5a4a9a'); s.fog = new THREE.Fog('#a07ab8', 40, 110);
    this.light = sun(s, { sky: '#ffd8f0', ground: '#7a5ab0', color: '#ffe6c0', power: 2.4, ambient: 1.35, size: 7 });
    backdrop(s, 'assets/sky-show.jpg', { radius: 60, height: 50, y: 20, arc: Math.PI * 1.25 });
    const first = [winner].flat(), won = kinds.map((_, i) => first[0] < 0 || n === 1 || first.includes(i)); this.tops = won.map((w) => (w ? 1.15 : 0.7)); this.xs = kinds.map((_, i) => (i - (n - 1) / 2) * 2.5);
    const deco = [part(new THREE.CylinderGeometry(6.2, 6.7, 0.5, 56), '#6a4ac0', [0, -0.25, 0]), part(new THREE.CylinderGeometry(5.5, 5.5, 0.04, 56), '#8a68e0', [0, 0.02, 0])];
    kinds.forEach((_, i) => { const c = HEROES[i], h = this.tops[i], x = this.xs[i]; deco.push(part(new THREE.CylinderGeometry(1.05, 1.18, 1, 40), c.color, [x, h / 2, 0], [0, 0, 0], [1, h, 1]), part(new THREE.CylinderGeometry(1.12, 1.12, 0.12, 40), '#ffffff', [x, h, 0])); });
    s.add(mesh(deco, clay, true, true));
    const lamps = Array.from({ length: 40 }, (_, k) => { const a = k * Math.PI / 20; return part(G.lowBall, k % 2 ? '#ffd21f' : '#ff7ac8', [Math.sin(a) * 5.95, 0.06, Math.cos(a) * 5.95], [0, 0, 0], 0.12); });
    s.add(mesh([...lamps, ...kinds.map((_, i) => part(G.star, '#ffd21f', [this.xs[i], this.tops[i] * 0.5, 1.13], [0, 0, 0], 0.26))], glow, false));
    const beam = new THREE.MeshBasicMaterial({ color: '#ffe2c8', transparent: true, opacity: 0.075, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });
    this.beams = [-7, -3.4, 3.4, 7].map((x, i) => { const g = new THREE.ConeGeometry(1.7, 15, 28, 1, true); g.translate(0, -7.5, 0); const m = new THREE.Mesh(g, beam); m.position.set(x, -0.4, -4.5); m.userData.i = i; s.add(m); return m; });
    this.fx = new Confetti(s, 420); this.fx.gravity = 6;
    this.h = kinds.map((k, i) => { const h = new Hero(i, k); h.root.position.set(this.xs[i], this.tops[i] + 5 + i * 1.5, 0); h.vy = 0; if (won[i]) { const c = crown(); c.position.set(0, 0.92, 0); h.head.add(c); } h.hips.add(medal(i)); s.add(h.root); return h; });
    this.cam = new THREE.PerspectiveCamera(34, 1.78, 0.1, 200);
  }
  update(dt) {
    const t = (this.t += dt), S = this.app.sound;
    this.h.forEach((h, i) => { // Die Figuren springen von oben aufs Treppchen und jubeln
      const y = this.tops[i] + 0.06;
      if (!h.landed) { h.vy -= 16 * dt; h.root.position.y += h.vy * dt; h.jump(dt, 0.5); if (h.root.position.y <= y) { h.root.position.y = y; h.landed = true; S.play('punch', 0.4); this.fx.ring(this.xs[i], y + 0.05, 0, HEROES[i].color, 2.4, true, 0.7); this.fx.burst(this.xs[i], y, 0.6, 36, PARTY, 5, 1); if (i === this.h.length - 1) S.play('cheer'); } }
      else h.cheer(dt, t + i * 0.7); h.root.rotation.y = Math.sin(t * 1.4 + i) * 0.25;
    });
    this.next -= dt;
    if (this.next < 0) { this.next = t < 7 ? 0.45 + Math.random() * 0.4 : 1.6 + Math.random(); const x = (Math.random() - 0.5) * 11, y = 4.2 + Math.random() * 2, c = PARTY[Math.floor(Math.random() * 5)]; this.fx.sparks.burst(x, y, -4, 46, [c, '#ffffff', c], 5.5, 2); this.fx.flash(x, y, -4, c, 1.5, 0.35); if (t < 7) S.play('boom'); }
    for (let k = 0; k < 2; k++) if (Math.random() < dt * 22) { const p = this.fx.p[this.fx.i]; Object.assign(p, { life: 3.4, x: (Math.random() - 0.5) * 11, y: 6.4, z: Math.random() * 3 - 2, vx: Math.random() - 0.5, vy: -0.6, vz: 0, r: Math.random() * 6, s: 0.9 }); this.fx.m.setColorAt(this.fx.i, new THREE.Color(PARTY[Math.floor(Math.random() * 6)])); this.fx.i = (this.fx.i + 1) % this.fx.n; this.fx.m.instanceColor.needsUpdate = true; }
    for (const p of this.fx.p) if (p.life > 0 && p.vy < -1.5) p.vy = damp(p.vy, -1.5, 5, dt); // Konfetti schwebt
    this.beams.forEach((m) => { const i = m.userData.i; m.rotation.z = Math.PI + Math.sin(t * 0.8 + i * 1.6) * 0.45; });
    this.fx.update(dt); const k = 1 - Math.exp(-t * 1.6); const many = this.h.length > 2; this.cam.position.set(Math.sin(t * 0.3) * 0.7, 2.6 + (1 - k) * 2 + many * 1.6, 13.4 + (1 - k) * 5 + many * 2.4); this.cam.lookAt(0, 2.15 + many * 1.3, 0);
  }
  render(r) { bend.value.set(0, 0); r.render(this.scene, this.cam); }
  dispose() { dispose(this.scene); }
}
