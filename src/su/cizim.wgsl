//# kayit
// TANE → ELİPSOİT (Yu & Turk 2013): komşuluğun eş değişintisinden eksenler; ince tabakada yassı, tek damlada küre.
struct Kay { c: vec3f, tur: f32, a: vec3f, vx: f32, b: vec3f, vy: f32, n: vec3f, vz: f32 }
struct CizT { gecik: f32, d0: f32, h: f32, n: u32, /** x: tepeden dökülüyor, y: deklanşör, sn (ağır çekimde kısalır: öbek yüzey kalır) */ dok: vec4f }
@bag var<uniform> C: CizT;
@bag var<storage, read> konumA: array<vec4f>; @bag var<storage, read> hizA: array<vec4f>; @bag var<storage, read> ekA: array<vec4u>;
@bag var<storage, read> komsuS: array<u32>;
@bag var<storage, read> sayac: array<u32>;
@bag var<storage, read_write> kay: array<Kay>; @bag var bolgeT: texture_2d<f32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= C.n) { return; } if (i >= sayac[0] || konumA[i].w <= 0.0) { kay[i].tur = 0.0; return; } let K = konumA[i]; let P = K.xyz; let v = hizA[i].xyz; var degen = false; var deride = false; { let E = ekA[i]; deride = bitcast<f32>(E.y) > 0.0 && hizA[i].w < 0.5 && (E.w >> 30u) == 1u; if (bitcast<f32>(E.y) > 0.0 && hizA[i].w < 0.5 && (E.w >> 30u) == 1u) { let B = textureLoad(bolgeT, vec2i(unpack2x16unorm(E.z) * 512.0), 0); let yr = u32(B.r * 255.0 + 0.5); let hz = length(v); if (yr == 20u || yr == 21u || (hz < 0.9 && (yr == 22u || (yr == 17u && B.g > 0.3 && C.dok.x <= 0.0)))) { kay[i].tur = 0.0; return; } degen = hz < 0.6; } } /* ağzın içindeki, saça ya da kumaşa oturmuş tane çizilmez: uzaktan ak kırıntı oluyordu */ let ih = 1.0 / C.h; var m = P; var ws = 1.0; var n = 0u;
  for (var k = 0u; k < komsuS[i]; k++) { let q = konumA[kom(i, k)]; if (q.w <= 0.0) { continue; } let t = length(q.xyz - P) * ih; if (t >= 1.0) { continue; } let w = q.w * (1.0 - t * t * t); m += w * q.xyz; ws += w; n++; } m /= ws;
  var xx = 0.0; var yy = 0.0; var zz = 0.0; var xy = 0.0; var xz = 0.0; var yz = 0.0; { let d = P - m; xx = d.x * d.x; yy = d.y * d.y; zz = d.z * d.z; xy = d.x * d.y; xz = d.x * d.z; yz = d.y * d.z; }
  for (var k = 0u; k < komsuS[i]; k++) { let q = konumA[kom(i, k)]; if (q.w <= 0.0) { continue; } let t = length(q.xyz - P) * ih; if (t >= 1.0) { continue; } let w = q.w * (1.0 - t * t * t); let d = q.xyz - m; xx += w * d.x * d.x; yy += w * d.y * d.y; zz += w * d.z * d.z; xy += w * d.x * d.y; xz += w * d.x * d.z; yz += w * d.y * d.z; }
  let s = 1.0 / ws; var A = mat3x3f(vec3f(xx, xy, xz) * s, vec3f(xy, yy, yz) * s, vec3f(xz, yz, zz) * s); var Q = mat3x3f(1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0);
  let kr = 0.62 * C.d0 * pow(K.w, 0.3333); var o: Kay; let geri = v * C.gecik; o.tur = select(1.0, 2.0, hizA[i].w > 0.5); o.vx = v.x; o.vy = v.y; o.vz = v.z;
  if ((n < 9u || (n < 20u && !deride && length(v) * min(C.dok.y, 1.1e-3) > 1.1e-3)) && o.tur < 1.5) { let kim = f32((ekA[i].w * 2246822519u) >> 20u) / 4096.0; /* deriden kayan tane tabakanın parçasıdır: iz olmaz. İzde ondalık: komşu sayısı + tohum (iz) */ o.tur = select(1.4 + 0.002 * (f32(min(n, 19u)) + 0.98 * kim), select(1.5 + 0.04 * kim, 1.0, C.dok.x > 0.0 && n > 3u), deride); } // tek damla, küçük öbek (hızlıysa 19 komşuya dek: ip ve öbek de kendi izleriyle çizilir): süzgeç dar kalır, küre yassılmaz
  if (degen && n < 9u) { o.tur = 3.0 + 0.9 * f32((ekA[i].w * 2246822519u) >> 20u) / 4096.0; } if (n < 5u) { let u = f32((ekA[i].w * 2654435761u) >> 16u) / 65536.0; let r = kr * mix(1.05, mix(0.4, 1.15, u * u), saturate((3.0 - f32(n)) / 2.0) * step(K.w, 2.0)); /* çeneden kopan damla (ağır tane) hacmiyle çizilir */ o.c = mix(P, m, 0.4 * f32(n) / 5.0) - geri; o.a = vec3f(r, 0.0, 0.0); o.b = vec3f(0.0, r, 0.0); o.n = vec3f(0.0, 0.0, r); kay[i] = o; return; }
  for (var g = 0; g < 4; g++) { for (var e = 0; e < 3; e++) { let p = select(0, 1, e == 2); let q = select(1, 2, e > 0); let apq = A[p][q]; if (abs(apq) < 1e-14) { continue; } let th = 0.5 * (A[q][q] - A[p][p]) / apq; let t = select(-1.0, 1.0, th >= 0.0) / (abs(th) + sqrt(1.0 + th * th)); let c = 1.0 / sqrt(1.0 + t * t); let sn = t * c;
    var J = mat3x3f(1.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 1.0); J[p][p] = c; J[q][q] = c; J[q][p] = sn; J[p][q] = -sn; A = transpose(J) * A * J; Q = Q * J; } }
  let az = 0.42 * C.d0; let lam = clamp(1.28 * sqrt(max(vec3f(A[0][0], A[1][1], A[2][2]), vec3f(0.0))), vec3f(az), vec3f(1.5 * C.d0)) * mix(0.75, 1.0, saturate((f32(n) - 4.0) / 8.0));
  o.c = mix(P, m, 0.85) - geri; o.a = Q[0] * lam.x; o.b = Q[1] * lam.y; o.n = Q[2] * lam.z; kay[i] = o;
}

//# damla
// ELİPSOİT ÇİZİMİ: ön (yakın) ve arka (uzak) yüzün doğrusal derinliği. Baş önündeyse çizilmez.
struct Kay { c: vec3f, tur: f32, a: vec3f, vx: f32, b: vec3f, vy: f32, n: vec3f, vz: f32 }
@bag var<storage, read> kay: array<Kay>;
@bag var derinlikH: texture_depth_2d;
/** `kay`da başlangıç, uydu sırası */ @bag var<uniform> J: vec4u; /** su dokusu, sahne dokusu boyu */ @bag var<uniform> E: vec4f;
/** Çarpma tülü: hızlı kopuk tanenin yanında iki ince damlacık (0,2–0,5 mm; görüntü payı, hacme girmez). J.y > 0: uydu. */
fn tane(i: u32) -> Kay { var K = kay[J.x + i]; let m = J.y; if (m == 0u) { return K; } let hz = length(vec3f(K.vx, K.vy, K.vz)); if (K.tur < 1.39 || K.tur > 1.418 || hz < 0.7) { K.tur = 0.0; return K; }
  let t = fract((K.tur - 1.4) * 25.0 + 0.381966 * f32(m)); let h = fract(vec4f(t * 97.13, t * 53.71, t * 151.37, t * 211.9)); let y = 2.0 * h.xyz - 1.0; K.c += y * (0.003 + 0.028 * h.w * h.w); let s = mix(0.16, 0.45, h.x * h.y) * smoothstep(0.7, 1.6, hz) * 0.00075 / max(length(K.a), 1e-5) * 1.4; K.a *= s; K.b *= s; K.n *= s; return K; }
struct Ara { @builtin(position) y: vec4f, @location(0) p: vec3f, @location(1) @interpolate(flat) i: u32 }
@vertex fn vs(@builtin(vertex_index) k: u32, @builtin(instance_index) i: u32) -> Ara {
  let K = tane(i); if (K.tur < 0.5 /*IZ*/) { return Ara(vec4f(0.0, 0.0, 2.0, 1.0), vec3f(0.0), i); } let ex = length(vec3f(dot(K.a, S.sag), dot(K.b, S.sag), dot(K.n, S.sag))) * select(1.06, 1.3, K.tur > 2.5); let ey = length(vec3f(dot(K.a, S.ust), dot(K.b, S.ust), dot(K.n, S.ust))) * select(1.06, 1.3, K.tur > 2.5);
  let P = K.c + S.sag * ex * (f32(k & 1u) * 2.0 - 1.0) + S.ust * ey * (f32(k >> 1u) * 2.0 - 1.0); return Ara(S.vp * vec4f(P, 1.0), P, i);
}
struct Cik { @location(0) z: vec4f, /** hız ±9 m/sn, sınıf (0 kütle, 1 tek damla, 2 deriye değip yavaşlamış tane; derideki damlayı `duz` çizer) */ @location(1) h: vec4f, @builtin(frag_depth) d: f32 }
struct Cik1 { @location(0) z: vec4f, @builtin(frag_depth) d: f32 }
/** Asılı damlanın yarıçapı (deri ucu −1, sarkan uç 1); p: boynun incelmesi 0–1. */ fn armut(z: f32, p: f32) -> f32 { let u = smoothstep(0.35, -0.95, z); return 1.0 - (0.26 + 0.46 * p) * u * u; }
/** Işının birim küredeki yeri (xyz) ve boyu (w; −9: değmiyor). */
fn isabet(K: Kay, vp: vec3f, d: vec3f, arka: bool) -> vec4f { let o = vp - 0.01 * d - K.c; let ia = K.a / dot(K.a, K.a); let ib = K.b / dot(K.b, K.b); let ic = K.n / dot(K.n, K.n); let O = vec3f(dot(o, ia), dot(o, ib), dot(o, ic)); let D = vec3f(dot(d, ia), dot(d, ib), dot(d, ic)); let a = dot(D, D); let b = dot(O, D); var R = 1.0;
  if (K.tur > 2.95 && K.tur < 3.95) { let y = O - D * b / a; let f = atan2(y.y, y.x); let s = fract(K.tur) * 40.0; R += 0.055 * sin(2.0 * f + s) + 0.035 * sin(3.0 * f + 2.3 * s) + 0.012 * sin(5.0 * f + 3.7 * s); } // deride duran damlanın kenarı: gözenek ve çizgi çevreyi eğri büğrü tutar
  var q = b * b - a * (dot(O, O) - R * R); if (q < 0.0) { return vec4f(-9.0); } var t = (-b + select(-sqrt(q), sqrt(q), arka)) / a;
  if (K.tur > 3.95) { for (var k = 0; k < 3; k++) { let r = armut(O.z + D.z * t, K.tur - 4.0); q = b * b - a * (dot(O, O) - r * r); if (q < 0.0) { return vec4f(-9.0); } t = (-b + select(-sqrt(q), sqrt(q), arka)) / a; } } /* asılı damla: deriye yakın ucu incelir */
  return vec4f(O + D * t, t); }
