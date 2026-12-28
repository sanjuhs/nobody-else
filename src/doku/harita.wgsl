// Haritalar (çizim geçişleri, bir kez): T1 kırışık yüksekliği, H2 kabartı + gözenek, T2 eğim momentleri, T3 melanin / kan / yağ / sakal.
struct U { n: u32, c: f32, tohum: u32, karo: u32, /** çil koyuluğu, alaca genliği */ cil: f32, alaca: f32, /** T1 ve T3'te hücre başına teksel */ k1: f32, k3: f32, /** dudak rengi: melanin, kan, yağ; dudakta kuru pul */ dudak: vec4f, /** kırışık karosunun köşesi (mm), tekseli (mm); hedefin piksel kayması */ kay: vec4f, /** kubbe kabartısının boyu (mm) */ kubbe: f32, kubRenk: f32, kubYag: f32, /** kan alacasının melaninle ortaklığı */ ortak: f32, /** 3 mm'den ince renk oynamasının payı: 1 eski hâl, 0,1 renk yavaş (ayrıntı kabartıdan) */ benek: f32, /** çapraz tümsek takımının payı */ capraz: f32, /** ter ve yağın ince lekesi */ yagInce: f32, /** 2–4 mm'lik yumuşak leke (ln) */ leke2: f32 }
struct Izler { mel: f32, kan: f32, h: f32, maske: f32, /** yaşla beliren leke, kılcal damar */ leke: f32, damar: f32 }
struct Parca { a: vec2f, b: vec2f, Da: f32, Db: f32, w: f32, p: f32, id: f32, /** 1: kopmayan uzun oluk */ surek: f32, y: f32, z: f32 }
struct Iz { a: vec2f, b: vec2f, r: f32, kenar: f32, mel: f32, kan: f32, h: f32, girinti: f32, maske: f32, id: f32 }
@group(0) @binding(0) var<uniform> u: U;
@group(0) @binding(1) var P: texture_2d_array<f32>; // yön, çizgi, kırışık, gözenek
@group(0) @binding(2) var orn: sampler;
@group(0) @binding(3) var<storage, read> D: array<u32>;
@group(0) @binding(4) var<storage, read> H: array<vec4u>;
@group(0) @binding(5) var B: texture_2d_array<f32>; // ince kırışık (aralık, D1, eşik), renk tabanı (mel, kan, yağ, sakal)
@group(0) @binding(6) var<storage, read> pk: array<vec2u>;   // karo → (ilk, sayı)
@group(0) @binding(7) var<storage, read> pi: array<u32>;
@group(0) @binding(8) var<storage, read> pl: array<Parca>;
@group(0) @binding(9) var<storage, read> ik: array<vec2u>;
@group(0) @binding(10) var<storage, read> ii: array<u32>;
@group(0) @binding(11) var<storage, read> il: array<Iz>;
@group(0) @binding(12) var K: texture_2d<f32>;
@group(0) @binding(13) var<storage, read> G: array<u32>;
@group(0) @binding(14) var KA: texture_2d_array<f32>; // yükseklik dizisi (kırışık karoları)
fn olcu(uv: vec2f) -> vec3f { return textureSampleLevel(P, orn, uv, 4, 0.0).xyz; }
@vertex fn tam(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
fn boy() -> f32 { return f32(u.n) * u.c; }
fn karoNo(x: vec2f) -> u32 { let k = min(vec2u(max(x, vec2f(0.0)) / boy() * f32(u.karo)), vec2u(u.karo - 1u)); return k.y * u.karo + k.x; }
fn parcaya(x: vec2f, a: vec2f, b: vec2f) -> vec2f { let ab = b - a; let t = clamp(dot(x - a, ab) / max(dot(ab, ab), 1e-9), 0.0, 1.0); return vec2f(distance(x, a + t * ab), t); }
// kesit: dipte keskin, iki kıyıda 0,12·D kabarıklık.
fn kesit(x: f32, w: f32, p: f32) -> f32 { return 0.78 * exp(-pow(sqrt(x * x + 0.0036 * w * w) * 3.0 / w, p)) + 0.22 * exp(-x * x / (0.8 * w * w)); } // ikinci pay: omuzdaki yumuşak iniş
@fragment fn kirisik(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let tb = u.kay.z; let x0 = u.kay.xy + q.xy * tb; let uv = x0 / boy(); let A = olcu(uv); let g1 = gur(x0 / 1.7, u.tohum ^ 31u).x; let g2 = gur(x0 / 1.7 + 5.5, u.tohum ^ 32u).x; let g3 = gur(x0 / 0.5, u.tohum ^ 33u).x; let g4 = gur(x0 / 0.5 + 5.5, u.tohum ^ 34u).x; let x = x0 + 0.13 * vec2f(g1, g2) + 0.05 * vec2f(g3, g4);
  let Dmax = 1.7; var carp = 1.0; var kab = 0.0; let k = pk[karoNo(x0)]; var id = -1.0; var en = 1e9; var de = 0.0; var ew = 1.0; var ep = 1.0; var es = 0.0; let oyn = 1.0 + 0.22 * g3 + 0.25 * g1;
  for (var i = 0u; i <= k.y; i++) { var s: Parca; if (i < k.y) { s = pl[pi[k.x + i]]; }
    if (i == k.y || s.id != id) { if (id >= 0.0 && en < 3.2 * ew) { let d = de * mix(oyn, 1.0 + 0.1 * g1, es); carp *= 1.0 - min(0.95, d * kesit(en, ew, ep) / Dmax); let z = (en - 1.25 * ew) / (0.6 * ew); kab += 0.12 * d * exp(-z * z); } id = s.id; en = 1e9; }
    if (i < k.y) { let r = parcaya(vec2f(0.0), olc(A, s.a - x), olc(A, s.b - x)); if (r.x < en) { en = r.x; ew = sqrt(s.w * s.w + tb * tb); de = mix(s.Da, s.Db, r.y) * s.w / ew; ep = s.p; es = s.surek; } } }
  let b = textureSampleLevel(B, orn, uv, 0, 0.0); var ince = 0.0;
  if (b.y > 0.002) { // faz gürültüsü (Tricard ve ark. 2019), kırışığa DİK dalga: tepeler kopmadan sürer, yer yer çatallanır; derinliği ayrı, yavaş bir alan verir
    let yn = yonu(textureSampleLevel(P, orn, uv, 0, 0.0).xy); let f = 1.0 / b.x; let hc = 2.6; /* ızgara her yerde aynı: bölge geçişinde dalga kopmaz */ let h0 = vec2i(floor(x / hc)); var t = vec2f(0.0);
    for (var yy = -1; yy <= 1; yy++) { for (var xx = -1; xx <= 1; xx++) { let hh = h0 + vec2i(xx, yy); for (var i = 0u; i < 3u; i++) { let hs = pcg3(vec3u(bitcast<vec2u>(hh), u.tohum ^ (400u + i))); let r = vec3f(hs >> vec3u(20u)) / 4096.0; let r2 = vec2f((hs.xy >> vec2u(8u)) & vec2u(4095u)) / 4096.0; let d = olc(A, x - (vec2f(hh) + r.xy) * hc); let ac = (r.z - 0.5) * 0.7; let n = vec2f(-yn.y * cos(ac) - yn.x * sin(ac), yn.x * cos(ac) - yn.y * sin(ac));
      let z = 2.0 * PI * (f * exp(0.95 * (r2.y - 0.5)) * dot(d, n) + r2.x); t += exp(-PI * 0.3 * dot(d, d)) * vec2f(cos(z), sin(z)); } } }
    let alan = smoothstep(b.z - 0.3, b.z + 0.3, 0.5 + 0.9 * gur(x / 7.0, u.tohum ^ 35u).x); let en2 = 0.075 * b.x + 0.09 + 0.4 * tb; let z = atan2(t.y, t.x) / (2.0 * PI * f) / en2;
    ince = b.y * alan * exp(-z * z) * smoothstep(0.12, 0.6, length(t)) * clamp(0.5 + 1.5 * gur(x / 2.9, u.tohum ^ 36u).x + 0.7 * g1, 0.0, 1.25) * (1.0 + 0.4 * g3); }
  return vec4f((1.0 - cevrePay(uv)) /* göz çevresinin çizgileri: goz/cevre.wgsl */ * (-Dmax * (1.0 - carp) + kab - ince), 0.0, 0.0, 1.0);
}
// Leke, ben, damar, iz: aynı kimlikli parçalar birleşik (en yakını sayılır). 
fn izler(x: vec2f) -> Izler {
  let A = olcu(x / boy());
  var o = Izler(1.0, 1.0, 0.0, 0.0, 0.0, 0.0); let k = ik[karoNo(x)]; var id = -1.0; var en = 1e9; var e: Iz;
  for (var i = 0u; i <= k.y; i++) { var s: Iz; if (i < k.y) { s = il[ii[k.x + i]]; }
    if (i == k.y || s.id != id) { if (id >= 0.0 && en < e.r * 1.6 + 2.0 * e.kenar) { let g = (gur(x / max(0.4, e.r * 0.7) + id, u.tohum ^ 41u).x + 0.5 * gur(x / max(0.2, e.r * 0.25) + id, u.tohum ^ 42u).x) * e.girinti * e.r; let d = en + g; let c = 1.0 - smoothstep(-0.5 * e.kenar, 0.5 * e.kenar, d - e.r);
        let ic = 1.0 + 0.3 * gur(x / 0.6, u.tohum ^ 43u).x + 0.25 * gur(x / 2.0, u.tohum ^ 44u).x; if (e.mel < 0.0) { o.leke = max(o.leke, -e.mel * ic * c); } else { o.mel *= mix(1.0, e.mel * ic, c); } if (e.kan < 0.0) { o.damar = max(o.damar, -e.kan * c); } else { o.kan *= mix(1.0, e.kan, c); } o.maske = max(o.maske, e.maske * c); let z = max(0.0, d) / (e.r + e.kenar); o.h += e.h * pow(max(0.0, 1.0 - z * z), select(select(1.6, 0.7, e.h > 0.0), 2.0, e.kenar > e.r)) /* kenarı yarıçapından geniş olan kabartı (şakak damarı) yumuşak iner */; } id = s.id; en = 1e9; }
    if (i < k.y) { let r = parcaya(vec2f(0.0), olc(A, s.a - x), olc(A, s.b - x)).x; if (r < en) { en = r; e = s; } } }
  return o;
}
// Dudağa uzaklık (mm, + içeride), kenarı düzensiz.
// Dudakta kuru pul (0–1) ve arasındaki çukur: kırmızı kenara yakın, ıslak çizgiden uzak yerde öbek öbek.
fn pul(uv: vec2f, x: vec2f, d: f32) -> vec2f { let ic = smoothstep(0.2, 1.0, d) * smoothstep(1.2, 3.2, textureSampleLevel(B, orn, uv, 2, 0.0).x) * smoothstep(-0.3, 0.05, gur(x / 3.4, u.tohum ^ 57u).x); let z = gur(x / vec2f(0.75, 1.5), u.tohum ^ 53u).x + 0.5 * gur(x / 0.5, u.tohum ^ 54u).x; return ic * u.dudak.w * vec2f(smoothstep(0.06, 0.13, z), smoothstep(-0.1, -0.25, z)); }
fn dudagi(uv: vec2f, x: vec2f) -> f32 { return textureSampleLevel(B, orn, uv, 0, 0.0).w + 0.5 * gur(x / 2.3, u.tohum ^ 55u).x + 0.3 * gur(x / 0.8, u.tohum ^ 56u).x; }
// H2.r: hep duran kabartı; H2.g: gözenek (yalnız uzakta okunur)
// KUBBE: ince çizgi ağının arasında kalan, 0,5–1 mm'lik yumuşak tümsekler (yaşlı, yağlı derinin portrede tek tek parlayan yüzü). Komşu iki tohumun orta dikmesine uzaklıktan: ortası dolgun, arası dar oluk. −0,5 … 0,5.
/** r: 1 / ad, 1 / (2,3 · ad); sabit olarak verilir (bölme döngüde yapılırsa son bit oynar). */ fn kubbe(x: vec2f, A: vec3f, yn: vec2f, r: vec2f, uz: f32, t: u32) -> f32 {
  let p = x * r.x + 0.35 * gurIkiYer(x * r.y, x * r.y + 5.3, t, t); let i = vec2i(floor(p)); let f = p - floor(p); var d1 = 9.0; var d2 = 9.0; var id = 0.0;
  for (var y = -2; y <= 2; y++) { for (var k = -2; k <= 2; k++) { let r3 = kar(i + vec2i(k, y), t); let r = olc(A, vec2f(f32(k), f32(y)) + 0.02 + 0.96 * r3.xy - f); let u1 = dot(r, yn) / uz; let v1 = dot(r, vec2f(-yn.y, yn.x)); let d = u1 * u1 + v1 * v1; if (d < d1) { d2 = d1; d1 = d; id = r3.z; } else { d2 = min(d2, d); } } }
  let e = sqrt(d2) - sqrt(d1); return (0.35 + 0.6 * id) * (1.0 - exp(-e * select(5.0, 2.4, u.kubbe > 0.03))) - 0.3; // yaşlı deride tümsek yuvarlak: yamacı pikselden geniş olmalı ki ışığın yönü görünsün (dar olukta iki duvar birbirini götürür)
}
// Deri çizgisi boyunca uzun. Her yerde eş boyda ve eş belirginlikte olursa kum gibi durur (kör sınama): keskin sınırla kesilirse de yapıştırılmış pul gibi (ikinci kör sınama). Belirginliği ve boyu yavaş, yumuşak değişir; bazı yerde uzun ince çizgiye döner.
fn kubbeler(x: vec2f, A: vec3f) -> f32 {
  let p0 = textureSampleLevel(P, orn, x / boy(), 0, 0.0); let yn = yonu(p0.xy); let us = mix(1.0, 1.9, smoothstep(1.45, 1.95, p0.z)); /* yönü belirgin deride tümsek uzar: koşut ince çizgi görünüşü */ let t = u.tohum; let guc = 0.42 + 0.8 * smoothstep(-0.55, 0.65, gur(x / 9.0, t ^ 93u).x + 0.45 * gur(x / 3.8, t ^ 94u).x); let iri = smoothstep(-0.45, 0.45, gur(x / 10.0, t ^ 95u).x); let uzun = smoothstep(-0.25, 0.4, gur(x / 7.0, t ^ 96u).x);
  let y2 = select(yn, normalize(vec2f(0.64 * yn.x - 0.77 * yn.y, 0.77 * yn.x + 0.64 * yn.y)), u.capraz > 0.0);
  var q = vec3f(0.0); for (var n = 0; n < 3; n++) { q = vec3f(q.yz, kubbe(x, A, select(yn, y2, n == 2), select(select(1.0f / vec2f(0.85f, 2.3f * 0.85f), 1.0f / vec2f(1.25f, 2.3f * 1.25f), n == 1), 1.0f / vec2f(0.6f, 2.3f * 0.6f), n == 2), select(select(us * (2.3 + 3.0 * uzun), us * (2.6 + 2.0 * uzun), n == 1), 2.3 + 2.0 * u.capraz, n == 2), t ^ select(select(91u, 97u, n == 1), 92u, n == 2))); } return guc * 1.9 * (mix(q.x, q.y, iri) + 0.75 * (1.0 - 0.5 * iri) * q.z);
}
/** KULAK: UV orada yön yön 2–5 kat gerilir; doku derinin 3B yerinden (y3, mm) örneklenir, her yöne eş boyda kalır. 3B hücre: ortası dolgun, arası dar oluk; ortalaması ≈ 0. */
fn hucre3(p: vec3f, t: u32) -> f32 {
  let i = vec3i(floor(p)); let f = p - floor(p); var d1 = 9.0; var d2 = 9.0; var id = 0.0;
  for (var k = 0; k < 27; k++) { let o = vec3i(k % 3, (k / 3) % 3, k / 9) - 1; let g = vec3f(pcg3(bitcast<vec3u>(i + o) ^ vec3u(t, t * 7u, t * 13u)) >> vec3u(8u)) / 16777216.0; let r = vec3f(o) + 0.08 + 0.84 * g - f; let e = dot(r, r); if (e < d1) { d2 = d1; d1 = e; id = fract(g.x * 57.0 + g.y * 13.0); } else { d2 = min(d2, e); } }
  return (0.35 + 0.65 * id) * (1.0 - exp(-4.0 * (sqrt(d2) - sqrt(d1)))) - 0.38;
}
fn kulakPay(uv: vec2f) -> f32 { return textureSampleLevel(B, orn, uv, 4, 0.0).z; }
/** Kulağın gözeneği: 3B noktalar; yüzey noktanın ne kadar uzağından geçerse çukur o kadar küçük, onun için boyları kendiliğinden 3–4 kat değişir. Döner: çukur (0–1), noktanın sayısı (0–1). */
fn kulakGoz(y3: vec3f, ara: f32, t: u32) -> vec2f {
  let p = y3 / ara; let i = vec3i(floor(p)); let f = p - floor(p); var o = vec2f(0.0);
  for (var k = 0; k < 27; k++) { let c = vec3i(k % 3, (k / 3) % 3, k / 9) - 1; let g = vec3f(pcg3(bitcast<vec3u>(i + c) ^ vec3u(t, t * 7u, t * 13u)) >> vec3u(8u)) / 16777216.0; let e = length(vec3f(c) + g - f) * ara; let id = fract(g.x * 57.0 + g.y * 13.0); let s = 1.0 - smoothstep(0.1, 0.2 + 0.16 * id, e); if (s > o.x) { o = vec2f(s, id); } }
  return o;
}
fn kulakKab(y3: vec3f) -> f32 { let t = u.tohum; let yer = 0.55 + 0.9 * smoothstep(-0.35, 0.4, gur3(y3 / 7.0, t ^ 211u)); return yer * (0.055 * hucre3(y3 / 0.95, t ^ 212u) + 0.03 * hucre3(y3 / 0.55 + 3.7, t ^ 213u) - 0.075 * kulakGoz(y3, 1.15, t ^ 215u).x) + 0.075 * gur3(y3 / 2.6, t ^ 214u) + 0.04 * gur3(y3 / 1.3, t ^ 216u); }
/**
 * BOYUN: deri silindir gibi açılır, c = (65 mm × açı, y) ve doku o düzlemde kurulur (UV orada enine 2 kat gerilir). yon: derinin yönü (cos 2θ, sin 2θ; boyu = tutarlılık), portrelerden (boyunharita.ts).
 * Krep: yöne uzun, birbirini kesen küçük hücreler; üstünde koşut uzun ince çizgiler ve onları kesen seyrek ikinci aile. Döner: kabartı (mm).
 */
fn boyunCizgi(c: vec2f, aci: f32, ara: f32, uz: f32, en: f32, t: u32) -> f32 { // sabit on iki yönün en yakın ikisi: koordinat döndürülmez, desen bükülmez. Çizgi, uzatılmış gürültünün sıfır çizgisi: eni (mm) eğimle bölünerek sabit tutulur, derinliği boyunca değişir (yoksa boncuk boncuk, "kürdan" gibi durur)
  let k = fract(aci / 3.14159265 + 2.0) * 12.0; let i = floor(k); let f = smoothstep(0.25, 0.75, k - i); var s = 0.0;
  for (var n = 0u; n < 2u; n++) { let j = (u32(i) + n) % 12u; let w = select(1.0 - f, f, n == 1u); if (w < 0.01) { continue; } let a = f32(j) * 0.26179939; let e = vec2f(cos(a), sin(a)); let p = vec2f(dot(c, e) / uz, dot(c, vec2f(-e.y, e.x))) / ara + f32(j) * 7.31; let g = gur(p, t + j); let m = length(vec2f(g.y / uz, g.z)); let d = g.x * ara / max(m, 0.3) / en; let gu = gur(p * vec2f(0.75, 0.42) + 19.3, t + j + 40u).x; s += w * exp(-d * d) * smoothstep(0.1, 0.7, m) * (0.15 + 1.35 * smoothstep(-0.3, 0.5, gu)); }
  return s;
}
/** Kıvrımın dalgası: derinin yönüne uzun, yumuşak, işaretli gürültü (tepe +). Yön on iki sabit açının en yakın ikisidir (boyunCizgi gibi). */
fn boyunAci(aci: f32) -> f32 { return fract(aci / 3.14159265 + 2.0) * 12.0; }
fn boyunYer(c: vec2f, e: vec2f, ara: f32, uz: f32, j: u32) -> vec2f { return vec2f(dot(c, e) / uz, dot(c, vec2f(-e.y, e.x))) / ara + f32(j) * 7.31; }
/** Boynun dört dalgası (aralık 0,9 / 1,35 / 2,15 / 3,6 mm), gürültüsü tek metin. Açı ve yer her dalganın kendi sabitleriyle hesaplanır, sonra seçilir: sabitin kendisi seçilirse derleyicinin çarpan katlaması bozulur, son bit oynar. */
fn boyunDalga4(c: vec2f, a: f32, t: u32) -> vec4f { var o = vec4f(0.0);
  for (var m = 0; m < 4; m++) { let k = select(select(boyunAci(a + 0.1), boyunAci(a - 0.08), m == 1), select(boyunAci(a), boyunAci(a + 0.1), m == 3), m > 1); let i = floor(k); let f = smoothstep(0.2, 0.8, k - i); let tn = t ^ select(select(238u, 239u, m == 1), select(258u, 240u, m == 3), m > 1); var s = 0.0;
    for (var n = 0u; n < 2u; n++) { let j = (u32(i) + n) % 12u; let w = select(1.0 - f, f, n == 1u); if (w < 0.01) { continue; } let q = f32(j) * 0.26179939; let e = vec2f(cos(q), sin(q)); s += w * gur(select(select(boyunYer(c, e, 0.9, 6.0, j), boyunYer(c, e, 1.35, 4.8, j), m == 1), select(boyunYer(c, e, 2.15, 2.9, j), boyunYer(c, e, 3.6, 2.0, j), m == 3), m > 1), tn + j).x; } o = vec4f(o.yzw, s); }
  return o;
}
/** Kısa, yatık, kıvrık kıl ve kıl dibi: x = kıl (0–1), y = dip (çukur, 0–1). Yeri, boyu, eğriliği ve sıklığı düzensiz (hücre başına en çok bir kıl). */
fn boyunKil(c: vec2f, sik: f32, t: u32) -> vec2f {
  if (sik < 0.01) { return vec2f(0.0); } let ara = 1.55; let p = c / ara; let i = vec2i(floor(p)); var o = vec2f(0.0);
  for (var y = -2; y <= 2; y++) { for (var k = -2; k <= 2; k++) { let h = i + vec2i(k, y); let r = kar(h, t); if (r.z > sik) { continue; } let q = kar(h, t ^ 77u); let d = c - (vec2f(h) + r.xy) * ara; o.y = max(o.y, exp(-dot(d, d) / (0.012 + 0.03 * q.x * q.x)) * (0.35 + 0.65 * q.y));
    let a = -1.35 + 1.7 * gur((vec2f(h) * ara) / 19.0, t ^ 78u).x + 0.5 * (q.z - 0.5) + 0.55 * clamp(c.x / 9.0, -1.0, 1.0); let e = vec2f(cos(a), sin(a)); let u1 = dot(d, e); let boy1 = 0.8 + 1.5 * q.x * q.x + 0.5 * q.y; if (u1 < -0.1 || u1 > boy1) { continue; } let v = dot(d, vec2f(-e.y, e.x)) - (q.y - 0.5) * 0.8 * u1 * u1 / boy1; let en = 0.15 * (1.0 - 0.65 * u1 / boy1) + 0.02; o.x = max(o.x, exp(-v * v / (en * en)) * (0.4 + 0.6 * q.z)); } }
  return o;
}
/** Güneşin V'si: yakanın açıkta bıraktığı üçgen kızıl-esmer, çenenin altı ve yanlar soluk; kıyısı iki boyda gürültüyle kırılır (ln melanin, ln kan). */
fn boyunGunes(y3: vec3f) -> vec2f { let t = u.tohum; let q = 11.0 * gur3(y3 / 14.0, t ^ 261u) + 7.0 * gur3(y3 / 5.5, t ^ 262u) + 3.0 * gur3(y3 / 2.2, t ^ 263u); let v = smoothstep(5.0, -5.0, abs(y3.x) - 36.0 - 0.45 * (y3.y + 160.0) + q) * smoothstep(-124.0, -134.0, y3.y + q); let c = smoothstep(-118.0, -108.0, y3.y + q); return vec2f(0.13, 0.17) * (v - 0.45) - vec2f(0.14, 0.05) * c; }
fn boyunSik(y3: vec3f) -> f32 { let t = u.tohum; let yo = y3.y + 9.0 * gur3(y3 / 15.0, t ^ 251u) + 4.0 * gur3(y3 / 5.0, t ^ 252u); return (1.0 - 0.7 * smoothstep(38.0, 70.0, abs(y3.x) + 5.0 * gur3(y3 / 9.0, t ^ 255u))) * 0.58 * smoothstep(-141.0, -122.0, yo) * (0.5 + 0.9 * smoothstep(-0.35, 0.35, gur3(y3 / 9.0, t ^ 253u))) + 0.05 * smoothstep(-160.0, -140.0, yo); }
/** Döner: x = kabartı (mm), y = kıvrımın dalgası (−1…1; dibi koyu kızıl, tepesi soluk: renk pasosu okur). */
fn boyunAg(c: vec2f, yon: vec2f) -> vec2f {
  let t = u.tohum; let r = min(1.0, 1.6 * length(yon)); let aci = 0.5 * atan2(yon.y, yon.x + 1e-5); let n1 = gur(c / 13.0, t ^ 233u).x + 0.55 * gur(c / 5.2, t ^ 234u).x; let n2 = gur(c / 9.0, t ^ 235u).x; let n3 = gur(c / 7.0 + 4.7, t ^ 247u).x;
  // KREP YALNIZ YER YER: yavaş, düzensiz maske. Ön üst yarı (gırtlağın üstü) düzgün, kıllı; alt yarı ve yanlar kıvrımlı
  let alt = mix(0.3, 1.0, smoothstep(-122.0, -146.0, c.y + 8.0 * n2)); let yan = smoothstep(30.0, 75.0, abs(c.x)); let krep = max(alt, 0.8 * yan) * (0.62 + 0.45 * smoothstep(-0.35, 0.45, n1));
  // Bükme iki boyda: kıvrım aralığı hiçbir yerde eş kalmaz
  let w = c + 1.7 * gurIki(c / 8.5, t ^ 231u, t ^ 232u) + 0.12 * gurIki(c / 2.1, t ^ 236u, t ^ 237u); let a = aci + 0.4 * n2; 
  // Aynı yönde üç ayrı aralık, her birinin gücü kendi yavaş maskesiyle değişir: aralık hiçbir yerde eş kalmaz, kıvrımlar yine koşut akar (çapraz aileler çentik gibi duruyordu)
  let m1 = 0.6 + 0.65 * smoothstep(-0.4, 0.4, gur(c / 6.1, t ^ 256u).x); let m2 = 0.6 + 0.65 * smoothstep(-0.4, 0.4, gur(c / 7.7, t ^ 257u).x); let m3 = 0.6 + 0.65 * smoothstep(-0.4, 0.4, n3);
  let dl = boyunDalga4(w, a, t); let d1 = dl.x; let d2 = dl.y; let d4 = dl.z; let d3 = dl.w;
  let v0 = (0.7 * m1 * d1 + 0.8 * m2 * d2 + 0.42 * m3 * d4) * krep; let v = v0 / (1.0 + 0.7 * abs(v0)); let o = v - 0.45 * abs(v) + 0.09; // tepe geniş, dip dar; yumuşak sınır tek tek derin çukuru keser
  let l = boyunCizgi(w, a + 0.35, 1.5, 3.0, 0.24, t ^ 242u) * smoothstep(0.05, 0.6, n1) * smoothstep(-0.1, 0.4, n3) + 0.6 * boyunCizgi(w, a - 0.4, 2.3, 3.0, 0.3, t ^ 243u) * smoothstep(0.0, 0.5, -n3) * krep;
  let sol = mix(1.0, 1.25, smoothstep(10.0, 70.0, c.x)); /* sol yan güneş ve yatış: kırışık daha derin (portrede de) */
  return vec2f(sol * (BOY.x * o - BOY.y * l + BOY.z * d3) + BOYA * (0.6 * gur(c / 1.3, t ^ 241u).x + 0.5 * gur(c / 0.62, t ^ 249u).x), clamp(2.0 * o + 0.5 * d3 - 0.5 * l, -1.0, 1.0));
}
const BOY = vec4f(0.125, 0.034, 0.15, 0.0); /* yumuşak kıvrım, seyrek ince çizgi, geniş dalga: mm */ const BOYA = 0.03; /* yönsüz ince tümsek, mm */
const BOYR = vec4f(0.2, 0.42, 0.13, 2.1); /* kıvrımın dibi: ln melanin, ln kan; 1–2 mm kızıl leke; kıl: ln melanin */
fn boyunAc(y3: vec3f, yon: vec2f) -> vec2f { let a = atan2(y3.x, y3.z + 16.0); let ar = smoothstep(2.45, 2.65, abs(a)); var h = vec2f(0.0); if (ar < 1.0) { h += (1.0 - ar) * boyunAg(vec2f(65.0 * a, y3.y), yon); } if (ar > 0.0) { h += ar * boyunAg(vec2f(65.0 * (a - 3.14159265 * sign(a)) + 500.0, y3.y), yon); } return h; } /* ensenin ortası: dikiş görünmesin */
fn boyunOmuz(y3: vec3f) -> f32 { let yo = y3.y + 9.0 * gur3(y3 / 15.0, u.tohum ^ 242u) + 5.0 * gur3(y3 / 6.0, u.tohum ^ 264u); let sg = 0.32 * max(0.0, abs(y3.x) - 12.0); /* yana doğru daha yukarıda biter */ return max(smoothstep(-158.0, -180.0, yo - sg), smoothstep(52.0, 68.0, abs(y3.x) + 6.0 * gur3(y3 / 8.0, u.tohum ^ 265u)) * smoothstep(-114.0, -130.0, yo)); }
fn boyunKab(y3: vec3f, yon: vec2f) -> f32 {
  var h = boyunAc(y3, yon).x; let c = vec2f(65.0 * atan2(y3.x, y3.z + 16.0), y3.y); let kl = boyunKil(c, boyunSik(y3), u.tohum ^ 254u); h += 0.018 * kl.x - 0.07 * kl.y;
  let om = boyunOmuz(y3); if (om > 0.0) { let q = y3.xz + vec2f(0.31, -0.62) * y3.y; h = mix(h, 0.35 * h + 0.05 * gur(q / 3.1, u.tohum ^ 243u).x + 0.016 * gur(q / 1.1, u.tohum ^ 245u).x + 0.012 * gur(q / 0.6, u.tohum ^ 246u).x, om); } return h; // omuzda çizgi ve hücre yok (kapalı çokgen pul gibi duruyordu), yalnız yönsüz yumuşak tümsek
}
@fragment fn kabarti(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let x = q.xy * u.c / u.k3; let d = dudagi(x / boy(), x); var h = izler(x).h + 0.03 * gur(x / 3.6, u.tohum ^ 51u).x + select(1.0, 0.0, u.kubbe > 0.03) /* tümsek aynı dalga boyunda, yerini alır */ * (0.025 * gur(x / 1.5, u.tohum ^ 52u).x + 0.021 * gur(x / 0.75, u.tohum ^ 58u).x); let nb = textureSampleLevel(B, orn, x / boy(), 1, 0.0).w; if (nb > 0.01) { let b3 = textureSampleLevel(B, orn, x / boy(), 3, 0.0); h += nb * (boyunKab(b3.xyz, vec2f(b3.w, textureSampleLevel(B, orn, x / boy(), 4, 0.0).w)) - 0.03 * gur(x / 3.6, u.tohum ^ 51u).x); }
  let kb = textureSampleLevel(B, orn, x / boy(), 2, 0.0).w * u.kubbe * smoothstep(1.0, -0.6, d); let kw = kulakPay(x / boy()); if (kb > 0.0 && kw < 0.99 && nb < 0.99) { h += (1.0 - kw) * (1.0 - nb) * (1.0 - incePayi(x / boy())) * kb * kubbeler(x, olcu(x / boy())); } if (kw > 0.01) { h += kw * (kulakKab(textureSampleLevel(B, orn, x / boy(), 3, 0.0).xyz) - 0.03 * gur(x / 3.6, u.tohum ^ 51u).x); }
  if (d > -1.0) { let z = pul(x / boy(), x, d); h += 0.045 * z.x - 0.02 * z.y + 0.05 * exp(-((d + 0.5) / 0.9) * ((d + 0.5) / 0.9)); } // kuru pul, ince kabuk; kırmızı kenarın kendi sırtı
  return vec4f(h, 0.0, 0.0, 1.0);
}
fn yaraMi(uv: vec2f) -> f32 { return textureSampleLevel(K, orn, momentUv(uv, 0.5 * f32(textureDimensions(K).x)), 0.0).w; }
// H2.g'ye gözenek: görülen her gözeneğe bir dörtgen, teksel boyuyla süzülmüş kapalı formül (deri.wgsl ile aynı kayıt, aynı biçim). Toplayarak yazılır.
struct Goz { @builtin(position) y: vec4f, @location(0) x: vec2f, @location(1) @interpolate(flat) i: u32 }
@vertex fn gozdort(@builtin(vertex_index) v: u32, @builtin(instance_index) e: u32) -> Goz {
  let i = G[e]; let h = vec2u(i % u.n, i / u.n); let k = D[i]; let kose = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0))[v]; let r = 2.8 * (dugCap(k) / 2.6 * 1.4 + 0.3 * u.c / u.k3) / 0.85;
  let p = (vec2f(h) + dugYer(k)) * u.c + kose * r; let c = p / boy(); var o: Goz; o.y = vec4f(c.x * 2.0 - 1.0, 1.0 - 2.0 * c.y, 0.0, 1.0); o.x = p; o.i = i; return o;
}
@fragment fn gozenek(o: Goz) -> @location(0) vec4f {
  let ha = vec2i(vec2u(o.i % u.n, o.i / u.n)); let k = D[o.i]; let uv = o.x / boy(); let m0 = textureSampleLevel(P, orn, uv, 0, 0.0); let yn = yonu(m0.xy); let sp = u.c * u.c / (u.k3 * u.k3) / 12.0; let x = olc(olcu(uv), o.x - (vec2f(ha) + dugYer(k)) * u.c); let sk = gozSekil(ha, m0.w, yn, u.tohum); let s = dugCap(k) / 2.6; let a = dot(x, sk.xy); let b = dot(x, vec2f(-sk.y, sk.x)); let e1 = s * s * sk.z; let e2 = s * s / sk.z; var t = 0.0;
  for (var j = 0; j < 3; j++) { let nk = GOZ[j].x * GOZ[j].x; let v1 = e1 * nk + sp; let v2 = e2 * nk + sp; t -= dugDer(k) * dugDolu(ha, dugCap(k), u.tohum) * GOZ[j].y * sqrt(e1 * e2 / (v1 * v2)) * nk * exp(-0.5 * (a * a / v1 + b * b / v2)); }
  return vec4f(t * (1.0 - yaraMi(uv)), 0.0, 0.0, 1.0);
}
// ÇİZGİ SÖZLÜĞÜ (sozluk.ts): çizgi parçaları; her parçaya bir dörtgen. Karışım "en küçük": kesişen, çatallanan, uç uca gelen oluk iki kez derinleşmez. Sonra kalıcı kabartıya eklenir (`ekle`).
struct Cizik { ab: vec4f, sayi: vec4f }
@group(0) @binding(15) var<storage, read> sz: array<Cizik>;
struct Szk { @builtin(position) y: vec4f, @location(0) x: vec2f, @location(1) @interpolate(flat) i: u32 }
@vertex fn szdort(@builtin(vertex_index) v: u32, @builtin(instance_index) e: u32) -> Szk {
  let a = sz[e]; let k = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0))[v]; let m = 0.5 * (a.ab.xy + a.ab.zw); let A = olcTers(olcu(m / boy())); let q = a.ab.zw - a.ab.xy; let l = max(length(q), 1e-4); let d = q / l; let r = (1.3 * a.sayi.z + 2.0 * u.c / u.k3) * (max(abs(A.x), abs(A.z)) + abs(A.y));
  let x = m + k.x * (0.5 * l + r) * d + k.y * r * vec2f(-d.y, d.x); let c = x / boy(); return Szk(vec4f(c.x * 2.0 - 1.0, 1.0 - 2.0 * c.y, 0.0, 1.0), x, e);
}
@fragment fn sozluk(o: Szk) -> @location(0) vec4f {
  let a = sz[o.i]; let A = olcu(o.x / boy()); let r = parcaya(vec2f(0.0), olc(A, a.ab.xy - o.x), olc(A, a.ab.zw - o.x)); let s = a.sayi.z / 2.355; let v = s * s + u.c * u.c / (u.k3 * u.k3) / 12.0; return vec4f(-mix(a.sayi.x, a.sayi.y, r.y) * s / sqrt(v) * exp(-0.5 * r.x * r.x / v), 0.0, 0.0, 1.0);
}
// UZUN OLUK MASKESİ: kopmayan kırışığın (egriler.ts) çevresinde ölçülmüş atomlar söner; r = oluk, g = bilinen ben (koyu kalır).
@fragment fn olukM(o: Szk) -> @location(0) vec4f {
  let a = sz[o.i]; let A = olcu(o.x / boy()); let r = parcaya(vec2f(0.0), olc(A, a.ab.xy - o.x), olc(A, a.ab.zw - o.x)); if (a.sayi.w > 0.0) { return vec4f(0.0, 1.0 - smoothstep(a.sayi.w, a.sayi.w + 0.6, r.x), 0.0, 0.0); }
  let pay = mix(a.sayi.x, a.sayi.y, r.y); return vec4f(pay * (1.0 - smoothstep(0.4, 1.1, r.x)), 0.0, select(0.0, pay * (1.0 - smoothstep(1.6, 3.8, r.x)), a.sayi.w < 0.0), 0.0); // b: göz altı ağının geniş çevresi, pütür söner
}
@group(0) @binding(18) var OM: texture_2d<f32>;
const ATOM_PAY = 0.42; /* ölçülmüş kabartı atomlarının kalan payı; gerisi hücre ağının */ const MOZ_PAY = 0.25; /* eski parıltı kıran tepecikleri: aynı işi artık hücre ağı yapıyor; ikisi üst üste yakında kıvrık kabartma öbeği gibi duruyordu */ const AG_GUC = 1.9; const AG_RENK = vec2f(0.42, 0.32); /* oluğun koyuluğu: ln melanin, ln kan */
const NOKTA_SINIR = 12.0; /* renk atomlarının koyulaştırması en çok bu kadar ΔL* (bilinen benler dışında) */ const NOKTA_KIZIL = 0.2; /* melaninden kana geçen pay */
// ÖĞRENCİ (ogrencikur.ts): ölçülmüş cilt, sayılardan. Önce atomlar geçici dokuya toplanır, sonra ızgara ve kalan ince güç (yönlü gürültü) eklenip payı kadar bizim kabartımızın / rengimizin yerini alır.
struct Atom { y: vec4f /* x, y (mm), yön */, s: vec4f /* kesit σ, yarı boy (mm), iki genlik: kabartıda çift ve tek kesit (mm), renkte ln melanin ve ln kan */ }
@group(0) @binding(16) var<storage, read> at: array<Atom>;
@group(0) @binding(17) var OG: texture_2d_array<f32>;
struct Atk { @builtin(position) y: vec4f, /** boyuna (u: −1 … 1), enine (σ) */ @location(0) p: vec2f, @location(1) @interpolate(flat) g: vec2f }
@vertex fn atdort(@builtin(vertex_index) v: u32, @builtin(instance_index) e: u32) -> Atk {
  let a = at[e]; let k = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0))[v]; let d = a.y.zw; let tb = u.c / u.k3; let se = sqrt(a.s.x * a.s.x + tb * tb / 12.0); /* tekselin ortalaması: hafif kipte ince atom basamak yapmasın */ let x = (a.y.xy + k.x * a.s.y * d + k.y * 6.0 * se * vec2f(-d.y, d.x)) / boy(); return Atk(vec4f(x.x * 2.0 - 1.0, 1.0 - 2.0 * x.y, 0.0, 1.0), vec2f(k.x, 6.0 * k.y), a.s.zw * a.s.x / se);
}
fn atPen(u: f32) -> f32 { let p = max(0.0, 1.0 - u * u); return p * p; }
@fragment fn atomH(o: Atk) -> @location(0) vec4f { let q = o.p.y * o.p.y; let e = exp(-0.5 * q); return vec4f(atPen(o.p.x) * (o.g.x * (e - 0.5 * exp(-0.125 * q)) + o.g.y * o.p.y * e), 0.0, 0.0, 0.0); }
@fragment fn atomR(o: Atk) -> @location(0) vec4f { return vec4f(atPen(o.p.x) * exp(-0.5 * o.p.y * o.p.y) * o.g, 0.0, 0.0); }
fn izg(uv: vec2f, k: i32) -> vec4f { // kübik B-eğri, dört doğrusal okumayla
  let n = f32(textureDimensions(OG).x); let z = uv * n - 0.5; let i = floor(z); let f = z - i; let w0 = (1.0 - f) * (1.0 - f) * (1.0 - f) / 6.0; let w1 = (f * f * (3.0 * f - 6.0) + 4.0) / 6.0; let w3 = f * f * f / 6.0; let w2 = 1.0 - w0 - w1 - w3; let g0 = w0 + w1; let g1 = w2 + w3; let a = (i - 0.5 + w1 / g0) / n; let b = (i + 1.5 + w3 / g1) / n;
  return g0.y * (g0.x * textureSampleLevel(OG, orn, a, k, 0.0) + g1.x * textureSampleLevel(OG, orn, vec2f(b.x, a.y), k, 0.0)) + g1.y * (g0.x * textureSampleLevel(OG, orn, vec2f(a.x, b.y), k, 0.0) + g1.x * textureSampleLevel(OG, orn, b, k, 0.0));
}
// Yöne uzun gürültü (sapması 1): beyaz noktaların yönlü Gauss ortalaması. Koordinatı döndürmek parmak izi gibi halka, ince kafesli `gur` düz çizik çıkarıyordu.
fn yonGur(x: vec2f, yn: vec2f, ad: f32, uz: f32, t: u32) -> f32 { return yonGurP(x / (0.55 * ad), yn, 1.0 / uz, t); }
/** p: yer / (0,55 · ad), ru: 1 / uz. Döngüyle çağıranlar ikisinin çarpanını sabit olarak yazar (`1.0f / vec2f(0.55f * ad, uz)`), sonra seçer: bölme döngüde yapılırsa derleyicinin katlaması değişir, son bit oynar (kartta görüldü). */ fn yonGurP(p: vec2f, yn: vec2f, ru: f32, t: u32) -> f32 {
  let i = vec2i(floor(p)); let f = p - floor(p) - 0.5; var s = 0.0; var k = 0.0;
  for (var b = -3; b <= 3; b++) { for (var a = -3; a <= 3; a++) { let d = vec2f(f32(a), f32(b)) - f; let u1 = dot(d, yn) * ru; let v1 = dot(d, vec2f(-yn.y, yn.x)); let w = exp(-1.1 * (u1 * u1 + v1 * v1)); s += w * (kar(i + vec2i(a, b), t).x - 0.5); k += w * w; } }
  return s * 3.4641 / sqrt(k);
}
/** Mozaik: parlamayı gözenek boyunda kıran 0,3–0,8 mm'lik tepecikler. Komşu iki tohumun orta dikmesi oluk, her tepecik kendi yönüne biraz eğik (kimi parlar, kimi sönük kalır). d: oluğun derinliği (mm). */
fn mozaik(x: vec2f, yn: vec2f, d: f32) -> f32 {
  if (d < 0.0005) { return 0.0; } let boyu = 0.58; let q = x / boyu + 0.25 * gurIki(x / 0.9, u.tohum ^ 115u, u.tohum ^ 116u); let i = vec2i(floor(q)); let f = q - floor(q); var d1 = 9.0; var d2 = 9.0; var r1 = vec2f(0.0); var r2 = r1; var id = vec3f(0.0);
  for (var j = -1; j <= 1; j++) { for (var k = -1; k <= 1; k++) { let r = kar(i + vec2i(k, j), u.tohum ^ 117u); let v = vec2f(f32(k), f32(j)) + 0.1 + 0.8 * r.xy - f; let e = dot(v, v); if (e < d1) { d2 = d1; r2 = r1; d1 = e; r1 = v; id = kar(i + vec2i(k, j), u.tohum ^ 118u); } else if (e < d2) { d2 = e; r2 = v; } } }
  let b = boyu * dot(0.5 * (r1 + r2), normalize(r2 - r1 + vec2f(1e-6, 0.0))); /* oluğa uzaklık, mm */ let egik = 6.0 * boyu * dot(id.xy + id.yz - 1.0, r1) * smoothstep(0.0, 0.16, b); let guc = clamp(1.0 + 1.6 * gur(x / 3.2, u.tohum ^ 119u).x, 0.3, 1.9); var h = guc * (egik - exp(-b * b / 0.0144) + 1.1 * gur(x / 0.85, u.tohum ^ 120u).x);
  return d * h;
}
const DOLK = vec3f(0.004, 0.008, 0.006); /* boşluk dolgusu: kabartı, mm */ const DOLR = vec3f(0.17, 0.09, 0.10); /* ln melanin (tane), ln kan (tane), 2 mm'lik leke */
/** Kenar ışığının şeridini kesen uzun ince kırışıklar (mm): ~2 mm arayla, alnın köşesinden kulağa doğru aşağı eğik (portrede ölçüldü; UV'de u dışa, v yukarı). Tablonun mozaik sayısı 0,03'ü geçen yerde (parlak.ts FILM_YER), derinliği o sayı. */
fn kenarKirisik(x: vec2f, d: f32) -> f32 { let k = smoothstep(0.03, 0.05, d); if (k <= 0.0) { return 0.0; } let y = x + 0.6 * gurIki(x / 3.1, u.tohum ^ 111u, u.tohum ^ 112u); /* çizgi boyunca 6 kat gerilmiş düzlem: yonGur'un kendi boyu 2 mm'de kesilir, pul pul durur */ let b = vec2f(0.82 * y.x - 0.57 * y.y, 0.57 * y.x + 0.82 * y.y); let e = vec2f(0.66 * y.x - 0.75 * y.y, 0.75 * y.x + 0.66 * y.y); let a = yonGur(vec2f(b.x / 6.0, b.y), vec2f(1.0, 0.0), 0.95, 1.2, u.tohum ^ 113u); let c = yonGur(vec2f(e.x / 5.0, e.y), vec2f(1.0, 0.0), 0.6, 1.2, u.tohum ^ 114u); return -k * d * (exp(-2.6 * a * a) + 0.35 * exp(-2.6 * c * c) - 0.6); }
/** Kaş kuyruğundan elmacığa inen dolgun kıvrım (adamın sol yanı): dış-üst yüzü kenar ışığını tutar, portrede iki bakışta da ince gümüş çizgi. Ağda yok; burada yalnız kabartı (mm), dışa dik (2,6 mm), içe yayvan (7 mm). */
const KATM = 0.8;
fn katlanti(x: vec2f) -> f32 { let b = boy(); var p = array<vec2f, 6>(vec2f(0.612, 0.804), vec2f(0.622, 0.786), vec2f(0.634, 0.768), vec2f(0.649, 0.750), vec2f(0.667, 0.730), vec2f(0.690, 0.700)); var en = 1e9; var s = 0.0; var yol = 0.0;
  for (var i = 0; i < 5; i++) { let a = p[i] * b; let d = p[i + 1] * b - a; let t = clamp(dot(x - a, d) / dot(d, d), 0.0, 1.0); let q = x - a - t * d; let e = dot(q, q); if (e < en) { en = e; s = sign(d.x * q.y - d.y * q.x) * sqrt(e); yol = (f32(i) + t) / 5.0; } }
  if (en > 100.0) { return 0.0; } s += 0.5 * gur(x / 5.0, u.tohum ^ 121u).x; let uc = (0.9 + 0.3 * gur(x / 6.0, u.tohum ^ 122u).x) * smoothstep(0.08, 0.5, yol) * (1.0 - smoothstep(0.7, 1.0, yol)); return KATM * uc * select(1.0 - smoothstep(-2.0, 4.0, s), smoothstep(-11.0, -2.0, s), s < -2.0); }
