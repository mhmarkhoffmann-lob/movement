// Macht aus Körperpunkten Spielbewegungen: laufen, hüpfen, ducken, Seitschritt, werfen, boxen.
// Alle Maße sind relativ zur Rumpflänge (S), damit Größe und Abstand der Kinder egal sind.

const P = { nose: 0, ls: 11, rs: 12, le: 13, re: 14, lw: 15, rw: 16, lh: 23, rh: 24, lk: 25, rk: 26, la: 27, ra: 28 };
const NAMES = Object.keys(P);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);

class OneEuro {
  constructor(min = 1.6, beta = 6) { this.min = min; this.beta = beta; this.x = null; this.dx = 0; }
  static a(fc, dt) { const r = 2 * Math.PI * fc * dt; return r / (r + 1); }
  push(v, dt) {
    if (this.x === null) { this.x = v; return v; }
    const d = (v - this.x) / dt;
    this.dx += OneEuro.a(1.2, dt) * (d - this.dx);
    this.x += OneEuro.a(this.min + this.beta * Math.abs(this.dx), dt) * (v - this.x);
    return this.x;
  }
}

// Findet den Takt in einem schwingenden Messwert, egal wie groß er ausschlägt. per: Schritte je Richtungswechsel.
class Beat {
  constructor(floor, per = 1) { this.floor = floor; this.per = per; this.mean = null; this.pow = 0; this.sign = 0; this.turns = []; }
  push(raw, dt, t) {
    if (this.mean === null) { this.mean = raw; this.raw = raw; this.x = 0; return null; }
    this.mean += (raw - this.mean) * ease(dt, 0.6);
    const x = (raw + this.raw) / 2 - this.mean, x0 = this.x; this.raw = raw; this.x = x;
    this.pow += (x * x - this.pow) * ease(dt, 0.35);
    const rms = Math.sqrt(this.pow), need = Math.max(this.floor, rms * 0.45);
    if ((this.sign <= 0 && x > need) || (this.sign >= 0 && x < -need)) {
      this.sign = Math.sign(x);
      const k = Math.abs(x - x0) > 1e-6 ? clamp((x - this.sign * need) / (x - x0), 0, 1) : 0;
      this.turns.push(t - k * dt); if (this.turns.length > 6) this.turns.shift();
    }
    const T = this.turns, n = T.length - 1; if (n < 2) return null;
    const gap = (T[n] - T[0]) / n, idle = t - T[n];
    if (idle > Math.max(0.25, gap * 2)) { if (idle > 0.9) { T.length = 0; this.sign = 0; } return null; }
    // Neue Schritte zählen stärker, damit ein Antritt sofort wirkt
    let sum = 0, all = 0, off = 0;
    for (let i = 1; i <= n; i++) { const w = i; sum += (T[i] - T[i - 1]) * w; all += w; off += Math.abs(T[i] - T[i - 1] - gap); }
    const mean = Math.max(sum / all, idle * 0.8), even = 1 - off / n / gap;
    return even < 0.45 ? null : { hz: Math.min(8, this.per / mean), sure: even * even * clamp(rms / this.floor / 1.5, 0.3, 1.5) };
  }
}

export class Motion {
  constructor(index) {
    this.index = index;
    this.easy = true;
    this.events = [];
    this.reset();
  }

  reset() {
    this.present = false;
    this.lastSeen = -1e9;
    this.f = null;
    this.S = 0;
    this.p = null;
    this.prev = null;
    this.lift = 0; this.offset = 0; this.effort = 0; this.rawEffort = 0;
    this.duck = false; this.airborne = false; this.jumpArmed = true;
    this.lane = 0;
    this.camX = 0.5;
    this.legsVisible = false;
    this.calib = 0;
    this.cadence = 0;
    this.gait = { knee: new Beat(0.03), foot: new Beat(0.035), heel: new Beat(0.05), arm: new Beat(0.05), roll: new Beat(0.03), bob: new Beat(0.025, 0.5) };
    this.bobs = []; this.apart = 0; this.upT = 0; this.lowT = 0; this.landed = -1e9;
    this.hand = {
      l: { armedAt: -1e9, up: 0, side: 0, punchReady: true, lastPunch: -1e9, speed: 0, rel: { x: -0.4, y: 0.3 } },
      r: { armedAt: -1e9, up: 0, side: 0, punchReady: true, lastPunch: -1e9, speed: 0, rel: { x: 0.4, y: 0.3 } },
    };
  }

