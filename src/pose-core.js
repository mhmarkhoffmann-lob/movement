// Lädt die Posen-Erkennung. Läuft im Worker und, falls der nicht startet, auf der Seite selbst.
import { FilesetResolver, PoseLandmarker } from '../vendor/mediapipe/vision_bundle.mjs';

const base = new URL('../vendor/mediapipe/', import.meta.url).href;

export async function createPose({ model = 'lite', numPoses = 2, useModule = false }) {
  const files = await FilesetResolver.forVisionTasks(base + 'wasm', useModule);
  const make = (delegate) => PoseLandmarker.createFromOptions(files, {
    baseOptions: { modelAssetPath: `${base}pose_${model}.task`, delegate },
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
  return {
    delegate,
    setPoses: (n) => lm.setOptions({ numPoses: n }),
    detect(image, ts) {
      ts = Math.max(ts, last + 1); last = ts;
      const r = lm.detectForVideo(image, ts);
      return { poses: r.landmarks, world: r.worldLandmarks };
    },
  };
}
