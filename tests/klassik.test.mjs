// Prüft die Klassik-Musik: node --test tests/klassik.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { Beutel, RAND, STUECKE, stueck } from '../src/klassik.js';
import { Sound } from '../src/audio.js';

const at = (p) => new URL(`../${p}`, import.meta.url), wait = () => new Promise((r) => setTimeout(r, 5));
test('Jedes Spiel hat ein Stück, außer Beat-Party und Ballon-Platzen mit eigenen Liedern', () => {
  const songs = readdirSync(at('src/games')).filter((f) => f.endsWith('.js')).flatMap((f) => [...readFileSync(at(`src/games/${f}`), 'utf8').matchAll(/song[:=] ?=? ?'([\w-]+)'|static song = '([\w-]+)'/g)].map((m) => m[1] || m[2]));
  assert.ok(songs.length >= 15, String(songs)); for (const s of new Set([...songs, 'menu', 'run7', 'klotz-10', 'sky3'])) if (!/^(beat|klein[123])$/.test(s)) assert.ok(stueck(s), s); for (const s of ['beat', 'klein1', 'klein2', 'klein3', '']) assert.equal(stueck(s), null, s);
  for (const g of ['run', 'bowling', 'boxing', 'gulls', 'glide', 'sky', 'klotz-']) for (let n = 2; n <= 10; n++) assert.ok(stueck(g + n).tempo > stueck(g + (n - 1)).tempo, g + n);
});
test('Jedes Stück liegt als Datei vor und ist so lang wie eingetragen', () => {
  for (const id in STUECKE) { const d = STUECKE[id].datei, f = at(`assets/musik/${d || `klassik-${id}`}.mp3`); assert.ok(existsSync(f), id); const sec = statSync(f).size * 8 / (d ? 160000 : 112000), want = STUECKE[id].sek + (STUECKE[id].ende ? 0 : RAND * 2); assert.ok(Math.abs(sec - want) < 0.12, `${id}: ${sec} statt ${want}`); }
});
// Ein Tonausgang aus Pappe, der nur mitschreibt
function stage(ok = true) {
  const log = [], param = () => ({ value: 1, setTargetAtTime(v) { this.value = v; } }), s = new Sound(); globalThis.document = { hidden: false };
  globalThis.fetch = async (u) => { log.push(u); return { ok, arrayBuffer: async () => 0 }; };
  s.c = { currentTime: 0, decodeAudioData: async () => ({}), createGain: () => ({ gain: param(), connect: (x) => x }), createBufferSource: () => { const q = { playbackRate: param(), connect: (x) => x, start: () => log.push('start'), stop: () => log.push('stop') }; return q; } }; s.next = 0; s.mus = {}; s.tones = 0; s.tone = s.hiss = () => s.tones++;
  return { s, log, step: async () => { s.c.currentTime += 0.2; s.schedule(); await wait(); } };
}
test('Musik lädt, läuft in Schleife, wird mit dem Level schneller und macht beim Wechsel Platz', async () => {
  const { s, log, step } = stage(); s.song('run5'); await step(); await step(); assert.deepEqual(log, ['assets/musik/klassik-rossini.mp3', 'start']);
  const q = s.disc.src; assert.ok(q.loop); assert.equal(q.loopEnd - q.loopStart, STUECKE.rossini.sek); const was = q.playbackRate.value; s.heat = 1; await step(); assert.ok(q.playbackRate.value > was); assert.equal(s.tones, 0);
  s.music = false; await step(); assert.equal(log.at(-1), 'stop'); s.music = true; await step(); assert.equal(log.at(-1), 'start'); document.hidden = true; await step(); assert.equal(log.at(-1), 'stop'); document.hidden = false;
  s.song('menu'); await step(); await step(); assert.equal(s.disc.id, 'fruehling'); s.song('sky1'); await step(); await step(); assert.deepEqual([...s.shelf.keys()], ['fruehling', 'walkuere']);
  s.klassik = false; await step(); assert.equal(s.disc, null); assert.ok(s.tones > 0, 'elektronische Musik übernimmt');
});
test('Fehlt eine Datei, spielt die elektronische Musik', async () => { const { s, step } = stage(false); const w = console.warn; console.warn = () => {}; s.song('boxing3'); await step(); await step(); console.warn = w; assert.ok(s.tones > 0); assert.equal(s.disc, null); });

test('Der Beutel bringt jedes Stück einmal, bevor eines wiederkommt, und nie zweimal dasselbe hintereinander', () => {
  const b = new Beutel(), all = Object.keys(STUECKE); let was = 'donau'; b.zieh(was); b.weg('donau'); const l = new Set(b.rest); assert.ok(!l.has('donau'));
  while (b.rest.length) { was = b.zieh(was); assert.ok(l.delete(was)); } for (let k = 0; k < 200; k++) { const n = b.zieh(was); assert.notEqual(n, was); assert.ok(all.includes(n)); was = n; }
});
test('Langes Bowling: erst der Walzer, dann alle anderen Stücke einmal, auch über Level, Ergebnis und Levelauswahl hinweg', async () => {
  const { s, step } = stage(), heard = []; s.song('menu'); await step(); s.song('bowling1'); let lv = 1;
  for (let k = 0; k < 20000 && heard.length < 18; k++) { s.c.currentTime += 0.06; if (k % 7 === 0) await step(); else s.schedule(); if (s.disc && heard.at(-1) !== s.disc.id) heard.push(s.disc.id); if (k % 400 === 399) { s.interlude(); await step(); s.song(`bowling${++lv}`); } }
  assert.equal(heard[0], 'donau'); assert.equal(new Set(heard.slice(0, 17)).size, Object.keys(STUECKE).length, heard.join()); assert.equal(s.tones, 0);
  s.song('menu'); await step(); await step(); assert.equal(s.disc.id, 'fruehling'); s.song('boxing2'); await step(); await step(); assert.equal(s.disc.id, 'beethoven', 'ein anderes Spiel beginnt mit seinem Stück');
  s.song('beat'); await step(); assert.equal(s.disc, null); s.interlude(); await step(); await step(); assert.equal(s.disc.id, 'fruehling', 'nach Beat-Party spielt das Menü');
});
test('Nach einer Pause geht das Stück an derselben Stelle weiter', async () => { const { s, step } = stage(); s.song('run1'); for (let k = 0; k < 50; k++) await step(); const pos = s.disc.pos; assert.ok(pos > 5); s.music = false; await step(); s.music = true; await step(); assert.ok(Math.abs(s.disc.pos - pos) < 0.5, `${s.disc.pos} statt ${pos}`); });
