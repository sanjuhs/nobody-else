// İNCE YÜZEY: ızgara (kum) → kübik B-eğrisi yüzeyi, kalınlık ve yaka kıvrımı (satir: v, normal kayması, yukarı kayma mm, dönme açısı), deriden dışarı itme. Vekil köşeler çizicinin köşe dizisine yazılır (ışık atlası, ışın ağacı).
struct Ince { p: vec3f, islak: f32, n: vec3f, ara: f32 }
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<uniform> durus: mat4x4f;
@bag var<uniform> gy: array<vec4f, 9>; // [0]: yaka boşluğu, gövde boşluğu (m), satır sayısı, vekil başlangıcı; [1].x: vekil sayısı
@bag var<storage, read> kum: array<vec4f>;
/** yaşın bedeni: ölçek, kayma (m); 58'de 1 ve 0. Kumaş 58'in bedeninde çözülür, burada küçülür. */ @bag var<uniform> gyY: array<vec4f, 3>; // [2].x: çocuğun biçim payı (8'de 1, 24 ve üstünde tam 0); [2].y: kolun sarkma payı, [2].z: 58 dışı payı (doku), [2].w: bu karede önceki yer yazıldı
/** çocuğun tişörtü − küçülmüş 58 (m, köşe başına; cocuk.ts) */ @bag var<storage, read> cocD: array<vec4f>;
@bag var<storage, read> satir: array<vec4f>;
@bag var<storage, read> beden: array<vec4f>;
@bag var<storage, read_write> ince: array<Ince>;
@bag var<storage, read_write> inceOnce: array<vec4f>;
fn yokla(q: vec3f) -> vec4f { // uzaklık (m), normal
  let p = q - MB; let r = length(p); let x = (atan2(p.x, p.z) / 6.2831853 + 0.5) * f32(NP) - 0.5; let y = clamp(acos(clamp(p.y / r, -1.0, 1.0)) / 3.14159265 * f32(NT) - 0.5, 0.0, f32(NT) - 1.001); let i = i32(floor(x)); let j = i32(floor(y)); let a = x - floor(x); let b = y - floor(y); let i0 = (i + NP) % NP; let i1 = (i + 1) % NP;
  let h = mix(mix(beden[j * NP + i0], beden[j * NP + i1], a), mix(beden[(j + 1) * NP + i0], beden[(j + 1) * NP + i1], a), b); let n = normalize(h.yzw); return vec4f((r - h.x) * dot(n, p) / r, n);
}
fn al(i: i32, j: i32) -> vec4f { let c = (i + A) % A; if (j < 0) { return 2.0 * kum[c] - kum[c + A]; } if (j >= R) { return 2.0 * kum[c + (R - 1) * A] - kum[c + (R - 2) * A]; } return kum[c + j * A]; }
fn cocAl(i: i32, j: i32) -> vec3f { let c = (i + A) % A; if (j < 0) { return 2.0 * cocD[c].xyz - cocD[c + A].xyz; } if (j >= R) { return 2.0 * cocD[c + (R - 1) * A].xyz - cocD[c + (R - 2) * A].xyz; } return cocD[c + j * A].xyz; }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = FS * u32(gy[0].z); let no = id.x; if (no >= n) { return; } let c = no % FS; let s = satir[no / FS]; let u = f32(select(c, c - 1u, c > 4u * NF)) / 4.0; let i = i32(floor(u)); let j = min(i32(floor(s.x)), R - 2); let a = u - floor(u); let b = s.x - f32(j);
  let wa = vec4f((1.0 - a) * (1.0 - a) * (1.0 - a), 4.0 - 6.0 * a * a + 3.0 * a * a * a, 1.0 + 3.0 * a + 3.0 * a * a - 3.0 * a * a * a, a * a * a) / 6.0; let wb = vec4f((1.0 - b) * (1.0 - b) * (1.0 - b), 4.0 - 6.0 * b * b + 3.0 * b * b * b, 1.0 + 3.0 * b + 3.0 * b * b - 3.0 * b * b * b, b * b * b) / 6.0;
  let da = vec4f(-(1.0 - a) * (1.0 - a), 3.0 * a * a - 4.0 * a, 1.0 + 2.0 * a - 3.0 * a * a, a * a) * 0.5; let db = vec4f(-(1.0 - b) * (1.0 - b), 3.0 * b * b - 4.0 * b, 1.0 + 2.0 * b - 3.0 * b * b, b * b) * 0.5; var P = vec4f(0.0); var U = vec3f(0.0); var T = vec3f(0.0);
  for (var y = 0; y < 4; y++) { for (var x = 0; x < 4; x++) { let k = al(i + x - 1, j + y - 1); P += wa[x] * wb[y] * k; U += da[x] * wb[y] * k.xyz; T += wa[x] * db[y] * k.xyz; } }
  var N = normalize(cross(U, T)); let e = yokla(P.xyz); let bos = mix(gy[0].x, gy[0].y, smoothstep(f32(YK) - 0.3, f32(YK) + 1.0, s.x)); let it = max(0.0, bos - e.x + 2.5e-4); let itme = select(it * it / 1e-3, bos - e.x, bos - e.x > 2.5e-4); var q = P.xyz + itme * e.yzw; var ara = e.x + itme; // yumuşak itme: köşe köşe iz kalmasın
  if (itme > 1e-4) { for (var a2 = 0; a2 < 2; a2++) { let f = yokla(q); let y = max(0.0, bos - f.x); q += y * f.yzw; ara = f.x + y; } } // eğri yerde tek adım yetmez
  let taban = q; let yuk = -normalize(T); q += 1e-3 * (s.y * N + s.z * yuk);
  { /* yaka cetvelle çizilmiş halka değil: kenarı hafif dalgalı; yalnız dışa ve yukarı */ let f = u * 6.2831853 / f32(A); let w = 0.6 * sin(4.0 * f + 1.3) + 0.25 * sin(7.0 * f + 4.0) + 0.07 * sin(13.0 * f + 0.7); let g = saturate(1.0 - s.x / f32(YK)); q += 1e-3 * g * ((0.2 + 0.2 * w) * N + 0.55 * w * yuk); } let M = mat3x3f(durus[0].xyz, durus[1].xyz, durus[2].xyz);
  if (gyY[2].w < 0.5) { inceOnce[no] = vec4f(ince[no].p, 1.0); } /* yaş akarken aynı karede iki kez çalışır (yasla, kare): ikincisi önceki yeri ezerse kumaşın hareketi sıfır okunur, zaman süzgeci yaka kenarını yumuşatamaz */ let kuc = max(0.0, -0.24 - q.y) / 0.234; /* küçülen tişörtün eteği ve kol ucu kadraja girmesin: aşağıya uzar */ ince[no] = Ince(M * (q * gyY[0].xyz + gyY[1].xyz - vec3f(0.0, gyY[0].w * 2.0 * kuc * kuc / (kuc + 0.15), 0.0)) + durus[3].xyz, P.w, normalize(M * ((cos(s.w) * N + sin(s.w) * yuk) / gyY[0].xyz)), ara + 1e-3 * s.y);
  let cw = gyY[2].x; if (cw > 0.0) { /* çocuk: kendi biçimi ve onun normali; kalınlık yeni yüzeye göre */ var D = vec3f(0.0); var DU = vec3f(0.0); var DT = vec3f(0.0); for (var y = 0; y < 4; y++) { for (var x = 0; x < 4; x++) { let k = cocAl(i + x - 1, j + y - 1); D += wa[x] * wb[y] * k; DU += da[x] * wb[y] * k; DT += wa[x] * db[y] * k; } }
    let kt = max(0.0, -0.24 - taban.y) / 0.234; let uzT = gyY[0].w * 2.0 * kt * (kt + 0.3) / ((kt + 0.15) * (kt + 0.15)) / 0.234 * cw; let U8 = U * gyY[0].xyz + vec3f(0.0, uzT * U.y, 0.0) + cw * DU; let T8 = T * gyY[0].xyz + vec3f(0.0, uzT * T.y, 0.0) + cw * DT; let N8 = normalize(cross(U8, T8)); let y8 = -normalize(T8); let dis = q - taban; let oy = mix(dot(gyY[0].xyz, vec3f(1.0 / 3.0)), 1.0, cw);
    var b8 = taban * gyY[0].xyz + gyY[1].xyz - vec3f(0.0, gyY[0].w * 2.0 * kt * kt / (kt + 0.15), 0.0) + cw * D; { /* gülünce boynu kabarır, başı eğilir: yaka derinin bugünkü yerinin içine girmez, ağzı açılır */ let yk = 1.0 - smoothstep(f32(YK), f32(YK) + 3.0, s.x); if (yk > 0.0) { let f = yokla((b8 - gyY[1].xyz) / gyY[0].xyz); let bo = gy[0].x + 5e-4; if (f.x < bo && f.x > -7e-3) { b8 += cw * yk * (bo - f.x) * f.yzw * gyY[0].xyz; } } }
    /* çocuğun yakası geniş: boyna doğru yükselen astar derinin önüne geçip yakanın içinde diş yapıyordu; onda aşağı iner */ let asn = select(0.0, cw * 6e-4 * max(0.0, -s.y - 0.75), s.w > 9.0);
    let p8 = b8 + oy * (dot(dis, N) * N8 + (dot(dis, yuk) - asn) * y8); ince[no] = Ince(M * p8 + durus[3].xyz, P.w, normalize(M * (cos(s.w) * N8 + sin(s.w) * y8)), ara + 1e-3 * s.y); }
  let kw = gyY[2].y; if (kw > 0.0) { /* kol: kalıp omuzdan düz dışa gidip kadrajın içinde bitiyordu; omuz başından yuvarlanıp aşağı sarkar (ek.ts kolPay) */ let l = (ince[no].p - durus[3].xyz) * M; let xs = KOLX * gyY[0].x; let e = abs(l.x) - xs; if (e > 0.0) { let kb = KOLW * gyY[0].x; let sg = sign(l.x); let u = exp(-e / kb); let d = kb * (1.0 - u); let n = ince[no].n * M;
    let ax = mix(1.0, u, kw); let cx = -kw * KOLK * (1.0 - u) * sg; ince[no].p = M * vec3f(sg * (xs + mix(e, d, kw)), l.y - kw * KOLK * (e - d), l.z) + durus[3].xyz; ince[no].n = normalize(M * vec3f(n.x - cx * n.y, ax * n.y, ax * n.z)); } }
}
@bag var<storage, read> vekilNo: array<u32>;
@bag var<storage, read_write> konumY: array<f32>;
@bag var<storage, read_write> koseY: array<Kose>;
@compute @workgroup_size(64) fn vekil(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= u32(gy[1].x)) { return; } let v = ince[vekilNo[id.x]]; let o = u32(gy[0].w) + id.x; koseY[o].p = v.p; koseY[o].n = v.n; let q = (v.p - durus[3].xyz) * mat3x3f(durus[0].xyz, durus[1].xyz, durus[2].xyz); konumY[3u * o] = q.x; konumY[3u * o + 1u] = q.y; konumY[3u * o + 2u] = q.z;
}
