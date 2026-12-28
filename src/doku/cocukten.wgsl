// 8'İN BURNU VE YANAĞININ ÜSTÜ (yalnız 8; ara yaşta ağırlığıyla söner, 24, 58, 90'da hiç çalışmaz). Göz bölgesinin tablosu (goz/cocuk.wgsl) bitince yanağın eski boyası başlıyordu: üstü soluk krem, altı koyu kızıl, 4 mm'de 10 L* basamak.
// Burada ikisi birbirine yaklaşır: boya eki ev karesiyle hedefin aynı deri noktasındaki farkından çözüldü. Gözün ilk 10 mm'sinde ek yoktur.
/** [u, v (UV mm), yarıçap (mm)], [ln melanin, ln kan] */
/*TABLO*/const CTN = 36u; const CTY = array<vec3f, 36>(vec3f(160.4, 235.2, 11.0), vec3f(234.8, 247.2, 14.0), vec3f(225.2, 222.0, 8.0), vec3f(172.4, 241.2, 8.0), vec3f(201.2, 231.6, 8.0), vec3f(180.2, 255.0, 11.0), vec3f(191.6, 270.0, 8.0), vec3f(150.2, 243.6, 4.5), vec3f(134.0, 238.8, 14.0), vec3f(210.8, 222.0, 8.0), vec3f(245.6, 254.4, 6.0), vec3f(215.6, 270.0, 8.0), vec3f(200.0, 261.6, 11.0), vec3f(219.8, 241.8, 11.0), vec3f(142.4, 245.1, 3.5), vec3f(243.2, 222.0, 14.0), vec3f(190.7, 265.2, 4.5), vec3f(177.2, 222.0, 8.0), vec3f(152.0, 242.0, 5.0), vec3f(164.0, 250.1, 3.5), vec3f(142.0, 246.0, 5.0), vec3f(188.0, 265.8, 3.5), vec3f(174.0, 258.3, 5.0), vec3f(158.0, 254.0, 5.0), vec3f(174.0, 248.3, 5.0), vec3f(184.0, 256.5, 5.0), vec3f(156.0, 241.0, 5.5), vec3f(144.0, 245.5, 4.0), vec3f(184.0, 262.5, 4.0), vec3f(166.0, 246.2, 3.0), vec3f(160.0, 248.5, 3.0), vec3f(178.0, 259.1, 3.0), vec3f(158.0, 253.0, 4.0), vec3f(162.0, 243.0, 3.0), vec3f(166.0, 252.2, 3.0), vec3f(170.0, 249.5, 3.0)); const CTR = array<vec2f, 36>(vec2f(-0.45, -0.21), vec2f(-0.20, -0.20), vec2f(0.71, 0.15), vec2f(-0.23, -0.41), vec2f(-0.45, -0.11), vec2f(0.22, 0.12), vec2f(-0.39, -0.39), vec2f(-0.31, -0.12), vec2f(0.30, 0.17), vec2f(0.37, 0.40), vec2f(-0.50, -0.24), vec2f(-0.28, -0.32), vec2f(0.16, 0.15), vec2f(-0.14, -0.22), vec2f(-0.29, -0.18), vec2f(-0.20, -0.07), vec2f(0.38, 0.32), vec2f(0.26, 0.28), vec2f(-0.14, -0.07), vec2f(0.15, 0.16), vec2f(-0.16, -0.08), vec2f(0.14, 0.13), vec2f(0.17, 0.14), vec2f(-0.12, -0.15), vec2f(-0.09, -0.10), vec2f(-0.10, -0.05), vec2f(-0.13, -0.07), vec2f(-0.20, -0.08), vec2f(-0.18, -0.09), vec2f(-0.14, -0.10), vec2f(0.20, 0.18), vec2f(0.23, 0.16), vec2f(-0.20, -0.18), vec2f(-0.11, -0.09), vec2f(0.12, 0.11), vec2f(-0.11, -0.06));/*SON*/
/** ÇİL. Hedefte (a00r, aS30) burun sırtının sağında, burun yanında ve yanağın üstünde cm² başına 6,5; çap 0,9–1,5 mm; ΔL* −3…−7, Δa* +0,9, Δb* +0,9: kızıl kahve, kenarı yumuşak, kümeli, boyu ve koyuluğu değişken.
 * Pişmiş listedeki (yascil.ts) noktalar ekranda 0–0,5 L*'a iniyordu. Buradaki 8'in kendi yüzeyinde kurulur: burnun yanında uzamaz, yaklaşınca keskin kalır. */