  // Zwei Sekunden lang lernt die Kamera, wo und wie das Kind ruhig steht.
  calibrate(seconds = 2) { this.calib = seconds; }

  emit(type, data = {}) { this.events.push({ type, ...data }); }
  take() { const e = this.events; this.events = []; return e; }

  // lm: 33 Punkte (0..1), world: 33 Punkte in Metern, aspect: Breite/Höhe, t: Sekunden
  update(lm, world, aspect, t) {
    if (!this.present || t - this.lastSeen > 1) {
      const keep = this.events; this.reset(); this.events = keep;
      this.present = true; this.calib = 1.2;
      this.f = {}; for (const n of NAMES) this.f[n] = [new OneEuro(), new OneEuro()];
      this.fw = {}; for (const n of ['l', 'r']) this.fw[n] = [new OneEuro(2, 1), new OneEuro(2, 1), new OneEuro(2, 1)];
      this.lastSeen = t - 1 / 30;
    }
    const dt = clamp(t - this.lastSeen, 0.008, 0.15);
    this.lastSeen = t; this.lm = lm; this.world = world; // ungeglättet, für schnelle Tritte

    const p = {}, was = { l: this.hand.r.raw, r: this.hand.l.raw }; // wo die jeweils andere Hand eben war
    for (const n of NAMES) {
      const q = n === 'lw' || n === 'rw' ? this.wrist(n[0], lm[P[n]], was[n[0]], aspect, dt, t) : lm[P[n]];
      p[n] = { x: this.f[n][0].push((1 - q.x) * aspect, dt), y: this.f[n][1].push(q.y, dt), v: q.visibility ?? 1 };
    }
    const sh = { x: (p.ls.x + p.rs.x) / 2, y: (p.ls.y + p.rs.y) / 2 };
    const hp = { x: (p.lh.x + p.rh.x) / 2, y: (p.lh.y + p.rh.y) / 2 };
    const torso = Math.max(0.02, Math.hypot(sh.x - hp.x, sh.y - hp.y));
    const by = (sh.y + hp.y) / 2, bx = (sh.x + hp.x) / 2;
    const footY = Math.max(p.la.y, p.ra.y); // unterster Fuß
    this.legsVisible = Math.min(p.la.v, p.ra.v) > 0.5 && footY < 1.0;

    if (!this.S) { this.S = torso; this.refY = by; this.refX = bx; this.refNose = p.nose.y; this.floor = footY; }
    const cal = this.calib > 0;
    if (cal) this.calib -= dt;
    this.S += (torso - this.S) * ease(dt, cal ? 0.3 : torso > this.S ? 1.2 : 7);
    const S = this.S;

    this.lift = (this.refY - by) / S;
    this.offset = (bx - this.refX) / S;
    const noseLift = (this.refNose - p.nose.y) / S;
    const calm = Math.abs(this.lift) < 0.25;
    this.refY += (by - this.refY) * ease(dt, cal ? 0.25 : calm ? 6 : 25);
    this.refNose += (p.nose.y - this.refNose) * ease(dt, cal ? 0.25 : calm ? 6 : 25);
    // Kinder wandern beim Laufen auf der Stelle. Die Mitte wandert langsam mit. Nach einem klaren Schritt zur Seite bleibt sie fast stehen,
    // sonst rutscht die Figur von selbst zur Mitte, und der Schritt zurück zählt als Schritt auf die andere Seite.
    this.refX += (bx - this.refX) * ease(dt, cal ? 0.25 : this.lane === 0 ? 5 : Math.abs(this.offset) > 0.6 ? 60 : 9);
    this.floor += (footY - this.floor) * ease(dt, cal ? 0.25 : footY > this.floor ? 0.4 : 5);
    this.camX = bx / aspect;

    const k = this.easy ? 0.8 : 1; // leichter: Bewegungen zählen früher
    const q = this.prev;
    if (q) {
      const vis = (a) => clamp((a - 0.3) / 0.4, 0, 1);
      const rate = (a, b) => Math.abs((p[a].y - p[b].y) - (q.p[a].y - q.p[b].y)) / dt / S;
      const legs = rate('lk', 'rk') * vis(Math.min(p.lk.v, p.rk.v));
      const feet = rate('la', 'ra') * vis(Math.min(p.la.v, p.ra.v)) * 0.8;
      const arms = rate('lw', 'rw') * vis(Math.min(p.lw.v, p.rw.v)) * (this.legsVisible ? 0.35 : 0.6);
      const bob = Math.abs(by - q.by) / dt / S * 1.1;
      const raw = Math.max(legs, feet, arms, this.legsVisible ? 0 : bob);
      this.rawEffort += (raw - this.rawEffort) * ease(dt, raw > this.rawEffort ? 0.22 : 0.45);
      const strength = Math.sqrt(clamp((this.rawEffort - 0.28 * k) / (1.5 * k), 0, 1));
      this.countSteps(lm, world, S, dt, t);
      // Schnellere Schritte machen schneller, große Schritte helfen ein wenig mit. Volles Tempo gibt es erst im echten Sprint.
      const pace = clamp((this.cadence - 1) / (this.easy ? 3.8 : 4.6), 0, 1);
      this.effort = strength < 0.05 ? 0 : clamp(0.2 * strength + 0.8 * Math.max(pace, strength * 0.3), 0, 1);

      // Hüpfen: beide Füße verlassen den Boden. Sind sie nicht im Bild, zählt der Rumpf.
      const footLift = (this.floor - footY) / S;
      if (!cal && this.jumping(footLift, p, S, t, dt, k) && this.jumpArmed) { this.jumpArmed = false; this.emit('jump'); }

      // Ducken zählt erst, wenn der Körper kurz unten bleibt. Das Abfedern nach einem Sprung zählt nicht.
      // Viele Kinder beugen sich nur vor, statt in die Knie zu gehen. Dann sinkt der Kopf weit und der Rumpf kaum.
      // Der kurze Abstand von Kopf und Hüfte unterscheidet das von einem schnellen Schritt nach hinten.
      const bow = noseLift < -0.34 && this.lift < -0.06 && (hp.y - p.nose.y) / S < 1.12 ? noseLift * 0.75 : 0;
      const low = Math.min(this.lift, (noseLift + 0.15) * 0.75, bow);
      const was = this.duck;
      this.lowT = low < -0.33 * k ? this.lowT + dt : 0;
      this.duck = !cal && (this.duck ? low < -0.2 * k : this.lowT > (t - this.landed < 0.4 ? 0.3 : 0.06));
      if (this.duck && !was) this.emit('duck');

      const th = 0.5 * k, back = 0.3 * k;
      const o = this.offset;
      if (cal) this.lane = 0;
      else if (this.lane === 0) this.lane = o > th ? 1 : o < -th ? -1 : 0;
      else if (this.lane === 1) this.lane = o < -th ? -1 : o < back ? 0 : 1;
      else this.lane = o > th ? 1 : o > -back ? 0 : -1;

      for (const s of ['l', 'r']) this.arm(s, p, q, hp, S, world, dt, t, k);
    }
    for (const s of ['l', 'r']) {
      const h = this.hand[s], w = p[s + 'w'], so = p[s + 's'], e = p[s + 'e'];
      h.rel = { x: (w.x - sh.x) / S, y: (w.y - sh.y) / S };
      if (!cal && !h.glitch) this.flick(s, h, h.rel.x, h.rel.y, w.v, t);
      h.upper = Math.atan2(e.x - so.x, e.y - so.y);
      h.fore = Math.atan2(w.x - e.x, w.y - e.y);
    }
    this.tilt = Math.atan2(sh.x - hp.x, hp.y - sh.y);
    this.p = p;
    this.prev = { p, by, w3: this.w3 && { ...this.w3 } };
  }

