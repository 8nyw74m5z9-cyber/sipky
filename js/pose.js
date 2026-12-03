// Rozpoznání postavy (MediaPipe Pose Landmarker) – běží přímo v telefonu, video nikam neodchází.
// Knihovna (~1 MB) a model (~6 MB) se stáhnou při prvním spuštění kouče.
const V = '0.10.14';
const BASE = `https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@${V}`;
const MODEL = 'https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task';
let lm = null, loading = null;

export function loadPose() {
  if (lm) return Promise.resolve(lm);
  if (!loading) loading = (async () => {
    const m = await import(/* @vite-ignore */ `${BASE}/vision_bundle.mjs`);
    const fs = await m.FilesetResolver.forVisionTasks(`${BASE}/wasm`);
    const opts = delegate => ({
      baseOptions: { modelAssetPath: MODEL, delegate }, runningMode: 'VIDEO', numPoses: 1,
      minPoseDetectionConfidence: 0.5, minPosePresenceConfidence: 0.5, minTrackingConfidence: 0.5,
    });
    try { lm = await m.PoseLandmarker.createFromOptions(fs, opts('GPU')); }
    catch { lm = await m.PoseLandmarker.createFromOptions(fs, opts('CPU')); }
    return lm;
  })().catch(e => { loading = null; throw new Error('Nepodařilo se načíst rozpoznání postavy (je internet?)'); });
  return loading;
}

// body postavy v pixelech videa, nebo null
export function detectPose(video, t) {
  if (!lm || video.readyState < 2) return null;
  const r = lm.detectForVideo(video, t);
  const L = r && r.landmarks && r.landmarks[0];
  if (!L) return null;
  const W = video.videoWidth, H = video.videoHeight;
  return L.map(p => ({ x: p.x * W, y: p.y * H, visibility: p.visibility ?? 1 }));
}

// kostra pro náhled
const BONES = [[11, 12], [11, 13], [13, 15], [12, 14], [14, 16], [11, 23], [12, 24], [23, 24], [23, 25], [25, 27], [24, 26], [26, 28]];
export function drawPose(ctx, P, hand) {
  const S = hand === 'L' ? [11, 13, 15] : [12, 14, 16];
  ctx.lineCap = 'round';
  for (const [a, b] of BONES) {
    if (P[a].visibility < 0.4 || P[b].visibility < 0.4) continue;
    const arm = S.includes(a) && S.includes(b);
    ctx.strokeStyle = arm ? '#ffd25e' : 'rgba(255,255,255,.75)'; ctx.lineWidth = arm ? 6 : 3.5;
    ctx.beginPath(); ctx.moveTo(P[a].x, P[a].y); ctx.lineTo(P[b].x, P[b].y); ctx.stroke();
  }
  ctx.fillStyle = '#ffd25e';
  for (const i of [0, ...S]) if (P[i].visibility >= 0.4) { ctx.beginPath(); ctx.arc(P[i].x, P[i].y, 7, 0, 7); ctx.fill(); }
}