fn kesis(v: Ara, arka: bool) -> f32 { let d = normalize(v.p - S.goz); let q = isabet(tane(v.i), v.p, d, arka); if (q.w < -8.0) { return -1.0; } return dot(v.p + (q.w - 0.01) * d - S.goz, S.ileri); }
/** Damlanın yüzü: elipsoidin eğimi; asılıda armudun daralışı. Yassı damlanın kenarı gerçekte 65° ile iner, elipsoitte son %3'e sıkışır: eğim açılır. Derenin parçası boyuna da hafif kavislidir: parıltı boydan boya ak çizgi değil, kırıklı ince hat olur. */
fn damlaN(K: Kay, h: vec3f) -> vec3f { var y = h; if (K.tur > 3.95) { let p = K.tur - 4.0; y.z -= armut(h.z, p) * (armut(h.z + 0.02, p) - armut(h.z - 0.02, p)) * 25.0; } else if (K.tur > 2.95) { y.z *= 0.75; } else if (K.tur > 2.5) { y.x *= 0.3; y.z *= 0.52; } /* derenin parçaları uç uca tek şerit okunur; iki yamacı enin dörtte birini tutar */ else { y.x *= 0.85; y.z *= 0.72; } return normalize(K.a / dot(K.a, K.a) * y.x + K.b / dot(K.b, K.b) * y.y + K.n / dot(K.n, K.n) * y.z); }
fn sahneV(v: Ara) -> f32 { let q = vec2i(v.y.xy * E.zw / E.xy); return 0.05 / max(textureLoad(derinlikH, q, 0), 1e-6); }
@fragment fn arkaFs(v: Ara) -> Cik1 { let u = kesis(v, true); if (u < 0.06) { discard; } let z = sahneV(v); if (kesis(v, false) > z) { discard; } return Cik1(vec4f(min(u, z + 0.004)), 0.05 / u); }

//# on
@bag var arkaR: texture_2d<f32>; @bag var ornC: sampler;
@fragment fn onFs(v: Ara) -> Cik { let u = kesis(v, false); if (u < 0.06 || u > sahneV(v)) { discard; } let K = tane(v.i); let sn = select(select(0.0, 1.0, K.tur > 1.2 && K.tur < 1.7), 2.0, K.tur > 2.5);
  if (sn > 1.5) { /* damla: hız yerine çözümsel yüz (sekizyüzlü) ve piksele yayılmış parıltı. Komşu pikselden türetilen yüz 2–6 piksellik damlada rastgeleydi, ışık kutusunu yakalayan piksel bütün damlayı ağartıyordu */
    let d = normalize(v.p - S.goz); let uv = v.y.xy / E.xy; let N0 = damlaN(K, isabet(K, v.p, d, false).xyz); let N = ufalt(K, N0, derininki(uv, E.xy, N0), length(K.b) / (2.0 * u * S.tan / E.w)); let m = N / (abs(N.x) + abs(N.y) + abs(N.z)); let s = select(vec2f(-1.0), vec2f(1.0), m.xy >= vec2f(0.0)); let y = select(m.xy, (1.0 - abs(m.yx)) * s, m.z < 0.0); let p = dot(parilti(K, v.p, 2.0 * u * S.tan / E.y, altTen(uv)), vec3f(0.2126, 0.7152, 0.0722)); return Cik(vec4f(u), vec4f(y * 0.5 + 0.5, p / (p + S.isik[0].L.g * 0.1), sn / 3.0), 0.05 / u); }
  return Cik(vec4f(u), vec4f(vec3f(K.vx, K.vy, K.vz) / 18.0 + 0.5, sn / 3.0), 0.05 / u); }

//# sec
// Süzgeç yalnız su olan 16 piksellik karolarda çalışır: dolu karoların listesi + dolaylı çağrı sayısı.
@bag var zO: texture_2d<f32>; @bag var zA: texture_2d<f32>; @bag var<storage, read_write> karoN: array<atomic<u32>>; @bag var<storage, read_write> karoY: array<u32>;
var<workgroup> dolu: atomic<u32>;
@compute @workgroup_size(16, 16) fn cs(@builtin(global_invocation_id) id: vec3u, @builtin(workgroup_id) g: vec3u, @builtin(local_invocation_index) l: u32) {
  if (all(id.xy < textureDimensions(zO)) && (textureLoad(zO, id.xy, 0).r > 0.0 || textureLoad(zA, id.xy, 0).r > 0.0)) { atomicOr(&dolu, 1u); } workgroupBarrier(); if (l == 0u && atomicLoad(&dolu) != 0u) { karoY[atomicAdd(&karoN[0], 1u)] = g.x | (g.y << 16u); }
}
//# suz
// DAR ARALIK SÜZGECİ (Truong & Yuksel 2018), ayrık iki geçiş: çok yakındaki komşu sayılmaz, çok uzaktaki kelepçelenir; siluet keskin kalır.
@bag var gir: texture_2d<f32>; @bag var hizT: texture_2d<f32>; @bag var yaz: texture_storage_2d<r32float, write>;
@bag var<uniform> yon: vec4f; // yön, dünya yarıçapı, aralık
@bag var<storage, read> karoL: array<u32>;
@compute @workgroup_size(16, 16) fn cs(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_id) li: vec3u) {
  let b = vec2i(textureDimensions(yaz)); let kr = karoL[wg.x]; let p = vec2i(vec2u(kr & 0xffffu, kr >> 16u) * 16u + li.xy); if (any(p >= b)) { return; } let z = textureLoad(gir, p, 0).r; if (z <= 0.0) { textureStore(yaz, p, vec4f(0.0)); return; }
  let tur = textureLoad(hizT, p, 0).w; let R = clamp(select(select(yon.z, 4.5e-4, tur > 0.2), select(3e-4, 1.1e-3, tur > 0.8), tur > 0.5) / (z * S.tan * 2.0) * f32(b.y), 1.0, 14.0); let n = i32(ceil(R)); let y = vec2i(yon.xy); var t = z; var w = 1.0; let D = yon.w; var alt = D; var ust = D;
  for (var k = 1; k <= n; k++) { let g = exp(-2.2 * f32(k * k) / (R * R)); let A = textureLoad(gir, clamp(p + k * y, vec2i(0), b - 1), 0).r; let B = textureLoad(gir, clamp(p - k * y, vec2i(0), b - 1), 0).r;
    let a1 = A > 0.0 && A > z - alt; let b1 = B > 0.0 && B > z - alt; if (a1 && b1) { let a2 = min(A, z + D * 0.5); let b2 = min(B, z + D * 0.5); if (A < z + ust && B < z + ust) { t += g * (A + B); w += 2.0 * g; alt = max(alt, z - min(A, B) + D); ust = max(ust, max(A, B) - z + D); } else { t += g * (a2 + b2); w += 2.0 * g; } } }
  textureStore(yaz, p, vec4f(t / w));
}

//# paket
// Ekran hızı tek r32f'ye: iki kez 12 bit, 1/16 piksel; 0: su yok. Tam sayı, kayıpsız.
fn hzPaket(h: vec2f) -> f32 { let q = floor(clamp(h, vec2f(-127.5), vec2f(127.5)) * 16.0 + 2048.5); return q.x + 4096.0 * q.y; }
fn hzAc(f: f32) -> vec3f { if (f <= 0.0) { return vec3f(0.0); } let y = floor(f / 4096.0); return vec3f((f - 4096.0 * y - 2048.0) / 16.0, (y - 2048.0) / 16.0, 1.0); }

