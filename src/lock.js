// Wer spielt, wer schaut nur zu? Verfolgt alle Körper im Bild und hält die Spieler fest.
// Vor dem Spiel ist die Zuordnung offen: Es zählt, wer steht, vorne ist und die Hand hebt. Mit dem Herunterzählen rastet sie ein.
// Danach kann niemand sonst übernehmen. Ein Spieler, der kurz weg war, wird an Platz, Größe und Kleidung wiedererkannt.
import { torso } from './crew.js';
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const ease = (dt, tau) => 1 - Math.exp(-dt / tau);
const seen = (q) => (q.visibility ?? 1) > 0.5 && q.y < 1;

// 1 = sitzt, 0 = steht. Beim Sitzen liegen die Knie im Bild fast auf Höhe der Hüfte. Ohne sichtbare Knie gilt: steht.
export function sitting(l, S) {
  if (!seen(l[25]) || !seen(l[26])) return 0;
  return clamp((0.6 - ((l[25].y + l[26].y - l[23].y - l[24].y) / 2) / S) / 0.25, 0, 1);
}

// Farbe von Oberteil und Hose. px: kleines Kamerabild { data, w, h }
export function clothes(l, px) {
  const mid = (list) => {
    const c = [[], [], []];
    for (const [x, y] of list) { const i = (Math.floor(y * px.h) * px.w + Math.floor(x * px.w)) * 4; if (x < 0 || x >= 1 || y < 0 || y >= 1) continue; const r = px.data[i] / 255, g = px.data[i + 1] / 255, b = px.data[i + 2] / 255; c[0].push((r + g + b) / 3); c[1].push(r - g); c[2].push((r + g) / 2 - b); }
    return c[0].length < 4 ? null : c.map((v) => v.sort((a, b) => a - b)[v.length >> 1]);
  };
  const mix = (a, b, k) => [a.x + (b.x - a.x) * k, a.y + (b.y - a.y) * k], top = [], legs = [];
  for (const u of [0.25, 0.4, 0.6, 0.75]) for (const v of [0.2, 0.4, 0.6, 0.8]) { const a = mix(l[11], l[12], u), b = mix(l[23], l[24], u); top.push([a[0] + (b[0] - a[0]) * v, a[1] + (b[1] - a[1]) * v]); }
  for (const [h, k] of [[23, 25], [24, 26]]) if (seen(l[k])) for (const u of [0.3, 0.5, 0.7]) legs.push(mix(l[h], l[k], u));
  return { top: mid(top), legs: mid(legs) };
}
// 0 = gleich angezogen, ab etwa 0,25 klar verschieden. Helligkeit zählt weniger, sie schwankt mit dem Licht. null = unbekannt
export function unlike(a, b) {
  const d = (p, q) => Math.hypot((p[0] - q[0]) * 0.5, (p[1] - q[1]) * 1.2, (p[2] - q[2]) * 1.2);
  if (!a?.top || !b?.top) return null;
  const t = d(a.top, b.top); return a.legs && b.legs ? Math.max((t + d(a.legs, b.legs)) / 2, t * 0.7) : t;
}
export const blend = (a, b, k) => { if (!a) return b; if (!b) return a; const m = (p, q) => (p && q ? p.map((v, i) => v + (q[i] - v) * k) : p || q); return { top: m(a.top, b.top), legs: m(a.legs, b.legs) }; };

// Steht jemand deutlich weiter hinten als der Platz? Dann sind die Füße höher im Bild, egal wie groß die Person ist.
export const behind = (k, foot, S) => (k.foot != null && foot != null ? k.foot < foot - 0.35 * S : k.S < S * 0.75);

export class Lock {
  constructor() { this.clear(); }
  clear() { this.tracks = []; this.people = []; this.next = 1; this.t = 0; this.closed = false; this.changes = 0; this.cross = 0; this.ready = false; this.want = false; }
  // Offen: im Menü, vor dem Start und am Ende. ready: Ein Spiel wartet auf seine Spieler
  open(ready = false) { this.closed = false; this.ready = ready; this.tracks.forEach((k) => { k.watch = 0; k.invited = false; k.handT = 0; k.stand = 0; }); }
  // Einrasten: Ab jetzt zählen nur noch diese Personen
  close(players) { this.closed = true; for (const p of players) { const k = this.track(p); p.lock = { ...p.lock, sat: !!k && k.sit > 0.6, idle: 0, gone: 0 }; if (k) Object.assign(p.lock, { hx: k.x, hS: k.S, foot: k.foot, look: k.look || p.lock.look }); } }
  track(p) { return p.lock && this.tracks.find((k) => k.id === p.lock.id); }
  get guests() { return this.people.filter((k) => !k.mine).length; }

