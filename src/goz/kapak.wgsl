// KAPAK, EKRAN KARTINDA. İşlemci başvurusu `kapak_oynat.ts` (`kolon`, `tekKayma`, `agEgri`) ve `kapak.ts` (`siviAg`, `rafAg`, `pinarAg`); formüller aynı, sayıların anlamı orada.
// `//#ad` ile ayrılan her parça `ortak`ın arkasına eklenir ve ayrı geçiş olur (kapak_kart.ts). Uzunluk mm; boylam / enlem radyan; x dışa (sağ göz aynalı), yuva uzayına yazarken yön geri çevrilir.
struct Kapak { a: vec4f, b: vec4f, c: vec4f, d: vec4f, e: vec4f, f: vec4f, /** kapalı kapağın düzeltmesi, mm; sıkmada azalan payı */ z: vec4f };
/** h: üst iniş / 9,3, alt yükseliş / 12,6, alt yana / 12, sıvı şeridi yüksekliği; c: çevre kasılması, kaş mm, pınarın içe yeri mm, fizik bağlı 0/1; g: ışık ekseni (aynalı), yön ±1; m: göz merkezi (geri çekilmiş), m; w: geri çekilme, mm. */
struct Hal { h: vec4f, c: vec4f, g: vec4f, m: vec4f, /** yaşın kenarı: pınar payı, ön dudak / 12,6, dış köşenin sivriliği, alt dudak / 12,6 */ y: vec4f };
@bag var<uniform> hal: array<Hal, 2>;
@bag var<storage, read> yuzT: array<f32>; // ışık ekseniyle açının kosinüsü → göz yüzeyinin yarıçapı, 513
const KS = 73u; const EN = 96u; // zincirin köşesi, eğrinin noktası (kapak.ts EGRI_N)
fn kt(g: u32, r: u32, a: u32, j: u32) -> u32 { return ((g * 2u + r) * 2u + a) * KS + j; }
fn yum(a: f32, b: f32, x: f32) -> f32 { let t = clamp((x - a) / (b - a), 0.0, 1.0); return t * t * (3.0 - 2.0 * t); }
fn yuzeyR(c: f32) -> f32 { if (c <= 0.0) { return 11.6; } let u = min(1.0, c) * 512.0; let i = min(511u, u32(u)); return mix(yuzT[i], yuzT[i + 1u], u - f32(i)); }

