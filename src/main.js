import { THREE, mesh, part, G, clay, shiny, glow, Confetti, sun, backdrop, bend, damp, clamp, rng, dispose } from './kit.js';
import { Hero, HEROES, CAST, TEAM } from './characters.js';
import { Tracker } from './tracker.js';
import { Podium } from './podium.js';
import { Stage } from './stage.js';
import { framing } from './motion.js';
import { Sound } from './audio.js';
import { UI, ICON } from './ui.js';
import RunGame from './games/run.js';
import BowlingGame from './games/bowling.js';
import BoxingGame from './games/boxing.js';
import GullGame from './games/gulls.js';
import GlideGame from './games/glide.js';
import BeatGame from './games/beat.js';
import SkyGame from './games/sky.js';
import KlotzGame from './games/klotz.js';
import { PARTY } from './games/party.js';
import { TINY } from './games/klein.js';

const $ = (s) => document.querySelector(s);
const GAMES = [RunGame, BowlingGame, BoxingGame, GullGame, GlideGame, BeatGame, SkyGame, KlotzGame, PARTY, TINY];
const store = {
  get: (k, d) => { try { return JSON.parse(localStorage.getItem('movement.' + k)) ?? d; } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('movement.' + k, JSON.stringify(v)); } catch { /* privates Fenster */ } },
};

class MenuScene {
  constructor(app) {
    this.app = app; const s = (this.scene = new THREE.Scene());
    s.background = new THREE.Color('#5a4a9a'); s.fog = new THREE.Fog('#e0a0a8', 34, 100);
    this.light = sun(s, { size: 9, sky: '#ffdcef', ground: '#7a9a50', color: '#ffe2b0', power: 2.7, ambient: 1.35 }); backdrop(s, 'assets/sky-show.jpg', { radius: 60, height: 51, y: 10.5, arc: Math.PI * 1.25 });
    const d = [part(G.ball, '#6fbf4c', [0, -7.6, 0], [0, 0, 0], [20, 7.6, 7])], r = rng(8);
    for (let i = 0; i < 110; i++) { const x = r() * 24 - 12, z = r() * 4.4 - 1.6, y = -7.6 + 7.6 * Math.sqrt(Math.max(0, 1 - (x / 20) ** 2 - (z / 7) ** 2)); if (i % 2) d.push(part(G.lowBall, '#ffd23d', [x, y + 0.13, z], [0, 0, 0], 0.045), ...[0, 1, 2, 3, 4].map((k) => part(G.lowBall, ['#ffffff', '#ff9ad0', '#c9a6ff'][i % 3], [x + Math.cos(k * 1.257) * 0.075, y + 0.13 + Math.sin(k * 1.257) * 0.075, z], [0, 0, 0], [0.05, 0.05, 0.03]))); d.push(...[-0.12, 0, 0.12].map((q) => part(G.cone, '#4f9f3a', [x + 0.25 + q, y + 0.08, z], [0, 0, -q * 2], [0.035, 0.3, 0.035]))); }
    s.add(mesh(d, clay, false, true));
    // Ballons schweben vorbei, Glühwürmchen tanzen um die Figuren
    this.balloons = [['#ff5d7a', '#ffd23d', -8.4, 4.6, -7], ['#36c5f0', '#ffffff', 8.8, 5.2, -9], ['#b58bff', '#ffd23d', 3.4, 6.6, -14]].map(([a, b, x, y, z], i) => { const m = mesh([...Array.from({ length: 10 }, (_, k) => part(new THREE.SphereGeometry(1, 6, 14, k * Math.PI / 5, Math.PI / 5), k % 2 ? a : b, [0, 0, 0], [0, 0, 0], [1, 1.15, 1])), part(G.cone, a, [0, -1.12, 0], [Math.PI, 0, 0], [0.42, 0.5, 0.42]), part(G.box, '#9a5a30', [0, -1.75, 0], [0, 0, 0], [0.5, 0.36, 0.5]), ...[-0.2, 0.2].map((q) => part(G.cyl, '#6b3f2a', [q, -1.45, 0], [0, 0, 0], [0.02, 0.4, 0.02]))], shiny, false); m.position.set(x, y, z); m.userData = { x, y, i }; s.add(m); return m; });
    this.fx = new Confetti(s, 60);
    this.cam = new THREE.PerspectiveCamera(32, 1.78, 0.1, 200);
    this.h = [0, 1].map((i) => { const h = new Hero(i); s.add(h.root); return h; });
  }
  update(dt, t) {
    this.balloons.forEach((m) => { const u = m.userData; m.position.set(u.x + Math.sin(t * 0.22 + u.i * 2) * 1.3, u.y + Math.sin(t * 0.7 + u.i) * 0.3, m.position.z); m.rotation.y = t * 0.25 + u.i; m.rotation.z = Math.sin(t * 0.7 + u.i) * 0.05; });
    if (Math.random() < dt * 9) this.fx.sparks.one((Math.random() - 0.5) * 15, 0.2 + Math.random() * 2.6, Math.random() * 3 - 1, (Math.random() - 0.5) * 0.7, 0.35, 0, ['#fff07a', '#ffd21f', '#ffb0e0'][Math.floor(Math.random() * 3)], 0.13, 2.6, -0.1);
    this.fx.update(dt);
    if (this.app.state === 'start') { // Titelbild: Fuchs und Drache winken neben dem Schriftzug
      this.h.forEach((h, i) => { h.root.position.x = 1.15 + i * 2.25; h.root.position.y = -0.0095 * h.root.position.x ** 2; h.root.rotation.y = -0.2; h.cheer(dt, t * 0.75 + i * 0.8); });
      this.cam.position.set(Math.sin(t * 0.25) * 0.4, 1.7, 8.2); this.cam.lookAt(0, 1.75, 0); return;
    }
    this.h.forEach((h, i) => {
      const m = this.app.tracker.players[i], on = i < this.app.count; h.root.visible = on; if (!on) return;
      const x = this.app.count === 1 ? 0 : i ? 1.5 : -1.5, want = m.present ? clamp((m.camX - 0.5) * 9, -3.8, 3.8) : x;
      h.root.rotation.y = damp(h.root.rotation.y, 0, 5, dt); h.root.position.x = damp(h.root.position.x, want, 9, dt); h.root.position.y = -0.0095 * h.root.position.x ** 2;
      if (m.present) h.mimic(dt, m, t); else { h.run(dt, 0); }
    });
    this.cam.position.set(0, 2.2, 10.2); this.cam.lookAt(0, 2.25, 0);
  }
  // Bild für die Auswahl: die Figuren der gewählten Welt, allein oder zu zweit
  portrait(r, kinds) {
    const own = this.h, S = 480, o = document.createElement('canvas'), pr = r.getPixelRatio(); own.forEach((h) => { h.root.visible = false; }); this.balloons.forEach((m) => { m.visible = false; });
    const many = kinds.length, gap = many > 2 ? 1.5 : 1.75, hs = kinds.map((k, i) => { const h = new Hero(i, k); h.root.position.x = (i - (many - 1) / 2) * gap; h.root.position.z = many > 3 && i % 3 ? 0.5 : 0; for (let n = 0; n < 40; n++) h.cheer(0.03, 0.6 + i * 0.4 + n * 0.03); this.scene.add(h.root); return h; });
    const cam = new THREE.PerspectiveCamera(30, 0.82, 0.1, 200), w = Math.round(S * 0.82); cam.position.set(0, 1.9, [0, 6.6, 9.4, 12, 15][many]); cam.lookAt(0, [0, 1.35, 1.5, 1.7, 1.9][many], 0);
    bend.value.set(0, 0); r.setPixelRatio(1); r.setViewport(0, 0, w, S); r.setScissor(0, 0, w, S); r.render(this.scene, cam);
    o.width = w; o.height = S; o.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - S, w, S, 0, 0, w, S);
    r.setPixelRatio(pr); this.balloons.forEach((m) => { m.visible = true; }); hs.forEach((h) => { this.scene.remove(h.root); dispose(h.root); });
    return o.toDataURL('image/jpeg', 0.9);
  }
  render(r) { bend.value.set(0, 0); r.render(this.scene, this.cam); }
}