//# goren
// Sudan / camdan geçen ışının gördükleri.
fn bak(n: vec2f) -> vec3f { return S.ileri + S.tan * (n.x * S.oran * S.sag + n.y * S.ust); }
fn yerP(p: vec2i, b: vec2f, z: f32) -> vec3f { let q = (vec2f(p) + 0.5) / b * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0); return S.goz + z * bak(q); }
fn uvP(P: vec3f) -> vec3f { let q = P - S.goz; let z = max(dot(q, S.ileri), 0.01); let n = vec2f(dot(q, S.sag) / S.oran, dot(q, S.ust)) / (z * S.tan); return vec3f(n * vec2f(0.5, -0.5) + 0.5, z); }
fn sahneZ(uv: vec2f) -> f32 { let D = vec2f(textureDimensions(derinlikH)); return 0.05 / max(textureLoad(derinlikH, vec2i(clamp(uv, vec2f(0.0), vec2f(0.9999)) * D), 0), 1e-6); }
fn fresnel(c: f32, n: f32) -> f32 { let g2 = n * n - 1.0 + c * c; if (g2 <= 0.0) { return 1.0; } let g = sqrt(g2); let a = (g - c) / (g + c); let b = (c * (g + c) - 1.0) / (c * (g - c) + 1.0); return 0.5 * a * a * (1.0 + b * b); }
fn kutular(P: vec3f, d: vec3f) -> vec4f { for (var l = 0; l < 3; l++) { let I = S.isik[l]; let nL = normalize(cross(I.v, I.u)); let c = dot(d, nL); if (c >= -0.02) { continue; } let s = dot(I.m - P, nL) / c; if (s <= 0.0) { continue; } let q = P + s * d - I.m; let uv = abs(vec2f(dot(q, I.u) / dot(I.u, I.u), dot(q, I.v) / dot(I.v, I.v))); let e = smoothstep(vec2f(1.04), vec2f(0.96), uv); let k = e.x * e.y; if (k > 0.0) { return vec4f(I.L * mix(0.65, 1.0, smoothstep(0.62, 0.48, max(uv.x, uv.y))), k); } } return vec4f(0.0); }
/** Başın kaba elipsoitine çarpan ışın ten görür (yansımadaki yüz; 0: çarpmadı). basT: dünya → baş. */
@bag var<uniform> basT: mat4x4f;
fn yuzde(P: vec3f, d: vec3f) -> f32 { let r = vec3f(0.078, 0.125, 0.098); let o = (basT * vec4f(P, 1.0)).xyz / r; let D = (basT * vec4f(d, 0.0)).xyz / r; let a = dot(D, D); let b = dot(o, D); let c = dot(o, o) - 1.0; let q = b * b - a * c; let uzak = select(0.0, smoothstep(0.0, 0.25 * a, q), q > 0.0 && b < 0.0); let dibinde = smoothstep(-0.05, 0.3, -b / sqrt(a * max(dot(o, o), 1e-6))); return mix(dibinde, uzak, smoothstep(0.15, 0.7, c)); }
fn duvarI(P: vec3f, d: vec3f) -> vec3f { let e = 0.32 * S.isik[0].L * max(0.0, dot(-d, normalize(S.isik[0].m))) * 0.18 + 0.02; return mix(select(oda(d), fonu(P, d), dot(d, S.ileri) > 0.12), e * vec3f(0.9, 0.55, 0.42), yuzde(P, d)); }
/** Kaydırılmış okuma (A), yerindeki okuma (B): yaka ile boyun arasında derinlik farkı milimetredir, ayrımı renk yapar. A çok daha parlaksa başka malzemedir (kumaşın üstünde ten): yerindeki kalır. */
fn ayniMi(A: vec3f, B: vec3f) -> vec3f { let o = (max(A.r, max(A.g, A.b)) + 0.004) / (max(B.r, max(B.g, B.b)) + 0.004); return mix(A, B, smoothstep(1.5, 2.4, o)); }
/** Sudan çıkan ışının gördüğü: ışık kutusu, baş (ekranda arayarak) ya da duvar. */
/** Perdenin ardı: `en` düz bakıştan en çok yana kayma, m (ince tabakada kalınlıkla orantılı: iki yüzü koşuttur, ışını saptırmaz). Okunan yer suyun önündeyse ya da başka bir yüzeyse sapma sıfırlanır. */
fn ardiPerde(P: vec3f, V: vec3f, d: vec3f, z0: f32, en: f32) -> vec3f {
  let k = kutular(P, d); let zs = min(z0, 1.55); let zp = dot(P - S.goz, S.ileri); let duz = P + V * max(0.0, (zs - zp) / max(dot(V, S.ileri), 0.05)); let sap = P + d * max(0.0, (zs - zp) / max(dot(d, S.ileri), 0.2)) - duz; let l = length(sap); let q = uvP(duz + sap * min(1.0, en / max(l, 1e-6))); let u0 = uvP(duz);
  if (z0 > 3.0) { return mix(duvarI(P, normalize(mix(V, d, saturate(en / max(l, 1e-6))))), k.rgb, k.a * saturate(en / max(l, 1e-6))); }
  let zq = sahneZ(q.xy); let ok = all(q.xy > vec2f(0.0)) && all(q.xy < vec2f(1.0)) && zq > zp + 0.0015 && abs(zq - zs) < max(0.008, 1.6 * en); let yerinde = textureSampleLevel(arkaR, ornC, u0.xy, 0.0).rgb; if (!ok) { return yerinde; } return ayniMi(textureSampleLevel(arkaR, ornC, q.xy, 0.0).rgb, yerinde);
}
fn ardi(P: vec3f, d: vec3f, z0: f32) -> vec3f {
  let k = kutular(P, d); var c = vec3f(0.0); var z = min(z0, 1.55); var bas = false; let f = dot(d, S.ileri); if (f > 0.05) { for (var i = 0; i < 3; i++) { let s = max(0.0, (z - dot(P - S.goz, S.ileri)) / f); let u = uvP(P + min(s, 0.6) * d); if (any(u.xy < vec2f(0.0)) || any(u.xy > vec2f(1.0))) { bas = false; break; } let zs = sahneZ(u.xy); if (zs < 3.0) { bas = true; c = textureSampleLevel(arkaR, ornC, u.xy, 0.0).rgb; z = zs; } else { bas = false; if (z0 < 3.0 || i > 0) { break; } } } }
  if (bas) { return c; } return mix(duvarI(P, d), k.rgb, k.a);
}
/** Derideki damlanın ışığı: deri rengi taşınır, hiçbir yeri belirgin koyulaşmaz (≥ 0,82); ışığın karşı kenarında dar, açık hilal (damla ışığı orada toplar). x: (N − deri normali) · (−ışık yönü), T: kalınlık m. .x çarpan, .y hilal */
fn damlaIsik(x: f32, T: f32) -> vec2f { let k = saturate(T * 1900.0); let h = smoothstep(0.38, 0.8, x) * k; return vec2f(clamp(1.0 + 0.7 * x * k, 0.80, 1.14) + 0.18 * h, h); }
/** Asılı damla top mercektir: ışını eksenin öte yanına kırar, arkası ters görünür; kenarı ince ve koyudur. .xyz yön, .w kenar payı */
fn topMercek(V: vec3f, N: vec3f) -> vec4f { let y = N - V * dot(N, V); let s = clamp(length(y), 1e-4, 0.995); let a = 2.0 * (asin(s) - asin(s / 1.333)); return vec4f(normalize(V * cos(a) - y / s * sin(a)), 1.0 - 0.5 * smoothstep(0.8, 0.98, s)); }
/** Alttaki derinin normali (sahne derinliğinden, ±3 örnek); kenarda suyunki (eğim 0 sayılır). */
fn derininki(uv: vec2f, bf: vec2f, N: vec3f) -> vec3f { let e = 3.0 / bf; let a = dunyaP(uv + vec2f(e.x, 0.0)); let b = dunyaP(uv - vec2f(e.x, 0.0)); let c = dunyaP(uv - vec2f(0.0, e.y)); let d = dunyaP(uv + vec2f(0.0, e.y)); let X = a - b; let Y = c - d; if (max(dot(X, X), dot(Y, Y)) > 6e-5) { return N; } let n = normalize(cross(X, Y)); return select(-n, n, dot(n, S.goz - a) > 0.0); }
fn dunyaP(uv: vec2f) -> vec3f { return S.goz + sahneZ(uv) * bak(uv * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0)); }
/** Damlanın koyu kenarı: ışın orada alttaki teni değil karanlık odayı görür; altta belirgin, üstte ince. */
fn kenari(N: vec3f, Nd: vec3f, ten: vec3f) -> f32 { let r = smoothstep(0.80, 0.42, dot(N, Nd)) * mix(0.5, 1.0, smoothstep(0.05, 0.17, dot(ten, vec3f(0.2126, 0.7152, 0.0722)))); /* gölgede yarı koyu */ return 1.0 - r * mix(0.22, 0.48, smoothstep(-0.3, 0.6, dot(N - Nd, vec3f(0.0, -1.0, 0.0)))); }
//# golgele
// SUYUN RENGİ: ön yüzde yansıma + kırılma; arka yüzden çıkış (damla ters gösterir) ya da deri (damla büyütür). Çıktı: su katmanı (öncarpılmış renk, örtü) ve ekran hızı.
@bag var zO: texture_2d<f32>; @bag var zA: texture_2d<f32>; @bag var hizT: texture_2d<f32>; @bag var arkaR: texture_2d<f32>; @bag var derinlikH: texture_depth_2d; @bag var ornC: sampler;
@bag var yaz: texture_storage_2d<rgba16float, write>; @bag var yazH: texture_storage_2d<r32float, write>;
@bag var<uniform> G: vec4f; // deklanşör süresi (benzetim sn), deride gölge, …
fn normali(t: texture_2d<f32>, p: vec2i, b: vec2i, z: f32) -> vec3f {
  let bf = vec2f(b); let P = yerP(p, bf, z); let D = 0.006; let e = vec2i(1, 0); let f = vec2i(0, 1); let xa = textureLoad(t, clamp(p + e, vec2i(0), b - 1), 0).r; let xb = textureLoad(t, clamp(p - e, vec2i(0), b - 1), 0).r; let ya = textureLoad(t, clamp(p + f, vec2i(0), b - 1), 0).r; let yb = textureLoad(t, clamp(p - f, vec2i(0), b - 1), 0).r;
  let da = select(1e3, abs(xa - z), xa > 0.0); let db = select(1e3, abs(xb - z), xb > 0.0); let ea = select(1e3, abs(ya - z), ya > 0.0); let eb = select(1e3, abs(yb - z), yb > 0.0); var X = vec3f(0.0); var Y = vec3f(0.0);
  if (max(da, db) < D && abs(da - db) < 0.0006) { X = yerP(p + e, bf, xa) - yerP(p - e, bf, xb); } else if (da < db) { X = yerP(p + e, bf, xa) - P; } else if (db < 900.0) { X = P - yerP(p - e, bf, xb); } else { X = S.sag; }
  if (max(ea, eb) < D && abs(ea - eb) < 0.0006) { Y = yerP(p + f, bf, ya) - yerP(p - f, bf, yb); } else if (ea < eb) { Y = yerP(p + f, bf, ya) - P; } else if (eb < 900.0) { Y = P - yerP(p - f, bf, yb); } else { Y = -S.ust; }
  let n = normalize(cross(Y, X)); return select(-n, n, dot(n, S.goz - P) > 0.0);
}
struct Su { c: vec3f, a: f32, v: vec3f, z: f32, /** arkanın düz geçen payı: hareket bulanıklığı arkadaki rengi (ten, kumaş) sürüklemesin */ gec: f32 }
/** Savrulan tabakanın yüzü düz değildir: 5–8 mm'lik kırışıklar ışığı parça parça toplar, arkasını büker. Perde ancak böyle görünür. */
fn kirisik(P: vec3f) -> vec3f { let w = P * 1000.0; return vec3f(sin(w.x * 0.9 + 2.1 * sin(w.y * 0.37 + w.z * 0.21)), sin(w.y * 0.8 + 2.3 * sin(w.z * 0.41 - w.x * 0.33)), sin(w.z * 0.85 + 2.0 * sin(w.x * 0.29 + w.y * 0.45))); }
fn suRengi(p: vec2i, b: vec2i) -> Su {
  var o: Su; let z = textureLoad(zO, p, 0).r; if (z <= 0.0) { return o; } let H = textureLoad(hizT, p, 0); let bf = vec2f(b); let P = yerP(p, bf, z); let V = normalize(P - S.goz); let cz = H.w > 0.5; /* damla: yüzü ve parıltısı çizerken hesaplandı */ let ucar = select(0.0, smoothstep(1.0, 2.4, length((H.xyz - 0.5) * 18.0)), H.w < 0.2); var koyu = 0.0; var sacta = 1.0; var N: vec3f; if (cz) { let y = H.xy * 2.0 - 1.0; var m = vec3f(y, 1.0 - abs(y.x) - abs(y.y)); if (m.z < 0.0) { m = vec3f((1.0 - abs(m.yx)) * select(vec2f(-1.0), vec2f(1.0), m.xy >= vec2f(0.0)), m.z); } N = normalize(m); } else { N = normali(zO, p, b, z); } if (H.w < 0.2) { /* derinin üstünden akan tabaka ince filmdir: yüzü deriyi izler, kalın jel gibi kabarmaz */ let u0 = (vec2f(p) + 0.5) / bf; let dT = sahneZ(u0) - z; if (dT > 0.0 && dT < 0.006) { N = normalize(mix(N, derininki(u0, bf, N), mix(0.72, 0.4, G.w) * smoothstep(0.006, 0.0025, dT))); if (G.w > 0.0) { N = normalize(N + 0.22 * G.w * kirisik(P)); } /* dökülen su kalındır: yüzü dalgalı */ } if (G.w > 0.0 && dT > 0.0 && dT < 0.02) { koyu = G.w * smoothstep(0.02, 0.012, dT) * smoothstep(0.07, 0.03, dot(textureSampleLevel(arkaR, ornC, u0, 0.0).rgb, vec3f(0.2126, 0.7152, 0.0722))); let kk = kirisik(P * 2.0 + 0.003 * kirisik(P * 0.5) + 0.0012 * kirisik(P * 1.3 + 0.7)); sacta = mix(1.0, smoothstep(0.35, 0.95, kk.x * kk.y + 0.35 * kk.z), koyu); N = normalize(N + 0.35 * koyu * kk); } /* saçta su tutamların arasına çöker: düz sütlü pul değil, saydam ve ince parıltılı (yansıma yalnız kırışığın tepesinde) */ } if (ucar > 0.0) { N = normalize(N + 0.45 * ucar * kirisik(P)); if (dot(N, V) > -0.05) { N = normalize(N - V * (dot(N, V) + 0.08)); } } let c0 = max(dot(N, -V), 0.03); let F = fresnel(c0, 1.333); let R = reflect(V, N); var c = vec3f(0.0); if (cz) { c = F * duvarI(P, R) + min(H.z, 0.985) / (1.0 - min(H.z, 0.985)) * 0.1 * S.isik[0].L; } else { let kr = kutular(P, R); c = F * sacta * mix(duvarI(P, R), kr.rgb, kr.a); }
  let d1 = refract(V, N, 0.75); let uv = (vec2f(p) + 0.5) / bf; let zs = sahneZ(uv); var za = max(textureLoad(zA, p, 0).r, z + 1e-4); let deride = cz || za > zs - 1.6e-3; /* derideki damlanın yan kenarı da deriyi gösterir: oradan çıkan ışın karanlık odaya gidip siyah benek oluyordu */ let f1 = max(dot(d1, S.ileri), 0.1); /* arkadaki rengi yerinde çarpan pay: deriyi parlatan su da burada; farka yazılırsa bulanıklık ten rengini tişörte sürükler */ var gecT = 0.98 * (1.0 - F);
  if (deride) { // altında deri: büyütür; eğik yüz ışığı toplar ya da saçar (damlanın parlak yakası, gölgeli kenarı)
    let T = clamp(zs - z, 0.0, 0.03); let duz = P + V * (T / max(dot(V, S.ileri), 0.1)); let sap = P + d1 * T / f1 - duz; let u = uvP(duz + sap * min(1.0, 0.006 / max(length(sap), 1e-6))); let z2 = sahneZ(u.xy); var u2 = u.xy; if (abs(z2 - zs) > 0.008) { u2 = uv; } let t = ayniMi(textureSampleLevel(arkaR, ornC, u2, 0.0).rgb, textureSampleLevel(arkaR, ornC, uv, 0.0).rgb); let Lg = normalize(S.isik[0].m - P); let Nd = derininki(uv, bf, N); let isi = damlaIsik(dot(N - Nd, -Lg), T); let kos = max(isi.x * kenari(N, Nd, t), 0.63); /* taban: halka tenden 12 L*'dan koyu olmaz */ c += (1.0 - F) * t * kos * 0.97; c += (1.0 - F) * isi.y * 0.04 * max(t.r, max(t.g, t.b)) * vec3f(1.0); gecT = (1.0 - F) * kos * 0.97;
  } else {
    let s = min((za - z) / f1, 0.05); let Q = P + d1 * s; let u = uvP(Q); let q = clamp(vec2i(u.xy * bf), vec2i(0), b - 1); var zb = textureLoad(zA, q, 0).r; var q2 = q; if (zb <= 0.0 || abs(zb - za) > 0.02) { q2 = p; zb = za; } let Nb = -normali(zA, q2, b, zb); // dışa (kameradan uzağa) bakan
    let cb = dot(d1, Nb); let Fb = fresnel(clamp(cb, 0.02, 1.0), 0.75018); var d2 = refract(d1, -Nb, 1.333); var ic = vec3f(0.0); let r2 = reflect(d1, Nb); let r3 = refract(r2, -N, 1.333); let yerel = 0.75 * textureSampleLevel(arkaR, ornC, uv, 0.0).rgb; if (dot(r3, r3) > 0.1) { let k = kutular(P, r3); ic = mix(duvarI(P, r3), k.rgb, k.a); if (zs - za < 0.03) { ic = max(ic, 0.6 * yerel); } } else { ic = yerel; }
    if (cb <= 0.0 || dot(d2, d2) < 0.1) { c += (1.0 - F) * ic; } else { let kal = za - z; let perde = H.w < 0.2; /* kopuk damla mercektir, kütlenin ince yeri düz geçirir */ /* kalınlık ön ve arka yüzün arası: art arda iki tabaka 5 cm'lik kütle gibi okunur, mercek sayılırsa yakanın altına boynu taşır; kütlede sapma hep yerel, en çok 6 mm */ let ince = select(0.0, 1.0, perde); var ar = vec3f(0.0); if (ince < 1.0) { ar = ardi(Q, d2, zs); } if (ince > 0.0) { ar = mix(ar, ardiPerde(Q, V, d2, zs, min((1.2 + 2.4 * ucar) * kal, 0.006 + 0.008 * ucar)), ince); } c += (1.0 - F) * ((1.0 - Fb * (1.0 - 0.7 * ince)) * ar + Fb * (1.0 - 0.7 * ince) * ic); }
  }
  if (!(c.x + c.y + c.z < 1e6)) { c = vec3f(0.0); } { let b0 = max(textureSampleLevel(arkaR, ornC, uv, 0.0).rgb, vec3f(1e-4)); let r = c / b0; o.gec = min(gecT, min(r.x, min(r.y, r.z))); c -= o.gec * b0; } o.c = c; o.a = 1.0; o.v = select((H.xyz - 0.5) * 18.0, vec3f(0.0), cz); o.z = z; return o;
}
@bag var<storage, read> karoL: array<u32>;
@compute @workgroup_size(16, 16) fn cs(@builtin(workgroup_id) wg: vec3u, @builtin(local_invocation_id) li: vec3u) {
  let ss = i32(SS); if (any(vec2i(li.xy) >= vec2i(16 / ss))) { return; } let kr = karoL[wg.x]; let b = vec2i(textureDimensions(yaz)); let p = vec2i(vec2u(kr & 0xffffu, kr >> 16u)) * (16 / ss) + vec2i(li.xy); if (any(p >= b)) { return; } let bs = b * ss; var c = vec3f(0.0); var a = 0.0; var gec = 0.0; var v = vec3f(0.0); var z = 0.0;
  for (var j = 0; j < ss; j++) { for (var i = 0; i < ss; i++) { let s = suRengi(p * ss + vec2i(i, j), bs); let k = s.a / (1.0 + 0.4 * max(s.c.r, max(s.c.g, s.c.b))); c += s.c * k; a += k; gec += s.gec * k; v += s.v * s.a; z += s.z * s.a; } }
  var say = 0.0; for (var j = 0; j < ss; j++) { for (var i = 0; i < ss; i++) { say += select(0.0, 1.0, textureLoad(zO, p * ss + vec2i(i, j), 0).r > 0.0); } }
  if (say == 0.0) { textureStore(yaz, p, vec4f(0.0)); textureStore(yazH, p, vec4f(0.0)); return; } let ort = say / f32(ss * ss); v /= say; z /= say; let bf = vec2f(b); let P = yerP(p, bf, z); let u1 = uvP(P + 0.5 * v * G.x).xy; let u0 = uvP(P - 0.5 * v * G.x).xy; let hz = clamp((u1 - u0) * bf, vec2f(-120.0), vec2f(120.0));
  textureStore(yaz, p, vec4f(c / a * ort, ort * (1.0 - gec / a))); textureStore(yazH, p, vec4f(hzPaket(hz)));
}

