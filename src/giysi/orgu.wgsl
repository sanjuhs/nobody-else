// ÖRGÜ KAROSU: iplik ekseni (x = θ·W/2π + a·sin 2θ, y = −H·cos θ, z = −d·cos 2θ; Leaf–Glaskin biçimi) → yükseklik, eğim, kapanma, iplik yönü. Tek ilmek (ribanada düz + ters iki sütun), karo yinelenir.
struct Oz { en: f32, boy: f32, ip: f32, ribana: f32, kat: f32, _a: f32, _b: f32, _c: f32 }
@group(0) @binding(0) var<uniform> O: Oz;
@group(0) @binding(1) var<storage, read_write> H: array<vec4f>; // yükseklik mm, iplik yönü xy, enine yer −1…1
@group(0) @binding(2) var yazA: texture_storage_2d_array<rgba16float, write>; // eğim xy, yükseklik 0–1, kapanma
@group(0) @binding(3) var yazB: texture_storage_2d_array<rgba16float, write>; // eğim², iplik yönü (cos 2a, sin 2a) → uzakta söner
@group(0) @binding(4) var<uniform> kat: vec4u;
const PI = 3.14159265; const M = 256;
/** Sütun i'nin eksen noktası; ters sütunda ilmek arkaya bakar ve geride durur. */
fn eksen(t: f32, i: i32, j: i32, W: f32) -> vec3f {
  let ters = select(1.0, -1.0, O.ribana > 0.5 && (i & 1) != 0); let a = 0.24 * W; let h = 0.5 * O.boy + 1.75 * O.ip; let geri = select(0.0, select(-0.34, 0.12, ters > 0.0) * W, O.ribana > 0.5);
  return vec3f((f32(i) + t / (2.0 * PI)) * W + a * sin(2.0 * t), f32(j) * O.boy + h * cos(t), geri - ters * 0.95 * O.ip * cos(2.0 * t));
}
@compute @workgroup_size(8, 8) fn yukseklik(@builtin(global_invocation_id) id: vec3u) {
  let per = vec2f(O.en * select(1.0, 2.0, O.ribana > 0.5), O.boy); let q = (vec2f(id.xy) + 0.5) / f32(M) * per; var en = vec4f(-0.9 * O.ip * 2.0 - select(0.0, 0.25 * O.en, O.ribana > 0.5), 1.0, 0.0, 0.0);
  for (var j = -2; j <= 3; j++) { for (var i = -1; i <= 2; i++) { var o = eksen(0.0, i, j, O.en); for (var k = 1; k <= 48; k++) {
    let p = eksen(f32(k) / 48.0 * 2.0 * PI, i, j, O.en); let e = p - o; let t = clamp(dot(q - o.xy, e.xy) / max(dot(e.xy, e.xy), 1e-9), 0.0, 1.0); let c = o + t * e; let d = q - c.xy; let r = length(d) / O.ip;
    if (r < 1.0) { let yon = normalize(e.xy + vec2f(1e-6, 0.0)); let s = dot(d, vec2f(-yon.y, yon.x)) / O.ip; var z = c.z + O.ip * 0.8 * sqrt(1.0 - r * r); if (O.kat > 1.5) { let sar = (f32(k) + t) / 48.0 * 2.0 * PI * 2.0; z += 0.16 * O.ip * (cos(2.0 * asin(clamp(s, -1.0, 1.0)) * 1.4 + sar) - 0.4); } if (z > en.x) { en = vec4f(z, yon, s); } } o = p; } } }
  H[id.y * M + id.x] = en;
}
fn oku(p: vec2i) -> f32 { let q = (p + M * 4) % M; return H[q.y * M + q.x].x; }
@compute @workgroup_size(8, 8) fn egim(@builtin(global_invocation_id) id: vec3u) {
  let p = vec2i(id.xy); let mm = vec2f(O.en * select(1.0, 2.0, O.ribana > 0.5), O.boy) / f32(M); let c = H[id.y * M + id.x]; var e = vec2f(0.0); var w = 0.0;
  for (var k = 1; k <= 4; k++) { e += vec2f(oku(p + vec2i(k, 0)) - oku(p - vec2i(k, 0)), oku(p + vec2i(0, k)) - oku(p - vec2i(0, k))) / (2.0 * mm); w += f32(k); } e = clamp(e / w, vec2f(-2.2), vec2f(2.2));
  var ac = 0.0; for (var a = 0; a < 12; a++) { let d = vec2f(cos(f32(a) * PI / 6.0), sin(f32(a) * PI / 6.0)); var y = 0.0; for (var k = 1; k <= 10; k++) { let r = 0.03 * O.ip / 0.118 * f32(k); let h = oku(p + vec2i(round(d * r / mm))) - c.x; y = max(y, h / sqrt(h * h + r * r)); } ac += 1.0 - y; }
  textureStore(yazA, id.xy, kat.x, vec4f(e, saturate((c.x + 0.25) / 0.6), ac / 12.0)); textureStore(yazB, id.xy, kat.x, vec4f(e * e, c.y * c.y - c.z * c.z, 2.0 * c.y * c.z));
}
@group(0) @binding(5) var gir: texture_2d_array<f32>;
@compute @workgroup_size(8, 8) fn kucult(@builtin(global_invocation_id) id: vec3u) { let q = vec2i(id.xy) * 2; let k = i32(kat.x); textureStore(yazA, id.xy, kat.x, 0.25 * (textureLoad(gir, q, k, 0) + textureLoad(gir, q + vec2i(1, 0), k, 0) + textureLoad(gir, q + vec2i(0, 1), k, 0) + textureLoad(gir, q + vec2i(1, 1), k, 0))); }
