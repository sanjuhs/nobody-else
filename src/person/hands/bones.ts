/**
 * THE BONES OF HER HAND, at rest. Millimetres, the left hand's own space: x towards the thumb, y towards the fingertips, z out of the back of the hand, 0 at the wrist.
 * The joints are the 21 points the hand finder reports, in its order, so that what the camera sees can be laid on them one to one. The right hand is the mirror image.
 */
export type P3 = [number, number, number];
export const add = (a: P3, b: P3, k = 1): P3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
export const dot = (a: P3, b: P3): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const unit = (a: P3): P3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

/** Per finger: knuckle, lengths of the three bones, how far it leans to the thumb, how each bone bends (degrees, resting hand), thickness. */
const FINGERS: { at: P3; long: P3; lean: number; bend: P3; thick: number }[] = [
  { at: [24, 84, 1], long: [41, 24, 21], lean: 5, bend: [7, 13, 18], thick: 0.98 },
  { at: [3.5, 87, 2.5], long: [45, 28, 22], lean: 0.5, bend: [8, 15, 21], thick: 1 },
  { at: [-15, 82, 1], long: [42, 27, 22], lean: -4, bend: [9, 17, 23], thick: 0.95 },
  { at: [-31.5, 72.5, -2.5], long: [33, 19, 19], lean: -11, bend: [10, 18, 24], thick: 0.84 },
];
/** Thumb: root, knuckle, middle joint, tip. */ const THUMB: P3[] = [[18, 15, -9], [42, 49, -17], [55, 77, -20], [63, 104, -20]];
export const THICK = [1.1, ...FINGERS.map((f) => f.thick)];
export const JOINTS: P3[] = (() => {
  const o: P3[] = [[0, 0, 0], ...THUMB]; for (const f of FINGERS) { let p = f.at; o.push(p); f.long.forEach((l, i) => { const b = (f.bend[i] * Math.PI) / 180, a = (f.lean * Math.PI) / 180; p = add(p, [Math.sin(a) * Math.cos(b), Math.cos(a) * Math.cos(b), -Math.sin(b)], l); o.push(p); }); } return o;
})();
/** 0 forearm, 1 hand, then three bones each for thumb, index, middle, ring, little finger: from joint to joint. */
export const BONES: readonly (readonly [number, number])[] = [[-1, 0], [0, 9], ...[0, 1, 2, 3, 4].flatMap((f) => [0, 1, 2].map((k) => [1 + 4 * f + k, 2 + 4 * f + k] as const))];
export const ELBOW: P3 = [0, -238, 0];
/** Her upper arm is a piece of its own, bone 17, drawn from the elbow (y = UPPER) to the shoulder, `UPPER_LONG` further up. */ export const UPPER = -600, UPPER_LONG = 262, ALL_BONES = 18;
/** Out of the back of every finger bone, at rest: across its own bend. The thumb faces the side. */
export const BACK: P3[] = BONES.map(([a, b], i) => { if (i < 2) return [0, 0, 1]; const d = unit(add(JOINTS[b], JOINTS[a], -1)), n: P3 = i < 5 ? [0.78, -0.18, 0.6] : [0, 0, 1]; return unit(add(n, d, -dot(n, d))); });
