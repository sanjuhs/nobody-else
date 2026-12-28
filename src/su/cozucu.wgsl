//# ortak
// UÇAN SU: taneli çözücü. Yoğunluk kısıtı (Macklin & Müller 2013, PBF; her turda sıfırdan, payda tane başına), Akinci 2013 tutunma kuvveti (gerçek σ'ya ayarlı), eğik duvarda çekirdek payı.
// Bardaktaki su sığ su gibi: bardakla birlikte ivmelenir, etkin yerçekimine dik yüzeyin eğimiyle akar (sütun basıncını taneler arasında taşımak 1 ms'lik adımda kararsız).
// Sıra: sutun → tahmin → tarama → yerlestir → sirala → tasi → komsu → (basinc, itis)×n → bitir → yuzey. Sıra her adımda aynıdır: aynı tohum + aynı el = aynı sonuç.
struct SuT {
  dt: f32, h: f32, V0: f32, rc: f32, d0: f32, koh: f32, kappa: f32, visk: f32,
  n: u32, kare: u32, dogan: u32, tohum: u32, kutu0: vec3f, hucre: f32, boy: vec3u, uvn: u32,
  /** bardak: dünya → yerel (adım başı, sonu), yerel → dünya (başı, sonu) */ b0: mat4x4f, b1: mat4x4f, d0m: mat4x4f, d1m: mat4x4f,
  /** iç yarıçap, boy, dış yarıçap, taban */ bardak: vec4f, /** bardak var mı, deri sürtünmesi, deri çekimi, zaman */ hal: vec4f, /** iniş sınırı y, psi0, bardak desteğinin başladığı yoğunluk, olcek */ sinir: vec4f,
  /** bardağın etkin yerçekimi (dünya) ve destek payı; ona dik iki eksen (w: |g|; çalkantı sönümü); sütun ızgarasının ortası */ gE: vec4f, gU: vec4f, gV: vec4f, gC: vec4f, /** bardağın ivmesi */ gA: vec4f,
  /** baş: dünya (bu iç adım) → `konumH`ın karesi (önceki kare) → baş uzayı; yüzeyin dünya hızı (yere göre doğrusal: v + ω×r) */ bA: mat4x4f, bG: mat4x4f, bV: mat4x4f, /** hız sınırı, çocuk, bardak ele geliyor, saça dökülüyor 0–1 */ ek: vec4f,
}
@bag var<uniform> T: SuT;
const KV = 64; const BOS = 0xffffffffu;
fn kovasi(c: vec3i) -> u32 { return u32((c.x & 63) | ((c.y & 63) << 6u) | ((c.z & 63) << 12u)); }
fn rast(s: u32) -> f32 { var h = s * 747796405u + 2891336453u; h = ((h >> ((h >> 28u) + 4u)) ^ h) * 277803737u; return f32((h >> 22u) ^ h) / 4294967296.0; }
/** Yüzden 3 cm'den uzak mı (baş elipsoiti ve boyun): orada basınç iki turda yeter. */
fn uzakta(P: vec3f) -> bool { let p = (T.bG * (T.bA * vec4f(P, 1.0))).xyz; let q = p / vec3f(0.113, 0.160, 0.133); return dot(q, q) > 1.0 && !(p.y < -0.08 && abs(p.x) < 0.11 && abs(p.z) < 0.12); }
/** Düzlemin öbür yanında kalan çekirdek payı (poly6), t = s/h; 0'da 0,5. */
fn duvarPay(s: f32) -> f32 { let t = clamp(s, 0.0, 1.0); let u = t * t; return 0.5 - 1.23046875 * t * (1.0 + u * (-1.3333333 + u * (1.2 + u * (-0.5714286 + u * 0.1111111)))); }