  // Verfolgt alle Körper. Liefert je Fund die Person dazu, in der Reihenfolge der Funde
  observe(poses, aspect, t, px) {
    const dt = clamp(t - this.t, 0.005, 0.3); this.t = t; this.dt = dt; this.want = false; // want: Für das nächste Bild werden die Farben gebraucht
    const obs = poses.map((l, j) => ({ j, l, x: 1 - (l[11].x + l[12].x + l[23].x + l[24].x) / 4, y: (l[11].y + l[12].y + l[23].y + l[24].y) / 4, S: torso(l, aspect) })).filter((o) => o.S > 0.045 && o.x > -0.05 && o.x < 1.05);
    // Manchmal findet die Erkennung denselben Körper zweimal
    const real = obs.filter((o, n) => !obs.some((q, m) => m < n && Math.hypot((q.x - o.x) * aspect, q.y - o.y) < 0.2 * Math.max(o.S, q.S) && Math.abs(Math.log(o.S / q.S)) < 0.25));
    for (const o of real) { o.sit = sitting(o.l, o.S); o.look = px ? clothes(o.l, px) : null; o.up = Math.min(o.l[15].y, o.l[16].y) < o.l[0].y - 0.1 * o.S && Math.max(o.l[15].y, o.l[16].y) > o.l[0].y; }
    this.tracks = this.tracks.filter((k) => t - k.seen < (k.watch > 0.5 ? 30 : 2));
    const cost = real.map((o) => this.tracks.map((k) => {
      const gap = t - k.seen, a = Math.min(gap, 0.35), old = gap > 2, d = unlike(o.look, k.look);
      let c = (Math.hypot((o.x - k.x - k.vx * a) * aspect, o.y - k.y) / Math.max(o.S, k.S)) * 0.5 + Math.abs(Math.log(o.S / k.S)) * 0.6;
      // Springt der Fund oder war die Person kurz weg, könnte es jemand anderes sein. Dann entscheidet die Kleidung, notfalls erst ein Bild später.
      if (k.look && (gap > 0.15 || c > 0.3)) { if (d === null && k.mine) { this.want = true; return 9; } if (d > 0.25) return 9; }
      c += (d === null ? 0 : Math.min(0.5, d)) + (gap > 0.3 ? Math.abs(o.sit - k.sit) * 0.4 : 0);
      return c < (old ? 0.5 : Math.min(1.5, 0.6 + gap * 1.5)) ? c : 9;
    }));
    let best = [], low = Infinity; const pick = [], used = new Set();
    const go = (i, sum) => {
      if (sum >= low) return; if (i === real.length) { low = sum; best = [...pick]; return; }
      this.tracks.forEach((_, n) => { if (cost[i][n] < 9 && !used.has(n)) { used.add(n); pick[i] = n; go(i + 1, sum + cost[i][n]); used.delete(n); } });
      pick[i] = -1; go(i + 1, sum + 1.6);
    };
    go(0, 0);
    const known = this.tracks; this.tracks = [...known];
    this.people = real.map((o, i) => {
      let k = known[best[i]];
      if (!k) { k = { id: this.next++, x: o.x, y: o.y, S: o.S, vx: 0, sit: o.sit, look: o.look, watch: 0, handT: 0, born: t, seen: t, stand: 0 }; this.tracks.push(k); }
      const gap = Math.max(0.005, t - k.seen);
      k.vx = gap > 0.3 ? 0 : k.vx + ((o.x - k.x) / gap - k.vx) * ease(dt, 0.15);
      k.S += (o.S - k.S) * (gap > 0.3 ? 1 : ease(dt, 0.15)); k.x = o.x; k.y = o.y; k.l = o.l;
      const f = seen(o.l[27]) && seen(o.l[28]) ? Math.max(o.l[27].y, o.l[28].y) : null; k.foot = f === null || k.foot == null ? f : k.foot + (f - k.foot) * (gap > 0.3 ? 1 : ease(dt, 0.3)); k.j = o.j; k.seen = t;
      k.sit += (o.sit - k.sit) * ease(dt, 0.4); k.handT = o.up ? k.handT + dt : 0; if (o.look) k.look = blend(k.look, o.look, 0.25);
      if (this.ready && k.handT > 0.6) k.invited = true; if (!k.look) this.want = true;
      return k;
    });
    return this.people;
  }

