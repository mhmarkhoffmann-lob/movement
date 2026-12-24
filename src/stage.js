// Bühne: zeichnet jede Szene zuerst in ein Zwischenbild und legt dann Leuchten, Farbgebung und Randabdunklung darüber.
// quality 2: volles Bild, 1: weniger Kantenglättung und kleineres Leuchten, 0: direkt ins Fenster wie früher.
import { THREE, glow, shiny } from './kit.js';

const VERT = 'varying vec2 v; void main() { v = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const pass = (uniforms, frag, more = {}) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERT, fragmentShader: `varying vec2 v;\n${frag}`, depthTest: false, depthWrite: false, toneMapped: false, ...more });
const u = (value) => ({ value });

export class Stage {
  constructor(r) {
    this.r = r; this.quality = 2; this.punch = 0; this.w = this.h = 2;
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2)); this.quad.frustumCulled = false;
    this.scene = new THREE.Scene(); this.scene.add(this.quad); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    // Nur was heller als Weiß ist, leuchtet. Schnee und Wolken bleiben dadurch klar.
    this.bright = pass({ t: u(null), px: u(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 px;
      vec3 k(vec2 o) { vec3 c = min(texture2D(t, v + o * px).rgb, vec3(6.0)); float m = max(c.r, max(c.g, c.b)); return c * smoothstep(1.15, 1.9, m); }
      void main() { gl_FragColor = vec4((k(vec2(-1.0)) + k(vec2(1.0, -1.0)) + k(vec2(-1.0, 1.0)) + k(vec2(1.0))) * 0.25, 1.0); }`);
    this.down = pass({ t: u(null), px: u(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 px;
      void main() { gl_FragColor = vec4((texture2D(t, v - px).rgb + texture2D(t, v + px).rgb + texture2D(t, v + vec2(px.x, -px.y)).rgb + texture2D(t, v + vec2(-px.x, px.y)).rgb) * 0.25, 1.0); }`);
    this.up = pass({ t: u(null), px: u(new THREE.Vector2()), k: u(1) }, `uniform sampler2D t; uniform vec2 px; uniform float k;
      void main() { vec3 c = texture2D(t, v).rgb * 4.0;
        c += (texture2D(t, v + vec2(px.x, 0.0)).rgb + texture2D(t, v - vec2(px.x, 0.0)).rgb + texture2D(t, v + vec2(0.0, px.y)).rgb + texture2D(t, v - vec2(0.0, px.y)).rgb) * 2.0;
        c += texture2D(t, v + px).rgb + texture2D(t, v - px).rgb + texture2D(t, v + vec2(px.x, -px.y)).rgb + texture2D(t, v + vec2(-px.x, px.y)).rgb;
        gl_FragColor = vec4(c / 16.0 * k, 1.0); }`, { blending: THREE.AdditiveBlending, transparent: true });
    this.final = pass({ t: u(null), b: u(null), views: u(1), punch: u(0), time: u(0) }, `uniform sampler2D t, b; uniform float views, punch, time;
      // Begrenzt, weil tanh bei sehr hellen Stellen sonst auf manchen Grafikkarten überläuft und falsche Farben gibt
      float soft(float x) { return x < 0.72 ? x : 0.72 + 0.28 * tanh(min((x - 0.72) / 0.28, 9.0)); }
      void main() {
        vec2 q = vec2(fract(v.x * views), v.y) - 0.5; vec3 c = min(texture2D(t, v).rgb, vec3(8.0));
        if (punch > 0.001) { vec2 o = q * punch * 0.03 / vec2(views, 1.0); c.r = min(texture2D(t, v - o).r, 8.0); c.b = min(texture2D(t, v + o).b, 8.0); }
        c += texture2D(b, v).rgb * 0.85;
        c = mix(vec3(dot(c, vec3(0.2126, 0.7152, 0.0722))), c, 1.1);
        c = max(c, 0.0); c = mix(c, c * c * (3.0 - 2.0 * min(c, 1.0)), 0.16);
        c *= 1.0 - smoothstep(0.35, 0.95, length(q * vec2(1.0, 0.9))) * 0.42;
        c = vec3(soft(c.r), soft(c.g), soft(c.b));
        c = mix(c * 12.92, 1.055 * pow(max(c, 0.0), vec3(0.41667)) - 0.055, step(0.0031308, c));
        c += (fract(sin(dot(gl_FragCoord.xy + time, vec2(12.9898, 78.233))) * 43758.5453) - 0.5) / 200.0;
        gl_FragColor = vec4(c, 1.0);
      }`);
    this.reflect();
  }
  // Spiegelungen auf glänzenden Teilen: ein kleiner gedachter Raum mit Himmel, Boden und drei Leuchten
  reflect() {
    const s = new THREE.Scene(), box = (c, k, p, z) => { const m = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 10), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(...p); m.scale.set(...z); s.add(m); };
    const sky = new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying float y; void main() { y = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying float y; void main() { vec3 c = y > 0.0 ? mix(vec3(0.95, 0.8, 0.75), vec3(0.28, 0.45, 0.95), pow(y, 0.6)) : mix(vec3(0.55, 0.45, 0.5), vec3(0.14, 0.1, 0.2), pow(-y, 0.4)); gl_FragColor = vec4(c, 1.0); }' }));
    s.add(sky); box('#fff3dc', 9, [-7, 9, 6], [2.6, 1.6, 2.6]); box('#ffd0f0', 4, [9, 5, -4], [1.4, 3, 1.4]); box('#bfe6ff', 4, [-8, 4, -8], [1.2, 3.4, 1.2]);
    const g = new THREE.PMREMGenerator(this.r); shiny.envMap = g.fromScene(s, 0.03).texture; shiny.envMapIntensity = 0.5; shiny.needsUpdate = true; g.dispose();
  }
  set(q) { if (this.quality === q) return; this.quality = q; this.size(this.w, this.h); }
  size(w, h) {
    this.w = w; this.h = h; this.rt?.dispose(); this.mips?.forEach((m) => m.dispose()); this.rt = null; this.mips = [];
    glow.color.setScalar(this.quality ? 1.75 : 1); if (!this.quality) return;
    const half = { type: THREE.HalfFloatType, depthBuffer: false };
    this.rt = new THREE.WebGLRenderTarget(w, h, { type: THREE.HalfFloatType, samples: this.quality > 1 ? 4 : 2 }); this.rt.scissorTest = true;
    for (let i = 1, n = this.quality > 1 ? 1 : 2; i <= 5; i++) { const k = 2 ** (i - 1 + n); this.mips.push(new THREE.WebGLRenderTarget(Math.max(2, Math.round(w / k)), Math.max(2, Math.round(h / k)), half)); }
  }
  blit(mat, from, to, k) {
    mat.uniforms.t.value = from.texture; mat.uniforms.px?.value.set(1 / from.width, 1 / from.height); if (k !== undefined) mat.uniforms.k.value = k;
    this.quad.material = mat; this.r.setRenderTarget(to); this.r.render(this.scene, this.cam);
  }
  // views: ein oder zwei nebeneinander liegende Bilder
  draw(views, w, h) {
    const r = this.r, n = views.length;
    if (!this.quality) { views.forEach((q, i) => { const k = w / n; r.setViewport(i * k, 0, k, h); r.setScissor(i * k, 0, k, h); this.aspect(q, k / h); q.render(r); }); return; }
    const rt = this.rt, W = rt.width / n;
    views.forEach((q, i) => { rt.viewport.set(Math.round(i * W), 0, Math.ceil(W), rt.height); rt.scissor.copy(rt.viewport); r.setRenderTarget(rt); this.aspect(q, W / rt.height); q.render(r); });
    const clear = r.autoClear, m = this.mips; r.autoClear = false;
    this.blit(this.bright, rt, m[0]); for (let i = 1; i < m.length; i++) this.blit(this.down, m[i - 1], m[i]);
    for (let i = m.length - 1; i > 0; i--) this.blit(this.up, m[i], m[i - 1], 0.95);
    const f = this.final.uniforms; f.b.value = m[0].texture; f.views.value = n; f.punch.value = this.punch; f.time.value = performance.now() % 1000;
    r.setViewport(0, 0, w, h); r.setScissor(0, 0, w, h); this.blit(this.final, rt, null); r.autoClear = clear;
  }
  aspect(q, a) { q.cam.aspect = a; q.cam.updateProjectionMatrix(); }
}