//# temas
// Kapalı kıvrımda (kapak cebi, dudak arası) iki yüz üst üstedir: eşit uzaklıkta "içeridesin" diyen yüz kazanır, yoksa tane dokudan geçer.
// BAŞA YAKLAŞMA: kaba ızgara (`izgara` geçişi) en yakın UV texelini verir; konum haritasında iki Newton adımıyla kesin nokta bulunur.
@bag var<storage, read> izgara: array<u32>;
@bag var konumH: texture_2d<f32>;
@bag var normalH: texture_2d<f32>;
@bag var<uniform> gozler: array<vec4f, 4>;
/** tur: 0 yok, 1 deri, 2 göz. s: yüzeye uzaklık (+ dışarıda), m. */
struct Temas { n: vec3f, s: f32, uv: vec2f, tur: u32 }
/** Baş yüzeyinin o noktadaki dünya hızı. */
fn yuzV(P: vec3f) -> vec3f { return (T.bV * vec4f(P, 1.0)).xyz; }
/** P dünyada, bu anın başıyla; haritalar önceki karenin, ızgara baş uzayının. */
fn enYakin(Pd: vec3f) -> Temas {
  let P = (T.bA * vec4f(Pd, 1.0)).xyz; var o = Temas(vec3f(0.0, 1.0, 0.0), 1.0, vec2f(0.0), 0u); let q = ((T.bG * vec4f(P, 1.0)).xyz - T.kutu0) / T.hucre; if (any(q < vec3f(0.0)) || any(q >= vec3f(T.boy))) { return o; }
  let c = vec3u(q); let k = 2u * (c.x + T.boy.x * (c.y + T.boy.y * c.z)); var en = 1e9; let N = i32(T.uvn);
  for (var y = 0u; y < 2u; y++) {
    let e = izgara[k + y]; if (e == 0u) { continue; } let i = (e & 0x3ffffu) ; var t = 2 * vec2i(i32(i & 511u), i32(i >> 9u)); if (N != 1024) { t = t * N / 1024; } var X = textureLoad(konumH, t, 0).xyz; var a = vec2f(0.0); var Tu = vec3f(0.0); var Tv = vec3f(0.0);
    for (var r = 0; r < 3; r++) {
      let u1 = textureLoad(konumH, t + vec2i(1, 0), 0); let u0 = textureLoad(konumH, t - vec2i(1, 0), 0); let v1 = textureLoad(konumH, t + vec2i(0, 1), 0); let v0 = textureLoad(konumH, t - vec2i(0, 1), 0);
      if (min(min(u1.w, u0.w), min(v1.w, v0.w)) == 0.0) { Tu = vec3f(0.0); break; } Tu = 0.5 * (u1.xyz - u0.xyz); Tv = 0.5 * (v1.xyz - v0.xyz); let D = P - X; let uu = dot(Tu, Tu); let vv = dot(Tv, Tv); let uvv = dot(Tu, Tv); let det = max(uu * vv - uvv * uvv, 1e-20); a = clamp(vec2f(vv * dot(D, Tu) - uvv * dot(D, Tv), uu * dot(D, Tv) - uvv * dot(D, Tu)) / det, vec2f(-6.0), vec2f(6.0));
      if (r == 2 || all(abs(a) < vec2f(0.51))) { break; } let t2 = clamp(t + vec2i(round(a)), vec2i(1), vec2i(N - 2)); let X2 = textureLoad(konumH, t2, 0); if (X2.w == 0.0) { break; } t = t2; X = X2.xyz;
    }
    let b = clamp(a, vec2f(-0.6), vec2f(0.6)); let Y = X + b.x * Tu + b.y * Tv; let n0 = textureLoad(normalH, t, 0).xyz; if (dot(n0, n0) < 0.25) { continue; } let n = normalize(n0); let D = P - Y; let s = dot(D, n); let u = length(D); if (s < -0.0115 || u > max(0.0035, select(1.4, 2.5, s < 0.0) * abs(s))) { continue; }
    let m = u - select(0.0, 5e-4, s < 0.0); if (m < en) { en = m; o = Temas(n, s, (vec2f(t) + 0.5 + b) / f32(N), 1u); }
  }
  for (var g = 0u; g < 2u; g++) { let m = gozler[2u * g]; let D = P - m.xyz; let l = length(D); let s = l - m.w - 0.0004; if (s < 0.0025 && s > -0.006 && abs(s) < abs(o.s) + 0.0005 && dot(D, gozler[2u * g + 1u].xyz) > 0.55 * l) { o = Temas(D / l, s, vec2f(f32(g), 0.0), 2u); } }
  if (o.tur != 0u) { o.n = transpose(mat3x3f(T.bA[0].xyz, T.bA[1].xyz, T.bA[2].xyz)) * o.n; } return o;
}

