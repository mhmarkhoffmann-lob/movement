// Beat-Party: Symbole fliegen im Takt auf Hände und Füße zu. Boxen und treten, wenn sie im Ring ankommen, beim Strahl die Pose halten.
import { THREE, G, part, mesh, clay, shiny, glow, bend, backdrop, sun, Confetti, clamp, damp, dispose, rng, fit } from '../kit.js';
import { Hero, HEROES } from '../characters.js';
import { Goal, outcome, unlockable } from '../stages.js';
import { ICON } from '../ui.js';
import { clips } from '../voice.js';
import { BOOM, Chart, Delay, GOAL, HELD, HOLD, Judge, LIMBS, Limbs, POSE as WEIGHT, STAGES, flip, holds, rate, times, worth } from './beat-rules.js';
import { INTRO, SONGS, bars, beat, loadSong } from './beat-music.js';

const $ = (s) => document.querySelector(s), INK = '#1c1430';
const LEFT = '#ff3d9a', RIGHT = '#2fc4ff', GOLD = '#ffd21f', FOOT = '#2fc21a', color = (limb) => (limb[1] === 'f' ? FOOT : limb[0] === 'l' ? LEFT : RIGHT); // Hände rosa und blau, Füße immer grün
const FAR = 19; // aus dieser Entfernung kommen die Symbole
const HOME = { lh: [-1.55, 2.1], rh: [1.55, 2.1], lf: [-1.4, 0.62], rf: [1.4, 0.62] }, ZT = 0.35, R = 0.54, RF = 0.62; // Ringe um die Figur
// Bühne je Level: Himmel, Nebel, Bodenfarben, Scheinwerfer
const LOOK = [
  { sky: 'jungle', y: 5.6, fog: '#1d4a3a', tiles: ['#1f8f4a', '#d99a1c', '#157a6a', '#c4561c'], beams: ['#ffd27a', '#8affa0', '#ffd27a', '#8affa0'] },
  { sky: 'glide-reef', y: 6, fog: '#063a5c', tiles: ['#0f7fc0', '#12b0a0', '#0a5a9a', '#e07a4a'], beams: ['#8ae8ff', '#6affd8', '#8ae8ff', '#6affd8'] },
  { sky: 'glide-candy', y: 5.6, fog: '#c87aa0', tiles: ['#f07ab0', '#5fc8b0', '#b080e0', '#f0a85a'], beams: ['#ffd0f0', '#fff0b0', '#c8ffe8', '#ffd0f0'] },
  { sky: 'glide-neon', y: 6, fog: '#1a0c3a', tiles: ['#d1208a', '#1a8fd0', '#6a2fd0', '#12b0a0'], beams: ['#ff7ad8', '#6ae0ff', '#ffd27a', '#b48aff'] },
  { sky: 'aurora', y: 6, fog: '#0a1c3c', tiles: ['#1f9a7a', '#3a55c8', '#7a3ab8', '#1a7ab0'], beams: ['#7affc0', '#c08aff', '#7affc0', '#8ad8ff'] },
  { sky: 'lab', y: 6, fog: '#2a1c34', tiles: ['#7a3ac0', '#3aa83a', '#b0309a', '#2a7a80'], beams: ['#c08aff', '#8aff8a', '#ff8ae0', '#8affd8'] },
  { sky: 'glide-forge', y: 5.6, fog: '#3a0c08', tiles: ['#c8301a', '#7a1c30', '#e0701a', '#5a2040'], beams: ['#ff9a4a', '#ff5a3a', '#ffd27a', '#ff5a3a'] },
  { sky: 'glide-storm', y: 5.6, fog: '#3a5068', tiles: ['#2a6aa8', '#5a7a98', '#3a4a90', '#1a90a8'], beams: ['#d8f0ff', '#8ac8ff', '#d8f0ff', '#b0b8ff'] },
  { sky: 'space', y: 4.6, fog: '#120c34', tiles: ['#4a35d8', '#0f9fc4', '#b0309a', '#2440a8'], beams: ['#8a9aff', '#6affe8', '#ff8ae0', '#8a9aff'] },
  { sky: 'arena', height: 40, y: 7.5, fog: '#2a0f46', tiles: ['#e02a7a', '#e0a01a', '#6a2fd0', '#12a0d0'], beams: ['#ff7ad8', '#6ae0ff', '#ffd27a', '#b48aff'], ball: true },
];

