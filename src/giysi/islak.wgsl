// ISLAK LEKE: kumaşın kendi yüzeyinde su (mm = mm³/mm²). Doku: x = yaka çevresi (sütun / A), y = yaka kenarından uzaklık (0 … DM mm). Tene ve benzetime dokunmaz.
// Bir adım: damla yazılır, kılcal yayılır (doygunken hızlı, kuruya yakın yavaş: kenar belirgin kalır), fazlası aşağı süzülür, kurur. Yüzler iki hücreden aynı hesaplanır: su kaybolmaz.
struct Isl { /** adım sn; kuruma mm; damla sayısı; yaş ölçeği */ a: vec4f, /** fönün yeri: x, y (0–1), yarıçap mm, ek kuruma mm */ f: vec4f, /** kalan pay (çocukta solma; 1), rüzgârda tam kuruma mm, taze suyun kalan payı, yeni ıslanmanın payı (1 → 0) */ c: vec4f }
@bag var<uniform> isA: Isl;
@bag var<uniform> gy: array<vec4f, 9>;
@bag var<storage, read> isD: array<vec4f>; // damla: x (0–1), y (mm), yarıçap mm, ortadaki su mm
@bag var isG: texture_2d<f32>; // x: su, y: taze (henüz emilmemiş, parlayan) su; mm
@bag var isM: texture_2d<f32>; // sütun yönünde piksel boyu mm, bu yönün iplikle (sıra) açısının kosinüs karesi
@bag var ornI: sampler;
@bag var ornG: sampler;
@bag var zarT: texture_2d<f32>;
const KAL = 0.28; /* lifin bırakmadığı su: küçük damla 5–12 mm'lik izde durur, koyu kalır */ const HIZ = 14.0; /* fazla suyun kumaşta süzülmesi, mm/sn */
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(vec2f(f32(i32(i & 1u) * 4 - 1), f32(i32(i >> 1u) * 4 - 1)), 0.0, 1.0); }
fn sig(y: f32) -> f32 { return SIGA * select(1.0, 2.0, y * DM / f32(IH) < gy[5].y); } // yaka bandı iki kat
fn su(p: vec2i) -> f32 { return textureLoad(isG, vec2i((p.x + IW) % IW, clamp(p.y, 0, IH - 1)), 0).x; }
fn met(x: f32, y: f32) -> vec2f { return textureSampleLevel(isM, ornI, vec2f(x / f32(IW), y / f32(IH)), 0.0).xy; }
/** Yüzden geçen iletim: orta doygunluk, iplik gürültüsü. Üs küçük: cephe basamak değil yamaç; ilk saniyelerde hızlı (kuru adacık kapanır). q: yüzün alt hücresi. */
fn ilet(s: f32, q: vec2f, k: f32) -> f32 { let g = textureSampleLevel(zarT, ornG, (q * vec2f(0.33, 0.6) + k) / 256.0, 0.0).x; let g2 = textureSampleLevel(zarT, ornG, (q * vec2f(0.21, 0.12) + 2.0 * k + 37.0) / 256.0, 0.0).x; let ya = q.y * DM / f32(IH) < gy[5].y; let o = 0.45 * g + 0.55 * g2; /* 3 ve 10 mm'lik düzensizlik: leke elips değil yama olur */ return min(mix(3.0, 26.0, isA.c.w) * pow(max(s - select(KAL, 0.12, ya) * (0.7 + 0.6 * g2), 0.0), 0.7) * (0.1 + 3.0 * o * o) * select(1.0, 6.0, ya) /* yaka bandı suyu çevresine çeker */, 0.15 / isA.a.x * isA.a.w * isA.a.w); }
fn suz(w: f32, s: f32) -> f32 { return HIZ * w * smoothstep(0.75, 2.2, s); }
@fragment fn fs(@builtin(position) y: vec4f) -> @location(0) vec4f {
  let p = vec2i(y.xy); let oy = isA.a.w; let dy = DM / f32(IH) * oy; let w = su(p); let l = su(p - vec2i(1, 0)); let r = su(p + vec2i(1, 0)); let u = su(p - vec2i(0, 1)); let d = su(p + vec2i(0, 1)); var o = w; let tz0 = textureLoad(isG, p, 0).y; let te = 0.5 * SIGA; var tz = min(tz0, te) * isA.c.z + max(tz0 - te, 0.0) * pow(isA.c.z, 20.0); /* yüzeydeki tabaka 0,45 sn'de emilir (parıltısı bir saniyede gider); kalanı duran damlaları besler, yavaş söner */ let n = i32(isA.a.z);
  if (w + l + r + u + d > 0.0 && isA.a.x > 0.0) {
    let m = met(y.x, y.y); let dx = m.x * oy; let xr = met(y.x + 0.5, y.y); let xl = met(y.x - 0.5, y.y); let yd = met(y.x, y.y + 0.5); let yu = met(y.x, y.y - 0.5); let c = sig(y.y); let cu = sig(y.y - 1.0); let cd = sig(y.y + 1.0); let q = y.xy; let qx = vec2f(select(q.x - 1.0, f32(IW) - 0.5, p.x == 0), q.y);
    let fr = ilet(0.5 * (w + r) / c, q, 0.0) * mix(0.75, 1.35, xr.y) * (r - w) / (xr.x * oy); let fl = ilet(0.5 * (w + l) / c, qx, 0.0) * mix(0.75, 1.35, xl.y) * (w - l) / (xl.x * oy);
    var fd = 0.0; var fu = 0.0; if (p.y < IH - 1) { fd = ilet(0.5 * (w / c + d / cd), q, 91.0) * mix(1.35, 0.75, yd.y) * min(c, cd) * (d / cd - w / c) / dy - suz(w, w / c); } else { fd = -suz(w, w / c); } if (p.y > 0) { fu = ilet(0.5 * (w / c + u / cu), q - vec2f(0.0, 1.0), 91.0) * mix(1.35, 0.75, yu.y) * min(c, cu) * (w / c - u / cu) / dy - suz(u, u / cu); }
    o += isA.a.x * ((fr - fl) / dx + (fd * yd.x - fu * yu.x) / (m.x * dy));
  }
  if (n > 0) { let dx = met(y.x, y.y).x * oy; for (var i = 0; i < n; i++) { let q = isD[i]; var e = y.x / f32(IW) - q.x; e -= round(e); let v = vec2f(e * f32(IW) * dx, y.y * dy - q.y * oy) / q.z; let k = dot(v, v); if (k < 7.0) { o += q.w * exp(-k); tz += q.w * exp(-k); } } }
  var k = isA.a.y; if (isA.f.w > 0.0) { var e = y.x / f32(IW) - isA.f.x; e -= round(e); let v = vec2f(e * f32(IW) * met(y.x, y.y).x * oy, (y.y / f32(IH) - isA.f.y) * DM * oy) / isA.f.z; k += isA.f.w * exp(-dot(v, v)); }
  /*yel*/
  let son = max(0.0, o - k) * isA.c.x; return vec4f(son, select(0.0, min(tz, son), tz > 0.002), 0.0, 1.0);
}
//=== bag
@bag var isT: texture_2d<f32>; // su, mm
@bag var ornI: sampler;
//=== leke
/* Pamukta leke: düzensiz yama, kenarı 1–3 mm tırtıklı (örnek yeri 20, 7 ve 2,6 mm'lik kaymalarla ve iplikle kırılır); lifte kalan suda bile koyudur. Suya doymuş yerde kırık kenarlı su tabakası, çevrede birkaç duran damla. */
  let iu = (vec2f(dpdx(v.u.x) / f32(A), cx.w / DM) * ty.y - vec2f(dpdy(v.u.x) / f32(A), cy.w / DM) * tx.y) * id; let iv = (vec2f(dpdy(v.u.x) / f32(A), cy.w / DM) * tx.x - vec2f(dpdx(v.u.x) / f32(A), cx.w / DM) * ty.x) * id; // kumaşta 1 mm → lekenin dokusu
  let i0 = vec2f(v.u.x / f32(A), v.d.w / DM); let kap = SIGA * select(1.0, 2.0, yaka); var iz = textureSampleLevel(isT, ornI, i0, 0.0).x; for (var k = 0; k < 8; k++) { let a = 0.7854 * f32(k); let r = select(12.0, 6.0, (k & 1) == 0); iz += textureSampleLevel(isT, ornI, i0 + r * cos(a) * iu + r * sin(a) * iv, 0.0).x; } var su = 0.0; var film = 0.0; var bo = 0.0; var bg = 0.0; var bu = vec2f(0.0);
  if (iz > 0.0) {
    let ince = pay(0.9, fm); let c0 = i0 + (12.0 * gur(t0 / vec2f(21.0, 17.0), 95u).x + 3.8 * gur(t0 / vec2f(7.5, 5.5), 100u).x + 1.9 * gur(t0 / vec2f(2.7, 2.1), 104u).x + 1.2 * ince * gur(t0 / vec2f(4.5, 0.62), 96u).x) * iu + (12.0 * gur(t0 / vec2f(16.0, 22.0) + 3.0, 97u).x + 3.8 * gur(t0 / vec2f(5.5, 7.5) + 7.0, 105u).x + 1.9 * gur(t0 / vec2f(2.1, 2.7) + 5.0, 106u).x + 1.2 * ince * gur(t0 / vec2f(0.6, 3.6), 98u).x) * iv;
    let mt = textureSampleLevel(isT, ornI, c0, 0.0).xy; let m = mt.x; var t9 = 0.36 * min(m / (0.3 * kap), 1.0); for (var k = 0; k < 4; k++) { let a = 1.5708 * f32(k) + 0.6; t9 += 0.16 * min(textureSampleLevel(isT, ornI, c0 + 1.2 * cos(a) * iu + 1.2 * sin(a) * iv, 0.0).x / (0.3 * kap), 1.0); }
    su = smoothstep(0.18, 0.86, t9 + 4.0 * t9 * (1.0 - t9) * (0.8 * gur(t0 / vec2f(3.4, 2.4), 99u).x + 0.9 * ince * gur(t0 / vec2f(0.9, 0.6), 94u).x)); /* emilimin halesi: kenarın dışına 3–4 mm soluk nem */ var ha = 0.0; for (var k = 0; k < 6; k++) { let a = 1.0472 * f32(k) + 0.3; let u = select(4.2, 2.6, (k & 1) == 0); ha += min(textureSampleLevel(isT, ornI, c0 + u * cos(a) * iu + u * sin(a) * iv, 0.0).x / (0.3 * kap), 1.0) / 6.0; } su = mix(su, ha, 0.5);
    film = smoothstep(1.3, 1.75, m / kap + 0.9 * gur(t0 / vec2f(6.0, 12.0), 101u).x + 0.5 * gur(t0 / vec2f(2.2, 3.0), 102u).x + 0.35 * ince * gur(t0 / vec2f(0.8, 0.7), 107u).x); if (yaka) { film = max(film, 0.2 * su * smoothstep(0.02, 0.3, gur(t0 / vec2f(1.5, 7.0), 103u).x + 0.5 * gur(t0 / vec2f(9.0, 4.0), 108u).x)); } film *= smoothstep(0.55, 1.1, mt.y / SIGA); /* yalnız henüz emilmemiş su parlar: pamuk emince gümüş leke kalmaz, koyu leke durur */
    // Duran damla: 18 mm'lik gözlerde seyrek; çevresine yeni su düştüyse durur, 10–25 sn'de küçülüp emilir.
    let g0 = floor(t0 / 18.0); let h1 = hs(vec2i(g0), 111u); let h2 = hs(vec2i(g0), 112u); if (h2.x < select(0.24, 0.09, yaka)) { let bq = t0 - (g0 + 0.12 + 0.76 * h1) * 18.0; let ib = i0 - bq.x * iu - bq.y * iv; var w = textureSampleLevel(isT, ornI, ib, 0.0).y; for (var k = 0; k < 4; k++) { let a = 1.5708 * f32(k) + 0.4; w = max(w, textureSampleLevel(isT, ornI, ib + 8.0 * cos(a) * iu + 8.0 * sin(a) * iv, 0.0).y); }
      let es = 0.08 + 0.2 * fract(7.7 * h2.y + h1.x); let rb = mix(1.25, 2.0, h2.y) * sqrt(saturate((w / SIGA - es) / es)); if (rb > 0.5) { bu = bq / rb; let kg0 = fm / rb; bo = smoothstep(1.0 + 0.7 * kg0, 1.0 - 0.7 * kg0, length(bu)); let Lk = normalize(S.isik[0].m - v.p); let ly = normalize(vec2f(dot(Lk, X), dot(Lk, Y)) + vec2f(1e-5, 0.0)); bg = smoothstep(1.35, 0.75, length(bu + 0.5 * ly)); } }
  }