//# tahmin
@bag var<storage, read_write> konumA: array<vec4f>; // xyz, su payı (V/V0; ≤ 0 ölü)
@bag var<storage, read_write> hizA: array<vec4f>; // xyz, kabuk (0: serbest, 1: bardakta)
@bag var<storage, read> ivme: array<vec4f>; // tutunma + ağdalık (geçen adımdan), w: yoğunluk
@bag var<storage, read_write> ekA: array<vec4u>; // basınç q, temas süresi, uv, kimlik
@bag var<storage, read_write> duvarA: array<vec4f>; // en yakın duvar: normal, uzaklık
@bag var<storage, read_write> tahminA: array<vec4f>;
@bag var<storage, read_write> kovaS: array<atomic<u32>>;
@bag var<storage, read_write> kovaN: array<u32>;
@bag var<storage, read> sutunL: array<u32>; @bag var bolgeT: texture_2d<f32>;
/** Tepeden dökülen su deriye tellerin arasından inmez: saç onu 8 mm yukarıda tutar, üstünde yayılıp saç çizgisinden akar. */
fn yastik(t: Temas) -> f32 { if (T.ek.w <= 0.0 || t.tur != 1u) { return 0.0; } let B = textureLoad(bolgeT, vec2i(t.uv * 512.0), 0); if (u32(B.r * 255.0 + 0.5) != 17u) { return 0.0; } return 0.008 * T.ek.w * smoothstep(0.1, 0.55, B.g); }
fn eta(c: vec2i, m: f32) -> vec2f { if (any(c < vec2i(0)) || any(c > vec2i(31))) { return vec2f(m, 0.0); } let v = sutunL[c.x + 32 * c.y]; return select(vec2f(m, 0.0), vec2f(f32(v) * 1e-6 - 0.2, 1.0), v > 0u); }
/** Su yüzeyinin eğimi (etkin yerçekimine dik düzlemde), dünya yönünde. */
fn egim(P: vec3f) -> vec3f { let d = P - T.gC.xyz; let c = vec2i(floor(vec2f(dot(d, T.gU.xyz), dot(d, T.gV.xyz)) / 0.0045 + 16.0)); let m = eta(c, 0.0).x; let a = eta(c + vec2i(1, 0), m); let b = eta(c - vec2i(1, 0), m); let e = eta(c + vec2i(0, 1), m); let f = eta(c - vec2i(0, 1), m); return clamp((a.x - b.x) / (0.0045 * max(a.y + b.y, 1.0)), -2.0, 2.0) * T.gU.xyz + clamp((e.x - f.x) / (0.0045 * max(e.y + f.y, 1.0)), -2.0, 2.0) * T.gV.xyz; }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= T.n) { return; } kovaN[i] = BOS; let K = konumA[i]; if (K.w <= 0.0) { return; } var v = hizA[i].xyz; var E = ekA[i]; let A = ivme[i]; let P = K.xyz; var D = vec4f(0.0, 1.0, 0.0, 1.0); var bardakta = 0.0; let dt = T.dt;
  let G = vec3f(0.0, -9.81, 0.0); var des = 0.0; if (hizA[i].w > 0.5 && T.gE.w > 0.0) { des = T.gE.w * smoothstep(T.sinir.z, T.sinir.z + 0.15, A.w); } var dis = G; if (des > 0.0) { dis = mix(G, T.gA.xyz - T.gU.w * egim(P), des); }
  v += dt * (dis + A.xyz); let yal = saturate(1.0 - 1.6 * A.w); let r = 0.62 * T.d0 * pow(K.w, 0.3333); { let W = havaOku(P).xyz; let b = v - W; v = W + b / (1.0 + dt * max(yal, 0.15 * f32(dot(W, W) > 0.01)) * 2.4e-4 / r * length(b)); } // tek damlaya hava sürtünmesi (Cd ~0,5), havaya göre: fönün yeli sürükler
  if (des > 0.0) { let a = T.b0 * vec4f(P, 1.0); let w = (T.d1m * a - T.d0m * a).xyz / dt; v = w + (v - w) * exp(-dt * T.gV.w * des); } // bardakta çalkantı söner
  let hm = length(v); if (hm > T.ek.x) { v *= T.ek.x / hm; } var X = P + v * dt; var sure = bitcast<f32>(E.y);
  if (T.hal.x > 0.5) { // bardağın içi: yerel karede kal
    let R = T.bardak.x - T.rc; let a = (T.b0 * vec4f(P, 1.0)).xyz; if (length(a.xz) < T.bardak.x + 3e-4 && a.y > T.bardak.w - 4e-4 && a.y < T.bardak.y) {
      if (T.ek.z > 0.5) { X = (T.d1m * vec4f(a, 1.0)).xyz; v = (X - P) / dt; } // bardak ele geliyor (0,6 m'yi 0,3 sn'de alıp durur): su onunla taşınır, yoksa yukarı fırlıyor
      var b = (T.b1 * vec4f(X, 1.0)).xyz; let alt = T.bardak.w + T.rc; var nl = vec3f(0.0); if (b.y < T.bardak.y) { bardakta = 1.0;
        if (b.y < alt) { let w = ((T.d1m * vec4f(b, 1.0)).xyz - (T.d0m * vec4f(b, 1.0)).xyz) / dt; let n = (T.d1m * vec4f(0.0, 1.0, 0.0, 0.0)).xyz; v -= n * min(0.0, dot(v - w, n)); b.y = alt + 0.6 * max(0.0, a.y - alt); } /* süpürülen katmanlar üst üste binmez, sırasıyla sıkışır */
        let l = length(b.xz); if (l > R) { let nn = vec3f(-b.x / l, 0.0, -b.z / l); let ry = R - 0.6 * max(0.0, R - length(a.xz)); let q = vec3f(b.x * ry / l, b.y, b.z * ry / l); let w = ((T.d1m * vec4f(q, 1.0)).xyz - (T.d0m * vec4f(q, 1.0)).xyz) / dt; let n = (T.d1m * vec4f(nn, 0.0)).xyz; v -= n * min(0.0, dot(v - w, n)); b = q; }
        X = (T.d1m * vec4f(b, 1.0)).xyz; let l2 = max(length(b.xz), 1e-6); let sy = T.bardak.x - l2; let sa = b.y - T.bardak.w; if (min(sy, sa) < T.h) { if (sa < sy) { nl = vec3f(0.0, 1.0, 0.0); } else { nl = vec3f(-b.x / l2, 0.0, -b.z / l2); } D = vec4f((T.d1m * vec4f(nl, 0.0)).xyz, min(sy, sa)); } }
    } else { let b = (T.b1 * vec4f(X, 1.0)).xyz; let l = length(b.xz); let Ro = T.bardak.z + T.rc; if (l < Ro && b.y > -T.rc && b.y < T.bardak.y && l > 1e-5) { let w = ((T.d1m * vec4f(b, 1.0)).xyz - (T.d0m * vec4f(b, 1.0)).xyz) / dt; let n = (T.d1m * vec4f(b.x / l, 0.0, b.z / l, 0.0)).xyz; v -= n * min(0.0, dot(v - w, n)); X = (T.d1m * vec4f(b.x * Ro / l, b.y, b.z * Ro / l, 1.0)).xyz; } }
  }
  // Başa çarpma: yol boyunca 2,5 mm adım; değdiği yerde dik hız gider, kalan yol yüzey boyunca sürer.
  let us = T.kutu0 + T.hucre * vec3f(T.boy); let BG = T.bG * T.bA; let Pk = (BG * vec4f(P, 1.0)).xyz; let Xk = (BG * vec4f(X, 1.0)).xyz; if (bardakta < 0.5 && all(max(Pk, Xk) > T.kutu0) && all(min(Pk, Xk) < us)) {
    let yol = X - P; let m = clamp(i32(ceil(length(yol) / 0.0025)), 1, 14); var degdi = 0u; var uv = vec2f(0.0); var sacta = 1.0; /* teller suyu yavaşlatır */
    for (var k = 1; k <= m; k++) { let Q = P + yol * f32(k) / f32(m); let t = enYakin(Q); if (t.tur == 0u) { continue; }
      let ys = yastik(t); if (ys > 0.0 && t.s < T.rc + ys) { // saçın üstü: yumuşak yastık. Birkaç tane sıçrar, gerisi yavaşlayıp yayılır
        let vn = dot(v - yuzV(Q), t.n); let z = rast((E.w & 0x1fffffffu) * 8u + T.kare); if (sure <= 0.0 && vn < -0.5 && z < 0.045) { let y = rast((E.w & 0x1fffffffu) * 8u + T.kare + 3u) * 6.2832; let a = normalize(cross(t.n, vec3f(0.31, 0.2, 0.93))); let b = cross(t.n, a); v += t.n * (-vn * (1.25 + 3.0 * z)) + (cos(y) * a + sin(y) * b) * (0.35 - 0.3 * vn); X = Q + t.n * 0.001; break; }
        let kal = yol * (1.0 - f32(k) / f32(m)); X = Q + t.n * min(T.rc + ys - t.s, 0.0009) + (kal - t.n * dot(kal, t.n)); v -= t.n * min(0.0, vn); degdi = 1u; uv = t.uv; D = vec4f(t.n, T.rc); sacta = 2.5; break; }
      if (t.s < T.rc) { let kal = yol * (1.0 - f32(k) / f32(m)); X = Q + t.n * (T.rc - t.s) + (kal - t.n * dot(kal, t.n)); v -= t.n * min(0.0, dot(v - yuzV(Q), t.n)); degdi = t.tur; uv = t.uv; let t2 = enYakin(X); if (t2.tur != 0u) { if (t2.s < T.rc || t2.s < 0.0025) { X += t2.n * (T.rc - t2.s); } D = vec4f(t2.n, T.rc); uv = t2.uv; } else { D = vec4f(t.n, T.rc); } break; }
      if (k == m && t.s < T.h) { D = vec4f(t.n, t.s); uv = t.uv; if (t.s < 1.6 * T.d0) { degdi = t.tur; } } }
    if (degdi != 0u) { // deride: ince tabaka sürtünmesi, tutunma
      if (sure <= 0.0) { sure = 1e-5; } sure += dt; let vy = yuzV(X); v -= vy; let vn = D.xyz * dot(v, D.xyz); let vt = v - vn; v = vy + vt * exp(-T.hal.y * sacta * mix(2.5, 1.0, smoothstep(0.6, 0.9, A.w)) * dt) + vn - D.xyz * T.hal.z * dt * saturate(D.w / T.d0); E.z = pack2x16unorm(uv); E.w = (E.w & 0x3fffffffu) | (degdi << 30u); } else { sure = max(0.0, sure - 2.0 * dt); }
  } else { sure = 0.0; }
  if (bitcast<f32>(E.y) < 0.0) { sure = min(0.0, bitcast<f32>(E.y) + dt); } // yeni kopan damla: 50 ms geri emilmez, dağılmaz
  E.y = bitcast<u32>(sure); ekA[i] = E; hizA[i] = vec4f(v, bardakta); tahminA[i] = vec4f(X, K.w); duvarA[i] = D; let b = kovasi(vec3i(floor(X / T.h))); kovaN[i] = b; atomicAdd(&kovaS[b], 1u);
}