// Posen: Bild, Wort und wo die Strahlen ankommen
const man = (l) => { const d = l.map((q) => 'M' + q.map((p) => p.join(' ')).join('L')).join(''); return `<svg viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-width="20"/><circle cx="60" cy="30" r="16" fill="${INK}"/><path d="${d}" stroke="#ff7a1f" stroke-width="11"/><circle cx="60" cy="30" r="11.500" fill="#ff7a1f"/></svg>`; };
const LEGS = [[[60, 78], [46, 108]], [[60, 78], [74, 108]]], BODY = [[60, 52], [60, 78]];
const POSE = {
  up: { word: 'Arme hoch!', icon: man([BODY, ...LEGS, [[60, 54], [36, 38], [32, 10]], [[60, 54], [84, 38], [88, 10]]]), at: [[-0.85, 3.0], [0.85, 3.0]] },
  wide: { word: 'Arme zur Seite!', icon: man([BODY, ...LEGS, [[60, 55], [14, 55]], [[60, 55], [106, 55]]]), at: [[-1.75, 1.6], [1.75, 1.6]] },
  discoL: { word: 'Disco-Pose!', icon: man([BODY, ...LEGS, [[60, 54], [24, 14]], [[60, 54], [90, 86]]]), at: [[-1.15, 2.85], [1.35, 1.0]] },
  discoR: { word: 'Disco-Pose!', icon: man([BODY, ...LEGS, [[60, 54], [96, 14]], [[60, 54], [30, 86]]]), at: [[1.15, 2.85], [-1.35, 1.0]] },
  duck: { word: 'Ducken!', icon: ICON.duck, at: [[0, 2.45]], bar: true },
  legL: { word: 'Auf ein Bein!', icon: man([BODY, LEGS[1], [[60, 78], [36, 78], [38, 100]], [[60, 54], [36, 66]], [[60, 54], [84, 66]]]), at: [[-1.25, 0.7]] },
  legR: { word: 'Auf ein Bein!', icon: man([BODY, LEGS[0], [[60, 78], [84, 78], [82, 100]], [[60, 54], [36, 66]], [[60, 54], [84, 66]]]), at: [[1.25, 0.7]] },
};
ICON.beatHand = ICON.punch; ICON.beatFoot = man([BODY, LEGS[1], [[60, 78], [34, 74], [20, 92]], [[60, 54], [40, 66]], [[60, 54], [82, 64]]]).replace('</svg>', `<rect x="5" y="80" width="28" height="28" rx="6" stroke="${INK}" stroke-width="12"/><rect x="5" y="80" width="28" height="28" rx="6" stroke="${FOOT}" stroke-width="6"/></svg>`); ICON.beatHold = POSE.up.icon; ICON.beatDisco = POSE.discoR.icon; ICON.beatLeg = POSE.legR.icon;
// Bilder für die neuen Aufgaben der Level
const badge = (d) => `<svg viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`, dot = (x, y, r, c, more = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${INK}" stroke-width="6" ${more}/>`, way = (d, c, w = 9) => `<path d="${d}" stroke="${INK}" stroke-width="${w + 9}"/><path d="${d}" stroke="${c}" stroke-width="${w}"/>`;
ICON.beatPair = man([BODY, ...LEGS, [[60, 54], [28, 44]], [[60, 54], [92, 44]]]).replace('</svg>', dot(20, 42, 14, LEFT) + dot(100, 42, 14, RIGHT) + '</svg>');
ICON.beatGhost = badge(dot(28, 60, 20, RIGHT) + dot(66, 60, 16, RIGHT, 'opacity=".45"') + `<circle cx="98" cy="60" r="15" stroke="${INK}" stroke-width="5" stroke-dasharray="7 9"/>`);
ICON.beatBomb = badge(way('M78 40C86 22 98 24 104 32', '#ffd21f', 5) + dot(56, 70, 36, '#3a3050') + `<path d="M42 56l28 28M70 56L42 84" stroke="#ff3d3d" stroke-width="10"/>`);
ICON.beatCross = badge(way('M24 24C24 66 96 54 96 96', LEFT) + way('M96 24C96 66 24 54 24 96', RIGHT) + dot(24, 98, 13, RIGHT) + dot(96, 98, 13, LEFT));
ICON.beatRoll = badge(dot(22, 78, 14, LEFT) + dot(48, 46, 14, RIGHT) + dot(74, 78, 14, LEFT) + dot(100, 46, 14, RIGHT));

const square = new THREE.TorusGeometry(1.14, 0.1, 8, 4); square.rotateZ(Math.PI / 4); const round = new THREE.TorusGeometry(1, 0.09, 10, 40);
const thin = [new THREE.TorusGeometry(1.14, 0.035, 6, 4).rotateZ(Math.PI / 4), new THREE.TorusGeometry(1, 0.035, 6, 40)];
const frame = (limb) => (limb[1] === 'f' ? square : round);
// Symbol: Boxhandschuh oder Turnschuh in der Farbe der Seite
function sign(limb, c = color(limb)) {
  const s = limb[0] === 'l' ? 1 : -1;
  return limb[1] === 'h'
    ? [part(G.ball, c, [0, 0.07, 0], [0, 0, 0], [0.29, 0.28, 0.25]), part(G.ball, c, [s * 0.24, 0, 0.1], [0, 0, s * -0.5], [0.12, 0.19, 0.13]), part(G.cyl, '#ffffff', [0, -0.27, 0], [0, 0, 0], [0.2, 0.13, 0.17]), part(G.star, '#ffffff', [0, 0.09, 0.25], [0, 0, 0], [0.11, 0.11, 0.08])]
    : [];
}
// Fußsymbol: grünes Schild mit großem weißem Turnschuh, die Spitze zeigt nach außen. Flach gemalt, damit man es auch von weit weg erkennt.
function shoe(limb) {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; if (limb[0] === 'l') { g.translate(256, 0); g.scale(-1, 1); }
  const box = (d, col) => { g.fillStyle = col; g.beginPath(); g.roundRect(d, d, 256 - 2 * d, 256 - 2 * d, 52 - d * 0.7); g.fill(); }; box(4, INK); box(14, '#ffffff'); box(27, '#3fae12');
  const p = new Path2D('M62 72 L112 72 C116 100 134 112 166 122 C202 132 214 144 214 168 L214 176 L46 176 C42 140 58 112 62 72 Z'), sole = new Path2D('M44 176 L216 176 L216 188 C216 198 208 202 200 202 L60 202 C50 202 44 196 44 188 Z');
  g.strokeStyle = INK; g.lineWidth = 16; g.stroke(p); g.stroke(sole); g.fillStyle = '#ffffff'; g.fill(p); g.fillStyle = GOLD; g.fill(sole); g.lineWidth = 9; g.beginPath(); for (const k of [0, 1, 2]) { g.moveTo(112 + k * 20, 116 + k * 8); g.lineTo(126 + k * 20, 96 + k * 9); } g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false });
}
// Bombe: rundes rotes Schild mit dunkler Bombe, flach gemalt wie das Schuh-Schild
function mine() {
  const c = document.createElement('canvas'); c.width = c.height = 256; const g = c.getContext('2d'), disc = (x, y, r, col) => { g.fillStyle = col; g.beginPath(); g.arc(x, y, r, 0, 7); g.fill(); }; g.lineCap = 'round';
  disc(128, 128, 126, INK); disc(128, 128, 117, '#ffffff'); disc(128, 128, 103, '#e0201a'); disc(120, 142, 60, INK);
  for (const [w, col] of [[20, INK], [9, GOLD]]) { g.strokeStyle = col; g.lineWidth = w; g.beginPath(); g.moveTo(154, 96); g.quadraticCurveTo(170, 58, 196, 74); g.stroke(); }
  g.strokeStyle = '#ffffff'; g.lineWidth = 17; g.beginPath(); g.moveTo(96, 118); g.lineTo(144, 166); g.moveTo(144, 118); g.lineTo(96, 166); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return new THREE.MeshBasicMaterial({ map: t, transparent: true, fog: false });
}
const light = (c, opacity) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c), transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, fog: false, side: THREE.DoubleSide });

