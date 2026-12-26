// Gemeinsames für die Spiele der Kleinen: Bühne ohne Punkte und Schrift, Spiegelbild der Kinder, Handschuhe, Tiere.
import { THREE, bend, Confetti, dispose, G, mesh, part, shiny, sun } from '../kit.js';
import { HEROES } from '../characters.js';
import { frameOf, Lens, limbs } from '../crowd.js';

export const PARTY = ['#ff3d6e', '#ffd21f', '#46e6ff', '#7dff9a', '#b58bff', '#ffffff'];
const EYE = 34, FOV = (Math.atan(9 / EYE) * 360) / Math.PI, PI = Math.PI;
const loader = new THREE.TextureLoader(), blank = () => { const t = new THREE.DataTexture(new Uint8Array([90, 140, 200, 255]), 1, 1); t.needsUpdate = true; return t; };
export const picture = (url) => { const t = loader.load(url); t.colorSpace = THREE.SRGBColorSpace; return t; };

// Bild, das den ganzen Bildschirm füllt, egal wie die Kamera steht
export function screen(uniforms, frag, order = -10, transparent = false) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), new THREE.ShaderMaterial({ uniforms, transparent, depthTest: false, depthWrite: false, vertexShader: 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: `varying vec2 v;\n${frag}` }));
  m.frustumCulled = false; m.renderOrder = order; return m;
}
export const COVER = 'vec2 cover(vec2 p, float pic, float scr) { return (p - 0.5) * vec2(min(1.0, scr / pic), min(1.0, pic / scr)) + 0.5; }\n';
// Spiegelbild aus der Kamera. Das Video kommt mit Gammakurve an, gerechnet wird linear.
export const MIRROR = `uniform sampler2D cam; uniform vec4 lens; uniform float has;
  vec3 mirror(vec2 p) { vec2 q = lens.xy + (vec2(p.x, 1.0 - p.y) - 0.5) * lens.zw; vec3 c = pow(texture2D(cam, vec2(1.0 - q.x, 1.0 - q.y)).rgb, vec3(2.2)); float g = dot(c, vec3(0.3, 0.6, 0.1)); return max(vec3(0.0), mix(vec3(g), c, 1.18)) * 1.12; }\n`;

// In der Mitte das Spiegelbild, am Rand geht es weich in die gemalte Welt über
export function stagePicture(T, art, L) {
  return screen({ ...T.eyeU, art: { value: art }, tint: { value: new THREE.Vector3(...(L.tint || [1, 1, 1])) }, edge: { value: new THREE.Color(L.edge) } }, `${COVER}${MIRROR} uniform sampler2D art; uniform float scr, time; uniform vec3 tint, edge;
    void main() { vec2 q = (v - vec2(0.5, 0.53)) * 2.0; float w = atan(q.y, q.x); float d = pow(pow(abs(q.x), 4.0) + pow(abs(q.y), 4.0), 0.25) + 0.018 * sin(w * 9.0 + time * 0.5) + 0.012 * sin(w * 17.0 - time * 0.7);
      vec3 a = texture2D(art, cover(v, 2.33, scr)).rgb; float k = smoothstep(0.97, 0.8, d) * has; vec3 c = mix(a, mirror(v) * tint, k); c += edge * exp(-pow((d - 0.9) / 0.035, 2.0)) * 0.55 * has; gl_FragColor = vec4(c, 1.0);
      #include <colorspace_fragment>
    }`);
}

export class Tiny {
  constructor(app, light = {}) {
    this.app = app; this.t = 0; this.over = false; const s = (this.scene = new THREE.Scene()); this.light = sun(s, { sky: '#ffffff', ground: '#a090b8', color: '#fff3dc', power: 2.2, ambient: 1.6, ...light }); this.light.d.castShadow = false; this.light.d.position.set(-8, 16, 20);
    this.fx = new Confetti(s, 420); this.fx.gravity = 9; this.cam = new THREE.PerspectiveCamera(FOV, 1.78, 1, 200); this.cam.position.set(0, 0, EYE); this.lens = new Lens(); this.kids = []; this.shake = 0; this.was = {}; this.bare = blank();
    this.eyeU = { cam: { value: this.bare }, lens: { value: new THREE.Vector4(0.5, 0.5, 1, 1) }, has: { value: 0 }, scr: { value: 1.78 }, time: { value: 0 } };
  }
  get A() { return this.app.w / this.app.h; }
  get H() { return this.A >= 1.7778 ? 18 : 32 / this.A; }
  get W() { return this.H * this.A; }
  X(u) { return (u - 0.5) * this.W; }
  Y(v) { return (0.5 - v) * this.H; }