//#kolon — kenar sütunları: üst j, yükselmiş ve kaymış alt j'nin üstüne iner. Fizik bağlıysa yanağın / kaşın çekişi kapağı da biraz sürükler (kapanma yine tam).
@bag var<storage, read> kenarT: array<vec4f>;
@bag var<storage, read_write> kenarY: array<vec4f>;
@bag var<storage, read> capaT: array<u32>;
@bag var<storage, read> dinlen: array<f32>;
@bag var<storage, read> girdi: array<f32>;
const KOSE = vec3f(1.0, 7.5, 0.3); const PIN = vec3f(4.0, 20.0, 0.62); const DKO = 14u; // kapak_oynat.ts KOSE_BOY, KOSE_ALT; PINAR_BOY, PINAR_ALT; DIS_BOY
fn cek(g: u32, a: u32, j: u32) -> vec2f {
  let v = 3u * capaT[(g * 2u + a) * KS + j]; var u = 1000.0 * vec3f((girdi[v] - dinlen[v]) * hal[g].g.w, girdi[v + 1u] - dinlen[v + 1u], girdi[v + 2u] - dinlen[v + 2u]); u *= min(1.0, 9.0 / max(1e-3, length(u)));
  let T = kenarT[kt(g, 0u, a, j)]; let s = sin(T.xy); let c = cos(T.xy); return vec2f(dot(u, vec3f(c.x, 0.0, -s.x)) / max(c.y, 0.4), dot(u, vec3f(-s.y * s.x, c.y, -s.y * c.x))) / 13.2;
}
/** Alt kenarın j. sütununun kayması (dudak payı dışında). */
/** Alt kenarın köşeden köşeye çizilen kirişin altındaki derinliği (enlem), kiriş boyunca yeri 0–1. */ fn kiris(g: u32, j: u32) -> vec2f { let a = kenarT[kt(g, 0u, 1u, 0u)].xy; let b = kenarT[kt(g, 0u, 1u, KS - 1u)].xy; let t = kenarT[kt(g, 0u, 1u, j)].xy; let s = (t.x - a.x) / (b.x - a.x); return vec2f(max(0.0, mix(a.y + kenarT[kt(g, 1u, 1u, 0u)].w, b.y + kenarT[kt(g, 1u, 1u, KS - 1u)].w, s) - t.y - hal[g].h.y * kenarT[kt(g, 0u, 0u, j)].w - kenarT[kt(g, 1u, 1u, j)].w), s); }
fn altK(g: u32, j: u32) -> vec2f { let H = hal[g]; var ca = vec2f(0.0); if (H.c.w > 0.5) { ca = 0.40 * cek(g, 1u, j); let q = 0.25 * (cek(g, 1u, 20u) + cek(g, 1u, 28u) + cek(g, 1u, 36u) + cek(g, 1u, 44u)); /* yanak kapağı tek yay olarak kaldırır (ortada en çok, köşelere söner); sütun sütun çekiş gülerken alt kenarı dışta basamak gibi kırıyor, 58'in kahkahasında irise S çizerek tırmanıyordu. 8'de hep; 58'de yalnız yanak 0,6 → 1,6 mm itince ve göz açıkken: dinlenen, kırpan, sıkılı göz aynı. c.w: 1 + 8'in payı; 58'in payı 2'nin üstünde gelir (ikisi bir arada olmaz) */ let x8 = H.c.w - 1.0; let yp = max(select(x8, 0.0, x8 > 1.0), max(x8 - 1.0, 0.0) * yum(0.6, 1.6, 13.2 * q.y) * (1.0 - yum(0.35, 0.80, H.m.w / 0.7)) * (1.0 - yum(0.45, 0.75, H.h.x))); if (yp > 0.001) { let kj = kiris(g, j); let km = kiris(g, 30u); let ko = max(1e-3, km.x); let r = 0.40 * q.y / ko; let u = clamp((1.0 - kj.y) / (1.0 - km.y), 0.0, 1.0); ca = mix(ca, vec2f(0.14 * q.x, kj.x - (1.0 - r) * mix(kj.x, min(kj.x, ko * u + 0.06 * u * (1.0 - u)), clamp(5.0 * r, 0.0, 1.0))), yp); } } let w = kenarT[kt(g, 0u, 0u, j)].w; let k1 = (1.0 + min(0.0, H.y.x)) * (1.0 - yum(KOSE.x, KOSE.y, f32(j))); let k2 = (1.0 - k1) * max(0.0, H.y.x) * (1.0 - yum(PIN.x, PIN.y, f32(j)));
  return vec2f(-H.h.z * yum(1.0 + 3.0 * H.y.z, 11.0 + 19.0 * H.y.z, f32(j)), H.h.y * (1.0 - yum(0.15, 0.6, H.h.x) * (1.0 - yum(2.0, 9.0, f32(j))))) * w + ca * w + vec2f(0.0, (k1 * KOSE.z + k2 * PIN.z) * max(0.0, kenarT[kt(g, 0u, 0u, j)].y - kenarT[kt(g, 0u, 1u, j)].y)); } // yana kayma köşede söner: kenar geri katlanmaz; iç köşede kapaklar açık gözde de buluşur