class Player {
  constructor(game, i) {
    const app = game.app, n = app.count; Object.assign(this, { game, app, i, m: app.tracker.players[i], cx: n === 2 ? (i ? 2.6 : -2.6) : 0, wide: n === 2 ? 0.035 : 0.075 });
    this.level = new Goal(app, i, 'beat', game.n, GOAL); // Ziel ist ein Anteil aller Symbole und Posen
    this.points = this.got = this.lost = this.bangs = 0; this.combo = this.best = this.perfect = this.hitsN = this.heldN = this.holdsN = 0;
    this.limbs = new Limbs(); this.delay = new Delay(game.startDelay); this.judge = new Judge(this.delay, app.easy); this.holds = []; this.keys = {};
    const s = game.scene; this.root = new THREE.Group(); this.root.position.x = this.cx; s.add(this.root);
    this.hero = new Hero(i); this.hero.root.rotation.y = Math.PI; this.hero.root.scale.setScalar(1.12); this.hero.arms.forEach((a) => a.a.scale.setScalar(1.3)); this.root.add(this.hero.root);
    // Handschuhe und Schuhe tragen die Farben der Symbole. Die Figur steht mit dem Rücken zu uns, darum ist Arm 1 links im Bild.
    [['l', 1], ['r', 0]].forEach(([q, k]) => { const c = q === 'l' ? LEFT : RIGHT; this.hero.arms[k].b.add(mesh([part(G.ball, c, [0, -0.33, 0], [0, 0, 0], 0.18), part(G.cyl, '#ffffff', [0, -0.18, 0], [0, 0, 0], [0.12, 0.07, 0.12])], shiny)); this.hero.legs[k].b.add(mesh([part(G.ball, FOOT, [0, -0.22, 0.07], [0, 0, 0], [0.155, 0.12, 0.24]), part(G.box, '#ffffff', [0, -0.3, 0.07], [0, 0, 0], [0.3, 0.06, 0.48])], shiny)); });
    this.root.add(mesh([part(new THREE.CylinderGeometry(1.05, 1.15, 0.14, 40), HEROES[i].color, [0, 0, 0]), part(new THREE.CylinderGeometry(0.92, 0.92, 0.02, 40), '#ffffff', [0, 0.075, 0])], clay, false, true));
    this.rings = {}; this.near = {}; this.pool = {}; this.bump = {};
    for (const l of LIMBS) {
      const foot = l[1] === 'f', size = foot ? RF : R, [x, y] = HOME[l], c = color(l), g = new THREE.Group(); g.position.set(x, y, ZT); g.add(mesh([part(frame(l), c, [0, 0, 0], [0, 0, 0], size)], glow, false)); this.root.add(g); this.rings[l] = g; this.bump[l] = 0;
      const face = new THREE.Mesh(l[1] === 'f' ? new THREE.PlaneGeometry(1, 1) : new THREE.CircleGeometry(0.5, 32), new THREE.MeshBasicMaterial({ color: '#0c0620', transparent: true, opacity: 0.45, depthWrite: false })); face.position.z = -0.03; g.add(face);
      const w = new THREE.Mesh(thin[+(l[1] === 'h')], light('#ffffff', 0)); w.position.copy(g.position); this.root.add(w); this.near[l] = w;
      // Bahn, auf der die Symbole kommen
      const a = this.path(x, y, 0), b = this.path(x, y, 24), v = b.clone().sub(a), line = new THREE.Mesh(new THREE.CylinderGeometry(foot ? 0.045 : 0.018, foot ? 0.045 : 0.018, v.length(), 5), light(c, 0.3)); line.position.copy(a).addScaledVector(v, 0.5); line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), v.normalize()); this.root.add(line);
      const geo = foot ? new THREE.PlaneGeometry(1.3, 1.3) : mesh([...sign(l)], shiny, false).geometry, look = foot ? shoe(l) : shiny, rim = foot ? null : mesh([part(round, c, [0, 0, 0], [0, 0, 0], R)], glow, false).geometry;
      this.pool[l] = Array.from({ length: 9 }, () => { const q = new THREE.Group(); q.add(new THREE.Mesh(geo, look)); if (rim) q.add(new THREE.Mesh(rim, glow)); q.children[0].renderOrder = foot ? 4 : 0; q.visible = false; this.root.add(q); return q; });
    }
    this.bombs = STAGES[game.n - 1].bomb ? Array.from({ length: 5 }, () => { const q = new THREE.Mesh(game.disc ??= new THREE.PlaneGeometry(1.35, 1.35), game.mine ??= mine()); q.renderOrder = 5; q.visible = false; this.root.add(q); return q; }) : [];
    this.beams = [0, 1].map(() => { const q = new THREE.Group(); const o = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, fog: false }); q.add(new THREE.Mesh(game.tube, o), new THREE.Mesh(game.tube, light('#fff0b0', 0.4))); q.children[1].scale.set(0.5, 0.5, 1); q.children.forEach((c, k) => { c.renderOrder = 2 + k; }); q.visible = false; this.root.add(q); return q; });
  }
  // Weg eines Symbols: d Einheiten vor dem Ring. In der Ferne liegen die Bahnen weiter außen und höher, damit die Figur nichts verdeckt.
  path(x, y, d, out = new THREE.Vector3()) { return out.set(x * (1 + d * this.wide), y + d * (y > 1.4 ? 0.075 : 0.035), ZT - d); }

  // Strahlen fallen schräg von oben ein, so sieht man ihre ganze Länge
  ray(x, y, d) { return new THREE.Vector3(x * (1 + d * this.wide * 1.7), y + d * (y > 1.4 ? 0.24 : 0.15), ZT - d); }
  // Anteil von allem, was in diesem Lied zu holen ist
  get share() { return clamp(this.got / Math.max(1, this.game.total - this.lost), 0, 1); }
  // Vier neue Takte. Sind die Füße nicht im Bild, übernehmen die Hände.
  take(list, e) {
    const legs = this.limbs.legs || this.app.tracker.keyboard, mine = [];
    for (const q of list) {
      if (q.pose) { const pose = !legs && q.pose.startsWith('leg') ? 'wide' : q.pose; this.holds.push({ pose, t: q.at * e, end: (q.at + q.len) * e, ok: 0, all: 0, acc: 0 }); continue; }
      let limb = q.limb; if (!legs && limb[1] === 'f') { limb = limb[0] + 'h'; if (list.some((o) => o !== q && Math.abs(o.at - q.at) < 2 && o.limb === limb)) limb = flip(limb); if ([...list, ...mine].some((o) => o !== q && Math.abs(o.at - q.at) < (o.bomb ? 3 : 2) && o.limb === limb)) { this.lost++; continue; } }
      const n = { limb, t: q.at * e, warm: q.warm, at: q.at, bomb: q.bomb, ghost: q.ghost, cross: q.cross }; mine.push(n); this.judge.add(n);
    }
  }
  // Tastatur zum Ausprobieren
  typed(t) {
    const K = this.app.tracker.keys, map = this.i ? { KeyA: 'lh', KeyD: 'rh', KeyY: 'lf', KeyZ: 'lf', KeyC: 'rf' } : { ArrowLeft: 'lh', ArrowRight: 'rh', Comma: 'lf', Period: 'rf' }, out = [];
    for (const k in map) { if (K.has(k) && !this.keys[k]) out.push({ limb: map[k], type: 'hit', t }); this.keys[k] = K.has(k); if (map[k][1] === 'f') { const s = map[k][0]; if (K.has(k)) this.limbs.lift[s] = 0.4; else if (!Object.keys(map).some((q) => map[q] === map[k] && K.has(q))) this.limbs.lift[s] = 0; } }
    return out;
  }
  bang(note) {
    const g = this.game, ui = this.app.ui, [x, y] = HOME[note.limb], X = this.cx + x; this.combo = 0; this.bangs++; this.got = Math.max(0, this.got - 1); this.points = Math.max(0, this.points - BOOM); ui.combo(this.i, 0); ui.pop(this.i, `Bumm! −${BOOM}`, '#ff5a3a');
    this.app.sound.play('boom'); g.fx.flash(X, y, ZT + 0.1, '#ff7a1f', 1.6, 0.3); g.fx.burst(X, y, ZT, 22, ['#ff3020', '#2a2038', GOLD], 6, 1);
  }
  hit({ note, err, bang }) {
    if (bang) return this.bang(note); if (!note.warm) this.got++;
    const g = this.game, ui = this.app.ui, r = note.warm ? { pts: 10, word: 'Ja!', k: 1 } : rate(err, this.app.easy, note.limb[1] === 'f'), many = times(this.combo + 1) * (g.final ? 2 : 1), pts = r.pts * many;
    this.combo++; this.best = Math.max(this.best, this.combo); if (!note.warm) this.hitsN++; if (r.k === 2) this.perfect++; this.points += pts; this.bump[note.limb] = 1;
    ui.combo(this.i, this.combo); ui.pop(this.i, `${r.word} +${pts}`, ['#ffffff', GOLD, '#7dffb0'][r.k]);
    const [x, y] = HOME[note.limb], c = color(note.limb), X = this.cx + x; g.fx.flash(X, y, ZT + 0.1, r.k === 2 ? GOLD : '#ffffff', 0.8 + r.k * 0.3, 0.22); g.fx.ring(X, y, ZT, c, 0.9 + r.k * 0.35, false, 0.4); g.fx.burst(X, y, ZT, 5 + r.k * 6, [c, GOLD, '#ffffff'], 4, 0.75);
    g.chime(r.k); if (this.combo === 12 || this.combo === 30) { const n = times(this.combo); ui.pop(this.i, `Punkte ×${n}!`, '#ffb02e'); ui.edge(this.i, '#ff7a1f'); this.app.sound.play('fire'); }
  }
  update(dt, t, playing) {
    const g = this.game, m = this.m, ui = this.app.ui, s = g.s, S = this.app.sound, typed = this.app.tracker.keyboard;
    let ev = typed ? (m.take(), this.typed(s)) : this.limbs.read(m, m.take(), s, dt);
    if (playing && g.running) {
      for (const e of ev) { this.judge.move(e).forEach((h) => this.hit(h)); if (e.type === 'hit') { this.bump[e.limb] = Math.max(this.bump[e.limb], 0.6); if (e.limb[1] === 'f') { const [x, y] = HOME[e.limb]; g.fx.ring(this.cx + x, y, ZT, FOOT, 0.8, false, 0.3); } } }
      const { hits, missed } = this.judge.expire(s); hits.forEach((h) => this.hit(h)); if (missed.some((n) => !n.warm)) { this.combo = 0; ui.combo(this.i, 0); }
      this.hold(dt, s - this.delay.v, typed);
    }
    this.draw(dt, t, s);
  }
  hold(dt, adj, typed) {
    const h = this.holds[0], g = this.game, ui = this.app.ui; if (!h) return; const grace = 0.4;
    if (adj > h.end) { this.holds.shift(); this.holdsN++; if (h.ok > h.all * 0.7) { this.heldN++; this.got += WEIGHT; const q = HELD * (g.final ? 2 : 1); this.points += q; ui.pop(this.i, `Stark gehalten! +${q}`, GOLD); ui.edge(this.i, GOLD); g.app.sound.play('sparkle'); if (!g.final && g.praised !== h.t) { g.praised = h.t; g.tell('Super gehalten!'); } g.fx.burst(this.cx, 2.3, 0.5, 45, [GOLD, '#fff3b0', HEROES[this.i].color], 6, 1); } this.on = false; return; }
    if (adj < h.t) { this.on = false; return; }
    const K = this.app.tracker.keys; this.on = typed ? K.has(this.i ? 'ShiftLeft' : 'Space') : this.m.present && holds(h.pose, this.m, this.limbs);
    if (adj > h.t + grace) { h.all += dt; if (this.on) h.ok += dt; }
    if (this.on) { h.acc += dt; if (h.acc >= g.e) { h.acc -= g.e; this.points += HOLD * (g.final ? 2 : 1); g.chime(1, true); } }
  }
  draw(dt, t, s) {
    const h = this.hero, m = this.m, g = this.game;
    if (g.ended) h.cheer(dt, t); else {
      h.mimic(dt, m, t, true); // Die Füße der Figur folgen den echten Füßen
      [['l', 1], ['r', 0]].forEach(([q, k]) => { const up = clamp(this.limbs.lift[q] * 2.4, 0, 1), a = h.legs[k]; a.a.rotation.x = damp(a.a.rotation.x, a.a.rotation.x - up * 1.3, 30, dt); a.a.rotation.z = (k ? 1 : -1) * (0.08 + up * 0.55); a.b.rotation.x += up * 0.7; });
      // Erhobene Arme zeigen schräg nach außen, sonst verschwinden sie hinter dem Kopf
      h.arms.forEach((a) => { const z = Math.atan2(Math.sin(a.a.rotation.z), Math.cos(a.a.rotation.z)); if (Math.abs(z) > 2.3) { a.a.rotation.z = Math.sign(z) * 2.3; a.b.rotation.z = 0; } });
      if (!g.running) h.hips.position.y += 0.02 * Math.sin(t * 6);
    }
    const used = { lh: 0, rh: 0, lf: 0, rf: 0 }, next = {}, LEAD = g.lead, SPEED = FAR / LEAD; let mines = 0;
    for (const n of this.judge.notes) {
      const left = n.t - s; if (left > LEAD) continue; if (left > -0.05 && !n.bomb) next[n.limb] = Math.min(next[n.limb] ?? 9, left);
      if (n.bomb && left < -0.2) continue; const q = n.bomb ? this.bombs[mines++] : this.pool[n.limb][used[n.limb]]; if (!q) continue; if (!n.bomb) used[n.limb]++; q.visible = true; const [x, y] = HOME[n.limb]; // Nach dem Ring gleitet es langsamer weiter, bis der Treffer über die Kamera ankommt. Es bleibt nie ruckartig stehen.
      this.path(x, y, left > 0 ? left * SPEED : (Math.exp(left * 4) - 1) * 0.9, q.position); q.position.z += 0.06;
      // Seitenwechsel: kommt auf der anderen Bahn und schwenkt rechtzeitig herüber. Verschwindendes: weg, bevor es im Ring ist.
      if (n.cross) { const k = clamp((left - 1.05) / 0.6, 0, 1); q.position.x *= 1 - 2 * k * k * (3 - 2 * k); q.position.y += Math.sin(k * Math.PI) * 0.5; } const gone = n.ghost ? clamp((left - 0.8) / 0.35, 0, 1) : 1; if (gone < 0.02) q.visible = false;
      q.scale.setScalar(gone * 1.12 * (1 + Math.max(0, left) * 0.55) * clamp((LEAD - left) * 3, 0.01, 1) * (left < 0 ? Math.max(0.35, 1 + left * 1.1) : 1)); if (n.bomb) q.rotation.z = Math.sin(t * 9) * 0.12; else if (n.limb[1] === 'h') q.children[0].rotation.y = Math.sin(t * 5 + n.at) * 0.35;
    }
    for (let k = mines; k < this.bombs.length; k++) this.bombs[k].visible = false;
    for (const l of LIMBS) {
      for (let k = used[l]; k < 9; k++) this.pool[l][k].visible = false;
      this.bump[l] = Math.max(0, this.bump[l] - dt * 4.5); this.rings[l].scale.setScalar(1 + this.bump[l] * 0.35 + g.pulse * 0.06);
      // Ein weißer Ring zieht sich zusammen und trifft genau im Takt
      const w = this.near[l], left = next[l] ?? 9, on = left < 0.8; w.visible = on; if (on) { const k = clamp(left / 0.8, 0, 1); w.scale.setScalar((l[1] === 'f' ? RF : R) * (1 + k * 1.5)); w.material.opacity = 0.7 * (1 - k); }
    }
    const b = this.holds[0], show = b && b.t - s < g.lead && s < b.end; const P = show && POSE[b.pose];
    this.beams.forEach((q, k) => {
      q.visible = !!P && !!P.at[k]; if (!q.visible) return; const [x, y] = P.at[k], d0 = Math.max(0, b.t - s) * SPEED, d1 = Math.min(FAR, (b.end - s) * SPEED); if (d1 <= d0) { q.visible = false; return; }
      const a = this.ray(x, y, d0), z = this.ray(x, y, d1), v = z.clone().sub(a), len = v.length(); q.position.copy(a); q.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, -1), v.normalize());
      const live = this.on && d0 === 0, fat = (live ? 1.35 : 1) * (1 + Math.sin(t * 22) * 0.05); q.scale.set(P.bar ? 5.6 : fat, fat * (P.bar ? 0.8 : 1), len); q.children[0].material.color.set(live ? '#2fe07a' : '#ffb400'); q.children[0].material.opacity = 0.78;
      if (d0 === 0 && Math.random() < dt * (live ? 70 : 20)) g.fx.sparks.one(this.cx + x + (Math.random() - 0.5) * (P.bar ? 2.6 : 0.3), y, ZT, (Math.random() - 0.5) * 3, 1 + Math.random() * 2, 2, live ? '#7dffb0' : GOLD, 0.26, 0.5, 5);
    });
  }
}

