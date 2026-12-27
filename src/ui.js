import { HEROES } from './characters.js';
const $ = (s, r = document) => r.querySelector(s);
const INK = '#1c1430';

// Strichfigur aus Gelenkpunkten, dazu Pfeile
function figure(limbs, head, extra = '', c = '#ff7a1f') {
  const d = limbs.map((l) => 'M' + l.map((p) => p.join(' ')).join('L')).join('');
  return `<svg viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-width="20"/><circle cx="${head[0]}" cy="${head[1]}" r="17" fill="${INK}"/><path d="${d}" stroke="${c}" stroke-width="11"/><circle cx="${head[0]}" cy="${head[1]}" r="12.500" fill="${c}"/>${extra}</svg>`;
}
const arrow = (d) => `<path d="${d}" stroke="${INK}" stroke-width="16"/><path d="${d}" stroke="#ffd21f" stroke-width="8"/>`;
export const ICON = {
  run: figure([[[60, 40], [58, 68]], [[58, 68], [78, 76], [74, 98]], [[58, 68], [48, 88], [28, 90]], [[60, 44], [42, 56], [48, 70]], [[60, 44], [78, 54], [88, 42]]], [64, 22]),
  jump: figure([[[60, 40], [60, 64]], [[60, 64], [44, 74], [48, 90]], [[60, 64], [76, 74], [72, 90]], [[60, 43], [40, 28]], [[60, 43], [80, 28]]], [60, 22], arrow('M20 100V62M10 74L20 62L30 74M100 100V62M90 74L100 62L110 74')),
  duck: figure([[[56, 66], [52, 86]], [[52, 86], [76, 82], [72, 106]], [[52, 86], [40, 96], [42, 108]], [[56, 70], [78, 72]]], [62, 50], arrow('M60 6V24M50 16L60 26L70 16')),
  side: figure([[[60, 42], [60, 68]], [[60, 68], [48, 102]], [[60, 68], [72, 102]], [[60, 46], [44, 64]], [[60, 46], [76, 64]]], [60, 23], arrow('M26 58H8M16 48L6 58L16 68M94 58H112M104 48L114 58L104 68')),
  throw: figure([[[50, 42], [50, 68]], [[50, 68], [38, 102]], [[50, 68], [66, 84], [64, 104]], [[50, 46], [34, 60]], [[50, 46], [70, 40], [86, 26]]], [48, 23], `<circle cx="95" cy="18" r="13" fill="#fff" stroke="${INK}" stroke-width="5"/>` + arrow('M84 88Q108 74 104 48M93 56L104 46L113 58')),
  punch: figure([[[46, 42], [44, 68]], [[44, 68], [30, 102]], [[44, 68], [60, 84], [58, 104]], [[46, 46], [32, 60], [44, 54]], [[46, 46], [84, 44]]], [48, 23], `<circle cx="93" cy="44" r="14" fill="#ff3d6e" stroke="${INK}" stroke-width="5"/>`),
};
ICON.aim2 = figure([[[46, 42], [44, 68]], [[44, 68], [32, 102]], [[44, 68], [58, 102]], [[46, 46], [34, 64]], [[46, 46], [80, 40]]], [48, 23], `<circle cx="99" cy="38" r="14" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M99 18V58M79 38H119" stroke="${INK}" stroke-width="5"/>`);
ICON.ball = `<svg viewBox="0 0 120 120" fill="none"><circle cx="60" cy="60" r="38" fill="#fff" stroke="${INK}" stroke-width="6"/><path d="M60 22Q30 60 60 98Q50 60 60 22M60 22Q100 50 92 82Q86 50 60 22" fill="#ff3d6e" stroke="${INK}" stroke-width="4"/><path d="M20 100L100 20" stroke="${INK}" stroke-width="18" stroke-linecap="round"/><path d="M20 100L100 20" stroke="#ff3d3d" stroke-width="9" stroke-linecap="round"/></svg>`;
ICON.fast = ICON.run; ICON.aim = ICON.side; ICON.both = ICON.side;
ICON.front = figure([[[60, 34], [60, 58]], [[60, 58], [46, 70], [50, 88]], [[60, 58], [76, 72], [70, 92]], [[60, 38], [42, 50], [50, 60]], [[60, 38], [78, 48], [86, 38]]], [60, 18], arrow('M22 66V104M10 92L22 106L34 92M98 66V104M86 92L98 106L110 92'));
ICON.home = figure([[[60, 34], [60, 58]], [[60, 58], [48, 72], [50, 90]], [[60, 58], [72, 72], [70, 90]], [[60, 38], [44, 52]], [[60, 38], [76, 52]]], [60, 18], arrow('M22 104V66M10 78L22 64L34 78M98 104V66M86 78L98 64L110 78'));
ICON.still = figure([[[60, 42], [60, 70]], [[60, 70], [50, 104]], [[60, 70], [70, 104]], [[60, 46], [38, 58], [36, 76]], [[60, 46], [82, 58], [84, 76]]], [60, 23], `<path d="M14 20v26M4 33h20M6 24l16 18M22 24L6 42M106 74v26M96 87h20M98 78l16 18M114 78l-16 18" stroke="#46c8ff" stroke-width="5"/>`);
ICON.paddle = figure([[[56, 42], [54, 70]], [[54, 70], [40, 100]], [[54, 70], [68, 100]], [[56, 46], [76, 56], [90, 50]], [[56, 46], [70, 66], [84, 72]]], [56, 23], `<path d="M92 30L82 104" stroke="${INK}" stroke-width="12"/><path d="M92 30L84 90" stroke="#ffd21f" stroke-width="6"/><ellipse cx="81" cy="100" rx="9" ry="14" fill="#ffd21f" stroke="${INK}" stroke-width="5"/>`);
ICON.lean = figure([[[70, 42], [58, 70]], [[58, 70], [46, 104]], [[58, 70], [70, 104]], [[70, 46], [50, 56]], [[70, 46], [88, 62]]], [78, 23], arrow('M84 88H112M102 78L114 88L102 98'));
const pointer = (d) => `<svg viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="${INK}" stroke-width="34"/><path d="${d}" stroke="#ffd21f" stroke-width="20"/></svg>`;
ICON.left = pointer('M98 60H24M52 30L22 60L52 90'); ICON.right = pointer('M22 60H96M68 30L98 60L68 90');
ICON.fling = figure([[[46, 42], [44, 68]], [[44, 68], [32, 102]], [[44, 68], [58, 102]], [[46, 46], [18, 40]], [[46, 46], [70, 34], [76, 14]]], [48, 23], `<circle cx="77" cy="12" r="11" fill="#ff3d6e" stroke="${INK}" stroke-width="5"/><path d="M100 62V26M86 40l14-16 14 16" fill="none" stroke="#ffd21f" stroke-width="8" stroke-linecap="round" stroke-linejoin="round"/>`);
ICON.steer = figure([[[46, 42], [44, 68]], [[44, 68], [32, 102]], [[44, 68], [58, 102]], [[46, 46], [34, 66]], [[46, 46], [82, 46]]], [48, 23], `<path d="M66 74H112M76 64l-11 10 11 10M102 64l11 10-11 10" fill="none" stroke="#ffd21f" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`);
ICON.ball2 = `<svg viewBox="0 0 120 112"><path d="M34 12l8 17 19 2-14 13 4 19-17-10-17 10 4-19L7 31l19-2z" fill="#ffd21f" stroke="${INK}" stroke-width="5" stroke-linejoin="round"/><circle cx="86" cy="80" r="22" fill="#fff" stroke="${INK}" stroke-width="5"/><circle cx="86" cy="47" r="15" fill="#fff" stroke="${INK}" stroke-width="5"/><path d="M86 48l-20 5 20 3z" fill="#ff8a1f"/><circle cx="82" cy="43" r="2.500" fill="${INK}"/><circle cx="91" cy="43" r="2.500" fill="${INK}"/></svg>`;
// Klotz-Wumms: Ein Arm zur Seite schiebt, Klatschen über dem Kopf dreht, ein Sprung schießt den Klotz nach unten
const block = (x, y, c, s = 22) => `<rect x="${x}" y="${y}" width="${s}" height="${s}" rx="6" fill="${c}" stroke="${INK}" stroke-width="5"/>`;
ICON.shove = figure([[[34, 42], [34, 68]], [[34, 68], [24, 102]], [[34, 68], [46, 102]], [[34, 46], [20, 60], [19, 76]], [[34, 46], [76, 46]]], [34, 23], arrow('M66 76H106M94 64L108 76L94 88'));
ICON.spin = figure([[[44, 48], [44, 74]], [[44, 74], [34, 106]], [[44, 74], [56, 106]], [[44, 54], [20, 40], [39, 10]], [[44, 54], [68, 40], [49, 10]]], [44, 34], `<path d="M22 10L12 5M66 10L76 5" stroke="#ffd21f" stroke-width="6"/>` + arrow('M74 66A17 17 0 1 1 92 80M100 70L90 80L101 90'));
ICON.drop = figure([[[40, 40], [40, 62]], [[40, 62], [26, 72], [30, 88]], [[40, 62], [54, 72], [50, 88]], [[40, 43], [22, 30]], [[40, 43], [58, 30]]], [40, 22], arrow('M96 12V62M84 50L96 64L108 50') + block(73, 82, '#ff4f81') + block(95, 82, '#ff4f81') + arrow('M26 112H54'));
const tile = (x) => `<svg viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round">${x}</svg>`;
ICON.gold = tile(`<rect x="16" y="16" width="88" height="88" rx="24" fill="#ffcf1a" stroke="${INK}" stroke-width="7"/><path d="M60 30l9 19 21 2-16 14 5 21-19-11-19 11 5-21-16-14 21-2z" fill="#fff" stroke="${INK}" stroke-width="5"/>`);
ICON.wall = tile([[8, 76, '#9a94ad'], [42, 76, '#9a94ad'], [76, 76, '#9a94ad'], [8, 42, '#9a94ad'], [76, 42, '#9a94ad']].map(([x, y, c]) => block(x, y, c, 34)).join('') + arrow('M59 8V54M47 42L59 56L71 42'));
ICON.ice = tile(`<rect x="16" y="16" width="88" height="88" rx="24" fill="#8fe4ff" stroke="${INK}" stroke-width="7"/><path d="M60 32v56M36 46l48 28M84 46L36 74" stroke="#fff" stroke-width="8"/>`);
ICON.haste = tile(`<path d="M60 6C72 26 98 36 98 70a38 38 0 01-76 0C22 50 36 44 40 26c10 6 14 12 16 20C62 34 62 20 60 6z" fill="#ff5a1f" stroke="${INK}" stroke-width="7"/><path d="M60 58c10 10 18 16 18 28a18 18 0 01-36 0c0-10 8-14 18-28z" fill="#ffd21f"/>`);
ICON.rise = tile(block(8, 40, '#ff4f81', 34) + block(42, 40, '#45b4ff', 34) + block(76, 40, '#3fd68a', 34) + arrow('M60 112V88M46 98L60 84L74 98'));
ICON.dark = tile(`<path d="M78 14A48 48 0 1 0 106 78A40 40 0 0 1 78 14z" fill="#ffd21f" stroke="${INK}" stroke-width="7"/><path d="M96 26v16M88 34h16" stroke="#ffd21f" stroke-width="6"/>`);
ICON.missile = ICON.punch; ICON.bomb = ICON.jump; ICON.up = ICON.jump; ICON.down = ICON.duck;
ICON.smash = ICON.punch.replace(/<circle cx="93".*?\/>/, `<path d="M100 14L82 46H95L88 76L112 38H98L108 14Z" fill="#ffd21f" stroke="${INK}" stroke-width="5"/>`);
ICON.smashL = `<span style="display:inline-block;transform:scaleX(-1)">${ICON.smash}</span>`; ICON.smashR = ICON.smash2 = ICON.smash;
const loon = (x, y, c, r = 15) => `<path d="M${x} ${y + r}q4 8 0 16" stroke="${INK}" stroke-width="4"/><ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 1.15}" fill="${c}" stroke="${INK}" stroke-width="5"/>`;
ICON.pop = figure([[[60, 56], [60, 80]], [[60, 80], [48, 108]], [[60, 80], [72, 108]], [[60, 60], [38, 44]], [[60, 60], [82, 44]]], [60, 38], loon(24, 24, '#ff3d6e') + loon(97, 24, '#46b4ff') + `<path d="M8 50l7-5M40 8l-5 6M112 50l-7-5M80 8l5 6" stroke="#ffd21f" stroke-width="6"/>`);
ICON.wipe = figure([[[46, 48], [44, 74]], [[44, 74], [34, 106]], [[44, 74], [58, 106]], [[46, 52], [30, 70]], [[46, 52], [80, 40]]], [48, 29], `<rect x="74" y="22" width="36" height="27" rx="8" fill="#ffd93a" stroke="${INK}" stroke-width="5"/><circle cx="84" cy="33" r="2.500" fill="${INK}"/><circle cx="98" cy="38" r="2.500" fill="${INK}"/>` + arrow('M74 78Q92 62 110 78M100 78H110V67'));
ICON.puddle = figure([[[60, 40], [60, 62]], [[60, 62], [46, 72], [50, 88]], [[60, 62], [74, 72], [70, 88]], [[60, 44], [40, 30]], [[60, 44], [80, 30]]], [60, 22], `<path d="M14 98q0-10 46-10t46 10-46 12-46-12z" fill="#46b4ff" stroke="${INK}" stroke-width="5"/><path d="M26 82L16 66M94 82l10-16M38 78l-4-12M82 78l4-12" stroke="#46b4ff" stroke-width="7"/>`);
ICON.drop3 = `<svg viewBox="0 0 24 24"><path d="M12 1.500C15 7 20 11 20 15.500a8 8 0 01-16 0C4 11 9 7 12 1.500z" fill="#46b4ff" stroke="${INK}" stroke-width="2"/><path d="M8 15q0 4 4 4.500" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round"/></svg>`;
ICON.again = `<svg viewBox="0 0 120 120" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M92 38A40 40 0 1 0 100 66M96 14V40H70" stroke="${INK}" stroke-width="15"/></svg>`;
ICON.other = `<svg viewBox="0 0 120 120">${[[10, 10, '#ff3d6e'], [64, 10, '#2f8dff'], [10, 64, '#22c46a'], [64, 64, '#ffffff']].map(([x, y, c]) => `<rect x="${x}" y="${y}" width="46" height="46" rx="12" fill="${c}" stroke="${INK}" stroke-width="7"/>`).join('')}</svg>`;
const CUE = { shove: 'Arm zur Seite!', spin: 'Klatsch oben: drehen!', drop: 'Hüpf: Wumms!', front: 'Nach vorne!', home: 'Zurück!', still: 'Nicht bewegen!', paddle: 'Paddeln!', lean: 'Lehnt euch!', up: 'Hoch!', down: 'Runter!', smashL: 'Hau links drauf!', smashR: 'Hau rechts drauf!', smash2: 'Hau auf eins!', steer: 'Zeig oder lehn dich!', fling: 'Freie Hand hoch!', run: 'Lauf!', fast: 'Lauf schneller!', jump: 'Hüpf!', duck: 'Ducken!', left: 'Links!', right: 'Rechts!', both: 'Zur Seite!', throw: 'Schwing hoch!', punch: 'Box!', aim2: 'Arm nach vorne!', lost: 'Komm ins Bild!', missile: 'Box: Rakete!', bomb: 'Hüpf: Superbombe!' };
// Kamera-Symbol neben dem Namen: Figur im Sucher = erkannt, Pfeil = in diese Richtung zurück ins Bild
const finder = (inner) => `<svg viewBox="0 0 48 48" fill="none" stroke-width="4.500" stroke-linecap="round" stroke-linejoin="round"><path d="M5 14V5h9M34 5h9v9M43 34v9h-9M14 43H5v-9"/>${inner}</svg>`;
const SEEN = {
  ok: finder('<circle cx="24" cy="14.500" r="4.500" fill="#fff" stroke="none"/><path d="M24 22v8M24 30l-5 9M24 30l5 9M15 25l9-2 9 2"/>'),
  right: finder('<path d="M12 24h23M26 14l10 10-10 10" stroke-width="6"/>'), left: finder('<path d="M36 24H13M22 14L12 24l10 10" stroke-width="6"/>'),
  back: finder('<path d="M24 12v15" stroke-width="6.500"/><circle cx="24" cy="36.500" r="3.700" fill="#fff" stroke="none"/>'),
};
const HAND = '<svg viewBox="0 0 24 24"><path d="M8 11V4.500a1.500 1.500 0 013 0V10h.5V3a1.500 1.500 0 013 0v7h.5V4.500a1.500 1.500 0 013 0V14c0 5-2.500 8-6.500 8-3 0-4.500-1.300-6-4l-2.700-5a1.500 1.500 0 012.600-1.500L8 14z"/></svg>';

