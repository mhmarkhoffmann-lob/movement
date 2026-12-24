/**
 * Spielregeln der Möwenjagd, übernommen aus Möwenalarm, einem anderen Spiel desselben Autors.
 * Angepasst: längere Runde, die Schwierigkeit folgt dem Level statt der Zeit. Koordinaten liegen in einem festen Feld von W × H.
 */
export const W = 1600;
export const H = 900;
export const ROUND_MS = 60_000;
export const CANS = 6;
export const RELOAD_MS = 600;
export const GOLD_BONUS_MS = 0; // Die Runde dauert immer genau eine Minute
export const PENALTY = 50;
export const DOUBLE_BONUS = 50;
/** Hit areas are this much larger than the drawn bird, so near misses still count. */
export const HIT_SLACK = 1.18;
export const KINDS = {
    near: { r: 70, speed: 180, points: 10 },
    mid: { r: 48, speed: 280, points: 25 },
    far: { r: 26, speed: 380, points: 50 },
    crab: { r: 32, speed: 150, points: 40 },
    seal: { r: 42, speed: 0, points: 60 },
    surfer: { r: 55, speed: 200, points: 30 },
    gold: { r: 40, speed: 700, points: 150 },
    ball: { r: 40, speed: 0, points: -PENALTY },
};
/** A seal is above water this long (shorter later in the round); it can be hit except while coming up or going down. */
export const SEAL_MS = 2000;
export const SEAL_EDGE_MS = 200;
/** Targets that stay where they were hit (crab) or go under (seal, surfer) vanish after this long. */
const DOWN_MS = 900;
export function newRound(rand) {
    return {
        level: 1,
        timeLeft: ROUND_MS,
        elapsed: 0,
        score: 0,
        cans: CANS,
        reloadLeft: 0,
        streak: 0,
        bestStreak: 0,
        throws: 0,
        hits: 0,
        targets: [],
        nextId: 1,
        spawnIn: 400 + rand() * 400,
        golds: 0,
        over: false,
    };
}
/** Mix of targets by level: 0 calm, 1 busier, 2 hectic. */
export const phase = (level) => Math.min(2, Math.floor(level / 2));
/** No golden gull before this; balls come from level 2 on, so nobody is punished right at the start. */
export const GOLD_FROM_MS = 8_000;
export const maxTargets = (level) => Math.min(9, 3 + level);
export const speedFactor = (level) => Math.min(2, 0.88 + level * 0.12);
/** Targets shrink a little with every level. */
export const sizeOf = (level) => Math.max(0.65, 1.06 - level * 0.06);
const spawnMs = (level) => Math.max(420, 980 - level * 90);
/** Chances of the ordinary targets per phase; small and fleeting ones get more frequent. */
const MIX = [
    [['near', 0.35], ['mid', 0.2], ['far', 0.05], ['crab', 0.15], ['seal', 0.1], ['surfer', 0.15]],
    [['near', 0.2], ['mid', 0.25], ['far', 0.15], ['crab', 0.15], ['seal', 0.1], ['surfer', 0.15]],
    [['near', 0.15], ['mid', 0.2], ['far', 0.25], ['crab', 0.15], ['seal', 0.15], ['surfer', 0.1]],
];
/** Multiplier for a streak of hits in a row. */
export const multiplier = (streak) => (streak >= 10 ? 3 : streak >= 6 ? 2 : streak >= 3 ? 1.5 : 1);
const live = (t) => t.dazed < 0;
/** Seal life above water, shorter as the round gets hectic. */
export const sealMs = (t) => t.turnAt;
/** Not yet hit, and not a seal half under water. */
const hittable = (t) => live(t) && (t.kind !== 'seal' || (t.age >= SEAL_EDGE_MS && t.age <= sealMs(t) - SEAL_EDGE_MS));
function pickKind(s, rand) {
    const p = phase(s.level);
    if (s.elapsed >= GOLD_FROM_MS && s.golds < 2 && rand() < 0.05)
        return 'gold';
    if (rand() < [0, 0.08, 0.15][p])
        return 'ball';
    let r = rand();
    for (const [kind, chance] of MIX[p]) {
        if (r < chance)
            return kind;
        r -= chance;
    }
    return 'near';
}
export function spawn(kind, id, level, rand) {
    const sf = speedFactor(level);
    const fromLeft = rand() < 0.5;
    const x = fromLeft ? -100 : W + 100;
    const dir = fromLeft ? 1 : -1;
    const base = { id, kind, x, y: 0, vx: dir * KINDS[kind].speed * sf, vy: 0, age: 0, baseY: 0, amp: 0, turnAt: 0, dazed: -1, size: kind === 'ball' ? 1 : sizeOf(level) };
    switch (kind) {
        case 'near':
            return { ...base, y: 420 + rand() * 220 };
        case 'mid': {
            const y = 250 + rand() * 250;
            return { ...base, y, baseY: y, amp: 50 + rand() * 40 };
        }
        case 'far':
            return { ...base, y: 110 + rand() * 170, turnAt: 800 + rand() * 800 };
        case 'crab':
            return { ...base, y: 540 + rand() * 200 };
        case 'seal':
            // turnAt holds how long it stays up
            return { ...base, x: 200 + rand() * 1200, y: 370 + rand() * 70, vx: 0, turnAt: SEAL_MS / sf };
        case 'surfer':
            return { ...base, y: 370 + rand() * 60 };
        case 'gold':
            return { ...base, y: 150 + rand() * 200 };
        case 'ball':
            // thrown up from the beach by someone out of view
            return { ...base, x: 300 + rand() * 1000, y: H + 50, vx: (rand() - 0.5) * 200, vy: -1000 };
    }
}
const GRAVITY = 1100;
function move(t, ms) {
    const dt = ms / 1000;
    const age = t.age + ms;
    if (t.dazed >= 0) {
        const dazed = t.dazed + ms;
        // the crab lies on its back, seal and surfer go under: gone after a moment
        if (t.kind === 'crab')
            return dazed > DOWN_MS ? null : { ...t, age, dazed };
        if (t.kind === 'seal' || t.kind === 'surfer')
            return dazed > DOWN_MS ? null : { ...t, age, dazed, y: t.y + 60 * dt };
        // flyers tumble up and away, slowing sideways
        const n = { ...t, age, dazed, x: t.x + t.vx * 0.3 * dt, y: t.y - 260 * dt };
        return n.y < -120 ? null : n;
    }
    if (t.kind === 'seal')
        return age > sealMs(t) ? null : { ...t, age };
    let { x, y, vx, vy, turnAt } = t;
    if (t.kind === 'far' && turnAt > 0 && age >= turnAt) {
        vx = -vx;
        turnAt = 0;
    }
    // a crab scuttles in bursts with short stops
    x += t.kind === 'crab' && Math.sin(age / 280) < -0.4 ? 0 : vx * dt;
    if (t.kind === 'mid')
        y = t.baseY + t.amp * Math.sin((age / 1000) * 2.5);
    if (t.kind === 'ball') {
        vy += GRAVITY * dt;
        y += vy * dt;
        if (vy > 0 && y > H + 60)
            return null;
    }
    // gone off the side (only once it has been on screen, it starts outside)
    if (age > 500 && (x < -160 || x > W + 160))
        return null;
    return { ...t, x, y, vx, vy, age, turnAt };
}
/** Advances the round by ms: moves targets, finishes reloading, spawns, ends at 0 s. */
export function tick(s, ms, rand) {
    if (s.over)
        return s;
    // a tab in the background must not fast-forward the round
    ms = Math.min(ms, 100);
    const elapsed = s.elapsed + ms;
    const timeLeft = Math.max(0, s.timeLeft - ms);
    let { cans, reloadLeft, nextId, golds, spawnIn } = s;
    if (reloadLeft > 0) {
        reloadLeft = Math.max(0, reloadLeft - ms);
        if (reloadLeft === 0)
            cans = CANS;
    }
    const targets = [];
    for (const t of s.targets) {
        const n = move(t, ms);
        if (n)
            targets.push(n);
    }
    spawnIn -= ms;
    const next = { ...s, elapsed, timeLeft, cans, reloadLeft, golds, nextId, targets };
    if (spawnIn <= 0 && targets.filter(live).length < maxTargets(s.level)) {
        const kind = pickKind(next, rand);
        targets.push(spawn(kind, nextId++, s.level, rand));
        if (kind === 'gold')
            golds++;
        spawnIn = spawnMs(s.level) * (0.7 + 0.6 * rand());
    }
    return { ...next, nextId, golds, spawnIn, over: timeLeft === 0 };
}
/** Opens a fresh sixpack; no throws until it is open. */
export function reload(s) {
    if (s.over || s.reloadLeft > 0 || s.cans === CANS)
        return s;
    return { ...s, reloadLeft: RELOAD_MS };
}
/**
 * A can thrown at (x, y), decided at once against where the targets are now.
 * minRadius (field units) keeps small birds hittable on small screens.
 */
