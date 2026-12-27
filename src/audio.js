// Musik und Geräusche werden live erzeugt, nur die Ansagen sind Aufnahmen.
import { Beutel, RAND, STUECKE, laden, spiel, stueck } from './klassik.js';
import { LINES, clips } from './voice.js';
const N = (n) => 440 * 2 ** ((n - 69) / 12);
const SONGS = {
  menu: { bpm: 100, bass: [48, 0, 0, 55, 0, 0, 52, 0, 53, 0, 0, 60, 0, 0, 55, 0], lead: [72, 0, 76, 0, 79, 0, 76, 0, 77, 0, 81, 0, 79, 0, 0, 0], drums: 'x...h...x...h...' },
  run: { bpm: 152, bass: [48, 0, 48, 55, 0, 48, 0, 55, 53, 0, 53, 60, 0, 55, 0, 59], lead: [76, 0, 79, 0, 84, 0, 83, 79, 81, 0, 79, 77, 76, 0, 74, 0, 76, 0, 79, 0, 84, 0, 86, 84, 83, 0, 79, 0, 84, 0, 0, 0], drums: 'x.h.s.h.x.h.s.hh' },
  ice: { bpm: 148, bass: [45, 0, 45, 52, 0, 45, 0, 52, 41, 0, 41, 48, 0, 43, 0, 47], lead: [69, 0, 76, 0, 74, 72, 0, 71, 72, 0, 77, 0, 76, 0, 72, 0, 69, 0, 76, 0, 81, 79, 0, 76, 77, 0, 74, 0, 76, 0, 0, 0], drums: 'x.h.s.h.x.x.s.hh' },
  volcano: { bpm: 156, bass: [40, 40, 0, 40, 0, 40, 43, 0, 45, 45, 0, 45, 0, 47, 46, 0], lead: [64, 0, 67, 0, 71, 0, 70, 0, 69, 0, 67, 64, 0, 0, 62, 0, 64, 0, 67, 0, 71, 0, 76, 0, 74, 0, 71, 69, 71, 0, 0, 0], drums: 'x.hxs.h.xxh.s.hs' },
  lab: { bpm: 144, bass: [48, 0, 60, 0, 51, 0, 63, 0, 53, 0, 65, 0, 54, 0, 55, 0], lead: [72, 75, 0, 79, 0, 78, 77, 0, 75, 0, 72, 0, 70, 0, 72, 0, 84, 0, 82, 79, 0, 75, 0, 77, 78, 79, 0, 0, 72, 0, 0, 0], drums: 'x.hhs.h.x.hhs.sh' },
  space: { bpm: 138, bass: [41, 0, 0, 41, 48, 0, 0, 48, 43, 0, 0, 43, 50, 0, 47, 0], lead: [77, 81, 84, 88, 84, 81, 77, 0, 79, 83, 86, 91, 86, 83, 79, 0, 76, 79, 84, 88, 84, 79, 76, 0, 74, 79, 83, 86, 83, 79, 74, 0], drums: 'x..hs..hx.xhs..h' },
  jungle: { bpm: 146, bass: [43, 0, 43, 0, 50, 43, 0, 50, 48, 0, 48, 0, 50, 0, 53, 50], lead: [67, 0, 70, 72, 0, 74, 0, 72, 70, 0, 67, 0, 65, 67, 0, 0, 74, 0, 77, 79, 0, 77, 0, 74, 72, 0, 74, 70, 67, 0, 0, 0], drums: 'xhxhs.xhx.xhsxhh' },
  glide: { bpm: 172, bass: [45, 45, 0, 45, 0, 45, 48, 0, 41, 41, 0, 41, 0, 43, 43, 47], lead: [69, 0, 72, 76, 0, 81, 0, 79, 0, 76, 0, 72, 74, 0, 76, 0, 69, 0, 72, 77, 0, 84, 0, 83, 0, 79, 0, 76, 74, 76, 0, 0], drums: 'x.hxs.hhx.hxs.hs' },
  bowling: { bpm: 112, bass: [45, 0, 0, 52, 0, 0, 45, 0, 41, 0, 0, 48, 0, 0, 43, 0], lead: [69, 0, 0, 72, 0, 76, 0, 0, 77, 0, 76, 0, 72, 0, 71, 0], drums: 'x..hs..hx.xhs..h' },
  gulls: { bpm: 120, bass: [43, 0, 0, 50, 0, 50, 47, 0, 48, 0, 0, 55, 0, 50, 0, 0], lead: [67, 0, 71, 74, 0, 71, 0, 0, 72, 0, 76, 79, 0, 76, 74, 0], drums: 'x.hhs.h.x.xhs.hh' },
  klotz: { bpm: 126, bass: [48, 0, 0, 48, 0, 55, 0, 0, 57, 0, 0, 57, 0, 52, 0, 0, 53, 0, 0, 53, 0, 60, 0, 0, 55, 0, 0, 55, 0, 50, 52, 0], lead: [79, 0, 79, 76, 0, 72, 0, 74, 76, 0, 0, 81, 0, 79, 0, 0, 77, 0, 77, 81, 0, 84, 0, 81, 79, 0, 74, 0, 71, 0, 0, 0], drums: 'x..hs.h.x.xhs..h' },
  klotz2: { bpm: 124, bass: [45, 0, 45, 0, 0, 52, 0, 45, 50, 0, 50, 0, 0, 57, 0, 50, 48, 0, 48, 0, 0, 55, 0, 48, 52, 0, 52, 0, 0, 47, 0, 44], lead: [0, 69, 0, 72, 76, 0, 74, 0, 0, 77, 0, 74, 69, 0, 0, 0, 0, 67, 0, 72, 76, 0, 79, 0, 80, 0, 76, 0, 71, 0, 0, 0], drums: 'x.h.s.hxx.h.s.hh' },
  boxing: { bpm: 132, bass: [40, 40, 0, 40, 43, 0, 40, 0, 45, 45, 0, 45, 47, 0, 43, 0], lead: [0, 0, 64, 0, 67, 0, 71, 0, 0, 0, 69, 67, 64, 0, 0, 0], drums: 'x.hxs.h.x.hxs.hs' },
};
// Jede der zehn Strecken von Blitzgleiter hat ihr eigenes Stück: Vorlage, Tonhöhe, Tempo
[['glide', 0, 160], ['gulls', 5, 158], ['ice', 3, 162], ['space', -2, 160], ['volcano', 0, 170], ['run', 2, 168], ['lab', -3, 172], ['ice', -4, 178], ['jungle', 1, 176], ['glide', 3, 188]].forEach(([from, up, bpm], k) => {
  const s = SONGS[from], move = (l) => l.map((n) => n && n + up); SONGS[`glide${k + 1}`] = { ...s, bpm, bass: move(s.bass), lead: move(s.lead), drums: SONGS.glide.drums };
});

