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

export async function createPose({ model = 'lite', numPoses = 2, useModule = false, halves = false }) {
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
  const crop = (image, w, h, left, k) => {
    const c = (pads[k] ||= useModule ? new OffscreenCanvas(h, h) : document.createElement('canvas')); if (c.width !== h) { c.width = h; c.height = h; }
    (c.g ||= c.getContext('2d')).drawImage(image, (left / w) * (image.videoWidth || image.width), 0, (h / w) * (image.videoWidth || image.width), image.videoHeight || image.height, 0, 0, h, h); return c;
  };
  let turn = 0, old = [];
  return {
    delegate,
    close: () => { lm.close(); if (second) second.close(); },
    detect(image, ts, easier = false) {
      ts = Math.max(ts, last + 1); last = ts;
      if (second) {
        const h = 360, w = Math.round((h * (image.videoWidth || image.width)) / (image.videoHeight || image.height)), at = cuts(w, h); turn ^= 1;
        // Schafft der Rechner nicht beide Hälften je Bild, kommen sie abwechselnd dran
        at.forEach((left, k) => { if (easier && at.length > 1 && old.length > 1 && k !== turn) return; const r = [lm, second][k].detectForVideo(crop(image, w, h, left, k), ts); old[k] = { left, poses: r.landmarks, world: r.worldLandmarks }; });
        return join(old.slice(0, at.length), Math.min(h, w), w);
      }
      const r = lm.detectForVideo(image, ts);
      return { poses: r.landmarks, world: r.worldLandmarks };
    },
  };
}
