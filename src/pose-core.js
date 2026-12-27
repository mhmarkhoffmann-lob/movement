// Lädt die Posen-Erkennung. Läuft im Worker und, falls der nicht startet, auf der Seite selbst.
import { FilesetResolver, PoseLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';
import { cuts, join } from './crew.js';

const base = new URL('../vendor/mediapipe/', import.meta.url).href;

// MediaPipe meldet sonst Nutzungsdaten an Google. Hier darf nur vom eigenen Server geladen werden.
const load = globalThis.fetch.bind(globalThis);
globalThis.fetch = (what, opts) => {
  const to = new URL(what?.url || what, base);
  return /^https?:$/.test(to.protocol) && to.origin !== new URL(base).origin ? Promise.resolve(new Response(null, { status: 204 })) : load(what, opts);
};

// Übermalt einen Körper im Bild: Kopf, Rumpf, Arme und Beine, möglichst knapp, damit jemand dahinter sichtbar bleibt
function blot(g, l, w, h) {
  const p = (i) => [l[i].x * w, l[i].y * h], S = Math.hypot((l[11].x + l[12].x - l[23].x - l[24].x) * w, (l[11].y + l[12].y - l[23].y - l[24].y) * h) / 2;
  g.strokeStyle = g.fillStyle = '#777'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = S * 0.34;
  g.beginPath(); for (const i of [11, 12, 24, 23]) g.lineTo(...p(i)); g.closePath(); g.fill(); g.stroke();
  for (const c of [[11, 13, 15, 19], [12, 14, 16, 20], [23, 25, 27, 31], [24, 26, 28, 32]]) { g.beginPath(); for (const i of c) g.lineTo(...p(i)); g.stroke(); }
  g.beginPath(); g.arc(...p(0), S * 0.36, 0, 7); g.fill();
}

export async function createPose({ model = 'lite', numPoses = 2, useModule = false, halves = false, helper = false }) {
  // MediaPipe braucht immer WebGL 2, auch zum Rechnen auf der CPU. Safari vor Version 17 hat es im Worker nicht, dann übernimmt die Seite.
  if (useModule && !new OffscreenCanvas(1, 1).getContext('webgl2')) throw new Error('Kein WebGL 2 im Worker');
  const files = await FilesetResolver.forVisionTasks(base + 'wasm', useModule);
  // Im Worker lädt MediaPipe sein Modul nur beim ersten Versuch. Ohne Grafikkarte braucht es einen zweiten, daher reichen wir es selbst herein.
  const factory = useModule && (await import(files.wasmLoaderPath)).default;
  if (factory) files.wasmLoaderPath = '';
  const make = (delegate) => {
    if (factory) self.ModuleFactory = factory;
    return create(delegate);
  };
  const create = (delegate) => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${base}pose_${model}.task`, delegate },
    canvas: useModule ? undefined : document.createElement('canvas'),
    runningMode: 'VIDEO',
    numPoses,
    minPoseDetectionConfidence: 0.5,
    minPosePresenceConfidence: 0.5,
    minTrackingConfidence: 0.5,
  });
  let delegate = 'GPU';
  let lm;
  try { lm = await make('GPU'); } catch (e) { console.warn('GPU nicht verfügbar, nutze CPU', e); delegate = 'CPU'; lm = await make('CPU'); }
  let last = 0;
  // Ganz ohne Grafikkarte startet MediaPipe zwar, bricht aber beim ersten Bild ab. Lieber gleich sagen, was zu tun ist.
  if (delegate === 'CPU') {
    const probe = useModule ? new OffscreenCanvas(64, 64) : Object.assign(document.createElement('canvas'), { width: 64, height: 64 });
    probe.getContext('2d').fillRect(0, 0, 64, 64);
    try { lm.detectForVideo(probe, (last = 1)); } catch (e) { console.warn('Erkennung ohne Grafikkarte:', e); throw new Error('Der Browser nutzt die Grafikkarte nicht. Schalte in seinen Einstellungen die Hardwarebeschleunigung ein oder nimm einen anderen Browser.'); }
  }
  // Für drei und vier Kinder: eine Erkennung je Bildhälfte, siehe crew.js
  const second = halves && (await make(delegate)), pads = [];
  // Zu zweit: Stehen oder laufen beide dicht beieinander, findet die Erkennung oft nur einen, auch wenn der andere halb zu sehen ist.
  // Dann sucht eine zweite in einem Bild, in dem der erste übermalt ist.
  let seeker = null; if (helper && !halves) try { seeker = await make(delegate); } catch (e) { console.warn('Zweite Suche:', e.message); }
  let sheet = null, late = null;
  const crop = (image, w, h, left, k) => {
    const c = (pads[k] ||= useModule ? new OffscreenCanvas(h, h) : document.createElement('canvas')); if (c.width !== h) { c.width = h; c.height = h; }
    (c.g ||= c.getContext('2d')).drawImage(image, (left / w) * (image.videoWidth || image.width), 0, (h / w) * (image.videoWidth || image.width), image.videoHeight || image.height, 0, 0, h, h); return c;
  };
  let turn = 0, old = [];
  return {
    delegate,
    close: () => { lm.close(); if (second) second.close(); seeker?.close(); },
    // seek: Körper, die gerade gefunden sind, während noch jemand fehlt
    detect(image, ts, easier = false, seek = null, skip = false) {
      ts = Math.max(ts, last + 1); last = ts;
      if (second) {
        const h = 360, w = Math.round((h * (image.videoWidth || image.width)) / (image.videoHeight || image.height)), at = cuts(w, h); turn ^= 1;
        // Schafft der Rechner nicht beide Hälften je Bild, kommen sie abwechselnd dran
        at.forEach((left, k) => { if (easier && at.length > 1 && old.length > 1 && k !== turn) return; const r = [lm, second][k].detectForVideo(crop(image, w, h, left, k), ts); old[k] = { left, poses: r.landmarks, world: r.worldLandmarks }; });
        return join(old.slice(0, at.length), Math.min(h, w), w);
      }
      const r = lm.detectForVideo(image, ts);
      const poses = r.landmarks, world = r.worldLandmarks, found = poses.length;
      if (!seek || !seeker) { late = null; return { poses, world, found }; }
      if (!skip) {
        const h = 360, w = Math.round((h * (image.videoWidth || image.width)) / (image.videoHeight || image.height)); sheet ||= useModule ? new OffscreenCanvas(w, h) : document.createElement('canvas'); if (sheet.width !== w || sheet.height !== h) { sheet.width = w; sheet.height = h; }
        const g = (sheet.g ||= sheet.getContext('2d')); g.drawImage(image, 0, 0, w, h); for (const l of seek) blot(g, l, w, h);
        // Wo der Übermalte steht, zeigt das neueste Bild besser als das vorige
        const mid = (l) => (l[11].x + l[12].x + l[23].x + l[24].x) / 4; for (const l of poses) if (seek.some((q) => Math.abs(mid(q) - mid(l)) < 0.05)) blot(g, l, w, h);
        const s = seeker.detectForVideo(sheet, ts); late = { poses: s.landmarks, world: s.worldLandmarks };
      }
      return { poses: [...poses, ...(late?.poses || [])], world: [...world, ...(late?.world || [])], found };
    },
  };
}
