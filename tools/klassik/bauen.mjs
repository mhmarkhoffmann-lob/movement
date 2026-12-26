// Rechnet die Klassik-Fassungen: node tools/klassik/bauen.mjs [rossini turca …]. Braucht ffmpeg für die mp3-Dateien in assets/musik.
// Die Noten sind gemeinfrei, Satz, Klang und Aufnahme entstehen hier. Es stecken keine fremden Aufnahmen oder Klangproben darin.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { RAND, STUECKE } from '../../src/klassik.js';
import { RATE } from './klang.mjs';
import * as konzert from './konzert.mjs';
import * as stuecke from './stuecke.mjs';

const FEST = { elise: 'beat-4', freude: 'beat-6' }, ALLE = { ...konzert, ...stuecke };
const KLANG = 'highpass=f=30,equalizer=f=300:t=o:w=1.4:g=-1.5,treble=g=2.5:f=7500';
const ffmpeg = (args, input) => { const p = spawnSync('ffmpeg', ['-hide_banner', '-f', 'f32le', '-ar', String(RATE), '-ac', '2', '-i', 'pipe:0', ...args], { input, maxBuffer: 1e9 }); if (p.status) throw new Error(String(p.stderr)); return String(p.stderr); };

for (const id of process.argv.length > 2 ? process.argv.slice(2) : Object.keys(ALLE)) {
  const [l, r] = ALLE[id](), n = l.length, sek = n / RATE, lied = FEST[id], rund = !lied && !STUECKE[id].ende;
  // Schleifen bekommen vorn ihr eigenes Ende und hinten ihren Anfang. So klickt der Übergang nicht, egal wie viel Stille die mp3 davorsetzt.
  const vor = rund ? Math.round(RAND * RATE) : 0, pcm = new Float32Array((n + vor * 2) * 2); for (let i = 0; i < n + vor * 2; i++) { const j = (i - vor + n) % n; pcm[2 * i] = l[j]; pcm[2 * i + 1] = r[j]; }
  const roh = Buffer.from(pcm.buffer), laut = +/I:\s+(-[\d.]+) LUFS\s+Threshold/.exec(ffmpeg(['-af', `${KLANG},ebur128`, '-f', 'null', '-'], roh).split('Summary').pop())[1];
  const out = fileURLToPath(new URL(`../../assets/musik/${lied || `klassik-${id}`}.mp3`, import.meta.url));
  ffmpeg(['-y', '-af', `${KLANG},volume=${(lied ? -11 : -14) - laut}dB,alimiter=limit=${lied ? 0.74 : 0.86}:level=0:attack=3:release=60`, '-b:a', lied ? '160k' : '112k', '-map_metadata', '-1', out], roh);
  if (!lied && Math.abs(sek - STUECKE[id].sek) > 0.0001) throw new Error(`${id}: sek in src/klassik.js muss ${sek.toFixed(6)} sein`);
  console.log(id, sek.toFixed(4), 's');
}
