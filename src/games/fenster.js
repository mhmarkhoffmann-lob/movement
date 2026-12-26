// Fenster putzen (ab 3): Der Bildschirm ist voller Schaum, Matsch oder Schnee. Beide Hände halten einen Schwamm, und beim Wischen
// kommt ein lustiges Bild zum Vorschein. Hinter dem letzten Fenster ist das Kind selbst, mit Krone. Regeln in fenster-rules.js.
import { THREE, G, clamp, mesh, part, rng, shiny } from '../kit.js';
import { HEROES } from '../characters.js';
import { Pane, SHOW, sponge, WINDOWS } from './fenster-rules.js';
import { COVER, MIRROR, PARTY, picture, screen, Tiny } from './klein-kit.js';

const PICS = ['Ein Löwe in der Badewanne!', 'Ein Elefant auf dem Roller!', 'Schweine in der Matschpfütze!', 'Eine Kuh spielt Trompete!', 'Ein Bär mit Rieseneis!', 'Eine Katze im Weltall!'];
const DIRT = [
  { id: 'schaum', back: '#e6f4ff', dots: ['#ffffff', '#f4fbff', '#dcefff', '#ffe9f6'], line: 'rgba(110,170,225,.55)', drop: ['#ffffff', '#bfe6ff'], n: 1500 },
  { id: 'matsch', back: '#6b4226', dots: ['#7a4c2c', '#5c3820', '#845434', '#68402a'], line: 'rgba(50,26,12,.5)', drop: ['#7a4c2c', '#5c3820'], n: 420, say: 'Igitt, Matsch!' },
  { id: 'schnee', back: '#e2f1ff', dots: ['#ffffff', '#f2f9ff', '#d6eaff', '#ffffff'], line: 'rgba(140,185,235,.32)', drop: ['#ffffff', '#d6eaff'], n: 900, say: 'Brrr, Schnee!' },
];
const MW = 384, MH = 216; // Auflösung der Wischfläche