export function throwAt(s, x, y, minRadius = 0) {
    const none = (outcome) => ({ state: s, result: { outcome, points: 0, struck: [] } });
    if (s.over)
        return none('over');
    if (s.reloadLeft > 0)
        return none('busy');
    if (s.cans === 0)
        return none('empty');
    const struck = s.targets.filter((t) => hittable(t) && Math.hypot(t.x - x, t.y - y) <= Math.max(KINDS[t.kind].r * t.size * HIT_SLACK, minRadius));
    const gulls = struck.filter((t) => t.kind !== 'ball');
    const ball = struck.some((t) => t.kind === 'ball');
    let streak = gulls.length ? s.streak + 1 : 0;
    let points = Math.round(gulls.reduce((sum, t) => sum + KINDS[t.kind].points, 0) * multiplier(streak));
    if (gulls.length >= 2)
        points += DOUBLE_BONUS;
    if (ball) {
        points -= PENALTY;
        streak = 0;
    }
    const bonusMs = gulls.filter((t) => t.kind === 'gold').length * GOLD_BONUS_MS;
    const hitIds = new Set(struck.map((t) => t.id));
    const state = {
        ...s,
        cans: s.cans - 1,
        throws: s.throws + 1,
        hits: s.hits + gulls.length,
        streak,
        bestStreak: Math.max(s.bestStreak, streak),
        score: Math.max(0, s.score + points),
        timeLeft: s.timeLeft + bonusMs,
        targets: s.targets.map((t) => (hitIds.has(t.id) ? { ...t, dazed: 0 } : t)),
    };
    const outcome = ball ? 'penalty' : gulls.length ? 'hit' : 'miss';
    return { state, result: { outcome, points, struck } };
}
