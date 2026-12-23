import { THREE, mesh, part, G, clay, sun, backdrop, bend, damp, clamp, rng, dispose } from './kit.js';
import { Hero, HEROES, CAST } from './characters.js';
import { Tracker } from './tracker.js';
import { framing } from './motion.js';
import { Sound } from './audio.js';
import { UI, ICON } from './ui.js';
import RunGame from './games/run.js';
import { WORLDS } from './games/worlds.js';
import BowlingGame from './games/bowling.js';
import BoxingGame from './games/boxing.js';
import GullGame from './games/gulls.js';

const $ = (s) => document.querySelector(s);
const GAMES = [RunGame, BowlingGame, BoxingGame, GullGame];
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
  // Bild für die Auswahl: die Figuren der gewählten Welt, allein oder zu zweit
  portrait(r, kinds) {
    const own = this.h, S = 480, o = document.createElement('canvas'), pr = r.getPixelRatio(); own.forEach((h) => { h.root.visible = false; });
    const hs = kinds.map((k, i) => { const h = new Hero(i, k); h.root.position.x = (i - (kinds.length - 1) / 2) * 1.75; for (let n = 0; n < 40; n++) h.cheer(0.03, 0.6 + i * 0.4 + n * 0.03); this.scene.add(h.root); return h; });
    const cam = new THREE.PerspectiveCamera(30, 0.82, 0.1, 200), w = Math.round(S * 0.82); cam.position.set(0, 1.9, kinds.length === 2 ? 9.4 : 6.6); cam.lookAt(0, kinds.length === 2 ? 1.5 : 1.35, 0);
    bend.value.set(0, 0); r.setPixelRatio(1); r.setViewport(0, 0, w, S); r.setScissor(0, 0, w, S); r.render(this.scene, cam);
    o.width = w; o.height = S; o.getContext('2d').drawImage(r.domElement, 0, r.domElement.height - S, w, S, 0, 0, w, S);
    r.setPixelRatio(pr); hs.forEach((h) => { this.scene.remove(h.root); dispose(h.root); });
    return o.toDataURL('image/jpeg', 0.9);
  }
  render(r) { bend.value.set(0, 0); r.render(this.scene, this.cam); }
}

class App {
  constructor() {
    const s = store.get('settings', {});
    this.set = { easy: 1, wireless: 1, autofire: 0, lives: 3, music: true, voice: true, names: ['', ''], cam: '', ...s };
    this.tracker = new Tracker(); this.tracker.model = this.set.model; this.tracker.onLighter = () => { this.set.model = 'lite'; store.set('settings', this.set); }; this.sound = new Sound(); this.ui = new UI(this);
    this.r = new THREE.WebGLRenderer({ canvas: $('#view'), antialias: true, powerPreference: 'high-performance' });
    this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap; this.r.setScissorTest(true);
    this.scale = 1; this.slow = 0; this.state = 'start'; this.t = 0; this.dwell = new Map();
    this.menu = new MenuScene(this); this.apply();
    addEventListener('resize', () => this.resize()); this.resize();
    this.bind(); this.last = performance.now();
    const loop = (n) => { requestAnimationFrame(loop); if (!this.manual) this.frame(n); };
    requestAnimationFrame(loop);
  }
  get count() { return this.round ?? 2; } // im Menü sind immer beide dabei
  get easy() { return !!this.set.easy; }
  get lag() { return this.set.wireless ? 0.25 : 0; }
  get names() { const cast = this.kind?.id === 'run' && WORLDS[this.variant]?.cast; return this.set.names.map((n, i) => n || (cast ? CAST[cast[i]].name : HEROES[i].name)); }

