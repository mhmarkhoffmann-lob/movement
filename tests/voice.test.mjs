// Prüft die Ansagen: node --test tests/voice.test.mjs
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { LINES, clips } from '../src/voice.js';

test('Jeder feste Satz aus den Spielen hat eine Aufnahme', () => {
  const src = ['main.js', 'ui.js', 'levels.js', ...readdirSync(new URL('../src/games', import.meta.url)).map((f) => `games/${f}`)].map((f) => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8')).join('\n');
  const said = [...src.matchAll(/say\(((?:[^()]|\([^()]*\))*)\)|say: ('[^']+')/g)].flatMap((m) => [...(m[1] || m[2]).matchAll(/'([^']+[!?])'/g)].map((q) => q[1]));
  assert.ok(said.length > 25, `${said.length} Sätze`); for (const t of said) assert.ok(clips(t), t);
});
test('Namen, Level und Rekorde finden passende Aufnahmen', () => {
  assert.deepEqual(clips('Mia gewinnt! Neuer Rekord!'), ['sieg', 'rekord']); assert.deepEqual(clips('Mia ist im Ziel!'), ['ziel']);
  assert.deepEqual(clips('Level 4!'), ['level-4']); assert.deepEqual(clips('Level 14!'), ['level-weiter']); assert.deepEqual(clips('Nochmal Level 1!'), ['nochmal-1']); assert.deepEqual(clips('Eins'), ['eins']); assert.equal(clips('Irgendwas'), null);
});
test('Alle Aufnahmen liegen bereit', () => { const l = readdirSync(new URL('../assets/stimme', import.meta.url)); for (const k in LINES) assert.ok(l.includes(`${k}.mp3`), k); });
test('Aufgerufene Farben werden nacheinander angesagt', () => { assert.deepEqual(clips('Orange! Blau!'), ['orange', 'blau']); assert.equal(clips('Orange! Quatsch!'), null); });
