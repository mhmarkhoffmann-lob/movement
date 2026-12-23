import { THREE, mesh, part, G, clay, sun, backdrop, bend, damp, clamp, rng } from './kit.js';
import { Hero, HEROES } from './characters.js';
import { Tracker } from './tracker.js';
import { Sound } from './audio.js';
import { UI, ICON } from './ui.js';
import RunGame from './games/run.js';
import BowlingGame from './games/bowling.js';
import BoxingGame from './games/boxing.js';

const $ = (s) => document.querySelector(s);
const GAMES = [RunGame, BowlingGame, BoxingGame];
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('movement.' + k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('movement.' + k, JSON.stringify(v)); } catch { /* privates Fenster */ } },
};

class MenuScene {
  constructor(app) {
    this.app = app; const s = (this.scene = new THREE.Scene());
    s.background = new THREE.Color('#8ed8e6'); s.fog = new THREE.Fog('#cdeee6', 30, 90);
    sun(s, { size: 9 }); backdrop(s, 'assets/sky-day.jpg', { radius: 60, height: 52, y: 10, arc: Math.PI * 1.2 });
    const d = [part(G.ball, '#86d24c', [0, -7.6, 0], [0, 0, 0], [20, 7.6, 7])], r = rng(8);
    for (let i = 0; i < 46; i++) { const x = r() * 22 - 11, z = r() * 4 - 1.2, y = -7.6 + 7.6 * Math.sqrt(Math.max(0, 1 - (x / 20) ** 2 - (z / 7) ** 2)); d.push(part(G.lowBall, ['#ffffff', '#ffd23d', '#ff8ac0'][i % 3], [x, y + 0.05, z], [0, 0, 0], 0.07), part(G.cone, '#5fb53a', [x + 0.2, y + 0.06, z], [0, 0, 0.2], [0.05, 0.24, 0.05])); }
    s.add(mesh(d, clay, false, true));
    this.cam = new THREE.PerspectiveCamera(32, 1.78, 0.1, 200);
    this.h = [0, 1].map((i) => { const h = new Hero(i); s.add(h.root); return h; });
  }
  update(dt, t) {
    this.h.forEach((h, i) => {
      const m = this.app.tracker.players[i], on = i < this.app.count; h.root.visible = on; if (!on) return;
      const x = this.app.count === 1 ? 0 : i ? 1.5 : -1.5, want = m.present ? clamp((m.camX - 0.5) * 9, -3.8, 3.8) : x;
      h.root.position.x = damp(h.root.position.x, want, 9, dt); h.root.position.y = -0.0095 * h.root.position.x ** 2;
      if (m.present) h.mimic(dt, m, t); else { h.run(dt, 0); }
    });
    this.cam.position.set(0, 2.2, 10.2); this.cam.lookAt(0, 2.25, 0);
  }
  render(r) { bend.value.set(0, 0); r.render(this.scene, this.cam); }
}

class App {
  constructor() {
    const s = store.get('settings', {});
    this.set = { count: 2, easy: 1, wireless: 1, music: true, voice: true, names: ['Fuchs', 'Drache'], cam: '', ...s };
    this.tracker = new Tracker(); this.sound = new Sound(); this.ui = new UI(this);
    this.r = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.setScissorTest(true);
    this.scale = 1; this.slow = 0; this.state = 'start'; this.t = 0; this.dwell = new Map();
    this.menu = new MenuScene(this); this.apply();
    addEventListener('resize', () => this.resize()); this.resize();
    this.bind(); this.last = performance.now();
    const loop = (n) => { requestAnimationFrame(loop); if (!this.manual) this.frame(n); };
    requestAnimationFrame(loop);
  }
  get count() { return this.round ?? this.set.count; }
  get easy() { return !!this.set.easy; }
  get lag() { return this.set.wireless ? 0.25 : 0; }
  get names() { return this.set.names.map((n, i) => n || HEROES[i].name); }

