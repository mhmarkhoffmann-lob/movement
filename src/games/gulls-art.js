/**
 * Übernommen aus Möwenalarm, einem anderen Spiel desselben Autors. Angepasst: Wasserballon statt Dose, Fadenkreuz je Spieler.
 *
 * Pictures of Möwenalarm, all drawn here as vector paths: no image files, nothing to load, sharp at any size.
 * The look follows the surf theme and the comic decks: sunset colours, dark ink outlines, two-tone shading.
 * Targets are drawn in units of a hundredth of their hit radius, so a figure always fits its hit area.
 */
import { H, KINDS, W, sealMs } from './gulls-rules.js';
const HORIZON = 330;
const SHORE = 470;
const INK = '#2b1712';
const CREAM = '#fff4dc';
const FRY = '#ffcf4a';
const TAU = Math.PI * 2;
// ---------- brushes ----------
const paths = new Map();
/** Path of a fixed SVG path string, built once; shapes that change every frame are built with new Path2D instead. */
function path(d) {
    let p = paths.get(d);
    if (!p)
        paths.set(d, (p = new Path2D(d)));
    return p;
}
const shape = (p) => (typeof p === 'string' ? path(p) : p);
function fill(ctx, p, color) {
    ctx.fillStyle = color;
    ctx.fill(shape(p));
}
function line(ctx, p, width, color = INK) {
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.stroke(shape(p));
}
/** A filled shape with shading inside its edge and an ink outline around it. */
function inked(ctx, p, color, width, shades = []) {
    fill(ctx, p, color);
    if (shades.length) {
        ctx.save();
        ctx.clip(shape(p));
        for (const [d, c] of shades)
            fill(ctx, d, c);
        ctx.restore();
    }
    line(ctx, p, width);
}
/** An arm, leg or stalk: a coloured line with an ink edge. */
function limb(ctx, d, width, color, edge) {
    line(ctx, d, width + edge * 2);
    line(ctx, d, width, color);
}
function circle(x, y, r) {
    const p = new Path2D();
    p.arc(x, y, r, 0, TAU);
    return p;
}
function ellipse(x, y, rx, ry, angle = 0) {
    const p = new Path2D();
    p.ellipse(x, y, rx, ry, angle, 0, TAU);
    return p;
}
function star(x, y, r, points = 5, inner = 0.45) {
    const p = new Path2D();
    for (let i = 0; i < points * 2; i++) {
        const a = (i * Math.PI) / points - Math.PI / 2;
        const rr = i % 2 ? r * inner : r;
        p.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr);
    }
    p.closePath();
    return p;
}
function round(ctx) {
    ctx.lineJoin = 'round';
    ctx.lineCap = 'round';
}
function fry(ctx, x, y, angle, length, width, edge) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.fillStyle = INK;
    ctx.fillRect(-width / 2 - edge, -length / 2 - edge, width + edge * 2, length + edge * 2);
    ctx.fillStyle = FRY;
    ctx.fillRect(-width / 2, -length / 2, width, length);
    ctx.fillStyle = '#e39a26';
    ctx.fillRect(width * 0.15, -length / 2, width * 0.35, length);
    ctx.restore();
}
/** Crossed-out eye of anything that has just met a can. */
const cross = (x, y, r) => `M${x - r} ${y - r} L${x + r} ${y + r} M${x + r} ${y - r} L${x - r} ${y + r}`;
function dazedStars(ctx, t, x, y) {
    const r = KINDS[t.kind].r;
    const size = Math.max(9, r * 0.22);
    round(ctx);
    for (let i = 0; i < 3; i++) {
        const a = t.dazed / 200 + (i * TAU) / 3;
        inked(ctx, star(x + Math.cos(a) * r * 0.8, y + Math.sin(a) * r * 0.2, size), '#ffe14d', Math.max(2, size * 0.16));
    }
}
// ---------- the beach ----------
/** Fixed pseudo-random numbers, so the beach looks the same every time. */
const noise = (i) => {
    const v = Math.sin(i * 127.1 + 11.7) * 43758.5453;
    return v - Math.floor(v);
};
function cloud(ctx, x, y, s, top, under) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    const d = 'M-190 0 C-176 -26 -132 -28 -112 -20 C-100 -58 -40 -66 -16 -38 C14 -76 82 -62 90 -24 C124 -36 168 -20 186 0 C120 12 -120 12 -190 0Z';
    fill(ctx, d, top);
    ctx.clip(path(d));
    fill(ctx, 'M-200 4 C-150 -14 -110 -4 -84 -10 C-46 -26 -10 -8 18 -14 C60 -30 92 -4 200 -4 V20 H-200Z', under);
    ctx.restore();
}
function lighthouse(ctx) {
    // headland with dunes, then the tower
    fill(ctx, `M0 ${HORIZON + 2} V268 C60 250 120 262 176 282 C250 290 330 312 420 ${HORIZON + 2}Z`, '#6d3d5e');
    fill(ctx, `M0 ${HORIZON + 2} V292 C80 280 170 300 236 306 C290 312 340 322 380 ${HORIZON + 2}Z`, '#51304f');
    ctx.save();
    ctx.translate(150, 280);
    const tower = 'M-17 0 L-11 -112 H11 L17 0Z';
    inked(ctx, tower, '#f7e3c6', 3, [
        ['M-20 -22 H20 V-46 H-20Z', '#c9402f'],
        ['M-20 -70 H20 V-94 H-20Z', '#c9402f'],
        ['M-20 0 V-116 H-4 L-6 0Z', '#5a2c4e55'],
    ]);
    const glow = ctx.createRadialGradient(0, -126, 2, 0, -126, 60);
    glow.addColorStop(0, '#fff3b0cc');
    glow.addColorStop(1, '#ffd98a00');
    fill(ctx, circle(0, -126, 60), glow);
    inked(ctx, 'M-9 -114 V-136 H9 V-114Z', '#ffe9a0', 3);
    inked(ctx, 'M-15 -110 H15 V-116 H-15Z', '#51304f', 2.5);
    inked(ctx, 'M-13 -136 Q0 -158 13 -136Z', '#c9402f', 3);
    ctx.restore();
}
/** A beach basket chair (Strandkorb) with striped cushions. */
function beachChair(ctx, x, y, s) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(s, s);
    fill(ctx, ellipse(16, 4, 132, 20), '#8a4a3266');
    const hood = 'M-98 -60 C-108 -150 -92 -212 -52 -222 C-10 -230 40 -230 70 -220 C102 -206 108 -140 100 -60Z';
    inked(ctx, hood, '#d99a55', 5, [['M-120 -60 V-230 H-62 C-86 -190 -84 -120 -80 -60Z', '#a9683a']]);
    // wicker
    ctx.save();
    ctx.clip(path(hood));
    for (let i = 0; i < 9; i++)
        line(ctx, `M-110 ${-216 + i * 20} Q0 ${-226 + i * 20} 110 ${-216 + i * 20}`, 2, '#8a4f2a88');
    ctx.restore();
    // inside of the hood with stripes
    const inside = 'M-70 -62 C-76 -130 -68 -186 -40 -194 C-6 -200 30 -200 50 -192 C76 -182 78 -130 72 -62Z';
    const stripes = [];
    for (let i = 0; i < 5; i++)
        stripes.push([`M${-66 + i * 30} -50 V-206 H${-51 + i * 30} V-50Z`, '#1f7f80']);
    inked(ctx, inside, CREAM, 4, [...stripes, ['M-80 -50 V-206 H60 V-176 C0 -186 -48 -176 -50 -50Z', '#5a2c4e44']]);
    // seat, armrests and base
    inked(ctx, 'M-104 0 L-98 -66 H100 L106 0Z', '#c8854a', 5, [['M-110 4 V-24 H110 V4Z', '#99592f']]);
    inked(ctx, 'M-76 -46 Q0 -56 78 -46 V-74 Q0 -84 -76 -74Z', '#e8664a', 4, [['M-80 -44 V-56 Q0 -66 80 -56 V-44Z', '#b9432f']]);
    inked(ctx, 'M-112 -62 H-70 V-78 H-112Z', '#d99a55', 4);
    inked(ctx, 'M72 -62 H114 V-78 H72Z', '#d99a55', 4);
    line(ctx, 'M-96 -36 H98 M-100 -16 H102', 2.5, '#6e3c1f');
    ctx.restore();
}
function surfboard(ctx, x, y, angle, s, base, art) {
    ctx.save();
    ctx.translate(x, y);
    fill(ctx, ellipse(18, 4, 46 * s, 11 * s), '#8a4a3266');
    ctx.rotate(angle);
    ctx.scale(s, s);
    const board = 'M-26 6 C-46 -80 -40 -190 0 -250 C40 -190 46 -80 26 6Z';
    fill(ctx, board, base);
    ctx.save();
    ctx.clip(path(board));
    art(ctx);
    fill(ctx, 'M-60 20 V-260 H0 C-30 -190 -34 -80 -14 20Z', '#5a2c4e33');
    ctx.restore();
    line(ctx, board, 5);
    line(ctx, 'M0 -240 V0', 2, '#2b171255');
    // sand heaped up around the tail
    fill(ctx, 'M-52 14 Q-30 -10 0 -6 Q34 -10 54 14Z', '#e6ac66');
    ctx.restore();
}
function flower(ctx, x, y, r, color) {
    for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5 - Math.PI / 2;
        const petal = ellipse(x + Math.cos(a) * r * 0.55, y + Math.sin(a) * r * 0.55, r * 0.55, r * 0.38, a);
        fill(ctx, petal, color);
        line(ctx, petal, r * 0.08);
    }
    fill(ctx, circle(x, y, r * 0.2), FRY);
}
function starfish(ctx, x, y, r, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(1, 0.7);
    ctx.rotate(angle);
    ctx.lineJoin = 'round';
    fill(ctx, star(4, 8, r * 1.05), '#9a583266');
    line(ctx, star(0, 0, r), 10);
    line(ctx, star(0, 0, r), 5, '#e8664a');
    fill(ctx, star(0, 0, r), '#e8664a');
    for (let i = 0; i < 5; i++) {
        const a = (i * TAU) / 5 - Math.PI / 2;
        fill(ctx, circle(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, r * 0.09), '#ffd0a0');
    }
    ctx.restore();
}
function shell(ctx, x, y, s, angle) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(s, s);
    inked(ctx, 'M-5 10 L-20 -4 C-18 -22 18 -22 20 -4 L5 10Z', '#fbe3cf', 3, [['M-24 12 V-24 H-6 L-2 12Z', '#e0a58a']]);
    line(ctx, 'M0 8 V-15 M-3 8 L-11 -12 M3 8 L11 -12', 1.6, '#a4604c');
    ctx.restore();
}
function paintBeach(ctx) {
    round(ctx);
    const sky = ctx.createLinearGradient(0, 0, 0, HORIZON);
    sky.addColorStop(0, '#4b3a7c');
    sky.addColorStop(0.35, '#a34a7c');
    sky.addColorStop(0.68, '#ee6f4c');
    sky.addColorStop(1, '#ffc56c');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, HORIZON);
    const glow = ctx.createRadialGradient(1050, HORIZON - 20, 20, 1050, HORIZON - 20, 460);
    glow.addColorStop(0, '#fff0a8dd');
    glow.addColorStop(0.35, '#ffc56c77');
    glow.addColorStop(1, '#ffc56c00');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, HORIZON);
    // sun, cut by the horizon
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, HORIZON);
    ctx.clip();
    fill(ctx, circle(1050, HORIZON - 26, 92), '#ffd873');
    fill(ctx, circle(1050, HORIZON - 26, 78), '#fff0a8');
    ctx.restore();
    cloud(ctx, 420, 120, 1.25, '#c85f86', '#8d4680');
    cloud(ctx, 760, 210, 0.9, '#ff9a6a', '#e0645c');
    cloud(ctx, 1390, 150, 1.35, '#e0708a', '#a34a7c');
    cloud(ctx, 1240, 268, 0.75, '#ffb577', '#f07e58');
    cloud(ctx, 60, 200, 0.95, '#d9668a', '#97477f');
    cloud(ctx, 1010, 84, 0.7, '#b9578a', '#7f4181');
    // sea
    const sea = ctx.createLinearGradient(0, HORIZON, 0, SHORE);
    sea.addColorStop(0, '#1d6f7e');
    sea.addColorStop(0.5, '#25898c');
    sea.addColorStop(1, '#5cc2b4');
    ctx.fillStyle = sea;
    ctx.fillRect(0, HORIZON, W, SHORE - HORIZON + 30);
    for (let row = 0; row < 7; row++) {
        const y = HORIZON + 10 + row * row * 2.4 + row * 5;
        const len = 26 + row * 14;
        for (let i = 0; i < 16; i++) {
            const x = noise(row * 40 + i) * W;
            const l = len * (0.6 + noise(row * 70 + i));
            line(ctx, `M${x} ${y} q${l / 4} ${-2 - row} ${l / 2} 0 t${l / 2} 0`, 1.5 + row * 0.4, i % 3 ? '#0f566655' : '#a9eee088');
        }
    }
    // the sun on the water
    for (let i = 0; i < 9; i++) {
        const w = 96 - i * 4 + noise(i) * 60;
        fill(ctx, ellipse(1050 + (noise(i + 9) - 0.5) * 30, HORIZON + 6 + i * 13, w, 2.6 + i * 0.35), '#ffe39acc');
    }
    lighthouse(ctx);
    line(ctx, `M0 ${HORIZON} H${W}`, 2, '#ffd9a066');
    // sand: wet strip, foam, then the dry beach
    const edge = `M-20 482 C160 462 300 492 470 478 S800 460 960 480 S1290 494 1420 474 S1560 470 ${W + 20} 480 V${H + 20} H-20Z`;
    fill(ctx, edge, '#b97a4e');
    const dry = `M0 520 C200 500 360 530 560 514 S900 500 1080 520 S1400 526 ${W} 508 V${H} H0Z`;
    const sand = ctx.createLinearGradient(0, 510, 0, H);
    sand.addColorStop(0, '#e2a565');
    sand.addColorStop(0.45, '#f2c380');
    sand.addColorStop(1, '#d99a58');
    fill(ctx, dry, sand);
    line(ctx, edge, 9, '#fff6e6');
    line(ctx, 'M0 494 C160 474 300 504 470 490 S800 472 960 492 S1290 506 1420 486 S1560 482 1600 492', 3, '#fff6e688');
    // ripples and grains
    for (let i = 0; i < 46; i++) {
        const y = 540 + noise(i + 300) * 330;
        const x = noise(i + 400) * W;
        const l = 50 + noise(i + 500) * 110;
        line(ctx, `M${x} ${y} q${l / 4} -7 ${l / 2} 0 t${l / 2} 0`, 2.5, i % 2 ? '#b8743f55' : '#ffe2ae88');
    }
    for (let i = 0; i < 260; i++)
        fill(ctx, circle(noise(i + 600) * W, 530 + noise(i + 900) * 360, 1 + noise(i + 1200) * 1.6), i % 2 ? '#a8653688' : '#fff0c888');
    // footprints from the chair to the water
    for (let i = 0; i < 9; i++) {
        const x = 470 + i * 44 + (i % 2) * 8;
        const y = 676 - i * 17 + (i % 2) * 16;
        fill(ctx, ellipse(x, y, 13 - i * 0.6, 6 - i * 0.3, -0.35), '#a8653677');
    }
    beachChair(ctx, 300, 690, 0.92);
    surfboard(ctx, 1398, 640, -0.1, 0.86, '#f4c04a', (c) => {
        fill(c, 'M-60 -60 H60 V-96 H-60Z M-60 -112 H60 V-124 H-60Z', '#e8664a');
        fill(c, 'M-60 -176 H60 V-188 H-60Z', '#1f7f80');
    });
    surfboard(ctx, 1486, 664, 0.09, 0.94, '#d2483a', (c) => {
        flower(c, 0, -122, 32, CREAM);
        fill(c, 'M-60 -30 Q0 -58 60 -30 V20 H-60Z', '#ffcf73');
    });
    starfish(ctx, 1130, 700, 30, 0.3);
    shell(ctx, 700, 740, 0.9, 0.2);
    shell(ctx, 930, 610, 0.6, -0.4);
    shell(ctx, 1270, 760, 0.75, 0.5);
    // evening light falls off towards the edges
    const dusk = ctx.createRadialGradient(W / 2, H * 0.5, H * 0.55, W / 2, H * 0.5, W * 0.66);
    dusk.addColorStop(0, '#3a164400');
    dusk.addColorStop(1, '#3a164477');
    ctx.fillStyle = dusk;
    ctx.fillRect(0, 0, W, H);
}
function grass(ctx, x, y, s, seed) {
    for (let i = 0; i < 13; i++) {
        const lean = (i - 6) * 9 + (noise(seed + i) - 0.5) * 16;
        const h = (70 + noise(seed + i + 20) * 60) * s;
        const bx = x + (i - 6) * 5 * s;
        const blade = `M${bx - 4 * s} ${y} Q${bx + lean * 0.2 * s} ${y - h * 0.6} ${bx + lean * s} ${y - h} Q${bx + lean * 0.35 * s + 5 * s} ${y - h * 0.5} ${bx + 5 * s} ${y}Z`;
        inked(ctx, blade, i % 3 ? '#5d8a4a' : '#86a854', 2.5);
    }
}
/** Near layer: a groyne post, dunes and marram grass, drawn between the far and the near birds. */
function paintForeground(ctx) {
    round(ctx);
    // post with rope, as wide and high as it has to be for a gull to vanish behind it for a moment only
    inked(ctx, 'M88 830 L92 526 Q108 512 124 526 L128 830Z', '#8a5630', 4, [
        ['M84 830 V510 H102 L100 830Z', '#5f3820'],
        ['M88 530 Q108 516 128 530 V538 Q108 526 88 538Z', '#c08a52'],
    ]);
    line(ctx, 'M112 560 V640 M118 670 V760 M106 600 V700', 2, '#4a2a16');
    for (let i = 0; i < 3; i++)
        limb(ctx, `M90 ${574 + i * 11} Q108 ${586 + i * 11} 126 ${574 + i * 11}`, 7, '#e6cf9c', 2);
    const dune = `M-10 790 C200 744 400 740 800 800 S1300 842 ${W + 10} 770 V${H + 10} H-10Z`;
    grass(ctx, 60, 806, 0.95, 5);
    grass(ctx, 1240, 836, 0.7, 60);
    inked(ctx, dune, '#d08e4e', 5, [
        [`M-10 830 C240 772 460 790 800 838 S1300 880 ${W + 10} 812 V${H + 10} H-10Z`, '#b87440'],
    ]);
    line(ctx, `M10 797 C200 753 400 750 780 806`, 4, '#ffd79a');
    line(ctx, 'M860 818 C1080 846 1320 844 1560 788', 4, '#ffd79a');
    grass(ctx, 190, 880, 1.05, 90);
    grass(ctx, 560, 905, 0.8, 130);
    grass(ctx, 1080, 915, 0.85, 170);
}
function layer(paint) {
    let done = null;
    return () => {
        if (!done) {
            done = document.createElement('canvas');
            done.width = W;
            done.height = H;
            paint(done.getContext('2d'));
        }
        return done;
    };
}
// both layers never change, so they are painted once and then only copied
const beach = layer(paintBeach);
const foreground = layer(paintForeground);
export function drawBeach(ctx, now) {
    ctx.drawImage(beach(), 0, 0);
    // glints on the water
    round(ctx);
    for (let i = 0; i < 22; i++) {
        const a = Math.sin(now / 600 + i * 2.1);
        if (a <= 0)
            continue;
        const y = HORIZON + 10 + noise(i + 30) * 118;
        const near = (y - HORIZON) / (SHORE - HORIZON);
        const x = i % 2 ? 1050 + (noise(i) - 0.5) * 260 : noise(i) * W;
        ctx.globalAlpha = a * 0.8;
        line(ctx, ellipse(x, y, 6 + near * 14, 0.6), 1.5 + near * 1.5, '#fff3c4');
    }
    ctx.globalAlpha = 1;
}
export function drawForeground(ctx) {
    ctx.drawImage(foreground(), 0, 0);
}
const GULL = { body: '#fffaf0', shade: '#c9bdd8', wing: '#a9b4c6', wingShade: '#7f8aa6', tip: '#33293a' };
const PLUMAGE = {
    near: GULL,
    mid: GULL,
    // in the distance the evening air tints the bird
    far: { body: '#fbe6dc', shade: '#c7a3bd', wing: '#a58fb0', wingShade: '#80698f', tip: '#4a3355' },
    gold: { body: '#ffd84a', shade: '#e29a1e', wing: '#f4b428', wingShade: '#c67d14', tip: '#8a4a0c' },
};
/** One wing; up runs from 1 (raised) to -1 (lowered), the tip lags behind the elbow. */
function wing(ctx, up, tipUp, c, lw, far) {
    const x = far ? 20 : 0;
    const y = -22;
    const ex = 34 + x;
    const ey = y - up * 66;
    const tx = -58 + x + Math.abs(tipUp) * 18;
    const ty = y - tipUp * 132 - up * 8;
    // feathered trailing edge from the tip back to the body
    const bx = -56 + x;
    const by = y + 10;
    let back = '';
    const n = 4;
    for (let i = 1; i <= n; i++) {
        const p = i / n;
        const px = tx + (bx - tx) * p - Math.sin(p * Math.PI) * 14;
        const py = ty + (by - ty) * p;
        const q = (i - 0.5) / n;
        back += ` Q${tx + (bx - tx) * q - Math.sin(q * Math.PI) * 14 - 20} ${ty + (by - ty) * q} ${px} ${py}`;
    }
    // new shapes every frame: built directly, not through the path cache
    const wingPath = new Path2D(`M${28 + x} ${y} Q${ex + 8} ${(y + ey) / 2} ${ex - 4} ${ey} Q${(ex + tx) / 2 + 8} ${ty + (ey - ty) * 0.3} ${tx} ${ty}${back} Z`);
    const tip = new Path2D();
    tip.arc(tx, ty, 46, 0, TAU);
    const inner = new Path2D(`M${bx - 40} ${by} L${tx - 40} ${ty} L${tx + 10} ${ty} Q${ex - 34} ${(ey + ty) / 2} ${x - 8} ${y}Z`);
    inked(ctx, wingPath, far ? c.wingShade : c.wing, lw, far ? [[tip, c.tip]] : [[inner, c.wingShade], [tip, c.tip]]);
}
const GULL_BODY = 'M-94 -8 C-62 -36 -12 -42 30 -44 C38 -72 70 -84 94 -68 C113 -55 115 -32 102 -16 C90 6 72 42 10 46 C-40 48 -78 24 -94 -8Z';
/** A gull looking right, its middle at 0/0, in units of a hundredth of its radius. */
function gullFigure(ctx, kind, beat, dazed, lw) {
    const c = PLUMAGE[kind];
    const up = Math.sin(beat);
    const tipUp = Math.sin(beat - 0.6);
    round(ctx);
    wing(ctx, up, tipUp, c, lw, true);
    // tail and tucked feet
    inked(ctx, 'M-78 -14 L-136 -26 L-128 -8 L-144 4 L-124 10 L-74 16Z', c.body, lw, [['M-150 -30 H-116 V20 H-150Z', c.tip]]);
    limb(ctx, 'M-30 40 L-62 52 M-14 44 L-46 60', 6, '#f0862a', lw * 0.6);
    inked(ctx, GULL_BODY, c.body, lw, [
        ['M-100 -6 C-50 26 40 26 74 -14 C92 -14 104 -24 112 -40 V60 H-100Z', c.shade],
        ['M112 -40 C104 -4 70 46 10 48 C60 34 92 0 100 -36Z', '#ff9a5c88'],
    ]);
    // beak: open with the tongue out once hit, else closed on the loot
    if (dazed) {
        inked(ctx, 'M102 -34 L132 -8 L98 -18Z', '#e07a1e', lw);
        limb(ctx, 'M108 -26 Q124 -20 122 -4', 7, '#e8566a', lw * 0.5);
    }
    else if (kind === 'near') {
        // a whole bag of fries, red and white
        for (let i = 0; i < 4; i++)
            fry(ctx, 116 + i * 9, -24 - (i % 2) * 6, -0.3 + i * 0.2, 34, 7, lw * 0.4);
        inked(ctx, 'M102 -18 L150 -18 L132 38 H120Z', '#fff4dc', lw, [['M112 -22 H122 L126 42 H118Z M133 -22 H143 L132 42 H128Z', '#d63a2c']]);
    }
    else if (kind !== 'gold') {
        fry(ctx, 130, -26, 0.25, 48, 9, lw * 0.5);
        fry(ctx, 120, -24, -0.35, 42, 9, lw * 0.5);
    }
    inked(ctx, 'M102 -56 C124 -60 144 -52 148 -34 C149 -26 141 -24 138 -32 C126 -34 114 -32 103 -30Z', '#ffa92e', lw, [
        ['M100 -40 C120 -44 140 -40 152 -26 V-20 H100Z', '#e07a1e'],
    ]);
    if (kind !== 'far')
        fill(ctx, circle(133, -38, 4), '#d63a2c');
    // face
    if (dazed)
        line(ctx, cross(82, -50, 9), lw * 1.2);
    else if (kind === 'gold') {
        // too cool for this beach
        inked(ctx, 'M52 -62 L112 -62 C113 -40 88 -36 82 -52 C74 -36 54 -40 52 -62Z', '#231a2e', lw * 0.8);
        line(ctx, 'M52 -60 L32 -54', lw);
        line(ctx, 'M62 -56 L68 -48 M92 -57 L98 -49', lw * 0.6, '#fff6d0');
        limb(ctx, 'M34 -30 Q62 -2 96 -14', 5, '#fff0a0', lw * 0.5);
    }
    else {
        inked(ctx, circle(82, -50, 12), '#fff7d6', lw * 0.8);
        fill(ctx, circle(86, -49, 6), INK);
        line(ctx, 'M66 -66 L94 -58', lw * 1.3);
    }
    if (kind === 'mid') {
        // a little pirate
        inked(ctx, 'M36 -58 C44 -88 86 -94 104 -62 C82 -72 58 -70 36 -58Z', '#d2483a', lw, [[circle(64, -76, 4), CREAM], [circle(84, -76, 4), CREAM]]);
        inked(ctx, 'M38 -58 L14 -72 L20 -56 L8 -44 L36 -50Z', '#d2483a', lw);
    }
    wing(ctx, up, tipUp, c, lw, false);
}
function drawGull(ctx, t) {
    const kind = t.kind;
    const r = KINDS[kind].r;
    const dazed = t.dazed >= 0;
    ctx.save();
    ctx.translate(t.x, t.y);
    if (kind === 'gold') {
        const glow = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2);
        glow.addColorStop(0, '#fff0a0aa');
        glow.addColorStop(1, '#ffd84a00');
        fill(ctx, circle(0, 0, r * 2), glow);
    }
    if (dazed)
        ctx.rotate(Math.sin(t.dazed / 90) * 0.6);
    ctx.scale(((t.vx >= 0 ? 1 : -1) * r) / 100, r / 100);
    gullFigure(ctx, kind, (t.age / 1000) * (dazed ? 30 : 12), dazed, Math.max(5, 220 / r));
    ctx.restore();
    if (kind === 'gold' && !dazed) {
        for (let i = 0; i < 4; i++) {
            const p = (t.age / 500 + i / 4) % 1;
            const back = t.vx >= 0 ? -1 : 1;
            fill(ctx, star(t.x + back * (50 + p * 90), t.y + Math.sin(i * 2.4) * 34, 13 * (1 - p), 4, 0.3), '#fff3b0');
        }
    }
    if (dazed)
        dazedStars(ctx, t, t.x, t.y - r * 0.9);
}
function drawBall(ctx, t) {
    const lw = 9;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(KINDS.ball.r / 100, KINDS.ball.r / 100);
    round(ctx);
    ctx.save();
    ctx.clip(circle(0, 0, 100));
    ctx.rotate(t.age / 200);
    // six bent panels that meet beside the middle, so the ball looks round while it spins
    const panels = ['#e2402f', CREAM, '#2a6fc4', CREAM, '#f7bf2c', CREAM];
    const px = 22;
    const py = -26;
    panels.forEach((c, i) => {
        const at = (k) => [Math.cos((k * TAU) / 6) * 130, Math.sin((k * TAU) / 6) * 130];
        const bend = (k) => [Math.cos((k * TAU) / 6 + 0.45) * 62, Math.sin((k * TAU) / 6 + 0.45) * 62];
        const [ax, ay] = at(i);
        const [bx, by] = at(i + 1);
        const [cx, cy] = bend(i);
        const [dx, dy] = bend(i + 1);
        const mx = (ax + bx) * 0.75;
        const my = (ay + by) * 0.75;
        const d = `M${px} ${py} Q${cx} ${cy} ${ax} ${ay} L${mx} ${my} L${bx} ${by} Q${dx} ${dy} ${px} ${py}Z`;
        const p = path(d);
        fill(ctx, p, c);
        line(ctx, p, 5);
    });
    inked(ctx, circle(px, py, 15), CREAM, 5);
    ctx.restore();
    // light and shade stay put while the ball turns
    ctx.save();
    ctx.clip(circle(0, 0, 100));
    fill(ctx, 'M-110 0 C-70 80 50 90 104 -20 V110 H-110Z', '#4a1c4a44');
    fill(ctx, ellipse(-38, -56, 26, 13, -0.6), '#ffffffcc');
    ctx.restore();
    line(ctx, circle(0, 0, 100), lw);
    ctx.restore();
}
const CRAB_CLAW = 'M-6 34 C-40 26 -48 -14 -26 -40 C-20 -48 -10 -50 -4 -46 L-10 -14 L16 -44 C36 -30 38 8 20 26 C12 34 2 36 -6 34Z';
function drawCrab(ctx, t) {
    const r = KINDS.crab.r;
    const dazed = t.dazed >= 0;
    const lw = 7;
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(r / 100, r / 100);
    fill(ctx, ellipse(0, dazed ? 60 : 78, 120, 16), '#8a4a3277');
    // knocked onto its back, legs kicking
    if (dazed)
        ctx.scale(1, -1);
    round(ctx);
    const kick = Math.sin(t.age / (dazed ? 40 : 90));
    for (const side of [-1, 1])
        for (let i = 0; i < 3; i++) {
            const k = kick * (i % 2 ? -1 : 1) * 9;
            const leg = new Path2D(`M${side * 54} ${14 + i * 12} L${side * (108 + i * 2)} ${4 + i * 22 + k} L${side * (122 - i * 10)} ${52 + i * 14 + k}`);
            line(ctx, leg, 24);
            line(ctx, leg, 11, '#c93f22');
        }
    for (const side of [-1, 1]) {
        line(ctx, `M${side * 70} -14 L${side * 100} -36`, 26);
        line(ctx, `M${side * 70} -14 L${side * 100} -36`, 13, '#d94a28');
        ctx.save();
        ctx.translate(side * 104, -66 + kick * 7 * side);
        ctx.scale(side, 1);
        ctx.rotate(0.15);
        // the right claw has its share of the fries
        if (side > 0 && !dazed)
            fry(ctx, 4, -46, 0.35, 62, 14, 4);
        inked(ctx, CRAB_CLAW, '#ee5a33', lw, [['M-50 40 V8 C-20 26 20 20 40 -10 V40Z', '#b5341b']]);
        ctx.restore();
    }
    // eyes on stalks
    for (const side of [-1, 1]) {
        limb(ctx, `M${side * 24} -52 L${side * 30} -88`, 9, '#d94a28', 5);
        inked(ctx, circle(side * 31, -96, 18), '#fffaf0', lw * 0.8);
        if (dazed)
            line(ctx, cross(side * 31, -96, 8), 6);
        else
            fill(ctx, circle(side * 31 + (t.vx >= 0 ? 5 : -5), -95, 8), INK);
    }
    inked(ctx, 'M-92 -4 C-90 -52 -44 -68 0 -68 C44 -68 90 -52 92 -4 C86 40 44 58 0 58 C-44 58 -86 40 -92 -4Z', '#ee5a33', lw, [
        ['M-100 6 C-50 38 50 38 100 6 V70 H-100Z', '#b5341b'],
        ['M-66 -34 C-40 -58 30 -60 58 -44 C24 -50 -30 -48 -66 -34Z', '#ffa06a'],
        [circle(-50, -8, 7), '#ffa06a'],
        [circle(46, -20, 6), '#ffa06a'],
        [circle(62, -4, 4), '#ffa06a'],
    ]);
    line(ctx, dazed ? 'M-20 18 Q0 0 20 18' : 'M-28 6 Q0 32 28 6', 6);
    ctx.restore();
    if (dazed)
        dazedStars(ctx, t, t.x, t.y - r);
}
/** 0 under water … 1 fully up: a seal comes up, stays, goes down again. */
function sealUp(t) {
    if (t.dazed >= 0)
        return Math.max(0, 1 - t.dazed / 500);
    const life = sealMs(t);
    return Math.max(0, Math.min(1, t.age / 300, (life - t.age) / 300));
}
function drawSeal(ctx, t) {
    const r = KINDS.seal.r;
    const water = t.y + r * 0.7;
    const up = sealUp(t);
    const dazed = t.dazed >= 0;
    const lw = 6.5;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, water);
    // the front rim of the ring is where the water closes round the body
    ctx.ellipse(t.x, water, r * 0.98, r * 0.17, 0, 0, TAU);
    ctx.clip();
    ctx.translate(t.x, t.y + (1 - up) * r * 1.8);
    ctx.scale(r / 100, r / 100);
    round(ctx);
    inked(ctx, 'M-82 140 C-90 64 -70 20 -64 -20 C-68 -72 -38 -104 0 -104 C38 -104 68 -72 64 -20 C70 20 90 64 82 140Z', '#9aa0b8', lw, [
        ['M-100 140 V-110 H-30 C-60 -70 -44 -20 -46 20 C-48 60 -60 100 -56 140Z', '#6c6f90'],
        ['M-34 140 C-38 80 -26 34 0 30 C30 34 44 80 40 140Z', '#d9d5dd'],
        ['M44 -84 C64 -60 62 -30 60 -10 C66 20 82 60 80 140 H94 V-90Z', '#ffb27a'],
        [ellipse(-26, -84, 8, 5), '#5c5f80'],
        [ellipse(16, -88, 7, 4), '#5c5f80'],
        [ellipse(-2, -76, 5, 3.5), '#5c5f80'],
        [ellipse(54, 40, 8, 6), '#6c6f90'],
        [ellipse(60, 66, 6, 5), '#6c6f90'],
    ]);
    for (const side of [-1, 1]) {
        if (dazed)
            line(ctx, cross(side * 31, -48, 10), 7);
        else {
            fill(ctx, circle(side * 31, -48, 14), INK);
            fill(ctx, circle(side * 31 + 4, -53, 5), '#ffffff');
            fill(ctx, circle(side * 31 - 5, -43, 2.5), '#ffffffaa');
        }
    }
    if (dazed)
        inked(ctx, ellipse(0, 4, 13, 15), '#8f2f3c', 5);
    else
        line(ctx, 'M-14 2 Q0 14 14 2', 5);
    inked(ctx, ellipse(-17, -16, 21, 16, 0.2), '#e9e4e6', 4.5);
    inked(ctx, ellipse(17, -16, 21, 16, -0.2), '#e9e4e6', 4.5);
    inked(ctx, 'M-14 -34 Q0 -42 14 -34 Q10 -20 0 -18 Q-10 -20 -14 -34Z', '#3a2833', 3);
    for (const side of [-1, 1])
        line(ctx, `M${side * 24} -16 L${side * 74} -26 M${side * 24} -12 L${side * 76} -8 M${side * 22} -8 L${side * 68} 10`, 2.6, '#fff8ea');
    ctx.restore();
    // rings and foam on the water line
    if (up > 0) {
        ctx.globalAlpha = up;
        line(ctx, ellipse(t.x, water, r * 1.25, r * 0.24), 2.5, '#d8fff4aa');
        line(ctx, ellipse(t.x, water, r * 0.98, r * 0.17), 5, '#ffffff');
        ctx.globalAlpha = 1;
    }
    if (dazed)
        dazedStars(ctx, t, t.x, t.y - r * 1.1 + (1 - up) * r);
}
function drawSurfer(ctx, t) {
    const r = KINDS.surfer.r;
    const face = t.vx >= 0 ? 1 : -1;
    const dazed = t.dazed >= 0;
    const board = t.y + r * 0.75;
    const lw = 5.5;
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, W, board + 6);
    ctx.clip();
    ctx.translate(t.x, board + (dazed ? t.dazed / 20 : 0));
    // knocked off: rig and rider topple into the water
    if (dazed)
        ctx.rotate(face * Math.min(1.4, t.dazed / 250));
    ctx.scale((face * r) / 100, r / 100);
    ctx.translate(0, dazed ? 0 : Math.sin(t.age / 250) * 5);
    round(ctx);
    // spray behind the board
    if (!dazed)
        for (let i = 0; i < 6; i++) {
            const p = (t.age / 420 + i / 6) % 1;
            ctx.globalAlpha = 1 - p;
            fill(ctx, circle(-88 - p * 62, -4 - Math.sin(p * Math.PI) * (16 + i * 4), 9 - p * 5), '#ffffff');
        }
    ctx.globalAlpha = 1;
    inked(ctx, 'M-100 -10 C-60 -16 60 -18 108 -20 C96 2 50 10 -20 10 C-70 10 -96 4 -100 -10Z', '#ffcf73', lw, [['M-110 0 C-40 4 50 0 112 -14 V20 H-110Z', '#e8664a']]);
    // sail in broad stripes, with mast and boom
    inked(ctx, 'M-8 -176 C44 -152 84 -102 82 -60 C62 -38 24 -26 -8 -24Z', CREAM, lw, [
        ['M-12 -180 L60 -150 L40 -122 L-12 -134Z', '#e8483c'],
        ['M-12 -108 L100 -92 L96 -62 L-12 -76Z', '#1f8c8a'],
        ['M-12 -52 L92 -52 V-20 H-12Z', '#e8483c'],
        ['M48 -150 C70 -110 70 -60 40 -20 H100 V-150Z', '#5a2c4e33'],
    ]);
    line(ctx, 'M-8 -180 V-10', 8);
    // rider leaning back against the wind
    const skin = '#d98a56';
    limb(ctx, 'M-68 -62 L-44 -40 L-52 -14', 13, skin, 4);
    limb(ctx, 'M-70 -62 L-74 -36 L-80 -14', 13, skin, 4);
    line(ctx, 'M-14 -90 H70', 6, '#3a2833');
    inked(ctx, 'M-86 -112 C-80 -122 -58 -120 -52 -110 L-54 -68 H-84Z', skin, lw, [['M-90 -60 V-120 H-76 L-74 -60Z', '#b0653c']]);
    inked(ctx, 'M-86 -74 H-52 L-46 -48 L-62 -46 L-68 -56 L-72 -44 L-88 -46Z', '#1f7f80', lw, [['M-84 -66 L-50 -60 V-54 L-84 -60Z', '#ffcf73']]);
    limb(ctx, 'M-62 -106 L-38 -92 L-10 -92', 10, skin, 4);
    inked(ctx, circle(-64, -138, 17), skin, lw);
    inked(ctx, 'M-46 -146 C-52 -166 -82 -164 -86 -142 C-96 -136 -94 -124 -88 -118 C-84 -126 -78 -130 -76 -140 C-66 -140 -56 -142 -46 -146Z', '#ffd35a', lw * 0.8);
    if (dazed)
        line(ctx, cross(-56, -136, 4), 4);
    else {
        fill(ctx, circle(-55, -137, 3), INK);
        line(ctx, 'M-60 -129 Q-54 -125 -50 -130', 3);
    }
    ctx.restore();
    // bow wave
    if (!dazed)
        line(ctx, new Path2D(`M${t.x - r} ${board + 6} q${r / 4} -7 ${r / 2} 0 t${r / 2} 0 t${r / 2} 0 t${r / 2} 0`), 4, '#ffffffdd');
    if (dazed)
        dazedStars(ctx, t, t.x, t.y - r * 0.9);
}
export function drawTarget(ctx, t) {
    if (t.size === 1) return drawKind(ctx, t);
    ctx.save();
    ctx.translate(t.x, t.y);
    ctx.scale(t.size, t.size);
    ctx.translate(-t.x, -t.y);
    drawKind(ctx, t);
    ctx.restore();
}
function drawKind(ctx, t) {
    if (t.kind === 'ball')
        drawBall(ctx, t);
    else if (t.kind === 'crab')
        drawCrab(ctx, t);
    else if (t.kind === 'seal')
        drawSeal(ctx, t);
    else if (t.kind === 'surfer')
        drawSurfer(ctx, t);
    else
        drawGull(ctx, t);
}
// ---------- throws ----------
/** Wasserballon, etwa 40 × 48 um 0/0 bei Größe 1. */
export function drawBalloon(ctx, x, y, scale, angle, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(angle);
    ctx.scale(scale, scale);
    round(ctx);
    inked(ctx, 'M-5 28 L0 20 L5 28Z', color, 3);
    inked(ctx, 'M0 22 C-20 14 -24 -4 -18 -16 C-12 -28 12 -28 18 -16 C24 -4 20 14 0 22Z', color, 3, [
        ['M0 24 C16 14 14 -10 6 -28 H30 V24Z', '#1a2a4433'],
        [ellipse(-8, -12, 4, 7, 0.4), '#ffffffcc'],
    ]);
    ctx.restore();
}
/** Flash where the can lands, p from 0 to 1. */
export function drawImpact(ctx, x, y, p) {
    if (p >= 1)
        return;
    const r = 34 + p * 44;
    ctx.save();
    ctx.lineJoin = 'round';
    ctx.globalAlpha = 1 - p * p;
    inked(ctx, star(x, y, r, 9, 0.6), '#ffcf4a', 5);
    fill(ctx, star(x, y, r * 0.62, 9, 0.6), '#fffbe6');
    ctx.restore();
}
export function drawFeathers(ctx, x, y, p, gold) {
    if (p >= 1)
        return;
    ctx.save();
    round(ctx);
    ctx.globalAlpha = 1 - p * p;
    for (let i = 0; i < 8; i++) {
        const a = (i * Math.PI) / 4 + i;
        ctx.save();
        ctx.translate(x + Math.cos(a) * p * 100, y + Math.sin(a) * p * 76 + p * p * 60);
        ctx.rotate(a + Math.sin(p * 6 + i) * 0.7);
        inked(ctx, 'M-15 0 C-8 -9 8 -9 17 -1 C8 7 -8 7 -15 0Z', gold ? '#ffd84a' : '#fffaf0', 2.5);
        line(ctx, 'M-21 1 L8 -1', 1.8);
        ctx.restore();
    }
    ctx.restore();
}
export function drawFries(ctx, x, y, p) {
    if (p >= 1)
        return;
    for (let i = 0; i < 6; i++)
        fry(ctx, x + (i - 2.5) * (13 + p * 32), y + p * p * 700 - Math.sin(p * Math.PI) * (20 + (i % 3) * 16), p * (i + 1) * 4, 30, 7, 2);
}
export function drawSpray(ctx, x, y, p, kind) {
    // past its end the radius would turn negative, and arc() throws
    if (p >= 1)
        return;
    ctx.save();
    ctx.globalAlpha = 1 - p * p;
    const [light, dark] = kind === 'splash' ? ['#e6fff8', '#1d6f7e'] : ['#ffdf9f', '#a86536'];
    if (kind === 'splash')
        line(ctx, ellipse(x, y, 30 + p * 90, 6 + p * 14), 4 * (1 - p) + 1, light);
    for (let i = 0; i < 13; i++) {
        const a = Math.PI + (i / 12) * Math.PI;
        const v = 120 + (i % 3) * 55;
        const drop = circle(x + Math.cos(a) * v * p, y + Math.sin(a) * v * p + 400 * p * p, (5 + (i % 3) * 2.5) * (1 - p) + 2);
        line(ctx, drop, 3.5, dark);
        fill(ctx, drop, light);
    }
    ctx.restore();
}
export function drawPoints(ctx, x, y, p, text, bad) {
    if (p >= 1)
        return;
    ctx.save();
    ctx.globalAlpha = 1 - p * p;
    // keep the text inside the picture (about 17 units per letter to each side)
    const half = Math.min(780, text.length * 17 + 20);
    ctx.translate(Math.max(half, Math.min(1600 - half, x)), Math.max(230, y) - p * 80);
    // pops up a little too large, then settles
    const s = p < 0.15 ? 0.6 + (p / 0.15) * 0.6 : 1.2 - Math.min(1, (p - 0.15) / 0.12) * 0.2;
    ctx.scale(s, s);
    ctx.rotate(-0.06);
    ctx.font = '64px Bagel, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineJoin = 'round';
    ctx.lineWidth = 12;
    ctx.strokeStyle = INK;
    ctx.fillStyle = bad ? '#ff6b4a' : '#ffd84a';
    ctx.strokeText(text, 0, 0);
    ctx.fillText(text, 0, 0);
    ctx.restore();
}
/** Fadenkreuz in Spielerfarbe, groß genug für den Fernseher. */
// Ring und Strahlen am Fadenkreuz: Der Wurf ist angekommen.
export function drawFlash(ctx, x, y, p, color) {
    if (p < 0 || p >= 1) return;
    const r = 60 + p * 130, d = new Path2D();
    for (let i = 0; i < 8; i++) {
        const a = i * TAU / 8 + 0.4, c = Math.cos(a), s = Math.sin(a);
        d.moveTo(x + c * r * 0.75, y + s * r * 0.75);
        d.lineTo(x + c * r * 1.15, y + s * r * 1.15);
    }
    ctx.save();
    ctx.globalAlpha *= 1 - p * p;
    ctx.lineCap = 'round';
    line(ctx, circle(x, y, r * 0.7), 16 * (1 - p) + 4, '#ffffff');
    line(ctx, d, 20, '#ffffff');
    line(ctx, d, 10, color);
    ctx.restore();
}
export function drawCrosshair(ctx, x, y, color, kick = 0) {
    const r = 46 + kick * 22, d = new Path2D();
    d.arc(x, y, r, 0, TAU);
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        d.moveTo(x + dx * r * 0.55, y + dy * r * 0.55);
        d.lineTo(x + dx * r * 1.5, y + dy * r * 1.5);
    }
    ctx.save();
    ctx.lineCap = 'round';
    line(ctx, d, 19);
    line(ctx, d, 13, '#ffffff');
    line(ctx, d, 7, color);
    line(ctx, circle(x, y, 5), 10);
    fill(ctx, circle(x, y, 6), color);
    ctx.restore();
}
