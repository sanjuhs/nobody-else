/**
 * WHERE YOUR HANDS ARE, IN HER SPACE. The hand finder gives 21 joints twice: in the picture, and in metres around the middle of the hand. Your face is the ruler:
 * the distance between the outer corners of your eyes is hers, 88 mm, and a hand that looks bigger than it should beside your face is nearer to the camera.
 */
import type { HandSeen } from '../person/hands/arm.ts';

export interface HandFound { landmarks: { x: number; y: number; z: number }[][]; worldLandmarks: { x: number; y: number; z: number }[][]; handedness: { categoryName: string; score: number }[][] }
/** Your face in the picture, pixels: the point between the eyes and the distance of their outer corners. */ export interface FaceAt { x: number; y: number; e: number }
/** The same point on her, and that distance, mm. */ const EYES = [0, 16, 62], WIDE = 88, /** focal length of a webcam, picture widths */ LENS = 0.9, PALM = [0, 1, 5, 9, 13, 17];

/** How far your hands are in front of your mouth and of your eyes, 0 to 1 each: the face finder guesses what it cannot see. The mouth lies about 0.8 eye distances below the eyes. */
export function covering(r: HandFound, face: FaceAt | null, W: number, H: number): [number, number] {
  const n: [number, number] = [0, 0]; if (!face) return n; for (const h of r.landmarks) { const hit = (x: number, y: number): void => { for (const [i, below, wide, tall] of [[0, 0.8, 0.36, 0.26], [1, 0.02, 0.62, 0.24]] as const) { const dx = (x * W - face.x) / (wide * face.e), dy = (y * H - face.y - below * face.e) / (tall * face.e); n[i] += Math.max(0, 1 - Math.max(0, Math.hypot(dx, dy) - 0.7) / 0.5); } }; h.forEach((p, i) => { hit(p.x, p.y); const q = i % 4 !== 1 && i > 0 ? h[i - 1] : null; if (q) hit((p.x + q.x) / 2, (p.y + q.y) / 2); }); } return [Math.min(1, n[0] / 4), Math.min(1, n[1] / 4)];
}
/** Her left hand and her right one. `mirror`: what you do on your left she does on that side of the screen. */
export function placeHands(r: HandFound, face: FaceAt | null, W: number, H: number, mirror = true): [HandSeen | null, HandSeen | null] {
  const at = face ?? { x: W / 2, y: 0.42 * H, e: 0.16 * W }, f = LENS * Math.max(W, H), far = (f * WIDE) / at.e, m = mirror ? -1 : 1, out: [HandSeen | null, HandSeen | null] = [null, null], seen: { h: HandSeen; side: 0 | 1; sure: number }[] = [];
  r.landmarks.forEach((L, i) => {
    const w = r.worldLandmarks[i], who = r.handedness[i]?.[0]; if (!w || !who || L.length < 21) return;
    /* how many pixels a metre is, where the hand is */ const spread = (p: { x: number; y: number }[], a: number, b: number): number => { let x = 0, y = 0, s = 0; for (const k of PALM) { x += p[k].x / PALM.length; y += p[k].y / PALM.length; } for (const k of PALM) s += ((p[k].x - x) * a) ** 2 + ((p[k].y - y) * b) ** 2; return Math.sqrt(s); }, k = spread(L, W, H) / Math.max(1e-4, spread(w, 1, 1)), near = Math.min(340, Math.max(-40, 0.85 * (far - (1000 * f) / k)));
    const z = far - near, x = ((L[0].x * W - W / 2) * z - (at.x - W / 2) * far) / f, y = ((L[0].y * H - H / 2) * z - (at.y - H / 2) * far) / f, joints = new Float32Array(63); for (let j = 0; j < 21; j++) { joints[3 * j] = 1000 * m * w[j].x; joints[3 * j + 1] = -1000 * w[j].y; joints[3 * j + 2] = -1000 * w[j].z; }
    /* measured, against what its papers say: in a plain picture the finder's "Left" is your left */ const yourLeft = who.categoryName === 'Left'; seen.push({ h: { wrist: [EYES[0] + m * x, EYES[1] - y, EYES[2] + near], joints }, side: yourLeft === mirror ? 1 : 0, sure: who.score });
  });
  if (seen.length === 2 && seen[0].side === seen[1].side) { /* both named alike: the one further to her left is her left */ const a = seen[0].h.wrist[0] > seen[1].h.wrist[0]; seen[0].side = a ? 0 : 1; seen[1].side = a ? 1 : 0; } seen.sort((a, b) => b.sure - a.sure); for (const s of seen) if (!out[s.side]) out[s.side] = s.h; return out;
}
