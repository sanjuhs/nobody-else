// Bir kez, açılışta: düğümler (yönlü Poisson diski) → Gabriel kenarları → hücre kaydı.
struct U { n: u32, c: f32, tohum: u32, bos: u32, faz: vec2u, deneme: u32, sira: u32 }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var P: texture_2d_array<f32>;
@group(0) @binding(2) var orn: sampler;
@group(0) @binding(3) var<storage, read_write> D: array<u32>;
@group(0) @binding(4) var<storage, read_write> K: array<vec2u>;
@group(0) @binding(5) var<storage, read_write> H: array<vec4u>;
@group(0) @binding(6) var<storage, read_write> S: array<atomic<u32>, 16>;
fn dug(h: vec2i) -> u32 { if (any(h < vec2i(0)) || any(h >= vec2i(i32(u.n)))) { return 0u; } return D[u32(h.y) * u.n + u32(h.x)]; }
fn karoda(h: vec2u) -> u32 { return D[u.n * u.n + (h.y / KARO) * ((u.n + KARO - 1u) / KARO) + h.x / KARO]; }
fn harita(p: vec2f, k: i32) -> vec4f { return textureSampleLevel(P, orn, p / (f32(u.n) * u.c), k, 0.0); }
// Yönlü uzaklığın karesi: yön boyunca √a kat uzak görür.
fn uz2(d: vec2f, yn: vec2f, a: f32) -> f32 { let x = dot(d, yn); let y = d.x * yn.y - d.y * yn.x; return x * x / a + y * y * a; }

@compute @workgroup_size(8, 8) fn serp(@builtin(global_invocation_id) g: vec3u) {
  let hu = g.xy * 4u + u.faz; if (any(hu >= vec2u(u.n))) { return; } let h = vec2i(hu); let i = hu.y * u.n + hu.x; if (D[i] != 0u) { return; }
  if (harita((vec2f(h) + 0.5) * u.c, 4).w < -0.5) { return; } // ada dışı
  let r = kar(h, u.tohum ^ (u.deneme * 977u + 1u)); if (r.z > array<f32, 3>(0.12, 0.25, 0.5)[min(u.deneme, 2u)] && u.deneme < 3u) { return; } // ilk turlarda seyrek: yoksa ilk faz hücrelerin hepsini kapar, 4 hücrelik ızgara ağa işler
  let q = clamp(vec2u(r.xy * 256.0), vec2u(1u), vec2u(255u)); let p = (vec2f(h) + vec2f(q) / 256.0) * u.c;
  let m0 = harita(p, 0); let m1 = harita(p, 1); let yn = yonu(m0.xy); let L = m1.x; let rr = 0.78 * L; let A = harita(p, 4);
  for (var y = -4; y <= 4; y++) { for (var x = -4; x <= 4; x++) { let k = dug(h + vec2i(x, y)); if (k != 0u && uz2(olc(A.xyz, (vec2f(h + vec2i(x, y)) + dugYer(k)) * u.c - p), yn, m0.z) < rr * rr) { return; } } }
  D[i] = q.x | (q.y << 8u);
}
// görülen gözenek = çevresinde karması en büyük düğüm (Matérn II; yoğunluk ≈ 1/(πR²)). Yarıçap komşudan komşuya 0,4–1,6 kat oynar ve deri çizgisi boyunca kısalır: aralık eşit değil, dizi gerginliği izler. Kalan ağızlar küçük.
@compute @workgroup_size(8, 8) fn goz(@builtin(global_invocation_id) g: vec3u) {
  if (any(g.xy >= vec2u(u.n))) { return; } let h = vec2i(g.xy); let i = g.y * u.n + g.x; let k = D[i]; K[i] = vec2u(k, 0u); if (k == 0u || (k >> 16u) != 0u) { return; } // çapı baştan belli düğüm = kıl kökü
  let p = (vec2f(h) + dugYer(k)) * u.c; let m1 = harita(p, 1); let m3 = harita(p, 3); let L = m1.x; let A = harita(p, 4).xyz; let s = kar(h, u.tohum ^ 0xa1u); let s2 = kar(h, u.tohum ^ 0xa2u);
  let ist = m3.x / 100.0 * clamp(1.0 + 1.1 * gur(p / 6.0, u.tohum ^ 0xb1u).x + 0.7 * gur(p / 2.7, u.tohum ^ 0xb2u).x, 0.35, 1.8); /* yer yer sık, yer yer seyrek */ let R = min(1.45, 1.0 / sqrt(PI * max(ist, 0.01))); let yg = yonu(harita(p, 0).xy); let W0 = min(11, i32(ceil(1.5 * R / u.c))); var iri = s.y < ist * PI * R * R;
  if (iri) { for (var y = -W0; y <= W0 && iri; y++) { for (var x = -W0; x <= W0; x++) { let hh = h + vec2i(x, y); let kk = dug(hh); if (kk == 0u || (x == 0 && y == 0) ) { continue; } let rk = kar(hh, u.tohum ^ 0xa4u).x; let Rk = R * (0.5 + 1.0 * rk); if (uz2(olc(A, (vec2f(hh) + dugYer(kk)) * u.c - p), yg, 1.5) > Rk * Rk) { continue; } if (kar(hh, u.tohum ^ 0xa3u).x > kar(h, u.tohum ^ 0xa3u).x) { iri = false; break; } } } }
  var cap = 0.0; if (iri) { cap = clamp(m3.y * exp(0.53 * clamp(normalR(s2.yz), -2.2, 1.7) + 0.5 * gur(p / 5.0, u.tohum ^ 0xb3u).x - 0.07), 0.085, 0.66); } else if (s.x < (m1.z - m3.x) * L * L / 115.0) { cap = 0.05 + 0.07 * s2.x; }
  let der = select(0.0, pow(cap / max(m3.y, 0.05), 0.8) * m3.z * (0.75 + 0.5 * s.z), cap > 0.0); K[i].x = k | (min(255u, u32(cap / 0.004 + 0.5)) << 16u) | (min(255u, u32(der / 0.002 + 0.5)) << 24u);
}
@group(0) @binding(7) var<storage, read_write> G: array<u32>; // görülen gözeneklerin hücre numaraları: harita.wgsl her birine bir dörtgen çizer
@compute @workgroup_size(8, 8) fn gozyaz(@builtin(global_invocation_id) g: vec3u) { if (all(g.xy < vec2u(u.n))) { let i = g.y * u.n + g.x; let k = K[i].x; D[i] = k; if (dugCap(k) > 0.0) { let s = atomicAdd(&S[2], 1u); if (s < arrayLength(&G)) { G[s] = i; } } } }

