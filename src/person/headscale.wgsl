fn skullAt(x: u32, y: u32) -> vec3f { return unpack4x8snorm(SKULL[min(y, SKULL_H - 1u) * SKULL_W + x % SKULL_W]).xyz * 0.025; }
/** Hair is laid out on the head at 58. This moves a point of it with the skin below, along the line from the middle of the skull. Metres. */
fn headScale(p: vec3f, age: f32) -> vec3f {
  let a = select(age, 58.0, age < 2.0); let m = vec3f(0.0, 0.042, -0.012); let child = 1.0 - smoothstep(8.0, 24.0, a); let old = smoothstep(58.0, 90.0, a); let young = smoothstep(8.0, 24.0, a) * (1.0 - smoothstep(24.0, 58.0, a));
  if (child + old + young < 1e-3) { return p; }
  let q = p - m; let l = max(length(q), 1e-4); let d = q / l; let u = (atan2(d.x, d.z) / 6.2831853 + 0.5) * f32(SKULL_W) - 0.5 + f32(SKULL_W); let v = clamp(acos(clamp(d.y, -1.0, 1.0)) / 3.14159265 * f32(SKULL_H) - 0.5, 0.0, f32(SKULL_H) - 1.001);
  let i = vec2u(u32(u), u32(v)); let f = vec2f(fract(u), fract(v)); let e = mix(mix(skullAt(i.x, i.y), skullAt(i.x + 1u, i.y), f.x), mix(skullAt(i.x, i.y + 1u), skullAt(i.x + 1u, i.y + 1u), f.x), f.y);
  return m + q * mix(1.0, SKULL_CHILD, child) + d * (dot(e, vec3f(child, young, old)) + 0.0017 * (child + young));
}
