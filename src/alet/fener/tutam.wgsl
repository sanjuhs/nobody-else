// SAÇ, FENER HARİTASINDA: beş telden biri, beş telin eninde şerit; kökün ilk üçte biri çizilmez (tel kendi dibini karartmasın). Tel kurgusu kil.wgsl `donustur` ile aynı.
struct Fener { yer: vec3f, acik: f32, yon: vec3f, guc: f32, renk: vec3f, uzak: f32, vp: mat4x4f }
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
struct Tel { ucgen: u32, agirlik: u32, yon: u32, aci: u32, boy: u32, egri: u32, pigment: u32, tur: u32, ilk: u32, alan: u32, sira: u32, kume: u32 }
@bag var<uniform> fenerU: Fener;
@bag var<storage, read> kose: array<Kose>;
@bag var<storage, read> kilTel: array<Tel>;
@bag var<storage, read> kilUcgen: array<u32>;
/** tel sayısı, kaç telden biri */
@bag var<uniform> tutam: vec4u;
@vertex fn vs(@builtin(vertex_index) v: u32, @builtin(instance_index) o: u32) -> @builtin(position) vec4f {
  let q = kilTel[min(o * tutam.y, tutam.x - 1u)]; let BR = unpack2x16float(q.boy); if ((q.tur & 255u) != 0u || BR.y <= 0.0 || BR.x < 5.0) { return vec4f(0.0, 0.0, 2.0, 1.0); }
  let A = kose[kilUcgen[3u * q.ucgen]]; let B = kose[kilUcgen[3u * q.ucgen + 1u]]; let C = kose[kilUcgen[3u * q.ucgen + 2u]]; let b = unpack2x16unorm(q.agirlik); let e1 = B.p - A.p; let e2 = C.p - A.p; let N = normalize((1.0 - b.x - b.y) * A.n + b.x * B.n + b.y * C.n);
  let y = unpack2x16snorm(q.yon); var h = y.x * e1 + y.y * e2; h = normalize(h - dot(h, N) * N); let ac = unpack2x16float(q.aci); let kok = A.p + b.x * e1 + b.y * e2 + N * ac.y * 1e-3; let E = unpack2x16float(q.egri);
  let te = ac.x; let T0 = cos(te) * h + sin(te) * N; let KK = E.x * (cos(te) * N - sin(te) * h) + E.y * cross(N, h); let k = max(length(KK), 1e-3); let U = KK / k;
  let j = v % 6u; let t = mix(0.33, 1.0, f32(v / 6u + select(0u, 1u, j == 1u || j == 3u || j == 5u)) / 4.0); let yan = select(-1.0, 1.0, j == 2u || j == 4u || j == 5u); let s = BR.x * 1e-3 * t; let P = kok + sin(k * s) / k * T0 + (1.0 - cos(k * s)) / k * U; let T = cos(k * s) * T0 + sin(k * s) * U;
  return fenerU.vp * vec4f(P + yan * f32(tutam.y) * BR.y * 1e-6 * normalize(cross(T, P - fenerU.yer)), 1.0);
}