// Ebenso die zehn Level der übrigen Spiele, das Schlagzeug kommt aus der Vorlage
const pieces = (id, list) => list.forEach(([from, up, bpm], k) => { const s = SONGS[from], move = (l) => l.map((n) => n && n + up); SONGS[`${id}${k + 1}`] = { ...s, bpm, bass: move(s.bass), lead: move(s.lead) }; });
pieces('run', [['run', 0, 148], ['ice', 0, 148], ['jungle', 0, 148], ['lab', 0, 148], ['gulls', -3, 150], ['volcano', 0, 156], ['space', 0, 148], ['jungle', -3, 158], ['space', 3, 162], ['run', 3, 170]]);
pieces('bowling', [['bowling', 0, 112], ['bowling', 3, 116], ['gulls', 5, 118], ['space', -2, 122], ['jungle', 0, 124], ['gulls', 0, 126], ['space', 0, 130], ['lab', 0, 134], ['volcano', 0, 138], ['run', 0, 146],
  ['gulls', 3, 122], ['bowling', 5, 124], ['run', -3, 126], ['ice', 0, 128], ['lab', -3, 130], ['space', 3, 130], ['gulls', -2, 132], ['space', -4, 134], ['volcano', 3, 136], ['ice', -4, 138],
  ['jungle', 3, 138], ['ice', 3, 140], ['space', 1, 140], ['gulls', 7, 142], ['lab', 2, 144], ['jungle', -2, 144], ['space', 5, 146], ['volcano', -3, 148], ['run', 5, 150], ['boxing', 0, 154],
  ['lab', 4, 128], ['gulls', 2, 129], ['space', -1, 130], ['ice', 3, 131], ['ice', -2, 132], ['run', 5, 133], ['volcano', -3, 134], ['boxing', 3, 135], ['jungle', 4, 136], ['bowling', 2, 137], ['gulls', -4, 138], ['space', 5, 139], ['volcano', 2, 140], ['boxing', 5, 141], ['run', -2, 142], ['ice', 5, 143], ['jungle', -4, 144], ['volcano', 5, 145], ['space', 4, 146], ['run', 2, 147]]);