// Gemalte Fläche aus vielen Blasen, Klecksen oder Flocken
function dirt(d, seed) {
  const c = Object.assign(document.createElement('canvas'), { width: 1280, height: 720 }), g = c.getContext('2d'), r = rng(seed); g.fillStyle = d.back; g.fillRect(0, 0, 1280, 720);
  for (let k = 0; k < d.n; k++) {
    const x = r() * 1280, y = r() * 720, s = (d.id === 'matsch' ? 24 + r() * 90 : d.id === 'schnee' ? 14 + r() * 60 : 9 + r() ** 2.4 * 62), col = d.dots[Math.floor(r() * d.dots.length)], q = g.createRadialGradient(x - s * 0.35, y - s * 0.4, s * 0.08, x, y, s);
    q.addColorStop(0, d.id === 'matsch' ? '#a87650' : '#ffffff'); q.addColorStop(d.id === 'matsch' ? 0.25 : 0.45, col); q.addColorStop(0.92, col); q.addColorStop(1, d.line); g.fillStyle = q; g.beginPath(); g.arc(x, y, s, 0, 7); g.fill();
    if (d.id === 'schaum' && s > 16) { g.fillStyle = 'rgba(255,255,255,.95)'; g.beginPath(); g.ellipse(x - s * 0.4, y - s * 0.45, s * 0.2, s * 0.12, -0.7, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
const crown = () => mesh([part(G.cyl, '#ffd21f', [0, 0, 0], [0, 0, 0], [0.8, 0.42, 0.8]), ...[0, 1, 2, 3, 4, 5, 6, 7].flatMap((k) => { const a = k * Math.PI / 4; return [part(G.cone, '#ffd21f', [Math.sin(a) * 0.68, 0.5, Math.cos(a) * 0.68], [0, 0, 0], [0.24, 0.72, 0.24]), part(G.lowBall, PARTY[k % 5], [Math.sin(a) * 0.68, 0.9, Math.cos(a) * 0.68], [0, 0, 0], 0.12), part(G.lowBall, k % 2 ? '#ff3d6e' : '#46e6ff', [Math.sin(a) * 0.8, 0, Math.cos(a) * 0.8], [0, 0, 0], 0.13)]; })], shiny, false);
const swab = (color) => { const r = rng(3); return mesh([part(G.box, '#ffd93a', [0, 0, 0], [0, 0, 0], [2.5, 1.7, 0.9]), part(G.box, color, [0, 0, -0.35], [0, 0, 0], [2.6, 1.8, 0.4]), ...Array.from({ length: 13 }, () => part(G.lowBall, '#e0ad12', [(r() - 0.5) * 2.1, (r() - 0.5) * 1.35, 0.43], [0, 0, 0], [0.07 + r() * 0.09, 0.07 + r() * 0.08, 0.04])), ...[-1, 1].flatMap((s) => [part(G.ball, '#ffffff', [s * 0.36, 0.2, 0.46], [0, 0, 0], [0.24, 0.3, 0.1]), part(G.ball, '#1c1430', [s * 0.33, 0.18, 0.55], [0, 0, 0], [0.12, 0.16, 0.06]), part(G.lowBall, '#ff8aa0', [s * 0.75, -0.16, 0.46], [0, 0, 0], [0.15, 0.1, 0.04])]), part(new THREE.SphereGeometry(1, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), '#8a2f3e', [0, -0.18, 0.46], [0, 0, 0], [0.26, 0.3, 0.1])], shiny, false); };

export default class WindowGame {
  static id = 'fenster'; static title = 'Fenster putzen'; static note = 'Wisch und schau, wer da ist'; static tiny = true; static shared = true; static song = 'klein4';
  static how = [['wipe', 'Wisch mit den Händen!']]; static hello = 'Wisch das Fenster sauber!';

  constructor(app) {
    this.app = app; const T = (this.T = new Tiny(app)), s = T.scene; this.first = app.store.get('fenster.bild', 0) % PICS.length; app.store.set('fenster.bild', this.first + WINDOWS - 1); const m = app.store.get('fenster.musik', 0); app.store.set('fenster.musik', 1 - m); this.song = m ? 'klein6' : 'klein4'; this.n = 0; this.over = false; this.state = 'wipe'; this.st = 0; this.last = {}; this.squeak = 0; this.wait = 0; this.bubbles = [];
    this.order = Array.from({ length: WINDOWS - 1 }, (_, k) => (this.first + k) % PICS.length); this.pics = this.order.map((k) => picture(`assets/fenster-${k + 1}.jpg`)); this.dirts = DIRT.map((d, k) => dirt(d, 11 + k)); T.pics = [...this.pics, ...this.dirts];
    this.mask = Object.assign(document.createElement('canvas'), { width: MW, height: MH }); this.g = this.mask.getContext('2d'); this.tex = new THREE.CanvasTexture(this.mask); this.tex.generateMipmaps = false; this.tex.minFilter = THREE.LinearFilter; T.pics.push(this.tex); this.full();
    this.u = { ...T.eyeU, pic: { value: this.pics[0] }, dirt: { value: this.dirts[0] }, mask: { value: this.tex }, self: { value: 0 }, zoom: { value: 1 }, sway: { value: 0 }, slide: { value: 0 }, lip: { value: 1 } };
    s.add(screen(this.u, `${COVER}${MIRROR} uniform sampler2D pic, dirt, mask; uniform float scr, time, self, zoom, sway, slide, lip;
      void main() { vec2 p = (v - 0.5) / zoom + 0.5; float c0 = cos(sway), s0 = sin(sway); vec2 r = (p - 0.5) * vec2(scr, 1.0); r = vec2(r.x * c0 - r.y * s0, r.x * s0 + r.y * c0) / vec2(scr, 1.0) + 0.5; vec3 c = self > 0.5 && has > 0.5 ? mirror(v) : texture2D(pic, cover(r, 1.7778, scr)).rgb;
        vec2 q = vec2(v.x, v.y + slide * (1.0 + 0.25 * sin(v.x * 23.0) + 0.15 * sin(v.x * 57.0))); vec3 d = texture2D(dirt, cover(q, 1.7778, scr)).rgb; float rough = dot(d, vec3(0.33)) - 0.6; vec2 e = vec2(1.0 / 384.0, 1.0 / 216.0) * 2.2;
        float m = texture2D(mask, q).r + rough * 0.16, k = smoothstep(0.42, 0.56, m) * step(q.y, 1.0);
        float gx = texture2D(mask, q + vec2(e.x, 0.0)).r - texture2D(mask, q - vec2(e.x, 0.0)).r, gy = texture2D(mask, q + vec2(0.0, e.y)).r - texture2D(mask, q - vec2(0.0, e.y)).r;
        d *= 1.0 + clamp(dot(vec2(gx, gy), vec2(0.5, -0.9)), -0.5, 0.35) * lip; float shade = smoothstep(0.1, 0.5, texture2D(mask, q + vec2(-0.006, 0.014)).r) * (1.0 - k); c *= 1.0 - shade * 0.28;
        gl_FragColor = vec4(mix(c, d, k), 1.0);
        #include <colorspace_fragment>
      }`));
    this.swabs = HEROES.flatMap((h) => [0, 1].map(() => { const m = swab(h.color); m.visible = false; s.add(m); return m; })); this.crowns = HEROES.map(() => { const m = crown(); m.visible = false; s.add(m); return m; });
    this.next(0);
  }
  get self() { return this.n === WINDOWS - 1; }
  full() { this.g.globalCompositeOperation = 'source-over'; this.g.fillStyle = '#fff'; this.g.fillRect(0, 0, MW, MH); this.tex.needsUpdate = true; }
  next(n) {
    this.n = n; this.pane = new Pane(); this.kind = this.self ? 0 : (this.first / (WINDOWS - 1) + n) % DIRT.length | 0; this.under = { pic: this.self ? null : this.pics[n] };
    if (!n) this.show(); else { this.state = 'cover'; this.st = 0; }
  }
  show() { this.u.pic.value = this.under.pic || this.pics[0]; this.u.self.value = this.self ? 1 : 0; this.u.dirt.value = this.dirts[this.kind]; this.u.lip.value = this.kind === 1 ? 1.4 : 1; this.u.zoom.value = 1; this.u.sway.value = 0; this.u.slide.value = 0; }

  update(dt, playing) {
    const T = this.T, S = this.app.sound, fx = T.fx, g = this.g; T.see(dt); this.st += dt; const A = T.A, H = T.H, D = DIRT[this.kind], kids = T.kids, wiping = playing && this.state === 'wipe'; let moved = 0; this.swabs.forEach((m) => { m.userData.on = false; });
    if (this.self && this.state === 'wipe' && !this.app.tracker.keyboard) T.lens.k = Math.max(1, T.lens.k);
    // Schwämme
    if (this.state !== 'show') for (const k of kids) for (const l of k.limbs) if (l.hand) {
      const at = this.app.tracker.keyboard ? { x: l.b.x / T.W + 0.5, y: 0.5 - l.b.y / H } : sponge(k.u, k.p.hand[l.side].rel, kids.length), id = l.id, m = this.swabs[k.i * 2 + (l.side === 'r' ? 1 : 0)], q = m.userData, was = q.at && m.visible ? q.at : at, e = 1 - Math.exp(-18 * dt), now = { x: was.x + (at.x - was.x) * e, y: was.y + (at.y - was.y) * e };
      q.at = now; q.on = true; m.visible = true; const go = Math.hypot((now.x - was.x) * A, now.y - was.y); moved = Math.max(moved, go / dt); q.v = (q.v || 0) + (go / dt - (q.v || 0)) * 0.2;
      m.position.set(T.X(now.x), T.Y(now.y), 2); m.rotation.set(-0.15, 0, clamp((now.x - was.x) / dt * -0.35, -0.5, 0.5) + Math.sin(T.t * 14) * Math.min(0.1, q.v * 0.1)); m.scale.setScalar(this.pane.size / 0.115);
      if (wiping) {
        const n = this.pane.wipe(was, now, A), r = this.pane.size * MH; g.globalCompositeOperation = 'source-over'; g.strokeStyle = g.fillStyle = '#000'; g.lineCap = 'round'; g.save(); g.scale(MW / (MH * A), 1); g.filter = 'none'; const X = (x) => x * MH * A;
        for (const [w, a] of [[2.3, 0.25], [2.0, 0.5], [1.7, 1]]) { g.globalAlpha = a; g.lineWidth = r * w; g.beginPath(); g.moveTo(X(was.x), was.y * MH); g.lineTo(X(now.x) + 0.01, now.y * MH); g.stroke(); } g.restore(); g.globalAlpha = 1; this.tex.needsUpdate = true;
        if (n) { this.wait = 0; for (let j = 0; j < Math.min(5, n); j++) fx.sparks.one(T.X(now.x) + (Math.random() - 0.5) * 3, T.Y(now.y) + (Math.random() - 0.5) * 2, 1.5, (Math.random() - 0.5) * 5, Math.random() * 3, 0, D.drop[j % 2], 0.35 + Math.random() * 0.4, 0.8, 9); if (this.kind !== 1 && Math.random() < 0.5) this.bubble(T.X(now.x), T.Y(now.y)); }
      }
    }
    this.swabs.forEach((m) => { if (!m.userData.on) { m.visible = false; m.userData.at = null; } });
    if (wiping) {
      this.pane.t += dt; this.wait += dt; if ((this.squeak -= dt) < 0 && moved > 0.55) { this.squeak = 0.16 + Math.random() * 0.12; S.play('quietsch', Math.min(1, moved / 3)); }
      if (this.pane.t > 1.2 && this.pane.t - dt <= 1.2 && D.say) S.say(D.say);
      if (this.wait > 9) { this.wait = 0; S.say('Oh, wer ist denn das?'); }
      if (this.pane.done && this.pane.t > 2) this.reveal();
    }
    if (this.state === 'show') {
      const u = this.u, t = this.st; u.slide.value = Math.min(1.6, t * t * 1.6); if (u.slide.value >= 1.6 && !this.gone) { this.gone = true; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, MW, MH); this.tex.needsUpdate = true; }
      if (!this.self) { const k = Math.min(1, t * 1.5); u.zoom.value = 1 + k * (0.05 + Math.abs(Math.sin(t * 4.2)) * 0.035); u.sway.value = Math.sin(t * 4.2) * 0.022 * k; }
      if (Math.random() < dt * 5) { const x = (Math.random() - 0.5) * T.W * 0.8, y = Math.random() * H * 0.4; fx.burst(x, y, 1, 22, PARTY, 7, 2.2); }
      if (this.n === 1 && t > 2.6 && t - dt <= 2.6) S.say('Blitzblank!');
      if (t > (this.self ? SHOW + 4 : SHOW)) { if (this.self) this.over = true; else this.next(this.n + 1); }
    }
    // Neuer Dreck klatscht in Klecksen auf die Scheibe, danach wechselt dahinter das Bild
    if (this.state === 'cover') {
      const D2 = this.dirts[this.kind]; if (this.st - dt <= 0) { this.gone = false; this.u.slide.value = 0; this.u.dirt.value = D2; this.u.lip.value = this.kind === 1 ? 1.4 : 1; this.blob = 0; }
      while (this.blob < 34 && this.blob < this.st * 34) { const x = Math.random() * MW, y = Math.random() * MH, r = 24 + Math.random() * 30; g.globalCompositeOperation = 'source-over'; g.fillStyle = '#fff'; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); if (this.blob % 5 === 0) S.play('klatsch', Math.random()); this.blob++; this.tex.needsUpdate = true; }
      if (this.st > 1.15) { this.full(); this.show(); this.state = 'wipe'; this.st = 0; }
    }
    // Kronen vor dem Spiegel
    this.crowns.forEach((m) => { m.visible = false; });
    if (this.self && this.state !== 'cover') for (const k of kids) if (k.nose) { const m = this.crowns[k.i], q = m.userData, dx = k.nose.x - k.x, dy = k.nose.y - k.y, x = k.nose.x + dx * 0.95, y = k.nose.y + Math.max(0.3 * k.S, dy) * 0.95, e = q.ok ? 1 - Math.exp(-14 * dt) : 1; q.ok = true; m.visible = true; m.position.x += (x - m.position.x) * e; m.position.y += (y - m.position.y) * e; m.position.z = -1; m.scale.setScalar(k.S * 0.42); m.rotation.set(0.16, Math.sin(T.t * 1.5) * 0.4, clamp(-dx / Math.max(0.5, Math.abs(dy)), -0.6, 0.6)); m.visible = this.state === 'show'; }
    for (const b of this.bubbles) { b.t += dt; b.m.position.x += Math.sin(b.t * 3 + b.k) * dt; b.m.position.y += dt * (1.6 + b.k * 0.2); if (b.t > 2.4) b.m.visible = false; }
    fx.update(dt);
  }
  bubble(x, y) {
    this.film ||= new THREE.MeshStandardMaterial({ color: '#dff4ff', roughness: 0.04, envMap: shiny.envMap, envMapIntensity: 1.2, transparent: true, opacity: 0.34, depthWrite: false }); let b = this.bubbles.find((q) => !q.m.visible); if (!b) { if (this.bubbles.length > 24) return; const m = new THREE.Mesh(G.ball.clone(), this.film); this.T.scene.add(m); b = { m }; this.bubbles.push(b); }
    b.t = 0; b.k = Math.random() * 5; b.m.visible = true; b.m.position.set(x, y + 1, 2.5); b.m.scale.setScalar(0.25 + Math.random() * 0.45);
  }
  reveal() {
    const S = this.app.sound, T = this.T; this.state = 'show'; this.st = 0; S.play('level'); S.play('cheer'); T.fx.flash(0, 0, 1, '#ffffff', 16, 0.5); for (const x of [-0.35, 0, 0.35]) T.fx.burst(x * T.W, -T.H * 0.2, 1, 70, PARTY, 14, 2.8);
    this.app.jolt(0.6); S.say(this.self ? 'Das bist ja du!' : PICS[this.order[this.n]]);
  }
  get cam() { return this.T.cam; }
  render(r) { this.T.render(r); }
  result() { return this.T.result(); }
  dispose() { this.bubbles.forEach((b) => b.m.geometry.dispose()); this.film?.dispose(); this.T.dispose(); }
}
