import { createPose } from './pose-core.js';
let pose;
self.onmessage = async ({ data }) => {
  try {
    if (data.type === 'init') {
      pose = await createPose({ ...data.opts, useModule: true });
      self.postMessage({ type: 'ready', delegate: pose.delegate });
    } else if (data.type === 'poses') {
      await pose.setPoses(data.n);
    } else if (data.type === 'frame') {
      const t0 = performance.now();
      const r = pose.detect(data.bitmap, data.ts);
      data.bitmap.close();
      self.postMessage({ type: 'result', ...r, ts: data.ts, ms: performance.now() - t0 });
    }
  } catch (e) {
    data.bitmap?.close?.();
    self.postMessage({ type: 'error', message: String(e?.message || e), phase: data.type });
  }
};
