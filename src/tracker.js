import { Motion } from './motion.js';
import { Crew } from './crew.js';
import { Lock } from './lock.js';
import { Crowd } from './crowd.js';

export class Tracker {
  constructor() {
    this.players = [0, 1, 2, 3].map((i) => new Motion(i));
    this.lock = new Lock(); // hält die Spieler fest, siehe lock.js
    this.crew = null; // gesetzt in den Spielen für mehrere, siehe crew.js
    this.crowd = null; // gesetzt in den Spielen für kleine Kinder: Jeder im Bild spielt mit, siehe crowd.js
    this.count = 2;
    this.video = document.createElement('video');
    this.video.muted = true; this.video.playsInline = true;
    this.stats = { fps: 0, ms: 0, delegate: '-', mode: '-', light: 1, poses: 0 };
    this.raw = [];
    this.busy = false; this.ready = false; this.keyboard = false;
    this.lastVideoTime = -1; this.frames = []; this.lastLight = 0;
    this.keys = new Set();
    addEventListener('keydown', (e) => { if (!e.repeat) this.key(e.code, true); });
    addEventListener('keyup', (e) => this.key(e.code, false));
    addEventListener('blur', () => this.keys.clear());
  }

  async cameras() {
    const d = await navigator.mediaDevices.enumerateDevices();
    return d.filter((x) => x.kind === 'videoinput');
  }

  async openCamera(deviceId) {
    this.stream?.getTracks().forEach((t) => t.stop());
    const want = { width: { ideal: 1280 }, height: { ideal: 720 }, frameRate: { ideal: 30 } };
    if (deviceId) want.deviceId = { exact: deviceId }; else want.facingMode = 'user'; // am Tablet die Kamera neben dem Bildschirm
    try { this.stream = await navigator.mediaDevices.getUserMedia({ video: want, audio: false }); }
    catch (e) {
      if (!deviceId || e.name === 'NotAllowedError') throw e;
      delete want.deviceId; // gemerkte Kamera ist gerade nicht da
      this.stream = await navigator.mediaDevices.getUserMedia({ video: want, audio: false });
    }
    this.video.srcObject = this.stream;
    await this.video.play();
    this.deviceId = this.stream.getVideoTracks()[0].getSettings().deviceId;
    this.players.forEach((p) => { p.reset(); p.lock = null; }); this.lock.clear();
  }

  async loadModel() {
    if (this.ready) return;
    // Das genauere Modell zuerst. Ist der Rechner dafür zu langsam, wechselt das Spiel von selbst auf das schnelle.
    this.model = this.model || 'full';
    const opts = this.opts();
    try {
      await this.spawn(opts);
    } catch (e) {
      console.warn('Erkennung läuft auf der Seite statt im Worker:', e.message);
      const { createPose } = await import('./pose-core.js');
      this.local = await createPose(opts);
      this.stats.delegate = this.local.delegate; this.stats.mode = 'Seite';
    }
    this.many = opts.halves; this.kind = this.want; this.ready = true; this.tune();
  }

  // Für mehrere: schnelles Modell und zwei Bildausschnitte. Gesucht wird ein Körper mehr als zu zweit nötig, damit ein Zuschauer keinen Platz belegt.
  opts() { const many = !!this.crew; return { model: many ? 'lite' : this.model, numPoses: this.crowd ? 4 : 3, halves: many, helper: !many && !this.crowd }; }
  get want() { return this.crew ? 'crew' : this.crowd ? 'crowd' : 'pair'; }
  // Stellt die Erkennung auf ein oder zwei, drei oder vier Kinder um. Bis die neue bereit ist, läuft die alte weiter.
  async tune() {
    if (this.tuning || !this.ready) return; this.tuning = true;
    while (this.kind !== this.want) {
      const opts = this.opts(), kind = this.want; this.easier = false; this.slow = 0;
      if (this.worker) { try { await this.spawn(opts); } catch (e) { console.warn('Erkennung umstellen:', e.message); break; } }
      else { const old = this.local; this.ready = false; try { this.local = await (await import('./pose-core.js')).createPose(opts); old.close(); this.stats.ms = 0; } catch (e) { console.warn(e); this.ready = true; break; } this.ready = true; }
      this.many = opts.halves; this.kind = kind;
    }
    this.tuning = false;
  }