const W = 6; const YOK = 255u;
// A–B kenarı: AB çaplı (yönlü) daire boşsa. Boşluk koşulu: ⟨A-C, B-C⟩ < 0 olan C yok. Ölçü kenarın ORTASINDAN okunur: iki uç aynı kararı verir.
@compute @workgroup_size(8, 8) fn gabriel(@builtin(global_invocation_id) g0: vec3u) { let g = vec3u(g0.xy + u.faz, 0u); // faz: bandın başı (deri.ts)
  if (any(g.xy >= vec2u(u.n))) { return; } let h = vec2i(g.xy); let i = g.y * u.n + g.x; K[i] = vec2u(0xffffffffu); let k = D[i]; if (k == 0u) { return; }
  let e4 = vec2u(min(h + 5, vec2i(i32(u.n) - 1))); let e0 = vec2u(max(h - 5, vec2i(0))); if ((karoda(e0) | karoda(e4) | karoda(vec2u(e0.x, e4.y)) | karoda(vec2u(e4.x, e0.y))) == 0u) { return; }
  let p = (vec2f(h) + dugYer(k)) * u.c; let A = harita(p, 4).xyz;
  var q: array<vec2f, 72>; var o: array<u32, 72>; var n = 0u;
  for (var y = -W; y <= W; y++) { for (var x = -W; x <= W; x++) { let kk = dug(h + vec2i(x, y)); if (kk != 0u && (x != 0 || y != 0) && n < 72u) { let d = olc(A, (vec2f(h + vec2i(x, y)) + dugYer(kk)) * u.c - p); q[n] = d; o[n] = u32((y + W) * 13 + x + W); n++; } } }
  let Ai = olcTers(A); var s = 0u; var ks = vec2u(0xffffffffu);
  for (var a = 0u; a < n; a++) { let b = q[a]; var bos = true; let m0 = harita(p + 0.5 * olc(Ai, b), 0); let yn = yonu(m0.xy); let ka = 1.0 / m0.z; let kb = m0.z; for (var c = 0u; c < n; c++) { let e = q[c]; let f = e - b; if (c != a && dot(e, yn) * dot(f, yn) * ka + (e.x * yn.y - e.y * yn.x) * (f.x * yn.y - f.y * yn.x) * kb < 0.0) { bos = false; break; } }
    if (bos && s < 8u) { let w = s / 4u; let b8 = (s % 4u) * 8u; ks[w] = (ks[w] & ~(255u << b8)) | (o[a] << b8); s++; } }
  K[i] = ks; atomicAdd(&S[0], 1u); atomicAdd(&S[1], s);
}