@fragment fn ogrH(@builtin(position) q: vec4f) -> @location(0) vec4f { let x = q.xy * u.c / u.k3; let uv = x / boy(); var o = ogrenciH(q); let p6 = textureSampleLevel(P, orn, uv, 6, 0.0); let hc = smoothstep(0.5, 0.75, textureSampleLevel(P, orn, uv, 7, 0.0).y); var kk = (1.0 - hc) * kenarKirisik(x, p6.w); if (hc > 0.0 && p6.w > 0.03) { kk += hc * mozaik(vec2f(0.38 * dot(x, vec2f(0.82, -0.57)), 0.66 * dot(x, vec2f(0.57, 0.82))), vec2f(1.0, 0.0), p6.w); } /* film > ~0,6: kırışık yerine kırışık yönünde uzun hücre, 1,5 × 0,9 mm (elmacık üstü, burun sırtı) */ kk += katlanti(x); if (kk != 0.0) { o.w = max(o.w, 0.05); o.x += kk / o.w; } return o; } // saç çizgisinde öğrencinin payı söner, kırışık sönmez
fn ogrenciH(q: vec4f) -> vec4f {
  let x = q.xy * u.c / u.k3; let uv = x / boy(); let gg = izg4(uv); let g0 = gg.a; let g1 = gg.b; let yp = yerPay(x); let yn = yonu(textureSampleLevel(P, orn, uv, 0, 0.0).xy); // kalan güç: deri çizgisi boyunca uzun, 0,4–2 mm
  let ni = yonIki(x, yn, 1.0f / vec2f(0.55f * 0.85f, 1.6f), 1.0f / vec2f(0.55f * 1.6f, 1.6f), u.tohum ^ 107u, u.tohum ^ 108u); let n2 = 0.8 * ni.x + 0.6 * ni.y; let om = textureLoad(OM, vec2i(q.xy), 0); let ol = om.x; let g2 = gg.c; let g3 = gg.d; var dol = 0.0; if (g2.y > 0.01) { let yc = normalize(vec2f(0.82 * yn.x - 0.57 * yn.y, 0.57 * yn.x + 0.82 * yn.y)); let oy = 0.7 + 0.6 * smoothstep(-0.4, 0.4, gur(x / 6.0, u.tohum ^ 131u).x); var dn = vec3f(0.0); for (var n = 0; n < 3; n++) { let r = select(select(1.0f / vec2f(0.55f * 0.42f, 1.3f), 1.0f / vec2f(0.55f * 0.95f, 2.3f), n == 1), 1.0f / vec2f(0.55f * 1.15f, 2.2f), n == 2); dn = vec3f(dn.yz, yonGurP(x * r.x, select(yn, yc, n == 2), r.y, u.tohum ^ (132u + u32(n)))); } dol = clamp(g2.y, 0.0, 1.0) * oy * g2.z * (DOLK.x * dn.x + DOLK.y * dn.y + DOLK.z * dn.z); } return vec4f((1.0 - max(0.9 * ol, 0.8 * om.z)) * ATOM_PAY * (1.0 - 0.9 * incePayi(uv)) /* tek tek kısa kabarık atomlar yeni dokunun içinde kirli küme gibi duruyordu */ * mix(1.0, yp, 0.75) * clamp(g3.w, 0.0, 1.0) * textureLoad(K, vec2i(q.xy), 0).x + g0.w + (1.0 - mix(0.75, 0.35, clamp(om.z, 0.0, 1.0)) * ol) * (1.0 - incePayi(uv)) * yp * 0.3 * max(0.0, g2.x) * n2 + ince(uv, x, inceYer(uv, om.xyz), 1u).h + dol, 0.0, 0.0, clamp(g1.x, 0.0, 1.0));
}
/**
 * HÜCRE AĞI: derinin asıl ince dokusu. Birbirini kesen koyu oluklar küçük, düzensiz tümsekleri çevreler; hücre `yn` boyunca `uz` kat uzar. Tohumlar sabit kafeste, yalnız uzaklık ölçüsü döner: yön değişirken doku bükülmez.
 * s: hücre boyu (mm). Döner: x = oluk (0–1), y = ortalaması 0, sapması ≈ 1 yükseklik (oluk eksi).
 */