class App {
  constructor() {
    const s = store.get('settings', {});
    this.store = store; this.freeze = 0; this.slowT = 0; this.slowK = 1; this.set = { fancy: 1, easy: 1, wireless: 1, autofire: 0, wild: 1, open: 0, lives: 3, music: true, klassik: 1, voice: true, names: [], cam: '', ...s };
    this.tracker = new Tracker(); this.tracker.model = this.set.model; this.tracker.onLighter = () => { this.set.model = 'lite'; store.set('settings', this.set); }; this.sound = new Sound(); this.ui = new UI(this);
    this.r = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.setScissorTest(true); this.stage = new Stage(this.r);
    this.scale = 1; this.slow = 0; this.state = 'start'; this.t = 0; this.dwell = new Map();
    this.menu = new MenuScene(this); this.apply();
    addEventListener('resize', () => this.resize()); this.resize();
    this.bind(); this.last = performance.now();
    const loop = (n) => { requestAnimationFrame(loop); if (!this.manual) this.frame(n); };
    requestAnimationFrame(loop);
  }
  // Treffergefühl: kurz anhalten, Zeitlupe und ein Ruck durchs Bild. Zu zweit nebeneinander gibt es nur den Ruck im gemeinsamen Bild.
  stop(sec) { this.freeze = Math.max(this.freeze, sec); }
  slowmo(k, sec) { this.slowK = k; this.slowT = sec; }
  jolt(k) { this.stage.punch = Math.max(this.stage.punch, k); }
  get count() { return this.round ?? 2; } // im Menü sind immer beide dabei
  get easy() { return !!this.set.easy; }
  get lag() { return this.set.wireless ? 0.25 : 0; }
  get names() { const cast = this.kind?.cast?.(this.variant); return HEROES.map((h, i) => this.set.names[i] || (cast && i < 2 ? CAST[cast[i]].name : h.name)); }

