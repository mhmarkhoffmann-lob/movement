import { THREE, G, part, mesh, clamp, damp } from './kit.js';
import { BODY, HEAD, LOOKS, TAIL } from './cast.js';

export const HEROES = [
  { name: 'Fuchs', color: '#ff7a1f', light: '#ffeed2', dark: '#7a2c0a', accent: '#ffc21f', word: 'Orange' },
  { name: 'Drache', color: '#1fc8a4', light: '#d9fbe4', dark: '#0a5f5a', accent: '#ffd23d', word: 'Grün' },
  // Nur in den Spielen für mehrere
  { ...LOOKS.bunny, word: 'Pink' },
  { ...LOOKS.elephant, word: 'Blau' },
];
export const TEAM = ['fox', 'dragon', 'bunny', 'elephant'];
// Figuren je Welt. Die Spielerfarben Orange und Türkis bleiben überall gleich.
export const CAST = {
  fox: { name: 'Fuchs', color: '#ff7a1f', light: '#ffeed2', dark: '#7a2c0a', accent: '#ffc21f' },
  dragon: { name: 'Drache', color: '#1fc8a4', light: '#d9fbe4', dark: '#0a5f5a', accent: '#ffd23d' },
  mammoth: { name: 'Mammut', color: '#8a4a30', light: '#c98a63', dark: '#5a2b1a', accent: '#ff7a1f' },
  sabre: { name: 'Säbelzahn', color: '#f6b73c', light: '#fff0cf', dark: '#9a5a1c', accent: '#1fc8a4' },
  ...LOOKS,
};

const eyes = (y, z, gap = 0.17, r = 0.085) => [
  part(G.ball, '#1c1430', [-gap, y, z], [0, 0, 0], [r, r * 1.25, r * 0.6]), part(G.ball, '#1c1430', [gap, y, z], [0, 0, 0], [r, r * 1.25, r * 0.6]),
  part(G.lowBall, '#ffffff', [-gap + 0.03, y + 0.045, z + 0.045], [0, 0, 0], r * 0.36), part(G.lowBall, '#ffffff', [gap + 0.03, y + 0.045, z + 0.045], [0, 0, 0], r * 0.36),
];