  // Liegen die Hände im Bild übereinander, verwechselt die Erkennung sie manchmal: Der Punkt springt dann weiter, als eine
  // Hand sich bewegen kann. Solche Sprünge werden kurz überbrückt, danach gilt die neue Stelle.
  wrist(s, q, other, aspect, dt, t) {
    const h = this.hand[s], o = h.raw, S = this.S || 1;
    const far = (a) => Math.hypot((q.x - a.x) * aspect, q.y - a.y) / S;
    const leap = o && (far(o) > Math.max(0.55, 16 * dt) || (other && far(o) > 0.25 && far(other) < far(o) * 0.4));
    h.glitch = leap && t - h.rawAt < 0.25;
    if (h.glitch) return o;
    if (leap) h.path = [];
    h.raw = q; h.rawAt = t;
    return q;
  }

  // Schwung nach oben oder nach außen, weg vom anderen Arm. Das sieht die Kamera im flachen Bild sicher, auch ohne Tiefe.
  flick(s, h, x, y, v, t) {
    const out = s === 'l' ? -x : x, path = (h.path ??= []);
    path.push({ t, out, y }); while (path[0].t < t - 0.3) path.shift();
    if (h.flung) { // erst wieder bereit, wenn die Hand ein Stück zurück ist
      h.flung.out = Math.max(h.flung.out, out); h.flung.y = Math.min(h.flung.y, y);
      if (Math.hypot(Math.max(0, h.flung.out - out), Math.max(0, y - h.flung.y)) > 0.25) { if (t - h.flung.t < 0.6) this.emit('return', { hand: s }); h.flung = null; h.path = [{ t, out, y }]; }
      return;
    }
    const up = Math.max(...path.map((q) => q.y)) - y, side = out - Math.min(...path.map((q) => q.out));
    if (path.length < 3 || y > 0.75 || Math.hypot(Math.max(0, up), Math.max(0, side)) < (this.easy ? 0.42 : 0.52) * (v < 0.4 ? 1.4 : 1)) return;
    h.flung = { t, out, y };
    this.emit('flick', { hand: s, power: 0.6, up: up > side });
  }