  apply() {
    this.tracker.setEasy(this.easy); this.sound.music = this.set.music; this.sound.voice = this.set.voice;
    store.set('settings', this.set);
    document.querySelectorAll('.seg').forEach((g) => g.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', +b.value === +this.set[g.dataset.key])));
    document.querySelectorAll('[type=checkbox][data-key]').forEach((c) => { c.checked = this.set[c.dataset.key]; });
    [0, 1].forEach((i) => { const n = $('#n' + i); if (document.activeElement !== n) n.value = this.set.names[i]; n.placeholder = HEROES[i].name; });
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
    const flat = $('#flat'), spot = (e) => { const k = Math.max(innerWidth / 1600, innerHeight / 900); this.mouse = { x: (e.clientX - innerWidth / 2) / k + 800, y: (e.clientY - innerHeight / 2) / k + 450 }; };
    addEventListener('pointermove', spot); addEventListener('pointerdown', (e) => { spot(e); if (this.tracker.keyboard && this.state === 'play' && !flat.hidden) this.tracker.players[0].emit('punch', { hand: 'l', power: 0.7 }); });
    navigator.mediaDevices?.addEventListener('devicechange', () => dlg.open && this.fillCameras());
    addEventListener('keydown', (e) => {
      if (dlg.open || e.target.tagName === 'INPUT') return;
      if (e.code === 'KeyD' && !this.tracker.keyboard || e.code === 'KeyX') { const v = $('#debug').hidden; $('#debug').hidden = $('#stats').hidden = !v; }
      if (e.code === 'KeyF') this.fullscreen();
      if (e.code === 'KeyM') { this.set.music = !this.set.music; this.apply(); }
      if (e.code === 'Escape' && this.state !== 'start') this.showMenu();
      if (this.state === 'result' && /^Digit[1-3]$/.test(e.code)) document.querySelectorAll('#again .big:not([hidden])')[+e.code.at(-1) - 1]?.click();
      else if (this.state === 'menu' && /^Digit[1-9]$/.test(e.code)) $('#posters').children[+e.code.at(-1) - 1]?.click();
    });
    $('#again').innerHTML = '<button class="big" id="menuB">Anderes Spiel</button><div class="side"><button class="big" id="levelB"></button><button class="big" id="againB"></button></div>';
    $('#menuB').onclick = $('#menuB').pick = () => this.showMenu(); $('#againB').onclick = $('#againB').pick = () => this.choose(this.kind, this.variant, this.round);
    $('#levelB').onclick = $('#levelB').pick = () => this.choose(this.kind, this.variant, this.round, undefined, this.next);
    $('#quit').onclick = () => this.quit();
    // Verlässt der Browser mit Esc den Vollbildmodus, bekommt die Seite die Taste nicht. Dann gilt das Verlassen als Esc.
    document.addEventListener('fullscreenchange', () => { if (!document.fullscreenElement && !$('#quit').hidden) this.quit(); });
    $('#back').onclick = $('#back').pick = () => { this.sound.play('select'); this.showMenu(); };
  }

  async begin() {
    const b = $('#go'), msg = $('#msg'); b.disabled = true; msg.textContent = 'Die Kamera startet.'; this.fullscreen();
    let slow = setTimeout(() => { msg.textContent = 'Die Kamera antwortet noch nicht. Erlaube den Zugriff oben links im Browser. Beim iPhone: entsperren, wieder sperren und Kabel prüfen.'; }, 7000);
    try { this.sound.start(); } catch (e) { console.warn('Ton:', e); }
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new Error('Dieser Browser gibt hier keine Kamera frei. Öffne http://localhost:8347 in Google Chrome.');
      msg.textContent = 'Bitte erlaube oben im Browser den Zugriff auf die Kamera.';
      await this.tracker.openCamera(this.set.cam);
      clearTimeout(slow); slow = setTimeout(() => { msg.textContent = 'Die Bewegungserkennung lädt noch. Beim ersten Mal dauert das bis zu einer halben Minute.'; }, 6000);
      msg.textContent = 'Die Bewegungserkennung lädt.';
      await this.tracker.loadModel(); clearTimeout(slow); this.enter();
    } catch (e) {
      clearTimeout(slow); console.error(e); b.disabled = false; b.textContent = 'Nochmal versuchen';
      msg.textContent = { NotAllowedError: 'Die Kamera ist gesperrt. Klick links in der Adresszeile auf das Symbol und erlaube sie. Prüf auch Systemeinstellungen, Datenschutz, Kamera.', NotFoundError: 'Der Browser findet keine Kamera. Ist der Mac aufgeklappt, oder das iPhone per Kabel verbunden?', NotReadableError: 'Ein anderes Programm nutzt gerade die Kamera. Beende es, zum Beispiel FaceTime, Zoom oder einen anderen Browser-Tab.', AbortError: 'Die Kamera ist abgebrochen. Zieh das iPhone kurz ab und versuch es noch einmal.', OverconstrainedError: 'Diese Kamera ist nicht mehr da. Versuch es noch einmal.' }[e.name] || `Das hat nicht geklappt: ${e.message}`;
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

  go(state) { this.state = state; this.st = 0; this.dwell.clear(); $('#menu').hidden = state !== 'menu'; $('#ready').hidden = state !== 'ready'; $('#result').hidden = state !== 'result'; $('#hud').hidden = !(state === 'play' || state === 'pause'); $('#gear').hidden = state !== 'menu'; $('#quit').hidden = !['ready', 'play', 'pause'].includes(state); this.up = 0; $('#again').querySelectorAll('.on').forEach((e) => e.classList.remove('on')); }
  // Beide Hände über dem Kopf halten beendet das Spiel. Zielen, Boxen und Jubeln lösen das nicht aus.
  raised(dt) {
    const up = !this.tracker.keyboard && this.tracker.players.slice(0, this.count).some((p) => p.present && p.hand.l.rel.y < -0.75 && p.hand.r.rel.y < -0.75);
    this.up = up ? this.up + dt : Math.max(0, this.up - dt * 3); const q = $('#quit'), k = clamp((this.up - 0.6) / 1.6, 0, 1);
    q.classList.toggle('hold', k > 0); q.style.setProperty('--k', k); if (k >= 1) this.quit();
  }
  quit() { this.up = 0; this.sound.play('select'); this.showMenu(); }
  end() { if (this.game) { this.game.dispose(); this.game = null; } }

  showMenu() {
    this.end(); this.round = undefined; if (this.tracker.count !== 2) this.tracker.setCount(2);
    this.go('menu'); this.sound.song('menu'); this.ask = ''; $('#back').hidden = true; this.kind = null;
    this.posters(GAMES.map((g) => ({ img: g.id, title: g.title, score: g.variants ? null : g.id, pick: () => this.choose(g) })));
  }
  // Plakate im Menü: Spiele, oder die Welten eines Spiels
  posters(list) {
    const box = $('#posters'); box.dataset.n = list.length; this.dwell.clear(); this.st = 0;
    box.replaceChildren(...list.map((p) => {
      const b = document.createElement('button'), best = p.score && store.get('scores.' + p.score, [])[0]; b.className = 'poster';
      b.innerHTML = `<img src="${p.src || `assets/${p.img}.jpg`}" alt=""><h3>${p.title}</h3><small></small>`;
      b.querySelector('small').textContent = p.note ?? (!p.score ? 'Sechs Welten' : best ? `Rekord: ${best.name}, ${best.value}` : 'Noch kein Rekord');
      b.onclick = () => p.pick(); b.pick = p.pick; return b;
    }));
  }
  // Erst die Welt (falls es mehrere gibt), dann allein oder zu zweit, dann geht es los.
  async choose(K, variant, n, by, start) {
    if (K.variants && !variant) {
      this.sound.play('select'); this.ask = 'Welche Welt?'; $('#back').hidden = false;
      this.posters(K.variants.map((v) => ({ img: v.img, title: v.title, score: `${K.id}.${v.id}`, pick: () => this.choose(K, v.id) })));
      return;
    }
    if (!n) {
      const cast = (K.variants && WORLDS[variant].cast) || ['fox', 'dragon'];
      this.sound.play('select'); this.ask = 'Allein oder zu zweit?'; this.sound.say(this.ask); $('#back').hidden = false;
      this.posters([1, 2].map((k) => ({ src: this.menu.portrait(this.r, cast.slice(0, k)), title: k === 1 ? 'Allein' : 'Zu zweit', note: k === 1 ? 'Ein Kind, ganzer Bildschirm' : 'Nebeneinander vor der Kamera', pick: (i) => this.choose(K, variant, k, i) })));
      return;
    }
    if (this.busy) return; this.busy = true; this.variant = variant; this.start = start; $('#back').hidden = true;
    this.round = n; if (n === 1 && this.tracker.count !== 1) this.tracker.solo(by);
    this.sound.play('select'); this.kind = K; await K.load?.(); this.end();
    this.game = new K(this, variant); this.ui.begin(K.id); if (K.id === 'boxing') this.ui.boss(this.game.b.name, 1); if (K.id === 'bowling') this.game.lanes.forEach((l) => this.ui.frames(l.i, 1, 5));
    this.sound.song(this.game.song || K.song); this.go('ready'); this.cd = 0; this.ok = 0; this.alone = 0;
    $('#ready h2').textContent = K.variants?.find((v) => v.id === variant).title || K.title; $('#how').innerHTML = K.how.map(([i, t]) => `<li>${ICON[i]}${t}</li>`).join(''); $('#how').hidden = false; $('#count').textContent = '';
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
      who.textContent = this.count === 1 ? 'Stell dich vor die Kamera, am besten zwei große Schritte weg.' : miss.length === 2 ? 'Stellt euch vor die Kamera, am besten zwei große Schritte weg.' : `${this.names[miss[0]]} fehlt noch. Stellt euch nebeneinander.`;
    } else { this.ok += dt; who.textContent = this.count === 1 ? 'Super, bleib so stehen!' : 'Super, bleibt so stehen!'; if (this.ok > 1 && this.st > (this.quick ? 1 : 4.5)) { $('#how').hidden = true; who.textContent = 'Kurz still stehen.'; this.cd = 3.999; $('#count').textContent = ''; P.forEach((p) => p.calibrate(3)); this.quick = true; } }
  }

  finish() {
    const r = this.game.result(), id = this.kind.id + (this.variant ? `.${this.variant}` : ''), date = Date.now();
    const list = [...store.get('scores.' + id, []), ...r.rows.map((x) => ({ name: this.names[x.i], value: x.value, level: x.level.n, tries: x.level.tries, date, i: x.i }))].sort((a, b) => b.value - a.value).slice(0, 5);
    store.set('scores.' + id, list);
    $('#result h2').textContent = r.title;
    const esc = (s) => { const e = document.createElement('i'); e.textContent = s; return e.innerHTML; };
    $('#rows').innerHTML = r.rows.map((x) => `<div class="row ${x.i === r.winner ? 'win' : ''}" style="--c:${HEROES[x.i].color}">${esc(this.names[x.i])}<div class="score">${x.value}</div><b class="lv">Level ${x.level.n}</b>Noch ${x.level.missing(x.value)} Punkte bis Level ${x.level.n + 1}<br>${x.extra}</div>`).join('');
    $('#scores').innerHTML = '<li>Bestenliste</li>' + list.map((s, i) => `<li class="${s.date === date ? 'new' : ''}">${i + 1}. ${esc(s.name)}${s.level ? ` <small>Level ${s.level}${s.tries > 1 ? `, ${s.tries} Versuche` : ''}</small>` : ''}<b>${s.value}</b></li>`).join('');
    // Neuer Versuch im erreichten Level oder ganz von vorn
    this.next = []; r.rows.forEach((x) => { this.next[x.i] = { n: x.level.n, tries: x.level.tries + 1 }; });
    const ns = r.rows.map((x) => x.level.n), fresh = Math.max(...ns) === 1;
    $('#levelB').hidden = fresh; $('#levelB').textContent = ns.every((n) => n === ns[0]) ? `Level ${ns[0]} nochmal` : 'Level nochmal'; $('#againB').textContent = fresh ? 'Nochmal!' : 'Von vorn';
    this.go('result'); this.sound.play('win'); this.sound.say(list[0].date === date ? `${r.title} Neuer Rekord!` : r.title);
  }

  // Hand über ein Feld halten wählt es aus.
  hands(dt, targets) {
    const boxes = targets.map((e) => [e, e.getBoundingClientRect()]), seen = new Set();
    this.tracker.players.forEach((p, i) => ['l', 'r'].forEach((s, h) => {
      const c = this.ui.cur[i * 2 + h], r = p.hand[s].rel, on = i < this.count && p.present && !this.tracker.keyboard && r.y < (c.hidden ? -0.05 : 0.15) + (this.state === 'result' ? 0.2 : 0);
      c.hidden = !on; if (!on) return;
      const x = clamp((p.camX - 0.5) / 0.62 + 0.5 + r.x * 0.24, 0.03, 0.97) * this.w, low = this.state === 'result', y = clamp((low ? 0.8 : 0.6) + r.y * (low ? 0.5 : 0.4), 0.06, 0.95) * this.h; // am Ende liegen die Felder unten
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
    this.tracker.tick(now); if (!$('#quit').hidden) this.raised(dt);
    if (this.state === 'start') { this.draw(this.menu, dt); return; }
    const P = this.tracker.players.slice(0, this.count);
    if (this.state === 'menu') {
      this.menu.update(dt, this.t); this.draw(this.menu, dt); if (!$('#settings').open) this.hands(dt, [...document.querySelectorAll('.poster, #back:not([hidden])')]);
      const h = this.tracker.keyboard ? 'Mit den Zifferntasten wählen' : this.tracker.stats.light < 0.16 ? 'Es ist zu dunkel. Macht bitte mehr Licht an.' : !P.some((p) => p.present) ? 'Stellt euch vor die Kamera' : P.some((p) => p.present && p.S > 0.42) ? 'Geht einen Schritt zurück' : this.ask || 'Hand heben und auf ein Spiel halten';
      if ($('#hint').textContent !== h) $('#hint').textContent = h;
    } else {
      if (this.state === 'ready') this.ready(dt);
      if (this.state === 'play') { this.gone = P.some((p) => p.present) ? 0 : (this.gone || 0) + dt; if (this.gone > 2.5) this.go('pause'); }
      if (this.state === 'pause') { this.ui.banner('Pause'); $('#banner').classList.remove('go'); if (P.some((p) => p.present)) { this.back = (this.back || 0) + dt; if (this.back > 0.8) { this.back = 0; this.gone = 0; this.go('play'); this.ui.banner('Weiter!'); } } }
      if (this.state !== 'pause' && this.game) { this.game.update(this.state === 'result' ? dt : dt, this.state === 'play'); if (this.state === 'play' && this.game.over) this.finish(); }
      if (this.game) this.draw(this.game, dt);
      if (this.state === 'result') this.hands(dt, [...document.querySelectorAll('#again .big:not([hidden])')]);
    }
    if (this.state !== 'menu' && this.state !== 'result') this.ui.cur.forEach((c) => { c.hidden = true; });
    this.mirror(dt); if (!$('#debug').hidden) this.debug();
    // Wird das Bild zäh, sinkt die Auflösung ein Stück.
    if (!document.hidden && raw < 0.3) { this.avg = damp(this.avg ?? raw, raw, 1, dt); this.slow = this.avg > 0.024 ? this.slow + dt : 0; if (this.slow > 3 && this.scale > 0.55) { this.scale -= 0.12; this.slow = 0; this.resize(); } }
  }
  draw(g) {
    const flat = $('#flat'); flat.hidden = !g.paint; if (g.paint) { g.paint(this.fg ||= flat.getContext('2d')); return; }
    const v = g.views || [g], n = v.length;
    v.forEach((q, i) => { const w = this.w / n; this.r.setViewport(i * w, 0, w, this.h); this.r.setScissor(i * w, 0, w, this.h); q.cam.aspect = w / this.h; q.cam.updateProjectionMatrix(); q.render(this.r); });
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
    if (here < P.length && this.state !== 'menu') return 'Einer fehlt im Bild';
    for (const j of T.owner || []) { const a = j >= 0 && T.raw[j] ? framing(T.raw[j]) : ''; if (a) return a; }
    return '';
  }
  skeleton(c, w, h, lw) {
    const g = c.getContext('2d'); g.save(); g.translate(w, 0); g.scale(-1, 1); g.drawImage(this.tracker.video, 0, 0, w, h); g.lineCap = 'round'; g.lineWidth = lw;
    this.tracker.raw.forEach((l, j) => { const i = this.tracker.owner?.indexOf(j) ?? -1; g.strokeStyle = i < 0 ? '#ffffff88' : HEROES[i].color; for (const [a, b] of [[11, 12], [11, 23], [12, 24], [23, 24], [11, 13], [13, 15], [12, 14], [14, 16], [23, 25], [25, 27], [24, 26], [26, 28], [0, 11], [0, 12]]) { if (Math.min(l[a].visibility ?? 1, l[b].visibility ?? 1) < 0.3) continue; g.beginPath(); g.moveTo(l[a].x * w, l[a].y * h); g.lineTo(l[b].x * w, l[b].y * h); g.stroke(); } });
    g.restore();
  }
  debug() {
    const c = $('#debug'), v = this.tracker.video, s = this.tracker.stats; if (v.readyState >= 2) { c.width = 960; c.height = Math.round((960 * v.videoHeight) / v.videoWidth); this.skeleton(c, c.width, c.height, 8); c.style.objectFit = 'contain'; }
    const f = (x) => (x ?? 0).toFixed(2);
    $('#stats').textContent = `Kamera ${s.fps}/s, Erkennung ${s.ms.toFixed(0)} ms (${s.delegate}, ${s.mode}, ${this.tracker.model === 'full' ? 'genau' : 'schnell'})\nBild ${(1 / (this.avg || 1)).toFixed(0)}/s, Auflösung ${Math.round(this.scale * 100)} %, Licht ${f(s.light)}\n` + this.tracker.players.slice(0, this.count).map((p, i) => `\n${this.names[i]}: ${p.present ? 'da' : 'weg'}, Beine ${p.legsVisible ? 'sichtbar' : 'nicht sichtbar'}\nTempo ${f(p.effort)}  Schritte/s ${f(p.cadence)}\nHöhe ${f(p.lift)}  Seite ${f(p.offset)} (${p.lane})  Ducken ${p.duck ? 'ja' : 'nein'}\nFaust ${f(p.hand.l.speed)} / ${f(p.hand.r.speed)}  Schwung ${f(p.hand.l.peak)} / ${f(p.hand.r.peak)}`).join('\n');
  }
}
window.app = new App();