const CTC = vec4f(1.80, 0.78, 0.95, 0.30); /* göz (mm), en koyu çilin ln melanini, ln kan / ln melanin, tohumun yüzeye dik uzaklığının payı */
const CTS = vec3f(0.38, 0.40, 0.62); /* yarıçap (mm): en küçük, artış; ikinci lobun payı */
/** Çilin yoğunluğu 0–1: burun sırtı ve yanı, oradan elmacığa; göz çukuru, burun ucu ve kanat dışarıda. */
fn ctYer(g: vec2f) -> f32 {
  let d = abs(g.x - 200.0); let e = (g - vec2f(select(243.0, 157.0, g.x < 200.0), 273.0)) / vec2f(22.0, 15.0); let goz = smoothstep(0.92, 1.25, dot(e, e));
  let sirt = smoothstep(26.0, 14.0, d) * smoothstep(239.0, 249.0, g.y) * smoothstep(290.0, 276.0, g.y); let y0 = 247.0 - 5.0 * smoothstep(30.0, 60.0, d); let z = (g.y - y0) / select(17.0, 11.0, g.y > y0); let yan = smoothstep(13.0, 24.0, d) * smoothstep(76.0, 44.0, d) * exp(-z * z);
  return goz * max(0.70 * sirt, yan) * select(0.62, 1.0, g.x > 200.0);
}
fn ctCil(D: KbDesen, yer: f32, fp: f32) -> f32 {
  let N = normalize(cross(D.Ju, D.Jv)); let t = dA.tohum; let k = kbGur(D.X / 5.5, t ^ 811u).v; let sik = yer * clamp(0.55 + 0.9 * k.x, 0.08, 0.95); /* kümeler: 5 mm'lik dalga */
  let x = (D.X + 0.10 * sin(4.3 * D.X.yzx + 1.7 * sin(3.1 * D.X.zxy))) / CTC.x; let i = vec3i(floor(x - 0.5)); let f = x - vec3f(i); var o = 0.0;
  for (var n = 0; n < 8; n++) { let c = vec3i(n & 1, (n >> 1) & 1, n >> 2); let r = kbKar(i + c, t ^ 807u); let z = fract(r.yzx * 57.3 + r.zxy * 19.1); if (z.y > sik) { continue; }
    let v0 = CTC.x * (vec3f(c) + 0.08 + 0.84 * r - f); let v = v0 - (1.0 - CTC.w) * dot(v0, N) * N; let a = CTS.x + CTS.y * z.x * z.x; let s2 = a * a + 0.18 * fp * fp; let w = 0.30 + 0.70 * z.z * z.z; let l = v + a * 1.5 * (fract(r * 91.7) - 0.5); /* ikinci lob: biçimi yuvarlak değil */
    o = max(o, w * a * a / s2 * max(exp(-dot(v, v) / s2), CTS.z * exp(-1.6 * dot(l, l) / s2))); }
  return o;
}
/** İNCE TANE. 0,3–0,6 mm bandında L* sapması burunda hedefin 0,75'i, sağ yanağın üstünde 0,65'i idi (sol yanak denk): yalnız kabartı. xy: burun, sağ yanak (eğim, mm / mm); boyu (mm). */
const CTT = vec3f(0.020, 0.030, 0.19);
fn cocukTen(d: Deri, uv: vec2f, fp: f32, ten: f32) -> Deri {
  if (dA.agr.x <= 0.0 || ten <= 0.0) { return d; } let g = 400.0 * uv; if (g.x < 108.0 || g.x > 292.0 || g.y < 196.0 || g.y > 296.0) { return d; }
  var e = vec2f(0.0); for (var i = 0u; i < CTN; i++) { let q = (g - CTY[i].xy) / CTY[i].z; let r = dot(q, q); if (r < 9.0) { e += (exp(-r) - 0.0001234) * CTR[i]; } }
  var goz = clamp((g.y - 254.0) / 9.0, 0.0, 1.0) * clamp((abs(g.x - 199.0) - 15.0) / 7.0, 0.0, 1.0); goz = goz * goz * (3.0 - 2.0 * goz); e *= 1.0 - goz;
  var o = d; let w = dA.agr.x * ten;
  let yer = ctYer(g); let b = smoothstep(24.0, 14.0, abs(g.x - 200.0)) * smoothstep(222.0, 232.0, g.y) * smoothstep(284.0, 270.0, g.y); let y = smoothstep(212.0, 226.0, g.x) * smoothstep(284.0, 262.0, g.x) * smoothstep(206.0, 220.0, g.y) * smoothstep(260.0, 250.0, g.y);
  let k = w * mix(CTT.x * b, CTT.y, y) * smoothstep(0.75, 0.35, fp) * smoothstep(0.08, 0.20, fp); /* yakında kubbe hücreleri var */
  if (max(yer, 20.0 * k) > 0.02 && ypVar()) { let D = kbDesen(uv, kbP, 0); if (yer > 0.02) { e += ctCil(D, yer, fp) * CTC.y * vec2f(1.0, CTC.z); }
    if (k > 0.0004) { let G = k * kbGur(D.X / CTT.z, dA.tohum ^ 821u).g; let A = dPk(4, uv).xyz * 3.0 - vec3f(0.0, 1.5, 0.0); o.egim += olc(A, kbEgim(G, D, A, 0)) / max(vec2f(length(A.xy), length(A.yz)), vec2f(0.2)); } }
  { /* dikişte parıltı da kabarıyordu (1,0 → 1,6 → 0,8; pürüz 0,36 → 0,18): sınır boyunca ak kırıntı dizisi */ let y_ = g.y - max(249.0, 268.0 - 0.82 * (abs(g.x - 198.6) - 14.0)) + 1.5; let q = w * exp(-y_ * y_ / 16.0) * smoothstep(145.0, 154.0, g.x) * smoothstep(183.0, 174.0, g.x); o.parlak *= 1.0 - 0.42 * q; o.egim *= 1.0 - 0.35 * q; }
  o.melanin *= exp(w * e.x); o.kan *= exp(w * e.y); return o;
}
