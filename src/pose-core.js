// Lädt die Posen-Erkennung. Läuft im Worker und, falls der nicht startet, auf der Seite selbst.
import { FilesetResolver, PoseLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

const base = new URL('../vendor/mediapipe/', import.meta.url).href;

// MediaPipe meldet sonst Nutzungsdaten an Google. Hier darf nur vom eigenen Server geladen werden.
const load = globalThis.fetch.bind(globalThis);
globalThis.fetch = (what, opts) => {
  const to = new URL(what?.url || what, base);
  return /^https?:$/.test(to.protocol) && to.origin !== new URL(base).origin ? Promise.resolve(new Response(null, { status: 204 })) : load(what, opts);
};

export async function createPose({ model = 'lite', numPoses = 2, useModule = false }) {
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
  return {
    delegate,
    close: () => lm.close(),
    detect(image, ts) {
      ts = Math.max(ts, last + 1); last = ts;
      const r = lm.detectForVideo(image, ts);
      return { poses: r.landmarks, world: r.worldLandmarks };
    },
  };
}