/** Kapanma yayı (kapak_oynat.ts kapanmaYayi; tablonun sonunda göz başına bir satır): iki kenar kapandıkça birlikte iner. */ fn yay(g: u32, j: u32) -> f32 { let kr = clamp(hal[g].m.w / 0.7, 0.0, 1.0) /* m.w = 0,7 · kırpma: aşağı bakışta değil */; let q = kr * kr; if (q <= 0.0) { return 0.0; } return q * (kenarT[(8u + g) * KS + j].x - kenarT[kt(g, 0u, 1u, j)].y - altK(g, j).y - kenarT[kt(g, 1u, 1u, j)].w); }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= 2u * KS) { return; } let g = id.x / KS; let j = id.x % KS; let H = hal[g]; var cu = vec2f(0.0); if (H.c.w > 0.5) { cu = 0.22 * (1.0 - clamp(H.h.x, 0.0, 1.0)) * cek(g, 0u, j); }
  let w = kenarT[kt(g, 0u, 0u, j)].w; let k1 = (1.0 + min(0.0, H.y.x)) * (1.0 - yum(KOSE.x, KOSE.y, f32(j))); let kk = k1 + (1.0 - k1) * max(0.0, H.y.x) * (1.0 - yum(PIN.x, PIN.y, f32(j))); let d = altK(g, j); let ac = max(0.0, kenarT[kt(g, 0u, 0u, j)].y - kenarT[kt(g, 0u, 1u, j)].y - d.y); let sj = yay(g, j); var se = sj;
  // eş sütun (58 dışı): açık gözde aynı numara, kapandıkça alt kenarın aynı boylamdaki noktası
  let e = (kenarT[kt(g, 1u, 0u, j)].w - w) * yum(0.0, 0.5, H.h.x); var i0 = j; var i1 = j; var fe = 0.0; var de = d; if (abs(e) > 1e-5) { let x = clamp(f32(j) + e, 0.0, f32(KS - 1u)); i0 = min(KS - 2u, u32(x)); i1 = i0 + 1u; fe = x - f32(i0); de = mix(altK(g, i0), altK(g, i1), fe); se = mix(yay(g, i0), yay(g, i1), fe); } let As = mix(kenarT[kt(g, 1u, 1u, i0)].w, kenarT[kt(g, 1u, 1u, i1)].w, fe);
  for (var r = 0u; r < 2u; r++) { let U = kenarT[kt(g, r, 0u, j)]; let L = mix(kenarT[kt(g, r, 1u, i0)], kenarT[kt(g, r, 1u, i1)], fe); kenarY[kt(g, r, 1u, j)] = vec4f(d + vec2f(0.0, sj + kenarT[kt(g, 1u, 1u, j)].w) - vec2f(0.0, select(0.0, H.y.w * w * (1.0 - clamp(H.h.x, 0.0, 1.0)), r == 0u)), 0.0, ac); let fk = H.h.x + kk * (1.0 - H.h.x); kenarY[kt(g, r, 0u, j)] = vec4f(fk * (L.xy + de - U.xy) + cu * w * (1.0 - kk) + vec2f(0.0, (1.0 - clamp(H.h.x, 0.0, 1.0)) * mix(kenarT[kt(g, 0u, 1u, j)].w, As, fk) + clamp(H.h.x, 0.0, 1.0) * As + se) - vec2f(0.0, select(0.0, H.y.y * w * (1.0 - fk), r == 0u)), yum(0.55, 1.0, fk) * (L.z - U.z) + 0.55 * yum(1.0, 1.05, fk) /* KAPAK_ONDE */, ac); }
  let dk = H.y.z * yum(0.0, f32(DKO) - 4.0, f32(DKO) - f32(KS - 1u - j)); if (dk > 0.0) { for (var a = 0u; a < 2u; a++) { let o = kt(g, 0u, a, j); let p = kt(g, 1u, a, j); let D = kenarY[p]; let F = kenarT[o].xyz + kenarY[o].xyz; let Rf = 11.6 + F.z; let Rb = 11.6 + kenarT[p].z + D.z; var x = vec2f(1.03 * Rf * cos(F.y) * sin(F.x), Rf * sin(F.y)); x *= min(1.0, 0.985 * Rb / max(1e-3, length(x))); kenarY[p] = vec4f(mix(D.xy, vec2f(atan2(x.x, sqrt(Rb * Rb - dot(x, x))), asin(x.y / Rb)) - kenarT[p].xy, dk), D.zw); } } // dış köşede ıslak duvar ön kenarın arkasına saklanır (58 dışı)
}