//# sutun
// Bardaktaki suyun yüzeyi: etkin yerçekimine dik 32×32 ızgarada sütun tepeleri (mikron, +0,2 m).
@bag var<storage, read> konumA: array<vec4f>; @bag var<storage, read> hizA: array<vec4f>; @bag var<storage, read> ivme: array<vec4f>; @bag var<storage, read_write> sutunY: array<atomic<u32>>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= T.n || T.gE.w <= 0.0) { return; } let K = konumA[i]; if (K.w <= 0.0 || hizA[i].w < 0.5 || ivme[i].w < 0.6) { return; } let d = K.xyz - T.gC.xyz; let c = vec2i(floor(vec2f(dot(d, T.gU.xyz), dot(d, T.gV.xyz)) / 0.0045 + 16.0)); if (any(c < vec2i(0)) || any(c > vec2i(31))) { return; } atomicMax(&sutunY[c.x + 32 * c.y], u32((0.2 - dot(d, T.gE.xyz) / T.gU.w) * 1e6)); }

//# yukari
@bag var<storage, read> kaynak: array<u32>;
@bag var<storage, read_write> ust: array<u32>;
var<workgroup> w: array<u32, 256>;
@compute @workgroup_size(256) fn cs(@builtin(workgroup_id) g: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = g.x * 256u + l; w[l] = select(0u, kaynak[i], i < arrayLength(&kaynak)); workgroupBarrier();
  for (var a = 128u; a > 0u; a >>= 1u) { if (l < a) { w[l] += w[l + a]; } workgroupBarrier(); } if (l == 0u) { ust[g.x] = w[0]; }
}
//# asagi
@bag var<storage, read_write> dizi: array<u32>;
@bag var<storage, read> ust: array<u32>;
var<workgroup> w: array<u32, 256>; var<workgroup> z: array<u32, 256>;
@compute @workgroup_size(256) fn cs(@builtin(workgroup_id) g: vec3u, @builtin(local_invocation_index) l: u32) {
  let i = g.x * 256u + l; let var_ = i < arrayLength(&dizi); w[l] = select(0u, dizi[i], var_); workgroupBarrier();
  for (var a = 1u; a < 256u; a <<= 1u) { if (l >= a) { z[l] = w[l] + w[l - a]; } else { z[l] = w[l]; } workgroupBarrier(); w[l] = z[l]; workgroupBarrier(); }
  let t = select(w[max(l, 1u) - 1u], 0u, l == 0u); if (var_) { dizi[i] = ust[g.x] + t; }
}
//# tepe
@bag var<storage, read_write> dizi: array<u32>;
@bag var<storage, read_write> sayac: array<u32>;
@compute @workgroup_size(1) fn cs() { var t = 0u; for (var i = 0u; i < min(arrayLength(&dizi), 16u); i++) { let v = dizi[i]; dizi[i] = t; t += v; } sayac[0] = t; }