//# karo
// HAREKET BULANIKLIĞI (McGuire 2012): 24 piksellik karoda en hızlı su.
@bag var hizP: texture_2d<f32>; @bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2i(textureDimensions(yaz)); if (any(vec2i(id.xy) >= b)) { return; } let B = vec2i(textureDimensions(hizP)); var e = vec4f(0.0); for (var j = 0; j < 24; j += 2) { for (var i = 0; i < 24; i += 2) { let h = vec4f(hzAc(textureLoad(hizP, min(vec2i(id.xy) * 24 + vec2i(i, j), B - 1), 0).r), 0.0); if (dot(h.xy, h.xy) > dot(e.xy, e.xy)) { e = vec4f(h.xy, e.zw); } e.z = max(e.z, h.z); } } textureStore(yaz, id.xy, e);
}
//# karo2
@bag var karoT: texture_2d<f32>; @bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2i(textureDimensions(yaz)); let p = vec2i(id.xy); if (any(p >= b)) { return; } var e = vec4f(0.0); for (var j = -3; j <= 3; j++) { for (var i = -3; i <= 3; i++) { let q = p + vec2i(i, j); if (any(q < vec2i(0)) || any(q >= b)) { continue; } let h = textureLoad(karoT, q, 0); let l = length(h.xy); if (h.z > 0.5 && abs(i) <= 1 && abs(j) <= 1) { e.w = 1.0; } if (l * 0.5 + 34.0 < 24.0 * length(vec2f(f32(i), f32(j)))) { continue; } if (l > length(e.xy)) { e = vec4f(h.xy, 0.0, e.w); } if (l > 1.0) { e.w = 1.0; } } } textureStore(yaz, p, e);
}
//# bulan
// Su katmanı sahneye karışımla biner (öncarpılmış renk): sahnenin kopyası gerekmez, su dokusu sahneden küçük olabilir.
@bag var suR: texture_2d<f32>; @bag var hizP: texture_2d<f32>; @bag var karoT: texture_2d<f32>; @bag var ornC: sampler; @bag var<uniform> E: vec4f;
/** 24 piksellik karolar: suyu ya da izi olmayan karo çizilmez. */
@vertex fn vs(@builtin(vertex_index) v: u32, @builtin(instance_index) i: u32) -> @builtin(position) vec4f { let K = textureDimensions(karoT); let q = vec2u(i % K.x, i / K.x); if (textureLoad(karoT, q, 0).w < 0.5) { return vec4f(0.0, 0.0, 2.0, 1.0); } let u = min(vec2f(q + vec2u(v & 1u, v >> 1u)) * 24.0 / vec2f(textureDimensions(suR)), vec2f(1.0)); return vec4f(u * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0), 0.0, 1.0); }
@fragment fn fs(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let bf = vec2f(textureDimensions(suR)); let b = vec2i(bf); let pf = q.xy * bf / E.zw; let p = min(vec2i(pf), b - 1); let m = textureSampleLevel(suR, ornC, pf / bf, 0.0); let hm = hzAc(textureLoad(hizP, p, 0).r); var h = karma(u32(q.x), u32(q.y), 7u); let sar = vec2f(pcg(&h), pcg(&h)) - 0.5; let k = textureLoad(karoT, clamp(vec2i(pf + 22.0 * sar), vec2i(0), b - 1) / 24, 0); let l = length(k.xy);
  if (l < 1.0) { return m; } let lm = length(hm.xy); let var_ = hm.z > 0.0; let kendi = var_ && lm > 1.0; let n = i32(clamp(ceil(l) * select(1.0, 2.0, kendi), 12.0, 96.0)); var c = vec4f(0.0); var W = 0.0;
  for (var i = 0; i < n; i++) { // örnek arası ≤ 1 piksel; pozlama uçlara doğru söner: iz sivrilir. Örneklerin dörtte üçü suyun kendi yolunda; parlak örnek ağır basar (ortalama düz gri verir)
    let t = (f32(i) + 0.5) / f32(n) - 0.5; let w = smoothstep(0.5, 0.12, abs(t)); let y = select(k.xy, hm.xy, kendi && (i & 3) != 0); let ly = length(y); let r = clamp(pf - t * y, vec2f(0.5), bf - 0.5); let hq = hzAc(textureLoad(hizP, vec2i(r), 0).r);
    let ok = hq.z > 0.0 && length(hq.xy) > 1.6 * abs(t) * ly - 0.5 && dot(hq.xy, y) > 0.7 * length(hq.xy) * ly; if (ok) { let s = textureSampleLevel(suR, ornC, r / bf, 0.0); let u = w * (1.0 + min(max(s.r, max(s.g, s.b)), 1.0)); W += u; c += u * s; if (var_ && lm < 0.25 * l) { c += u * m * (1.0 - s.a); } } else { W += w; if (var_ && lm < 0.3 * l) { c += w * m; } } }
  return c / W;
}
//# kapla
// Bardağın katmanı (suR'de) sahneye.
@bag var suR: texture_2d<f32>; @bag var ornC: sampler; @bag var<uniform> E: vec4f;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
@fragment fn fs(@builtin(position) q: vec4f) -> @location(0) vec4f { return textureSampleLevel(suR, ornC, q.xy / E.zw, 0.0); }
//# derin
// Suyun GERÇEK derinliği alan derinliği geçişi için sahneye yazılır (yarıdan çok örten yerde).
@bag var zO: texture_2d<f32>; @bag var<uniform> E: vec4f;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
@fragment fn fs(@builtin(position) q: vec4f) -> @builtin(frag_depth) f32 { let u = q.xy / E.zw; let z = textureLoad(zO, vec2i(u * vec2f(textureDimensions(zO))), 0).r; if (z < 0.06) { discard; } return 0.05 / z; }
//# parla
/** Işık kutusunun damladaki görüntüsü: bütünü yumuşak, tenin görünmesine izin veren örtü (×0,7); ortasında flaş tüpünün dar çekirdeği. Çekirdek örnek aralığından inceyse enerjisi korunup genişler (fu: aralık, kutu birimi). acik: ana ışığın burayı görme payı (alttaki tenin parlaklığından) */
fn kutuP(P: vec3f, d: vec3f, fu: f32, acik: f32) -> vec3f {
  let s2 = 0.04 + fu * fu; for (var l = 0; l < 3; l++) { let I = S.isik[l]; let nL = normalize(cross(I.v, I.u)); let c = dot(d, nL); if (c >= -0.02) { continue; } let s = dot(I.m - P, nL) / c; if (s <= 0.0) { continue; } let q = P + s * d - I.m; let uv = vec2f(dot(q, I.u) / dot(I.u, I.u), dot(q, I.v) / dot(I.v, I.v)); let e = smoothstep(vec2f(1.04), vec2f(0.96), abs(uv)); let k = e.x * e.y; if (k <= 0.0) { continue; }
    var y = vec2f(0.12, 1.6); if (l == 0) { y = vec2f(0.7, mix(26.0, 17.0, smoothstep(0.1, 0.02, fu * fu))) * acik; } else if (l == 1) { y = vec2f(1.0, 4.0); } return I.L * k * (y.x + y.y * 0.04 / s2 * exp(-dot(uv, uv) / (2.0 * s2))); } return vec3f(0.0); }