export class UI {
  constructor(app) {
    this.app = app;
    this.halves = [...document.querySelectorAll('.half')];
    this.p = this.halves.map((h, i) => {
      h.style.setProperty('--c', HEROES[i].color);
      h.innerHTML = '<div class="edge"></div><div class="tag"><i class="seen"></i><span></span><b class="score">0</b><em class="level"><i></i><u>Level 1</u></em></div><div class="sub"></div><div class="hearts"></div><div class="badge" hidden><i></i><span></span></div><div class="combo" hidden><b></b><span></span></div><div class="cue"></div>';
      return { h, seen: $('.seen', h), name: $('.tag > span', h), score: $('.score', h), sub: $('.sub', h), cue: $('.cue', h), last: null, cueNow: '' };
    });
    this.dots = [0, 1].map((i) => { const d = document.createElement('i'); d.className = 'dot'; d.style.setProperty('--c', HEROES[i].color); $('#progress').append(d); return d; });
    this.cur = HEROES.map((_, i) => i).flatMap((i) => [0, 1].map(() => { const c = document.createElement('div'); c.className = 'cur'; c.hidden = true; c.style.setProperty('--c', HEROES[i].color); c.innerHTML = HAND; $('#cursors').append(c); return c; }));
  }
  begin(id) {
    document.body.dataset.game = id;
    document.body.classList.toggle('tiny', !!this.app.kind.tiny); const crew = !!this.app.kind.crew; document.body.classList.toggle('crew', crew); document.body.style.setProperty('--n', this.app.count); this.halves.forEach((h, i) => { h.hidden = i >= this.app.count; h.style.setProperty('--i', i); }); $('#call').hidden = true;
    document.body.classList.toggle('two', this.app.count === 2 && !crew);
    document.body.classList.toggle('split', this.app.count === 2 && !crew && !this.app.kind.shared);
    $('#progress').hidden = id !== 'run'; $('#boss').hidden = id !== 'boxing'; $('#clock').hidden = !['gulls', 'boxing', 'glide', 'sky'].includes(id) && !this.app.kind.clock; $('#clock').dataset.game = id; this.sec = null; $('#banner').textContent = '';
    this.dots[1].hidden = this.app.count !== 2;
    this.p.forEach((p, i) => { p.name.textContent = this.app.names[i]; this.level(i, 1, 0); this.hearts(i, 0, 0); p.sub.className = 'sub'; p.sub.textContent = ''; p.score.textContent = '0'; p.last = 0; this.cue(i, ''); this.badge(i); this.combo(i, 0); p.h.querySelectorAll('.pop, .splat').forEach((x) => x.remove()); });
  }
  level(i, n, k, stars = 0) { const e = this.p[i].h.querySelector('.level'), text = `Level ${n}${stars ? ` ${'★'.repeat(stars)}` : ''}`; if (e.lastChild.textContent !== text) e.lastChild.textContent = text; e.style.setProperty('--k', k.toFixed(3)); }
  hearts(i, n, max) {
    const e = this.p[i].h.querySelector('.hearts'), key = `${n}/${max}`; if (e.key === key) return;
    const less = e.n > n; e.key = key; e.n = n; e.innerHTML = Array.from({ length: max }, (_, k) => `<svg viewBox="0 0 24 22" class="${k < n ? '' : 'gone'} ${less && k === n ? 'pop1' : ''}"><path d="M12 20.500 3 11.600C-.4 7.900 2 2 6.700 2 9.100 2 11 3.300 12 5.200 13 3.300 14.900 2 17.300 2 22 2 24.400 7.900 21 11.600Z"/></svg>`).join('');
  }
  retry(i, n, k) { this.p[i].h.querySelector('.up')?.remove(); this.pop(i, 'Nochmal!', '#46e6ff'); const e = this.p[i].h.querySelector('.pop:last-child'), m = document.createElement('small'); e.classList.add('peng', 'up', 'again'); m.textContent = `Level ${n}, Versuch ${k}`; e.append(m); }
  levelUp(i, n) { this.p[i].h.querySelector('.up')?.remove(); this.pop(i, `LEVEL ${n}!`, '#ffd21f'); this.p[i].h.querySelector('.pop:last-child').classList.add('peng', 'up', 'rays'); this.edge(i, '#ffd21f'); this.app.jolt(0.8); }
  star(i, n) { this.p[i].h.querySelector('.up')?.remove(); this.pop(i, n === 1 ? 'GESCHAFFT!' : n === 2 ? 'ZWEI STERNE!' : 'DREI STERNE!', '#ffd21f'); this.p[i].h.querySelector('.pop:last-child').classList.add('peng', 'up', 'rays'); this.edge(i, '#ffd21f'); this.app.jolt(0.8); }
  // Farbkleckse auf dem Bild, laufen herunter und verschwinden. Die Anzeige oben bleibt lesbar.
  splat(i) {
    const h = this.p[i].h; h.querySelector('.splat')?.remove(); const e = document.createElement('div'); e.className = 'splat'; e.onanimationend = (q) => { if (q.target === e) e.remove(); };
    e.innerHTML = [[18, 36], [68, 30], [44, 56], [80, 62], [10, 68]].map(([x, y], k) => `<svg viewBox="0 0 100 130" style="left:${x + Math.random() * 8 - 4}%;top:${y + Math.random() * 8 - 4}%;--r:${Math.round(Math.random() * 40 - 20)}deg;--z:${(0.75 + Math.random() * 0.5).toFixed(2)};animation-delay:${k * 50}ms"><path fill="${k % 2 ? '#7dff5a' : '#4fd12e'}" d="M50 12c9 0 9 13 18 14s16-9 22-1-6 14-4 22 14 8 12 17-15 4-20 11 0 13-4 17v24c0 8-11 8-11 0V97c-4-2-8-1-11 1v9c0 7-9 7-9 0V95c-7-3-15 5-21-1s4-13 1-20-16-7-16-16 14-7 17-14-7-17 1-23 15 5 21 3 1-12 4-12z"/><ellipse cx="38" cy="42" rx="9" ry="5" fill="#fff" opacity=".6"/></svg>`).join('');
    h.querySelector('.edge').after(e);
  }
  // Farbiger Lichtrand, einmal auf und wieder ab
  edge(i, c) { const e = this.p[i].h.querySelector('.edge'); e.style.setProperty('--e', c); e.classList.remove('on'); void e.offsetWidth; e.classList.add('on'); }
  // Laufendes Extra mit Restzeit k von 1 bis 0, ohne Text ausblenden
  badge(i, text, k = 1, c = '#ff3d9a') { const e = this.p[i].h.querySelector('.badge'); e.hidden = !text; if (!text) return; const s = e.lastChild; if (s.textContent !== text) s.textContent = text; e.style.setProperty('--k', k.toFixed(3)); e.style.setProperty('--b', c); }
  // Serie: wird ab drei Treffern gezeigt und wächst mit
  combo(i, n, label = 'Serie') { const p = this.p[i], e = p.h.querySelector('.combo'); if (p.com === n) return; const up = n > (p.com || 0); p.com = n; e.hidden = n < 3; if (n < 3) return; e.firstChild.textContent = `×${n}`; e.lastChild.textContent = label; e.style.setProperty('--s', Math.min(1.45, 1 + n * 0.025)); e.classList.toggle('hot', n >= 10); if (up) { e.classList.remove('hit'); void e.offsetWidth; e.classList.add('hit'); } }
  score(i, v) { const p = this.p[i]; if (p.last !== v) { p.last = v; p.score.textContent = v; } }
  // Tempo-Balken: k von 0 bis 1 folgt direkt den Beinen, die Zahl zeigt das Tempo der Figur, dahinter steht, wie oft jeder Meter zählt
  speed(i, v, k, gear = 0) {
    const p = this.p[i]; if (!p.sub.classList.contains('speed')) { p.sub.className = 'sub speed'; p.sub.innerHTML = '<i></i><b></b>'; p.spd = ''; }
    const s = `${Math.round(v * 2)} km/h${gear > 1 ? ` ×${gear}` : ''}`; if (p.spd !== s) { p.spd = s; p.sub.lastChild.textContent = s; p.sub.dataset.gear = gear; } p.sub.style.setProperty('--k', k.toFixed(2));
  }
  clock(s) { if (this.sec === s) return; this.sec = s; const c = $('#clock'); c.textContent = s; c.classList.toggle('hurry', s <= 10); if (s <= 10 && s > 0) { this.app.sound.play('tick'); if (s <= 3) this.app.sound.say(['', 'Eins', 'Zwei', 'Drei'][s]); c.classList.remove('beat'); void c.offsetWidth; c.classList.add('beat'); } }
  frames(i, n, of, more = '') { this.p[i].sub.textContent = `Runde ${n} von ${of}${more && ` · ${more}`}`; }
  // state: ok (erkannt), near (gleich aus dem Bild), lost (nicht zu sehen). way: wohin das Kind gehen soll
  seen(i, state, way) {
    const e = i < 0 ? $('#seen') : this.p[i].seen, key = `${state} ${way}`; if (e.key === key) return; e.key = key;
    e.className = `seen ${state}`; e.innerHTML = SEEN[state === 'ok' ? 'ok' : way] || SEEN.back; e.setAttribute('aria-label', state === 'ok' ? 'Kamera sieht dich' : 'Zurück ins Kamerabild');
  }
  cue(i, c) { const p = this.p[i]; if (!p || p.cueNow === c) return; p.cueNow = c; p.cue.innerHTML = c ? (ICON[c] || '') + `<span>${CUE[c]}</span>` : ''; }
  pop(i, text, color) { const h = this.p[i].h; h.querySelectorAll('.pop:not(.up)').forEach((x) => x.remove()); const e = document.createElement('div'); e.className = 'pop'; e.textContent = text; e.style.color = color; e.onanimationend = () => e.remove(); h.append(e); }
  // Punkte weg: Die Anzeige oben blinkt rot, der Abzug fällt heraus
  loss(i, minus) { if (!minus) return; const h = this.p[i].h; h.querySelector('.minus')?.remove(); const e = document.createElement('div'); e.className = 'minus'; e.textContent = `−${minus}`; e.onanimationend = () => e.remove(); h.append(e); const c = h.querySelector('.tag').classList; c.remove('ouch'); void h.offsetWidth; c.add('ouch'); }
  note(i, text) { const m = this.p[i].h.querySelector('.again small'); if (m) m.textContent = text; }
  peng(i, minus, word = 'PENG!') { this.p[i].h.querySelector('.up')?.remove(); this.pop(i, word, '#ff3d6e'); this.edge(i, '#ff3d6e'); const e = this.p[i].h.querySelector('.pop'); e.classList.add('peng'); if (minus) { const m = document.createElement('small'); m.textContent = `−${minus} Punkte`; e.append(m); } }
  progress(v) { v.forEach((x, i) => { this.dots[i].style.left = `${x * 96}%`; }); }
  boss(name, k) { $('#boss').hidden = false; $('#clock').dataset.game = 'boxing'; $('#boss b').textContent = name; $('#boss i').style.width = `${k * 100}%`; }
  // Große Karte in der Mitte: Bild und Wort in einer Farbe, ohne Text ausblenden
  call(text, color = '#ffd21f', pics = [], small = '') {
    const e = $('#call'); e.hidden = !text; if (!text) return; e.style.setProperty('--c', color);
    e.innerHTML = `${pics.length ? `<span>${pics.map((p) => `<img src="${p}" alt="">`).join('')}</span>` : ''}<b>${text}</b>${small ? `<small>${small}</small>` : ''}`; e.classList.remove('in'); void e.offsetWidth; e.classList.add('in');
  }
  banner(t, small = false) { const b = $('#banner'); b.textContent = t; b.classList.toggle('small', small); b.classList.remove('go'); void b.offsetWidth; b.classList.add('go'); }
}