//# yerlestir
@bag var<storage, read> kovaN: array<u32>;
@bag var<storage, read> kovaB: array<u32>;
@bag var<storage, read_write> dolu: array<atomic<u32>>;
@bag var<storage, read_write> liste: array<u32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) { if (id.x >= T.n) { return; } let b = kovaN[id.x]; if (b == BOS) { return; } liste[kovaB[b] + atomicAdd(&dolu[b], 1u)] = id.x; }

//# sirala
@bag var<storage, read_write> kovaN: array<u32>;
@bag var<storage, read> kovaB: array<u32>;
@bag var<storage, read> liste: array<u32>;
/** Kovada yer, taneciğin eski sırasına göre: yarış sonucu değiştirmez. kovaN artık yeni sıra. */
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= T.n) { return; } let b = kovaN[i]; if (b == BOS) { return; } var y = kovaB[b]; for (var k = kovaB[b]; k < kovaB[b + 1u]; k++) { if (liste[k] < i) { y++; } } kovaN[i] = y; }
//# tasi
@bag var<storage, read> kovaN: array<u32>;
@bag var<storage, read> hizA: array<vec4f>; @bag var<storage, read> ekA: array<vec4u>; @bag var<storage, read> duvarA: array<vec4f>; @bag var<storage, read> tahminA: array<vec4f>;
@bag var<storage, read_write> hizB: array<vec4f>; @bag var<storage, read_write> ekB: array<vec4u>; @bag var<storage, read_write> duvarB: array<vec4f>; @bag var<storage, read_write> tahminB: array<vec4f>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= T.n) { return; } let y = kovaN[i]; if (y == BOS) { return; } hizB[y] = hizA[i]; ekB[y] = ekA[i]; duvarB[y] = duvarA[i]; tahminB[y] = tahminA[i]; }

//# kom
@bag var<storage, read> komsuL: array<u32>;
/** i'nin k. komşusu; 65.536 taneye kadar iki numara bir sözcükte. */
fn kom(i: u32, k: u32) -> u32 { if (KOM16) { return (komsuL[i * (KOM / 2u) + (k >> 1u)] >> (16u * (k & 1u))) & 0xffffu; } return komsuL[i * KOM + k]; }

//# komsu
fn koy(i: u32, k: u32, j: u32) { if (KOM16) { let w = i * (KOM / 2u) + (k >> 1u); let s = 16u * (k & 1u); komsuL[w] = (komsuL[w] & ~(0xffffu << s)) | (j << s); } else { komsuL[i * KOM + k] = j; } }
@bag var<storage, read> tahminB: array<vec4f>;
@bag var<storage, read> kovaB: array<u32>;
@bag var<storage, read> sayac: array<u32>;
@bag var<storage, read_write> komsuL: array<u32>;
@bag var<storage, read_write> komsuS: array<u32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= min(sayac[0], T.n)) { return; } let P = tahminB[i].xyz; let c = vec3i(floor(P / T.h)); let h2 = T.h * T.h; var n = 0u;
  for (var z = -1; z <= 1; z++) { for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let b = kovasi(c + vec3i(x, y, z)); for (var j = kovaB[b]; j < kovaB[b + 1u]; j++) { let d = P - tahminB[j].xyz; if (dot(d, d) < h2 && j != i) { if (n < KOM) { koy(i, n, j); } else { let u = u32(rast(i * 31u + n) * f32(n + 1u)); if (u < KOM) { koy(i, u, j); } } n++; } } } } } komsuS[i] = min(n, KOM); // liste taşarsa yansız örnek: kesik liste itmeyi tek yana kaydırıp suyu çökertiyordu
}

//# basinc
@bag var<storage, read> simdi: array<vec4f>; @bag var<storage, read> tahminB: array<vec4f>; @bag var<storage, read> duvarB: array<vec4f>;
@bag var<storage, read> komsuS: array<u32>;
@bag var<uniform> Tur: vec4u; // x: 1 ise yalnız yüzün yakını (üçüncü tur)
@bag var<storage, read_write> qlar: array<vec2f>; // basınç, yoğunluk
@bag var<storage, read> sayac: array<u32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= min(sayac[0], T.n)) { return; } let P = simdi[i]; if (Tur.x == 1u && uzakta(P.xyz)) { return; } let ih = 1.0 / T.h; let ih2 = ih * ih; var r = min(P.w, 1.2); /* kopan ağır damlanın kendi hacmi basınç doğurmaz */ var dg = 0.0; var g = vec3f(0.0); var w = vec3f(0.0);
  for (var k = 0u; k < komsuS[i]; k++) { let q = simdi[kom(i, k)]; let d = P.xyz - q.xyz; let l2 = dot(d, d); let t = 1.0 - l2 * ih2; if (t <= 0.0) { continue; } r += q.w * t * t * t; let l = max(sqrt(l2), 1e-7); let u = 1.0 - l * ih; let a = q.w * 1.5467 * ih * u * u / l; let b = q.w * 6.0 * T.sinir.y * t * t * ih2; dg += a * b * l2; g += a * d; w += b * d; }
  let D = duvarB[i]; let s = D.w + dot(P.xyz - tahminB[i].xyz, D.xyz); let psi = r * T.sinir.y + duvarPay(s * ih); qlar[i] = vec2f(min(0.65 * max(psi - 1.0, 0.0) / max(dg + length(g) * length(w), T.kappa), 0.35 * T.h * T.h), psi);
}