/** r: 1 / s, 1 / (1,3 · s), sabit. */ fn hucreAg(x0: vec2f, yn: vec2f, uz: f32, r: vec2f, t: u32) -> vec2f {
  let x = x0 * r.x + 0.22 * gurIki(x0 * r.y, t ^ 3u, t ^ 4u); let i = vec2i(floor(x)); let f = x - floor(x); let k = sqrt(uz); var d1 = 99.0; var d2 = 99.0; var r1 = vec2f(0.0); var r2 = r1; var h1 = vec2i(0); var h2 = h1;
  for (var b = -2; b <= 2; b++) { for (var a = -2; a <= 2; a++) { let h = i + vec2i(a, b); let v = vec2f(f32(a), f32(b)) + 0.08 + 0.84 * kar(h, t).xy - f; let q = vec2f(dot(v, yn) / k, dot(v, vec2f(-yn.y, yn.x)) * k); let e = dot(q, q); if (e < d1) { d2 = d1; r2 = r1; h2 = h1; d1 = e; r1 = q; h1 = h; } else if (e < d2) { d2 = e; r2 = q; h2 = h; } } }
  let b = dot(0.5 * (r1 + r2), normalize(r2 - r1 + vec2f(1e-5, 0.0))); let g = kar(h1 + h2, t ^ 5u); /* kenar iki hücrenin ortak malı: kimi derin, kimi neredeyse yok (hücreler birleşir) */ let o = (0.08 + 0.92 * g.x * g.x) * exp(-b * b / (0.012 + 0.016 * g.y)); let tepe = kar(h1, t ^ 6u).x - 0.5;
  return vec2f(o, (0.20 - o) / 0.24 + 0.55 * tepe * smoothstep(0.0, 0.22, b));
}
/** Bölgeye göre karışım: ince (0,8 mm), orta (1,3), iri (2,1). ol: 0 ince … 1 iri. */
fn agi(x: vec2f, yn: vec2f, a: f32, ol: f32) -> vec2f { let uz = 1.0 + 1.3 * clamp(a, 0.0, 0.75); let w = max(vec3f(0.02), vec3f(0.85 - 0.75 * ol, 0.75 - 0.25 * abs(ol - 0.5), 0.12 + 0.75 * ol)); let k = w / length(w); var a0 = vec2f(0.0); var a1 = a0; var a2 = a0; for (var n = 0; n < 3; n++) { a0 = a1; a1 = a2; a2 = hucreAg(x, yn, uz, select(select(1.0f / vec2f(0.7f, 1.3f * 0.7f), 1.0f / vec2f(1.15f, 1.3f * 1.15f), n == 1), 1.0f / vec2f(1.95f, 1.3f * 1.95f), n == 2), u.tohum ^ (151u + 10u * u32(n))); } return k.x * a0 + k.y * a1 + k.z * a2; }
/** Dağınık kızarıklık: seyrek, boyu ve tonu birbirinden başka lekeler (1–6 mm), kenarı düzensiz. Döner: ln kan, ln melanin. */
fn kizarik(x: vec2f) -> vec2f {
  let w = x + gurIki(x / 1.9, u.tohum ^ 181u, u.tohum ^ 182u) * 0.9 + 0.35 * gurIki(x / 0.7, u.tohum ^ 183u, u.tohum ^ 184u); let boyu = vec3f(2.6, 5.0, 10.0); let olas = vec3f(0.24, 0.42, 0.65); let genis = vec3f(0.27, 0.32, 0.40); let guc = vec3f(1.0, 0.85, 0.55); /* kanda ln 1 ≈ −6,7 L*, +4,8 a* */ var s = vec2f(0.0); let ob = clamp(0.8 + 1.6 * gur(x / 16.0, u.tohum ^ 185u).x, 0.15, 1.7);
  for (var n = 0; n < 3; n++) { let p = w / boyu[n] + f32(n) * 11.3; let i = vec2i(floor(p)); for (var j = 0; j < 9; j++) { let h = i + vec2i(j % 3 - 1, j / 3 - 1); let r = kar(h, u.tohum ^ (190u + u32(n))); if (r.z > olas[n] * ob) { continue; } let r2 = kar(h, u.tohum ^ (194u + u32(n))); let v = vec2f(h) + r.xy - p; let e = length(vec2f(v.x * (0.75 + 0.6 * r2.z), v.y)) / (genis[n] * (0.35 + 0.65 * r2.x)); let c = guc[n] * (0.3 + 0.7 * r2.y * r2.y) * (1.0 - smoothstep(0.0, 1.3, e)); s += vec2f(c * (1.0 - 0.6 * step(0.72, r2.z)), c * mix(0.5, 0.65, step(0.72, r2.z))); /* dörtte biri kahverengi */ } }
  return s;
}
/** İnce doku her yerde eş güçte olmasın: 1 cm'lik düz ve pütürlü yamalar (ortalaması ≈ 1). Kör bakışta "tekdüze pütür" ele veriyordu. */
/** Aynı yerde iki boyda `yonGur`, tek metinle; a, b: 1 / (0,55 · ad), 1 / uz. */ fn yonIki(x: vec2f, yn: vec2f, a: vec2f, b: vec2f, t1: u32, t2: u32) -> vec2f { var o = vec2f(0.0); for (var n = 0; n < 2; n++) { let r = select(a, b, n == 1); o = vec2f(o.y, yonGurP(x * r.x, yn, r.y, select(t1, t2, n == 1))); } return o; }
/** Izgaranın dört katmanı tek metinle. */ struct Izg4 { a: vec4f, b: vec4f, c: vec4f, d: vec4f }
fn izg4(uv: vec2f) -> Izg4 { var o = Izg4(vec4f(0.0), vec4f(0.0), vec4f(0.0), vec4f(0.0)); for (var n = 0; n < 4; n++) { o.a = o.b; o.b = o.c; o.c = o.d; o.d = izg(uv, n); } return o; }
fn yerPay(x: vec2f) -> f32 { let s = smoothstep(-0.5, 0.55, gur(x / 13.0, u.tohum ^ 141u).x + 0.5 * gur(x / 5.0, u.tohum ^ 142u).x); return mix(0.28 + s, 0.62 + 0.8 * s, smoothstep(282.0, 300.0, x.y)); } /* alında düz yama yok: gürültünün tohumu ortak, dört yaşta da ışıklı alnın ortası aynı yerde camlaşıyordu (ince L* gücü portrenin 0,4'ü) */
/**
 * İNCE KATMAN: derinin 1,2 mm'den ince dokusu tek yerde (hücre ağı, mozaik, yönlü ince gürültü, tane). Dışında kalan: kırışık, uzun çizgi, tek tek leke, geniş renk, ölçülmüş atomlar.
 * INCE_KIP 0: aşağıdaki eski katman. 1: `inceYeni` (deri.ts Secim.ince verir: { kod, bag }), `incePay` kadar; payın olmadığı bölgede eskisi sürer. Yeni katman gelince gözenek dörtgenleri ve kubbeler de payı kadar söner.
 */
