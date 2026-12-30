/** THE HAND FINDER, in a second worker: first it makes the shape of her hands, then it looks for yours. MediaPipe Hand Landmarker by Google (Apache 2.0), here on your processor; nothing is sent anywhere. */
import { HandLandmarker } from './mediapipe/vision_bundle.mjs';
import { handMesh } from '../person/hands/shape.ts';
import { covering, type FaceAt, placeHands } from './handsolve.ts';

const me = self as unknown as { onmessage: ((e: MessageEvent) => void) | null; postMessage(m: unknown, move?: Transferable[]): void };
me.onmessage = async (e) => {
  try {
    const { loader, wasm, model } = e.data as { loader: string; wasm: Uint8Array<ArrayBuffer>; model: Uint8Array<ArrayBuffer> }, url = (d: BlobPart, type: string): string => URL.createObjectURL(new Blob([d], { type })); const mesh = handMesh(); me.postMessage({ mesh }, [mesh.corners.buffer, mesh.index.buffer]);
    const finder = await HandLandmarker.createFromOptions({ wasmLoaderPath: url(loader, 'text/javascript'), wasmBinaryPath: url(wasm, 'application/wasm') }, { baseOptions: { modelAssetBuffer: model, delegate: 'CPU' }, runningMode: 'VIDEO', numHands: 2, minHandDetectionConfidence: 0.55, minTrackingConfidence: 0.5 });
    me.onmessage = ({ data: { frame, t, face, size: [W, H] } }: MessageEvent<{ frame: ImageBitmap; t: number; face: FaceAt | null; /** of the camera's picture, which the face was measured in; the frame here is smaller */ size: [number, number] }>) => { let hands = null, cover: [number, number] = [0, 0]; try { const r = finder.detectForVideo(frame, t); hands = placeHands(r, face, W, H); cover = covering(r, face, W, H); } catch { /* one bad picture */ } frame.close(); me.postMessage({ hands, cover }); };
    me.postMessage({ ready: true });
  } catch (x) { me.postMessage({ error: String((x as Error)?.message ?? x) }); }
};