  // Ein Sprung muss deutlich über das normale Federn hinausgehen. Beim schnellen Rennen sind beide Füße zwischen
  // zwei Schritten kurz in der Luft, darum lernt das Spiel laufend mit, wie stark dieses Kind gerade federt.
  jumping(footLift, p, S, t, dt, k) {
    const legs = this.legsVisible, B = this.bobs;
    // Beim Rennen ist immer ein Bein höher als das andere, beim Hüpfen sind beide gleich hoch
    const apart = legs ? Math.max(Math.abs(p.la.y - p.ra.y), Math.abs(p.lk.y - p.rk.y)) / S : 0;
    this.apart = Math.max(apart, this.apart * Math.exp(-dt / 0.5));
    const running = legs ? this.apart > 0.16 : this.cadence > 1 || this.rawEffort > 0.5;
    const top = (key) => { if (B.length < 4) return 0; const v = B.map((b) => b[key]).sort((a, b) => a - b); return v[Math.floor((v.length - 1) * 0.92)]; };
    let needLift = legs ? 0.15 * k : 0.27 * k, needFeet = 0.13 * k;
    if (running) {
      const soft = this.easy ? 0.09 : 0.12;
      needLift = clamp(top('lift') + soft, legs ? 0.21 : 0.29, 0.42);
      needFeet = clamp(top('foot') + soft, 0.2, 0.42);
    }
    const up = this.lift > needLift && (!legs || (footLift > needFeet && apart < 0.4));
    this.upT = up ? this.upT + dt : 0;
    if (this.lift < Math.max(0.08, needLift * 0.5)) { if (!this.jumpArmed) this.landed = t; this.jumpArmed = true; }
    // Nur das Federn merken, keine Sprünge
    if (this.jumpArmed && !up && t - this.landed > 0.15) { B.push({ t, lift: this.lift, foot: footLift }); }
    while (B.length && t - B[0].t > 1.6) B.shift();
    return up;
  }

  // Schrittfrequenz aus allem, was beim Rennen im Takt schwingt. Kinder heben die Knie oft kaum, verschwimmen im Bild oder
  // stehen halb außerhalb. Darum misst jedes Signal für sich, und die regelmäßigen und deutlichen entscheiden gemeinsam.
  countSteps(lm, world, S, dt, t) {
    const y = (i) => lm[i].y / S, vis = (...i) => Math.min(...i.map((k) => ((lm[k].visibility ?? 1) > 0.5 && lm[k].y < 1.02 ? 1 : 0)));
    const g = this.gait, legs = vis(25, 26);
    const found = [
      [g.knee.push(y(25) - y(26), dt, t), legs],
      [g.foot.push(y(27) - y(28), dt, t), vis(27, 28)],
      [world && g.heel.push(world[27].z - world[28].z, dt, t), vis(27, 28) * 0.5],
      [g.arm.push(y(15) - y(16), dt, t), vis(15, 16) * 0.6],
      [g.roll.push(y(11) - y(12), dt, t), 0.3],
      [g.bob.push((y(11) + y(12) + y(23) + y(24)) / 4, dt, t), 0.5],
    ].filter(([f, w]) => f && w).map(([f, w]) => ({ hz: f.hz, w: w * f.sure })).sort((a, b) => a.hz - b.hz);
    let half = found.reduce((a, f) => a + f.w, 0) / 2, hz = 0;
    for (const f of found) { half -= f.w; if (half <= 0) { hz = f.hz; break; } }
    this.cadence += (hz - this.cadence) * ease(dt, hz > this.cadence ? 0.12 : 0.22);
  }

