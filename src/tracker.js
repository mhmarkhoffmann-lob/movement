import { Motion, assign } from './motion.js';

export class Tracker {
  constructor() {
    this.players = [new Motion(0), new Motion(1)];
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
    this.players.forEach((p) => p.reset());
  }

  async loadModel() {
    if (this.ready) return;
    // Das genauere Modell zuerst. Ist der Rechner dafür zu langsam, wechselt das Spiel von selbst auf das schnelle.
    this.model = this.model || 'full';
    const opts = { model: this.model, numPoses: 2 };
    try {
      await this.spawn(opts);
    } catch (e) {
      console.warn('Erkennung läuft auf der Seite statt im Worker:', e.message);
      const { createPose } = await import('./pose-core.js');
      this.local = await createPose(opts);
      this.stats.delegate = this.local.delegate; this.stats.mode = 'Seite';
    }
    this.ready = true;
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
    this.count = n;
    this.players.forEach((p) => p.reset());
  }

  // Allein spielen: Wer die Auswahl getroffen hat, bleibt dran. Die Erkennung sucht weiter zwei Körper,
  // damit jemand, der durchs Bild läuft, nicht mit dem Kind verwechselt wird.
  solo(i) {
    const P = this.players, near = P.filter((p) => p.present).sort((a, b) => b.S - a.S)[0];
    const me = P[i] || near || P[0];
    if (me !== P[0]) { P.reverse(); P.forEach((p, k) => { p.index = k; }); }
    this.count = 1; P[1].reset();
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
        const bitmap = await this.shrink(v, w, h);
        this.worker.postMessage({ type: 'frame', bitmap, ts: now }, [bitmap]);
      } catch (e) { this.busy = false; }
    } else {
      const t0 = performance.now();
      const r = this.local.detect(v, now);
      this.result({ ...r, ts: now, ms: performance.now() - t0 });
    }
  }

  // Nicht jeder Browser (etwa ein älteres Safari) verkleinert ein Video direkt, dann geht es über eine Zeichenfläche
  async shrink(v, w, h) {
    if (!this.pad) try { return await createImageBitmap(v, { resizeWidth: w, resizeHeight: h, resizeQuality: 'low' }); } catch { this.pad = document.createElement('canvas'); }
    this.pad.width = w; this.pad.height = h; this.pad.getContext('2d').drawImage(v, 0, 0, w, h);
    return createImageBitmap(this.pad);
  }

  result({ poses, world, ts, ms }) {
    const t = ts / 1000, aspect = this.video.videoWidth / this.video.videoHeight;
    this.raw = poses;
    const map = assign(poses, this.players, this.count, t);
    map.forEach((j, i) => { if (j >= 0) this.players[i].update(poses[j], world[j], aspect, t); });
    this.owner = map;
    this.frames.push(ts); while (this.frames.length && ts - this.frames[0] > 1000) this.frames.shift();
    this.stats.fps = this.frames.length; this.stats.ms += (ms - this.stats.ms) * 0.1; this.stats.poses = poses.length;
    if (this.model === 'full') { this.slow = Math.max(0, (this.slow || 0) + (ms > 30 ? Math.min(ms, 400) : -3 * ms)); if (this.slow > 3000) this.lighter(); }
  }

  // Dauert die Erkennung zu lange, lieber schneller als genauer
  async lighter() {
    this.model = 'lite'; this.onLighter?.();
    const opts = { model: 'lite', numPoses: 2 };
    if (this.worker) { try { await this.spawn(opts); } catch (e) { console.warn('Schnelles Modell:', e.message); } return; }
    const old = this.local; this.ready = false;
    try { this.local = await (await import('./pose-core.js')).createPose(opts); old.close(); this.stats.ms = 0; } catch (e) { console.warn(e); }
    this.ready = true;
  }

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

  fake(t) {
    const K = this.keys;
    const set = (p, run, l, r, d) => {
      p.present = true; p.lastSeen = t; p.effort += ((run ? 0.85 : 0) - p.effort) * 0.08;
      p.lane = l ? -1 : r ? 1 : 0; p.offset += (p.lane * 0.9 - p.offset) * 0.15; p.duck = d; p.lift = d ? -0.5 : 0; p.legsVisible = true; p.camX = this.count === 1 ? 0.5 : p.index ? 0.7 : 0.3;
      const s = Math.sin(t * 9) * p.effort;
      p.hand.l.upper = -0.35; p.hand.l.fore = -0.35 - 0.6 * s; p.hand.r.upper = 0.35; p.hand.r.fore = 0.35 + 0.6 * s; p.tilt = p.offset * 0.1;
      p.hand.l.rel = { x: -0.7, y: 0.8 }; p.hand.r.rel = { x: 0.7, y: 0.8 };
    };
    set(this.players[0], K.has('Space'), K.has('ArrowLeft'), K.has('ArrowRight'), K.has('ArrowDown'));
    if (this.count === 2) set(this.players[1], K.has('ShiftLeft'), K.has('KeyA'), K.has('KeyD'), K.has('KeyS'));
    else this.players[1].present = false;
  }
}