  // Startet die Erkennung in einem eigenen Worker und ersetzt den alten erst, wenn der neue bereit ist
  spawn(opts) {
    return new Promise((ok, no) => {
      const w = new Worker(new URL('./pose-worker.js', import.meta.url), { type: 'module' });
      // Über das Internet müssen erst gut 20 MB laden, vom eigenen Rechner nicht
      const local = ['localhost', '127.0.0.1'].includes(location.hostname);
      const timer = setTimeout(() => { w.terminate(); no(new Error('Worker antwortet nicht')); }, local ? 25000 : 180000);
      const fail = (m) => { clearTimeout(timer); w.terminate(); no(new Error(m)); };
      w.onerror = (e) => fail(e.message);
      w.onmessage = ({ data }) => {
        if (data.type === 'ready') {
          clearTimeout(timer); this.worker?.terminate(); this.worker = w; this.busy = false;
          this.stats.delegate = data.delegate; this.stats.mode = 'Worker'; this.stats.ms = 0;
          w.onerror = null; w.onmessage = (m) => this.onWorker(m.data); ok();
        } else if (data.type === 'error') fail(data.message);
      };
      w.postMessage({ type: 'init', opts });
    });
  }

  setCount(n) {
    this.count = n; this.crew = this.crowd = null; this.tune();
    this.players.forEach((p, i) => { p.reset(); if (i >= n) p.lock = null; });
  }

  // Spiele für mehrere: Der Platz gehört zur Farbe, von links nach rechts
  setCrew(n) { this.count = n; this.crowd = null; this.crew = new Crew(n); this.players.forEach((p) => { p.reset(); p.lock = null; }); this.tune(); }

  // Spiele für kleine Kinder: Wer da ist, spielt mit, wer geht, fehlt nicht. Hier gibt es keine Zuschauer.
  setCrowd(n) { this.count = n; this.crew = null; this.crowd = new Crowd(n); this.lock.clear(); this.players.forEach((p) => { p.reset(); p.lock = null; }); this.tune(); }

  // Allein spielen: Wer die Auswahl getroffen hat, bleibt dran. Die Erkennung sucht weiter mehrere Körper,
  // damit jemand, der durchs Bild läuft oder auf der Couch sitzt, nicht mit dem Kind verwechselt wird.
  solo(i) {
    const P = this.players, near = P.filter((p) => p.present).sort((a, b) => b.S - a.S)[0];
    const me = P[i] || near || P[0];
    if (me !== P[0]) { const k = P.indexOf(me); [P[0], P[k]] = [P[k], P[0]]; P.forEach((p, k) => { p.index = k; }); }
    this.count = 1; P[1].reset(); P[1].lock = null;
  }

  setEasy(v) { this.players.forEach((p) => { p.easy = v; }); }

  onWorker(d) {
    this.busy = false;
    if (d.type === 'result') this.result(d);
    else if (d.type === 'error') console.warn('Erkennung:', d.message);
  }

  async tick(now) {
    if (this.keyboard) return this.fake(now / 1000);
    const t = now / 1000;
    this.players.forEach((p) => p.lost(t));
    const v = this.video;
    if (!this.ready || this.busy || v.readyState < 2 || v.currentTime === this.lastVideoTime) return;
    this.lastVideoTime = v.currentTime;
    if (now - this.lastLight > 1500) { this.lastLight = now; this.measureLight(); }
    if (this.worker) {
      this.busy = true;
      try {
        const h = 360, w = Math.round((h * v.videoWidth) / v.videoHeight);
        this.look(v, now); const bitmap = await this.shrink(v, w, h, this.covers(t));
        this.worker.postMessage({ type: 'frame', bitmap, ts: now, easier: this.easier, ...this.seek(t) }, [bitmap]);
      } catch (e) { this.busy = false; }
    } else {
      const t0 = performance.now();
      this.look(v, now); const hide = this.covers(t), h = 360, w = Math.round((h * v.videoWidth) / v.videoHeight);
      const k = this.seek(t), r = this.local.detect(hide.length ? this.paint(v, w, h, hide) : v, now, this.easier, k.seek, k.skip);
      this.result({ ...r, ts: now, ms: performance.now() - t0 });
    }
  }