pieces('boxing', [['boxing', 0, 132], ['boxing', 3, 134], ['space', -5, 136], ['jungle', 0, 140], ['lab', 0, 142], ['ice', 0, 146], ['space', 0, 148], ['boxing', 5, 150], ['volcano', 0, 154], ['boxing', 0, 160]]);
pieces('gulls', [['gulls', 0, 120], ['gulls', -2, 122], ['gulls', 3, 126], ['ice', 0, 128], ['jungle', 0, 130], ['volcano', 0, 134], ['space', -3, 134], ['lab', 2, 138], ['ice', -4, 144], ['gulls', 5, 150]]);

// Musik der Einsätze von Wolkenjäger. Nach zehn Leveln kehrt jedes Stück in anderer Tonhöhe und etwas schneller zurück.
[['gulls', 5, 150], ['jungle', 0, 150], ['volcano', 3, 158], ['volcano', 0, 164], ['space', 0, 158], ['ice', 2, 160], ['jungle', -3, 162], ['lab', 2, 164], ['volcano', -4, 168], ['glide', 5, 176]].forEach(([from, up, bpm], k) => { const s = SONGS[from], move = (l) => l.map((n) => n && n + up); for (let r = 0; r < 5; r++) { const lift = [0, 2, -2, 3, -3][r]; SONGS[`sky${r * 10 + k + 1}`] = { ...s, bpm: bpm + r * 2, bass: move(s.bass).map((n) => n && n + lift), lead: move(s.lead).map((n) => n && n + lift), drums: SONGS.glide.drums }; } });

// Musik der zehn Welten von Klotz-Wumms: zwei eigene Stücke in wechselnder Tonhöhe, von Level zu Level schneller
[['klotz', 0], ['klotz', 5], ['klotz2', 0], ['klotz2', 3], ['klotz', -2], ['klotz2', -3], ['klotz2', 2], ['klotz', 3], ['klotz2', -1], ['klotz', 2]].forEach(([from, up], k) => { const s = SONGS[from], move = (l) => l.map((n) => n && n + up); SONGS[`klotz-${k + 1}`] = { ...s, bpm: 122 + k * 4, bass: move(s.bass), lead: move(s.lead) }; });

// Spiele für Kleine: Bei Ballon-Platzen spielen die Kinder die Melodie selbst, darum liegt darunter nur ein ruhiger Takt
for (const [k, bpm] of [[1, 100], [2, 92], [3, 96]]) SONGS[`klein${k}`] = { bpm, bass: [48, 0, 0, 0, 55, 0, 0, 0, 48, 0, 0, 0, 43, 0, 0, 0], lead: [0], drums: 'x...h...x...h.h.' };
SONGS.klein5 = { bpm: 126, bass: [43, 0, 50, 0, 43, 0, 50, 0, 48, 0, 55, 0, 50, 0, 45, 0], lead: [67, 0, 71, 0, 74, 0, 71, 0, 72, 0, 76, 0, 74, 0, 0, 0, 67, 0, 71, 0, 74, 0, 79, 0, 78, 0, 74, 0, 67, 0, 0, 0], drums: 'x.h.x.h.x.h.x.hh' };
SONGS.klein4 = { bpm: 112, bass: [48, 0, 0, 55, 0, 0, 52, 0, 53, 0, 0, 60, 0, 0, 55, 0], lead: [76, 0, 0, 79, 0, 0, 76, 0, 72, 0, 74, 0, 76, 0, 0, 0, 77, 0, 0, 81, 0, 0, 77, 0, 74, 0, 76, 0, 77, 0, 0, 0], drums: 'x...h..hx...h...' };