//# itis
@bag var<storage, read> simdi: array<vec4f>; @bag var<storage, read> tahminB: array<vec4f>; @bag var<storage, read> duvarB: array<vec4f>;
@bag var<storage, read> komsuS: array<u32>;
@bag var<storage, read> qlar: array<vec2f>;
@bag var<uniform> Tur: vec4u; @bag var<storage, read_write> sonraki: array<vec4f>;
@bag var<storage, read> sayac: array<u32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= min(sayac[0], T.n)) { return; } let P = simdi[i]; if (Tur.x == 1u && uzakta(P.xyz)) { sonraki[i] = P; return; } let qi = qlar[i].x; let X = tahminB[i]; var a = vec3f(0.0); let ih = 1.0 / T.h; let G = 1.5467 * ih;
  for (var k = 0u; k < komsuS[i]; k++) { let j = kom(i, k); let q = simdi[j]; let s = qi + qlar[j].x; if (s <= 0.0) { continue; } let d = P.xyz - q.xyz; let r = length(d); let t = max(0.0, 1.0 - r * ih); var y = d / max(r, 1e-7); if (r < 1e-6) { let u = f32(i & 15u) * 2.4; y = vec3f(cos(u), 0.3, sin(u)) * select(-1.0, 1.0, i > j); } a += q.w * s * G * t * t * y; }
  let D = duvarB[i]; let sw = (D.w + dot(P.xyz - X.xyz, D.xyz)) * ih; if (sw < 1.0) { let t = clamp(sw, 0.0, 1.0); let u = 1.0 - t * t; a += D.xyz * 2.0 * qi * 1.23046875 * ih * u * u * u * u; }
  let en = min(3.5 * T.dt, 0.8 * T.h); let l = length(a); if (l > en) { a *= en / l; } var Y = P.xyz + a; if (D.w < T.h) { let s = D.w + dot(Y - X.xyz, D.xyz); if (s < T.rc) { Y += D.xyz * (T.rc - s); } } sonraki[i] = vec4f(Y, X.w);
}

//# bitir
@bag var<storage, read> simdi: array<vec4f>; @bag var<storage, read> tahminB: array<vec4f>; @bag var<storage, read> hizB: array<vec4f>; @bag var<storage, read> ekB: array<vec4u>; @bag var<storage, read> qlar: array<vec2f>;
@bag var<storage, read_write> konumA: array<vec4f>; @bag var<storage, read_write> hizA: array<vec4f>; @bag var<storage, read_write> ekA: array<vec4u>;
@bag var<storage, read_write> sayac: array<atomic<u32>>; // 0 canlı; 8 düşen hacim (1e-3 mm³)
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= T.n) { return; } if (i >= min(atomicLoad(&sayac[0]), T.n)) { konumA[i] = vec4f(0.0, -9.0, 0.0, 0.0); return; } let X = simdi[i]; let w = X.w; var P = X.xyz; var E = ekB[i]; var v = hizB[i].xyz + (P - tahminB[i].xyz) / T.dt * select(1.0, 0.12, bitcast<f32>(E.y) < 0.0); E.x = bitcast<u32>(qlar[i].x);
  if (hizB[i].w > 0.5) { var b = (T.b1 * vec4f(P, 1.0)).xyz; if (b.y < T.bardak.y) { let R = T.bardak.x - T.rc; b.y = max(b.y, T.bardak.w + T.rc); let l = length(b.xz); if (l > R) { b.x *= R / l; b.z *= R / l; } P = (T.d1m * vec4f(b, 1.0)).xyz; } }
  else { let t = enYakin(P); if (t.tur != 0u && t.s < T.rc) { P += t.n * (T.rc - t.s); v -= t.n * min(0.0, dot(v - yuzV(P), t.n)); let t2 = enYakin(P); if (t2.tur != 0u && t2.s < 0.0) { let y = t.n + t2.n; let l = length(y); if (l > 0.12 && l < 1.7) { P += y / l * (1.5 * T.rc - 1.5 * t2.s); } else { P += t2.n * (T.rc - t2.s); } /* iki yüz arasında (dudak, kapak): ortak dış yöne */ let t3 = enYakin(P); if (t3.tur != 0u && t3.s < -0.0002) { E.y = bitcast<u32>(9.0); E.z = pack2x16unorm(t3.uv); E.w = (E.w & 0x3fffffffu) | (t3.tur << 30u); } /* kıvrımda sıkıştı: cevir hemen deri suyuna katar */ } } }
  let Pg = (T.bA * vec4f(P, 1.0)).xyz; for (var g = 0u; g < 2u; g++) { let m = gozler[2u * g]; let G = Pg - m.xyz; let l = length(G); if (hizB[i].w < 0.5 && l < m.w + 0.012 && ((T.ek.y > 0.5 && l < m.w + 0.004) || l < m.w - 0.004 || dot(G, gozler[2u * g + 1u].xyz) < select(-0.3, 0.3, l < m.w + 0.003) * l)) { E.y = bitcast<u32>(9.0); E.z = pack2x16unorm(vec2f(f32(g), 0.0)); E.w = (E.w & 0x3fffffffu) | 0x80000000u; } } // kürenin arkasına kaçan: göze giren su
  if ((P.y < T.sinir.x && hizB[i].w < 0.5) || any(abs(P.xz) > vec2f(1.1))) { /* bardağın içindeki su yere düşmüş sayılmaz: bardak ele kadrajın 40–60 cm altından gelir */ atomicAdd(&sayac[8], u32(round(w * T.V0 * 1e12))); konumA[i] = vec4f(P, 0.0); hizA[i] = vec4f(0.0); ekA[i] = vec4u(0u); return; }
  konumA[i] = vec4f(P, w); hizA[i] = vec4f(v, hizB[i].w); ekA[i] = E;
}