// Orta noktası 0, yarı kenarı r olan kareden a–b parçasına en kısa uzaklık.
fn kareUzak(a: vec2f, b: vec2f, r: f32) -> f32 {
  let d = b - a; let di = 1.0 / select(d, vec2f(1e-6), abs(d) < vec2f(1e-6)); let t1 = (vec2f(-r) - a) * di; let t2 = (vec2f(r) - a) * di; if (max(max(min(t1.x, t2.x), min(t1.y, t2.y)), 0.0) <= min(min(max(t1.x, t2.x), max(t1.y, t2.y)), 1.0)) { return 0.0; }
  var m = min(length(max(abs(a) - r, vec2f(0.0))), length(max(abs(b) - r, vec2f(0.0)))); for (var i = 0; i < 4; i++) { let k = vec2f(select(-r, r, (i & 1) == 1), select(-r, r, i > 1)); m = min(m, distance(k, a + clamp(dot(k - a, d) / dot(d, d), 0.0, 1.0) * d)); } return m;
}
// Hücre kaydı 16 B: 7 kenar × 14 bit (A: ±4 hücre, B - A: ±6 hücre) + 4 gözenek × 7 bit (±5 hücre).
@compute @workgroup_size(8, 8) fn hucre(@builtin(global_invocation_id) g0: vec3u) { let g = vec3u(g0.xy + u.faz, 0u);
  if (any(g.xy >= vec2u(u.n))) { return; } let sf = karoda(g.xy); if (sf == 0u) { return; } let h = vec2i(g.xy); let o = (vec2f(h) + 0.5) * u.c; let A = harita(o, 4).xyz; let m0 = harita(o, 0); let m1 = harita(o, 1); let yn = yonu(m0.xy); let L = m1.x;
  let oy = olukYon(o, u.tohum); var kk: array<u32, 7>; var ke: array<f32, 7>; for (var i = 0u; i < 7u; i++) { kk[i] = 16383u; ke[i] = 0.0; } var dusen = 0.0;
  for (var y = -4; y <= 4; y++) { for (var x = -4; x <= 4; x++) {
    let ha = h + vec2i(x, y); let a = dug(ha); if (a == 0u) { continue; } let pa = (vec2f(ha) + dugYer(a)) * u.c; let ks = K[u32(ha.y) * u.n + u32(ha.x)]; let da = distance(pa, o);
    for (var e = 0u; e < 8u; e++) { let c = (ks[e / 4u] >> ((e % 4u) * 8u)) & 255u; if (c == YOK) { break; } let db = vec2i(i32(c % 13u) - W, i32(c / 13u) - W); let hb = ha + db; let pb = (vec2f(hb) + dugYer(dug(hb))) * u.c; let dd = distance(pb, o);
      if (dd < da || (dd == da && (hb.y < ha.y || (hb.y == ha.y && hb.x < ha.x)))) { continue; }
      let ab = pb - pa; let uzk = kareUzak(pa - o, pb - o, 0.5 * u.c); let der = kenarCarpan(ha, hb, u.tohum) * olukCarpan(ab, oy) * yonCarpan(olc(A, ab), yn, m0.z);
      var et = der * (0.65 * exp(-0.5 * pow(uzk / (0.045 * L), 2.0)) + 0.35 * exp(-0.5 * pow(uzk / (0.12 * L), 2.0))); if (et < 0.01) { continue; }
      var kod = u32((y + 4) * 9 + x + 4) * 169u + c; for (var i = 0u; i < 7u; i++) { if (et > ke[i]) { let te = ke[i]; let tk = kk[i]; ke[i] = et; kk[i] = kod; et = te; kod = tk; } } dusen = max(dusen, et); }
  } }
  var gk: array<u32, 4>; var ge: array<f32, 4>; for (var i = 0u; i < 4u; i++) { gk[i] = 127u; ge[i] = 0.0; } var gd = 0.0; let uzama = m0.w;
  for (var y = -5; y <= 5; y++) { for (var x = -5; x <= 5; x++) { let ha = h + vec2i(x, y); let a = dug(ha); let cap = dugCap(a); if (cap == 0.0) { continue; }
    let v = (vec2f(ha) + dugYer(a)) * u.c; let sk = gozSekil(ha, uzama, yn, u.tohum); let uzk = max(0.0, length(olc(A, o - v)) - 0.62 * u.c * max(A.x, A.z)); if (uzk > 3.4 * cap / 2.6 * sqrt(sk.z)) { continue; }
    var et = cap; var kod = u32((y + 5) * 11 + x + 5); for (var i = 0u; i < 4u; i++) { if (et > ge[i]) { let te = ge[i]; let tk = gk[i]; ge[i] = et; gk[i] = kod; et = te; kod = tk; } } gd = max(gd, et); } }
  atomicAdd(&S[3], 1u); if (dusen > 0.2) { atomicAdd(&S[4], 1u); } if (gd > 0.0) { atomicAdd(&S[5], 1u); } if (kk[6] != 16383u) { atomicAdd(&S[6], 1u); }
  let e2 = gk[2] | (gk[3] << 7u); H[(sf - 1u) * KARO * KARO + (g.y % KARO) * KARO + g.x % KARO] = vec4u(kk[0] | (kk[1] << 14u) | ((e2 & 15u) << 28u), kk[2] | (kk[3] << 14u) | (((e2 >> 4u) & 15u) << 28u), kk[4] | (kk[5] << 14u) | (((e2 >> 8u) & 15u) << 28u), kk[6] | (gk[0] << 14u) | (gk[1] << 21u) | (((e2 >> 12u) & 15u) << 28u));
}