SONGS.klein6 = SONGS.klein4; SONGS.staffel = SONGS.run; SONGS.farbalarm = SONGS.gulls;
export class Sound {
  constructor() { this.music = this.klassik = true; this.disc = null; this.shelf = new Map(); this.bag = new Beutel(); this.track = this.queue = null; this.spot = this.skips = 0; this.fx = true; this.voice = true; this.step = 0; this.heat = 0; }
  start() {
    if (this.c) return this.c.resume();
    try { navigator.audioSession.type = 'playback'; } catch { /* nur Safari: Ton auch bei stummgeschaltetem iPad */ }
    const c = (this.c = new AudioContext());
    // Nach App-Wechsel oder neuer Verbindung zum Fernseher hält das iPad den Ton an
    const wake = () => { if (!document.hidden && c.state !== 'running') c.resume().catch(() => {}); }; addEventListener('pointerdown', wake); document.addEventListener('visibilitychange', wake);
    this.out = c.createDynamicsCompressor(); this.out.connect(c.destination);
    this.bus = c.createGain(); this.bus.gain.value = 0.9; this.bus.connect(this.out);
    this.mus = c.createGain(); this.mus.gain.value = 0.32; this.mus.connect(this.out);
    // Musik weicht kräftigen Schlägen kurz aus, ein künstlicher Raum gibt Siegen und Treffern Weite
    this.side = c.createGain(); this.mus.disconnect(); this.mus.connect(this.side).connect(this.out);
    const len = Math.round(c.sampleRate * 1.6), ir = c.createBuffer(2, len, c.sampleRate); for (let k = 0; k < 2; k++) { const q = ir.getChannelData(k); for (let i = 0; i < len; i++) q[i] = (Math.random() * 2 - 1) * (1 - i / len) ** 3.2; }
    const room = c.createConvolver(), wet = c.createGain(); room.buffer = ir; wet.gain.value = 0.22; this.bus.connect(room); room.connect(wet).connect(this.out);
    const b = (this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.next = c.currentTime + 0.1;
    setInterval(() => this.schedule(), 60);
    window.speechSynthesis?.getVoices();
    this.takes = {}; for (const k in LINES) fetch(`assets/stimme/${k}.mp3`).then((r) => (r.ok ? r.arrayBuffer() : Promise.reject())).then((b) => c.decodeAudioData(b)).then((b) => { this.takes[k] = b; }).catch(() => {}); // fehlt eine Aufnahme, spricht der Mac
  }
  tone(f, t, len, { type = 'triangle', vol = 0.3, to = null, bus = this.bus, attack = 0.006 } = {}) {
    const o = this.c.createOscillator(), g = this.c.createGain();
    o.type = type; o.frequency.setValueAtTime(f, t); if (to) o.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.connect(g).connect(bus); o.start(t); o.stop(t + len + 0.02);
  }
  hiss(t, len, { vol = 0.25, f = 2000, q = 0.8, to = null, type = 'bandpass', bus = this.bus } = {}) {
    const s = this.c.createBufferSource(), g = this.c.createGain(), b = this.c.createBiquadFilter();
    s.buffer = this.noise; s.loop = true; b.type = type; b.Q.value = q; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + len);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    s.connect(b).connect(g).connect(bus); s.start(t, Math.random() * 0.5); s.stop(t + len + 0.02);
  }
  // Musik kurz leiser, damit ein Treffer sitzt
  pump(k = 0.35, len = 0.35) { if (!this.c) return; const g = this.side.gain, t = this.c.currentTime; g.cancelScheduledValues(t); g.setValueAtTime(k, t); g.linearRampToValueAtTime(1, t + len); }
  // heat von 0 bis 1: Mit jedem Level wird die Musik schneller und dichter
  song(name) {
    this.heat = 0; const w = stueck(name), same = this.track && w && spiel(name) === spiel(this.name);
    if (!same) { this.track = w ? w.id : null; this.spot = 0; if (this.queue) this.bag.rest.unshift(this.queue); this.queue = null; this.skips = 0; if (name !== 'menu') this.bag.weg(this.track); }
    if (this.name !== name) { this.name = name; this.step = 0; if (this.c) this.next = this.c.currentTime + 0.12; }
  }
  // Nach einer Runde läuft die Musik des Spiels weiter, nur ohne eigenes Stück kommt die vom Menü
  interlude() { if (!this.klassik || !this.track || this.name === 'menu') this.song('menu'); }
  load(id, keep = []) {
    // Entpackte Musik braucht viel Speicher, darum bleiben nur wenige Stücke liegen
    for (const [k, v] of this.shelf) if (v !== 'fehlt' && !keep.includes(k)) this.shelf.delete(k);
    this.shelf.set(id, 'lädt'); laden(id, this.c).then((b) => { if (this.shelf.has(id)) this.shelf.set(id, b); }, (e) => { console.warn('Musik:', e); this.shelf.set(id, 'fehlt'); });
  }
  // Spielt ein Stück ab der Stelle pos, das laufende hört im selben Moment auf
  put(id, rate, at, pos = 0) {
    const c = this.c, P = STUECKE[id], src = c.createBufferSource(), gain = c.createGain(); this.lift(at);
    src.buffer = this.shelf.get(id); src.loop = true; src.playbackRate.value = rate; if (!P.ende) { src.loopStart = RAND; src.loopEnd = RAND + P.sek; }
    gain.gain.value = 0.55 * (P.laut || 1); src.connect(gain).connect(this.mus); src.start(at, pos + (P.ende ? 0 : RAND)); this.disc = { id, src, gain, pos, rate, at };
  }
  lift(at = this.c.currentTime) { const d = this.disc; if (!d) return; d.gain.gain.setTargetAtTime(0, at, 0.08); d.src.stop(at + 0.4); this.disc = null; }
  // Klassik von der Datei: Jedes Spiel beginnt mit seinem Stück, danach kommen alle anderen gemischt, auch über Level und Runden hinweg.
  // Liefert false, wenn es für diese Musik kein Stück gibt oder es sich nicht laden ließ, dann spielt die elektronische.
  classic() {
    const c = this.c, now = c.currentTime, w = this.klassik && stueck(this.name), id = w && this.shelf.get(this.track) !== 'fehlt' ? this.track : null; let d = this.disc;
    if (d) { const s = Math.max(0, now - d.at); d.pos += s * d.rate; d.at = Math.max(d.at, now); }
    if (d && (d.id !== id || !this.music || document.hidden)) { this.spot = d.id === id ? d.pos : 0; this.lift(); d = null; }
    if (!id) return false; if (!this.music || document.hidden) return true;
    const rate = w.tempo + this.heat * 0.06, buf = this.shelf.get(id);
    if (!d) { if (!buf) this.load(id, [stueck('menu').id]); else if (buf !== 'lädt') { this.put(id, rate, now + 0.05, this.spot); this.spot = 0; } return true; }
    d.rate = rate; d.src.playbackRate.setTargetAtTime(rate, now, 0.4);
    const left = (STUECKE[id].sek - d.pos) / rate; if (this.name === 'menu') return true;
    if (left < 20 && (!this.queue || this.shelf.get(this.queue) === 'fehlt') && this.skips < 3) { if (this.queue) this.skips++; this.queue = this.bag.zieh(id); if (!this.shelf.get(this.queue)) this.load(this.queue, [id]); }
    if (left < 0.15) {
      if (typeof this.shelf.get(this.queue) === 'object') { this.put(this.queue, rate, now + Math.max(0.01, left)); this.track = this.queue; }
      else d.pos -= STUECKE[id].sek; // Das nächste Stück ist noch nicht da: dieses noch einmal
      if (this.track !== id || this.skips >= 3) { this.queue = null; this.skips = 0; }
    }
    return true;
  }
  schedule() {
    const s = SONGS[this.name], c = this.c;
    if (this.classic() || !s || !this.music || document.hidden) { this.next = c.currentTime + 0.1; return; }
    if (this.next < c.currentTime) this.next = c.currentTime + 0.05;
    const heat = this.heat, len = 60 / (s.bpm * (1 + heat * 0.12)) / 2;
    while (this.next < c.currentTime + 0.2) {
      const t = this.next, i = this.step++, b = s.bass[i % s.bass.length], l = s.lead[i % s.lead.length], d = s.drums[i % 16], m = this.mus;
      const rest = Math.floor(i / 64) % 2 === 1 && this.name !== 'menu';
      if (b) this.tone(N(b), t, len * 1.6, { type: 'triangle', vol: 0.55, bus: m });
      if (l) { this.tone(N(l - (rest ? 12 : 0)), t, len * 1.7, { type: 'square', vol: 0.09, bus: m }); this.tone(N(l), t, len * 2.6, { type: 'sine', vol: 0.16, bus: m }); }
      if (this.name !== 'menu') { // zusätzliche Stimmen, je höher das Level
        const root = s.bass[(i >> 3 << 3) % s.bass.length] || 48;
        if (heat > 0.15 && i % 2) this.tone(N(root + 24 + [0, 7, 12, 7][(i >> 1) % 4]), t, len * 0.9, { type: 'square', vol: 0.045, bus: m });
        if (heat > 0.4 && i % 16 === 0) [0, 7, 12].forEach((q) => this.tone(N(root + 12 + q), t, len * 15, { type: 'sawtooth', vol: 0.03, attack: 0.2, bus: m }));
        if (heat > 0.55 && d !== 'x' && d !== 's') this.hiss(t, 0.03, { vol: 0.1, f: 9500, type: 'highpass', bus: m });
      }
      if (i % 64 === 0 && i) this.hiss(t, 1.1, { vol: 0.2, f: 6500, type: 'highpass', bus: m });
      if (i % 64 > 59) this.hiss(t, 0.09, { vol: 0.2 + (i % 4) * 0.06, f: 1500 + (i % 4) * 300, bus: m });
      if (d === 'x') this.tone(130, t, 0.16, { type: 'sine', vol: 0.8, to: 45, bus: m });
      if (d === 's') this.hiss(t, 0.13, { vol: 0.35, f: 1900, bus: m });
      if (d === 'h') this.hiss(t, 0.04, { vol: 0.16, f: 8500, type: 'highpass', bus: m });
      this.next += len;
    }
  }
  play(n, k = 0) {
    if (!this.c || !this.fx) return;
    const t = this.c.currentTime, T = (...a) => this.tone(...a), H = (...a) => this.hiss(...a);
    const f = {
      coin: () => { const b = N(84 + [0, 2, 4, 7, 9, 12][Math.min(5, k)]); T(b, t, 0.09, { type: 'square', vol: 0.1 }); T(b * 1.335, t + 0.06, 0.22, { type: 'square', vol: 0.1 }); },
      jump: () => T(280, t, 0.24, { vol: 0.35, to: 760 }),
      slide: () => H(t, 0.35, { f: 3000, to: 700, vol: 0.3 }),
      hit: () => { T(170, t, 0.3, { type: 'sawtooth', vol: 0.3, to: 55 }); H(t, 0.2, { f: 500, vol: 0.5 }); },
      peng: () => { this.pump(0.15, 0.7); H(t, 0.07, { f: 3200, vol: 0.9 }); H(t + 0.02, 0.45, { f: 900, to: 140, vol: 0.9, type: 'lowpass' }); T(210, t, 0.35, { type: 'square', vol: 0.3, to: 38 }); T(620, t + 0.3, 0.12, { type: 'square', vol: 0.12, to: 440 }); T(440, t + 0.44, 0.3, { type: 'square', vol: 0.12, to: 200 }); },
      retry: () => { [67, 64, 60, 55].forEach((s, i) => T(N(s), t + i * 0.14, 0.2, { type: 'square', vol: 0.14 })); [60, 64, 67, 72].forEach((s, i) => T(N(s), t + 0.8 + i * 0.09, 0.2, { vol: 0.25 })); },
      level: () => { this.pump(0.2, 1.1); H(t, 0.5, { f: 1200, to: 7000, vol: 0.2 }); T(98, t + 0.55, 0.6, { type: 'sine', vol: 0.7, to: 40 }); [0, 4, 7, 12, 16, 19, 24].forEach((s, i) => { T(N(60 + s), t + i * 0.07, 0.25, { type: 'square', vol: 0.14 }); T(N(48 + s), t + i * 0.07, 0.3, { vol: 0.25 }); }); [72, 76, 79, 84].forEach((s) => T(N(s), t + 0.55, 0.7, { type: 'square', vol: 0.08 })); },
      pass: () => { T(N(76), t, 0.1, { vol: 0.25 }); T(N(83), t + 0.07, 0.16, { vol: 0.25 }); },
      turbo: () => { for (let i = 0; i < 6; i++) T(N(72 + i * 4), t + i * 0.05, 0.16, { type: 'square', vol: 0.12 }); },
      tick: () => T(520, t, 0.13, { type: 'square', vol: 0.2 }),
      go: () => { T(1040, t, 0.5, { type: 'square', vol: 0.22 }); T(1310, t, 0.5, { vol: 0.2 }); },
      select: () => [0, 4, 7, 12].forEach((s, i) => T(N(72 + s), t + i * 0.06, 0.2, { vol: 0.28 })),
      roll: () => H(t, 1.5, { f: 180, to: 420, q: 1.4, vol: 0.9 }),
      pin: () => { T(640 + k * 380, t, 0.07, { type: 'triangle', vol: 0.32, to: 330 }); H(t, 0.05, { f: 2600, vol: 0.2 }); },
      squeak: () => T(700 + k * 500, t, 0.16, { type: 'sine', vol: 0.22, to: 1500 + k * 400 }),
      punch: () => { this.pump(0.55 - k * 0.3, 0.25); T(190 + k * 80, t, 0.2, { type: 'sine', vol: 1, to: 38 }); H(t, 0.03, { f: 3800, vol: 0.55 * (0.5 + k) }); H(t, 0.12, { f: 800 + k * 700, to: 260, vol: 0.8 }); if (k > 0.8) { T(75, t, 0.35, { type: 'triangle', vol: 0.8, to: 34 }); T(1400, t + 0.02, 0.07, { type: 'square', vol: 0.07, to: 500 }); } },
      ko: () => { this.pump(0.1, 1.6); T(120, t, 0.9, { type: 'sine', vol: 1, to: 28 }); H(t, 0.9, { f: 700, to: 80, vol: 0.9, type: 'lowpass' }); H(t, 0.05, { f: 4200, vol: 0.8 }); [0, 0.16, 0.32].forEach((d) => T(1568, t + 0.5 + d, 0.5, { type: 'triangle', vol: 0.22 })); },
      cheer: () => { for (let i = 0; i < 5; i++) H(t + i * 0.05, 1.3 + i * 0.12, { f: 800 + i * 420, to: 1100 + i * 380, q: 2.2, vol: 0.16 }); for (let i = 0; i < 9; i++) { const f = 480 + Math.random() * 500; T(f, t + Math.random() * 0.5, 0.35 + Math.random() * 0.3, { type: 'sine', vol: 0.045, to: f * 1.5, attack: 0.08 }); } },
      boom: () => { T(95, t, 0.5, { type: 'sine', vol: 0.6, to: 32 }); H(t, 0.5, { f: 900, to: 200, vol: 0.4, type: 'lowpass' }); for (let i = 0; i < 8; i++) H(t + 0.15 + Math.random() * 0.5, 0.04, { f: 4000 + Math.random() * 3000, vol: 0.12 }); },
      sparkle: () => [0, 7, 12, 16, 19, 24].forEach((s, i) => T(N(79 + s), t + i * 0.045, 0.35, { type: 'sine', vol: 0.12 })),
      star: () => { T(N(76 + k * 4), t, 0.4, { type: 'triangle', vol: 0.35 }); T(N(88 + k * 4), t + 0.05, 0.5, { type: 'sine', vol: 0.2 }); T(90, t, 0.12, { type: 'sine', vol: 0.6, to: 45 }); },
      shield: () => { T(500, t, 0.4, { type: 'sine', vol: 0.3, to: 1100 }); T(750, t + 0.04, 0.4, { type: 'sine', vol: 0.2, to: 1650 }); },
      rise: () => { H(t, 1.4, { f: 300, to: 5000, vol: 0.25 }); T(110, t, 1.4, { type: 'sawtooth', vol: 0.08, to: 440 }); },
      zap: () => { for (let i = 0; i < 5; i++) H(t + i * 0.045, 0.05, { f: 5200 - i * 700, vol: 0.5 }); T(1700, t, 0.4, { type: 'sawtooth', vol: 0.22, to: 70 }); T(95, t + 0.05, 0.5, { type: 'sine', vol: 0.6, to: 34 }); },
      splat: () => { T(420, t, 0.22, { type: 'sine', vol: 0.5, to: 80 }); H(t + 0.05, 0.3, { f: 1100, to: 250, type: 'lowpass', vol: 0.7 }); },
      fire: () => { H(t, 0.8, { f: 400, to: 1600, vol: 0.5, type: 'lowpass' }); T(140, t, 0.6, { type: 'sawtooth', vol: 0.12, to: 420 }); },
      gate: () => { const b = N([64, 71, 74, 83][k]); T(b, t, 0.12, { type: 'square', vol: 0.16 }); T(b * 1.5, t + 0.06, 0.16, { type: 'triangle', vol: 0.24 }); },
      pew: () => T(760 + k * 260, t, 0.07, { type: 'square', vol: 0.035, to: 240 }),
      tock: () => T(300, t, 0.05, { type: 'square', vol: 0.09, to: 150 }),
      blast: () => { T(210, t, 0.2, { type: 'sine', vol: 0.5, to: 45 }); H(t, 0.22, { f: 1500, to: 260, vol: 0.42, type: 'lowpass' }); },
      spit: () => T(420, t, 0.12, { type: 'triangle', vol: 0.12, to: 180 }),
      fire2: () => { T(260, t, 0.2, { type: 'sawtooth', vol: 0.13, to: 90 }); H(t, 0.15, { f: 900, vol: 0.18 }); },
      launch: () => { H(t, 0.4, { f: 700, to: 3200, vol: 0.28 }); T(180, t, 0.3, { type: 'sawtooth', vol: 0.09, to: 620 }); },
      thunder: () => { H(t, 0.08, { f: 3600, vol: 0.18 }); H(t + 0.05, 1.5, { f: 260, to: 60, vol: 0.4, type: 'lowpass' }); },
      hop: () => T(330 + k * 60, t, 0.05, { type: 'sine', vol: 0.12, to: 420 + k * 60 }),
      spin: () => { T(420, t, 0.12, { type: 'triangle', vol: 0.26, to: 840 }); H(t, 0.12, { f: 900, to: 2600, vol: 0.14 }); },
      plop: () => { T(240, t, 0.12, { type: 'sine', vol: 0.4, to: 110 }); H(t, 0.05, { f: 700, vol: 0.2, type: 'lowpass' }); },
      wumms: () => { this.pump(0.4, 0.3); T(150 - k * 40, t, 0.3 + k * 0.15, { type: 'sine', vol: 0.95, to: 34 }); H(t, 0.2, { f: 900, to: 160, vol: 0.6, type: 'lowpass' }); H(t, 0.03, { f: 3400, vol: 0.3 }); },
      plopp: () => { H(t, 0.05, { f: 2600, vol: 0.7 }); T(520, t, 0.07, { type: 'sine', vol: 0.5, to: 140 }); T(N(k + 12), t + 0.02, 0.5, { type: 'triangle', vol: 0.42 }); T(N(k + 24), t + 0.02, 0.35, { type: 'sine', vol: 0.16 }); },
      boing: () => { T(150 + k * 130, t, 0.32, { type: 'sine', vol: 0.8, to: 420 + k * 380 }); H(t, 0.06, { f: 700, vol: 0.4, type: 'lowpass' }); },
      platsch: () => { H(t, 0.42 + k * 0.2, { f: 1900 - k * 500, to: 260, type: 'lowpass', vol: 0.75 }); H(t + 0.06, 0.35, { f: 4200, to: 1800, vol: 0.22 }); T(260 - k * 90, t, 0.2, { type: 'sine', vol: 0.55, to: 70 }); [0, 1, 2, 3].forEach((q) => { const b = 700 + Math.random() * 900; T(b, t + 0.16 + q * 0.07 + Math.random() * 0.04, 0.07, { type: 'sine', vol: 0.12, to: b * 1.7 }); }); },
      quietsch: () => { const b = 900 + k * 500 + Math.random() * 300; T(b, t, 0.1, { type: 'sine', vol: 0.07, to: b * 1.35, attack: 0.03 }); H(t, 0.14, { f: 3200, to: 4200, vol: 0.07 }); },
      klatsch: () => { T(300 - k * 80, t, 0.16, { type: 'sine', vol: 0.4, to: 90 }); H(t, 0.2, { f: 1300, to: 350, type: 'lowpass', vol: 0.5 }); },
      swing: () => H(t, 0.2, { f: 500, to: 1900, vol: 0.22 }),
      gull: () => { T(190, t + 0.25, 0.12, { type: 'sine', vol: 0.4, to: 90 }); T(1500, t + 0.3, 0.09, { type: 'square', vol: 0.08, to: 900 }); T(1300, t + 0.42, 0.11, { type: 'square', vol: 0.08, to: 700 }); H(t + 0.25, 0.25, { f: 1200, to: 400, vol: 0.3 }); },
      splash: () => H(t + 0.25, 0.45, { f: 1400, to: 300, type: 'lowpass', vol: 0.5 }),
      rumble: () => H(t, 1.6, { f: 90, to: 160, q: 0.7, vol: 1, type: 'lowpass' }),
      warn: () => { T(330, t, 0.16, { type: 'sawtooth', vol: 0.16 }); T(330, t + 0.2, 0.16, { type: 'sawtooth', vol: 0.16 }); },
      growl: () => T(110, t, 0.7, { type: 'sawtooth', vol: 0.3, to: 62 }),
      win: () => [60, 64, 67, 72, 67, 72, 76, 79].forEach((s, i) => { T(N(s + 12), t + i * 0.11, 0.3, { type: 'square', vol: 0.12 }); T(N(s), t + i * 0.11, 0.35, { vol: 0.25 }); }),
    };
    f[n]?.();
  }
  say(text) {
    if (!this.voice || !this.c) return;
    this.talk?.forEach((q) => q.stop()); this.talk = null; window.speechSynthesis?.cancel();
    const l = clips(text)?.map((k) => this.takes[k]);
    if (l?.every(Boolean)) { // Musik geht unter der Ansage etwas zurück
      let t = this.c.currentTime + 0.01; this.talk = l.map((b) => { const q = this.c.createBufferSource(), g = this.c.createGain(); q.buffer = b; g.gain.value = 1.15; q.connect(g).connect(this.out); q.start(t); t += b.duration + 0.08; return q; });
      this.pump(0.45, t - this.c.currentTime + 0.15); return;
    }
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text), v = speechSynthesis.getVoices().filter((x) => x.lang.startsWith('de') && x.localService);
    u.voice = v.find((x) => /anna|petra|helena/i.test(x.name)) || v[0] || null;
    if (!u.voice) return; // nur Stimmen, die auf dem Mac selbst laufen
    u.lang = 'de-DE'; u.rate = 1.15; u.pitch = 1.15; speechSynthesis.speak(u);
  }
}