/** Işık kutularının damladaki yansıması, piksel içinde 2×2 ya da 4×4 örnekle: parıltı pikselden küçükse alanı kadar parlar. tx: pikselin o uzaklıktaki boyu, m; ten: alttaki derinin parlaklığı. Tavana yalnız çekirdek değer: aydınlıkta L* +15–25, gölgede en çok +12. */
fn parilti(K: Kay, vp: vec3f, tx: f32, ten: f32) -> vec3f {
  let px = length(K.b) / tx; let n = select(2, 4, px < 12.0); let fu = 2.0 / (f32(n) * max(px, 0.5)); let acik = select(smoothstep(0.05, 0.17, ten), 0.35 + 0.65 * smoothstep(0.02, 0.17, ten), K.tur > 3.95); var c = vec3f(0.0);
  for (var j = 0; j < n; j++) { for (var i = 0; i < n; i++) { let o = (vec2f(f32(i), f32(j)) + 0.5) / f32(n) - 0.5; let p = vp + tx * (S.sag * o.x + S.ust * o.y); let d = normalize(p - S.goz); let q = isabet(K, p, d, false); if (q.w < -8.0) { continue; } let N = damlaN(K, q.xyz); let cs = dot(N, -d); if (cs < 0.02) { continue; } c += min(fresnel(cs, 1.333), 0.35) * kutuP(p, reflect(d, N), fu, acik); } } c /= f32(n * n);
  let sinir = mix(1.1 * ten + 0.012, S.isik[0].L.g * mix(0.22, 0.8, smoothstep(5.0, 16.0, px)), acik); return c / (1.0 + max(c.r, max(c.g, c.b)) / sinir); }
