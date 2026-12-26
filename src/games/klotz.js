// Klotz-Wumms: Pummelige Klötze schweben herab. Ein Arm zur Seite schiebt sie, Klatschen über dem Kopf dreht, ein Sprung schießt
// sie nach unten. Volle Reihen platzen. Die Regeln stehen in klotz-rules.js, das Aussehen in klotz-art.js.
import { THREE, bend, clamp, clay, Confetti, damp, dispose, fit, rng, shiny, glow, sun } from '../kit.js';
import { Hero, HEROES } from '../characters.js';
import { Goal, outcome, stageOf, unlockable } from '../stages.js';
import { H, PUSH, STAGES, Steer, TIME, Tower, W, size } from './klotz-rules.js';
import { FIRE, GOLD, JELLY, LANDS, Swarm, asleep, awake, badge, bomb, cube, dash, flake, frame, frost, picture, porthole, scared, stand, trough } from './klotz-art.js';

const C = 0.98, FLOOR = -8, EYE = 34, FOV = (Math.atan(9 / EYE) * 360) / Math.PI; // Feldgröße, Boden des Trogs, Kamera: das Bild ist 18 hoch
const WHITE = new THREE.Color('#ffffff'), RED = new THREE.Color('#c01030'), tmp = new THREE.Color();
const PARTY = ['#ff3f78', '#ffab1f', '#2fcf7c', '#35a8ff', '#9a68ff', '#ffffff'];

export default class KlotzGame {
  static id = 'klotz'; static title = 'Klotz-Wumms'; static song = 'klotz-1'; static shared = true; static clock = true; static claps = true;
  static how = [['shove', 'Arm zur Seite: schieben'], ['spin', 'Klatsch über dem Kopf: drehen'], ['drop', 'Hüpf: Wumms, nach unten!']];

