// Gemeinsamer 3D-Baukasten: Farben, gebogene Welt, Bauteile, Konfetti.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
export { THREE };

export const bend = { value: new THREE.Vector2(0, 0) };

function bendable(mat) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBend = bend;
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { float zz = mvPosition.z * mvPosition.z; mvPosition.x += uBend.x * zz; mvPosition.y -= uBend.y * zz; gl_Position = projectionMatrix * mvPosition; }`);
  };
  mat.customProgramCacheKey = () => 'bend';
  return mat;
}
export const clay = bendable(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.62, metalness: 0 }));
export const shiny = bendable(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.05 }));
export const glow = bendable(new THREE.MeshBasicMaterial({ vertexColors: true }));

const M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler();
// Ein Bauteil: Geometrie, Farbe, Position, Drehung, Größe
export function part(geo, color, pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1]) {
  let g = geo.index ? geo.toNonIndexed() : geo.clone();
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal') g.deleteAttribute(k);
  if (typeof scale === 'number') scale = [scale, scale, scale];
  g.applyMatrix4(M.compose(new THREE.Vector3(...pos), Q.setFromEuler(E.set(...rot)), new THREE.Vector3(...scale)));
  const c = new THREE.Color(color), n = g.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) c.toArray(a, i * 3);
  g.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return g;
}
export const fuse = (parts) => mergeGeometries(parts, false);
export function mesh(parts, mat = clay, cast = true, receive = false) {
  const m = new THREE.Mesh(Array.isArray(parts) ? fuse(parts) : parts, mat);
  m.castShadow = cast; m.receiveShadow = receive;
  return m;
}
export const G = {
  ball: new THREE.SphereGeometry(1, 20, 14),
  lowBall: new THREE.SphereGeometry(1, 12, 9),
  cone: new THREE.ConeGeometry(1, 1, 14),
  cyl: new THREE.CylinderGeometry(1, 1, 1, 18),
  torus: new THREE.TorusGeometry(1, 0.28, 10, 24),
  box: new RoundedBoxGeometry(1, 1, 1, 3, 0.12),
  cap: (r, l) => new THREE.CapsuleGeometry(r, l, 5, 12),
  star: (() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) { const r = i % 2 ? 0.5 : 1, a = (i / 10) * Math.PI * 2 + Math.PI / 2; s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelSize: 0.12, bevelThickness: 0.1, bevelSegments: 2 });
    g.translate(0, 0, -0.11); return g;
  })(),
};

export function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => mix(a, b, 1 - Math.exp(-k * dt));

export function sun(scene, { sky = '#dff4ff', ground = '#6fae5b', color = '#fff2d8', power = 2.6, ambient = 1.7, size = 14 } = {}) {
  const hemi = new THREE.HemisphereLight(sky, ground, ambient);
  const d = new THREE.DirectionalLight(color, power);
  d.castShadow = true;
  d.shadow.mapSize.set(1024, 1024);
  Object.assign(d.shadow.camera, { left: -size, right: size, top: size, bottom: -size, near: 1, far: 60 });
  d.shadow.bias = -0.0008; d.shadow.normalBias = 0.03;
  d.position.set(-7, 14, 8);
  scene.add(hemi, d, d.target);
  return { hemi, d, follow(x, z) { d.position.set(x - 7, 14, z + 8); d.target.position.set(x, 0, z); } };
}

// Bunte Schnipsel für Treffer, Münzen und Siege
export class Confetti {
  constructor(scene, n = 260) {
    this.n = n; this.i = 0;
    const g = part(G.box, '#ffffff', [0, 0, 0], [0, 0, 0], [0.16, 0.16, 0.05]);
    this.m = new THREE.InstancedMesh(g, glow, n);
    this.m.frustumCulled = false;
    this.p = Array.from({ length: n }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, s: 1 }));
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, zero); this.m.setColorAt(i, new THREE.Color('#fff')); }
    scene.add(this.m);
    this.gravity = 11;
  }
  burst(x, y, z, count, colors, speed = 5, size = 1) {
    const c = new THREE.Color();
    for (let k = 0; k < count; k++) {
      const p = this.p[this.i], a = Math.random() * 6.283, u = Math.random() * 1.4 - 0.4, s = speed * (0.4 + Math.random() * 0.6);
      Object.assign(p, { life: 0.7 + Math.random() * 0.7, x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: s * (u + 0.5), r: Math.random() * 6, s: size * (0.6 + Math.random() * 0.8) });
      this.m.setColorAt(this.i, c.set(colors[k % colors.length]));
      this.i = (this.i + 1) % this.n;
    }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) {
    const e = new THREE.Euler(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), m = new THREE.Matrix4();
    for (let i = 0; i < this.n; i++) {
      const p = this.p[i];
      if (p.life <= 0 && !p.on) continue;
      p.life -= dt; p.on = p.life > 0;
      p.vy -= this.gravity * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.r += dt * 9;
      const k = p.on ? Math.min(1, p.life * 3) * p.s : 0;
      this.m.setMatrixAt(i, m.compose(v.set(p.x, p.y, p.z), q.setFromEuler(e.set(p.r, p.r * 0.7, 0)), s.set(k, k, k)));
    }
    this.m.instanceMatrix.needsUpdate = true;
  }
}

const loader = new THREE.TextureLoader();
// Lädt ein Hintergrundbild, falls vorhanden. Ohne Bild bleibt die Hintergrundfarbe.
export function backdrop(scene, url, { radius = 170, height = 100, y = 20, arc = Math.PI * 1.1 } = {}) {
  const g = new THREE.CylinderGeometry(radius, radius, height, 48, 1, true, Math.PI - arc / 2, arc);
  const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ side: THREE.BackSide, fog: false, depthWrite: false }));
  m.position.y = y; m.renderOrder = -10; m.visible = false; m.frustumCulled = false;
  scene.add(m);
  loader.load(url, (t) => { t.colorSpace = THREE.SRGBColorSpace; t.wrapS = THREE.RepeatWrapping; t.repeat.x = -1; m.material.map = t; m.material.needsUpdate = true; m.visible = true; }, undefined, () => {});
  return m;
}

export function dispose(scene) {
  scene.traverse((o) => { if (o.isInstancedMesh) o.dispose(); if (o.geometry && !o.geometry.userData.keep) o.geometry.dispose(); if (o.isLight) o.shadow?.map?.dispose(); });
}
