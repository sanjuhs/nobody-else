// KARTTAN GELEN SU (su, ter, kar → `kumasEk`: sayaç + 4095 × (dünya yeri, mm³; 1000 + mm³: yerinde kalan nokta)). Üç iş: her damlaya lekenin defterinde yer bul, deftere ekle (serp), defteri say (topla).
struct Liste { n: atomic<u32>, d: array<vec4f> }
struct Kart { /** yaş ölçeği ortalaması; 1: yaka kapalı (çocuk); giriş payı */ a: vec4f }
@bag var<uniform> isK: Kart;
@bag var<uniform> gy: array<vec4f, 9>;
@bag var<uniform> gyY: array<vec4f, 3>;
@bag var<storage, read> cocD: array<vec4f>;
@bag var<uniform> durus: mat4x4f;
@bag var<storage, read> kum: array<vec4f>;
@bag var<storage, read_write> kumasEk: Liste;
@bag var<storage, read_write> isE: array<vec4f>; // sütun payı 0–1, yaka kenarından mm, yarıçap mm, ortadaki su mm
@bag var<storage, read_write> isS: array<atomic<u32>>; // gelen damla, toplam su (1e-3 mm³), en çok (1e-6 mm)
@bag var<storage, read_write> isC: array<u32>; // çizim çağrısı
@bag var isM: texture_2d<f32>;
@bag var ornI: sampler;
/** Köşenin gövde uzayındaki bugünkü yeri: yuzey.wgsl'deki yaş ölçeği ve etek uzaması. */
fn kose(n: u32) -> vec3f { let q = kum[n].xyz; let k = max(0.0, -0.24 - q.y) / 0.234; return q * gyY[0].xyz + gyY[1].xyz - vec3f(0.0, gyY[0].w * 2.0 * k * k / (k + 0.15), 0.0) + gyY[2].x * cocD[n].xyz; }
fn boyMm(j: f32) -> f32 { let x = max(0.0, j - f32(YK)) / f32(R - 1 - YK); return min(j / f32(YK), 1.0) * gy[5].y + (DM - gy[5].y) * (0.4 * x + 0.6 * x * x); }
fn pay(m: u32, o: vec3f, q: vec3f) -> f32 { let f = kose(m) - o; return clamp(dot(f, q - o) / max(dot(f, f), 1e-12), 0.0, 0.5); }
@compute @workgroup_size(1) fn say() { let n = min(atomicLoad(&kumasEk.n), 4095u); isC[0] = 6u; isC[1] = 6u * n; isC[2] = 0u; isC[3] = 0u; atomicAdd(&isS[0], n); }
@compute @workgroup_size(1) fn sifirla() { atomicStore(&kumasEk.n, 0u); }
/** En yakın köşe: önce 8 × 4 aralıkla, sonra çevresinde; ardından iki komşuya izdüşüm. */
@compute @workgroup_size(64) fn esle(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= min(atomicLoad(&kumasEk.n), 4095u)) { return; } var v = kumasEk.d[i]; isE[i] = vec4f(0.0); if (!(v.w > 0.0)) { return; } let yerinde = v.w >= 1000.0; if (yerinde) { v.w -= 1000.0; } // eriyen kar: değdiği yerde küçük nokta, akıp toplanmaz
  let g = v.xyz - durus[3].xyz; let q = vec3f(dot(durus[0].xyz, g), dot(durus[1].xyz, g), dot(durus[2].xyz, g)); var en = 1e9; var c = 0; var j = 0;
  for (var y = 0; y < R; y += 4) { for (var x = 0; x < A; x += 8) { let f = kose(u32(x + y * A)) - q; let u = dot(f, f); if (u < en) { en = u; c = x; j = y; } } }
  let c0 = c; let j0 = j; for (var y = max(0, j0 - 5); y <= min(R - 1, j0 + 5); y++) { for (var k = -9; k <= 9; k++) { let x = (c0 + k + A) % A; let f = kose(u32(x + y * A)) - q; let u = dot(f, f); if (u < en) { en = u; c = x; j = y; } } }
  let o = kose(u32(c + j * A)); let sag = pay(u32((c + 1) % A + j * A), o, q); let sol = pay(u32((c + A - 1) % A + j * A), o, q); var y = boyMm(f32(j)); let y0 = y; if (j < R - 1) { y += pay(u32(c + (j + 1) * A), o, q) * (boyMm(f32(j + 1)) - y0); } if (j > 0) { y -= pay(u32(c + (j - 1) * A), o, q) * (y0 - boyMm(f32(j - 1))); }
  if (isK.a.y > 0.5 && y < gy[5].y) { return; } // çocukta yakaya su gelmez
  var cs = f32(c) + sag - sol; if (!yerinde && isK.a.y < 0.5 && cs < 92.0 && y < 130.0) { /* su değdiği yerde kalmaz, akıp toplanır: omuzlarda ve göğsün ortasında üç yama, bir payı yakaya */ let h = fract(sin(vec3f(dot(v.xyz, vec3f(1271.3, 3117.7, 747.1)) + 1.7 * f32(i)) + vec3f(0.0, 1.3, 2.9)) * 43758.55); if (h.x < 0.34) { y = 0.95 * gy[5].y * h.y; cs = mix(cs, 48.0 + 104.0 * (h.z - 0.5), 0.8); } else if (h.x < 0.8) { var en2 = 1e9; var k = vec2f(0.0); for (var u = 0; u < 3; u++) { let o2 = array(vec2f(32.0, 34.0), vec2f(66.0, 38.0), vec2f(48.0, 36.0))[u]; let e = (o2 - vec2f(cs, y)) * vec2f(4.0, 1.0); if (dot(e, e) < en2) { en2 = dot(e, e); k = o2; } } let t = 0.72 * smoothstep(90.0, 45.0, sqrt(en2)); cs = mix(cs, k.x, t); y = mix(y, k.y, t); } }
  let x = fract(cs / f32(A) + 1.0); let m = textureSampleLevel(isM, ornI, vec2f(x, y / DM), 0.0).x * isK.a.x; let r = max(select(max(1.6, 0.775 * pow(v.w, 0.33333)), 0.94 * sqrt(v.w), yerinde), 0.9 * max(m, DM / f32(IH) * isK.a.x)); /* hücreden dar leke hacmini tutmaz */ isE[i] = vec4f(x, y, r, isK.a.z * v.w / (3.14159265 * r * r));
}
//=== serp
@bag var<storage, read> isE: array<vec4f>;
@bag var<uniform> isK: array<vec4f, 1>;
@bag var isM: texture_2d<f32>;
@bag var ornI: sampler;
const TAM = 6.2831853;
struct Ser { @builtin(position) y: vec4f, @location(0) @interpolate(flat) q: vec4f, @location(1) @interpolate(flat) m: f32 }
/** Damla başına üç iz (kendisi, sıçrayan iki küçük), her biri iki dörtgen: ikincisi sütun dikişinin öbür yanına. */
@vertex fn vs(@builtin(vertex_index) k: u32, @builtin(instance_index) i: u32) -> Ser {
  var q = isE[i / 6u]; let m = textureSampleLevel(isM, ornI, vec2f(q.x, q.y / DM), 0.0).x * isK[0].x; let no = (i / 2u) % 3u; let pay = select(0.0, 0.09, q.w * q.z * q.z > 1.2); /* 4 mm³'ten küçük damla sıçramaz */ if (no == 0u) { q.w *= 1.0 - 2.0 * pay; } else { let h = fract(sin(vec2f(dot(q.xyz, vec3f(913.7, 71.3, 37.1)) + 3.1 * f32(no)) + vec2f(0.0, 1.9)) * 43758.55); let u = (2.0 + 2.2 * h.x) * q.z * vec2f(cos(TAM * h.y), sin(TAM * h.y)); let r = max(0.4 * q.z, 0.9 * max(m, DM / f32(IH) * isK[0].x)); q.w *= pay * q.z * q.z / (r * r); q.z = r; q.x = fract(q.x + u.x / (m * f32(IW)) + 1.0); q.y = clamp(q.y + u.y, 0.0, DM); }
  if ((i & 1u) == 1u) { q.x += select(-1.0, 1.0, q.x < 0.5); } if (q.w <= 0.0) { return Ser(vec4f(-2.0, -2.0, 0.0, 1.0), q, m); }
  let c = vec2f(f32(k == 1u || k == 2u || k == 4u), f32(k == 2u || k == 4u || k == 5u)) * 2.0 - 1.0; let u = vec2f(q.x, q.y / DM) + c * 2.8 * q.z / vec2f(m * f32(IW), DM * isK[0].x); return Ser(vec4f(2.0 * u.x - 1.0, 1.0 - 2.0 * u.y, 0.0, 1.0), q, m);
}
/** Üst ve alt kenardan taşan pay geri katlanır: hacim korunur. */
@fragment fn fs(v: Ser) -> @location(0) vec4f {
  let dx = (v.y.x / f32(IW) - v.q.x) * f32(IW) * v.m / v.q.z; let y = v.y.y * DM / f32(IH); let s = isK[0].x / v.q.z; let a = (y - v.q.y) * s; let b = (y + v.q.y) * s; let c = (2.0 * DM - y - v.q.y) * s; let yer = textureSampleLevel(isM, ornI, vec2f(v.y.x / f32(IW), v.y.y / f32(IH)), 0.0).x * isK[0].x;
  return vec4f(vec2f(v.q.w * exp(-dx * dx) * (exp(-a * a) + exp(-b * b) + exp(-c * c)) * v.m / yer), 0.0, 1.0); // su, taze su
}
//=== topla
@bag var<uniform> isK: array<vec4f, 1>;
@bag var<storage, read_write> isS: array<atomic<u32>>;
@bag var isG: texture_2d<f32>;
@bag var isM: texture_2d<f32>;
@bag var ornI: sampler;
@compute @workgroup_size(8, 8) fn topla(@builtin(global_invocation_id) id: vec3u) {
  let o = vec2i(id.xy) * 8; if (o.x >= IW || o.y >= IH) { return; } var t = 0.0; var en = 0.0;
  for (var y = 0; y < 8; y++) { for (var x = 0; x < 8; x++) { let p = o + vec2i(x, y); let w = textureLoad(isG, p, 0).x; if (w > 0.0) { t += w * textureSampleLevel(isM, ornI, (vec2f(p) + 0.5) / vec2f(f32(IW), f32(IH)), 0.0).x; en = max(en, w); } } }
  if (t > 0.0) { atomicAdd(&isS[1], u32(t * isK[0].x * isK[0].x * DM / f32(IH) * 1000.0 + 0.5)); atomicMax(&isS[2], u32(min(en, 4000.0) * 1e6)); }
}
