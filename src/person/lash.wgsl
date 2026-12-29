// HER LASHES in her twenties. A lash leaves the edge of the lid forwards and curls up in one even arc. Along the lid they open like a fan, towards the nose at the inner corner,
// far out at the outer one, and mascara gathers neighbours into points. s: +1 her left eye; x: mm from the middle of the face; L: length in m. Returns the way it leaves the lid and its bend.
const LASH_EYE = 32.0; const LASH_CLUMP = 2.15; // mm: middle of the eye; one point of gathered lashes
fn herLash(s: f32, x: f32, low: bool, i: u32, L: f32) -> mat2x3f {
  let u = clamp((x - LASH_EYE) / 11.5, -1.15, 1.15); let r = vec3f(rast(i * 5u + 71u), rast(i * 5u + 72u), rast(i * 5u + 73u)) - 0.5;
  let c = x / LASH_CLUMP + 0.30 * sin(1.7 * x + 2.1 * s) + select(0.0, 0.5, low); let n = u32(i32(floor(c)) + 64 * i32(2.0 + s)) + select(0u, 977u, low); let own = rast(n) - 0.5; let own2 = rast(n + 4001u) - 0.5; let away = (floor(c) + 0.5 - c) * LASH_CLUMP; // mm to the middle of its point
  let th = select(0.05 + 0.38 * u + 0.30 * max(u, 0.0) * u + 0.34 * own + 0.05 * r.x, 0.95 * u + 0.40 * own + 0.10 * r.x, low);
  let t = normalize(select(vec3f(s * 0.50 * sin(th), -0.10 + 0.05 * r.y + 0.12 * own2, 1.0), vec3f(s * 0.55 * sin(th), -0.62 + 0.12 * r.y + 0.2 * own2, 1.0), low));
  let y = select(vec3f(s * sin(th), cos(th), -0.12), vec3f(s * 0.95 * sin(th), -cos(th), -0.1), low); let b = normalize(y - dot(y, t) * t); let bend = select(1.78 + 0.10 * r.z + 0.34 * own2, 1.05 + 0.15 * r.z + 0.45 * own2, low);
  return mat2x3f(t, b * bend / L + vec3f(s * away * select(2.5e-3, 2.5e-3, low) / (L * L), 0.0, 0.0));
}