  // Nicht jeder Browser (etwa ein älteres Safari) verkleinert ein Video direkt, dann geht es über eine Zeichenfläche
  async shrink(v, w, h, hide) {
    if (hide.length) return createImageBitmap(this.paint(v, w, h, hide));
    if (!this.direct) try { return await createImageBitmap(v, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' }); } catch { this.direct = 'geht nicht'; }
    return createImageBitmap(this.paint(v, w, h, []));
  }
  // Kamerabild mit abgedeckten Zuschauern
  paint(v, w, h, hide) {
    const c = (this.pad ||= document.createElement('canvas')); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; }
    const g = (this.padG ||= c.getContext('2d')); g.drawImage(v, 0, 0, w, h); g.fillStyle = '#777';
    for (const b of hide) g.fillRect(b.x0 * w, b.y0 * h, (b.x1 - b.x0) * w, (b.y1 - b.y0) * h);
    return c;
  }
  // Zu zweit fehlt einer: Der Gefundene wird in einem zweiten Suchbild übermalt. Fehlt der andere länger, wird seltener gesucht.
  seek(t) {
    const l = this.alone >= 0 && this.raw[this.alone]; if (!l) return {};
    const away = this.players.slice(0, 2).some((p) => t - p.lastSeen > 4); this.beat = (this.beat || 0) + 1;
    if (away && this.beat % 4) return {}; return { seek: [l.map(({ x, y }) => ({ x, y }))], skip: this.stats.ms > 40 && this.beat % 2 === 1 };
  }
  covers(t) {
    if (this.crowd) return [];
    const L = this.lock, missing = this.players.slice(0, this.count).some((p) => !(p.present && t - p.lastSeen < 0.4));
    return L.covers(t, this.video.videoWidth / this.video.videoHeight, this.stats.poses >= 3, missing);
  }
  // Kleines Bild für die Kleidungsfarben, genau das Bild, das die Erkennung gerade bekommt. Allein im Bild reicht es selten.
  look(v, now) {
    this.px = null; if (this.crowd || !this.lock.want && now - (this.lookAt || 0) < (this.stats.poses > this.count || this.lock.people.length !== this.count ? 180 : 700)) return; this.lookAt = now;
    const c = (this.sc ||= document.createElement('canvas')), w = 160, h = Math.round((w * v.videoHeight) / v.videoWidth); if (c.height !== h || c.width !== w) { c.width = w; c.height = h; }
    const g = (this.sg ||= c.getContext('2d', { willReadFrequently: true })); g.drawImage(v, 0, 0, w, h); this.px = { data: g.getImageData(0, 0, w, h).data, w, h };
  }

  result({ poses, world, ts, ms, found = poses.length }) {
    const t = ts / 1000, aspect = this.video.videoWidth / this.video.videoHeight;
    this.raw = poses;
    const L = this.lock; let map;
    if (this.crowd) map = this.crowd.assign(poses, aspect, t);
    else {
      L.observe(poses, aspect, t, this.px);
      if (this.crew) { map = this.crew.assign(poses, aspect, t, L); const own = map.map((j) => (j < 0 ? null : L.people.find((k) => k.j === j))); L.mark(own.filter(Boolean), own.every(Boolean)); }
      else { map = L.assign(this.players.slice(0, this.count), aspect); this.passing(map, t); }
    }
    if (this.crew?.swapped) { this.crew.swapped = false; this.players.forEach((p) => p.reset()); }
    map.forEach((j, i) => { const p = this.players[i]; if (j < 0) return; const n = p.events.length; p.update(poses[j], world[j], aspect, t); if (p.lock?.mute > t) p.events.length = n; }); // solange zwei sich kreuzen, gehören Arme und Beine nicht sicher zu einem
    this.owner = map; this.alone = this.count === 2 && !this.crew && !this.crowd && map.filter((j) => j >= 0 && j < found).length === 1 ? map.find((j) => j >= 0 && j < found) : -1;
    this.frames.push(ts); while (this.frames.length && ts - this.frames[0] > 1000) this.frames.shift();
    this.stats.fps = this.frames.length; this.stats.ms += (ms - this.stats.ms) * 0.1; this.stats.poses = poses.length;
    if (this.many) { this.slow = Math.max(0, (this.slow || 0) + (ms > 48 ? Math.min(ms, 400) : -2 * ms)); if (this.slow > 3000) this.easier = true; return; }
    if (this.model === 'full' && this.alone < 0) { this.slow = Math.max(0, (this.slow || 0) + (ms > 30 ? Math.min(ms, 400) : -3 * ms)); if (this.slow > 3000) this.lighter(); }
  }

  // Laufen zwei aneinander vorbei, geht der Verdeckte im Spiel hinter dem anderen weiter, statt stehen zu bleiben oder zu verschwinden
  passing(map, t) {
    this.players.slice(0, this.count).forEach((p, i) => {
      const L = p.lock; if (!L) return;
      if (map[i] < 0 && L.hide !== undefined && p.present) { p.camX += (L.hide - p.camX) * 0.35; p.lastSeen = t; p.tilt = 0; p.duck = false; L.gap = true; }
      else if (map[i] >= 0 && (L.gap || L.body !== L.id) && p.present) { p.resume(); L.gap = false; }
      if (map[i] >= 0) L.body = L.id;
    });
  }

  // Dauert die Erkennung zu lange, lieber schneller als genauer
  lighter() { this.model = 'lite'; this.onLighter?.(); this.kind = null; this.tune(); }

  measureLight() {
    const c = this.lc ||= Object.assign(document.createElement('canvas'), { width: 16, height: 9 });
    const g = this.lg ||= c.getContext('2d', { willReadFrequently: true });
    g.drawImage(this.video, 0, 0, 16, 9);
    const d = g.getImageData(0, 0, 16, 9).data;
    let s = 0; for (let i = 0; i < d.length; i += 4) s += d[i] * 0.3 + d[i + 1] * 0.59 + d[i + 2] * 0.11;
    this.stats.light = s / (d.length / 4) / 255;
  }

  // Tastatur zum Ausprobieren ohne Kamera.
  key(code, down) {
    if (down) this.keys.add(code); else this.keys.delete(code);
    if (!this.keyboard || !down) return;
    const [a, b] = this.players;
    if (code === 'ArrowUp') a.emit('jump');
    if (code === 'KeyW') b.emit('jump');
    if (code === 'Enter') { this.swing = !this.swing; const hand = this.swing ? 'l' : 'r'; a.emit('punch', { hand, power: 0.7 }); a.emit('throw', { hand, power: 0.6, side: 0 }); }
    if (code === 'KeyE') { this.swing = !this.swing; const hand = this.swing ? 'l' : 'r'; b.emit('punch', { hand, power: 0.7 }); b.emit('throw', { hand, power: 0.6, side: 0 }); }
  }

  // Spiele für mehrere ohne Kamera: 1 bis 4 halten = nach vorne rennen, Leertaste = alle laufen, Enter = alle paddeln,
  // Q W E R = einzeln laufen, Pfeile = lehnen und ducken
  fakeCrew(t) {
    const K = this.keys, c = this.crew, x = K.has('ArrowLeft') ? -1 : K.has('ArrowRight') ? 1 : 0; c.t = t; c.count = c.n;
    this.players.slice(0, c.n).forEach((p, i) => {
      const s = c.slots[i], go = K.has(`Digit${i + 1}`), run = K.has('Space') || K.has(['KeyQ', 'KeyW', 'KeyE', 'KeyR'][i]), pad = K.has('Enter');
      p.present = true; p.lastSeen = s.seen = t; p.legsVisible = true; p.camX = (i + 1) / (c.n + 1); p.effort += ((run ? 0.85 : 0) - p.effort) * 0.12; p.duck = K.has('ArrowDown'); p.lift = p.duck ? -0.5 : 0; p.tilt = (p.tilt || 0) + (x * 0.3 - (p.tilt || 0)) * 0.15; p.offset = p.tilt * 2;
      s.near += ((go ? 1.6 : 1) - s.near) * 0.09; s.front = s.near > (s.front ? 1.2 : 1.32); s.hx = s.x = p.camX; s.move = run || go || pad ? 3 : 0.2;
      const h = pad ? Math.sin(t * 8) : 0; for (const q of ['l', 'r']) { const m = q === 'l' ? -1 : 1; p.hand[q].rel = { x: m * 0.5, y: pad ? 0.25 + h * 0.45 : 0.85 }; p.hand[q].upper = m * (pad ? 1 - h * 0.5 : 0.35); p.hand[q].fore = p.hand[q].upper; }
    });
  }

  fake(t) {
    if (this.crew) return this.fakeCrew(t);
    const K = this.keys;
    const set = (p, run, l, r, d) => {
      p.present = true; p.lastSeen = t; p.effort += ((run ? 0.85 : 0) - p.effort) * 0.08;
      p.lane = l ? -1 : r ? 1 : 0; p.offset += (p.lane * 0.9 - p.offset) * 0.15; p.duck = d; p.lift = d ? -0.5 : 0; p.legsVisible = true; p.camX = this.count === 1 || this.crowd ? 0.5 : p.index ? 0.7 : 0.3;
      const s = Math.sin(t * 9) * p.effort;
      p.hand.l.upper = -0.35; p.hand.l.fore = -0.35 - 0.6 * s; p.hand.r.upper = 0.35; p.hand.r.fore = 0.35 + 0.6 * s; p.tilt = p.offset * 0.1;
      p.hand.l.rel = { x: -0.7, y: 0.8 }; p.hand.r.rel = { x: 0.7, y: 0.8 };
    };
    set(this.players[0], K.has('Space'), K.has('ArrowLeft'), K.has('ArrowRight'), K.has('ArrowDown'));
    if (this.count === 2) set(this.players[1], K.has('ShiftLeft'), K.has('KeyA'), K.has('KeyD'), K.has('KeyS'));
    else this.players[1].present = false;
  }
}