//#kayma — deri, kapak içi ve göz çevresi: köşe başına bir iş, sonuç doğrudan çizim köşesine.
@bag var<storage, read> kapakT: array<Kapak>;
@bag var<storage, read> kenarD: array<vec4f>;
@bag var<storage, read> dinlen: array<f32>;
@bag var<storage, read> girdi: array<f32>;
@bag var<storage, read_write> konumY: array<f32>;
fn arti(x: f32, h: f32) -> f32 { return select(select((x + h) * (x + h) / (4.0 * h), x, x >= h), 0.0, x <= -h); }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= arrayLength(&kapakT)) { return; } let k = kapakT[id.x]; let tur = u32(k.b.w); let g = tur & 1u; let H = hal[g]; let ust = (tur & 2u) != 0u; let j = min(KS - 2u, u32(k.b.x)); let f = k.b.x - f32(j); let a = select(1u, 0u, ust);
  let d = mix(mix(kenarD[kt(g, 0u, a, j)], kenarD[kt(g, 0u, a, j + 1u)], f), mix(kenarD[kt(g, 1u, a, j)], kenarD[kt(g, 1u, a, j + 1u)], f), k.b.y); var pay = k.b.z; var t = k.a.z;
  if (ust && (tur & 4u) != 0u) { let M = -d.y; if (M > 1e-5) { let A = arti(M - k.c.x, k.c.y) - arti(-k.c.x, k.c.y) + k.c.z * min(M, k.c.x); pay = A / M; t += (k.d.x - t) * clamp(A * k.c.w, 0.0, 1.0); } }
  let l = k.a.x + d.x * pay; let b = k.a.y + d.y * pay; let y = vec3f(cos(b) * sin(l), sin(b), cos(b) * cos(l)); let R = 11.6 + (yuzeyR(dot(y, H.g.xyz)) - 11.6) * k.a.w + t + d.z * k.d.w;
  var D = (R * y - k.e.xyz) * k.d.z + 1e-3 * (H.c.x * k.f.xyz * select(k.d.y, 1.0, H.c.w > 0.5 || (tur & 4u) == 0u) /* fizik yokken de sayfadaki yer: düzeltme kapak payına göre yazılıdır, paysız binince kapanan kapak yırtılıyordu */ + vec3f(0.0, H.c.y * k.e.w, 0.0)); D.x *= H.g.w; D.z -= H.m.w * k.d.z * exp(-max(0.0, k.a.z - 2.0) / 4.0); // kırparken küreyle birlikte geri
  let v = 3u * bitcast<u32>(k.f.w); let X = vec3f(dinlen[v], dinlen[v + 1u], dinlen[v + 2u]); if (H.c.w > 0.5) { var F = vec3f(girdi[v], girdi[v + 1u], girdi[v + 2u]) - X; let fk = H.m.w / 0.7; F *= 1.0 - max(0.0, -1.0 - k.z.w) * fk * fk; /* kapanırken fiziğin sürüklemesi kapağa geçer */ D = select(mix(F, D, k.d.y), F * (1.0 - k.d.w) + D * k.d.y, !ust && (tur & 4u) != 0u); } D += (H.m.w * (0.85e-3 / 0.7) /* KIRP_CEVRE / GERI: kırpma payı */ * (1.0 - clamp(-k.z.w, 0.0, 1.0) * (1.0 - H.m.w / 0.7))) * k.z.xyz * vec3f(H.g.w, 1.0, 1.0); /* karışımdan sonra: 58'in katı kapak payının ötesinde de iner */ /* alt kapağın altında göz halkasının toplanması fiziğin itişine EKLENİR: gülünce torba yanakla birlikte kalkar. Kenarın kendisi (2 mm'ye kadar sönerek) yalnız kapağın: yoksa yanak çekiliyken kapanan göz aralık kalır */ let P = X + D; konumY[v] = P.x; konumY[v + 1u] = P.y; konumY[v + 2u] = P.z;
}