const smile = (y, z, r) => [part(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#7a1f2e', [0, y, z], [-0.25, 0, 0], [r, r * 0.95, r * 0.45]), part(G.lowBall, '#ff7d8c', [0, y - r * 0.55, z + r * 0.12], [0, 0, 0], [r * 0.55, r * 0.3, r * 0.35])];

// Figur schaut nach +z. Ursprung zwischen den Füßen, Höhe etwa 1,9.
export class Hero {
  constructor(i, kind = TEAM[i]) {
    const c = (this.look = CAST[kind]), more = BODY[kind];
    this.root = new THREE.Group();
    this.hips = new THREE.Group(); this.hips.position.y = 0.5; this.root.add(this.hips);
    const fox = kind === 'fox', ice = kind === 'mammoth' || kind === 'sabre', mam = kind === 'mammoth';
    const scarf = [part(G.torus, c.accent, [0, 0.62, 0], [Math.PI / 2, 0, 0], [0.27, 0.27, 0.36]), part(G.box, c.accent, [0.2, 0.42, -0.31], [0.25, 0, 0.12], [0.15, 0.42, 0.07]), part(G.box, '#ffffff', [0.22, 0.27, -0.35], [0.25, 0, 0.12], [0.16, 0.06, 0.08])];

    this.body = mesh(more ? [...(['golem', 'blinki', 'rotor', 'bear'].includes(kind) ? [] : [part(G.ball, c.color, [0, 0.3, 0], [0, 0, 0], [0.36, 0.42, 0.32]), part(G.ball, c.light, [0, 0.26, 0.09], [0, 0, 0], [0.26, 0.33, 0.27])]), ...more(c)] : [
      part(G.ball, c.color, [0, 0.3, 0], [0, 0, 0], [0.36, 0.42, 0.32]),
      part(G.ball, c.light, [0, 0.26, 0.09], [0, 0, 0], [0.26, 0.33, 0.27]),
      ...(ice ? [...scarf, ...(mam ? Array.from({ length: 16 }, (_, k) => part(G.cone, k % 2 ? c.color : c.dark, [Math.sin(k * 0.3927) * 0.33, 0.1, Math.cos(k * 0.3927) * 0.3], [Math.PI - Math.cos(k * 0.3927) * 0.25, 0, Math.sin(k * 0.3927) * 0.25], [0.09, 0.3, 0.07])) : [0, 1, 2].map((k) => part(G.torus, c.dark, [0, 0.12 + k * 0.17, -0.04], [Math.PI / 2, 0, 0], [0.31 - Math.abs(k - 1) * 0.02, 0.29, 0.1])))] : fox ? [part(G.torus, '#2f6bff', [0, 0.62, 0], [Math.PI / 2, 0, 0], [0.24, 0.24, 0.3])] : [0, 1, 2].map((k) => part(G.cone, c.accent, [0, 0.55 - k * 0.2, -0.33 + (k === 1 ? -0.02 : 0.02)], [-1.3, 0, 0], [0.09, 0.2, 0.05]))),
    ]);
    this.hips.add(this.body);

    this.head = new THREE.Group(); this.head.position.y = 0.72; this.hips.add(this.head);
    this.head.add(mesh(more ? HEAD[kind](c) : mam ? [
      part(G.ball, c.color, [0, 0.38, 0], [0, 0, 0], [0.45, 0.44, 0.4]),
      part(G.ball, c.color, [-0.5, 0.36, -0.02], [0, 0.35, 0.2], [0.24, 0.3, 0.07]), part(G.ball, c.color, [0.5, 0.36, -0.02], [0, -0.35, -0.2], [0.24, 0.3, 0.07]),
      part(G.ball, c.light, [-0.5, 0.35, 0.04], [0, 0.35, 0.2], [0.16, 0.21, 0.05]), part(G.ball, c.light, [0.5, 0.35, 0.04], [0, -0.35, -0.2], [0.16, 0.21, 0.05]),
      ...[[0.28, 0.42, 0.145], [0.16, 0.5, 0.13], [0.04, 0.55, 0.115], [-0.07, 0.62, 0.105], [-0.13, 0.72, 0.1], [-0.1, 0.82, 0.1]].map(([y, z, q]) => part(G.lowBall, c.color, [0, y, z], [0, 0, 0], q)),
      ...[-1, 1].flatMap((s) => [[0.2, 0.13, 0.42, 0.075], [0.26, 0.06, 0.52, 0.068], [0.28, 0.05, 0.62, 0.058], [0.27, 0.1, 0.7, 0.045]].map(([x, y, z, q]) => part(G.lowBall, '#fff6df', [s * x, y, z], [0, 0, 0], q))),
      ...[[0, 0], [-0.13, 0.4], [0.13, -0.4], [-0.07, 0.15], [0.08, -0.2]].map(([x, t], k) => part(G.cone, k % 2 ? c.color : c.dark, [x, 0.88 - Math.abs(x) * 0.5, 0.05], [0.3, 0, t], [0.09, 0.34, 0.08])),
      ...eyes(0.5, 0.35, 0.19), ...smile(0.08, 0.36, 0.09),
    ] : kind === 'sabre' ? [
      part(G.ball, c.color, [0, 0.36, 0], [0, 0, 0], [0.47, 0.42, 0.4]),
      part(G.ball, c.light, [-0.13, 0.23, 0.33], [0, 0, 0], [0.19, 0.15, 0.17]), part(G.ball, c.light, [0.13, 0.23, 0.33], [0, 0, 0], [0.19, 0.15, 0.17]),
      part(G.ball, '#c4513f', [0, 0.34, 0.48], [0, 0, 0], [0.085, 0.06, 0.06]),
      part(G.cone, '#ffffff', [-0.14, 0.03, 0.44], [Math.PI, 0, 0], [0.055, 0.27, 0.055]), part(G.cone, '#ffffff', [0.14, 0.03, 0.44], [Math.PI, 0, 0], [0.055, 0.27, 0.055]),
      ...[-1, 1].flatMap((s) => [part(G.ball, c.color, [s * 0.34, 0.72, 0], [0, 0, 0], [0.16, 0.17, 0.08]), part(G.ball, c.dark, [s * 0.34, 0.71, 0.05], [0, 0, 0], [0.09, 0.1, 0.05]), part(G.ball, c.dark, [s * 0.42, 0.42, 0.05], [0, 0, s * 0.3], [0.06, 0.035, 0.18]), part(G.ball, c.dark, [s * 0.44, 0.29, 0.02], [0, 0, s * 0.1], [0.05, 0.035, 0.17])]),
      ...[-0.12, 0, 0.12].map((x) => part(G.ball, c.dark, [x, 0.76 - Math.abs(x) * 0.3, 0.05], [0, 0, 0], [0.035, 0.045, 0.2])),
      ...eyes(0.46, 0.35, 0.18), ...smile(0.17, 0.42, 0.1),
    ] : fox ? [
      part(G.ball, c.color, [0, 0.36, 0], [0, 0, 0], [0.47, 0.42, 0.41]),
      part(G.ball, c.light, [-0.2, 0.24, 0.2], [0, 0, 0], [0.24, 0.2, 0.22]), part(G.ball, c.light, [0.2, 0.24, 0.2], [0, 0, 0], [0.24, 0.2, 0.22]),
      part(G.ball, c.light, [0, 0.24, 0.4], [0, 0, 0], [0.15, 0.12, 0.18]), part(G.ball, '#1c1430', [0, 0.3, 0.57], [0, 0, 0], [0.07, 0.055, 0.05]),
      part(G.cone, c.color, [-0.29, 0.82, 0], [0, 0, 0.28], [0.18, 0.42, 0.11]), part(G.cone, c.color, [0.29, 0.82, 0], [0, 0, -0.28], [0.18, 0.42, 0.11]),
      part(G.cone, c.dark, [-0.3, 0.86, 0.05], [0, 0, 0.28], [0.1, 0.27, 0.08]), part(G.cone, c.dark, [0.3, 0.86, 0.05], [0, 0, -0.28], [0.1, 0.27, 0.08]),
      ...eyes(0.43, 0.38), ...smile(0.19, 0.5, 0.12),
    ] : [
      part(G.ball, c.color, [0, 0.36, 0], [0, 0, 0], [0.45, 0.43, 0.4]),
      part(G.ball, c.color, [0, 0.24, 0.28], [0, 0, 0], [0.31, 0.21, 0.26]), part(G.ball, c.light, [0, 0.16, 0.28], [0, 0, 0], [0.27, 0.13, 0.25]),
      part(G.lowBall, c.dark, [-0.1, 0.32, 0.52], [0, 0, 0], 0.03), part(G.lowBall, c.dark, [0.1, 0.32, 0.52], [0, 0, 0], 0.03),
      part(G.cone, c.accent, [-0.22, 0.86, -0.02], [-0.2, 0, 0.25], [0.09, 0.3, 0.09]), part(G.cone, c.accent, [0.22, 0.86, -0.02], [-0.2, 0, -0.25], [0.09, 0.3, 0.09]),
      part(G.cone, c.accent, [0, 0.78, -0.2], [-0.6, 0, 0], [0.09, 0.24, 0.05]), part(G.cone, c.accent, [0, 0.55, -0.38], [-1.2, 0, 0], [0.09, 0.22, 0.05]),
      ...eyes(0.5, 0.36, 0.18, 0.095), ...smile(0.21, 0.5, 0.15),
    ]));

    this.tail = new THREE.Group(); this.tail.position.set(0, 0.1, -0.26); this.hips.add(this.tail);
    this.tail.add(mesh(more ? TAIL[kind](c) : ice ? [
      part(G.cap(0.05, 0.3), c.color, [0.05, 0.02, -0.16], [-1.1, 0.2, 0]), part(G.ball, c.dark, [0.09, 0.14, -0.36], [0, 0, 0], [0.1, 0.13, 0.1]),
    ] : fox ? [
      part(G.ball, c.color, [0.1, 0.02, -0.2], [0.3, -0.5, 0], [0.13, 0.13, 0.26]), part(G.ball, c.color, [0.34, 0.2, -0.36], [0, 0, -0.55], [0.23, 0.37, 0.22]), part(G.ball, '#fff6e6', [0.5, 0.53, -0.37], [0, 0, -0.35], [0.185, 0.25, 0.18]),
    ] : [
      part(G.cone, c.color, [0, -0.02, -0.32], [-1.75, 0, 0], [0.17, 0.75, 0.15]), part(G.cone, c.accent, [0, 0.1, -0.68], [-1.2, 0, 0], [0.13, 0.2, 0.05]),
    ]));
    if (kind === 'dragon') {
      this.wings = [-1, 1].map((s) => {
        const w = new THREE.Group(); w.position.set(s * 0.18, 0.45, -0.26);
        w.add(mesh([part(G.ball, c.accent, [s * 0.24, 0.1, -0.04], [0, 0, s * 0.5], [0.28, 0.15, 0.035]), part(G.ball, c.accent, [s * 0.2, -0.06, -0.04], [0, 0, s * -0.1], [0.2, 0.1, 0.03])]));
        this.hips.add(w); return w;
      });
    }

    if (kind === 'rotor') { this.blade = new THREE.Group(); this.blade.position.y = 1.0; this.blade.add(mesh([part(G.ball, c.accent, [-0.24, 0, 0], [0.25, 0, 0], [0.26, 0.025, 0.08]), part(G.ball, c.accent, [0.24, 0, 0], [-0.25, 0, 0], [0.26, 0.025, 0.08]), part(G.lowBall, '#ffd23d', [0, 0.02, 0], [0, 0, 0], 0.06)])); this.head.add(this.blade); }

    const limb = (x, y, up, low, r, end) => {
      const a = new THREE.Group(); a.position.set(x, y, 0);
      a.add(mesh([part(G.cap(r, up), c.color, [0, -up / 2, 0])]));
      const b = new THREE.Group(); b.position.y = -up; a.add(b);
      b.add(mesh([part(G.cap(r * 0.95, low), c.color, [0, -low / 2, 0]), ...end(low)]));
      return { a, b };
    };
    const hand = (l) => [part(G.ball, c.light, [0, -l - 0.05, 0], [0, 0, 0], 0.135)];
    const foot = (l) => [part(G.ball, c.dark, [0, -l - 0.02, 0.07], [0, 0, 0], [0.13, 0.09, 0.2])];
    // Index 0 = x < 0
    this.arms = [-1, 1].map((s) => limb(s * 0.36, 0.5, 0.27, 0.25, 0.09, hand));
    this.legs = [-1, 1].map((s) => limb(s * 0.17, 0.05, 0.22, 0.2, 0.11, foot));
    this.arms.forEach((l) => this.hips.add(l.a)); this.legs.forEach((l) => this.hips.add(l.a));
    this.phase = 0; this.blink = 2;
    this.root.scale.setScalar(1);
  }

  static reset(l) { l.a.rotation.set(0, 0, 0); l.b.rotation.set(0, 0, 0); }

  run(dt, speed) {
    this.phase += dt * (5 + speed * 0.95);
    const p = this.phase, k = clamp(speed / 7, 0, 1);
    this.hips.position.y = 0.5 + Math.abs(Math.sin(p)) * 0.13 * k; this.hips.rotation.set(0.16 * k, Math.sin(p) * 0.1 * k, 0);
    [0, 1].forEach((i) => {
      const s = Math.sin(p + i * Math.PI), a = this.arms[i], l = this.legs[i];
      l.a.rotation.set(-s * 1.05 * k, 0, 0); l.b.rotation.set((0.25 + Math.max(0, Math.cos(p + i * Math.PI)) * 1.3) * k, 0, 0);
      a.a.rotation.set(s * 1.1 * k, 0, (i ? 1 : -1) * 0.25); a.b.rotation.set(-1.3 * k, 0, 0);
    });
    this.head.rotation.set(-0.1 * k, 0, 0);
    this.extras(dt, p, k);
  }

  jump(dt, k) { // k: 0..1 im Sprung
    this.hips.rotation.set(0.05, 0, 0);
    const up = Math.sin(k * Math.PI);
    [0, 1].forEach((i) => { const s = i ? 1 : -1; this.arms[i].a.rotation.set(-0.4, 0, s * (0.4 + 2.2 * up)); this.arms[i].b.rotation.set(0, 0, 0); this.legs[i].a.rotation.set(-0.9 * up + (i ? 0.4 : -0.1), 0, 0); this.legs[i].b.rotation.set(1.3 * up, 0, 0); });
    this.extras(dt, k * 9, 1);
  }

  slide(dt) {
    this.hips.position.y = damp(this.hips.position.y, 0.24, 16, dt); this.hips.rotation.set(-0.95, 0, 0);
    [0, 1].forEach((i) => { const s = i ? 1 : -1; this.arms[i].a.rotation.set(0.9, 0, s * 0.9); this.arms[i].b.rotation.set(0, 0, 0); this.legs[i].a.rotation.set(-0.55 - i * 0.35, 0, s * 0.12); this.legs[i].b.rotation.set(i * 0.9, 0, 0); });
    this.head.rotation.set(0.75, 0, 0);
    this.extras(dt, 0, 0);
  }

  // Die Figur macht nach, was das Kind macht. back: Figur steht mit dem Rücken zu uns.
  mimic(dt, m, t, back = false) {
    const h = m.p || m.hand.l.upper !== undefined ? m.hand : null, f = back ? -1 : 1;
    const y = 0.5 + clamp(m.lift, -0.6, 0.8) * 0.45;
    this.hips.position.y = damp(this.hips.position.y, clamp(y, 0.26, 1), 18, dt);
    this.hips.rotation.set(0, 0, damp(this.hips.rotation.z, -f * clamp(m.tilt || 0, -0.5, 0.5), 12, dt));
    if (h) {
      [['l', back ? 1 : 0], ['r', back ? 0 : 1]].forEach(([s, i]) => {
        const a = this.arms[i];
        const turn = (o, v) => { let d = v - o; d = Math.atan2(Math.sin(d), Math.cos(d)); return o + d * (1 - Math.exp(-20 * dt)); };
        const u = f * h[s].upper, w = f * (h[s].fore - h[s].upper);
        a.a.rotation.set(-0.12, 0, turn(a.a.rotation.z, u)); a.b.rotation.set(0, 0, turn(a.b.rotation.z, w));
      });
    }
    this.phase += dt * 12 * (m.effort > 0.15 ? 1 : 0);
    const crouch = clamp((0.5 - this.hips.position.y) / 0.24, 0, 1);
    [0, 1].forEach((i) => { const s = Math.max(0, Math.sin(this.phase + i * Math.PI)) * clamp(m.effort * 1.4, 0, 1); this.legs[i].a.rotation.set(-s * 1.2 - crouch * 1.3, 0, (i ? 1 : -1) * 0.08); this.legs[i].b.rotation.set(s * 1.5 + crouch * 2.1, 0, 0); });
    this.head.rotation.set(0, 0, Math.sin(t * 2) * 0.04);
    this.extras(dt, t * 3, 0.5);
  }

  cheer(dt, t) {
    const b = Math.abs(Math.sin(t * 6));
    this.hips.position.y = 0.5 + b * 0.35; this.hips.rotation.set(0, Math.sin(t * 3) * 0.4, 0);
    [0, 1].forEach((i) => { const s = i ? 1 : -1; this.arms[i].a.rotation.set(0, 0, s * (2.5 + Math.sin(t * 12) * 0.25)); this.arms[i].b.rotation.set(0, 0, 0); this.legs[i].a.rotation.set(0, 0, s * 0.3 * b); this.legs[i].b.rotation.set(0, 0, 0); });
    this.extras(dt, t * 8, 1);
  }

  extras(dt, p, k) {
    this.tail.rotation.set(0.15 * k, Math.sin(p) * 0.35 * k, 0);
    if (this.blade) this.blade.rotation.y += dt * (3 + 14 * k);
    this.wings?.forEach((w, i) => { w.rotation.set(0, (i ? 1 : -1) * (0.35 + Math.sin(p * 2.5) * 0.4 * k), 0); });
  }

  handWorld(side, out = new THREE.Vector3()) { return this.arms[side].b.localToWorld(out.set(0, -0.32, 0)); }
}