//# yuzey
@bag var<storage, read> konumA: array<vec4f>; @bag var<storage, read> hizA: array<vec4f>; @bag var<storage, read> qlar: array<vec2f>;
@bag var<storage, read> komsuS: array<u32>;
@bag var<storage, read_write> ivme: array<vec4f>;
@bag var<storage, read> sayac: array<u32>; @bag var<storage, read> ekA: array<vec4u>;
/** Tutunma payı: yüzeyde, tabakada tam; kütlenin içinde (kuvvetler zaten götürür, yalnız sertlik katar) yarı. */
fn kutle(psi: f32) -> f32 { return mix(0.5, 0.1, smoothstep(0.72, 0.97, psi)); }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= min(sayac[0], T.n)) { return; } let P = konumA[i]; if (P.w <= 0.0) { ivme[i] = vec4f(0.0); return; } let v = hizA[i].xyz; let kb = kutle(qlar[i].y);
  // İplik (komşu ≤ 9; tek kat tabakada 15–20) gerçekte √(ρd³/8σ)·~6 ≈ 10 ms'de boncuklanır (Rayleigh–Plateau, aralık ~4,5 çap): hız eşitlemesi kalkar, her beş taneden biri çekirdek olur.
  // İplik, komşu yönlerinin çizgisel dizilişinden anlaşılır (küçük damla öbeği de az komşuludur ama dağılmamalı).
  var ip = 1.0 - smoothstep(10.0, 16.0, f32(komsuS[i])); var a = vec3f(0.0); var ai = vec3f(0.0); var m1 = vec3f(0.0); var m2 = vec3f(0.0); var x = vec3f(0.0); var ws = 0.0; let ih = 1.0 / T.h;
  for (var k = 0u; k < komsuS[i]; k++) { let j = kom(i, k); let q = konumA[j]; if (q.w <= 0.0) { continue; } let d = P.xyz - q.xyz; let r = length(d); let t = r * ih; if (t >= 1.0 || t < 1e-4) { continue; } let u = 1.0 - t; let c0 = 64.0 * u * u * u * t * t * t; let c = select(2.0 * c0 - 1.0, c0, t > 0.5);
    let y = d / r; let cf = q.w * c * (kb + kutle(qlar[j].y)) * y; a -= cf; ai -= cf * select(0.15, 7.0, rast((ekA[j].w & 0x1fffffffu) + 77u) < 0.2); m1 += y * y; m2 += y * y.yzx; let e = q.w * u; x += e * (hizA[j].xyz - v); ws += e; }
  let tr = m1.x + m1.y + m1.z; ip *= smoothstep(0.45, 0.6, (dot(m1, m1) + 2.0 * dot(m2, m2)) / max(tr * tr, 1e-6)); let genc = bitcast<f32>(ekA[i].y) < 0.0; if (genc) { ip = 0.0; } a = mix(a, ai, ip);
  a *= T.koh; let l = length(a); let en = 0.6 * T.d0 / (T.dt * T.dt); if (l > en) { a *= en / l; } ivme[i] = vec4f(a + select(T.visk, 0.9, genc) * (1.0 - 0.94 * ip) * x / (0.15 + ws) / T.dt, qlar[i].y);
}

//# dogur
// BARDAĞI DOLDUR: kafes + tohumlu kayma, bardağın yerel karesinde; canlıların arkasına yazılır.
@bag var<storage, read_write> konumA: array<vec4f>; @bag var<storage, read_write> hizA: array<vec4f>; @bag var<storage, read_write> ekA: array<vec4u>; @bag var<storage, read_write> ivme: array<vec4f>;
@bag var<storage, read> kafesL: array<vec4f>; @bag var<storage, read> sayac: array<u32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= T.dogan) { return; } let y = sayac[0] + i; if (y >= T.n) { return; } let L = kafesL[i]; let k = vec3f(rast(T.tohum + 3u * i), rast(T.tohum + 3u * i + 1u), rast(T.tohum + 3u * i + 2u)) - 0.5; let P = (T.d0m * vec4f(L.xyz + 0.12 * T.d0 * k, 1.0)).xyz; let P1 = (T.d1m * vec4f(L.xyz + 0.12 * T.d0 * k, 1.0)).xyz;
  konumA[y] = vec4f(P, 1.0); hizA[y] = vec4f((P1 - P) / T.dt, 1.0); ekA[y] = vec4u(bitcast<u32>(L.w), 0u, 0u, i & 0x3fffffffu); ivme[y] = vec4f(0.0, 0.0, 0.0, 1.0);
}
//# dogurSay
@bag var<storage, read_write> sayac: array<u32>;
@compute @workgroup_size(1) fn cs() { sayac[0] = min(sayac[0] + T.dogan, T.n); }