//=== film
if (film > 0.0) { r *= 1.0 - 0.3 * film; let kr = smoothstep(-0.3, 0.3, 0.7 * gur(t0 / vec2f(3.1, 4.3), 109u).x + 0.6 * gur(vec2f(0.8 * t0.x + 0.6 * t0.y, 0.8 * t0.y - 0.6 * t0.x) / 0.9, 110u).x + 0.9 * (film - 0.6)); /* yansıma kıyıda 1–3 mm'lik kırıklarla biter */ /* su ilmekleri doldurur: yüzü kumaştan düz, kıyısında ipliğe iner ve kırılır */ let nf = normalize(mix(n0, N, select(0.85 * film, 0.35, yaka))); let nv2 = max(dot(nf, V), 0.04); for (var l = 0u; l < 3u; l++) { let I = S.isik[l]; let q = I.m - v.p; let L = normalize(q); let nl = dot(nf, L); if (nl > 0.0) { let h = normalize(L + V); r += film * kr * mix(0.12, 0.065, film) * yansi(0.02, dot(V, h)) * ggx(nl, nv2, saturate(dot(nf, h)), mix(0.16, 0.085, film)) * I.L * v.V[l] * I.alan * max(dot(-L, normalize(cross(I.v, I.u))), 0.0) / dot(q, q); } } }
  if (bg > 0.0) { r *= 1.0 - 0.6 * bg; } if (bo > 0.0) { let h0b = sqrt(max(0.0, 1.0 - dot(bu, bu))); let nb = normalize(N * (h0b + 0.12) + bu.x * X + bu.y * Y); let nvb = max(dot(nb, V), 0.05); var rb = 0.9 * r; for (var l = 0u; l < 3u; l++) { let I = S.isik[l]; let q = I.m - v.p; let L = normalize(q); let nl = dot(nb, L); let E = I.L * v.V[l] * I.alan * max(dot(-L, normalize(cross(I.v, I.u))), 0.0) / dot(q, q); if (nl > 0.0) { let h = normalize(L + V); rb += 0.42 * yansi(0.02, dot(V, h)) * ggx(nl, nvb, saturate(dot(nb, h)), 0.1) * E; } /* mercek: ışık damlanın karşı kıyısında toplanır */ let ka = saturate(-dot(normalize(vec2f(dot(L, X), dot(L, Y)) + vec2f(1e-5, 0.0)), bu)); rb += A0 / PI * E * 1.2 * ka * ka; } r = mix(r, rb, bo); }