  arm(s, p, q, hp, S, world, dt, t, k) {
    const h = this.hand[s], w = p[s + 'w'], w0 = q.p[s + 'w'];
    const vUp = (w0.y - w.y) / dt / S, vx = (w.x - w0.x) / dt / S;
    h.up += (vUp - h.up) * ease(dt, 0.045);
    h.side += (vx - h.side) * ease(dt, 0.07);
    const rel = (w.y - hp.y) / S; // > 0: Hand unter der Hüfte

    // Werfen: Hand schwingt von unten schnell nach oben.
    if (rel > -0.2) h.armedAt = t;
    h.peak = Math.max(h.up, (h.peak || 0) * Math.exp(-dt / 0.15));
    if (rel < -0.42 && t - h.armedAt < 0.5 && h.peak > 2.5 * k) {
      h.armedAt = -1e9;
      this.emit('throw', { hand: s, power: clamp((h.peak - 2 * k) / 5, 0, 1), side: clamp(h.side / Math.max(2, h.peak), -1, 1) });
    }

    // Boxen: Faust bewegt sich im Raum schnell von der Schulter weg.
    if (world && !h.glitch) {
      const a = world[P[s + 'w']], b = world[P[s + 's']];
      const tl = Math.max(0.15, Math.hypot(world[11].x - world[23].x, world[11].y - world[23].y, world[11].z - world[23].z));
      const v = [-(a.x - b.x) / tl, (a.y - b.y) / tl, (a.z - b.z) / tl].map((c, i) => this.fw[s][i].push(c, dt));
      const last = h.v3;
      h.v3 = v;
      if (last) {
        const sp = Math.hypot(v[0] - last[0], v[1] - last[1], (v[2] - last[2]) * 0.8) / dt;
        h.speed += (sp - h.speed) * ease(dt, 0.04);
        const ext = Math.hypot(...v), ext0 = Math.hypot(...last);
        // Anteil der Bewegung, der von der Schulter weg geht. Beim Schwenken eines gestreckten Arms ist er klein.
        h.push = (h.push || 0) + ((ext - ext0) / dt - (h.push || 0)) * ease(dt, 0.04);
        const straight = clamp(h.push / Math.max(0.1, h.speed), 0, 1);
        const out = (ext - ext0) / dt > 0.5 || (last[2] - v[2]) / dt > 1.2;
        if (h.speed < 1.8 * k) h.punchReady = true;
        // Schnell, aber nicht von der Schulter weg: Das ist ein Schwenk, kein Schlag. Er zählt bis zur nächsten Ruhe nicht.
        h.swing = h.speed > 3 * k && Math.abs(h.push) < 0.3 * h.speed ? (h.swing || 0) + dt : 0;
        if (h.swing > 0.08) h.punchReady = false;
        if (h.punchReady && out && straight > 0.4 && rel < -0.25 && h.speed > 3.4 * k && t - h.lastPunch > 0.24) {
          h.punchReady = false; h.lastPunch = t;
          this.emit('punch', { hand: s, power: clamp((h.speed - 2) / 6, 0.2, 1) });
        }
        // Schläge genau auf die Kamera zu sieht sie nur schwach. Darum zählt auch ein kleinerer Ruck, gemessen daran,
        // wie schnell dieses Kind zuletzt geschlagen hat. Gemeldet wird er am schnellsten Punkt, höchstens einmal je Schlag.
        h.best = Math.max(h.speed, (h.best || 0) * Math.exp(-dt / 5));
        const jerk = clamp(h.best * 0.45, 1.2 * k, 2 * k);
        if (h.speed < jerk * 0.6) h.jerkReady = true;
        if (h.jerkReady && h.speed > jerk && h.speed < (h.speed0 || 0) * 1.02 && h.push > -0.2 * h.speed && rel < -0.2 && t - h.lastPunch > 0.4) {
          h.jerkReady = false; h.lastPunch = t;
          this.emit('punch', { hand: s, power: 0.3, soft: true, straight });
        }
        h.speed0 = h.speed;
        h.reach = (h.reach ?? ext) + (ext - (h.reach ?? ext)) * ease(dt, 0.12); // wie weit der Arm gestreckt ist
      }
    }
  }