//#egri — kenar zincirleri → 96 eşit yaylı nokta, köşeler arasında Catmull-Rom (yakında kenar köşeli görünmez) (yuva uzayı, mm; w: baştan uzunluk). Sıra: üst ön, üst arka, alt ön, alt arka, üst dış, alt dış.
@bag var<storage, read> zincir: array<u32>;
@bag var<storage, read> konum: array<f32>;
@bag var<storage, read_write> egriY: array<vec4f>;
fn crv(a: vec3f, b: vec3f, c: vec3f, d: vec3f, f: f32) -> vec3f { return b + 0.5 * f * (c - a + f * (2.0 * a - 5.0 * b + 4.0 * c - d + f * (3.0 * (b - c) + d - a))); }
fn al(z: u32, m: vec3f) -> vec3f { let v = 3u * zincir[z]; return 1000.0 * (vec3f(konum[v], konum[v + 1u], konum[v + 2u]) - m); }
@compute @workgroup_size(1) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let c = id.x; let m = hal[c / 6u].m.xyz; let z = c * KS; var top = 0.0; var p = al(z, m); for (var i = 1u; i < KS; i++) { let q = al(z + i, m); top += distance(p, q); p = q; }
  var a = al(z, m); var b = al(z + 1u, m); var u0 = 0.0; var u1 = distance(a, b); var j = 1u; for (var i = 0u; i < EN; i++) { let x = f32(i) / f32(EN - 1u) * top; while (j < KS - 1u && u1 < x) { j++; a = b; b = al(z + j, m); u0 = u1; u1 += distance(a, b); } egriY[c * EN + i] = vec4f(crv(al(z + max(j, 2u) - 2u, m), a, b, al(z + min(j + 1u, KS - 1u), m), clamp((x - u0) / max(1e-9, u1 - u0), 0.0, 1.0)), x); }
}

//#paket — gölgelendiricinin eğri tablosu (eşit x aralığı) ve pınarın yeri.
@bag var<storage, read_write> egriY: array<vec4f>;
@bag var<storage, read_write> gyL: array<vec4f>;
@bag var<storage, read_write> gyR: array<vec4f>;
fn ara(c: u32, x: f32, yon: f32) -> vec3f { // x'teki nokta (x artan sırada aranır)
  var o = egriY[c]; if (yon * (x * yon - o.x * yon) * yon <= 0.0) { return o.xyz; } for (var i = 1u; i < EN; i++) { let p = egriY[c + i]; if (x * yon <= p.x * yon) { return vec3f(x, mix(o.yz, p.yz, (x - o.x) / select(p.x - o.x, 1e-6 * yon, abs(p.x - o.x) < 1e-6))); } o = p; } return o.xyz;
}
@compute @workgroup_size(48) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let g = id.y; let yon = hal[g].g.w; let i = id.x; let x = mix(-16.0, 16.0, f32(i) / 47.0); var a: vec4f; var b: vec4f; for (var c = 0u; c < 4u; c++) { let p = ara((g * 6u + c) * EN, x, yon); a[c] = p.y; b[c] = length(p); } // eğriler içten dışa: solda x artar, sağda azalır
  if (g == 0u) { gyL[42u + i] = a; gyL[90u + i] = b; } else { gyR[42u + i] = a; gyR[90u + i] = b; }
  if (i == 0u) { let k = egriY[g * 6u * EN]; let X = k.x * yon + hal[g].c.z; let u = ara(g * 6u * EN, X * yon, yon); let l = ara((g * 6u + 2u) * EN, X * yon, yon); egriY[12u * EN + g] = vec4f(X, k.y + PINAR_Y, 0.5 * (u.z + l.z) - PINAR_Z - 1.2 * yum(0.48, 0.97, hal[g].h.x), 0.0); } // kapanınca yumru geri çekilir
}