  // Wie sehr sieht das nach einem Spieler aus? Groß im Bild, stehend, in der Mitte. Wer schon dran ist, bleibt es eher.
  score(k, top, held) { return k.S / top + (1 - k.sit) * 0.6 + 0.2 * (1 - 2 * Math.abs(k.x - 0.5)) + (k.invited ? 1.2 : 0) + (held ? (this.ready ? 0.5 : 0.3) : 0); }
  // Die möglichen Spieler, die besten zuerst. Wer sitzt oder weit hinten ist, zählt nicht, solange jemand steht.
  field(held = () => false) {
    const up = this.people.filter((k) => k.sit < 0.6), base = up.length ? up : this.people, top = Math.max(0.01, ...base.map((k) => k.S));
    return this.people.filter((k) => k.invited || ((!up.length || k.sit < (held(k) ? 0.85 : 0.6)) && k.S > top * (held(k) ? 0.38 : 0.45))).map((k) => ({ k, s: this.score(k, top, held(k)) })).sort((a, b) => b.s - a.s).map((e) => e.k);
  }

  // players: die Spieler dieser Runde. Liefert je Spieler die Nummer des Funds oder -1
  assign(players) {
    const was = players.map((p) => p.lock?.id); if (this.closed) this.hold(players); else this.choose(players);
    const own = players.map((p) => this.people.find((k) => k.id === p.lock?.id));
    this.mark(own.filter(Boolean), own.every(Boolean));
    players.forEach((p, i) => { if (was[i] !== p.lock?.id) { this.changes++; if (!p.lock?.same) p.reset(); } });
    return own.map((k) => k?.j ?? -1);
  }
  // Wer zusätzlich im Bild ist, während alle Spieler da sind, schaut zu
  mark(own, all) {
    for (const k of this.people) { k.mine = own.includes(k); if (k.mine) k.watch = 0; else if (this.closed && all) k.watch = Math.min(2, k.watch + this.dt); }
  }

  choose(players) {
    const n = players.length, ids = players.map((p) => p.lock?.id), list = this.field((k) => ids.includes(k.id)).slice(0, n), left = new Set(list);
    players.forEach((p) => { const k = list.find((q) => q.id === p.lock?.id); if (k) { left.delete(k); this.learn(p, k, 0.5); } else { const q = this.track(p); if (!q || q.seen === this.t || (list.length === n && this.t - q.seen > 0.5)) p.lock = null; } });
    const empty = players.filter((p) => !p.lock), rest = [...left].slice(0, empty.length).sort((a, b) => a.x - b.x);
    if (n === 2 && empty.length === 2 && rest.length === 1) this.give(players[rest[0].x < 0.5 ? 0 : 1], rest[0]);
    else rest.forEach((k, i) => empty[i] && this.give(empty[i], k));
    // Vor dem Start gilt: links steht Spieler 1
    const [a, b] = players.map((p) => this.people.find((k) => k.id === p.lock?.id));
    this.cross = this.ready && n === 2 && a && b && a.x > b.x + 0.08 ? this.cross + this.dt : 0;
    if (this.cross > 0.5) { this.cross = 0; [players[0].lock, players[1].lock] = [players[1].lock, players[0].lock]; players.forEach((p) => { p.lock.same = false; }); }
  }
  give(p, k) { p.lock = { id: k.id, look: k.look, hx: k.x, hS: k.S, foot: k.foot, x: k.x, S: k.S, idle: 0, gone: 0, sat: k.sit > 0.6, same: false }; }
  learn(p, k, tau) {
    const L = p.lock; L.x = k.x; L.S = k.S; L.gone = 0; L.same = false;
    if (k.look && k.seen === this.t && !(unlike(L.look, k.look) > 0.15)) L.look = blend(L.look, k.look, ease(this.dt, tau));
  }