  constructor(app, id = 's1') {
    this.app = app; const n = (this.n = stageOf(id)), L = (this.land = LANDS[n - 1]), s = (this.scene = new THREE.Scene()), two = app.count === 2; this.song = `klotz-${n}`; this.S = STAGES[n - 1];
    s.background = new THREE.Color(L.back); this.pic = picture(s, L); this.light = sun(s, { sky: '#ffffff', ground: '#8a7ab0', color: '#fff3dc', power: 2.1, ambient: 1.55 }); this.light.d.castShadow = false; this.light.d.position.set(-8, 14, 18);
    this.stones = L.stone.map((c) => new THREE.Color(c));
    this.cubes = new Swarm(s, cube(), shiny, 620); const seed = 1 + Math.floor(Math.random() * 1e6); this.links = new Swarm(s, cube(0.12, 2), shiny, 620); this.frames = new Swarm(s, frame(), glow, 24); this.dashes = new Swarm(s, dash(), glow, 120); this.stars = new Swarm(s, badge(), shiny, 80); this.ices = new Swarm(s, cube(0.2), frost(), 20); this.flakes = new Swarm(s, flake(), clay, 20);
    this.faces = [awake(), asleep(), scared()].map((g) => new Swarm(s, g, clay, 160)); this.swarms = [this.cubes, this.links, this.frames, this.dashes, this.stars, this.ices, this.flakes, ...this.faces];
    const beam = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.1, depthWrite: false, blending: THREE.AdditiveBlending });
    this.pl = Array.from({ length: app.count }, (_, i) => {
      const cx = two ? (i ? 6.9 : -6.9) : 0, t = trough(L, W, H, C, 7 + i), color = HEROES[i].color, hx = two ? (i ? 1.72 : -1.72) : -8.6, h = new Hero(i), k = two ? 1.55 : 2.3, look = porthole(L, color), nx = two ? (i ? 1.46 : -1.46) : 8.6, ny = two ? 1.2 : 0.4;
      t.g.position.set(cx, FLOOR, 0); s.add(t.g); h.root.position.set(hx, FLOOR + 0.1, 0.5); h.root.scale.setScalar(k); s.add(h.root); const st = stand(L, color); st.position.set(hx, FLOOR, 0.5); st.scale.setScalar(k / 1.6); s.add(st);
      look.position.set(nx, ny, 0); look.scale.setScalar(two ? 0.72 : 1.25); s.add(look); const ray = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), beam.clone()); ray.position.z = -0.4; s.add(ray); const b1 = bomb(), b2 = bomb(); s.add(b1, b2);
      return { i, cx, t, h, look, nx, ny, ns: two ? 0.52 : 0.85, ray, bomb: b1, bomb2: b2, m: app.tracker.players[i], g: new Tower(rng(seed), n, { easy: app.easy, lives: app.set.lives }), steer: new Steer(), level: new Goal(app, i, 'klotz', n, this.S.goal), px: 0, py: 0, ang: 0, thud: 0, col: [0, 0], cheer: 0, moved: false, spun: 0, dropped: 0, lane: 0, rep: 0, far: 0, flash: 0 };
    });
    this.debris = []; this.fx = new Confetti(s, 260); this.fx.gravity = 9; this.cam = new THREE.PerspectiveCamera(FOV, 1.78, 1, 200); this.t = 0; this.left = TIME; this.shake = 0; this.over = false; this.end = 0; app.sound.heat = (n - 1) / 9;
  }
  X(q, x) { return q.cx + (x - (W - 1) / 2) * C; }
  Y(y) { return FLOOR + (y + 0.5) * C; }

  update(dt, playing) {
    this.t += dt; const video = this.app.tracker.video, aspect = video.videoWidth ? video.videoWidth / video.videoHeight : 16 / 9, live = playing && this.left > 0;
    if (live) { this.left -= dt; this.app.ui.clock(Math.max(0, Math.ceil(this.left))); }
    for (const q of this.pl) {
      const { g, m } = q, e = m.take(); let spin = 0, drop = false;
      if (this.app.tracker.keyboard) { spin = e.filter((x) => x.type === 'punch').length; drop = e.some((x) => x.type === 'jump'); this.push(q, dt, m.lane, 0.29, 0.07); }
      else if (m.present) { spin = q.steer.read(m, aspect, dt, { learn: !playing, easy: this.app.easy }); if (q.steer.clapping) this.app.up = 0; this.push(q, dt, live ? q.steer.dir : 0, PUSH.wait, PUSH.every); drop = e.some((x) => x.type === 'jump'); }
      if (live) {
        if (spin && g.spin(spin)) { q.spun++; q.ang = spin * Math.PI / 2; this.app.sound.play('spin'); } if (drop && g.drop()) q.dropped++;
        if (m.present) g.step(dt); // Wer aus dem Bild geht, verpasst nichts
      }
      for (const x of g.take()) this.on(q, x);
      if (playing) this.hud(q);
    }
    if (playing && this.left <= 0) { this.end += dt; if (this.end > 0.9) this.over = true; }
    this.draw(dt);
  }
  // Arm zur Seite oder Pfeiltaste (l: -1 oder 1) schiebt um ein Feld, gehalten läuft der Klotz weiter
  push(q, dt, l, wait, every) {
    const p = q.g.piece; if (l !== q.lane) { q.lane = l; q.rep = every - wait; if (l) q.go = true; } else if (l) { q.rep += dt; if (q.rep > every) { q.rep = 0; q.go = true; } }
    if (!p) return; const free = W - p.w; if (q.go) { q.go = false; q.moved = true; q.want = clamp((q.id === p.id ? q.want : p.x) + l, 0, free); } else if (q.id !== p.id || q.w !== p.w) q.want = clamp(q.id === p.id ? p.x : q.want ?? p.x, 0, free); q.id = p.id; q.w = p.w; p.to = q.want; q.g.x = free ? q.want / free * 2 - 1 : 0;
  }

  hud(q) {
    const { i, g, m, level } = q, ui = this.app.ui; ui.score(i, g.points); level.hearts = g.hearts; if (level.update(g.rows)) { g.hearts = level.hearts; q.cheer = 1.6; this.fx.burst(q.cx, 2, 1, 70, PARTY, 11, 1.8); } ui.combo(i, g.combo, 'Serie');
    const key = `${g.rows}/${level.stars}/${g.power}`; if (q.key !== key) { q.key = key; const to = [1, 1.5, 2].map((k) => Math.round(this.S.goal * k)).find((k) => k > g.rows); ui.p[i].sub.innerHTML = `<span>${to ? `Reihen ${g.rows} von ${to}` : `${g.rows} Reihen`}</span><span>Bombe${Array.from({ length: 4 }, (_, k) => `<i class="${k < g.power ? 'bomb' : ''}"></i>`).join('')}</span>`; }
    // Kurze Hinweise, bis jede Bewegung einmal geklappt hat
    const p = g.piece, a = p ? p.t : 0, c = !m.present ? 'lost' : !q.moved && this.t > 1 && a > 1.2 ? 'shove' : q.moved && !q.dropped && a > 2.2 ? 'drop' : q.dropped && !q.spun && a > 1.6 && p.kind !== 'bomb' ? 'spin' : ''; ui.cue(i, c);
    if (c && c !== 'lost' && this.told !== c && this.n < 3) { this.told = c; if (c === 'shove') this.app.sound.say('Arm zur Seite, dann rutscht der Klotz!'); if (c === 'spin') this.app.sound.say('Klatsch über dem Kopf zum Drehen!'); if (c === 'drop') this.app.sound.say('Hüpf, dann saust der Klotz nach unten!'); }
    const high = g.height > H - 4; if (high && !q.high && this.left > 3) { this.app.sound.say('Vorsicht, der Turm wird zu hoch!'); this.app.sound.play('warn'); } if (high || g.height < H - 5) q.high = high;
  }

  chunk(x, y, color, v = 9, s = 0.5) { if (this.debris.length < 130) this.debris.push({ x, y, z: 0.6, vx: (Math.random() - 0.5) * v, vy: Math.random() * v * 0.9 + 2, vz: Math.random() * 5, a: Math.random() * 6, w: (Math.random() - 0.5) * 14, c: color, s: s * (0.7 + Math.random() * 0.6), life: 1.5 }); }
  hue(c) { return c.gold ? GOLD : c.haste ? FIRE : (c.stone ? this.stones : JELLY)[c.c]; }

  on(q, e) {
    const S = this.app.sound, ui = this.app.ui, fx = this.fx, { i, g } = q, solo = this.app.count === 1;
    if (e.type === 'spawn') { const p = g.piece; q.px = p.x; q.py = p.y; q.ang = 0; if (e.kind === 'bomb') { ui.pop(i, 'BOMBE!', '#ffd21f'); S.say('Eine Bombe!'); S.play('sparkle'); } else if (e.haste) S.play('launch'); }
    if (e.type === 'move') S.play('hop', g.x); if (e.type === 'stuck') S.play('squeak', 0); if (e.type === 'drop') S.play('swing');
    if (e.type === 'lock') {
      const far = e.far, k = clamp(far / 9, 0, 1); q.thud = 1; q.col = [e.x, e.x + e.w - 1, e.y]; S.play(e.slam ? 'wumms' : 'plop', k);
      if (e.slam) {
        this.shake = Math.max(this.shake, 0.25 + k * 0.45); if (solo && far > 4) this.app.stop(0.035); if (far > 5) this.app.jolt(k * 0.5); for (const [a, b] of e.cells) if (!e.cells.some(([c, d]) => c === a && d === b - 1)) { const x = this.X(q, e.x + a), y = this.Y(e.y + b) - 0.55; fx.sparks.burst(x, y, 0.7, 5, ['#ffffff', '#ffe9a0'], 5 * (0.5 + k), 0.9); for (let n = 1; n < far * 1.4; n++) fx.sparks.one(x + (Math.random() - 0.5) * 0.9, y + n * 0.8, 0.2, 0, 2, 0, i ? '#7affe0' : '#ffc070', 0.24, 0.3, 0); }
        if (q.dropped === 1 && !q.first) { q.first = true; ui.pop(i, 'WUMMS!', '#ffd21f'); S.say('Wumms!'); }
      }
    }
    if (e.type === 'rows') {
      const n = e.n; S.play('gate', Math.min(3, n)); S.play('coin', Math.min(5, e.combo)); if (n > 1) S.play('level'); this.shake = Math.max(this.shake, 0.2 + n * 0.15); this.app.jolt(0.3 + n * 0.2); ui.edge(i, n > 1 ? '#ffd21f' : HEROES[i].color); q.cheer = 0.7 + n * 0.4;
      const say = ['', 'Reihe voll!', 'Zwei Reihen auf einmal!', 'Drei Reihen auf einmal!'][n]; if (n > 1 || g.rows <= 2) S.say(n > 3 ? 'Alles leer! Fantastisch!' : say); if (n > 1) S.play('cheer');
      ui.pop(i, `${['', 'Reihe!', 'ZWEI REIHEN!', 'DREI REIHEN!', 'VIER REIHEN!'][Math.min(4, n)]} +${e.points}${e.gold ? ' Gold!' : ''}${e.twice ? ' Doppelt!' : ''}`, n > 1 || e.gold ? '#ffd21f' : '#ffffff'); if (e.gold) S.play('sparkle'); q.flash = 1;
      fx.flash(q.cx, this.Y(e.rows[n >> 1]), 1, '#4a3e18', 2.6, 0.3); for (const y of e.rows) { if (y === e.rows[0]) fx.ring(q.cx, this.Y(y), 0.8, HEROES[i].color, 4.6, false, 0.5); for (let x = 0; x < W; x++) { const c = g.g[y][x], col = this.hue(c); fx.burst(this.X(q, x), this.Y(y), 0.6, n > 2 ? 2 : 3, [`#${col.getHexString()}`, '#ffffff'], 6, 0.9); if (x % 2 === y % 2) this.chunk(this.X(q, x), this.Y(y), col, 9, 0.42); } }
    }
    if (e.type === 'melt') { S.play('sparkle'); ui.pop(i, 'Getaut!', '#8fe4ff'); for (const y of e.rows) for (let x = 0; x < W; x++) if (g.g[y][x]) fx.sparks.burst(this.X(q, x), this.Y(y), 0.7, 12, ['#bff2ff', '#ffffff'], 5, 1.1); }
    if (e.type === 'empty') { ui.pop(i, 'ALLES LEER! +300', '#ffd21f'); S.say('Alles leer! Fantastisch!'); S.play('win'); fx.burst(q.cx, -3, 1, 90, PARTY, 13, 2); q.cheer = 2; }
    if (e.type === 'boom') { const x = this.X(q, e.x), y = this.Y(e.y) - 0.4; S.play('boom'); S.play('blast'); this.app.jolt(1); this.shake = 1; if (solo) this.app.stop(0.06); fx.flash(x, y, 1.2, '#ffb02e', 6, 0.35); fx.ring(x, y, 1, '#ffd21f', 8, false, 0.6); fx.burst(x, y, 0.8, 60, PARTY, 11, 1.7); for (let k = 0; k < e.n * 2; k++) this.chunk(x, y, JELLY[k % 7], 15); q.flash = 1; q.cheer = 1; if (e.n) ui.pop(i, `KRAWUMM! +${e.n * 10}`, '#ffd21f'); }
    if (e.type === 'warn') { S.play('rumble'); S.say('Achtung, von unten kommt eine Reihe!'); q.warn = 3; } if (e.type === 'rise') { S.play('slide'); S.play('plop'); this.shake = Math.max(this.shake, 0.4); }
    if (e.type === 'topple') { S.play('peng'); S.play('ko'); S.say('Oh nein, der Turm kippt um!'); ui.peng(i, e.minus); this.app.jolt(1); this.shake = 1.3; q.cheer = 0; for (const [x, y, c] of e.lost) this.chunk(this.X(q, x), this.Y(y), JELLY[c], 13, 0.8); if (e.out) S.play('retry'); }
  }

  // Ein Klotz aus mehreren Teilen: Würfel, Verbindungen dazwischen und ein Gesicht
  body(cells, at, color, light, face, mood, s = 1, rot = 0) {
    const has = (a, b) => cells.some(([x, y]) => x === a && y === b), top = cells.reduce((m, c, k) => (c[1] > cells[m][1] ? k : m), 0);
    cells.forEach(([a, b], k) => {
      const [x, y] = at(a, b); this.cubes.put(x, y, 0, s, s, s, color, light, rot);
      if (has(a + 1, b)) { const [u, v] = at(a + 0.5, b); this.links.put(u, v, 0, s * 0.6, s * 0.93, s * 0.93, color, light, rot); } if (has(a, b + 1)) { const [u, v] = at(a, b + 0.5); this.links.put(u, v, 0, s * 0.93, s * 0.6, s * 0.93, color, light, rot); } if (has(a + 1, b) && has(a, b + 1) && has(a + 1, b + 1)) { const [u, v] = at(a + 0.5, b + 0.5); this.links.put(u, v, 0, s * 0.6, s * 0.6, s * 0.93, color, light, rot); }
      if (face && k === top) this.faces[mood].put(x, y, 0.03, s * 1.15, s * 1.15, s, WHITE);
    });
  }

  draw(dt) {
    const t = this.t, fx = this.fx, K = C * 0.985; for (const s of this.swarms) s.begin();
    for (const q of this.pl) {
      const { g, h, m } = q, p = g.piece, dark = this.S.dark; q.thud = Math.max(0, q.thud - dt * 3.2); q.flash = Math.max(0, q.flash - dt * 0.9); q.warn = Math.max(0, (q.warn || 0) - dt); q.cheer = Math.max(0, q.cheer - dt);
      if (dark) { q.bolt = (q.bolt ?? 6) - dt; if (q.bolt < 0) { q.bolt = 7 + Math.random() * 4; q.flash = 1; } }
      const pc = p && g.shadow; let cx = 3, cy = 6; if (p) { q.px = damp(q.px, p.x, 26, dt); const down = p.slam ? Math.min(1, p.fall) : g.free(p.cells, p.x, p.y - 1) ? Math.min(1, p.fall) : 0; q.py = p.slam ? p.y - down : damp(q.py, p.y - down, 30, dt); q.ang = damp(q.ang, 0, 17, dt); cx = q.px + (p.w - 1) / 2; cy = q.py; }
      const lit = (x, y) => (!dark ? 1 : clamp(0.09 + Math.exp(-((x - cx) ** 2 + (y - (p ? Math.min(cy, pc + 2) : cy)) ** 2) / 7) * 0.95 + q.flash * 1.1, 0, 1.1));
      const danger = g.height > H - 4 ? 0.35 + Math.sin(t * 8) * 0.25 : q.warn > 0 ? 0.15 + Math.sin(t * 14) * 0.12 : 0; q.t.back.color.copy(q.t.base).lerp(RED, danger);

      // Turm
      const wob = q.thud > 0 ? Math.sin(q.thud * 14) * q.thud * 0.13 : 0, G = g.g, clear = g.clear, near = (a, b, c) => { const n = G[b]?.[a]; return n && !c.stone && n.id === c.id && Math.abs((n.sink || 0) - (c.sink || 0)) < 0.05 ? n : null; };
      for (let y = 0; y < G.length; y++) for (let x = 0; x < W; x++) {
        const c = G[y][x]; if (!c) continue;
        if (c.sink) { c.v = (c.v || 0) + dt * 60; const d = c.v * dt; c.sink = c.sink > 0 ? Math.max(0, c.sink - d) : Math.min(0, c.sink + dt * 5); if (!c.sink) c.v = 0; }
        const hit = x >= q.col[0] && x <= q.col[1] && y <= (q.col[2] ?? 99) + 3 ? wob : 0, X = this.X(q, x) + (q.warn > 0 ? Math.sin(t * 40 + y) * 0.03 : 0), Y = this.Y(y + (c.sink || 0)) - hit * 0.3; let s = K, light = lit(x, y), col = this.hue(c);
        if (clear?.rows.includes(y)) { const k = clamp((0.5 - clear.t) / 0.5 * 1.5 - x / W * 0.5, 0, 1); s = K * (k < 0.3 ? 1 + k * 0.5 : Math.max(0.01, 1.15 * (1 - (k - 0.3) / 0.7))); col = tmp.copy(col).lerp(WHITE, 0.4); light = 1 + (1 - k) * 0.15; }
        if (c.haste) light *= 1.1 + Math.sin(t * 9 + c.id) * 0.12;
        this.cubes.put(X, Y, 0, s * (1 + hit), s * (1 - hit), s, col, light);
        if (!clear) { if (near(x + 1, y, c)) this.links.put(X + C / 2, Y, 0, K * 0.6, K * 0.93, K * 0.93, col, (light + lit(x + 1, y)) / 2); if (near(x, y + 1, c)) this.links.put(X, Y + C / 2, 0, K * 0.93, K * 0.6, K * 0.93, col, (light + lit(x, y + 1)) / 2); if (near(x + 1, y, c) && near(x, y + 1, c) && near(x + 1, y + 1, c)) this.links.put(X + C / 2, Y + C / 2, 0, K * 0.6, K * 0.6, K * 0.93, col, light); }
        if (c.face) this.faces[clear?.rows.includes(y) || g.height > H - 4 || q.warn > 0 ? 2 : q.thud > 0.3 && Math.abs(y - q.col[2]) < 4 ? 0 : 1].put(X, Y, 0.03, s * 1.15 * (1 + hit), s * 1.15 * (1 - hit), s, WHITE, dark ? clamp(light + 0.25, 0, 1) : 1);
        else if (c.gold) this.stars.put(X, Y, 0.05, s, s, s, WHITE, light, Math.sin(t * 2 + x) * 0.2);
        if (c.ice) this.ices.put(X, Y, 0, K * 1.06, K * 1.06, K * 1.08, WHITE), this.flakes.put(X, Y, 0, K, K, K, WHITE, 1.2);
      }

      // Der schwebende Klotz, sein Schein nach unten und die Stelle, an der er landet
      q.bomb.visible = !!p && p.kind === 'bomb'; q.ray.visible = !!p && !p.slam;
      if (p) {
        const [w, hh] = size(p.cells), mx = this.X(q, q.px + (w - 1) / 2), my = this.Y(q.py + (hh - 1) / 2), a = q.ang, ca = Math.cos(a), sa = Math.sin(a), at = (x, y) => { const u = (x - (w - 1) / 2) * C, v = (y - (hh - 1) / 2) * C; return [mx + u * ca - v * sa, my + u * sa + v * ca]; }, col = this.hue(p), bob = p.slam ? 1 : 1 + Math.sin(t * 5) * 0.012;
        if (p.kind === 'bomb') { q.bomb.position.set(mx, my, 0.1); q.bomb.scale.setScalar(1.12 + Math.sin(t * 12) * 0.05); q.bomb.rotation.z = Math.sin(t * 7) * 0.12; fx.sparks.one(mx + 0.42, my + 0.72, 0.3, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, 0, '#ffd21f', 0.2, 0.3, 4); }
        else { this.body(p.cells, at, col, p.haste ? 1.3 : 1.08, true, p.slam || p.haste ? 2 : 0, K * bob, a); if (p.gold) p.cells.forEach(([x, y]) => { const [u, v] = at(x, y); if (!(y === Math.max(...p.cells.map((c) => c[1])))) this.stars.put(u, v, 0.05, K, K, K, WHITE); }); if (p.haste && Math.random() < dt * 50) fx.sparks.one(mx + (Math.random() - 0.5) * w * C, my + hh * 0.5, 0.2, 0, 4, 0, '#ff7a1f', 0.6, 0.45, 0); if (p.gold && Math.random() < dt * 14) fx.sparks.one(mx + (Math.random() - 0.5) * w * C, my + (Math.random() - 0.5) * hh * C, 0.8, 0, 1, 0, '#ffe14a', 0.24, 0.5, 0); }
        const pulse = 0.85 + Math.sin(t * 6) * 0.25; if (!p.slam) for (const [x, y] of p.cells) this.frames.put(this.X(q, p.x + x), this.Y(pc + y), 0, K, K, K, tmp.copy(col).lerp(WHITE, 0.35), pulse);
        // Gestrichelte Linien links und rechts am Klotz bis zu der Stelle, an der er landet. Sie laufen langsam nach unten.
        const top = my, low = this.Y(pc) - C / 2, from = my - (hh * C) / 2 - 0.12, line = tmp.copy(col).lerp(WHITE, 0.7); if (!p.slam) for (let y = from + 0.8 - ((t * 0.9) % 0.8); y > low; y -= 0.8) { const a = Math.min(from, y), b = Math.max(low, y - 0.48); if (a - b > 0.04) for (const e of [-1, 1]) this.dashes.put(mx + (e * w * C) / 2, (a + b) / 2, 0.62, 0.15, a - b, 1, line); }
         q.ray.position.set(mx, (top + low) / 2, -0.4); q.ray.scale.set(w * C, Math.max(0.01, top - low), 1); q.ray.material.color.copy(col); q.ray.material.opacity = 0.16;
      }
      // Fensterchen: der nächste Klotz
      const n = g.next, [nw, nh] = size(n.cells), ns = q.ns * (Math.max(nw, nh) > 3 ? 0.8 : 1), nb = Math.sin(t * 2.2) * 0.08; q.bomb2.visible = n.kind === 'bomb';
      if (n.kind === 'bomb') { q.bomb2.position.set(q.nx, q.ny + nb, 0.3); q.bomb2.scale.setScalar(ns * 1.9); } else this.body(n.cells, (x, y) => [q.nx + (x - (nw - 1) / 2) * C * ns, q.ny + nb + (y - (nh - 1) / 2) * C * ns], this.hue(n), 1, true, 0, K * ns);
      // Die Figur macht nach, was das Kind macht, und freut sich über volle Reihen
      if (q.cheer > 0) h.cheer(dt, t); else h.mimic(dt, m, t);
    }
    this.debris = this.debris.filter((d) => (d.life -= dt) > 0 && d.y > -12); for (const d of this.debris) { d.vy -= 24 * dt; d.x += d.vx * dt; d.y += d.vy * dt; d.z += d.vz * dt; d.a += d.w * dt; const s = d.s * Math.min(1, d.life * 3); this.cubes.put(d.x, d.y, d.z, s, s, s, d.c, 1.1, d.a, d.a * 0.7); }
    for (const s of this.swarms) s.end(); fx.update(dt);
    this.shake = Math.max(0, this.shake - dt * 2.6); const k = this.shake * 0.3; this.cam.position.set(Math.sin(t * 61) * k * 0.6, Math.sin(t * 73) * k, EYE);
  }
  render(r) { bend.value.set(0, 0); this.cam.fov = fit(FOV, this.cam.aspect); this.cam.updateProjectionMatrix(); this.pic.userData.fit(this.cam); r.render(this.scene, this.cam); }

  result() {
    const P = this.pl, one = P.length === 1, n = this.n, tie = !one && P[0].g.points === P[1].g.points, w = !one && P[1].g.points > P[0].g.points ? 1 : 0, r = outcome(this.app, 'klotz', n, STAGES.length, Math.max(...P.map((q) => q.level.stars)));
    return { title: one ? r.title : tie ? 'Unentschieden!' : `${this.app.names[w]} gewinnt!`, say: one ? r.say : null, next: r.next, winner: tie ? -1 : w, rows: P.map(({ i, g, level }) => ({ i, value: g.points, level, stars: level.stars, extra: `${level.stars ? '' : `Noch ${level.missing(g.rows)} ${level.missing(g.rows) === 1 ? 'Reihe' : 'Reihen'} bis zum Ziel. `}${g.rows} ${g.rows === 1 ? 'Reihe' : 'Reihen'}, ${g.drops}-mal Wumms${g.bombs ? `, ${g.bombs} ${g.bombs === 1 ? 'Bombe' : 'Bomben'}` : ''}${g.best > 1 ? `, beste Serie ${g.best}` : ''}` })) };
  }
  dispose() { dispose(this.scene); }
}
unlockable(KlotzGame, STAGES, { hints: (id) => (id === 's1' ? KlotzGame.how : [STAGES[stageOf(id) - 1].new, ...KlotzGame.how]) });