export default class BeatGame {
  static id = 'beat'; static title = 'Beat-Party'; static song = 'beat'; static shared = true;
  static how = [['beatHand', 'Box, wenn der Handschuh im Ring ist'], ['beatFoot', 'Tritt, wenn der Schuh im Ring ist'], ['beatHold', 'Beim Strahl: Pose halten!']];
  constructor(app, variant = 's1') {
    this.app = app; this.id = variant; this.n = +variant.slice(1); const s = (this.def = SONGS[variant]), L = LOOK[this.n - 1]; this.look = L; this.e = beat(s) / 2; this.length = bars(s) * 8 * this.e; this.lead = STAGES[this.n - 1].lead;
    Object.assign(this, { s: -0.6, t: 0, running: false, over: false, final: false, ended: 0, pulse: 0, views: [this], accents: [], upTill: 0 });
    const known = app.set.beat; this.startDelay = app.tracker.keyboard ? 0 : known && known.wireless === app.set.wireless ? known.v : (app.set.delay ?? app.lag) + 0.08;
    this.chart = new Chart(rng(1 + Math.floor(Math.random() * 1e6)), bars(s) * 8, INTRO * 8, STAGES[this.n - 1]); this.parts = []; while (!this.chart.done) this.parts.push(this.chart.next()); this.total = worth(this.parts.flat()); this.tube = new THREE.CylinderGeometry(0.3, 0.3, 1, 20); this.tube.rotateX(Math.PI / 2); this.tube.translate(0, 0, -0.5);
    this.stage(L); this.pl = Array.from({ length: app.count }, (_, i) => new Player(this, i));
    if (app.stage.quality === 2) { app.stage.set(1); this.lighter = true; } // schlankeres Leuchten, dafür mehr Bilder je Sekunde
    this.hud(); this.prepare(); this.guard = setInterval(() => { if (this.src && performance.now() - this.seen > 450) this.halt(); }, 150);
  }
  stage(L) {
    const s = (this.scene = new THREE.Scene()); s.background = new THREE.Color(L.fog); s.fog = new THREE.Fog(L.fog, 16, 46);
    this.light = sun(s, { sky: '#f0dcff', ground: '#5a3a88', color: '#fff0d6', power: 2.6, ambient: 1.25, size: 7 }); this.light.d.position.set(-4, 11, 7); backdrop(s, `assets/sky-${L.sky}.jpg`, { radius: 40, height: L.height || 24, y: L.y, arc: Math.PI * 1.2 });
    // Leuchtender Tanzboden
    this.nx = 18; this.nz = 13; this.floor = new THREE.InstancedMesh(new THREE.BoxGeometry(0.94, 0.1, 0.94), new THREE.MeshBasicMaterial({ fog: true }), this.nx * this.nz); const M = new THREE.Matrix4(); this.pal = L.tiles.map((c) => new THREE.Color(c)); this.tint = new THREE.Color();
    for (let z = 0; z < this.nz; z++) for (let x = 0; x < this.nx; x++) { const k = z * this.nx + x; this.floor.setMatrixAt(k, M.makeTranslation(x - this.nx / 2 + 0.5, -0.12, 3.5 - z)); this.floor.setColorAt(k, this.pal[0]); } s.add(this.floor);
    s.add(mesh([part(new THREE.BoxGeometry(this.nx + 0.6, 0.5, this.nz + 0.6), '#1a1030', [0, -0.42, -2.5])], clay, false, true));
    // Lautsprecher, deren Membran im Takt springt
    this.cones = []; for (const q of [-1, 1]) for (const [y, r] of [[1.05, 0.72], [2.75, 0.5]]) { const x = q * 6.7, z = -5; if (y < 2) s.add(mesh([part(G.box, '#2a1c4a', [x, 1.75, z - 0.7], [0, -q * 0.25, 0], [2.1, 3.7, 1.3])], clay, true)); const c = mesh([part(G.torus, q < 0 ? LEFT : RIGHT, [0, 0, 0], [0, 0, 0], [r, r, 0.35])], shiny, false), m = mesh([part(G.ball, '#3a2c60', [0, 0, 0], [0, 0, 0], [r * 0.9, r * 0.9, 0.12]), part(G.ball, '#e8dcff', [0, 0, 0.1], [0, 0, 0], [r * 0.32, r * 0.32, 0.12])], shiny, false), o = new THREE.Group(); o.position.set(x - q * 0.02, y, z + 0.02); o.rotation.y = -q * 0.25; o.add(c, m); s.add(o); this.cones.push(m); }
    this.spots = [-5.2, -1.9, 1.9, 5.2].map((x, i) => { const m = new THREE.Mesh(new THREE.ConeGeometry(1.5, 13, 28, 1, true), light(L.beams[i], 0.1)); m.geometry.translate(0, -6.5, 0); m.position.set(x, 10.4, -8); m.userData.i = i; s.add(m); return m; });
    if (L.ball) { this.ball = mesh([...Array.from({ length: 130 }, (_, i) => { const y = 1 - (i / 129) * 2, a = i * 2.39996, r = Math.sqrt(1 - y * y); return part(G.box, ['#ffffff', '#cfe6ff', '#ffd0f0', '#b0a0ff'][i % 4], [Math.cos(a) * r, y, Math.sin(a) * r], [-Math.asin(y), Math.atan2(Math.cos(a), Math.sin(a)), 0], [0.24, 0.24, 0.06]); }), part(G.ball, '#5a5080', [0, 0, 0], [0, 0, 0], 0.98), part(G.cyl, '#8a80b0', [0, 3, 0], [0, 0, 0], [0.03, 4, 0.03])], shiny, false); this.ball.position.set(0, 6.3, -9); s.add(this.ball); }
    this.fx = new Confetti(s, 360); this.cam = new THREE.PerspectiveCamera(46, 1.78, 0.1, 120);
  }
  hud() { document.querySelector('#pose')?.remove(); const d = (this.card = document.createElement('div')); d.id = 'pose'; d.hidden = true; d.className = this.app.count === 1 ? 'one' : ''; d.innerHTML = '<i></i><b></b>'; $('#hud').append(d); }
  tip(icon, word, k = 0) { const d = this.card; d.hidden = !word; if (!word) { this.word = ''; return; } if (this.word !== word + icon.length) { this.word = word + icon.length; d.firstChild.innerHTML = icon; d.lastChild.textContent = word; d.classList.remove('in'); void d.offsetWidth; d.classList.add('in'); } d.style.setProperty('--k', k.toFixed(3)); d.classList.toggle('live', k > 0); }
  // Nur aufgenommene Sätze, sonst spräche die Computerstimme
  tell(text) { if (clips(text)) this.app.sound.say(text); }