  apply() {
    this.tracker.setEasy(this.easy); this.sound.music = this.set.music; this.sound.voice = this.set.voice;
    if (this.tracker.count !== this.count) this.tracker.setCount(this.count);
    store.set('settings', this.set);
    document.querySelectorAll('.seg').forEach((g) => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.value === +this.set[g.dataset.key])));
    document.querySelectorAll('[type=checkbox][data-key]').forEach((c) => { c.checked = this.set[c.dataset.key]; });
    [0, 1].forEach((i) => { const n = $('#n' + i); if (document.activeElement !== n) n.value = this.set.names[i]; });
  }
  resize() {
    const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio, Math.sqrt((1920 * 1080) / (w * h))) * this.scale;
    this.r.setPixelRatio(k); this.r.setSize(w, h, false); this.w = w; this.h = h;
  }

  bind() {
    $('#go').onclick = () => this.begin();
    $('#keys').onclick = () => { this.tracker.keyboard = true; this.enter(); };
    const dlg = $('#settings');
    $('#gear').onclick = () => this.openSettings();
    dlg.addEventListener('close', () => { $('#preview').srcObject = null; this.apply(); if (this.state === 'menu') this.showMenu(); });
    document.querySelectorAll('.seg button').forEach((b) => { b.onclick = () => { this.set[b.parentNode.dataset.key] = +b.value; this.apply(); }; });
    document.querySelectorAll('[type=checkbox][data-key]').forEach((c) => { c.onchange = () => { this.set[c.dataset.key] = c.checked; this.apply(); }; });
    [0, 1].forEach((i) => { $('#n' + i).oninput = (e) => { this.set.names[i] = e.target.value.trim(); store.set('settings', this.set); }; });
    $('#cam').onchange = async (e) => { try { await this.tracker.openCamera(e.target.value); this.set.cam = e.target.value; store.set('settings', this.set); } catch (x) { console.warn(x); } this.fillCameras(); };
    navigator.mediaDevices?.addEventListener('devicechange', () => dlg.open && this.fillCameras());
    addEventListener('keydown', (e) => {
      if (dlg.open || e.target.tagName === 'INPUT') return;
      if (e.code === 'KeyD' && !this.tracker.keyboard || e.code === 'KeyX') { const v = $('#debug').hidden; $('#debug').hidden = $('#stats').hidden = !v; }
      if (e.code === 'KeyF') this.fullscreen();
      if (e.code === 'KeyM') { this.set.music = !this.set.music; this.apply(); }
      if (e.code === 'Escape' && this.game) this.showMenu();
      if (this.state === 'menu' && /^Digit[123]$/.test(e.code)) this.choose(GAMES[+e.code.at(-1) - 1]);
    });
    $('#posters').innerHTML = GAMES.map((g) => `<button class="poster" data-id="${g.id}"><img src="assets/${g.id}.jpg" alt=""><h3>${g.title}</h3><small></small></button>`).join('');
    document.querySelectorAll('.poster').forEach((b, i) => { b.onclick = () => this.choose(GAMES[i]); b.pick = b.onclick; });
    $('#again').innerHTML = '<button class="big" id="menuB">Anderes Spiel</button><button class="big" id="againB">Nochmal!</button>';
    $('#menuB').onclick = $('#menuB').pick = () => this.showMenu(); $('#againB').onclick = $('#againB').pick = () => this.choose(this.kind);
  }

  async begin() {
    const b = $('#go'), msg = $('#msg'); b.disabled = true; this.sound.start(); this.fullscreen();
    try {
      msg.textContent = 'Bitte erlaube oben im Browser den Zugriff auf die Kamera.';
      await this.tracker.openCamera(this.set.cam);
      msg.textContent = 'Die Bewegungserkennung lädt.';
      await this.tracker.loadModel(); this.enter();
    } catch (e) {
      console.error(e); b.disabled = false; b.textContent = 'Nochmal versuchen';
      msg.textContent = { NotAllowedError: 'Die Kamera ist gesperrt. Klick links in der Adresszeile auf das Symbol und erlaube sie. Prüf auch Systemeinstellungen, Datenschutz, Kamera.', NotFoundError: 'Der Browser findet keine Kamera. Ist der Mac aufgeklappt?', NotReadableError: 'Ein anderes Programm nutzt gerade die Kamera. Beende es, zum Beispiel FaceTime oder Zoom.' }[e.name] || `Das hat nicht geklappt: ${e.message}`;
    }
  }
  fullscreen() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().catch(() => {}); }
  async enter() {
    this.sound.start(); $('#start').remove(); $('#gear').hidden = false;
    try { this.lock = await navigator.wakeLock?.request('screen'); } catch { /* egal */ }
    document.addEventListener('visibilitychange', async () => { if (!document.hidden) try { this.lock = await navigator.wakeLock?.request('screen'); } catch { /* egal */ } });
    this.showMenu();
  }
  async fillCameras() {
    const c = await this.tracker.cameras();
    $('#cam').replaceChildren(...c.map((d, i) => new Option(d.label || `Kamera ${i + 1}`, d.deviceId, false, d.deviceId === this.tracker.deviceId)));
    $('#preview').srcObject = this.tracker.stream || null; $('#preview').play().catch(() => {});
  }
  openSettings() { if (this.game) this.showMenu(); $('#settings').showModal(); if (!this.tracker.keyboard) this.fillCameras(); }

  go(state) { this.state = state; this.st = 0; this.dwell.clear(); $('#menu').hidden = state !== 'menu'; $('#ready').hidden = state !== 'ready'; $('#result').hidden = state !== 'result'; $('#hud').hidden = !(state === 'play' || state === 'pause'); $('#gear').hidden = state !== 'menu'; $('#again').querySelectorAll('.on').forEach((e) => e.classList.remove('on')); }
  end() { if (this.game) { this.game.dispose(); this.game = null; } }

  showMenu() {
    this.end(); if (this.round) { this.round = undefined; this.tracker.setCount(this.count); }
    this.go('menu'); this.sound.song('menu');
    document.querySelectorAll('.poster').forEach((p) => { const s = store.get('scores.' + p.dataset.id, [])[0]; p.querySelector('small').textContent = s ? `Rekord: ${s.name}, ${s.value}` : 'Noch kein Rekord'; });
  }
  async choose(K) {
    if (this.busy) return; this.busy = true;
    this.sound.play('select'); this.kind = K; await K.load?.(); this.end();
    this.game = new K(this); this.ui.begin(K.id); if (K.id === 'boxing') this.ui.boss(this.game.b.name, 1); if (K.id === 'bowling') this.game.lanes.forEach((l) => this.ui.frames(l.i, 1, 5));
    this.sound.song(K.song); this.go('ready'); this.cd = 0; this.ok = 0; this.alone = 0;
    $('#ready h2').textContent = K.title; $('#how').innerHTML = K.how.map(([i, t]) => `<li>${ICON[i]}${t}</li>`).join(''); $('#how').hidden = false; $('#count').textContent = '';
    this.busy = false;
  }

  ready(dt) {
    const P = this.tracker.players.slice(0, this.count), miss = P.map((p, i) => (p.present ? -1 : i)).filter((i) => i >= 0);
    const who = $('#who');
    if (this.cd > 0) {
      const a = Math.ceil(this.cd); this.cd -= dt; const b = Math.ceil(this.cd);
      if (a !== b) { $('#count').textContent = b > 0 ? b : ''; this.sound.play(b > 0 ? 'tick' : 'go'); if (b > 0) this.sound.say(['', 'Eins', 'Zwei', 'Drei'][b]); }
      if (this.cd <= 0) { P.forEach((p) => p.take()); this.go('play'); this.ui.banner('Los!'); this.sound.say('Los!'); }
      return;
    }
    if (miss.length) {
      this.ok = 0; this.alone += dt;
      who.textContent = miss.length === 2 || this.count === 1 ? 'Stellt euch vor die Kamera, am besten zwei große Schritte weg.' : `${this.names[miss[0]]} fehlt noch. Stellt euch nebeneinander.`;
      if (this.count === 2 && miss.length === 1 && this.alone > 14) { this.round = 1; this.tracker.setCount(1); this.choose(this.kind); }
    } else { this.ok += dt; who.textContent = 'Super, bleibt so stehen!'; if (this.ok > 1 && this.st > (this.quick ? 1 : 4.5)) { $('#how').hidden = true; who.textContent = 'Kurz still stehen.'; this.cd = 3.999; $('#count').textContent = ''; P.forEach((p) => p.calibrate(3)); this.quick = true; } }
  }

  finish() {
    const r = this.game.result(), id = this.kind.id, date = Date.now();
    const list = [...store.get('scores.' + id, []), ...r.rows.map((x) => ({ name: this.names[x.i], value: x.value, date, i: x.i }))].sort((a, b) => b.value - a.value).slice(0, 5);
    store.set('scores.' + id, list);
    $('#result h2').textContent = r.title;
    const esc = (s) => { const e = document.createElement('i'); e.textContent = s; return e.innerHTML; };
    $('#rows').innerHTML = r.rows.map((x) => `<div class="row ${x.i === r.winner ? 'win' : ''}" style="--c:${HEROES[x.i].color}">${esc(this.names[x.i])}<div class="score">${x.value}</div>${x.extra}</div>`).join('');
    $('#scores').innerHTML = '<li>Bestenliste</li>' + list.map((s, i) => `<li class="${s.date === date ? 'new' : ''}">${i + 1}. ${esc(s.name)}<b>${s.value}</b></li>`).join('');
    this.go('result'); this.sound.play('win'); this.sound.say(list[0].date === date ? `${r.title} Neuer Rekord!` : r.title);
  }

  // Hand über ein Feld halten wählt es aus.
  hands(dt, targets) {
    const boxes = targets.map((e) => [e, e.getBoundingClientRect()]), seen = new Set();
    this.tracker.players.forEach((p, i) => ['l', 'r'].forEach((s, h) => {
      const c = this.ui.cur[i * 2 + h], r = p.hand[s].rel, on = i < this.count && p.present && !this.tracker.keyboard && r.y < (c.hidden ? -0.05 : 0.15);
      c.hidden = !on; if (!on) return;
      const x = clamp((p.camX - 0.5) / 0.62 + 0.5 + r.x * 0.17, 0.03, 0.97) * this.w, y = clamp(0.6 + r.y * 0.4, 0.06, 0.95) * this.h;
      c.x = damp(c.x ?? x, x, 16, dt); c.y = damp(c.y ?? y, y, 16, dt); c.style.transform = `translate(${c.x}px,${c.y}px)`;
      const hit = boxes.find(([, b]) => c.x > b.left && c.x < b.right && c.y > b.top && c.y < b.bottom)?.[0]; c.style.setProperty('--k', 0);
      if (hit) { seen.add(hit); c.on = hit; } else c.on = null;
    }));
    for (const e of targets) {
      const k = seen.has(e) && this.st > 1 ? (this.dwell.get(e) || 0) + dt / 1.3 : Math.max(0, (this.dwell.get(e) || 0) - dt * 2);
      this.dwell.set(e, k); e.classList.toggle('on', seen.has(e));
      this.ui.cur.forEach((c) => { if (c.on === e && !c.hidden) c.style.setProperty('--k', Math.min(1, k)); });
      if (k >= 1) { this.dwell.clear(); e.classList.remove('on'); e.pick(); return; }
    }
  }

  frame(now) {
    const raw = (now - this.last) / 1000; this.last = now; const dt = clamp(raw, 0.001, 0.05); this.t += dt; this.st = (this.st || 0) + dt;
    this.tracker.tick(now);
    if (this.state === 'start') { this.draw(this.menu, dt); return; }
    const P = this.tracker.players.slice(0, this.count);
    if (this.state === 'menu') {
      this.menu.update(dt, this.t); this.draw(this.menu, dt); if (!$('#settings').open) this.hands(dt, [...document.querySelectorAll('.poster')]);
      const h = this.tracker.keyboard ? 'Mit 1, 2 oder 3 ein Spiel wählen' : this.tracker.stats.light < 0.16 ? 'Es ist zu dunkel. Macht bitte mehr Licht an.' : !P.some((p) => p.present) ? 'Stellt euch vor die Kamera' : P.some((p) => p.present && p.S > 0.42) ? 'Geht einen Schritt zurück' : 'Hand heben und auf ein Spiel halten';
      if ($('#hint').textContent !== h) $('#hint').textContent = h;
    } else {
      if (this.state === 'ready') this.ready(dt);
      if (this.state === 'play') { this.gone = P.some((p) => p.present) ? 0 : (this.gone || 0) + dt; if (this.gone > 2.5) this.go('pause'); }
      if (this.state === 'pause') { this.ui.banner('Pause'); $('#banner').classList.remove('go'); if (P.some((p) => p.present)) { this.back = (this.back || 0) + dt; if (this.back > 0.8) { this.back = 0; this.gone = 0; this.go('play'); this.ui.banner('Weiter!'); } } }
      if (this.state !== 'pause' && this.game) { this.game.update(this.state === 'result' ? dt : dt, this.state === 'play'); if (this.state === 'play' && this.game.over) this.finish(); }
      if (this.game) this.draw(this.game, dt);
      if (this.state === 'result') this.hands(dt, [$('#menuB'), $('#againB')]);
    }
    if (this.state !== 'menu' && this.state !== 'result') this.ui.cur.forEach((c) => { c.hidden = true; });
    this.mirror(); if (!$('#debug').hidden) this.debug();
    // Wird das Bild zäh, sinkt die Auflösung ein Stück.
    if (!document.hidden && raw < 0.3) { this.avg = damp(this.avg ?? raw, raw, 1, dt); this.slow = this.avg > 0.024 ? this.slow + dt : 0; if (this.slow > 3 && this.scale > 0.55) { this.scale -= 0.12; this.slow = 0; this.resize(); } }
  }
  draw(g) {
    const v = g.views || [g], n = v.length;
    v.forEach((q, i) => { const w = this.w / n; this.r.setViewport(i * w, 0, w, this.h); this.r.setScissor(i * w, 0, w, this.h); q.cam.aspect = w / this.h; q.cam.updateProjectionMatrix(); q.render(this.r); });
  }

  // Kleines Spiegelbild in Menü und Vorbereitung, damit sich die Kinder einrichten können
  mirror() {
    const c = $('#mirror'), v = this.tracker.video, on = (this.state === 'menu' || this.state === 'ready' || this.state === 'pause') && v.readyState >= 2 && !this.tracker.keyboard; c.hidden = !on; if (!on) return;
    const w = 320, h = Math.round((w * v.videoHeight) / v.videoWidth); if (c.height !== h || c.width !== w) { c.width = w; c.height = h; }
    this.skeleton(c, w, h, 4);
  }
  skeleton(c, w, h, lw) {
    const g = c.getContext('2d'); g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(this.tracker.video, 0, 0, w, h); g.lineCap = 'round'; g.lineWidth = lw;
    this.tracker.raw.forEach((l, j) => { const i = this.tracker.owner?.indexOf(j) ?? -1; g.strokeStyle = i < 0 ? '#ffffff88' : HEROES[i].color; for (const [a, b] of [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [0, 11], [0, 12]]) { if (Math.min(l[a].visibility ?? 1, l[b].visibility ?? 1) < 0.3) continue; g.beginPath(); g.moveTo(l[a].x * w, l[a].y * h); g.lineTo(l[b].x * w, l[b].y * h); g.stroke(); } });
    g.restore();
  }
  debug() {
    const c = $('#debug'), v = this.tracker.video, s = this.tracker.stats; if (v.readyState >= 2) { c.width = 960; c.height = Math.round((960 * v.videoHeight) / v.videoWidth); this.skeleton(c, c.width, c.height, 8); c.style.objectFit = 'contain'; }
    const f = (x) => (x ?? 0).toFixed(2);
    $('#stats').textContent = `Kamera ${s.fps}/s, Erkennung ${s.ms.toFixed(0)} ms (${s.delegate}, ${s.mode})\nBild ${(1 / (this.avg || 1)).toFixed(0)}/s, Auflösung ${Math.round(this.scale * 100)} %, Licht ${f(s.light)}\n` + this.tracker.players.slice(0, this.count).map((p, i) => `\n${this.names[i]}: ${p.present ? 'da' : 'weg'}, Beine ${p.legsVisible ? 'sichtbar' : 'nicht sichtbar'}\nTempo ${f(p.effort)}  Schritte/s ${f(p.cadence)}\nHöhe ${f(p.lift)}  Seite ${f(p.offset)} (${p.lane})  Ducken ${p.duck ? 'ja' : 'nein'}\nFaust ${f(p.hand.l.speed)} / ${f(p.hand.r.speed)}  Schwung ${f(p.hand.l.peak)} / ${f(p.hand.r.peak)}`).join('\n');
  }
}
window.app = new App();