//#ag — sıvı şeridi (192 × 7), raf (192 × 10), pınar (80 × 48), dış köşe zarı (28 × 28); normal komşulardan. ek: goz.wgsl'deki parçaların beklediği dört sayı.
@bag var<storage, read> egriT: array<vec4f>;
@bag var<storage, read> pinarT: array<f32>;
@bag var<storage, read_write> agP: array<f32>;
@bag var<storage, read_write> agN: array<f32>;
@bag var<storage, read_write> agE: array<vec4f>;
struct N { p: vec3f, ek: vec4f };
const TOP = 7888u;
fn oturt(x: f32, y: f32, pay: f32, yedek: f32, e: vec3f) -> f32 { let h = x * x + y * y; var z = sqrt(max(1.0, 156.0 - h)); for (var i = 0; i < 5; i++) { let R = yuzeyR((x * e.x + y * e.y + z * e.z) / sqrt(h + z * z)) + pay; let k = R * R - h; if (k < 1.0) { return yedek; } z = sqrt(k); } return max(z, yedek); }
fn nokta(g: u32, t: u32, i: u32, j: u32) -> N {
  let H = hal[g]; let y = H.g.w; let e = vec3f(H.g.x * y, H.g.yz); var c: N; let E = g * 6u * EN;
  if (t < 2u) {
    let alt = i < EN; let k = select(2u * EN - 1u - i, i, alt); let s = select(-1.0, 1.0, alt); let q = select(0u, 2u, alt) * EN; let F4 = egriT[E + q + k]; let F = F4.xyz; let A = egriT[E + q + EN + k].xyz; let u = f32(k) / f32(EN - 1u);
    if (t == 0u) {
      let h = H.h.w * select(0.7, 1.0, alt) * (0.55 + 0.45 * sin(3.14159265 * clamp(u, 0.02, 0.98))) * (1.0 + 0.12 * sin(u * 23.0) + 0.08 * sin(u * 41.0 + 1.0)); let y0 = A.y + s * h * 1.25; let P0 = vec3f(A.x, y0, oturt(A.x, y0, 0.012, A.z - 0.12, e)); let P1 = A + vec3f(0.0, s * 0.03, 0.0); let P2 = A + normalize(F - A + vec3f(0.0, 1e-6, 0.0)) * h;
      let v = f32(j) / 6.0; c.p = (1.0 - v) * (1.0 - v) * P0 + 2.0 * v * (1.0 - v) * P1 + v * v * P2; c.ek = vec4f(v, u, select(1.0, 0.0, alt), yum(SIVI_IC, SIVI_IC + 1.6, A.x * y) * yum(10.6, 9.0, A.x * y)); return c;
    }
    let v = select(1.0 + f32(j - min(j, 6u)) / 3.0, f32(j) / 6.0, j <= 6u); c.ek = vec4f(select(v, 1.0 + (v - 1.0) * 4.3 /* RAF_ALT */, alt && v > 1.0), select(1.0, 0.0, alt), F4.w, yum(RAF_IC, RAF_IC + 2.0, A.x * y)); let D = egriT[E + select(4u, 5u, alt) * EN + k].xyz;
    if (v > 1.0) { c.p = mix(F, D, v - 1.0) * (1.0 + 0.006 * (1.0 - 0.6 * (v - 1.0)) + select(0.0, 0.022 * sin(3.14159265 * (v - 1.0)), alt)); } else if (j == 0u) { let yo = vec2f(-0.4 * A.x, 0.5 * (egriT[E + EN + EN / 2u].y + egriT[E + 3u * EN + EN / 2u].y) - A.y); var p0 = A.xy + yo * ((0.22 + 0.30 * yum(0.78, 0.97, u) * (1.0 - 0.8 * H.y.z)) /* RAF_KURE */ / max(0.3, length(yo))); /* köşede iki kapağın iç sırası ortada buluşur: açıklık kalmaz */ p0.y = mix(p0.y, A.y + 0.55 * (egriT[E + select(3u, 1u, alt) * EN + k].y - A.y), yum(mix(0.90, 0.975, H.y.z), mix(0.97, 0.998, H.y.z), u)); c.p = vec3f(p0, oturt(p0.x, p0.y, 0.008 + 0.02 * yum(0.78, 0.97, u) + 0.5 * yum(mix(0.90, 0.975, H.y.z), mix(0.97, 0.998, H.y.z), u), A.z - 2.0, e)); } else { let sis = max(0.0, distance(F, A) - 1.1) * sin(3.14159265 * v); /* geniş kenarda derinin yuvarlağını örter */ c.p = mix(A, F, v) + vec3f(0.0, s * (0.05 * (1.0 - v) + 0.14 * sin(3.14159265 * v) + 0.10 * sis), 0.03 + 0.05 * v + 0.26 * sis + 0.7 * (1.0 - v) * yum(mix(0.90, 0.975, H.y.z), mix(0.97, 0.998, H.y.z), u)); } return c;
  }
  if (t == 2u) {
    let O = egriT[12u * EN + g].xyz; let o = 6u * (g * 3840u + j * 80u + i); let X = O.x + pinarT[o]; let Y = O.y + pinarT[o + 1u]; let z = O.z + pinarT[o + 2u]; let kure = oturt(X * y, Y, 0.0, -9.0, e); c.p = vec3f(X * y, Y, max(z, kure - 0.15)); c.ek = vec4f(pinarT[o + 3u], pinarT[o + 4u], pinarT[o + 5u], select(clamp((z - kure) / 0.55, 0.0, 1.0), 1.0, kure < -8.0)); return c;
  }
  let X = mix(9.4, 14.4, f32(i) / 27.0); let Y = mix(-4.0, 2.4, f32(j) / 27.0); let kure = oturt(X * y, Y, 0.0, -9.0, e); let z = 3.05 - 1.55 * (X - 11.2) - 0.10 * (Y + 0.6) * (Y + 0.6); c.p = vec3f(X * y, Y, max(z, kure - 0.15)); c.ek = vec4f(0.0, 0.0, -9.0, select(clamp((z - kure) / 0.7, 0.0, 1.0), 1.0, kure < -8.0)); return c;
}
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = id.x; if (n >= 2u * TOP) { return; } let g = n / TOP; var o = n % TOP; var t = 0u; var nu = 192u; var nv = 7u; if (o >= 7104u) { t = 3u; o -= 7104u; nu = 28u; nv = 28u; } else if (o >= 3264u) { t = 2u; o -= 3264u; nu = 80u; nv = 48u; } else if (o >= 1344u) { t = 1u; o -= 1344u; nv = 10u; }
  let i = o % nu; let j = o / nu; let q = nokta(g, t, i, j); let u = nokta(g, t, min(nu - 1u, i + 1u), j).p - nokta(g, t, max(i, 1u) - 1u, j).p; let v = nokta(g, t, i, min(nv - 1u, j + 1u)).p - nokta(g, t, i, max(j, 1u) - 1u).p; let N0 = cross(u, v) * select(1.0, -1.0, t < 2u) * hal[g].g.w; let N1 = N0 / max(1e-9, length(N0));
  agP[3u * n] = q.p.x; agP[3u * n + 1u] = q.p.y; agP[3u * n + 2u] = q.p.z; agN[3u * n] = N1.x; agN[3u * n + 1u] = N1.y; agN[3u * n + 2u] = N1.z; agE[n] = q.ek;
}