//# izgara
// BAŞIN KABA IZGARASI: her hücre, yakınından (dışta 2,6, içte 10 mm) geçen derinin UV texelini tutar: derine itilen tane de yolunu bulur; iki yuva karşı bakan yüzeyleri (kulak, dudak) ayırır.
@bag var<storage, read_write> izgaraY: array<atomic<u32>>;
@bag var konumH: texture_2d<f32>; @bag var normalH: texture_2d<f32>; @bag var bolgeT: texture_2d<f32>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= vec2u(512u))) { return; } let t = 2u * id.xy * T.uvn / 1024u; let K = textureLoad(konumH, t, 0); if (K.w == 0.0 || u32(textureLoad(bolgeT, id.xy, 0).r * 255.0 + 0.5) == 19u) { return; } /* kapak içi: görünmez, küreye yapışık; çarpışmada yok */ let Kb = (T.bG * vec4f(K.xyz, 1.0)).xyz; let n = normalize((T.bG * vec4f(textureLoad(normalH, t, 0).xyz + vec3f(1e-9), 0.0)).xyz); let y = select(0u, 1u, dot(n, (Kb - vec3f(0.0, 0.02, 0.01)) * vec3f(1.0, 0.45, 1.0)) > 0.0); /* dışa bakan yüz / içe bakan yüz (kapak içi, kulak arkası, dudak üstü) */
  let son = select(1, 4, T.ek.w > 0.0 && textureLoad(bolgeT, id.xy, 0).g > 0.2); /* dökerken saçın üstü de (yastik) */ for (var k = -4; k <= son; k++) { let q = (Kb + n * 0.0026 * f32(k) - T.kutu0) / T.hucre; if (any(q < vec3f(0.0)) || any(q >= vec3f(T.boy))) { continue; } let c = vec3u(q); let o = 2u * (c.x + T.boy.x * (c.y + T.boy.y * c.z)) + y; let u = length((Kb - T.kutu0) / T.hucre - vec3f(c) - 0.5); atomicMax(&izgaraY[o], (u32(clamp(1.0 - u / 4.0, 0.0, 1.0) * 16000.0) << 18u) | (id.y << 9u) | id.x); }
}

//# serp
// SERPİNTİ: ağızdan çıkan 0,35–1,55 mm'lik damlacıklar (küçüğü çok, boyları karışık), her biri tek tane; 16 cm'ye (altın açı) dağılır, göze düşecek olan başka yere gider. Hız ≤ 2 m/sn; yol boyunca dağılır (kare içinde ayrı anlarda çıkmış gibi).
struct SerpT { agiz: vec3f, n: u32, hedef: vec3f, hiz: f32, hacim: f32, yari: f32, sure: f32, tohum: u32 }
@bag var<uniform> Sp: SerpT; @bag var<uniform> gozler: array<vec4f, 4>;
@bag var<storage, read_write> konumA: array<vec4f>; @bag var<storage, read_write> hizA: array<vec4f>; @bag var<storage, read_write> ekA: array<vec4u>; @bag var<storage, read_write> ivme: array<vec4f>; @bag var<storage, read> sayac: array<u32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= Sp.n) { return; } let y = sayac[0] + i; if (y >= T.n) { return; } let s = Sp.tohum + 8u * i; let cap = mix(0.35, 1.55, pow(rast(s), 3.0)); /* mm */ let w = cap * cap * cap * 0.5236e-9 * Sp.hacim / T.V0;
  let d0 = Sp.hedef - Sp.agiz; let l = max(length(d0), 0.02); let e = d0 / l; let a = normalize(cross(e, select(vec3f(0.0, 1.0, 0.0), vec3f(1.0, 0.0, 0.0), abs(e.y) > 0.8))); let b = cross(e, a); var u = f32(i) * 2.39996 + f32(Sp.tohum % 997u) + 0.7 * rast(s + 1u); var r = Sp.yari * pow(fract((f32(i) + 0.7 * rast(s + 2u)) * 0.754878 + f32(Sp.tohum % 991u) * 0.569840), 0.38); /* kıyıya doğru sık: ortada küme kalmaz */ for (var j = 0u; j < 5u; j++) { let H = Sp.hedef + r * (cos(u) * a + sin(u) * b); var goze = false; for (var g = 0u; g < 2u; g++) { let m = (transpose(mat3x3f(T.bA[0].xyz, T.bA[1].xyz, T.bA[2].xyz)) * (gozler[2u * g].xyz - T.bA[3].xyz)) - H; goze = goze || length(m - e * dot(m, e)) < 0.027; } if (!goze) { break; } let z = Sp.tohum + 8u * i + 90001u * (j + 1u); u = rast(z) * 6.2832; r = Sp.yari * pow(rast(z + 1u), 0.38); if (j == 4u) { r = 0.0; } } let hz = Sp.hiz * mix(0.82, 1.0, rast(s + 3u)); let kd = 0.48 / cap; let yol = (exp(kd * l) - 1.0) / (kd * hz); var t = yol; for (var j = 0; j < 2; j++) { let y = min(4.905 * t * t, 0.9 * l); t = yol * length(vec2f(l, y)) / l; } /* küçük damlayı hava yavaşlatır (tahmin'deki sürtünme): nişan ona göre yükselir, yoksa hepsi çeneye düşüyordu */
  var v = normalize(d0 + r * (cos(u) * a + sin(u) * b) + vec3f(0.0, min(4.905 * t * t, 0.9 * l), 0.0)) * hz; let x = Sp.agiz + 0.004 * (rast(s + 4u) - 0.5) * a + 0.004 * (rast(s + 5u) - 0.5) * b + v * Sp.sure * rast(s + 6u);
  konumA[y] = vec4f(x, w); hizA[y] = vec4f(v, 0.0); ekA[y] = vec4u(0u, 0u, 0u, (Sp.tohum + i * 7919u) & 0x1fffffffu); ivme[y] = vec4f(0.0, 0.0, 0.0, 0.1);
}
//# serpSay
struct SerpT { agiz: vec3f, n: u32, hedef: vec3f, hiz: f32, hacim: f32, yari: f32, sure: f32, tohum: u32 }
@bag var<uniform> Sp: SerpT; @bag var<storage, read_write> sayac: array<u32>;
@compute @workgroup_size(1) fn cs() { sayac[0] = min(sayac[0] + Sp.n, T.n); }
