// Gemeinsamer 3D-Baukasten: Farben, gebogene Welt, Bauteile, Konfetti.
import * as THREE from 'three';
import { mergeGeometries } from '../vendor/BufferGeometryUtils.js';
import { RoundedBoxGeometry } from '../vendor/RoundedBoxGeometry.js';
export { THREE };

// Auf schmaleren Bildschirmen (iPad 4:3) öffnet sich die Kamera so weit, dass links und rechts dasselbe zu sehen ist wie bei 16:9
export const fit = (fov, aspect) => (aspect >= 1.77 ? fov : (Math.atan((Math.tan((fov * Math.PI) / 360) * 1.7778) / aspect) * 360) / Math.PI);
export const bend = { value: new THREE.Vector2(0, 0) };

// Lichtsaum: Der Rand jeder Figur fängt etwas Licht der Umgebung, damit sie sich vom Hintergrund abhebt. Böden bekommen keinen.
export const rim = { value: new THREE.Color('#bfe0ff').multiplyScalar(0.45) };
function bendable(mat, edge = false) {
  mat.onBeforeCompile = (s) => {
    s.uniforms.uBend = bend; s.uniforms.uRim = rim;
    if (edge) s.fragmentShader = 'uniform vec3 uRim;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      { float up = dot(normal, normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz)); float e = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0);
        outgoingLight += uRim * pow(e, 3.0) * (0.35 + diffuseColor.rgb) * smoothstep(0.97, 0.6, up) * (0.65 + 0.35 * up); }
      #include <opaque_fragment>`);
    s.vertexShader = 'uniform vec2 uBend;\n' + s.vertexShader.replace('#include <project_vertex>', `#include <project_vertex>
      { float zz = mvPosition.z * mvPosition.z; mvPosition.x += uBend.x * zz; mvPosition.y -= uBend.y * zz; gl_Position = projectionMatrix * mvPosition; }`);
  };
  mat.customProgramCacheKey = () => 'bend' + edge;
  return mat;
}
export const clay = bendable(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }), true);
export const ice = bendable(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.42, metalness: 0 }), true); // glatt, aber ohne grelle Spiegelung
export const shiny = bendable(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.18, metalness: 0.05 }), true);
export const glow = bendable(new THREE.MeshBasicMaterial({ vertexColors: true }));
const paper = bendable(new THREE.MeshBasicMaterial({ vertexColors: true })); // Konfetti bleibt farbig, statt zu überstrahlen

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
  hex: new THREE.CylinderGeometry(1, 1.12, 1, 6), tip: new THREE.ConeGeometry(1, 1, 6),
  box: new RoundedBoxGeometry(1, 1, 1, 3, 0.12),
  lowBox: new RoundedBoxGeometry(1, 1, 1, 1, 0.08), // für viele Kästen weit hinten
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

// Leuchtfunken: weiche Lichtpunkte, die sich überlagern
const SPARK = new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uBend: bend },
  vertexShader: `uniform vec2 uBend; attribute vec4 tint; attribute float size; varying vec4 c;
    void main() { c = tint; vec4 p = modelViewMatrix * vec4(position, 1.0); float zz = p.z * p.z; p.x += uBend.x * zz; p.y -= uBend.y * zz; gl_Position = projectionMatrix * p; gl_PointSize = size * 900.0 / max(1.0, -p.z); }`,
  fragmentShader: 'varying vec4 c; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; float a = pow(max(0.0, 1.0 - d), 2.2) + smoothstep(0.4, 0.0, d) * 0.6; gl_FragColor = vec4(c.rgb * a * c.a, 1.0); }',
});
const tint = new THREE.Color();
export class Sparks {
  constructor(scene, n = 420) {
    this.n = n; this.i = 0; this.live = 0; this.v = new Float32Array(n * 3); this.life = new Float32Array(n); this.full = new Float32Array(n); this.big = new Float32Array(n); this.fall = new Float32Array(n);
    const g = new THREE.BufferGeometry(), a = (k, s) => { const b = new THREE.BufferAttribute(new Float32Array(n * s), s); b.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, b); return b; };
    this.pos = a('position', 3); this.col = a('tint', 4); this.size = a('size', 1);
    this.m = new THREE.Points(g, SPARK); this.m.frustumCulled = false; this.m.visible = false; this.m.renderOrder = 5; scene.add(this.m);
  }
  // Ein einzelner Funke. Mit fall = 0 schwebt er, sonst zieht ihn die Schwerkraft.
  one(x, y, z, vx, vy, vz, color, size = 0.2, life = 0.6, fall = 6) {
    const i = this.i, k = i * 3; this.i = (i + 1) % this.n; this.pos.array.set([x, y, z], k); this.v.set([vx, vy, vz], k); tint.set(color);
    this.col.array.set([tint.r * 1.05, tint.g * 1.05, tint.b * 1.05, 1], i * 4); this.life[i] = this.full[i] = life; this.big[i] = size; this.fall[i] = fall; this.live = Math.max(this.live, life);
  }
  burst(x, y, z, count, colors, speed = 5, size = 1) {
    for (let k = 0; k < count; k++) { const a = Math.random() * 6.283, u = Math.random() * 2 - 1, q = Math.sqrt(1 - u * u), s = speed * (0.5 + Math.random()); this.one(x, y, z, Math.cos(a) * q * s, u * s + speed * 0.3, Math.sin(a) * q * s, colors[k % colors.length], (0.1 + Math.random() * 0.16) * size, 0.35 + Math.random() * 0.5, 7); }
  }
  update(dt) {
    this.m.visible = this.live > 0; if (this.live <= 0) return; this.live -= dt;
    const p = this.pos.array, v = this.v, drag = Math.exp(-1.6 * dt);
    for (let i = 0, k = 0; i < this.n; i++, k += 3) {
      if (this.life[i] <= 0) { this.size.array[i] = 0; continue; }
      this.life[i] -= dt; const f = Math.max(0, this.life[i] / this.full[i]);
      v[k] *= drag; v[k + 1] = v[k + 1] * drag - this.fall[i] * dt; v[k + 2] *= drag; p[k] += v[k] * dt; p[k + 1] += v[k + 1] * dt; p[k + 2] += v[k + 2] * dt;
      this.size.array[i] = this.big[i] * (0.4 + 0.6 * f); this.col.array[i * 4 + 3] = f;
    }
    this.pos.needsUpdate = this.col.needsUpdate = this.size.needsUpdate = true;
  }
}
// Lichtringe und Lichtblitze, die einmal aufgehen und verschwinden
const waveMat = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uBend: bend, c: { value: new THREE.Color() }, k: { value: 0 }, star: { value: 0 } },
  vertexShader: 'uniform vec2 uBend; varying vec2 q; void main() { q = position.xy; vec4 p = modelViewMatrix * vec4(position, 1.0); float zz = p.z * p.z; p.x += uBend.x * zz; p.y -= uBend.y * zz; gl_Position = projectionMatrix * p; }',
  fragmentShader: `uniform vec3 c; uniform float k, star; varying vec2 q; void main() { float d = length(q), a;
    if (star > 0.5) { float w = atan(q.y, q.x); a = pow(max(0.0, 1.0 - d), 2.0) * 1.4 + pow(max(0.0, 1.0 - d), 1.2) * pow(abs(cos(w * 4.0)), 24.0); a *= 1.0 - k; }
    else { float r = 0.94 * (1.0 - pow(1.0 - k, 3.0)), t = 0.02 + 0.13 * (1.0 - k); a = smoothstep(t, 0.0, abs(d - r)) * (1.0 - k) * 1.3 + smoothstep(r, 0.0, d) * 0.12 * (1.0 - k); }
    if (d > 1.0) a = 0.0; gl_FragColor = vec4(c * a, 1.0); }` });
