/** THE FACE FINDER, in a worker of its own so she never waits for it; what it saw leaves here already as pulls on her muscles (`solve.ts`). MediaPipe Face Landmarker by Google (Apache 2.0) runs here, on your processor; nothing is sent anywhere. */
import { FaceLandmarker } from './mediapipe/vision_bundle.mjs';
import { between, PATCH, square } from './rows.ts';
import { headOf, Solver } from './solve.ts';

const me = self as unknown as { onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown): void };
me.onmessage = async (e) => {
  try {
    const { loader, wasm, model } = e.data as { loader: string; wasm: Uint8Array<ArrayBuffer>; model: Uint8Array<ArrayBuffer> }, url = (d: BlobPart, type: string): string => URL.createObjectURL(new Blob([d], { type }));
    const finder = await FaceLandmarker.createFromOptions({ wasmLoaderPath: url(loader, 'text/javascript'), wasmBinaryPath: url(wasm, 'application/wasm') }, { baseOptions: { modelAssetBuffer: model, delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
    const solver = new Solver(), bit = new OffscreenCanvas(PATCH, PATCH).getContext('2d', { willReadFrequently: true }), rows = (frame: ImageBitmap, m: Float64Array): number | null => { if (!bit) return null; const [x, y, s] = square(m); bit.drawImage(frame, x, y, s, s, 0, 0, PATCH, PATCH); return between(bit.getImageData(0, 0, PATCH, PATCH).data, m); }; me.onmessage = ({ data: { frame, t, again, cover } }: MessageEvent<{ frame: ImageBitmap; t: number; again?: boolean; cover?: [number, number] }>) => {
      if (again) solver.reset(); if (!frame) return;
      let seen = false, pose = null, face = null; const w = frame.width, h = frame.height; try { const r = finder.detectForVideo(frame, t), c = r.faceBlendshapes?.[0]?.categories, m = r.facialTransformationMatrixes?.[0]?.data; const p = r.faceLandmarks?.[0]; if (c?.length && m?.length === 16 && p && p.length >= 478) { const marks = new Float64Array(3 * 478); for (let i = 0; i < 478; i++) { marks[3 * i] = p[i].x * w; marks[3 * i + 1] = p[i].y * h; marks[3 * i + 2] = p[i].z * w; } seen = true; { const a = 3 * 33, b = 3 * 263; face = { x: (marks[a] + marks[b]) / 2, y: (marks[a + 1] + marks[b + 1]) / 2, e: Math.hypot(marks[a] - marks[b], marks[a + 1] - marks[b + 1], marks[a + 2] - marks[b + 2]) }; } pose = solver.solve({ face: Object.fromEntries(c.map((q) => [q.categoryName, q.score])), head: headOf(m), marks, rows: rows(frame, marks) }, cover?.[0], cover?.[1]); } } catch { /* one bad picture */ } frame.close(); me.postMessage({ seen, pose, face, puzzled: seen && solver.puzzled });
    };
    me.postMessage({ ready: true });
  } catch (x) { me.postMessage({ error: String((x as Error)?.message ?? x) }); }
};