  // Das Lied lädt, während die Kinder sich aufstellen
  async prepare() {
    try { const old = BeatGame.done; this.buffer = old?.id === this.id ? old.buffer : await loadSong(this.id, this.app.sound.c); BeatGame.done = { id: this.id, buffer: this.buffer }; } catch (e) { console.warn('Lied:', e); this.silent = true; }
  }
  play() {
    const S = this.app.sound, c = S.c; this.halt(); if (!this.buffer || !c || this.gone) return; const src = c.createBufferSource(), g = c.createGain(), at = c.currentTime + 0.06; src.buffer = this.buffer; g.gain.setValueAtTime(0.0001, at); g.gain.linearRampToValueAtTime(0.5, at + 0.04); src.connect(g).connect(S.side || S.out);
    src.start(at + Math.max(0, -this.s), Math.max(0, this.s)); this.src = src; this.gain = g; this.zero = at - this.s;
  }
  halt() { try { this.src?.stop(); } catch { /* schon zu Ende */ } this.src = null; }
  // Lied-Uhr: läuft gleichmäßig mit der Bildschirmzeit und zieht nur ganz sanft zum Ton nach. Die Ton-Uhr springt in kleinen Stufen,
  // würde man ihr direkt folgen, zitterten die Symbole.
  clock(dt) {
    if (this.app.manual || this.silent || !this.app.sound.c) { this.s += dt; return; }
    const at = this.app.last / 1000, real = this.wall ? clamp(at - this.wall, 0, 0.25) : dt; this.wall = at;
    if (!this.src && this.s < this.length) this.play(); if (!this.src) { this.s += real; return; }
    const c = this.app.sound.c, now = c.currentTime - this.zero - clamp(c.outputLatency || 0, 0, 0.06), err = now - (this.s + real); this.s += real + (Math.abs(err) > 0.15 ? err : clamp(err * 0.03, -0.0015, 0.0015));
  }
  // Klang für Treffer. Er rastet auf dem nächsten Sechzehntel ein und passt zum Akkord, so klingt er immer im Takt.
  chime(k, soft) {
    const S = this.app.sound, c = S.c; if (!c || !this.src) return; const q = this.e / 2, now = c.currentTime - this.zero, at = Math.ceil((now + 0.01) / q) * q, ch = this.def.chords[(Math.floor(at / (this.e * 8)) + 4 - INTRO) & 3], n = ch[0] + ch[1][k % 3] + (soft ? 36 : 48);
    S.tone(440 * 2 ** ((n - 69) / 12), this.zero + at, 0.22, { type: 'triangle', vol: soft ? 0.12 : 0.2 }); if (k === 2) S.tone(440 * 2 ** ((n + 12 - 69) / 12), this.zero + at, 0.3, { type: 'sine', vol: 0.12 });
  }
  // Jedes Symbol hat einen eigenen Schlag in der Musik: hell für Hände, tief für Füße
  accent(n) {
    const S = this.app.sound; if (!S.c || !this.src) return; const at = Math.max(S.c.currentTime, this.zero + n.at * this.e);
    if (n.limb[1] === 'h') { S.hiss(at, 0.09, { vol: 0.34, f: 2300 }); S.tone(520, at, 0.09, { type: 'square', vol: 0.07, to: 260 }); } else { S.tone(150, at, 0.2, { type: 'sine', vol: 0.75, to: 52 }); S.hiss(at, 0.05, { vol: 0.3, f: 700 }); }
  }
  update(dt, playing) {
    const ui = this.app.ui, S = this.app.sound; this.t += dt; this.seen = performance.now(); const t = this.t;
    if (playing && !this.running && (this.buffer || this.silent || this.app.manual)) this.running = true;
    if (this.running && playing) this.clock(dt); else this.wall = 0;
    const s = this.s, e = this.e, b = Math.floor(s / e / 2), frac = s / e / 2 - b; this.pulse = this.running && s > 0 && !this.ended ? Math.exp(-frac * 4.5) : 0;
    if (this.running && !this.ended) {
      while (this.parts.length && this.parts[0][0].at * e - s < this.lead + 0.4) {
        const list = this.parts.shift(); this.pl.forEach((p) => p.take(list, e)); this.accents.push(...list.filter((q) => q.limb && !q.warm && !q.bomb));
        if (!this.parts.length) this.finalAt = list[0].at * e;
      }
      while (this.accents.length && this.accents[0].at * e - s < 0.1) this.accent(this.accents.shift());
      if (this.finalAt && !this.final && s > this.finalAt - 0.2) { this.final = true; ui.banner('Endspurt! ×2'); this.tell('Endspurt! Doppelte Punkte!'); }
      // Karte oben: Einspielen oder die nächste Pose
      const h = this.pl[0].holds[0], warm = s < (INTRO * 8 + 30) * e;
      if (warm) { const w = this.pl.length === 2 ? 'Boxt im Takt!' : 'Box im Takt!'; if (!this.asked && s > 1) { this.asked = true; this.tell(w); } this.tip(ICON.punch, w); } else if (h && h.t - s < 1.9) { const P = POSE[h.pose]; if (!h.told && h.t - s < 1.75) { h.told = true; this.tell(P.word); } if (!h.kept && s > h.t + 0.1) { h.kept = true; this.tell('Halten!'); } this.tip(P.icon, s >= h.t ? 'Halten!' : P.word, s >= h.t ? Math.ceil(clamp((h.end - s) / (h.end - h.t), 0.01, 1) * 24) / 24 : 0); } else this.tip('', '');
      if (s > this.length - 4 * e) { this.ended = 0.001; this.tip('', ''); ui.banner('Geschafft!'); S.play('cheer'); this.tell('Geschafft!'); this.app.jolt(1); this.pl.forEach((p) => this.fx.burst(p.cx, 2.4, 0, 110, [LEFT, GOLD, RIGHT, '#7dff9a', '#ffffff'], 6, 1)); }
    }
    this.pl.forEach((p) => { p.update(dt, t, playing); ui.score(p.i, p.points); if (playing && !this.ended && p.level.update(p.share)) this.fx.burst(p.cx, 2.6, 0, 70, [GOLD, '#7b4dff', RIGHT, '#ffffff'], 5, 0.9); ui.cue(p.i, playing && !p.m.present && !this.ended ? 'lost' : ''); });
    // Beide Arme oben beendet sonst das Spiel. Rund um die Pose „Arme hoch“ und beim Jubeln am Schluss gilt das nicht.
    if (this.ended || this.pl.some((p) => p.holds.some((h) => h.pose === 'up' && s > h.t - 1.5)) || s < this.upTill) this.app.up = 0; this.pl.forEach((p) => p.holds.forEach((h) => { if (h.pose === 'up' && s > h.t) this.upTill = h.end + 1.5; }));
    if (this.ended && playing) { this.ended += dt; if (this.ended > 3) this.done(); }
    const c = $('#clock'), left = Math.max(0, Math.ceil(this.length - Math.max(0, s))); if (c.hidden) c.hidden = false; if (this.sec !== left) { this.sec = left; c.textContent = left; }

    // Boden, Boxen und Scheinwerfer im Takt
    // Die Farben wandern nur einmal je Takt weiter, dazwischen atmet der Boden. Viel Flackern macht die kabellose Übertragung zäh.
    const T = this.tint, P = this.pal, bar = Math.floor(Math.max(0, b) / 4), base = 0.24 + this.pulse * 0.16; for (let z = 0; z < this.nz; z++) for (let x = 0; x < this.nx; x++) { const w = (x + z * 2 + bar) % 4, near = (x * 7 + z * 13 + bar * 5) % 9 === 0; this.floor.setColorAt(z * this.nx + x, T.copy(P[w]).multiplyScalar(near ? base * 1.6 : base * 0.75)); } this.floor.instanceColor.needsUpdate = true;
    this.cones.forEach((m) => { m.position.z = this.pulse * 0.16; m.scale.setScalar(1 + this.pulse * 0.1); }); this.spots.forEach((m) => { m.rotation.z = Math.sin(t * 0.9 + m.userData.i * 1.7) * 0.34; m.rotation.x = 0.12 + Math.sin(t * 0.6 + m.userData.i) * 0.15; m.material.opacity = 0.07 + this.pulse * 0.07; }); if (this.ball) this.ball.rotation.y = t * 0.6;
    this.fx.update(dt); const two = this.pl.length === 2; this.cam.position.set(0, two ? 2.75 : 2.55, two ? 7.7 : 6.7); this.cam.lookAt(0, two ? 1.65 : 1.75, -2);
    const fov = fit(46, this.cam.aspect); if (fov !== this.cam.fov) { this.cam.fov = fov; this.cam.updateProjectionMatrix(); }
  }
  done() {
    if (this.over) return; this.over = true; const l = this.pl.filter((p) => p.delay.list.length >= 3).map((p) => p.delay.v); // Verzögerung für das nächste Lied merken
    if (l.length && !this.app.tracker.keyboard) { this.app.set.beat = { v: Math.round(l.reduce((a, b) => a + b) / l.length * 100) / 100, wireless: this.app.set.wireless }; this.app.apply(); }
  }
  render(r) {
    bend.value.set(0, 0);
    if (!this.warmed) { // Beim ersten Bild alles einmal zeichnen, sonst stockt es, wenn das erste Symbol oder der erste Strahl kommt
      this.warmed = true; const off = []; this.scene.traverse((o) => { if (!o.visible) { off.push(o); o.visible = true; } }); r.render(this.scene, this.cam); off.forEach((o) => { o.visible = false; });
    }
    r.render(this.scene, this.cam);
  }
  result() {
    const P = this.pl, one = P.length === 1, tie = !one && P[0].points === P[1].points, w = !one && P[1].points > P[0].points ? 1 : 0, n = this.n, r = outcome(this.app, 'beat', n, STAGES.length, Math.max(...P.map((p) => p.level.stars)));
    const extra = (p) => `${p.level.stars ? '' : `Noch ${Math.ceil((this.total - p.lost) * GOAL - p.got)} Treffer bis zum Ziel. `}${p.hitsN} Treffer, ${p.perfect}-mal perfekt, längste Serie ${p.best}, ${p.heldN} von ${p.holdsN} Posen gehalten${p.bangs ? `, ${p.bangs}-mal Bumm` : ''}`;
    return { title: one ? r.title : tie ? 'Unentschieden!' : `${this.app.names[w]} gewinnt!`, say: one ? r.say : null, next: r.next, winner: tie ? -1 : w, rows: P.map((p) => ({ i: p.i, value: p.points, level: p.level, stars: p.level.stars, unit: 'Punkte', extra: extra(p) })) };
  }
  dispose() { if (this.lighter && this.app.stage.quality === 1) this.app.stage.set(2); this.gone = true; clearInterval(this.guard); this.halt(); this.card.remove(); dispose(this.scene); }
}
unlockable(BeatGame, Object.values(SONGS).map((s, k) => ({ name: s.title, ...STAGES[k] })), { hints: (id) => (id === 's1' ? BeatGame.how : [STAGES[+id.slice(1) - 1].new, BeatGame.how[2]]) });