  // Wer ist da, und wo sind Hände, Füße und Kopf auf dem Bildschirm?
  see(dt) {
    this.t += dt; const T = this.app.tracker, v = T.video, u = this.eyeU, aspect = v.videoWidth ? v.videoWidth / v.videoHeight : 16 / 9, L = this.lens, now = performance.now() / 1000; L.fit(aspect, this.A);
    if (T.keyboard) { // Ohne Kamera: Die Maus ist die Hand
      const q = this.app.mouse || { x: 800, y: 450 }, k = Math.max(this.app.w / 1600, this.app.h / 900), x = this.X(((q.x - 800) * k) / this.app.w + 0.5), y = this.Y(((q.y - 450) * k) / this.app.h + 0.5), a = this.was.m || { x, y };
      this.kids = [{ i: 0, x: 0, top: 3, S: 3, u: 0.5, limbs: [{ id: 'm', a, b: { x, y }, r: 1, speed: 2, hand: true }] }]; this.was.m = { x, y }; return;
    }
    const P = T.players.filter((p) => p.present && p.lm), F = P.map((p) => frameOf(p.lm, aspect)); L.follow(F, aspect, dt, this.t < 5 ? 1.6 : 0.6);
    this.kids = P.map((p, n) => {
      const f = F[n], S = (f.S / L.h) * this.H, l = limbs(p.lm), at = (q) => { const [a, b] = L.at(q.x, q.y); return { x: this.X(a), y: this.Y(b) }; }, out = [];
      for (const k of ['l', 'r', 'fl', 'fr', 'head']) {
        const id = `${p.index}${k}`, o = this.was[id]; if (!l[k].ok) { if (o && now - o.t > 0.3) delete this.was[id]; continue; }
        const b = at(l[k]), fresh = !o || now - o.t > 0.35; let speed = fresh ? 0 : o.speed, a = fresh ? b : o.b;
        if (!fresh && p.lastSeen !== o.seen) { speed += (Math.hypot(b.x - a.x, b.y - a.y) / Math.max(0.02, p.lastSeen - o.seen) / S - speed) * 0.6; }
        this.was[id] = { b, t: now, seen: p.lastSeen, speed }; out.push({ id, a, b, speed, r: k === 'head' ? S * 0.42 : Math.max(k[0] === 'f' ? 0.7 : 0.95, S * 0.3), foot: k[0] === 'f', hand: k.length === 1, side: k });
      }
      const [sx, sy] = L.at(f.x, f.y), nose = at(l.head), mid = { x: this.X(sx), y: this.Y(sy) };
      return { i: p.index, p, x: mid.x, y: mid.y, top: nose.y, nose, S, u: f.x, limbs: out };
    });
    // Spiegelbild
    if (v.readyState >= 2 && !this.film) { this.film = new THREE.VideoTexture(v); this.film.colorSpace = THREE.NoColorSpace; u.cam.value = this.film; u.has.value = 1; }
    u.lens.value.set(L.x, L.y, L.w, L.h);
  }
  // Leuchtende Handschuhe in der Farbe des Kindes zeigen, wo die Hände erkannt sind
  gloves(dt, on = true) {
    this.gl ||= HEROES.flatMap((h) => [-1, 1].map((s) => { const m = mesh([part(G.ball, '#ffffff', [0, 0, 0], [0, 0, 0], [0.62, 0.68, 0.36]), part(G.ball, '#ffffff', [s * -0.6, 0.02, 0], [0, 0, s * 0.7], [0.24, 0.4, 0.22]), ...[-0.4, -0.13, 0.14, 0.4].map((x, k) => part(G.ball, '#ffffff', [x, 0.66 - Math.abs(x) * 0.35, 0], [0, 0, -x * 0.7], [0.18, 0.4, 0.2])), part(G.torus, h.color, [0, -0.62, 0], [PI / 2, 0, 0], [0.44, 0.34, 0.75])], shiny, false); m.visible = false; m.renderOrder = 3; this.scene.add(m); return m; }));
    this.gl.forEach((m) => { m.userData.on = false; });
    if (on) for (const k of this.kids) for (const l of k.limbs) if (l.hand) {
      const m = this.gl[k.i * 2 + (l.side === 'r' ? 1 : 0)], q = m.userData, e = m.visible ? 1 - Math.exp(-26 * dt) : 1; q.on = true; m.visible = true; m.position.x += (l.b.x - m.position.x) * e; m.position.y += (l.b.y - m.position.y) * e; m.position.z = 2;
      m.scale.setScalar(Math.max(0.85, k.S * 0.24)); m.rotation.z = Math.max(-0.9, Math.min(0.9, (k.x - l.b.x) * 0.12)); if (l.speed > 1.6 && Math.random() < dt * 40) this.fx.sparks.one(l.b.x, l.b.y, 1.6, 0, 0.5, 0, HEROES[k.i].color, 0.5, 0.45, 0);
    }
    this.gl.forEach((m) => { if (!m.userData.on) m.visible = false; });
  }
  render(r) {
    bend.value.set(0, 0); const c = this.cam, k = this.shake * 0.3, u = this.eyeU; u.scr.value = this.A; u.time.value = this.t; c.fov = (Math.atan(this.H / 2 / EYE) * 360) / PI; c.updateProjectionMatrix(); c.position.set(Math.sin(this.t * 61) * k * 0.6, Math.sin(this.t * 73) * k, EYE); r.render(this.scene, c);
  }
  result() { return { rows: [] }; }
  dispose() { this.film?.dispose(); this.bare.dispose(); this.pics?.forEach((t) => t.dispose()); this.scene.traverse((o) => { if (o.material?.isShaderMaterial && o.material.uniforms.scr) o.material.dispose(); }); dispose(this.scene); }
}
