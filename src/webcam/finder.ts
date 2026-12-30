/** THE FACE FINDER, in a worker of its own so she never waits for it. MediaPipe Face Landmarker by Google (Apache 2.0) runs here, on your processor; nothing is sent anywhere. */
import { FaceLandmarker } from './mediapipe/vision_bundle.mjs';
import { headOf } from './solve.ts';

const me = self as unknown as { onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown): void };
me.onmessage = async (e) => {
  try {
    const { loader, wasm, model } = e.data as { loader: string; wasm: Uint8Array<ArrayBuffer>; model: Uint8Array<ArrayBuffer> }, url = (d: BlobPart, type: string): string => URL.createObjectURL(new Blob([d], { type }));
    const finder = await FaceLandmarker.createFromOptions({ wasmLoaderPath: url(loader, 'text/javascript'), wasmBinaryPath: url(wasm, 'application/wasm') }, { baseOptions: { modelAssetBuffer: model, delegate: 'CPU' }, runningMode: 'VIDEO', numFaces: 1, outputFaceBlendshapes: true, outputFacialTransformationMatrixes: true });
    me.onmessage = ({ data: { frame, t } }: MessageEvent<{ frame: ImageBitmap; t: number }>) => {
      let seen = null; try { const r = finder.detectForVideo(frame, t), c = r.faceBlendshapes?.[0]?.categories, m = r.facialTransformationMatrixes?.[0]?.data; if (c?.length && m?.length === 16) seen = { face: Object.fromEntries(c.map((q) => [q.categoryName, q.score])), head: headOf(m) }; } catch { /* one bad picture */ } frame.close(); me.postMessage({ seen });
    };
    me.postMessage({ ready: true });
  } catch (x) { me.postMessage({ error: String((x as Error)?.message ?? x) }); }
};