  hold(players) {
    const dt = this.dt, T = this.people, owned = new Set();
    for (const p of players) {
      if (!p.lock) p.lock = { id: 0, gone: 9, idle: 0 };
      const L = p.lock, k = T.find((q) => q.id === L.id);
      if (!k) { L.gone += dt; continue; }
      owned.add(k); this.learn(p, k, 8);
      L.hx += (k.x - L.hx) * ease(dt, 12); if (k.S > L.hS * 0.8) L.hS += (k.S - L.hS) * ease(dt, 12); if (k.foot != null) L.foot = L.foot == null ? k.foot : L.foot + (k.foot - L.foot) * ease(dt, 12);
      // Hat sich der Spieler hingesetzt oder ist nach hinten gegangen, darf ein anderes Kind seinen Platz einnehmen
      L.idle = !L.sat && (k.sit > 0.7 || behind(k, L.foot, L.hS)) ? L.idle + dt : 0;
    }
    this.untangle(players, owned);
    // Fehlt ein Spieler: Wer gerade neu auftaucht und zu ihm passt, ist es
    const pairs = [];
    for (const p of players) if (p.lock.gone > 0) for (const k of T) if (!owned.has(k) && k.watch < 0.5) {
      const L = p.lock, d = unlike(L.look, k.look), g = L.gone, away = L.x === undefined ? 0 : Math.min(Math.abs(k.x - L.x), Math.abs(k.x - L.hx) + 0.05), size = L.hS ? Math.abs(Math.log(k.S / L.hS)) : 0;
      if (k.sit > 0.6 && !L.sat || d > 0.25 || size > 0.55 || away > 0.2 + g * 0.3) continue;
      if (d === null ? L.look || size > 0.3 || behind(k, L.foot, L.hS) : d > 0.12 && (away > 0.3 || behind(k, L.foot, L.hS))) continue;
      pairs.push([away + size * 0.5 + (d ?? 0.12) * 3, p, k]);
    }
    pairs.sort((a, b) => a[0] - b[0]);
    for (const [, p, k] of pairs) if (p.lock.gone > 0 && !owned.has(k)) { owned.add(k); const soon = p.lock.gone < 0.6; p.lock.id = k.id; this.learn(p, k, 8); p.lock.same = soon; }
    // Kind tauschen: Ist der Platz drei Sekunden frei, übernimmt, wer sich dort hinstellt oder stehend die Hand hebt
    for (const p of players) {
      const L = p.lock, free = L.gone > 3 || L.idle > 2.5; let to = null;
      for (const k of T) if (!owned.has(k)) {
        const there = free && k.sit < 0.35 && (L.hS === undefined || (Math.min(Math.abs(k.x - L.hx), Math.abs(k.x - L.x)) < 0.2 && k.S > L.hS * 0.55 && !behind(k, L.foot, L.hS))), hand = free && k.sit < 0.35 && k.handT > 0.8;
        if (there) k.stand += dt; else if (free) k.stand = 0;
        if (hand || k.stand > 1.2) to ??= k;
      }
      if (to) { owned.add(to); to.stand = 0; to.watch = 0; this.give(p, to); }
    }
  }

  // Sind zwei dicht aneinander vorbeigelaufen, können sie vertauscht sein. Die Kleidung verrät es.
  untangle(players, owned) {
    const T = this.people; let wrong = null;
    for (const p of players) {
      const k = T.find((q) => q.id === p.lock.id); if (!k) continue;
      const own = unlike(p.lock.look, k.look); if (!(own > 0.2)) continue;
      for (const o of T) if (o !== k) { const d = unlike(p.lock.look, o.look); if (d !== null && d < 0.12 && own - d > 0.12) { const other = players.find((q) => q.lock.id === o.id); if (!other || unlike(other.lock.look, k.look) < own - 0.05) wrong = { p, k, o, other }; } }
    }
    this.mixed = wrong ? (this.mixed || 0) + this.dt : 0; if (this.mixed < 0.5) return;
    this.mixed = 0; const { p, k, o, other } = wrong; p.lock.id = o.id; o.watch = 0; owned.add(o); this.learn(p, o, 8);
    if (other) { other.lock.id = k.id; this.learn(other, k, 8); } else { owned.delete(k); k.watch = 1; }
  }

  // Zuschauer werden im Bild für die Erkennung abgedeckt. Sie sucht nur wenige Körper, und jeder kostet Rechenzeit.
  // Liefert Rechtecke im Kamerabild (0..1), nie über einem Spieler. full: Die Erkennung hat alle Plätze belegt.
  covers(t, aspect, full, missing) {
    if (this.closed && !missing) this.cut = t % 8 > 0.4; // ab und zu nachsehen, ob sie noch da sitzen
    // Fehlt ein Spieler, kurz alle anderen abdecken: Wer schon verfolgt wird, verstellt der Erkennung sonst den Blick auf das Kind davor
    else if (this.closed) this.cut = t % 1.6 < 0.4;
    else { if (full) this.fullAt = t; this.cut = t - (this.fullAt ?? -9) < 4 && t % 1.6 < 0.8; } // sonst abwechselnd, damit jeder einmal gesehen wird
    if (!this.cut) return [];
    const box = (k, m) => { let a = 1, b = 0, c = 1, d = 0; for (const i of [0, 11, 12, 13, 14, 15, 16, 23, 24, 25, 26, 27, 28]) { const q = k.l[i]; if (i > 12 && (q.visibility ?? 1) < 0.4) continue; a = Math.min(a, q.x); b = Math.max(b, q.x); c = Math.min(c, q.y); d = Math.max(d, q.y); } return { x0: a - (m * k.S) / aspect, x1: b + (m * k.S) / aspect, y0: c - m * k.S * 1.4, y1: d + m * k.S }; };
    const mine = this.people.filter((k) => k.mine).map((k) => box(k, 0.7));
    return this.tracks.filter((k) => !k.mine && k.l && (this.closed ? k.watch > 0.5 || (missing && t - k.born > 1 && !k.stand && !k.handT) : k.sit > 0.7 && !k.invited)).map((k) => box(k, 0.25)).filter((b) => !mine.some((m) => m.x0 < b.x1 && m.x1 > b.x0 && m.y0 < b.y1 && m.y1 > b.y0));
  }
}
