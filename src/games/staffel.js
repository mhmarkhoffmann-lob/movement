// Staffel-Rennen: zwei Teams mit je zwei Kindern. Wer vorne steht, rennt auf der Stelle. Beim Wechsel tauschen beide die Plätze: einer zurück, einer vor.
import { clamp, damp, mix, rng, fuse, shiny } from '../kit.js';
import { Party, PARTYCOL, THREE, G, part, mesh, clay, glow, HEROES } from './party-kit.js';
import { Hero } from '../characters.js';
import { LEG, LEGS, Team, starsFor } from './party-rules.js';

const CH = 40, SEE = 6, GAP = 5.2; // Länge und Zahl der Streckenstücke, Abstand der Bahnen
const COL = ['#ff7a1f', '#ff4fa3'];

export default class RelayGame extends Party {
  static id = 'staffel'; static title = 'Staffel-Rennen'; static song = 'run'; static crew = true; static shared = true; static counts = [4]; static note = 'Zwei gegen zwei';
  static how = [['front', 'Einer aus jedem Team steht vorne'], ['run', 'Vorne: Renn auf der Stelle!'], ['jump', 'Hüpf über die Hürden'], ['home', 'Wechsel: Einer zurück, einer vor']];
  constructor(app) {
    super(app, { sky: 'sky-day', back: { radius: 200, height: 186, y: 65, arc: Math.PI * 1.25 }, fog: ['#c8ecf0', 60, 190], fov: 46 });
    const s = this.scene, r = rng(5);
    // Ein Streckenstück, mehrfach hintereinander gelegt
    const d = [part(G.box, '#7ccf5a', [0, -0.35, -CH / 2], [0, 0, 0], [70, 0.5, CH + 0.4])];
    for (const x of [-GAP / 2, GAP / 2]) { d.push(part(G.box, '#ffffff', [x, -0.1, -CH / 2], [0, 0, 0], [4.3, 0.1, CH + 0.2]), part(G.box, x < 0 ? '#ff9a5a' : '#ff7ab8', [x, -0.07, -CH / 2], [0, 0, 0], [4, 0.1, CH + 0.2])); for (let z = 2; z < CH; z += 5) d.push(part(G.box, '#ffffff', [x, -0.01, -z], [0, 0, 0], [0.18, 0.02, 2])); }
    for (let i = 0; i < 26; i++) { const q = i % 2 ? 1 : -1, x = q * (7 + r() * 22), z = -r() * CH, h = 1.4 + r() * 1.6; if (i % 3) d.push(part(G.cyl, '#8a5a3a', [x, h * 0.3, z], [0, 0, 0], [0.18, h * 0.7, 0.18]), part(G.lowBall, ['#3fae52', '#58c45a', '#2f9a5a'][i % 3], [x, h, z], [0, 0, 0], [h * 0.55, h * 0.6, h * 0.55])); else d.push(...[0, 1, 2].map((k) => part(G.lowBall, ['#ff5d7a', '#ffd23d', '#ffffff'][k], [x + k * 0.5, 0.22, z + (k % 2) * 0.4], [0, 0, 0], 0.17))); }
    for (let k = 0; k < 10; k++) for (const q of [-1, 1]) d.push(part(G.box, PARTYCOL[(k + (q > 0)) % 5], [q * 5.7, 0.35, -k * 4 - 1], [0, 0, 0], [0.24, 0.8, 0.24]));
    const geo = fuse(d); this.road = Array.from({ length: SEE }, () => { const m = new THREE.Mesh(geo, clay); m.receiveShadow = true; m.frustumCulled = false; s.add(m); return m; });
    // Wechselzonen und Ziel
    this.gates = Array.from({ length: LEGS }, (_, k) => { const end = k === LEGS - 1, g = mesh([...[-1, 1].map((q) => part(G.cyl, '#ffffff', [q * 5.3, 3.4, 0], [0, 0, 0], [0.2, 7, 0.2])), part(G.box, end ? '#ffd21f' : '#7b4dff', [0, 6.7, 0], [0, 0, 0], [11, 1, 0.4]), ...Array.from({ length: 12 }, (_, i) => part(G.box, (i + (end ? 0 : 1)) % 2 ? '#ffffff' : '#1c1430', [-4.95 + i * 0.9, 6.7, 0.24], [0, 0, 0], [0.88, end ? 0.9 : 0.12, 0.05])), part(G.box, end ? '#ffffff' : '#c9b6ff', [0, 0.01, 3], [0, 0, 0], [9.6, 0.05, end ? 1 : 6])], clay); g.position.z = -(k + 1) * LEG; s.add(g); return g; });
    this.teams = [new Team([0, 1]), new Team([2, 3])]; this.legs = [0, 0];
    this.teams.forEach((T, k) => {
      T.k = k; T.x = (k ? 1 : -1) * GAP / 2; T.name = `${app.names[k * 2]} & ${app.names[k * 2 + 1]}`; T.y = 0; T.vy = 0; T.trip = 0; T.hops = 0;
      T.h = T.slots.map((i, j) => { const h = new Hero(i); h.root.rotation.y = Math.PI; h.root.position.set(T.x, 0, -j * LEG); s.add(h.root); return h; });
      T.baton = mesh([part(G.cyl, '#ffd21f', [0, 0, 0], [0, 0, 0], [0.07, 0.5, 0.07]), part(G.cyl, COL[k], [0, 0, 0], [0, 0, 0], [0.085, 0.16, 0.085])], shiny); s.add(T.baton);
      // Je Abschnitt zwei Hürden
      T.hurdles = Array.from({ length: LEGS * 2 }, (_, j) => { const g = mesh([part(G.box, '#ffffff', [0, 0.72, 0], [0, 0, 0], [2.6, 0.24, 0.14]), ...[-1, 0, 1].map((q) => part(G.box, COL[k], [q * 0.8, 0.72, 0.03], [0, 0, 0], [0.4, 0.25, 0.14])), ...[-1, 1].map((q) => part(G.box, '#5a4a9a', [q * 1.15, 0.34, 0], [0, 0, 0], [0.12, 0.7, 0.12]))], clay); g.at = Math.floor(j / 2) * LEG + (j % 2 ? 40 : 21); g.position.set(T.x, 0, -g.at); s.add(g); return g; });
    });
    this.camZ = 0; this.limit = 0;
  }
  update(dt, playing) {
    this.t += dt; const t = this.t, ui = this.app.ui, S = this.app.sound, app = this.app;
    this.teams.forEach((T) => {
      if (playing) {
        const e = T.step(dt, t, (i) => this.slot(i).front, (i) => this.pl[i].m.effort), a = T.runner, b = T.mate; this.pl.slice(T.k * 2, T.k * 2 + 2).forEach((p) => { p.jump = p.m.take().some((q) => q.type === 'jump'); });
        if (e?.type === 'go') { ui.pop(a, 'Lauf!', '#ffd21f'); S.play('go'); }
        if (e?.type === 'change') { S.play('warn'); S.say('Wechsel!'); ui.pop(b, 'WECHSEL!', '#ffd21f'); }
        if (e?.type === 'changed') { S.play('turbo'); S.play('cheer'); ui.pop(T.runner, `${e.sec < 2.5 ? 'Blitz-Wechsel' : 'Weiter'}! +${e.pts}`, '#ffd21f'); ui.edge(T.runner, COL[T.k]); app.jolt(0.5); this.fx.burst(T.x, 1.4, -T.d, 50, [COL[T.k], '#ffffff', '#ffd21f'], 7, 1.1); this.fx.ring(T.x, 0.2, -T.d, COL[T.k], 4, true); }
        if (e?.type === 'finish') { S.play('win'); T.place = this.teams.filter((q) => q.done).length; ui.pop(T.runner, T.place === 1 ? 'ERSTE!' : 'IM ZIEL!', '#ffd21f'); app.jolt(1); if (T.place === 1) S.say(`${T.name} ist im Ziel!`); this.fx.burst(T.x, 2, -T.d, 120, PARTYCOL, 9, 1.5); }
        // Hürden: gehüpft gibt Schwung, sonst kippt sie um
        const h = T.hurdles.find((q) => !q.hit && q.at > T.d - 1); const far = h ? h.at - T.d : 99;
        if (T.state === 'run' && this.pl[T.runner].jump && T.y === 0) { T.vy = 6.4; T.y = 0.01; S.play('jump'); T.hopT = t; }
        if (h && far < 0.5) { h.hit = true; if (t - (T.hopT ?? -9) < 0.9 || T.y > 0.3) { T.boost = 1.1; T.points += 20; T.hops++; ui.pop(T.runner, 'Hopp! +20', '#7dffb0'); S.play('pass'); this.fx.ring(T.x, 0.8, -h.at, '#7dffb0', 3); } else { h.fall = 0.01; T.v *= 0.45; T.trip = 0.5; S.play('hit'); this.fx.burst(T.x, 0.7, -h.at, 20, ['#ffffff', COL[T.k]], 4, 0.8); } }
        const on = T.runner, off = T.mate, run = T.state === 'run';
        ui.cue(on, T.done ? '' : T.state === 'start' ? (this.slot(on).front ? '' : 'front') : run ? (this.slot(on).front ? (far < 9 ? 'jump' : this.pl[on].m.effort < 0.12 ? 'run' : '') : 'front') : this.slot(on).front ? 'home' : '');
        ui.cue(off, T.done ? '' : run || T.state === 'start' ? (this.slot(off).front ? 'home' : '') : this.slot(off).front ? '' : 'front');
      }
      // Bild: Läufer vorne auf der Bahn, der Nächste wartet an der Wechselzone
      if (T.y > 0) { T.vy -= 17 * dt; T.y = Math.max(0, T.y + T.vy * dt); } T.trip = Math.max(0, T.trip - dt);
      const run = T.h[T.on], mate = T.h[1 - T.on]; run.root.position.set(damp(run.root.position.x, T.x - 0.3, 5, dt), T.y, -T.d); run.root.rotation.y = Math.PI;
      if (T.done && T.v < 1.2) { run.root.rotation.y = 0; run.cheer(dt, t); } else if (T.y > 0) run.jump(dt, clamp(0.5 - T.vy / 12.8, 0, 1)); else { run.run(dt, T.v); if (T.trip) run.hips.rotation.x = 0.5; }
      const next = T.leg < LEGS - 1; if (next && !T.done) { mate.root.position.set(T.x + 0.9, 0, -(T.leg + 1) * LEG + 1); mate.root.rotation.y = 0.3; if (T.state === 'change') mate.cheer(dt, t); else mate.mimic(dt, this.pl[T.mate].m, t); } else if (T.done) { mate.root.position.set(T.x + 1.4, 0, -T.d); mate.root.rotation.y = 0; mate.cheer(dt, t + 0.3); }
      run.handWorld(1, T.baton.position); T.baton.position.y += 0.1; T.baton.rotation.set(0.6, 0, 0.2);
      T.hurdles.forEach((h) => { if (h.fall) { h.fall = Math.min(1, h.fall + dt * 3); h.rotation.x = -h.fall * 1.5; } });
      if (T.boost > 0 && Math.random() < dt * 40) this.fx.sparks.one(T.x + (Math.random() - 0.5), 0.3 + Math.random(), -T.d + 0.6, 0, 0.4, 3, COL[T.k], 0.3, 0.5, 0);
      T.slots.forEach((i) => ui.score(i, T.points)); 
    });
    const [A, B] = this.teams, lead = Math.max(A.d, B.d), low = Math.min(A.d, B.d); if (playing) { this.team(`Abschnitt ${Math.min(LEGS, Math.max(A.leg, B.leg) + 1)} von ${LEGS}`); if (A.done || B.done) { this.limit += dt; if ((A.done && B.done && this.limit > 2.5) || this.limit > 14) this.over = true; } if (t > 260) this.over = true; }
    // Die Kamera zeigt beide Teams. Liegt eins weit zurück, fährt sie höher und weiter weg.
    const gap = Math.min(26, lead - low), z = -(lead - gap); this.camZ = damp(this.camZ, z, 5, dt); this.wide = damp(this.wide ?? 0, gap / 26, 2, dt);
    this.road.forEach((m, k) => { const base = Math.floor((-this.camZ - 14) / CH); m.position.z = -(base + k) * CH; }); this.sky.position.z = this.camZ; this.light.follow(0, this.camZ - 6);
    this.gates.forEach((g, k) => { g.visible = k === LEGS - 1 || g.position.z < this.camZ + 2 + this.wide * 3; }); // Tore direkt vor der Kamera verdecken sonst die Bahn
    this.look(dt, [0, 4.6 + this.wide * 3.4, this.camZ + 8.4 + this.wide * 3], [0, 1.2, this.camZ - 6 - this.wide * 8]); this.fx.update(dt);
  }
  result() {
    const [A, B] = this.teams; this.teams.forEach((T) => { T.total = Math.round((T.points + (T.d / (LEG * LEGS)) * 300 + (T.place === 1 ? 200 : 0)) / 5) * 5; });
    const w = A.place === 1 ? A : B.place === 1 ? B : A.d >= B.d ? A : B, time = (T) => (T.done ? `${Math.round(T.done)} Sekunden` : `${Math.round((T.d / (LEG * LEGS)) * 100)} % geschafft`);
    return { title: `Team ${w.name} gewinnt!`, say: 'Team gewinnt!', winner: w.slots, rows: this.teams.map((T) => ({ i: T.slots[0], name: T.name, value: T.total, stars: starsFor(T.total, 550, 800), badge: time(T), extra: `${T.best < 99 ? `Schnellster Wechsel ${T.best.toFixed(1).replace('.', ',')} s, ` : ''}${T.hops} Hürden` })) };
  }
}
