// Farbalarm: Eine Farbe leuchtet auf. Wer auf diesem Platz steht, rennt nach vorne und trifft den Buzzer. Alle anderen bleiben hinten.
import { clamp, damp, mix, rng } from '../kit.js';
import { Party, PARTYCOL, THREE, G, part, mesh, clay, glow, HEROES, disc, face, prop, staged } from './party-kit.js';
import { FRONT } from '../crew.js';
import { alarms, extra, limit, most, shuffle, speedPoints } from './party-rules.js';
import { ALARM, reach } from './party-levels.js';

const RIDDLE = ['Wer hat einen buschigen Schwanz?', 'Wer hat Flügel?', 'Wer hat lange Ohren?', 'Wer hat einen Rüssel?'];
const NOBODY = [['Gelb', '#ffe14a'], ['Lila', '#a45cff'], ['Weiß', '#ffffff']];
const BACK = -5.6, HIT = 1.5; // hier stehen die Figuren, hier die Buzzer

class FarbalarmGame extends Party {
  static id = 'farbalarm'; static title = 'Farbalarm'; static song = 'gulls'; static crew = true; static shared = true; static counts = [2, 3, 4]; static note = 'Wer ist dran? Nach vorne!';
  static how = [['front', 'Deine Farbe? Renn nach vorne!'], ['home', 'Danach zurück auf deinen Platz'], ['still', 'Andere Farbe? Bleib stehen!']];
  constructor(app, variant) {
    super(app, variant, { back: { radius: 40, height: 40, y: 7.5, arc: Math.PI * 1.2 }, near: 26, far: 70 });
    const n = this.n, w = this.w, gap = n === 4 ? 2.5 : 3; this.r = rng(Date.now()); this.list = alarms(n, this.r, this.L.plan); this.k = -1; this.state = 'wait'; this.wait = 1.2; this.st = 0; this.hits = 0; this.nag = 0;
    const top = most(this.list, n), g = this.L.goal; this.fine = [g, g + (0.88 - g) * 0.45, g + (0.88 - g) * 0.9].map((k) => Math.round((k * top) / 10) * 10);
    const floor = [part(G.box, w.floor, [0, -0.3, -1], [0, 0, 0], [40, 0.5, 22])]; for (let i = 0; i < 14; i++) floor.push(...prop(w, (i % 2 ? 1 : -1) * (8 + this.r() * 5), -10.5 + this.r() * 8, 1.5 + this.r() * 1.8, i, this.r));
    this.pl.forEach((p) => {
      p.x = (p.i - (n - 1) / 2) * gap; p.fast = 99; p.wins = 0; p.bump = 0; p.hop = 0; const c = HEROES[p.i].color;
      floor.push(part(G.box, c, [p.x, -0.04, -1.9], [0, 0, 0], [1.5, 0.06, 6.6]), part(G.box, '#ffffff', [p.x, -0.055, -1.9], [0, 0, 0], [1.72, 0.05, 6.8]), ...disc(c, p.x, BACK), ...[0, 1, 2].map((k) => part(G.cone, '#ffffff', [p.x, -0.01, -3.6 + k * 1.5], [Math.PI / 2, 0, 0], [0.34, 0.5, 0.03])));
      p.h = this.hero(p.i, p.x, BACK, 1.1); p.near = 0;
      // Buzzer: Sockel und leuchtende Kuppel
      const b = new THREE.Group(); b.position.set(p.x, 0, HIT); b.add(mesh([part(G.cyl, '#f4f0ff', [0, 0.16, 0], [0, 0, 0], [0.78, 0.36, 0.78]), part(G.cyl, HEROES[p.i].dark, [0, 0.36, 0], [0, 0, 0], [0.66, 0.1, 0.66])], clay, true, true)); p.b = b;
      p.off = mesh([part(G.ball, c, [0, 0.4, 0], [0, 0, 0], [0.56, 0.36, 0.56])], clay); p.on = mesh([part(G.ball, c, [0, 0.4, 0], [0, 0, 0], [0.58, 0.38, 0.58])], glow, false); p.on.visible = false; b.add(p.off, p.on); this.scene.add(b);
    });
    this.scene.add(mesh(floor, clay, false, true));
    // Große Ampel über der Bühne
    this.lamps = Array.from({ length: 13 }, (_, k) => { const a = (k / 12) * Math.PI, m = new THREE.Mesh(G.ball, new THREE.MeshBasicMaterial({ color: '#4a3a78' })); m.position.set(Math.cos(a) * 7.6, 0.6 + Math.sin(a) * 5.4, -8.4); m.scale.setScalar(0.42); this.scene.add(m); return m; });
    this.scene.add(mesh([part(new THREE.TorusGeometry(7.6, 0.2, 8, 40, Math.PI), '#ffffff', [0, 0.6, -8.7], [0, 0, 0], [1, 0.71, 1])], clay, false));
    this.pl.forEach((p) => face(app, p.i)); this.color = new THREE.Color('#4a3a78'); this.cols = ['#4a3a78'];
  }
  get alarm() { return this.list[this.k]; }
  fire() {
    this.k++; if (this.k >= this.list.length) { this.over = true; return; }
    const a = this.alarm, S = this.app.sound, names = this.app.names, ui = this.app.ui, kind = a.kind, col = (i) => HEROES[i].color, word = (i) => `${HEROES[i].word}!`; this.state = 'call'; this.st = 0; this.left = new Set(a.who); this.limit = limit(this.k, this.list.length, this.app.easy, this.lv) + extra(kind) + this.app.lag; this.wrong = new Set(); this.early = new Set(); this.fair = extra(kind);
    this.pl.forEach((p) => { p.lit = ['solo', 'duo', 'all'].includes(kind) && a.who.includes(p.i); });
    S.play('warn'); this.app.jolt(0.35); this.cols = a.who.map(col);
    if (kind === 'fake') { const [w, c] = NOBODY[Math.floor(this.r() * 3)]; this.cols = [c]; this.limit = 2.6; ui.call(`${w.toUpperCase()}!`, c); S.say(`${w}!`); return; }
    if (kind === 'all') { ui.call('ALLE!', '#ffd21f', a.who.map((i) => face(this.app, i)), 'Alle nach vorne!'); S.say('Alle nach vorne!'); return; }
    if (kind === 'riddle') { this.cols = ['#ffffff']; ui.call(RIDDLE[a.who[0]], '#ffffff'); this.small(); S.say(RIDDLE[a.who[0]]); return; }
    if (kind === 'order') { S.say('Der Reihe nach!'); this.turn(); return; }
    if (kind === 'not') { this.cols = [col(a.not)]; ui.call(`ALLE AUSSER ${HEROES[a.not].word.toUpperCase()}!`, col(a.not), [face(this.app, a.not)], `${names[a.not]} bleibt stehen`); this.small(); S.say(`Alle außer ${word(a.not)}`); return; }
    if (kind === 'memo') { this.state = 'memo'; this.hold = 1.9; this.show(a.who, 'Merken! Noch nicht rennen'); S.say(a.who.map(word).join(' ')); return; }
    // Das Wort stimmt, gemalt ist es in einer falschen Farbe
    if (kind === 'word') { const c = shuffle(HEROES.slice(0, this.n).map((h, i) => i).filter((i) => i !== a.who[0]), this.r)[0]; this.cols = [col(c)]; ui.call(HEROES[a.who[0]].word.toUpperCase(), col(c), [], 'Das Wort zählt'); S.say(word(a.who[0])); return; }
    if (kind === 'hear' && this.app.set.voice) { this.cols = ['#5a4a98']; ui.call('?', '#ffffff', [], 'Hör zu!'); S.say(word(a.who[0])); return; }
    this.show(a.who); S.say(a.who.map(word).join(' '));
  }
  small() { document.querySelector('#call').style.fontSize = 'calc(var(--u) * 5.4)'; }
  show(who, text) { this.app.ui.call(`${who.map((i) => HEROES[i].word.toUpperCase()).join(' + ')}!`, HEROES[who[0]].color, who.map((i) => face(this.app, i)), text || who.map((i) => this.app.names[i]).join(' und ')); }
  // Der Reihe nach: Der Erste leuchtet, die anderen sehen klein, wer danach kommt
  turn() { const l = this.alarm.who.filter((i) => this.left.has(i)); this.pl.forEach((p) => { p.lit = p.i === l[0]; }); this.cols = [HEROES[l[0]].color]; this.st = 0; this.app.ui.call(`${HEROES[l[0]].word.toUpperCase()}!`, HEROES[l[0]].color, l.map((i) => face(this.app, i)), l[1] !== undefined ? `Danach ${this.app.names[l[1]]}` : 'Der Letzte!'); }
  may(i) { return this.left.has(i) && (this.alarm.kind !== 'order' || this.alarm.who.find((q) => this.left.has(q)) === i); }
  hit(i) {
    const p = this.pl[i], a = this.alarm, easy = a.kind === 'solo' || a.kind === 'duo' || a.kind === 'all', sec = Math.max(0.3, this.st - this.app.lag - this.fair), pts = speedPoints(sec) + (easy ? 0 : 20); this.left.delete(i); p.lit = false; p.bump = 1; p.wins++; if (easy) p.fast = Math.min(p.fast, sec); this.hits++;
    this.add(i, pts, `${sec < 1.5 ? 'BLITZSCHNELL' : sec < 2.4 ? 'Super' : 'Geschafft'}! +${pts}`, sec < 1.5 ? '#ffd21f' : '#ffffff');
    const c = HEROES[i].color; this.app.sound.play('punch', 1); this.app.sound.play('level'); this.app.jolt(0.9); this.shake = 0.7; this.app.stop(0.05); this.app.ui.edge(i, c);
    this.fx.flash(p.x, 0.9, HIT + 0.4, '#ffffff', 2.6, 0.3); this.fx.ring(p.x, 0.3, HIT, c, 5, true, 0.8); this.fx.burst(p.x, 0.8, HIT, 70, [c, '#ffffff', '#ffd21f'], 8, 1.3);
    if (!this.left.size) this.done(true); else if (a.kind === 'order') { this.app.sound.say(`${HEROES[a.who.find((q) => this.left.has(q))].word}!`); this.turn(); }
  }
  // Stand jemand nur auf der falschen Farbe vorne, weil sich zwei beim Rennen verdeckt haben? Dann zählt es für den Gerufenen.
  whose(i) { if (this.may(i)) return i; for (const c of this.left) if (this.may(c)) if (Math.abs(c - i) === 1 && !this.crew.here(c, 0.3)) return c; return -1; }
  // Zu früh vorne: erst zurück auf den Platz, dann zählt es wieder
  soon(i) { this.early.add(i); this.add(i, -10, 'Zu früh! −10', '#ff3d6e'); this.app.sound.play('squeak', 0); }
  done(ok) {
    const a = this.alarm; this.state = 'wait'; this.wait = 0.9 + this.r() * (1.7 - this.lv * 0.09); this.st = 0; this.nag = 0; this.app.ui.call(''); document.querySelector('#call').style.fontSize = ''; this.pl.forEach((p) => { p.lit = false; });
    if (a.kind === 'fake') { this.pl.forEach((p) => { if (!this.wrong.has(p.i)) this.add(p.i, 20, 'Aufgepasst! +20', '#7dffb0'); }); this.app.sound.play('sparkle'); }
    else if (a.kind === 'all' && ok) { this.pl.forEach((p) => this.add(p.i, 50, 'ALLE DA! +50', '#ffd21f')); this.app.sound.play('cheer'); this.app.slowmo(0.4, 0.6); this.wait = 1.8; }
    else if (!ok) { this.app.sound.play('squeak', 0); for (const i of this.left) this.app.ui.pop(i, 'Zu spät!', '#cfc9e0'); }
  }
  update(dt, playing) {
    this.t += dt; const ui = this.app.ui, t = this.t; this.st += dt;
    if (playing && !this.over) {
      this.team(`Alarm ${Math.max(1, this.k + 1)} von ${this.list.length}`);
      this.aim(reach(this.mean(), this.fine));
      if (this.state === 'memo') {
        this.hold -= dt; if (this.st > 1.9 && !this.hid) { this.hid = true; this.hold = 0.8 + this.r() * 1.6; this.app.ui.call('…', '#ffffff', [], 'Gleich geht es los'); this.cols = ['#5a4a98']; }
        this.pl.forEach((p) => { if (this.slot(p.i).front && !this.early.has(p.i)) this.soon(p.i); });
        if (this.hid && this.hold <= 0) { this.hid = false; this.state = 'call'; this.st = 0; this.cols = ['#7dff9a']; this.app.ui.call('LOS!', '#7dff9a'); this.app.sound.say('Los!'); this.app.sound.play('go'); this.app.jolt(0.4); }
      } else if (this.state === 'call') {
        for (const i of [...this.early]) if (this.crew.back(i)) this.early.delete(i);
        this.pl.forEach((p) => {
          const s = this.slot(p.i); if (this.state !== 'call' || !s.front || this.st < 0.25 || this.early.has(p.i)) return; const i = this.whose(p.i);
          if (i >= 0) { if (i !== p.i) this.wrong.add(p.i); this.hit(i); } else if (this.left.has(p.i)) this.soon(p.i); else if (this.state === 'call' && !this.wrong.has(p.i) && !this.alarm.who.includes(p.i)) { this.wrong.add(p.i); this.add(p.i, -20, 'Hoppla! −20', '#ff3d6e'); this.app.sound.play('peng'); this.pl[p.i].hop = -1; }
        });
        if (this.state === 'call' && this.st > this.limit) this.done(false);
      } else {
        const out = this.pl.filter((p) => this.crew.here(p.i, 1.2) && !this.crew.back(p.i)); this.pl.forEach((p) => ui.cue(p.i, out.includes(p) && this.st > 0.9 ? 'home' : ''));
        if (out.length && this.nag < 7) { this.nag += dt; this.wait = Math.max(this.wait, 0.7); } else { this.wait -= dt; if (this.wait <= 0) { this.pl.forEach((p) => ui.cue(p.i, '')); this.fire(); } }
      }
    }
    // Figuren laufen so weit nach vorne wie die Kinder
    this.pl.forEach((p) => {
      const s = this.crew && this.slot(p.i), k = clamp(((s?.near ?? 1) - 1.05) / (FRONT - 1.05), 0, 1), was = p.near; p.near = damp(p.near, k, 14, dt); const v = Math.abs(p.near - was) / dt; p.bump = Math.max(0, p.bump - dt * 1.6);
      const r = p.h.root; r.position.z = mix(BACK, HIT - 0.75, p.near); r.position.x = p.x; r.position.y = 0.12 + p.bump * Math.sin(p.bump * Math.PI) * 1.4; r.rotation.y = damp(r.rotation.y, p.near < was - 0.004 ? Math.PI : 0, 9, dt);
      if (p.bump > 0.05) p.h.cheer(dt, t); else if (v > 0.35) p.h.run(dt, 3 + v * 4); else p.h.mimic(dt, p.m, t);
      p.on.visible = !!p.lit && (this.state === 'call') && Math.sin(t * 16) > -0.4; p.off.visible = !p.on.visible; p.b.scale.set(1 + (p.lit ? Math.sin(t * 12) * 0.07 : 0), p.bump > 0.6 ? 0.55 : 1 + (p.lit ? 0.12 : 0), 1 + (p.lit ? Math.sin(t * 12) * 0.07 : 0));
    });
    const live = this.state === 'call'; this.lamps.forEach((m, k) => { const c = live ? this.cols[(k + Math.floor(t * 9)) % this.cols.length] : PARTYCOL[(k + Math.floor(t * 2)) % 6]; this.color.set(c); m.material.color.lerp(this.color.multiplyScalar(live ? ((k + Math.floor(t * 12)) % 3 ? 1.5 : 0.6) : 0.35), 1 - Math.exp(-18 * dt)); });
    this.fx.update(dt); this.look(dt, [Math.sin(t * 0.3) * 0.4, 4.1, 10.6], [0, 1.15, -2.2]); this.scores();
  }
  result() {
    const win = this.best(), avg = Math.round(this.mean());
    return this.stage({ title: this.stars ? '' : 'Fast geschafft!', say: this.stars ? 'Geschafft!' : 'Zeit um!', winner: win, rows: this.pl.map((p) => ({ i: p.i, value: p.points, badge: p.fast < 99 ? `${p.fast.toFixed(1).replace('.', ',')} s` : 'Mitgemacht', extra: `${p.wins} Buzzer. Zusammen ${avg} von ${this.fine[Math.min(2, this.stars)]} im Schnitt` })) });
  }
}

export default staged(FarbalarmGame, ALARM);