class Waves {
  constructor(scene, n = 10) { this.i = 0; this.l = Array.from({ length: n }, () => { const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), waveMat()); m.visible = false; m.renderOrder = 6; scene.add(m); return { m, t: 9, len: 1 }; }); }
  add(x, y, z, color, size, star, flat, len) { const o = this.l[this.i]; this.i = (this.i + 1) % this.l.length; o.t = 0; o.len = len; o.flat = flat; o.m.visible = true; o.m.position.set(x, y, z); o.m.rotation.set(flat ? -Math.PI / 2 : 0, 0, star ? Math.random() * 3 : 0); o.m.scale.setScalar(size); const q = o.m.material.uniforms; q.c.value.set(color).multiplyScalar(star ? 1.2 : 0.95); q.star.value = star; q.k.value = 0; }
  update(dt) { for (const o of this.l) if (o.m.visible) { o.t += dt / o.len; if (o.t >= 1) o.m.visible = false; else o.m.material.uniforms.k.value = o.t; } }
}

// Bunte Schnipsel für Treffer, Münzen und Siege, dazu Funken und Lichtringe
export class Confetti {
  constructor(scene, n = 260, waves = 10) {
    this.n = n; this.i = 0; this.sparks = new Sparks(scene); this.waves = new Waves(scene, waves);
    const g = part(G.box, '#ffffff', [0, 0, 0], [0, 0, 0], [0.16, 0.16, 0.05]);
    this.m = new THREE.InstancedMesh(g, paper, n);
    this.m.frustumCulled = false;
    this.p = Array.from({ length: n }, () => ({ life: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0, s: 1 }));
    const zero = new THREE.Matrix4().makeScale(0, 0, 0);
    for (let i = 0; i < n; i++) { this.m.setMatrixAt(i, zero); this.m.setColorAt(i, new THREE.Color('#fff')); }
    scene.add(this.m);
    this.gravity = 11;
  }
  ring(x, y, z, color, size = 2, flat = false, len = 0.55) { this.waves.add(x, y, z, color, size, 0, flat, len); }
  flash(x, y, z, color, size = 1.5, len = 0.28) { this.waves.add(x, y, z, color, size, 1, false, len); }
  burst(x, y, z, count, colors, speed = 5, size = 1) {
    const c = new THREE.Color(); this.sparks.burst(x, y, z, Math.min(70, Math.ceil(count * 0.7)), colors, speed * 1.15, size);
    for (let k = 0; k < count; k++) {
      const p = this.p[this.i], a = Math.random() * 6.283, u = Math.random() * 1.4 - 0.4, s = speed * (0.4 + Math.random() * 0.6);
      Object.assign(p, { life: 0.7 + Math.random() * 0.7, x, y, z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: s * (u + 0.5), r: Math.random() * 6, s: size * (0.6 + Math.random() * 0.8) });
      this.m.setColorAt(this.i, c.set(colors[k % colors.length]));
      this.i = (this.i + 1) % this.n;
    }
    this.m.instanceColor.needsUpdate = true;
  }
  update(dt) {
    this.sparks.update(dt); this.waves.update(dt);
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