struct Ince { /** kabartı, mm */ h: f32, /** Δln melanin */ mel: f32, /** Δln kan */ kan: f32, /** −1 … 1: yağ (parlaklık) */ yag: f32 }
struct InceYer { /** deri çizgisi */ yn: vec2f, /** yönlülük */ a: f32, /** öğrenci ızgarasının katmanları 1–3 */ g1: vec4f, g2: vec4f, g3: vec4f, /** uzun oluk maskesi */ om: vec3f, /** mozaiğin derinliği, mm */ moz: f32 }
const INCE_KIP = 1u;
/*INCE_YENI*/ fn inceYeni(uv: vec2f, x: vec2f) -> Ince { return Ince(0.0, 0.0, 0.0, 0.0); } fn incePay(uv: vec2f) -> f32 { return 0.0; } /*INCE_YENI_SON*/
fn incePayi(uv: vec2f) -> f32 { if (INCE_KIP == 0u) { return 0.0; } return clamp(incePay(uv), 0.0, 1.0) * (1.0 - kulakPay(uv)); }
fn inceYer(uv: vec2f, om: vec3f) -> InceYer { let p0 = textureSampleLevel(P, orn, uv, 0, 0.0); return InceYer(yonu(p0.xy), p0.z, izg(uv, 1), izg(uv, 2), izg(uv, 3), om, min(0.02, textureSampleLevel(P, orn, uv, 6, 0.0).w)); /* 0,02: krepe olukları açılmaz (altı kör bakan "solucan kabartma" dedi); göz altının ağı kirisik.ts'de */ }
/** ne: 1 kabartı, 2 renk, 3 ikisi (geçişler ayrı çizer; istenmeyen hesaplanmaz) */
fn inceEski(x: vec2f, y: InceYer, ne: u32) -> Ince {
  var o = Ince(0.0, 0.0, 0.0, 0.0); let ag = agi(x, y.yn, y.a, clamp(y.g3.y, 0.0, 1.0));
  if ((ne & 1u) > 0u) { let n = yonGur(x, y.yn, 0.38, 1.15, u.tohum ^ 101u); o.h = (1.0 - mix(0.75, 0.35, clamp(y.om.z, 0.0, 1.0)) * y.om.x) * yerPay(x) * (AG_GUC * max(0.0, y.g3.x) * ag.y + 0.45 * max(0.0, y.g1.y) * n + MOZ_PAY * (1.0 - 0.85 * y.om.z) * mozaik(x, y.yn, y.moz)); }
  if ((ne & 2u) > 0u) { /* tane yönsüz ve tek tekselden biraz iri: uzunu fırça izi, irisi bulanıklık gibi durur (kör sınama) */ var z = vec4f(0.0); for (var m = 0; m < 4; m++) { let r = select(select(1.0f / vec2f(0.55f * 0.36f, 1.0f), 1.0f / vec2f(0.55f * 0.8f, 1.2f), m == 1), select(1.0f / vec2f(0.55f * 0.42f, 1.0f), 1.0f / vec2f(0.55f * 1.0f, 1.2f), m == 3), m > 1); z = vec4f(z.yzw, yonGurP(x * r.x, y.yn, r.y, u.tohum ^ (103u + u32(m)))); } let n = 0.95 * z.x + 0.3 * z.y; let k = 0.9 * z.z + 0.44 * z.w;
    let c = AG_RENK * (ag.x - 0.2) * yerPay(x) * (1.0 - 0.5 * y.om.x) * smoothstep(0.0, 0.006, y.g3.x) * (1.0 + 70.0 * max(0.0, y.g3.x - 0.011)) + 0.5 * vec2f(1.15, 0.8) /* kalan ince renk */ * mix(1.0, yerPay(x + 40.0), 0.6) * max(vec2f(0.0), y.g1.zw) * vec2f(n, 0.46 * n + 0.89 * k); o.mel = c.x; o.kan = c.y; }
  return o;
}
fn ince(uv: vec2f, x: vec2f, y: InceYer, ne: u32) -> Ince {
  let w = incePayi(uv); if (w <= 0.0) { return inceEski(x, y, ne); } let b = inceYeni(uv, x); if (w >= 1.0) { return b; } let a = inceEski(x, y, ne); return Ince(mix(a.h, b.h, w), mix(a.mel, b.mel, w), mix(a.kan, b.kan, w), w * b.yag);
}
@fragment fn ogrR(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let x = q.xy * u.c / u.k3; let uv = x / boy(); let gg = izg4(uv); let g0 = gg.a; let g1 = gg.b; var a = clamp(gg.d.w, 0.0, 1.0) * textureLoad(K, vec2i(q.xy), 0).xy; let ol = textureLoad(OM, vec2i(q.xy), 0).xy; let ko = 8.4 * a.x + 8.0 * a.y; /* ΔL* */ if (ko > 0.0) { let sn = mix(NOKTA_SINIR, 16.0, ol.y); a *= (1.0 - 0.9 * ol.x) * sn * (1.0 - exp(-ko / sn)) / ko; let gec = NOKTA_KIZIL * (1.0 - ol.y) * max(0.0, a.x); a += vec2f(-gec, 1.05 * gec); } let bo = clamp(gg.c.y, 0.0, 1.0); if (bo > 0.01) { let yb = yonu(textureSampleLevel(P, orn, uv, 0, 0.0).xy); var l = vec4f(0.0); for (var n = 0; n < 4; n++) { let r = select(select(1.0f / vec2f(0.55f * 2.1f, 1.3f), 1.0f / vec2f(0.55f * 0.9f, 1.5f), n == 1), select(1.0f / vec2f(0.55f * 0.36f, 1.0f), 1.0f / vec2f(0.55f * 0.42f, 1.0f), n == 3), n > 1); l = vec4f(l.yzw, yonGurP(x * r.x, yb, r.y, u.tohum ^ (135u + u32(n)))); } a += bo * vec2f(DOLR.x * l.z + DOLR.z * (0.7 * l.x + 0.6 * l.y), DOLR.y * l.w + DOLR.z * (0.9 * l.x + 0.5 * l.y)); }
  let g3 = gg.d; let ic = ince(uv, x, inceYer(uv, textureLoad(OM, vec2i(q.xy), 0).xyz), 2u); let kz = clamp(g3.z, 0.0, 2.2) * (kizarik(x) - vec2f(0.08, 0.05) + vec2f(0.12 * gur(x / 6.0, u.tohum ^ 201u).x, 0.30 * gur(x / 7.5, u.tohum ^ 202u).x + 0.48 * gur(x / 2.6, u.tohum ^ 203u).x)); /* ikincisi: orta boy pembe / sarı alaca */
  let ort = textureSampleLevel(B, orn, uv, 4, 0.0).xy; /* orta boy renk, fotoğraftaki yerinde (ortaharita.ts) */
  return vec4f(exp(0.5 * (g0.xy + ort + a + vec2f(ic.mel, ic.kan) + kz.yx)), 0.0, clamp(g0.z, 0.0, 1.0));
}
@fragment fn ekle(@builtin(position) q: vec4f) -> @location(0) vec4f { return vec4f(textureLoad(K, vec2i(q.xy), 0).x, 0.0, 0.0, 0.0); }
fn dug(h: vec2i) -> u32 { if (any(h < vec2i(0)) || any(h >= vec2i(i32(u.n)))) { return 0u; } return D[u32(h.y) * u.n + u32(h.x)]; }
// H2.g'ye mikro çizgi ağı: hücre kaydından, deri.wgsl ile aynı kesit, teksel boyuyla süzülmüş. Portre uzaklığında tek tek çizgi değil, ağın sıklaşıp derinleştiği yerler görünür. Kaydı olmayan karoda boş kalır.
@fragment fn cizgi(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let p0 = q.xy * u.c / u.k3; let uv = p0 / boy(); let p = p0 + 0.075 * vec2f(gur(p0 / 0.42, u.tohum ^ 11u).x, gur(p0 / 0.42 + 37.7, u.tohum ^ 12u).x); let hc = vec2i(floor(p / u.c)); let n = i32(u.n); if (any(hc < vec2i(0)) || any(hc >= vec2i(n))) { return vec4f(0.0); }
  let kr = i32(KARO); let sf = i32(D[n * n + hc.y / kr * ((n + kr - 1) / kr) + hc.x / kr]) - 1; if (sf < 0) { return vec4f(0.0); } let h = H[sf * kr * kr + hc.y % kr * kr + hc.x % kr];
  let A = olcu(uv); let yn = yonu(textureSampleLevel(P, orn, uv, 0, 0.0).xy); let a = textureSampleLevel(P, orn, uv, 0, 0.0).z; let P1 = textureSampleLevel(P, orn, uv, 1, 0.0); let L = P1.x; let oy = olukYon(p, u.tohum); let sp = u.c * u.c / (u.k3 * u.k3) / 12.0 * A.x * A.z; let s1 = 0.042 * L; let s2 = 0.12 * L; let Dm = 3.0 * P1.y; var carp = 1.0;
  for (var i = 0u; i < 7u; i++) { let kod = (h[i / 2u] >> ((i % 2u) * 14u)) & 16383u; if (kod == 16383u) { continue; } let w = kod / 169u; let c = kod % 169u; let ha = hc + vec2i(i32(w % 9u) - 4, i32(w / 9u) - 4); let hb = ha + vec2i(i32(c % 13u) - 6, i32(c / 13u) - 6);
    let pa = (vec2f(ha) + dugYer(dug(ha))) * u.c; let pb = (vec2f(hb) + dugYer(dug(hb))) * u.c; let x = parcaya(vec2f(0.0), olc(A, pa - p), olc(A, pb - p)).x; let kn = kenarCarpan(ha, hb, u.tohum) * olukCarpan(pb - pa, oy); let gn = 0.75 + 0.4 * min(kn, 2.0); let v1 = s1 * s1 * gn * gn + sp; let v2 = s2 * s2 + sp;
    carp *= 1.0 - min(0.92, P1.y * kn * yonCarpan(olc(A, pb - pa), yn, a) / Dm * (0.55 * s1 * gn / sqrt(v1) * exp(-0.5 * x * x / v1) + 0.45 * s2 / sqrt(v2) * exp(-0.5 * x * x / v2))); }
  return vec4f(-Dm * (1.0 - carp) * (1.0 - yaraMi(uv)), 0.0, 0.0, 1.0);
}
// T2: bir moment tekseline düşen 4×4 yerde kırışık eğiminin E[px²], E[py²], E[px·py]'si; w = mikro çizgisiz yer (yara izi). 8 bit: √E / 2 ve ilişki katsayısı (ortak.wgsl: momentAc).
fn kirY(uv: vec2f) -> f32 { let kt = select(1, 2, u.k1 > 1.5 * u.k3) /* 1 ya da 4 kırışık karosu; katman sayısı hafif kipte yanıltıyor (yaş katmanları sonradan gelir) */; let k = karoda1(uv, kt); return textureSampleLevel(KA, orn, k.uv, k.k, 0.0).x; }
@fragment fn moment(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let tk = 2.0 * u.c / u.k3; let e = u.c / u.k1; let p = floor(q.xy - u.kay.w); var t = vec3f(0.0); let B0 = boy();
  for (var y = 0; y < 4; y++) { for (var x = 0; x < 4; x++) { let i = (p + (vec2f(f32(x), f32(y)) + 0.5) / 4.0) * tk; let g = vec2f(kirY((i + vec2f(e, 0.0)) / B0) - kirY((i - vec2f(e, 0.0)) / B0), kirY((i + vec2f(0.0, e)) / B0) - kirY((i - vec2f(0.0, e)) / B0)) / (2.0 * e); t += vec3f(g * g, g.x * g.y) / 16.0; } }
  let s = sqrt(t.xy); return vec4f(min(0.5 * s, vec2f(1.0)), 0.5 + 0.5 * clamp(t.z / max(s.x * s.y, 1e-9), -1.0, 1.0), izler((p + 0.5) * tk).maske);
}
// ÇİL: üç boyda gelişigüzel nokta; yoğunluk iki ölçekli bir kümelenme alanıyla oynar (döşeme hissi yok), boy, koyuluk ve kenar her birinde başka. 0–1.
fn cil(x: vec2f, A: vec3f, y3: vec3f, yog: f32) -> f32 {
  if (yog < 0.004) { return 0.0; } let t = u.tohum; let kume = clamp(0.55 + 1.7 * gur3(y3 / 12.0, t ^ 65u) + 1.2 * gur3(y3 / 4.5, t ^ 66u), 0.0, 1.7); let k1 = 0.45 * gur(x / 0.42, t ^ 67u).x; let boyu = array<vec3f, 3>(vec3f(1.05, 0.55, 0.65), vec3f(1.9, 0.42, 0.85), vec3f(3.7, 0.16, 1.0)); var s = 0.0;
  for (var k = 0u; k < 3u; k++) { let b = boyu[k]; let p = x / b.x + f32(k) * 17.3; let i = vec2i(floor(p));
    for (var j = 0; j < 9; j++) { let h = i + vec2i(j % 3 - 1, j / 3 - 1); let r = kar(h, t ^ (600u + k)); if (r.z > yog * kume * b.y) { continue; } let r2 = kar(h, t ^ (610u + k)); let e = length(olc(A, (vec2f(h) + r.xy - p) * b.x)) / (b.x * (0.11 + 0.17 * r2.x)) + k1; s = max(s, (1.0 - smoothstep(0.45, 1.35, e)) * b.z * (0.25 + 0.75 * r2.y)); } }
  return s;
}
// T3 = (√melanin, √kan, yağ, yaş kanalı: 0,5 + leke / 2 − damar / 2). Melanin ile kan ayrı tohumdan: ilişkileri < 0,3. Alaca gürültü lekesi değil: tabanda hafif dalga, üstünde seyrek çil, damar ağı.
@fragment fn renk(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let x = q.xy * u.c / u.k3; let uv = x / boy(); let A = olcu(uv); let z = izler(x); let t = u.tohum; let y3 = textureSampleLevel(B, orn, uv, 3, 0.0).xyz; let dd = dudagi(uv, x); let dk = smoothstep(-0.8, 0.7, dd); let b2 = textureSampleLevel(B, orn, uv, 2, 0.0); let orta = smoothstep(6.5, 0.8, b2.x); /* ağız çizgisine doğru koyulaşır */ let pu = dk * pul(uv, x, dd).x; let b = mix(textureSampleLevel(B, orn, uv, 1, 0.0), vec4f(u.dudak.x * mix(0.85, 1.2, orta), u.dudak.y * mix(0.86, 1.25, orta) * (1.0 - 0.5 * pu), u.dudak.z * (1.0 - 0.7 * pu), 0.0), vec4f(dk)); // kırmızı kenar deriye ~2 mm'de, düzensiz karışır; pul soluk ve mat
  let nb = textureSampleLevel(B, orn, uv, 1, 0.0).w * (1.0 - dk); var bl = vec2f(0.0); if (nb > 0.01) { let c = vec2f(65.0 * atan2(y3.x, y3.z + 16.0), y3.y); let om = 1.0 - boyunOmuz(y3); let kv = (0.35 + 0.65 * om) * boyunAc(y3, vec2f(textureSampleLevel(B, orn, uv, 3, 0.0).w, textureSampleLevel(B, orn, uv, 4, 0.0).w)).y; let kl = om * boyunKil(c, boyunSik(y3), t ^ 254u); let l1 = gur3(y3 / 2.1, t ^ 135u); let l2 = gur3(y3 / 1.1, t ^ 136u); bl = nb * (-BOYR.xy * kv + BOYR.z * vec2f(0.5 * l1 + 0.3 * l2, 1.3 * l1 + 1.4 * l2) + vec2f(BOYR.w * kl.x + 0.5 * kl.y, 0.35 * kl.y) + boyunGunes(y3)); }
  let av = b2.z * u.alaca; /* g3, g2: aşağıdaki bütün gürültüler [1 / boyu mm, tohumu] listesinden, tek döngüde; her çağrı ayrı derleniyordu */ var g3 = array<f32, 13>(); { let s = array<f32, 13>(1.0f / 6.5f, 1.0f / 2.6f, 1.0f / 8.0f, 1.0f / 3.0f, 1.0f / 11.0f, 1.0f / 4.1f, 1.0f / 1.6f, 1.0f / 7.0f, 1.0f / 5.0f, 1.0f / 1.4f, 1.0f / 2.4f, 1.0f / 9.0f, 1.0f / 4.0f); let z = array<u32, 13>(61u, 62u, 83u, 84u, 72u, 73u, 74u, 79u, 81u, 82u, 85u, 87u, 88u); for (var n = 0; n < 13; n++) { g3[n] = gur3(y3 * s[n], t ^ z[n]); } } var g2 = array<f32, 10>(); { let s = array<f32, 10>(1.0f / 0.9f, 1.0f / 0.5f, 1.0f / 0.6f, 1.0f / 2.3f, 1.0f / 5.0f, 1.0f / 1.4f, 1.0f / 1.2f, 1.0f / 1.7f, 1.0f / 0.6f, 1.0f / 1.0f); let z = array<u32, 10>(63u, 64u, 75u, 76u, 81u, 82u, 57u, 59u, 60u, 86u); for (var n = 0; n < 10; n++) { g2[n] = gur(x * s[n], t ^ z[n]).x; } } if (nb < 0.01) { bl += (1.0 - dk) * smoothstep(0.7, 0.95, av) * vec2f(0.1 * gur3(y3 / 1.5, t ^ 224u), 0.3 * gur3(y3 / 2.3, t ^ 223u) + 0.16 * gur3(y3 / 1.2, t ^ 225u)); } /* burun ve elmacık: 1–3 mm kızıl alaca (portrede a* oynaması bizimkinin 1,2–1,7 katıydı) */ let kn = (dd + 1.0) / 0.75; let sirt = 0.1 * exp(-kn * kn); /* kırmızı kenarın dışında 1–2 mm açık, ince sırt */
  let bs = 1.0 - 0.8 * nb; /* boyunda renk düz, dokuyu kabartı taşır (portrede ölçüldü) */ let iri = bs * (1.0 - 0.72 * min(1.0, u.ortak)); /* ortak alacada iri leke kısılır: fotoğrafta deri iri ölçekte düzgün */ let m = exp(iri * (0.28 * g3[0] + 0.65 * g3[1]) + mix(1.0, 0.35 + 0.9 * smoothstep(-0.25, 0.3, g3[2] + 0.4 * g3[3]), min(1.0, u.ortak)) /* ince benek öbek öbek, her yerde eş değil */ * u.benek * (0.85 * g2[0] + 0.75 * g2[1]) - 0.05) * (1.0 + u.cil * cil(x, A, y3, b2.y * (1.0 - dk)));
  let k = exp(bs * (0.45 + 0.55 * u.alaca) * (1.0 - 0.36 * min(1.0, u.ortak)) * ((0.6 + 0.45 * av) * g3[4] + (0.12 + 0.55 * av) * g3[5])); let ks = exp(bs * u.benek * ((0.45 + 0.55 * u.alaca) * (0.3 + 0.65 * av) * g3[6] + 0.85 * g2[2] - 0.07));
  let w = x + 0.9 * vec2f(g2[3], gur(x / 2.3 + 9.1, t ^ 77u).x); let n1 = 1.0 - min(1.0, abs(gur(w / 1.5, t ^ 71u).x) * 7.0); let n2 = 1.0 - min(1.0, abs(gur(w / 0.8, t ^ 78u).x) * 5.0); let ag = min(1.0, 0.2 + u.benek) * max(n1 * n1, 0.6 * n2 * n2) * av * smoothstep(0.02, 0.3, g3[7] + 0.12 * (av - 0.6)); // yüzeysel damar ağı: ince, yer yer
  let kw = kulakPay(uv); let kl = kw > 0.01; let y = exp((1.1 + 0.6 * u.ortak) * select(g2[4], g3[8], kl) + u.yagInce * select(g2[5], g3[9], kl) - 0.06); // ter ve yağ lekeli dağılır: parlama yer yer kopar
  let islak = dk * max(smoothstep(2.4, 0.4, b2.x + 0.5 * g2[6]), 0.96 * smoothstep(0.12, 0.3, g2[7] + 0.35 * g2[8]) * smoothstep(5.5 - 2.5 * u.dudak.w, 1.5, b2.x)); // ıslak iç çizgi + ona yakın yer yer ince film; dış yarı kuru ve mat
let fl = (1.0 - u.benek) * (1.0 - dk) * smoothstep(-0.05, 0.6, g3[10] + 0.12 * g2[9]) * smoothstep(-0.15, 0.3, g3[11] + 0.3 * g3[12]); // 2–4 mm'lik yumuşak kızıl-kahve lekeler, öbek öbek
  var ku = 0.0; if (kl) { var gk = array<f32, 6>(); { let s = array<f32, 6>(1.0f / 1.5f, 1.0f / 8.0f, 1.0f / 1.2f, 1.0f / 6.0f, 1.0f / 2.7f, 1.0f / 1.1f); let z = array<u32, 6>(217u, 218u, 219u, 226u, 220u, 221u); for (var n = 0; n < 6; n++) { gk[n] = gur3(y3 * s[n], t ^ z[n]); } } ku = kw * 0.6 * hucre3(y3 / 1.05, t ^ 212u); let g = kulakGoz(y3, 1.15, t ^ 215u); let g2 = kulakGoz(y3 / 1.8, 1.2, t ^ 222u); bl += kw * vec2f(0.24, 0.24) * g2.x * smoothstep(0.35, 0.6, g2.y); /* 0,5–1 mm kızıl-kahve nokta */ let be = smoothstep(0.18, 0.5, gk[0]) * smoothstep(-0.1, 0.35, gk[1]); bl += kw * vec2f(0.3 * g.x * (g.y - 0.25) + 0.36 * be + 0.08 * gk[2], 0.1 * g.x + 0.45 * gk[3] + 0.45 * gk[4] + 0.14 * gk[5]); } if (kw < 0.99 && nb < 0.99) { ku += (1.0 - kw) * (1.0 - nb) * (1.0 - dk) * b2.w * kubbeler(x, A); } let kk = max(0.3, ks); let kr = exp(-u.kubRenk * ku + 0.45 * u.leke2 * fl) * pow(kk, u.ortak); let kq = exp(-0.4 * u.kubRenk * ku + u.leke2 * fl); // tümseğin tepesi soluk ve yağlı, arası koyu
  let yw = x.x / 1.5 + 0.55 * gur(x / vec2f(2.6, 5.0), t ^ 151u).x; let yr = abs(fract(yw + 0.35 * gur(vec2f(x.x / 2.2, x.y / 9.0), t ^ 152u).x) - 0.5) * 1.5; let yar = dk * smoothstep(0.16, 0.03, yr) * smoothstep(-0.25, 0.35, gur(vec2f(floor(yw + 0.5) * 3.7, x.y / 4.0), t ^ 153u).x + 0.12); /* dudağın dikey ince yarıkları: koyu, kesik kesik */
  return vec4f(exp(0.35 * yar) * sqrt(clamp(b.x * m * kr * exp(bl.x) * z.mel * (1.0 - sirt), 0.0, 1.0)), exp(0.28 * yar) * sqrt(clamp(b.y * k * pow(kk, 1.0 - 0.22 * u.ortak) * kq * exp(bl.y) * z.kan * (1.0 - 0.35 * sirt), 0.0, 1.0)), max(clamp(0.88 * b.z * y * exp(u.kubYag * ku), 0.0, 0.88), islak), /* 1 = ıslak */ 0.5 + 0.5 * z.leke - 0.5 * clamp(max(z.damar, 0.45 * ag * (1.0 - 0.8 * kw) /* kulakta UV gerili: damar ağı mor çizgi çizgi uzuyordu */), 0.0, 1.0));
}
// Renk ve moment dizisinde r, g karekök kodlu: karelerinin ortalaması alınır.
@fragment fn mip8(@builtin(position) q: vec4f) -> @location(0) vec4f { let i = vec2i(q.xy) * 2; let m = vec2i(textureDimensions(K)) - 1; var t = vec4f(0.0); for (var k = 0; k < 4; k++) { let c = textureLoad(K, min(i + vec2i(k & 1, k >> 1), m), 0); t += 0.25 * vec4f(c.xy * c.xy, c.zw); } return vec4f(sqrt(t.xy), t.zw); }
@fragment fn mip(@builtin(position) q: vec4f) -> @location(0) vec4f { let i = vec2i(q.xy) * 2; let m = vec2i(textureDimensions(K)) - 1; return 0.25 * (textureLoad(K, min(i, m), 0) + textureLoad(K, min(i + vec2i(1, 0), m), 0) + textureLoad(K, min(i + vec2i(0, 1), m), 0) + textureLoad(K, min(i + vec2i(1, 1), m), 0)); }