//#gerinim — göz çevresinin gerinimi UV haritasında (Green εuu, εvv, εuv; UV tabanında, dinlenmeye göre). Üçgen başına sabit.
@bag var<storage, read> gerU: array<u32>;
@bag var<storage, read> konum: array<f32>;
@bag var<storage, read> dinlen: array<f32>;
@bag var<storage, read> uvT: array<vec2f>;
struct Ger { @builtin(position) yer: vec4f, @location(0) @interpolate(flat) e: vec3f };
fn pd(v: u32) -> vec3f { return vec3f(dinlen[3u * v], dinlen[3u * v + 1u], dinlen[3u * v + 2u]); }
fn pk(v: u32) -> vec3f { return vec3f(konum[3u * v], konum[3u * v + 1u], konum[3u * v + 2u]); }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Ger {
  let b = i - i % 3u; let V = vec3u(gerU[b], gerU[b + 1u], gerU[b + 2u]); let X0 = pd(V.x); let e = pd(V.y) - X0; let f = pd(V.z) - X0; let Y0 = pk(V.x); let E = pk(V.y) - Y0; let F = pk(V.z) - Y0; let t0 = uvT[V.x]; let p = uvT[V.y] - t0; let q = uvT[V.z] - t0; let det = p.x * q.y - p.y * q.x; let D = select(det, 1e-12, abs(det) < 1e-12);
  let Xu = (e * q.y - f * p.y) / D; let Xv = (f * p.x - e * q.x) / D; let xu = (E * q.y - F * p.y) / D; let xv = (F * p.x - E * q.x) / D; let L = max(1e-9, length(Xu)); let tu = Xu / L; let k = dot(Xv, tu); let M = max(1e-9, length(Xv - k * tu)); let a = xu / L; let c = (xv - k * a) / M;
  var o: Ger; o.e = clamp(vec3f(0.5 * (dot(a, a) - 1.0), 0.5 * (dot(c, c) - 1.0), 0.5 * dot(a, c)), vec3f(-0.6), vec3f(0.9)); let w = uvT[gerU[i]]; o.yer = vec4f(w.x * 2.0 - 1.0, 1.0 - 2.0 * w.y, 0.0, 1.0); return o;
}
@fragment fn fs(v: Ger) -> @location(0) vec4f { return vec4f(v.e, 0.0); }