/** Küçük damla (piksel yarıçapı ≤ 2) yalnız parıltı ve hafif büyütmedir: yüzü alttaki deriye yatar, koyu halkası kaybolur (≥ 6: tam). Halka bir pikselken damlanın kendisinden büyüktü, gölgede kara benek okunuyordu. */ fn ufalt(K: Kay, N: vec3f, Nd: vec3f, px: f32) -> vec3f { return normalize(mix(Nd, N, mix(0.1, 1.0, smoothstep(2.0, 6.0, px)))); }
/** Alttaki derinin parlaklığı. */ fn altTen(uv: vec2f) -> f32 { return dot(textureSampleLevel(arkaR, ornC, uv, 0.0).rgb, vec3f(0.2126, 0.7152, 0.0722)); }
//# izmi
/** Deklanşör boyunca yarıçapından uzun yol alan kopuk damla: kütleye ve ekran bulanıklığına girmez, `iz` onu kendi izi olarak çizer. */
@bag var<uniform> G: vec4f;
fn izMi(K: Kay) -> bool { if (K.tur < 1.39 || K.tur > 1.45 || length(vec3f(K.vx, K.vy, K.vz)) * G.x < 1.1e-3) { return false; } if (J.y > 0u || K.tur < 1.406) { return true; } if (length(vec3f(K.vx, K.vy, K.vz)) * G.x < 2.6e-3) { return false; } /* boyu kadar yol almayan öbek neredeyse donuktur: saydam yüzey kalır, izleri üst üste binip ak topak olurdu */ let q = K.c - S.goz; let z = dot(q, S.ileri); let n = vec2f(dot(q, S.sag) / S.oran, dot(q, S.ust)) / (max(z, 0.01) * S.tan) * vec2f(0.5, -0.5) + 0.5; if (any(n < vec2f(0.0)) || any(n > vec2f(1.0))) { return true; } let d = 0.05 / max(textureLoad(derinlikH, vec2i(min(n, vec2f(0.9999)) * vec2f(textureDimensions(derinlikH))), 0), 1e-6) - z; return d < 0.0 || d > 0.006; } /* derinin ya da saçın hemen üstündeki öbek tabakanın devamıdır: yüzey olarak çizilir */
//# iz
@bag var arkaR: texture_2d<f32>;
// UÇAN DAMLANIN İZİ, kapalı çözüm. Damla top mercektir: ana ışığı önünde yansıtır, arkadan gelen ışığı kırıp öte kıyısında toplar; iki parıltı hareketle iki ince çizgi olur. Gövdesi arkasını gösterir.
// Ekran bulanıklığı komşu damlaların izlerini tek düz kenarlı gri kutuda ortalıyordu; burada her izin eni damlanın eni, uçları sivridir (pozlama uçlarda söner, ortada flaşın dondurduğu an parlar).
struct IzA { @builtin(position) y: vec4f, @location(0) q: vec2f, /** yol, yarıçap (piksel), ufaklık payı */ @location(1) @interpolate(flat) o: vec4f, /** parıltının yeri (boyuna, enine), yarı eni, piksel */ @location(2) @interpolate(flat) a: vec3f, @location(3) @interpolate(flat) b: vec3f, @location(4) @interpolate(flat) ca: vec3f, @location(5) @interpolate(flat) cb: vec3f }
/** Parıltının tepe değeri (iz boyunca yayıldıktan sonra) iri damlada tavanlanır: yavaş damla ak top değil, içinde küçük parıltı olan saydam küredir. */ fn tavan(c: vec3f, sp: f32, l: f32, R: f32) -> vec3f { let k = poz(1.25 * sp / l) - poz(-1.25 * sp / l); let y = max(c.r, max(c.g, c.b)) * k; return c * min(1.0, mix(6.0, 1.3, smoothstep(1.2, 3.5, R)) / max(y, 1e-4)); }
fn poz(t: f32) -> f32 { return 0.72 * smoothstep(-0.62, 0.62, t) + 0.28 * smoothstep(-0.2, 0.2, t); }
@vertex fn izVs(@builtin(vertex_index) k: u32, @builtin(instance_index) i: u32) -> IzA {
  var o: IzA; o.y = vec4f(0.0, 0.0, 2.0, 1.0); let K = tane(i); if (K.tur < 0.5 || !izMi(K)) { return o; } let v = vec3f(K.vx, K.vy, K.vz); let u = uvP(K.c); if (u.z < 0.06 || any(u.xy < vec2f(-0.1)) || any(u.xy > vec2f(1.1))) { return o; }
  let tx = 2.0 * u.z * S.tan / E.w; let R0 = pow(length(K.a) * length(K.b) * length(K.n), 0.33333) / tx; let R = max(R0, 0.8); let h = (uvP(K.c + 0.5 * v * G.x).xy - uvP(K.c - 0.5 * v * G.x).xy) * E.zw * vec2f(1.0, -1.0); let l = max(length(h), 1.5); let e = select(vec2f(1.0, 0.0), h / l, l > 1.6); let n = vec2f(-e.y, e.x);
  let V = normalize(K.c - S.goz); let sk = (K.tur - 1.4) * 500.0; let kom = floor(sk + 1e-3); let t = fract(sk + 0.381966 * f32(J.y)); let z = fract(vec3f(t * 313.7, t * 127.1, t * 71.9)); let kis = (R0 / R) * (R0 / R) / (1.0 + select(0.35 * kom, 0.0, J.y > 0u)); /* ipte ve öbekte taneler tek yüzeydir: parıltıyı bölüşürler */
  // Damla titreşir: parıltısı kürenin verdiği yerin çevresinde gezinir, kimi an çakar.
  var cak = mix(0.5, 1.0, z.x) + 2.2 * pow(z.y, 6.0); var acik = 0.0; /* açık zeminin (ten) önündeki damla saydamdır: parıltısı abartılmaz, kenarı koyulur; koyu odanın önünde ise ışıkla görünür */ { let T = vec2f(textureDimensions(arkaR)); if (T.x > 1.5) { acik = smoothstep(0.03, 0.13, dot(textureLoad(arkaR, vec2i(clamp(u.xy, vec2f(0.0), vec2f(0.9999)) * T), 0).rgb, vec3f(0.2126, 0.7152, 0.0722))); } } cak *= mix(1.0, 0.26 * (1.0 + 0.35 * kom) / (1.0 + kom), acik); let kay = 0.35 * (z.yz - 0.5); let dar = mix(1.0, 0.6, smoothstep(2.0, 5.0, R));
  { let I = S.isik[0]; let D = I.m - K.c; let N = normalize(normalize(D) - V); let g = vec2f(dot(N, S.sag), dot(N, S.ust)) + kay; let s = dar * 0.5 * sqrt(length(I.u) * length(I.v)) / length(D) * max(-dot(N, V), 0.3); let sp = sqrt(s * s * R * R + 0.2); o.a = vec3f(dot(g, e) * R, dot(g, n) * R, sp); let f = s * R / sp; o.ca = I.L * fresnel(max(-dot(N, V), 0.05), 1.333) * G.z * cak * f * f * kis; o.ca = tavan(o.ca, sp, l, R); }
  { let I = S.isik[2]; let D = I.m - K.c; let L = normalize(D); let fi = acos(clamp(dot(L, V), -1.0, 1.0)); if (fi < 1.42) { var a = 0.0; var b = 0.999; for (var j = 0; j < 7; j++) { let m = 0.5 * (a + b); if (2.0 * (asin(m) - asin(0.75 * m)) < fi) { a = m; } else { b = m; } } let yan = vec2f(dot(L, S.sag), dot(L, S.ust)); let g = -yan / max(length(yan), 1e-4) * a + 0.5 * kay; let ge = 2.0 / sqrt(1.0 - a * a) - 1.5 / sqrt(1.0 - 0.5625 * a * a); let s = dar * sqrt(min(length(I.v) / length(D), 0.5) * length(I.u) / length(D) / max(ge, 0.5)); let sp = sqrt(s * s * R * R + 0.2); o.b = vec3f(dot(g, e) * R, dot(g, n) * R, sp); let f = s * R / sp; let F = fresnel(sqrt(1.0 - a * a), 1.333); o.cb = tavan(I.L * (1.0 - F) * (1.0 - F) * G.z * cak * f * f * kis, sp, l, R); } }
  let q = vec2f((0.62 * l + R + 1.5) * (f32(k & 1u) * 2.0 - 1.0), (R + 1.5) * (f32(k >> 1u) * 2.0 - 1.0)); let d = (e * q.x + n * q.y) * tx; o.q = q; o.o = vec4f(l, R, kis, acik); o.y = S.vp * vec4f(K.c + S.sag * d.x + S.ust * d.y, 1.0); return o;
}
fn cizgi(q: vec2f, a: vec3f, l: f32) -> f32 { let y = q.y - a.y; let x = q.x - a.x; return exp(-0.5 * y * y / (a.z * a.z)) * (poz((x + 1.25 * a.z) / l) - poz((x - 1.25 * a.z) / l)); }
@fragment fn izFs(v: IzA) -> @location(0) vec4f {
  let l = v.o.x; let R = v.o.y; let c = sqrt(max(R * R - v.q.y * v.q.y, 0.0)) + 0.3; let kap = saturate(R + 0.5 - abs(v.q.y)) * (poz((v.q.x + c) / l) - poz((v.q.x - c) / l)) * v.o.z; let g = v.ca * cizgi(v.q, v.a, l) + v.cb * cizgi(v.q, v.b, l); let kenar = v.q.y * v.q.y / (R * R); let or = kap * (0.06 + mix(0.16, 0.34, v.o.w) * kenar * kenar); if (or + g.g * 4.0 < 0.012) { discard; } return vec4f(g, 1.0 - or);
}
//# duz
// DERİDEKİ DAMLA: iki kipte de sahnenin üstüne doğrudan, tam boyda. Damla bir küre parçası değil, dik deride sarkan bir yükseklik alanıdır: değme çizgisi eğri büğrü, üstü yatık, altı dolgun.
// Çıktı: renk + sahne × a. Alttaki deri `arkaR`dan (kılsız keskin deri) kırılarak okunur; kıl, sahnede kaldığı yerde çarpılır.
// `Kay`: duran damla (3–3,95) c: tabanın ortası, a: yamaç aşağı yarı boy, b: yarı en, n: yükseklik, vx: sarkma 0–0,6, vy: kenarın dalgası, vz: tepenin yassılığı (0 kubbe, 1 havuz). Asılı (4–4,95) c: değdiği yer, a, b: en geniş yarıçap, n: boyu, aşağı. Dere (2,7).
@bag var arkaR: texture_2d<f32>; @bag var ornC: sampler; /** uçan suyun ön derinliği (deri kipinde boş): önünden su geçen damla örtülür */ @bag var zW: texture_2d<f32>;
fn ton(c: vec3f) -> f32 { return dot(c, vec3f(0.2126, 0.7152, 0.0722)); }
/** Damlanın içindeki ten: kırmızısı yeşilinin `k` katını geçmez, parlaklığı aynı kalır (burun deliğinin kızıl içi damlada büyüyüp kan gibi duruyordu). Tenin kendisi 1,7–2,5: ona dokunmaz. */
fn tence(c: vec3f, k: f32) -> vec3f { let l = ton(c); let u = l * (k - 1.0); return l + (c - l) * (u / max(u, (c.r - l) - k * (c.g - l) + 1e-7)); }
@vertex fn duzVs(@builtin(vertex_index) k: u32, @builtin(instance_index) i: u32) -> Ara {
  let K = kay[J.x + i]; if (K.tur < 2.5 || (K.tur < 2.95 && K.vx < 0.02) /* çarpan damlanın kısa izi, kurumuş yol: çizilmez */) { return Ara(vec4f(0.0, 0.0, 2.0, 1.0), vec3f(0.0), i); } let asili = K.tur > 3.95; let c = K.c + select(vec3f(0.0), K.n * 0.45, asili); let g = select(select(1.75, 1.0, K.tur < 2.95), 1.3, asili); let w = select(1.0, 0.72, asili);
  let ex = length(vec3f(g * dot(K.a, S.sag), g * dot(K.b, S.sag), w * dot(K.n, S.sag))); let ey = length(vec3f(g * dot(K.a, S.ust), g * dot(K.b, S.ust), w * dot(K.n, S.ust))); let P = c + S.sag * ex * (f32(k & 1u) * 2.0 - 1.0) + S.ust * ey * (f32(k >> 1u) * 2.0 - 1.0); return Ara(S.vp * vec4f(P, 1.0), P, i);
}
/** Değme çizgisi: gözeneğe, çizgiye tutunan kenar. p: yarı boylara bölünmüş yer; dönen: kenara oranı (1: kenar). Üstü dar, altı geniş (gözyaşı). */
fn kenarda(p0: vec2f, K: Kay) -> f32 {
  let s = fract(K.tur * 7.31) * 6.2832; let p = vec2f(p0.x, p0.y / (1.0 + (0.28 * K.vx + 1.1 * max(0.0, K.vx - 0.42)) * clamp(p0.x, -0.9, 1.0))); let r = length(p); let c = p / max(r, 1e-4); let c2 = vec2f(c.x * c.x - c.y * c.y, 2.0 * c.x * c.y); let c3 = vec2f(c2.x * c.x - c2.y * c.y, c2.x * c.y + c2.y * c.x); let c5 = vec2f(c3.x * c2.x - c3.y * c2.y, c3.x * c2.y + c3.y * c2.x); let c7 = vec2f(c5.x * c2.x - c5.y * c2.y, c5.x * c2.y + c5.y * c2.x);
  let d = 0.50 * dot(c2, vec2f(cos(s), sin(s))) + 0.45 * dot(c3, vec2f(cos(2.3 * s + 1.0), sin(2.3 * s + 1.0))) + 0.18 * dot(c5, vec2f(cos(3.7 * s + 2.0), sin(3.7 * s + 2.0))) + 0.08 * dot(c7, vec2f(cos(5.1 * s), sin(5.1 * s))); return r / (1.0 + K.vy * d * min(1.0, r * r)); /* yüzey gerilimi: kenarın dalgası tepeye yürümez, içeride söner */
}
/** Yükseklik (1: tepe) ve kenara oran. Küre parçası (65°); eğim yamaç aşağı artar: üst kenar yatık, alt kenar dik. Havuzda tepe düz. Kenarın dışı eksi. */
fn yuk(p: vec2f, K: Kay) -> vec2f {
  let r = kenarda(p, K); if (r >= 1.0) { return vec2f(-1.2 * (r - 1.0), r); } let r2 = pow(r, 2.0 + 1.6 * K.vz); return vec2f((sqrt(max(1.21755 - r2, 1e-6)) - 0.46644) / 0.63698 * (1.0 + K.vx * p.x), r);
}
/** Deriye düşen ana ışığın damlanın altındaki dağılımı (ışın izlenerek bulundu, ölçülen hata ±0,07): ışığın karşı yanında açık hilal, onun dışında koyu kenar; damlanın dışında yumuşak gölge. p: yer, r: kenara oran, e: ışığın gittiği yön, T: ışığın deriye yatıklığı (teğet pay), ufak: deri içi yayılma küçük damlada hilali siler. */
fn odak(p: vec2f, r: f32, e: vec2f, T: f32, ufak: f32) -> f32 {
  let u = dot(p, e); let v = dot(p, vec2f(-e.y, e.x)); let y = u / max(length(p), 1e-4); if (r > 1.0) { return 1.0 - 0.72 * T * mix(0.6, 1.0, ufak) * smoothstep(-0.1, 0.9, y) * exp(-(r - 1.0) / max(0.2, 0.76 * T - 0.2)); }
  let u0 = 0.68 * T - 0.14; return 1.0 + 0.18 * T + 0.62 * T * mix(0.65, 1.0, ufak) * exp(-((u - u0) * (u - u0) + 0.6 * v * v) / 0.135) - 0.82 * T * mix(0.85, 1.0, ufak) * smoothstep(0.7, 1.0, r) * smoothstep(-0.2, 0.9, y) - 0.12 * T * smoothstep(0.55, 1.0, r);
}
/** `yumusak`: pencerenin kenar payı */
/** Işık kutularının yansıması: ana ışığın ortasında köşeli, keskin çekirdek (flaş kutusunun sıcak yeri), kutunun geri kalanı soluk; dolgu ve kenar ışığı ince. fu: pikselin kutudaki eni (kutu birimi): çekirdek pikselden küçükse alanı kadar parlar. */
fn pencere(x: vec2f, yari: vec2f, fu: vec2f, yumusak: f32) -> f32 { let w = max(fu, vec2f(yumusak)); let q = clamp((yari + 0.5 * w - abs(x)) / w, vec2f(0.0), vec2f(1.0)) * min(vec2f(1.0), 2.0 * yari / w); return q.x * q.y; }
fn kutuK(P: vec3f, d: vec3f, aci: f32, acik: f32, tur: f32, asi: f32, ken: f32) -> vec3f { /* asi: 1 asılı damla (yan yüzü kutunun alt yarısını görür); ken: arka lambanın payı */
  let s1 = fract(tur * 13.73); let s2 = fract(tur * 29.31); /* damlanın yüzü kusursuz değil: parıltı her birinde başka boyda, başka parlaklıkta */ var c = vec3f(0.0); for (var l = 0; l < 3; l++) { let I = S.isik[l]; let nL = normalize(cross(I.v, I.u)); let k = dot(d, nL); if (k >= -0.02) { continue; } let s = dot(I.m - P, nL) / k; if (s <= 0.0) { continue; } let q = P + s * d - I.m; let x = vec2f(dot(q, I.u) / dot(I.u, I.u), dot(q, I.v) / dot(I.v, I.v)); let fu = aci * s / vec2f(length(I.u), length(I.v));
    if (l == 0) { c += I.L * acik * (mix(0.8, 0.5, asi) * pencere(x, vec2f(0.95), fu, mix(0.35, 0.9, asi)) + mix(8.0, 14.0, s1) * pencere(x - vec2f(0.3 * s2 - 0.1, 0.25 * s1 - 0.05 - 0.55 * asi), vec2f(0.28, 0.17 + 0.05 * asi) * mix(0.65, 1.15, s2), fu, 0.16 + 0.14 * asi)); } else { c += I.L * select(0.35 * ken, mix(0.35, 1.0, ken), l == 1) * pencere(x, vec2f(0.9), fu, 0.5); if (l == 1) { c += I.L * 2.4 * pencere(x, vec2f(0.22, 0.6), fu, 0.25); } } } return c;
}
/** Asılı damlanın yarıçapı (en geniş yer 1) boyunca, t: 0 deride, 1 ucunda. Boyun `p` ile incelir, deriye etekle oturur. */
fn sarkit(t: f32, p: f32) -> f32 { if (t > 0.60) { let y = (t - 0.60) / 0.40; return sqrt(max(1.0 - y * y, 0.0)); } let y = (0.60 - t) / 0.60; return 1.0 - (0.34 + 0.30 * p) * y * y * (3.0 - 2.0 * y) + (0.05 + 0.20 * p) * smoothstep(0.45, 1.0, y); }
@fragment fn duzFs(v: Ara) -> @location(0) vec4f {
  let K = kay[J.x + v.i]; let d = normalize(v.p - S.goz); let A = length(K.a); let B = length(K.b); let H = length(K.n); let X = K.a / A; let Y = K.b / B; let Z = K.n / H; let bf = E.zw; let uv = v.y.xy / bf; let z0 = dot(v.p - S.goz, S.ileri); let tx = 2.0 * z0 * S.tan / bf.y; let zs = sahneZ(uv); let o = v.p - K.c; let O = vec3f(dot(o, X), dot(o, Y), dot(o, Z)); let D = vec3f(dot(d, X), dot(d, Y), dot(d, Z));
  let t1 = textureSampleLevel(arkaR, ornC, uv, 0.0).rgb; let px = B / tx; var on = 1.0; { let w = textureDimensions(zW); if (w.x > 1u) { let q = textureLoad(zW, vec2i(uv * vec2f(w)), 0).r; on = select(1.0, smoothstep(-6e-4, 2e-4, q - z0), q > 0.0); } }
  if (K.tur > 3.95) { // ASILI: dönel yüzey, ışın adımla bulunur
    let p = clamp(K.tur - 4.0, 0.0, 1.0) + 0.55 * K.vx; let R = B; /* K.vx: damlanın kendi tohumu; boynu, parıltısı ondan */ let dq = dot(D.xy, D.xy); var t = -dot(O.xy, D.xy) / max(dq, 1e-6) - 1.25 * R / sqrt(max(dq, 0.02)); let adim = 2.5 * R / sqrt(max(dq, 0.02)) / 14.0; var g0 = 1e3; var en = 1e3; var vur = false;
    for (var k = 0; k < 15; k++) { let q = O + D * t; let h = q.z / H; let g = select(length(q.xy) / R - sarkit(clamp(h, 0.0, 1.0), p), 1.0 + abs(h), h < 0.0 || h > 1.0); en = min(en, g); if (g < 0.0) { let s = g / (g - min(g0, 1.0)); t -= adim * clamp(s, 0.0, 1.0); vur = true; break; } g0 = g; t += adim; }
    let ty = -dot(O.xy, D.xy) / max(dq, 1e-6); let qy = O + D * ty; let hy = qy.z / H; let ort = on * select(saturate(0.5 - (length(qy.xy) / R - sarkit(clamp(hy, 0.0, 1.0), p)) * px), select(0.0, 1.0, vur), hy < 0.0 || hy > 0.93); /* kenarın örtüsü eksene en yakın geçişten: basamak yok */ if (ort <= 0.0) { discard; } if (!vur) { t = ty; } for (var k = 0; k < 3; k++) { let q = O + D * t; let h = clamp(q.z / H, 0.0, 1.0); let g = (length(q.xy) / R - sarkit(h, p)) * R; t += 0.7 * g / max(sqrt(dq), 0.3); } let q = O + D * t; let h = clamp(q.z / H, 0.0, 1.0); let P = v.p + d * t; let e1 = 0.02; let yama = (sarkit(min(h + e1, 1.0), p) - sarkit(max(h - e1, 0.0), p)) / (min(h + e1, 1.0) - max(h - e1, 0.0)) * R / H; let u = q.xy / max(length(q.xy), 1e-7); let N = normalize(X * u.x + Y * u.y - Z * yama);
    let c0 = max(dot(N, -d), 0.02); let kal = saturate((zs + 5e-4 - dot(P - S.goz, S.ileri)) / 3e-4) * smoothstep(0.0, 0.10, h); /* üstü deriye karışır: kesik kenar yok */ let F = fresnel(c0, 1.333); let Rf = reflect(d, N); let acik = 0.45 + 0.55 * smoothstep(0.02, 0.15, ton(t1)); let M = topMercek(d, N); /* dipte deri görünür, uçta arkası ters */ let ter = ardi(P + d * 0.002, M.xyz, max(zs, 0.06)); var ar = mix(t1 * 0.9, mix(ter, ton(ter) * t1 / max(ton(t1), 1e-4), 0.65), smoothstep(0.10, 0.42, h)); /* içi arkasındaki derinin renginde: gri sis yok */ ar = tence(max(ar, 0.42 * t1), 2.8); /* aşağıda gor × t1 çıkarılır: eksiye düşen kanal damlayı kızıl gösterir */
    let Lg = normalize(S.isik[0].m - P); let hil = smoothstep(0.55, 0.97, dot(N, normalize(-Lg - d * dot(-Lg, d)))) * smoothstep(0.02, 0.35, c0); /* ışığın karşı yanında içeride toplanan parlak hilal */ let kars = normalize(-Lg - d * dot(-Lg, d)); let gec = (1.0 - 0.75 * F) * (0.65 + 0.35 * M.w) * mix(0.62, 1.22, smoothstep(-0.65, 0.75, dot(N, kars))) * mix(0.72, 1.0, smoothstep(0.02, 0.16, h)); /* ışığa bakan yanı koyu, karşısı aydınlık; deriye değdiği yer koyu */ var c = F * mix(duvarI(P, Rf), t1, smoothstep(0.06, 0.40, F)) + min(F, 0.16 + 0.2 * K.vx) * kutuK(P, Rf, 2.0 * tx / (R * max(c0, 0.12)), acik, K.vx * 0.83 + 0.11, 1.0, 1.0) + gec * ar + hil * acik * mix(0.025, 0.06, fract(K.vx * 7.7)) * S.isik[0].L; /* birkaç piksellik damlada koyu kenar bütün gövdeyi yiyip içi boş halka bırakıyordu: gövdesi dolu, alt yarısı parlak */ c = mix(c, tence(t1, 2.8) * mix(0.82, 1.35, smoothstep(0.30, 0.85, h)) + S.isik[0].L * acik * 0.045 * smoothstep(0.45, 0.80, h) * (1.0 - 0.6 * F), smoothstep(7.0, 3.0, px)); let or = ort * kal; let gor = 0.38 * gec; /* `arkaR`da kıl yok: sahnenin kendisi bu payla içinden görünür */ return vec4f((min(c, vec3f(6.0)) - gor * t1) * or, 1.0 - or + gor * or); }
  let dz = -D.z; if (dz < 0.08) { discard; } let q0 = O.xy + D.xy * (O.z / dz); let w = -D.xy / dz; /* tabandan z yukarıda ışın q0 + w z'de */ let yan = smoothstep(0.08, 0.28, dz); let Lg = normalize(S.isik[0].m - K.c); let nl = dot(Z, Lg); let ten = ton(t1); let acik = smoothstep(0.03, 0.13, ten) * smoothstep(0.0, 0.3, nl);
  if (K.tur < 2.95) { // DERE: kalın izin yumuşak sırtı; parçaların payı uçlarda söner, üst üste binince toplam düz kalır (kontur çizgisi yok)
    let x = q0.x / A; let y = q0.y / B; if (abs(x) >= 1.0 || abs(y) >= 1.0) { discard; } let y1 = 1.0 - y * y; let ov = K.vx * (1.0 - abs(x)) * yan * on * smoothstep(3e-3, 1e-3, abs(zs - dot(K.c + X * q0.x + Y * q0.y - S.goz, S.ileri))); let eg = 4.6 * y * y1 * H / B; let N = normalize(Z + Y * eg); let Pd = (K.c + X * q0.x) * 1000.0; let kes = smoothstep(0.15, 0.85, sin(Pd.y * 0.47 + 2.3 * sin(Pd.y * 0.19 + Pd.x * 0.11) + Pd.z * 0.13)); /* parıltı boydan boya eşit değil: birkaç mm'lik çakmalar */
    // Su yolu ince bir silindirdir: lambayı boyuna tek ince çizgi hâlinde yansıtır (enine yalnız çizginin yeri kayar, boyuna yatıklık yavaş söndürür); lambaya bakan yamacı aydınlık, öbürü koyu.
    var par = vec3f(0.0); var isi = 0.0; for (var l = 0; l < 3; l++) { let Ll = normalize(S.isik[l].m - K.c); let H1 = normalize(Ll - d); let b1 = dot(H1, X); let Hc = normalize(H1 - X * b1); let ac = select(select(0.5, 1.0, l == 1), acik, l == 0); par += S.isik[l].L * ac * pow(saturate(dot(N, Hc)), 64.0) * (1.0 - b1 * b1) * (1.0 - b1 * b1) * (0.016 + 0.056 * kes); if (l < 2) { let n1 = dot(Z, Ll); isi += select(0.35 * (1.0 - acik), acik, l == 0) * eg * dot(Y, Ll - Z * n1) / max(n1, 0.35); } }
    return vec4f(par * ov * y1, 1.0 + ov * y1 * clamp(1.35 * isi, -0.26, 0.34)); }
  let Pm = vec2f(A, B); let zt = H * (1.0 + 0.6 * K.vx); var a0 = zt; var ga = (yuk((q0 + w * zt) / Pm, K).x * H - zt); var b0 = 0.0; var bul = false; for (var k = 1; k <= 6; k++) { let z = zt * (1.0 - f32(k) / 6.0); let g = yuk((q0 + w * z) / Pm, K).x * H - z; if (g >= 0.0) { b0 = z; bul = true; break; } a0 = z; ga = g; }
  let r0 = kenarda(q0 / Pm, K); let gen = clamp(tx / (min(A, B) * max(dz, 0.25)), 1e-4, 0.6); let e2 = -(Lg - Z * nl); var T = length(e2); let e = vec2f(dot(e2, X), dot(e2, Y)) / max(T, 1e-4); T = min(T, 0.95); let ufak = smoothstep(0.4e-3, 1.5e-3, B); let dolu = max(acik * 0.80, 0.28);
  let golge = mix(1.0, odak(q0 / Pm, max(r0, 1.0001), e, T, ufak), dolu * smoothstep(1.2, 4.0, px) * smoothstep(1.7, 1.25, length(q0 / Pm)) /* çizim karesinin sınırında gölge düz çizgiyle kesiliyordu */); /* dışı: yalnız gölge */ let disi = vec4f(0.0, 0.0, 0.0, mix(1.0, golge, yan * on)); if (!bul) { return disi; }
  for (var k = 0; k < 4; k++) { let z = 0.5 * (a0 + b0); if (yuk((q0 + w * z) / Pm, K).x * H >= z) { b0 = z; } else { a0 = z; } } let z = b0; let p = (q0 + w * z) / Pm; let ic = yuk(p, K); let h = clamp(0.7 * gen, 0.03, 0.25); let hx = (yuk(p + vec2f(h, 0.0), K).x - yuk(p - vec2f(h, 0.0), K).x) / (2.0 * h) * H / A; let hy = (yuk(p + vec2f(0.0, h), K).x - yuk(p - vec2f(0.0, h), K).x) / (2.0 * h) * H / B;
  let nl2 = normalize(vec3f(-hx, -hy, 1.0)); let N = X * nl2.x + Y * nl2.y + Z * nl2.z; let P = K.c + X * (p.x * A) + Y * (p.y * B) + Z * z; let c0 = max(dot(N, -d), 0.02); let F = fresnel(c0, 1.333); let rf = refract(D, nl2, 0.75); let pb = p * Pm + rf.xy * min(z / max(-rf.z, 0.2), 3.0 * H); let pbn = pb / Pm; let rb = kenarda(pbn, K);
  // Alttaki deri: ışının tabana değdiği yer. Fark ekranda okunur: kenarda sıçrama olmaz.
  let u2 = uv + uvP(K.c + X * pb.x + Y * pb.y).xy - uvP(K.c + X * q0.x + Y * q0.y).xy; var t2 = t1; if (abs(sahneZ(u2) - zs) < 0.006) { t2 = ayniMi(textureSampleLevel(arkaR, ornC, u2, 0.0).rgb, t1); } t2 = mix(t2, t1, 0.8 * smoothstep(0.35, 0.6, K.vz)); /* kat içindeki yassı havuz: altındaki derinin aynısı, soluk yaprak değil */ { /* çıktı sahne × a + ek: t2 koyuyken (kaşın dibi) alt sınır 0,65'te ek eksiye düşüyor, üst üste binen damlada yalnız kızıl kalıyordu (kaşta kızıl boncuk). Küçük damla alttaki deriden çok koyulaşmaz */ let o0 = (ton(t2) + 0.002) / (ten + 0.002); let az = mix(0.80, 0.32, smoothstep(5.0, 14.0, px)); if (o0 < az) { t2 = mix(t2 * az / max(o0, 0.05), t1 * az, 0.5); } } let oran = clamp((ton(t2) + 0.002) / (ten + 0.002), 0.30, 1.5);
  var isi = mix(1.0, odak(pbn, min(rb, 0.999), e, T, ufak), dolu); isi = mix(1.0, isi, smoothstep(1.0, 5.0, px)); let M = max((1.0 - 0.4 * F) * 0.92 * isi, mix(0.80, 0.42, smoothstep(5.0, 16.0, px))); let doy = pow(max(t2, vec3f(1e-4)) / max(ton(t2), 1e-4), vec3f(0.08)); /* ıslak temas: biraz koyu, biraz doygun */
  let Rf = reflect(d, N); let egr = 1.0 / max(0.5 * (A + B) * 1.1, 1e-5); let hk = normalize(normalize(S.isik[2].m - P) - d); let ha = normalize(vec2f(dot(hk, X), dot(hk, Y)) + 1e-5); let ken = smoothstep(0.88, 0.99, dot(ha, normalize(nl2.xy + 1e-5))) * (1.0 - 0.8 * K.vz); /* arka lamba kıyıyı boydan boya ince ak çizgiyle çiziyordu (gölge yanında cam pul): yalnız ona dönük kısa yerde parlar */ let par = F * mix(duvarI(P, Rf), t1 * min(M, 1.0), smoothstep(0.04, 0.22, F)) + min(F, 0.22) * (1.0 - 0.75 * K.vz) * kutuK(P, Rf, 2.0 * tx * egr / max(c0, 0.15), max(acik, 0.12 * smoothstep(0.01, 0.05, ten)), K.tur, 0.0, ken); let ic0 = M * t2 * doy; /* koyu kızıl yerde (burun deliği, dudak arası) duran damla: arkasından parlaksa ten renginde parlar, değilse arkasının rengi kalır */ let ham = tence(ic0, mix(max(3.3, t1.r / max(t1.g, 1e-4)), 2.5, smoothstep(0.95, 1.4, ton(ic0) / max(ton(t1), 1e-4)))) + min(par, vec3f(1.1 * S.isik[0].L.g * 0.5)); /* Üst üste binen damla: çıktı ek + a × sahne; a birse her kat biraz daha koyulup kızarıyor (on kat = kan rengi boncuk). a, birikimin varacağı renk hiçbir kanalda tenin 0,6'sının altına inmeyecek kadar; tek damla aynı kalır */ let az3 = (ham - 0.6 * t1) / max(0.4 * t1, vec3f(1e-4)); let ac = clamp(min(M * oran, min(az3.x, min(az3.y, az3.z))), 0.0, 0.95); let ek = ham - ac * t1;
  let or = select(saturate((1.0 - r0) / gen + 0.5), saturate(max((1.0 - r0) / gen + 0.5, c0 * px * 0.8)), r0 > 1.0 - gen) * yan * on; let arka = saturate((zs + 9e-4 - dot(P - S.goz, S.ileri)) / 4e-4); let s = or * arka; return vec4f(ek * s, mix(disi.a, ac, s));
}
//# cam
// BARDAK: kalın dipli düz cam. Yerel karede çözümsel ışın izleme (dış silindir, iç silindir, dip, ağız), en çok 9 olay; hareket bulanıklığı duruş örnekleriyle.
struct BarT { m0: mat4x4f, m1: mat4x4f, i0: mat4x4f, i1: mat4x4f, b: vec4f, /** piksel kutusu, örnek */ k: vec4f }
@bag var<uniform> B: BarT;
@bag var arkaR: texture_2d<f32>; @bag var derinlikH: texture_depth_2d; @bag var ornC: sampler; @bag var yaz: texture_storage_2d<rgba16float, write>;
struct Vur { t: f32, n: vec3f }
fn silindir(o: vec3f, d: vec3f, R: f32, y0: f32, y1: f32, v: Vur, ic: f32) -> Vur { var h = v; let a = dot(d.xz, d.xz); let b = dot(o.xz, d.xz); let c = dot(o.xz, o.xz) - R * R; let q = b * b - a * c; if (q <= 0.0 || a < 1e-9) { return h; } let s = sqrt(q); for (var g = 0; g < 2; g++) { let t = (-b + select(-s, s, g == 1)) / a; if (t > 1e-6 && t < h.t) { let p = o + t * d; if (p.y >= y0 && p.y <= y1) { h.t = t; var n = vec3f(p.x, 0.0, p.z) / R; let u = saturate(1.0 - (y1 - p.y) / 0.0011); let w = saturate(1.0 - (p.y - y0) / 0.0016) * step(ic, 0.0); n = ic * -1.0 * n + vec3f(0.0, u * 0.9 - w * 0.9, 0.0); h.n = normalize(n); return h; } } } return h; }
fn duzlem(o: vec3f, d: vec3f, y: f32, r0: f32, r1: f32, n: f32, v: Vur) -> Vur { var h = v; if (abs(d.y) < 1e-7) { return h; } let t = (y - o.y) / d.y; if (t > 1e-6 && t < h.t) { let p = o + t * d; let r = length(p.xz); if (r >= r0 && r <= r1) { h.t = t; let m = 0.5 * (r0 + r1); var e = vec2f(0.0); if (r1 - r0 < 0.01) { e = p.xz / r * clamp((r - m) / (r1 - m), -1.0, 1.0) * 0.8; } else { let u = r / r1; e = p.xz / max(r, 1e-5) * select(-0.05 * u - 0.7 * smoothstep(0.74, 1.0, u), 0.16 * u + 0.5 * smoothstep(0.80, 1.0, u), n < 0.0); } /* dip düz levha değil: altı hafif çukur, kıyıları yuvarlak; arkasını büker, halka parlar */ h.n = normalize(vec3f(e.x, n, e.y)); } } return h; }
/** Camın dışa (havaya) bakan normaliyle en yakın yüzey. */
fn vur(o: vec3f, d: vec3f) -> Vur { var v = Vur(1e9, vec3f(0.0)); v = silindir(o, d, B.b.z, 0.0, B.b.y, v, -1.0); v = silindir(o, d, B.b.x, B.b.w, B.b.y, v, 1.0); v = duzlem(o, d, 0.0, 0.0, B.b.z, -1.0, v); v = duzlem(o, d, B.b.w, 0.0, B.b.x, 1.0, v); return duzlem(o, d, B.b.y, B.b.x, B.b.z, 1.0, v); }
//# camSuz
// Hızlı bardak: ince parıltı çizgileri örnek aralığında benek bırakır; hareket yönünde kısa ortalama.
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2i(textureDimensions(yaz)); let p = vec2i(id.xy) + vec2i(B.k.xy); if (any(p >= b)) { return; } let bf = vec2f(b); let dw = normalize(bak((vec2f(p) + 0.5) / bf * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0))); let zs = sahneZ((vec2f(p) + 0.5) / bf); var cik = vec4f(0.0);
  for (var s = 0; s < 5; s++) {
    let a = array<f32, 5>(0.5, 0.25, 0.75, 0.02, 0.98)[s]; let I = B.i0 * (1.0 - a) + B.i1 * a; let o = (I * vec4f(S.goz, 1.0)).xyz; let v = vur(o, normalize((I * vec4f(dw, 0.0)).xyz)); if (v.t > 1e8) { continue; } if (v.t * dot(dw, S.ileri) > zs) { break; }
    let l = vec4f(o + v.t * normalize((I * vec4f(dw, 0.0)).xyz), 1.0); let h = (uvP((B.m1 * l).xyz).xy - uvP((B.m0 * l).xyz).xy) * bf; let u = length(h); if (u < 10.0) { break; }
    let m = min(0.28 * u, 16.0); var c = vec3f(0.0); var w = 0.0; for (var i = -5; i <= 5; i++) { let k = 1.0 - abs(f32(i)) / 6.0; c += k * textureSampleLevel(arkaR, ornC, (vec2f(p) + 0.5 + h / u * m * f32(i) / 10.0) / bf, 0.0).rgb; w += k; } cik = vec4f(c / w, 1.0); break;
  } textureStore(yaz, p, cik);
}
//# bardak
/** Bardakta ışık kutusu: gerçek yumuşak kutunun ortası parlak, kenarı söner; keskin kenarlı bant camda kesik kâğıt gibi duruyordu. */
fn kutularY(P: vec3f, d: vec3f) -> vec4f { for (var l = 0; l < 3; l++) { let I = S.isik[l]; let nL = normalize(cross(I.v, I.u)); let c = dot(d, nL); if (c >= -0.02) { continue; } let s = dot(I.m - P, nL) / c; if (s <= 0.0) { continue; } let q = P + s * d - I.m; let uv = abs(vec2f(dot(q, I.u) / dot(I.u, I.u), dot(q, I.v) / dot(I.v, I.v))); let e = smoothstep(vec2f(1.22), vec2f(0.45), uv); let k = e.x * e.y; if (k > 0.0) { return vec4f(I.L * mix(0.55, 1.0, k), k); } } return vec4f(0.0); }
fn gurB(p: vec2f) -> f32 { let i = floor(p); let f = fract(p); let u = f * f * (3.0 - 2.0 * f); let h = fract(sin(vec4f(dot(i, vec2f(12.9898, 78.233)), dot(i + vec2f(1.0, 0.0), vec2f(12.9898, 78.233)), dot(i + vec2f(0.0, 1.0), vec2f(12.9898, 78.233)), dot(i + vec2f(1.0), vec2f(12.9898, 78.233)))) * 437.5453); return mix(mix(h.x, h.y, u.x), mix(h.z, h.w, u.x), u.y); }
/** Boşalan bardağın iç yüzünde kalan su: ağza doğru uzayan iplikler ve damlalar. Yükseklik (0–1), yerel yer. */
fn kalanSu(p: vec3f) -> f32 { let t = atan2(p.z, p.x) * B.b.x; let y = p.y; let ip = gurB(vec2f(t * 260.0, y * 38.0 + 3.0)); let da = gurB(vec2f(t * 420.0 + 9.0, y * 330.0)); return smoothstep(0.60, 0.80, ip) * (0.45 + 0.55 * da) + 0.8 * smoothstep(0.74, 0.90, da); }
@bag var zO: texture_2d<f32>;
fn isikli(P: vec3f, d: vec3f) -> vec3f { let k = kutularY(P, d); return mix(duvarI(P, d), k.rgb, k.a); }
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2i(textureDimensions(yaz)); let p = vec2i(id.xy) + vec2i(B.k.xy); if (any(p >= b)) { return; } let n = i32(B.k.w); var t = vec4f(0.0); let zs = sahneZ((vec2f(p) + 0.5) / vec2f(b)); let su = textureLoad(zO, p * i32(SS), 0).r; var hk = karma(u32(p.x), u32(p.y), 11u); let kay = 0.5 * (pcg(&hk) - 0.5);
  for (var s = 0; s < n; s++) {
    let a = (f32(s) + 0.5 + kay) / f32(n); // örnek arası ≤ 1 piksel, pikselden piksele yarım örnek kayar: yinelenen çizgi olmaz
    let I = B.i0 * (1.0 - a) + B.i1 * a; let M = B.m0 * (1.0 - a) + B.m1 * a; let q = (vec2f(p) + vec2f(fract(f32(s) * 0.7549 + 0.5), fract(f32(s) * 0.5698 + 0.5))) / vec2f(b) * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0); let dw = normalize(bak(q)); var o = (I * vec4f(S.goz, 1.0)).xyz; var d = normalize((I * vec4f(dw, 0.0)).xyz);
    var icte = false; var w = 1.0; var c = vec3f(0.0); var ilk = true; var gecti = false;
    for (var e = 0; e < 9; e++) {
      let v = vur(o, d); if (v.t > 1e8) { break; } o += v.t * d; var N = select(v.n, -v.n, dot(v.n, d) > 0.0); let icYuz = abs(length(o.xz) - B.b.x) < 2e-4 && o.y > B.b.w; let agiz = smoothstep(B.b.y - 0.0022, B.b.y - 0.0004, o.y);
      if (B.k.z > 0.0 && icYuz) { let q = 3e-4; let t = normalize(vec3f(-o.z, 0.0, o.x)); let h0 = kalanSu(o); let e1 = kalanSu(o + t * q) - h0; let e2 = kalanSu(o + vec3f(0.0, q, 0.0)) - h0; N = normalize(N - B.k.z * 0.55 * (t * e1 + vec3f(0.0, e2, 0.0)) / 0.35); if (dot(N, d) > -0.02) { N = normalize(N - d * (dot(N, d) + 0.05)); } }
      let ci = -dot(N, d);
      if (ilk) { let zg = dot((M * vec4f(o, 1.0)).xyz - S.goz, S.ileri); if (zg > zs || (su > 0.0 && su < zg - 0.004)) { break; } gecti = true; }
      let giris = !icte; let F = fresnel(max(ci, 0.02), select(0.6579, 1.52, giris)); let r = refract(d, N, select(1.52, 0.6579, giris)); let R = reflect(d, N);
      if (ilk || (icte && e < 3) || (giris && e < 5)) { let Pw = (M * vec4f(o, 1.0)).xyz; var y = normalize((M * vec4f(R, 0.0)).xyz); let g = isikli(Pw, y); c += w * min(F + 0.42 * agiz, 0.8) * mix(1.0, 0.25, smoothstep(0.35, 0.75, ci) * (1.0 - agiz)) * select(1.0, 0.45, icYuz && B.k.z > 0.0) * g; } /* göze dönük yüz büyük ışık kutusunu enli ak bant diye yansıtıp fonu kapatıyordu: orada kısılır, kenar çizgileri kalır */ /* ağız kenarı: yuvarlak ve kalın, içinde toplanan ışık onu halka gibi parlatır */ ilk = false;
      if (dot(r, r) < 0.1) { d = R; w *= 0.98; } else { w *= 1.0 - F; d = normalize(r); icte = !icte; if (icte) { w *= 0.985; } }
    }
    if (!gecti) { continue; } let Pw = (M * vec4f(o, 1.0)).xyz; let y = normalize((M * vec4f(d, 0.0)).xyz); if (icte) { c += w * 0.5 * duvarI(Pw, y); } else { let ar = ardi(Pw, y, zs); c += w * ar * min(1.0, 0.22 / max(max(ar.r, max(ar.g, ar.b)), 1e-3)) * vec3f(0.975, 0.99, 0.985); /* dibin kırıp gösterdiği ışık kutusu patlak ak kare olmaz */ } { let y = max(c.r, max(c.g, c.b)); c *= min(1.0, 1.4 / max(y, 1e-3)); } t += vec4f(c, 1.0);
  }
  textureStore(yaz, p, t / f32(n));
}