  apply() {
    if (this.stage && this.fancy !== this.set.fancy) { this.fancy = this.set.fancy; this.stage.set(this.fancy ? 2 : 0); this.scale = 1; if (this.w) this.resize(); }
    this.tracker.setEasy(this.easy); this.sound.music = this.set.music; this.sound.klassik = !!this.set.klassik; this.sound.voice = this.set.voice;
    store.set('settings', this.set); $('#delay').textContent = this.set.delay == null ? '' : `Blitzgleiter hat ${this.set.delay.toFixed(2).replace('.', ',')} s Verzögerung gemessen und gleicht sie aus.`;
    document.querySelectorAll('.seg').forEach((g) => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.value === +this.set[g.dataset.key])));
    document.querySelectorAll('[type=checkbox][data-key]').forEach((c) => { c.checked = this.set[c.dataset.key]; });
    HEROES.forEach((_, i) => { const n = $('#n' + i); if (document.activeElement !== n) n.value = this.set.names[i] || ''; n.placeholder = HEROES[i].name; });
  }
  resize() {
    const w = innerWidth, h = innerHeight, k = Math.min(devicePixelRatio, Math.sqrt((1920 * 1080) / (w * h))) * this.scale;
    this.r.setPixelRatio(k); this.r.setSize(w, h, false); this.w = w; this.h = h; this.stage.size(this.r.domElement.width, this.r.domElement.height);
  }

  bind() {
    $('#go').onclick = () => this.begin();
    $('#keys').onclick = () => { this.tracker.keyboard = true; this.enter(); };
    const dlg = $('#settings');
    $('#gear').onclick = () => this.openSettings();
    dlg.addEventListener('close', () => { $('#preview').srcObject = null; this.apply(); if (this.state === 'menu') this.showMenu(); });
    document.querySelectorAll('.seg button').forEach((b) => { b.onclick = () => { this.set[b.parentNode.dataset.key] = +b.value; if (b.parentNode.dataset.key === 'wireless') this.set.delay = null; this.apply(); }; });
    document.querySelectorAll('[type=checkbox][data-key]').forEach((c) => { c.onchange = () => { this.set[c.dataset.key] = c.checked; this.apply(); }; });
    HEROES.forEach((_, i) => { $('#n' + i).oninput = (e) => { this.set.names[i] = e.target.value.trim(); store.set('settings', this.set); }; });
    $('#cam').onchange = async (e) => { try { await this.tracker.openCamera(e.target.value); this.set.cam = e.target.value; store.set('settings', this.set); } catch (x) { console.warn(x); } this.fillCameras(); };
    const flat = $('#flat'), spot = (e) => { const k = Math.max(innerWidth / 1600, innerHeight / 900); this.mouse = { x: (e.clientX - innerWidth / 2) / k + 800, y: (e.clientY - innerHeight / 2) / k + 450 }; };
    addEventListener('pointermove', spot); addEventListener('pointerdown', (e) => { spot(e); if (this.tracker.keyboard && this.state === 'play' && !flat.hidden) this.tracker.players[0].emit('punch', { hand: 'l', power: 0.7 }); });
    navigator.mediaDevices?.addEventListener('devicechange', () => dlg.open && this.fillCameras());
    addEventListener('keydown', (e) => {
      if (dlg.open || e.target.tagName === 'INPUT') return;
      if (e.code === 'KeyD' && !this.tracker.keyboard || e.code === 'KeyX') { const v = $('#debug').hidden; $('#debug').hidden = $('#stats').hidden = !v; }
      if (e.code === 'KeyF') this.fullscreen();
      if (e.code === 'KeyM') { this.set.music = !this.set.music; this.apply(); }
      if (e.code === 'Escape' && this.state !== 'start') this.stepBack();
      if (this.state === 'result' && /^Digit[1-3]$/.test(e.code)) document.querySelectorAll('#again .big:not([hidden])')[+e.code.at(-1) - 1]?.click();
      else if (this.state === 'menu' && /^Arrow(Left|Right)$/.test(e.code)) { const b = $(e.code === 'ArrowLeft' ? '#less' : '#more'); if (!b.hidden) b.click(); }
      else if (this.state === 'menu' && /^Digit\d$/.test(e.code)) $('#posters').children[(+e.code.at(-1) || 10) - 1]?.click();
    });
    $('#again').innerHTML = '<button class="big" id="menuB">Anderes Spiel</button><div class="side"><button class="big" id="levelB"></button><button class="big" id="againB"></button></div>';
    $('#menuB').onclick = $('#menuB').pick = () => this.stepBack(); $('#againB').onclick = $('#againB').pick = () => this.choose(this.kind, this.variant, this.round);
    $('#levelB').onclick = $('#levelB').pick = () => (this.step ? this.choose(this.kind, this.step.id, this.round) : this.choose(this.kind, this.variant, this.round, undefined, this.next));
    $('#quit').onclick = () => this.quit();
    // Verlässt der Browser mit Esc den Vollbildmodus, bekommt die Seite die Taste nicht. Dann gilt das Verlassen als Esc.
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !$('#quit').hidden) this.quit(); });
    $('#back').onclick = $('#back').pick = () => this.stepBack();
    $('#close').onclick = () => dlg.close();
  }

  async begin() {
    const b = $('#go'), msg = $('#msg'); b.disabled = true; msg.textContent = 'Die Kamera startet.'; this.fullscreen();
    let slow = setTimeout(() => { msg.textContent = 'Die Kamera antwortet noch nicht. Erlaube den Zugriff oben links im Browser. Beim iPhone: entsperren, wieder sperren und Kabel prüfen.'; }, 7000);
    try { this.sound.start(); } catch (e) { console.warn('Ton:', e); }
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Dieser Browser gibt hier keine Kamera frei. Öffne ' + location.href + ' in Chrome, Edge, Firefox oder Safari.');
      msg.textContent = 'Bitte erlaube oben im Browser den Zugriff auf die Kamera.';
      await this.tracker.openCamera(this.set.cam);
      clearTimeout(slow); slow = setTimeout(() => { msg.textContent = 'Die Bewegungserkennung lädt noch. Beim ersten Mal dauert das eine halbe Minute, bei langsamem Internet länger.'; }, 6000);
      msg.textContent = 'Die Bewegungserkennung lädt.';
      await this.tracker.loadModel(); clearTimeout(slow); this.enter();
    } catch (e) {
      clearTimeout(slow); console.error(e); b.disabled = false; b.textContent = 'Nochmal versuchen';
      msg.textContent = { NotAllowedError: 'Die Kamera ist gesperrt. Klick links in der Adresszeile auf das Symbol und erlaube sie. Prüf auch die Einstellungen des Rechners: Datenschutz, Kamera.', NotFoundError: 'Der Browser findet keine Kamera. Ist der Laptop aufgeklappt, die Webcam angesteckt oder das iPhone per Kabel verbunden?', NotReadableError: 'Ein anderes Programm nutzt gerade die Kamera. Beende es, zum Beispiel FaceTime, Teams, Zoom oder einen anderen Browser-Tab.', AbortError: 'Die Kamera ist abgebrochen. Zieh das iPhone kurz ab und versuch es noch einmal.', OverconstrainedError: 'Diese Kamera ist nicht mehr da. Versuch es noch einmal.' }[e.name] || `Das hat nicht geklappt: ${e.message}`;
    }
  }
  fullscreen() { if (!document.fullscreenElement) document.documentElement.requestFullscreen?.().then(() => navigator.keyboard?.lock?.(['Escape'])).catch(() => {}); }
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

  go(state) {
    if (['menu', 'ready', 'result'].includes(state)) this.tracker.lock.open(state === 'ready');
    this.state = state; this.freeze = this.slowT = 0; document.body.dataset.state = state; this.st = 0; this.dwell.clear(); $('#menu').hidden = state !== 'menu'; $('#ready').hidden = state !== 'ready'; $('#result').hidden = state !== 'result'; $('#hud').hidden = !(state === 'play' || state === 'pause'); $('#gear').hidden = state !== 'menu'; $('#quit').hidden = !['ready', 'play', 'pause', 'result'].includes(state); this.up = 0; $('#again').querySelectorAll('.on').forEach((e) => e.classList.remove('on')); }
  // Beide Hände über dem Kopf halten beendet das Spiel. Zielen, Boxen und Jubeln lösen das nicht aus.
  raised(dt) {
    const up = !this.tracker.keyboard && !this.kind?.tiny && // Kleine Kinder reißen ständig die Arme hoch
       this.tracker.players.slice(0, this.count).some((p) => p.present && p.hand.l.rel.y < -0.75 && p.hand.r.rel.y < -0.75), long = this.kind?.crew ? 1.4 : this.kind?.claps ? 1 : 0; // in der Gruppe jubelt eher mal jemand, bei Klotz-Wumms wird oben geklatscht
    this.up = up ? this.up + dt : Math.max(0, this.up - dt * 3); const q = $('#quit'), k = clamp((this.up - 0.6 - long) / 1.6, 0, 1);
    q.classList.toggle('hold', k > 0); q.style.setProperty('--k', k); if (k >= 1) this.quit();
  }
  quit() { this.up = 0; this.stepBack(); }
  // Zurück geht immer genau einen Bildschirm: vom Spiel zur Levelauswahl, von dort zur Gruppe oder ins Hauptmenü.
  stepBack() {
    // Esc im Vollbild meldet mancher Browser doppelt, das darf nur ein Schritt sein.
    const now = performance.now(); if (this.busy || now - (this.backAt ?? -1e3) < 300) return; this.backAt = now; this.sound.play('select');
    if (this.state === 'menu') { const f = this.parent; this.showMenu(!!f); f?.(); return; }
    const K = this.kind; this.showMenu(!!K?.variants); if (K?.variants) this.choose(K); else if (K && this.group(K)) this.choose(this.group(K));
  }
  group(K) { return K.crew ? PARTY : K.tiny ? TINY : null; }
  end() { this.podium?.dispose(); this.podium = null; if (this.game) { this.game.dispose(); this.game = null; } }

  // stay: Es geht nur zurück zur Levelauswahl, die Musik des Spiels läuft weiter
  showMenu(stay = false) {
    this.end(); this.round = undefined; if (this.tracker.count !== 2 || this.tracker.crew || this.tracker.crowd) this.tracker.setCount(2);
    this.go('menu'); stay ? this.sound.interlude() : this.sound.song('menu'); this.ask = ''; $('#back').hidden = true; this.kind = this.parent = null;
    this.posters(GAMES.map((g) => ({ img: g.id, title: g.title, score: g.variants ? null : g.id, note: g.note, pick: () => this.choose(g) })));
  }
  // Plakate im Menü: Spiele, oder die Welten eines Spiels
  posters(list) {
    $('#less').hidden = $('#more').hidden = true; const box = $('#posters'); box.dataset.n = list.length; box.classList.toggle('many', !this.kind && !this.ask && list.length > 6); box.style.setProperty('--cols', Math.ceil(list.length / 2)); this.dwell.clear(); this.st = 0;
    box.replaceChildren(...list.map((p) => {
      const b = document.createElement('button'), best = p.score && store.get('scores.' + p.score, [])[0]; b.className = `poster${p.locked ? ' locked' : ''}`;
      b.innerHTML = `<img src="${p.src || `assets/${p.img}.jpg`}" alt="">${p.n ? `<i>${p.n}</i>` : ''}<h3>${p.title}</h3><small></small>`;
      b.querySelector('small').textContent = p.note ?? (!p.score ? 'Sechs Welten' : best ? `Rekord: ${best.name}, ${best.value}` : 'Noch kein Rekord');
      if (p.stars != null) b.querySelector('small').innerHTML = [1, 2, 3].map((k) => `<b class="${p.stars >= k ? 'got' : ''}">★</b>`).join('');
      if (p.what) { b.classList.add('ware'); b.querySelector('small').insertAdjacentHTML('beforebegin', `<p>${p.what}</p>`); }
      b.onclick = () => p.pick(); b.pick = p.pick; return b;
    }));
  }
  // Levelauswahl, zehn auf einer Seite. Ohne Angabe die Seite des zuletzt gespielten Levels, sonst die mit dem höchsten offenen.
  page(K, at) {
    const all = K.tiles(this), pages = Math.ceil(all.length / 10), last = this.kind === K || !this.lastLevel || this.lastLevel.K !== K ? null : all.findIndex((v) => v.id === this.lastLevel.id);
    if (at === undefined) { const open = all.findLastIndex((v) => !v.locked), done = Object.keys(this.store.get(`${K.id}.stars`, {})).length; at = Math.floor((last ?? (this.set.open ? Math.min(done, all.length - 1) : Math.max(0, open))) / 10); }
    at = clamp(at, 0, pages - 1); this.posters(all.slice(at * 10, at * 10 + 10).map((v) => ({ ...v, pick: () => (v.locked ? (this.sound.play('squeak', 0), this.ask = `${v.note}!`) : this.choose(K, v.id)) })));
    for (const [id, to] of [['#less', at - 1], ['#more', at + 1]]) {
      const b = $(id); b.hidden = to < 0 || to >= pages; if (b.hidden) continue;
      b.querySelector('span').textContent = `Level ${to * 10 + 1} bis ${Math.min(all.length, to * 10 + 10)}`; b.onclick = b.pick = () => { this.sound.play('select'); this.page(K, to); };
    }
  }
  // Erst die Welt (falls es mehrere gibt), dann allein oder zu zweit, dann geht es los.
  async choose(K, variant, n, by, start) {
    if (K.games) { // Spiele für mehrere stehen hinter einer gemeinsamen Kachel
      this.sound.play('select'); this.ask = K.ask; $('#back').hidden = false; this.parent = null;
      this.posters(K.games.map((g) => ({ img: g.id, title: g.title, note: g.note, pick: () => this.choose(g) }))); return;
    }
    if (K.variants && !variant) {
      this.sound.play('select'); this.ask = K.ask || 'Welche Welt?'; $('#back').hidden = false; this.parent = this.group(K) && (() => this.choose(this.group(K)));
      if (K.tiles) { this.page(K); return; }
      this.posters(K.variants.map((v) => ({ img: v.img, title: v.title, score: `${K.id}.${v.id}`, pick: () => this.choose(K, v.id) })));
      return;
    }
    if (K.tiny) n = 4; // wer im Bild ist, spielt mit: keine Frage nach der Zahl der Kinder
    if (K.crew && !n) {
      if (K.counts.length === 1) return this.choose(K, variant, K.counts[0]);
      this.sound.play('select'); this.ask = 'Wie viele seid ihr?'; this.sound.say(this.ask); $('#back').hidden = false; this.parent = () => this.choose(K.variants ? K : PARTY); this.faces ||= {};
      this.posters(K.counts.map((k) => ({ src: (this.faces[k] ||= this.menu.portrait(this.r, TEAM.slice(0, k))), title: ['', '', 'Zu zweit', 'Zu dritt', 'Zu viert'][k], note: 'Nebeneinander vor der Kamera', pick: () => this.choose(K, variant, k) })));
      return;
    }
    if (!n) {
      const cast = K.cast?.(variant) || ['fox', 'dragon'];
      this.sound.play('select'); this.ask = 'Allein oder zu zweit?'; this.sound.say(this.ask); $('#back').hidden = false; this.parent = K.variants ? () => this.choose(K) : null;
      this.posters([1, 2].map((k) => ({ src: this.menu.portrait(this.r, cast.slice(0, k)), title: k === 1 ? 'Allein' : 'Zu zweit', note: k === 1 ? 'Ein Kind, ganzer Bildschirm' : 'Nebeneinander vor der Kamera', pick: (i) => this.choose(K, variant, k, i) })));
      return;
    }
    // Vor dem Start kann ein Spiel noch einen Zwischenstopp anbieten, bei Wolkenjäger die Werkstatt
    const stop = this.passed !== variant && K.lobby?.(this, variant, { go: () => { this.passed = variant; this.choose(K, variant, n, by, start); }, again: () => this.choose(K, variant, n, by, start) });
    if (stop) { if (this.busy) return; this.end(); if (this.state !== 'menu') { this.go('menu'); this.sound.interlude(); } this.kind = K; $('#back').hidden = false; this.parent = () => { this.shop = null; this.choose(K); }; this.posters(stop); this.st = -1; return; } // etwas warten, damit die Hand nicht gleich das Nächste kauft
    this.passed = null;
    if (this.busy) return; this.busy = true; this.variant = variant; this.lastLevel = { K, id: variant }; $('#less').hidden = $('#more').hidden = true; this.start = start; $('#back').hidden = true;
    this.round = n; if (K.crew) this.tracker.setCrew(n); else if (K.tiny) { if (!this.tracker.crowd) this.tracker.setCrowd(n); } else if (n === 1 && this.tracker.count !== 1) this.tracker.solo(by);
    this.sound.play('select'); this.kind = K; await K.load?.(); this.end();
    this.game = new K(this, variant); this.ui.begin(K.id); if (K.id === 'boxing') this.ui.boss(this.game.b.name, 1); if (K.id === 'bowling') this.game.lanes.forEach((l) => l.tell());
    this.sound.song(this.game.song || K.song); this.sound.play('rise'); this.go('ready'); this.cd = 0; this.ok = 0; this.alone = 0;
    $('#ready h2').textContent = K.variants?.find((v) => v.id === variant).title || K.title; $('#how').innerHTML = (K.hints?.(variant) || K.how).map(([i, t]) => `<li>${ICON[i]}${t}</li>`).join(''); $('#how').hidden = false; $('#count').textContent = '';
    this.busy = false;
  }

  ready(dt) {
    const P = this.tracker.players.slice(0, this.count), miss = P.map((p, i) => (p.present ? -1 : i)).filter((i) => i >= 0);
    const who = $('#who'), L = this.tracker.lock; if (L.changes !== this.seenChanges && !(this.cd > 0)) { this.seenChanges = L.changes; this.ok = 0; }
    document.body.classList.toggle('guests', L.guests > 0);
    if (this.kind.tiny) { // Kein Stillstehen, kein Zählen: Sobald jemand da ist, geht es los
      const here = P.some((p) => p.present); if (here && !this.ok) this.sound.say(this.kind.hello); this.ok = here ? this.ok + dt : 0; who.textContent = here ? '' : 'Stellt euch vor die Kamera';
      if (this.ok > 2.6) { P.forEach((p) => p.take()); this.go('play'); this.sound.play('go'); } return;
    }
    if (this.cd > 0) {
      const a = Math.ceil(this.cd); this.cd -= dt; const b = Math.ceil(this.cd);
      if (a !== b) { const c = $('#count'); c.textContent = b > 0 ? b : ''; c.classList.remove('hit'); void c.offsetWidth; c.classList.add('hit'); this.sound.play(b > 0 ? 'tick' : 'go'); if (b > 0) this.sound.say(['', 'Eins', 'Zwei', 'Drei'][b]); }
      if (this.cd <= 0) { P.forEach((p) => p.take()); this.tracker.crew?.home(false); this.go('play'); this.ui.banner('Los!'); this.jolt(1); this.sound.say('Los!'); }
      return;
    }
    if (miss.length) {
      this.ok = 0; this.alone += dt;
      who.textContent = this.tracker.crew ? `${P.length - miss.length} von ${P.length} sind da. Stellt euch nebeneinander, alle ganz im Bild, etwa drei bis vier Meter weg.` : this.count === 1 ? 'Stell dich vor die Kamera, am besten zwei große Schritte weg.' : miss.length === 2 ? 'Stellt euch vor die Kamera, am besten zwei große Schritte weg.' : `${this.names[miss[0]]} fehlt noch. Stellt euch nebeneinander.`;
    } else { this.ok += dt; who.textContent = L.guests && !this.tracker.keyboard ? 'Falsche Person markiert? Wer spielt, hebt eine Hand.' : this.tracker.crew ? 'Super! Merkt euch euren Platz: Er gehört zu eurer Farbe.' : this.count === 1 ? 'Super, bleib so stehen!' : 'Super, bleibt so stehen!'; if (this.ok > 1 && this.st > (this.quick ? 1 : 4.5)) { $('#how').hidden = true; who.textContent = 'Kurz still stehen.'; this.cd = 3.999; $('#count').textContent = ''; P.forEach((p) => p.calibrate(3)); this.tracker.lock.close(this.tracker.crew ? [] : P); this.quick = true; } }
  }

  finish() {
    if (this.kind.tiny && !this.kind.points) { // Keine Punkte, keine Bestenliste: alle haben gewonnen
      document.body.dataset.rows = 0; $('#result h2').textContent = 'Super gemacht!'; $('#rows').textContent = $('#scores').textContent = ''; $('#levelB').hidden = true; $('#againB').innerHTML = `${ICON.again}Nochmal!`; $('#menuB').innerHTML = `${ICON.other}Anderes Spiel`;
      this.next = []; this.step = null; this.tally = this.shown = 9; this.podium = new Podium(this, TEAM, -1); this.go('result'); this.sound.play('win'); this.sound.interlude(); this.sound.say('Super gemacht!'); return;
    }
    const r = this.game.result(), id = this.kind.id + (this.variant ? `.${this.variant}` : r.board ? `.${r.board}` : ''), date = Date.now();
    r.rows.forEach((x) => { x.name ??= this.names[x.i]; });
    const list = [...store.get('scores.' + id, []), ...(r.scores || r.rows).map((x) => ({ name: x.name, value: x.value, level: x.level?.n, tries: x.level?.tries, date, i: x.i }))].sort((a, b) => b.value - a.value).slice(0, 5);
    store.set('scores.' + id, list);
    $('#result h2').textContent = r.title;
    const esc = (s) => { const e = document.createElement('i'); e.textContent = s; return e.innerHTML; };
    // Drei Sterne: gespielt, Level 2 erreicht, Level 3 erreicht. Strecken mit eigenem Ziel zählen selbst.
    $('#rows').innerHTML = r.rows.map((x) => `<div class="row ${[r.winner].flat().includes(x.i) ? 'win' : ''}" style="--c:${HEROES[x.i].color}"><span>${esc(x.name)}</span><div class="stars">${[1, 2, 3].map((k) => `<svg viewBox="0 0 24 24" class="${(x.stars ?? x.level?.n) >= k ? 'got' : ''}"><path d="M12 1.800l3.100 6.500 7.100.900-5.200 4.900 1.300 7.100L12 17.700l-6.300 3.500L7 14.100 1.800 9.200l7.100-.900z"/></svg>`).join('')}</div><div class="score" data-to="${x.value}">0</div><b class="lv">${x.badge ?? `Level ${x.level?.n}`}</b><p>${x.extra}</p></div>`).join('');
    this.tally = 0; this.shown = 0;
    $('#scores').innerHTML = '<li>Bestenliste</li>' + list.slice(0, 3).map((s, i) => `<li class="${s.date === date ? 'new' : ''}">${i + 1}. ${esc(s.name)}${s.level ? ` <small>Level ${s.level}${s.tries > 1 ? `, ${s.tries} Versuche` : ''}</small>` : ''}<b>${s.value}</b></li>`).join('');
    // Neuer Versuch im erreichten Level oder ganz von vorn
    document.body.dataset.rows = r.rows.length; this.next = []; r.rows.filter((x) => x.level).forEach((x) => { this.next[x.i] = { n: x.level.n, tries: x.level.tries + 1 }; });
    const ns = r.rows.map((x) => x.level?.n || 1), fresh = Math.max(...ns) === 1;
    $('#levelB').hidden = fresh; $('#levelB').textContent = ns.every((n) => n === ns[0]) ? `Level ${ns[0]} nochmal` : 'Level nochmal'; $('#againB').textContent = fresh ? 'Nochmal!' : 'Von vorn';
    this.step = r.next; $('#menuB').textContent = this.kind.stages ? 'Alle Level' : 'Anderes Spiel';
    if (this.kind.stages) { $('#levelB').hidden = !r.next; if (r.next) $('#levelB').textContent = r.next.text; $('#againB').textContent = 'Nochmal'; }
    if (this.kind.tiny) { $('#levelB').hidden = true; $('#againB').innerHTML = `${ICON.again}Nochmal!`; $('#menuB').innerHTML = `${ICON.other}Anderes Spiel`; }
    const cast = this.kind.cast?.(this.variant) || TEAM; this.podium = new Podium(this, cast.slice(0, this.count), r.team ? -1 : r.winner);
    this.go('result'); this.sound.play('win'); this.sound.interlude(); { const say = r.say || r.title; this.sound.say(list[0].date === date ? `${say} Neuer Rekord!` : say); }
  }

  // Punkte zählen hoch, die Sterne springen nacheinander heraus
  count3(dt) {
    this.tally += dt; const k = clamp((this.tally - 0.5) / 1.5, 0, 1), e = 1 - (1 - k) ** 3;
    if (this.tally < 2.4) document.querySelectorAll('#rows .score').forEach((d) => { const v = Math.round(+d.dataset.to * e); if (+d.textContent !== v) d.textContent = v; });
    if (k > 0 && k < 1 && (this.beep = (this.beep || 0) - dt) < 0) { this.beep = 0.09; this.sound.play('coin', Math.floor(k * 5)); }
    while (this.shown < 3 && this.tally > 2.1 + this.shown * 0.45) { this.shown++; const g = document.querySelectorAll(`#rows .stars svg:nth-child(${this.shown}).got`); g.forEach((x) => x.classList.add('in')); if (g.length) this.sound.play('star', this.shown); }
  }

  // Hand über ein Feld halten wählt es aus.
  hands(dt, targets) {
    const boxes = targets.map((e) => [e, e.getBoundingClientRect()]), seen = new Set();
    this.tracker.players.forEach((p, i) => ['l', 'r'].forEach((s, h) => {
      const c = this.ui.cur[i * 2 + h], r = p.hand[s].rel, on = i < this.count && p.present && !this.tracker.keyboard && r.y < (c.hidden ? -0.05 : 0.15) + (this.state === 'result' ? 0.2 : 0);
      c.hidden = !on; if (!on) return;
      const x = clamp((p.camX - 0.5) / 0.62 + 0.5 + r.x * (this.state === 'menu' ? 0.3 : 0.24), 0.03, 0.97) * this.w, low = this.state === 'result', y = clamp((low ? 0.86 : 0.6) + r.y * (low ? 0.5 : 0.4), 0.06, 0.95) * this.h; // am Ende liegen die Felder unten
      c.x = damp(c.x ?? x, x, 16, dt); c.y = damp(c.y ?? y, y, 16, dt); c.style.transform = `translate(${c.x}px,${c.y}px)`;
      const hit = boxes.find(([, b]) => c.x > b.left && c.x < b.right && c.y > b.top && c.y < b.bottom)?.[0]; c.style.setProperty('--k', 0);
      if (hit) { seen.add(hit); c.on = hit; } else c.on = null;
    }));
    for (const e of targets) {
      const k = seen.has(e) && this.st > 1 ? (this.dwell.get(e) || 0) + dt / 1.3 : Math.max(0, (this.dwell.get(e) || 0) - dt * 2);
      this.dwell.set(e, k); e.classList.toggle('on', seen.has(e));
      this.ui.cur.forEach((c) => { if (c.on === e && !c.hidden) c.style.setProperty('--k', Math.min(1, k)); });
      if (k >= 1) { this.dwell.clear(); e.classList.remove('on'); const c = this.ui.cur.findIndex((q) => q.on === e && !q.hidden); e.pick(c < 0 ? undefined : c >> 1); return; }
    }
  }

  frame(now) {
    const raw = (now - this.last) / 1000; this.last = now; const dt = clamp(raw, 0.001, 0.05); this.t += dt; this.st = (this.st || 0) + dt;
    this.tracker.tick(now); if (['ready', 'play', 'pause'].includes(this.state)) this.raised(dt);
    this.stage.punch = Math.max(0, this.stage.punch - dt * 3.2); if (this.stage.punch > 0) this.stage.punch *= Math.exp(-4 * dt);
    if (this.state === 'start') { this.menu.update(dt, this.t); this.draw(this.menu, dt); return; }
    const P = this.tracker.players.slice(0, this.count);
    if (this.state === 'menu') {
      this.menu.update(dt, this.t); this.draw(this.menu, dt); if (!$('#settings').open) this.hands(dt, [...document.querySelectorAll('.poster:not(.locked), #back:not([hidden]), .turn:not([hidden])')]);
      const h = this.tracker.keyboard ? (this.shop && this.ask) || 'Mit den Zifferntasten wählen' : this.tracker.stats.light < 0.16 ? 'Es ist zu dunkel. Macht bitte mehr Licht an.' : !P.some((p) => p.present) ? 'Stellt euch vor die Kamera' : P.some((p) => p.present && p.S > 0.42) ? 'Geht einen Schritt zurück' : this.ask || 'Hand heben und auf ein Spiel halten';
      if ($('#hint').textContent !== h) $('#hint').textContent = h;
    } else {
      if (this.state === 'ready') this.ready(dt);
      if (this.state === 'play') { this.gone = P.some((p) => p.present) ? 0 : (this.gone || 0) + dt; if (this.gone > 2.5) this.go('pause'); }
      if (this.state === 'pause') { this.ui.banner('Pause'); $('#banner').classList.remove('go'); if (P.some((p) => p.present)) { this.back = (this.back || 0) + dt; if (this.back > 0.8) { this.back = 0; this.gone = 0; this.go('play'); this.ui.banner('Weiter!'); } } }
      if (this.state !== 'pause' && this.state !== 'result' && this.game) {
        let gd = dt; if (this.freeze > 0) { this.freeze -= dt; gd = dt * 0.05; } else if (this.slowT > 0) { this.slowT -= dt; gd = dt * this.slowK; }
        this.game.update(gd, this.state === 'play'); if (this.state === 'play' && this.game.over) this.finish();
      }
      if (this.podium) { this.podium.update(dt); this.count3(dt); }
      if (this.podium || this.game) this.draw(this.podium || this.game, dt);
      if (this.state === 'result') this.hands(dt, [...document.querySelectorAll('#again .big:not([hidden])')]);
    }
    if (this.state !== 'menu' && this.state !== 'result') this.ui.cur.forEach((c) => { c.hidden = true; });
    this.watch(now / 1000); this.mirror(dt); if (!$('#debug').hidden) this.debug();
    // Wird das Bild zäh, sinkt die Auflösung ein Stück.
    if (!document.hidden && raw < 0.3) { this.avg = damp(this.avg ?? raw, raw, 1, dt); this.slow = this.avg > 0.024 ? this.slow + dt : 0; if (this.slow > 3) { this.slow = 0; this.avg = 0.016;
      // Reihenfolge: etwas weniger Auflösung, einfacheres Leuchten, noch weniger Auflösung, dann ohne Leuchten
      if (this.scale > 0.85) { this.scale -= 0.14; this.resize(); } else if (this.stage.quality === 2) this.stage.set(1); else if (this.scale > 0.65) { this.scale -= 0.12; this.resize(); } else if (this.stage.quality) this.stage.set(0); else if (this.scale > 0.5) { this.scale -= 0.1; this.resize(); } } }
  }
  draw(g) {
    const flat = $('#flat'); flat.hidden = !g.paint; if (g.paint) { g.paint(this.fg ||= flat.getContext('2d')); return; }
    this.stage.draw(g.views || [g], this.w, this.h);
  }

  // Symbol neben jedem Namen: Sieht die Kamera das Kind, ist es gleich aus dem Bild, oder muss es zurück und wohin?
  watch(t) {
    if (this.state !== 'play' && this.state !== 'pause') return; const T = this.tracker, P = T.players.slice(0, this.count), wait = T.crew ? 1 : 0.5; // beim Vorrennen verdecken sich Kinder öfter kurz
    const look = (p) => { if (T.keyboard) return ['ok']; if (p.present) p.lastX = p.camX; const x = p.lastX ?? 0.5, way = x < 0.3 ? 'right' : x > 0.7 ? 'left' : 'back'; return t - p.lastSeen > wait ? ['lost', way] : x < 0.09 || x > 0.91 ? ['near', way] : ['ok']; };
    if (T.crowd) { const all = P.map(look); this.ui.seen(-1, ...(all.find((s) => s[0] !== 'lost') || all.sort()[0])); return; } // bei den Kleinen gibt es keine Namen: ein Symbol für alle
    P.forEach((p, i) => this.ui.seen(i, ...look(p)));
  }

  // Kleines Spiegelbild in Menü und Spiel: So seht ihr, ob die Kamera richtig steht
  mirror(dt) {
    const c = $('#mirror'), box = $('#check'), v = this.tracker.video, on = !['start', 'result'].includes(this.state) && v.readyState >= 2 && !this.tracker.keyboard; box.hidden = !on; if (!on) return;
    box.classList.toggle('play', this.state !== 'menu');
    // Ein Hinweis wechselt erst nach einer Dreiviertelsekunde, sonst flackert er beim Hüpfen und Ducken
    const now = this.advice(); this.adviceT = now === this.adviceNew ? (this.adviceT || 0) + dt : 0; this.adviceNew = now;
    if (this.adviceT > 0.75 || this.adviceNow === undefined) { this.adviceNow = now; const p = box.firstElementChild, text = now || 'Alles im Bild'; if (p.textContent !== text) p.textContent = text; box.classList.toggle('ok', !now); }
    if ((this.mirrorT = (this.mirrorT || 0) - dt) > 0) return; this.mirrorT = 0.06; // 15 Bilder pro Sekunde reichen
    const w = 320, h = Math.round((w * v.videoHeight) / v.videoWidth); if (c.height !== h || c.width !== w) { c.width = w; c.height = h; }
    this.skeleton(c, w, h, 4);
  }
  advice() {
    const T = this.tracker, P = T.players.slice(0, this.count), here = P.filter((p) => p.present).length;
    if (T.stats.light < 0.16) return 'Mehr Licht';
    if (!here) return 'Niemand im Bild';
    if (T.crowd) return this.state === 'ready' && P.some((p) => p.present && p.S > 0.36) ? 'Etwas zurück' : '';
    if (T.crew) { // Beim Vorrennen ist immer jemand kurz verdeckt oder zu nah, das ist in Ordnung
      if (this.state !== 'ready') return ''; if (here < P.length) return `${here} von ${P.length} im Bild`;
      for (const j of T.owner || []) { const l = j >= 0 && T.raw[j]; if (!l) continue; const x = (l[11].x + l[12].x) / 2; if (x < 0.07 || x > 0.93) return 'Rückt zusammen'; if (l[0].y < 0.05 || (l[27].y > 1 && l[28].y > 1)) return 'Alle etwas zurück'; }
      return '';
    }
    if (here < P.length && this.state !== 'menu') return 'Einer fehlt im Bild';
    for (const j of T.owner || []) { const a = j >= 0 && T.raw[j] ? framing(T.raw[j]) : ''; if (a) return a; }
    return '';
  }
  skeleton(c, w, h, lw) {
    const g = c.getContext('2d'); g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(this.tracker.video, 0, 0, w, h); g.lineCap = 'round'; g.lineWidth = lw;
    this.tracker.raw.forEach((l, j) => { const i = this.tracker.owner?.indexOf(j) ?? -1; g.strokeStyle = i < 0 ? '#ffffff88' : HEROES[i].color; for (const [a, b] of [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [0, 11], [0, 12]]) { if (Math.min(l[a].visibility ?? 1, l[b].visibility ?? 1) < 0.3) continue; g.beginPath(); g.moveTo(l[a].x * w, l[a].y * h); g.lineTo(l[b].x * w, l[b].y * h); g.stroke(); } });
    g.restore();
    // Vor dem Start steht der Name über dem Kopf, im Spiel zu mehreren reicht das Schloss in der Farbe. Das Schloss zeigt: Diese Person ist fest zugeordnet.
    if (this.tracker.crowd || !['ready', 'play', 'pause'].includes(this.state)) return;
    const s = h * (this.state === 'ready' || c.id === 'debug' ? 0.1 : 0.16), shut = this.tracker.lock.closed; g.font = `${s}px "Bagel", sans-serif`; g.textBaseline = 'middle'; g.textAlign = 'left';
    (this.tracker.owner || []).forEach((j, i) => {
      const l = j >= 0 && this.tracker.raw[j]; if (!l) return; const name = shut && this.count > 1 ? '' : this.names[i], b = g.measureText(name).width + s * (!name ? 1.3 : shut ? 1.5 : 0.7), x = clamp((1 - l[0].x) * w - b / 2, 2, w - b - 2), y = clamp(l[0].y * h - s * 1.7, s * 0.7, h - s);
      g.fillStyle = HEROES[i].color; g.beginPath(); g.roundRect(x, y - s * 0.65, b, s * 1.3, s * 0.4); g.fill(); g.fillStyle = '#fff'; g.fillText(name, x + s * 0.35, y);
      if (shut) { const q = x + b - s * 0.65; g.fillRect(q - s * 0.3, y - s * 0.05, s * 0.6, s * 0.42); g.strokeStyle = '#fff'; g.lineWidth = s * 0.12; g.beginPath(); g.arc(q, y - s * 0.08, s * 0.19, Math.PI, 0); g.stroke(); }
    });
  }
  debug() {
    const c = $('#debug'), v = this.tracker.video, s = this.tracker.stats; if (v.readyState >= 2) { c.width = 960; c.height = Math.round((960 * v.videoHeight) / v.videoWidth); this.skeleton(c, c.width, c.height, 8); c.style.objectFit = 'contain'; }
    const f = (x) => (x ?? 0).toFixed(2);
    $('#stats').textContent = `Kamera ${s.fps}/s, Erkennung ${s.ms.toFixed(0)} ms (${s.delegate}, ${s.mode}, ${this.tracker.model === 'full' ? 'genau' : 'schnell'})\nBild ${(1 / (this.avg || 1)).toFixed(0)}/s, Auflösung ${Math.round(this.scale * 100)} %, Effekte ${this.stage.quality}, Licht ${f(s.light)}\n` + this.tracker.players.slice(0, this.count).map((p, i) => `\n${this.names[i]}: ${p.present ? 'da' : 'weg'}, Beine ${p.legsVisible ? 'sichtbar' : 'nicht sichtbar'}\nTempo ${f(p.effort)}  Schritte/s ${f(p.cadence)}\nHöhe ${f(p.lift)}  Seite ${f(p.offset)} (${p.lane})  Ducken ${p.duck ? 'ja' : 'nein'}\nFaust ${f(p.hand.l.speed)} / ${f(p.hand.r.speed)}  Schwung ${f(p.hand.l.peak)} / ${f(p.hand.r.peak)}`).join('\n');
  }
}
window.app = new App();