  lost(t) {
    if (this.present && t - this.lastSeen > 1.2) { this.present = false; this.effort = 0; this.rawEffort = 0; this.cadence = 0; this.duck = false; this.p = null; this.prev = null; }
    else if (this.present && t - this.lastSeen > 0.25) this.effort *= 0.95;
  }
}

// Ordnet erkannte Körper den Spielern zu: links im Bild ist Spieler 1, danach bleibt jeder bei seiner Figur.
export function assign(poses, players, count, t) {
  const cx = poses.map((l) => 1 - (l[11].x + l[12].x + l[23].x + l[24].x) / 4);
  const size = poses.map((l) => Math.hypot((l[11].x + l[12].x - l[23].x - l[24].x) / 2, (l[11].y + l[12].y - l[23].y - l[24].y) / 2));
  const free = poses.map((_, i) => i).filter((i) => size[i] > 0.05);
  const out = Array(count).fill(-1);
  if (count === 1) {
    // Allein: nur wer am gleichen Platz steht und gleich groß ist, ist noch dasselbe Kind.
    // Größer zählt streng (ein Erwachsener davor), kleiner mild (das Kind bückt sich).
    const bigger = (r) => (r > 1 ? 0.9 : 0.25) * Math.abs(Math.log(r));
    const p = players[0], gone = t - p.lastSeen, far = (j) => Math.abs(p.camX - cx[j]) + bigger(size[j] / (p.S || size[j]));
    if (gone < 5) { const j = [...free].sort((a, b) => far(a) - far(b))[0]; if (j >= 0 && far(j) < 0.22 + gone * 0.12) out[0] = j; }
    else out[0] = [...free].sort((a, b) => size[b] * (1 - Math.abs(cx[b] - 0.5)) - size[a] * (1 - Math.abs(cx[a] - 0.5)))[0] ?? -1;
    return out;
  }
  const known = players.slice(0, count).map((p, i) => ({ p, i })).filter(({ p }) => p.present && t - p.lastSeen < 1.2);
  const pairs = [];
  for (const { p, i } of known) for (const j of free) pairs.push([Math.abs(p.camX - cx[j]), i, j]);
  pairs.sort((a, b) => a[0] - b[0]);
  const used = new Set();
  for (const [d, i, j] of pairs) if (d < 0.3 && out[i] < 0 && !used.has(j)) { out[i] = j; used.add(j); }
  const rest = free.filter((j) => !used.has(j)).sort((a, b) => cx[a] - cx[b]);
  const slots = out.map((v, i) => (v < 0 ? i : -1)).filter((i) => i >= 0);
  if (rest.length && slots.length) {
    if (slots.length === 2 && rest.length === 1) out[cx[rest[0]] < 0.5 ? 0 : 1] = rest[0];
    else rest.slice(0, slots.length).forEach((j, n) => { out[slots[n]] = j; });
  }
  return out;
}

// Steht jemand richtig im Bild? Liefert '' oder einen kurzen Hinweis. l: Körperpunkte, 0..1 im Kamerabild.
export function framing(l) {
  const seen = (i) => (l[i].visibility ?? 1) > 0.4 && l[i].y < 0.985, feet = seen(27) || seen(28), head = l[0].y > 0.05;
  const x = (l[11].x + l[12].x + l[23].x + l[24].x) / 4;
  if (x < 0.13 || x > 0.87) return 'Mehr zur Mitte';
  if (!head) return feet ? 'Kamera höher kippen' : 'Weiter zurück';
  if (!feet) return l[0].y > 0.33 ? 'Kamera tiefer kippen' : 'Weiter zurück';
  return '';
}