//=== hav
smoothstep(0.06, 0.32, textureSampleLevel(isT, ornI, vec2f(u / f32(A), duz[no].w / DM), 0.0).x / SIGA)
//=== kose
/** Köşenin ıslaklığı 0–1: yalnız kütle ve sönüm. Islak kumaş TENE YAPIŞMAZ; dengesi kurununkiyle aynıdır (kesin kural). */
fn islakAl(no: u32) -> f32 { let j = f32(no / A); let x = max(0.0, j - f32(YK)) / f32(R - 1 - YK); let d = min(j / f32(YK), 1.0) * gy[5].y + (DM - gy[5].y) * (0.4 * x + 0.6 * x * x); return min(1.0, textureSampleLevel(isT, ornI, vec2f(f32(no % A) / f32(A), d / DM), 0.0).x / SIGA); }
//=== yelBag
@bag var<storage, read> ruzK: array<f32>;
/** Kumaşın bu noktasında hava hızı, m/sn (köşelerden). */
fn ruzAl(x: f32, y: f32) -> f32 { let mm = y * DM / f32(IH); var j = f32(YK) * mm / gy[5].y; if (mm > gy[5].y) { let u = (mm - gy[5].y) / (DM - gy[5].y); j = f32(YK) + f32(R - 1 - YK) * (sqrt(0.16 + 2.4 * u) - 0.4) / 1.2; } let c = x / f32(IW) * f32(A); let i = u32(c); let k = min(u32(j), R - 2u); let a = fract(c); let b = clamp(j - f32(k), 0.0, 1.0); let e = (i + 1u) % A; let l = i % A;
  return mix(mix(ruzK[l + k * A], ruzK[e + k * A], a), mix(ruzK[l + (k + 1u) * A], ruzK[e + (k + 1u) * A], a), b); }
//=== yel
if (isA.c.y > 0.0) { k += isA.c.y * (1.0 - exp(-ruzAl(y.x, y.y) / 2.0)); }
