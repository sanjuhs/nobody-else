// WHERE A LONG STRAND IS. Shared by the pass that draws the hair and the pass that lets it cast shadows, so the two can never disagree.
// A strand is a row of twelve words in the same table as every other hair (`Tel`, type 6); pack.ts writes it. The guides it follows
// lie at the end of that table, forty points each, four points to a row, in metres and in the head's own space.
const LONG_TYPE = 6u; const LONG_LAST = 39u; const LONG_ROWS = 10u;
struct LongHair { base: u32, g: vec3u, w: vec3f, off: vec3f, kind: u32, deep: f32, frizz: f32, a: f32, b: f32, seed: u32 }
fn longDice(x: u32) -> f32 { var h = x * 747796405u + 2891336453u; h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u; return f32((h >> 22u) ^ h) / 4294967296.0; }
fn longRead(q: Tel, row: u32) -> LongHair {
  let w = unpack2x16unorm(q.agirlik); let xy = unpack2x16float(q.egri); let zf = unpack2x16float(q.alan); let ab = unpack2x16float(q.kume); let to = unpack2x16float(q.boy).x;
  return LongHair(teller[arrayLength(&teller) - 1u].pigment, vec3u(q.yon & 0xffffu, q.yon >> 16u, q.aci & 0xffffu), vec3f(1.0 - w.x - w.y, w), vec3f(xy, zf.x), (q.aci >> 16u) & 255u, f32(q.aci >> 24u) / 255.0, zf.y, ab.x, to, select(row * 16u + 7u, 0x40000000u + (q.kume >> 16u) * 16u, (q.kume >> 16u) != 0u) /* a lock waves as one */);
}
fn longGuide(base: u32, g: u32, j: u32) -> vec3f {
  let r = teller[base + g * LONG_ROWS + (j >> 2u)];
  switch (j & 3u) { case 0u: { return bitcast<vec3f>(vec3u(r.ucgen, r.agirlik, r.yon)); } case 1u: { return bitcast<vec3f>(vec3u(r.aci, r.boy, r.egri)); } case 2u: { return bitcast<vec3f>(vec3u(r.pigment, r.tur, r.ilk)); } default: { return bitcast<vec3f>(vec3u(r.alan, r.sira, r.kume)); } }
}
/** Smooth curve through the guide's points; u runs from 0 at the root to 1 at the tip. */
fn longCurve(base: u32, g: u32, u: f32) -> vec3f {
  let x = clamp(u, 0.0, 1.0) * f32(LONG_LAST); let i = min(u32(x), LONG_LAST - 1u); let f = x - f32(i);
  let a = longGuide(base, g, max(i, 1u) - 1u); let b = longGuide(base, g, i); let c = longGuide(base, g, i + 1u); let d = longGuide(base, g, min(i + 2u, LONG_LAST));
  return b + 0.5 * f * ((c - a) + f * ((2.0 * a - 5.0 * b + 4.0 * c - d) + f * (3.0 * b - a - 3.0 * c + d)));
}
/** A point on the strand in the head's space, metres. t: 0 to 1 along this strand. */
fn longPoint(h: LongHair, t: f32) -> vec3f {
  let u = mix(h.a, h.b, t); var p = h.w.x * longCurve(h.base, h.g.x, u);
  if (h.w.y > 0.004) { p += h.w.y * longCurve(h.base, h.g.y, u); } if (h.w.z > 0.004) { p += h.w.z * longCurve(h.base, h.g.z, u); }
  // How wide the bundle is here: combed hair closes towards the tie; the tail opens after it and gathers into points at the end.
  var wide = 1.0; var waves = 1.0; var env = smoothstep(0.0, 0.3, t);
  if (h.kind == 0u) { waves = 0.6; /* no more waves than its points can follow, or it bends at corners */ wide = mix(1.0, 0.35, smoothstep(0.15, 0.95, u)); env = smoothstep(0.0, 0.25, t) * select(1.0, 1.0 - 0.85 * smoothstep(0.7, 1.0, u), h.b > 0.99); }
  else if (h.kind == 1u) { wide = mix(0.4, 1.0, smoothstep(0.0, 0.16, u)) * mix(1.0, 0.30, smoothstep(0.35, 1.0, u)); waves = mix(2.2, 0.9, smoothstep(4.0, 11.0, h.frizz)); /* the further one strays, the longer its bends: it has only so many points */ }
  else if (h.kind == 2u) { wide = mix(0.6, 1.0, smoothstep(0.0, 0.3, u)) * mix(1.0, 0.6, smoothstep(0.6, 1.0, u)); waves = 1.5; }
  else { waves = 0.4; }
  p += h.off * wide * 1e-3;
  // Frizz: two slow waves in directions of its own.
  let d1 = vec3f(longDice(h.seed), longDice(h.seed + 1u), longDice(h.seed + 2u)) - 0.5; let d2 = vec3f(longDice(h.seed + 3u), longDice(h.seed + 4u), longDice(h.seed + 5u)) - 0.5;
  let s1 = sin(6.2832 * (waves * (0.7 + 0.8 * longDice(h.seed + 6u)) * t + longDice(h.seed + 7u))); let s2 = sin(6.2832 * (waves * (2.0 + 1.6 * longDice(h.seed + 8u)) * t + longDice(h.seed + 9u)));
  return headScale(p + h.frizz * 1e-3 * env * (1.5 * d1 * s1 + 0.6 * min(1.0, 4.0 / max(h.frizz, 4.0)) * d2 * s2), bitcast<f32>(teller[arrayLength(&teller) - 1u].egri));
}
