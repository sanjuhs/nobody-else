// Düğümden çizime (başvurusu `cikis.ts`): kaba u → derinin F'i → çizim köşesi, gerinim (UV tabanında Green εuu, εvv, εuv) ve basınç (kPa).
struct Kaba { X: vec3f, cene: f32, dugum: i32, alan: f32, bas: u32, say: u32 }
struct Kose { X: vec3f, satir: u32, kab: vec3f, kir: f32, tu: vec4f, tv: vec4f, sikis: vec4u } // sikis.w: genç yüzün burun–dudak oluğu ve gözünün gülüşü (2×snorm16, ±8 mm; `kivrim.ts` olukKur, gencKaz); tu.w, tv.w: ifade kıvrımının yüksekliği (oluk; kaz ayağı ve göz altı yastığı; `kivrim.ts`)
struct F3 { a: vec4f, b: vec4f, c: vec4f, p: vec4f } // satırlar; w: u
struct Durum { y: vec3f, k0: f32, bagU: vec3f, s0: f32, bagN: vec3f, k1: f32, hedef: vec4f, kuvvet: vec3f, s1: f32, d0: vec4f, d1: vec4f, tut: vec4f, /* HER: scanned expression, now and one step ago */ ifade: vec4f, ifadeT: vec4f }
struct Ara { m: array<vec4f, 3>, oran: f32, basma: f32, kistir: f32, kiv: u32, kat: array<vec4f, 6>, sikis: array<vec4f, 2>, yanak: vec4f, yum: array<vec4f, 2>, ger: vec4f /* w: genç gülüşte üst dudağın incelmesi, m (`kivrim.ts` dudakPay) */, gul: vec4f, goz: vec4f, dudak: array<vec4f, 2> /* dudak: genç gülüşün düzeltmesi (m; `kivrim.ts` dudakPay, 58 ve 90'da 0): [köşenin yükselişi sol, sağ; üst dudağın yanı sol, sağ] [üst dudağın ortası, alt dudağın ortası, genç oluğun payı, göz altı yaylarında 24'ün payı]. goz: torba ve kaz ayağı kıvrımının yaş payı (58 ve 90: 1); alt dudağın yanının yükselişi sol, sağ (m, yalnız çocuk). gul: gülüşte ağız köşesinin ek dışa yolu sol, sağ; yanağın geri alınan yükselişi sol, sağ (m; `kivrim.ts` gulPay, 58 ve 90'da 0). yanak: genç yanağın elması sol, sağ (m), 58'in kabartısının payı, yaşın kendi tablosu açık mı; ger: tutuş başına yaşın katlarının açılma payı, ince kabartının sönmesi */, /** yüz buruşunca sıkışmanın sınırı, 1 / L: burun yanı, kaş arası; dinlenme ve gülüşte 0 (`kivrim.ts` sinirPay); z: gülen gencin göz altı ve elmacığı, 1 / L (gulYanPay); w: kanadın yanına geri kapanan et, m (gulYanPay) */ sinir: vec4f, /** fönün koşan sırtları: [vuruş, yükseklik m] [hava yönü, sırt aralığı m] [akış yönü, faz] */ fon: array<vec4f, 3>, /** x: yüz sıkılınca kaş arası ve burun kökünün katı (`sikKat`; `kivrim.ts` burusPay); y, z: gülen gözün altındaki yayların payı, sol, sağ; w: 8'in yaş payı, eksi: 58'inki (24'ünki dudak[1].w; `gulKat`) */ sik: vec4f, /** dişli gülüşte ağız köşesi (`koseDuz`), m: kamburun inişi sol, sağ; berisindeki dalganın kalkışı; üst şeridin incelmesi (`kivrim.ts` kosePay; dinlenmede 0) */ kose: vec4f } // kat: tutuş başına [yer, yükseklik m] [yelpazenin yönü, tohum] [normal, çekiş 0–1] (denetim.ts KIVRIM)
@group(0) @binding(0) var<uniform> A: Ara;
@group(0) @binding(1) var<storage, read> kaba: array<Kaba>;
@group(0) @binding(2) var<storage, read> U: array<vec4f>;
@group(0) @binding(3) var<storage, read> Ut: array<vec4f>;
@group(0) @binding(4) var<storage, read> S: array<Durum>;
@group(0) @binding(5) var<storage, read_write> ku: array<vec4f>;
/** AĞIZ ENİ İLE YANAK AYRI: aynı kas ikisini birden taşır; genç yüzde köşe daha çok yana, yanak daha az yukarı gider. X: 58 uzayında dinlenme, m. */
fn gulAyir(X: vec3f) -> vec3f {
  let P = select(A.gul.yw, A.gul.xz, X.x > 0.0) * smoothstep(0.0, 0.004, abs(X.x)); let x = abs(X.x); if (X.z < 0.045) { return vec3f(0.0); }
  let a = vec2f(max(0.0, x - 0.027) / 0.02, (X.y + 0.056) / 0.021); let q = max(0.0, 1.0 - dot(a, a)); let d = P.x * q * q * (3.0 - 2.0 * q) * pow(min(1.0, x / 0.027), 1.3) * smoothstep(0.045, 0.065, X.z);
  let e = (vec3f(x, X.yz) - vec3f(0.040, -0.025, 0.087)) / 0.028; let c = max(0.0, 1.0 - dot(e, e)); return vec3f(sign(X.x) * d, -P.y * c * c * (3.0 - 2.0 * c), -0.5 * d);
}
/** GENÇ GÜLÜŞÜN DUDAK KENARI: kasın taşıdığı kenarın hedef resimden kalan farkı (`huy/yas.ts` DUDAK). X: 58 uzayında dinlenme, m; `cene` alt dudağı üsttekinden ayırır. */
fn dudakDuz(X: vec3f, cene: f32) -> vec3f {
  if (X.z < 0.045) { return vec3f(0.0); } let sol = X.x > 0.0; let x = abs(X.x); let a = vec2f(max(0.0, x - 0.027) / 0.02, (X.y + 0.056) / 0.021); let q = max(0.0, 1.0 - dot(a, a)); let kose = q * q * (3.0 - 2.0 * q) * pow(min(1.0, x / 0.027), 1.3) * smoothstep(0.045, 0.065, X.z);
  let us = (1.0 - smoothstep(0.35, 0.65, cene)) * smoothstep(0.055, 0.07, X.z) * smoothstep(-0.075, -0.062, X.y); let g = (x - 0.017) / 0.0065; let yan = us * exp(-g * g) * (1.0 - smoothstep(-0.051, -0.04, X.y)); let u = max(0.0, 1.0 - x * x / 0.000625); let l = max(0.0, 1.0 - x * x / 0.000729); let ay = (x - 0.021) / 0.0075;
  /* gülünce üst dudak gerilip incelir, içeri kıvrılır: kırmızının üst sınırı iner, serbest kenar yerinde kalır; s: sınırdan yukarı, m */ let s = X.y + 0.05 + 6.6 * x * x; let ince = us * (1.0 - smoothstep(0.017, 0.027, x)) * select(clamp(1.0 + s / 0.004, 0.0, 1.0), 1.0 - smoothstep(0.0, 0.013, s), s > 0.0);
  return vec3f(0.0, kose * select(A.dudak[0].y, A.dudak[0].x, sol) + yan * select(A.dudak[0].w, A.dudak[0].z, sol) + us * u * u * (1.0 - smoothstep(-0.05, -0.037, X.y)) * A.dudak[1].x + smoothstep(0.35, 0.65, cene) * l * l * smoothstep(-0.084, -0.066, X.y) * smoothstep(0.05, 0.065, X.z) * A.dudak[1].y + smoothstep(0.35, 0.65, cene) * smoothstep(-0.084, -0.066, X.y) * smoothstep(0.05, 0.065, X.z) * exp(-ay * ay) * (1.0 - 0.8 * smoothstep(-0.057, -0.0535, X.y)) /* dış kenar çok, ağız çizgisi az iner: dudak kapalı kalır */ * select(A.goz.w, A.goz.z, sol) - ince * A.ger.w, 0.0);
}
/** AĞIZ KÖŞESİ, DİŞLİ GÜLÜŞ: üst dudağın alt kenarı köşenin 5–6 mm berisinde aşağı dalıp köşede yeniden kalkıyor, açıklık köşede sivrilmek yerine kara bir kanca gibi bitiyordu. Kambur iner, dalga kalkar: kenar köşeden düz çıkar, açıklık son 6 mm'de doğrusal kapanır. Üst dudak (`cene`) ve alt dudağın ucu; yukarı 8 mm'de söner. X: 58 uzayında dinlenme, m. */
fn koseDuz(X: vec3f, cene: f32) -> f32 {
  let x = 1000.0 * abs(X.x); let v = 1000.0 * X.y + 55.3; if (x < 13.0 || x > 31.0 || v < -9.0 || v > 8.5 || X.z < 0.055) { return 0.0; } let sol = X.x > 0.0; let a = (x - 25.2) / 1.6; let b = (x - 20.3) / 2.3; let c = (x - 24.6) / 1.5; let e = (x - 26.3) / 1.3; let K = select(A.kose.y, A.kose.x, sol);
  let alt = 0.3 * K * exp(-e * e) * smoothstep(0.45, 0.7, cene); /* alt dudağın ucu da biraz kalkar: uç küt kalıyordu */
  return smoothstep(0.055, 0.07, X.z) * smoothstep(-9.0, -6.0, v) * (1.0 - smoothstep(1.0, 8.5, v)) * (alt + (1.0 - smoothstep(0.35, 0.65, cene)) * (select(0.35, 1.0, sol) * A.kose.z * exp(-b * b) - K * exp(-a * a) - A.kose.w * smoothstep(0.0, 1.0, v) * exp(-c * c)));
}
/** KANAT YANI: kas yanağı kanattan yana çekince kanat kıvrımının dinlenmede gizli duran içi 3 mm açılıyor, burnun yanında "C" biçimli keskin bir çizgi bırakıyordu (24 ve 58); gerçek gülüşte et kanada dayanır. X: 58 uzayında dinlenme, m; dönüş: pay, 0–1. */
fn kanatKapa(X: vec3f, cene: f32) -> f32 { let x = abs(X.x); return select(0.5, 1.0, X.x > 0.0) /* sağ yanağı kanattan az uzaklaşıyor: tam payla orada sert, kara bir çizgi kalıyordu */ * smoothstep(0.0195, 0.022, x) * (1.0 - smoothstep(0.023, 0.038, x)) * smoothstep(-0.036, -0.025, X.y) * (1.0 - smoothstep(-0.01, 0.004, X.y)) * smoothstep(0.06, 0.075, X.z) * (1.0 - smoothstep(0.35, 0.65, cene)); }
@compute @workgroup_size(64) fn kabaU(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&kaba)) { return; } let k = kaba[i]; if (k.dugum < 0) { ku[i] = vec4f(k.cene * (vec3f(dot(A.m[0], vec4f(k.X, 1.0)), dot(A.m[1], vec4f(k.X, 1.0)), dot(A.m[2], vec4f(k.X, 1.0))) - k.X), 0.0); return; }
  var u = mix(Ut[k.dugum].xyz + S[k.dugum].ifadeT.xyz, U[k.dugum].xyz + S[k.dugum].ifade.xyz, A.oran); if (any(A.gul != vec4f(0.0))) { u += gulAyir(k.X); } if (any(A.dudak[0] != vec4f(0.0)) || any(A.dudak[1] != vec4f(0.0))) { u += dudakDuz(k.X, k.cene); } if (any(A.kose != vec4f(0.0))) { u.y += koseDuz(k.X, k.cene); } if (A.sinir.w > 0.0) { u.x -= sign(k.X.x) * A.sinir.w * kanatKapa(k.X, k.cene); } let s = S[k.dugum]; let x = k.X + u; // basınç: tutma + basma + kıstıran parmakların kendi sıkışı (iki yandan; net kuvveti sıfır, çözücüde görünmez)
  let pr = max(1.0 - smoothstep(PARMAK, PARMAK + 0.01, distance(k.X, A.yum[0].xyz)), 1.0 - smoothstep(PARMAK, PARMAK + 0.01, distance(k.X, A.yum[1].xyz))); let tp = pr * min(1.0, s.tut.w / TUT_K); /* tutma parmak ucu kadar yerde, hafif solar: yayın gücü bütün yamaya yayılınca itilen yanak yeşilimsi, gözeneksiz bir levhaya dönüyordu */ let f = A.basma * (max(0.0, s.k0 * (s.d0.w - dot(s.d0.xyz, x))) + max(0.0, s.k1 * (s.d1.w - dot(s.d1.xyz, x)))); ku[i] = vec4f(u, min(60.0, f / k.alan * 0.001 + pr * min(PARMAK_PA, s.tut.w * length(s.tut.xyz - u) / k.alan * 0.001 + A.kistir * min(1.0, s.tut.w / TUT_K))) + 64.0 * floor(63.0 * tp)); // w: basınç (< 64) + 64 × tutuş payı
}
// İtilen etin yumuşatması (`cikis.ts` yumusat).
@group(0) @binding(2) var<storage, read> yb: array<u32>;
@group(0) @binding(3) var<storage, read> yk: array<u32>; // sütun 14 bit | ağırlık 18 bit
@group(0) @binding(4) var<storage, read> kug: array<vec4f>;
@group(0) @binding(6) var<storage, read> kR: array<vec4f>; // yaşın katının açılma yolu (`cikis.ts` acKur)
override YUM_YAKIN = 0.035; override YUM_UZAK = 0.06;
/** Tutuşun çevresinde yaşın kendi katlarının açılma payı (58'de 0). */ fn acPay(X: vec3f) -> f32 { var r = 0.0; for (var g = 0u; g < 2u; g++) { if (A.ger[g] > 0.0) { r = max(r, A.ger[g] * (1.0 - smoothstep(YUM_YAKIN, YUM_UZAK, distance(X, A.yum[g].xyz)))); } } return r; }
@compute @workgroup_size(64) fn kabaY(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&kaba)) { return; } let u = kug[i]; let X = kaba[i].X; var b = 0.0; let ac = acPay(X); for (var g = 0u; g < 2u; g++) { let m = A.yum[g]; if (m.w > 0.0) { b = max(b, m.w * (1.0 - smoothstep(YUM_YAKIN, YUM_UZAK, distance(X, m.xyz)))); } } let r = select(vec3f(0.0), ac * kR[i].xyz, ac > 0.0);
  if (b <= 0.0) { if (ac > 0.0) { ku[i] = vec4f(u.xyz + r, u.w); } else { ku[i] = u; } return; } var s = vec3f(0.0); var T = 0.0; for (var q = yb[i]; q < yb[i + 1u]; q++) { let e = yk[q]; let w = f32(e >> 14u); s += w * kug[e & 16383u].xyz; T += w; } let y = mix(u.xyz, s / max(T, 1.0), b); if (ac > 0.0) { ku[i] = vec4f(y + r, u.w); } else { ku[i] = vec4f(y, u.w); }
}
@group(0) @binding(1) var<storage, read> kaba_: array<Kaba>;
@group(0) @binding(2) var<storage, read> kom: array<u32>;
@group(0) @binding(3) var<storage, read> kur: array<vec4f>;
@group(0) @binding(4) var<storage, read_write> F: array<F3>;
@group(0) @binding(5) var<storage, read> kX: array<vec4f>; // kaba köşenin dinlenmesi: 58'inki ya da yaşın kendi derisi / boy
@compute @workgroup_size(64) fn kabaF(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&kaba_)) { return; } let k = kaba_[i]; var a = vec3f(0.0); var b = vec3f(0.0); var c = vec3f(0.0); var w = 0.0; let u = kur[i];
  for (var q = k.bas; q < k.bas + k.say; q++) { // komşu üçgenin öbür iki köşesi, sırayla
    let j = kom[2u * q]; let l = kom[2u * q + 1u]; let e = kX[j].xyz - kX[i].xyz; let f = kX[l].xyz - kX[i].xyz; let E = e + kur[j].xyz - u.xyz; let G = f + kur[l].xyz - u.xyz; let N = cross(e, f); let n = cross(E, G); let L = length(N); let m = length(n); if (L <= 0.0 || m <= 0.0) { continue; }
    let r0 = cross(f, N / L); let r1 = cross(N / L, e); let d = dot(e, r0); a += L * ((E.x * r0 + G.x * r1) / d + n.x / m * N / L); b += L * ((E.y * r0 + G.y * r1) / d + n.y / m * N / L); c += L * ((E.z * r0 + G.z * r1) / d + n.z / m * N / L); w += L;
  }
  if (w <= 0.0) { a = vec3f(1.0, 0.0, 0.0); b = vec3f(0.0, 1.0, 0.0); c = vec3f(0.0, 0.0, 1.0); w = 1.0; } F[i] = F3(vec4f(a / w, u.x), vec4f(b / w, u.y), vec4f(c / w, u.z), vec4f(u.w - 64.0 * floor(u.w / 64.0), floor(u.w / 64.0) / 63.0, 0.0, 0.0));
}
@group(0) @binding(1) var<storage, read> Fo: array<F3>;
@group(0) @binding(2) var<storage, read> bas: array<u32>;
@group(0) @binding(3) var<storage, read> agr: array<u32>; // sütun 14 bit | ağırlık 18 bit
@group(0) @binding(4) var<storage, read> kose: array<Kose>;
@group(0) @binding(5) var<storage, read_write> konum: array<f32>;
@group(0) @binding(6) var<storage, read_write> ger: array<vec4f>;
// Çekilen deride tutulan yerden çeneye yayılan 3–5 sığ, ince kıvrım: çözücünün ağı (~6 mm) taşıyamaz. Her biri yumuşak bir sırt ve iki yanında yarısı kadar çukur (ortalaması 0), uzaklaştıkça genişler, 30–48 mm'de biter.
/** FÖNÜN KOŞAN YAYLARI (işlemci ikizi ve sayıları `cikis.ts` fonSirt, YAY): dört yay art arda ama düzensiz aralıkla (her an 2–3'ü görünür) vuruştan havanın estiği yöne koşar; boyu, eğimi, bükümü, eni, gücü her doğuşta yeniden çekilir, uçları açık. 26.12'ye dek vuruşa eş uzaklıkta koşuyordu: yanakta bardak izi gibi kapalı, keskin halka çıkıyordu. Çözücünün düğümü 4–6 mm: bunları taşıyamaz. Yalnız yumuşak yanak, çene kıyısı ve gerdan; göz, burun, dudak, kulak dışında. */
fn yayRas(a: u32, b: u32) -> f32 { var h = a * 1664525u + b * 1013904223u + 3u; h = (h ^ (h >> 16u)) * 2654435769u; h = h ^ (h >> 15u); return f32(h >> 8u) / 16777216.0; }
fn fonSirt(X: vec3f) -> f32 {
  let e = X - A.fon[0].xyz; if (dot(e, e) > 0.01) { return 0.0; } let b = A.fon[1].xyz; let d = dot(e, b); let t = e - b * d; let p = 1000.0 * vec3f(abs(X.x), X.yz);
  let w = (1.0 - smoothstep(-10.0, 4.0, p.y)) * smoothstep(-118.0, -92.0, p.y) * smoothstep(0.0, 16.0, p.z) * smoothstep(28.0, 40.0, p.x); if (w <= 0.0) { return 0.0; }
  let yan = dot(cross(b, A.fon[2].xyz), t); let duz = dot(t, A.fon[2].xyz); let boy = duz + 0.7 * max(d, 0.0) * smoothstep(0.0, 0.012, duz); /* yanak öne dönerken yol yüzey boyunca ölçülür */ var h = 0.0;
  for (var j = 0u; j < 4u; j++) { let q = A.fon[2].w / 6.2831853 * 0.28 + 0.25 * f32(j); let n = floor(q); let o = q - n; let k = u32(n) + 1u; let m = 9u * j; let a = 0.38 * (2.0 * yayRas(k, m) - 1.0); let v0 = yan - 0.018 * (2.0 * yayRas(k, m + 1u) - 1.0); let v = cos(a) * v0 - sin(a) * boy; let u = cos(a) * boy + sin(a) * v0;
    let L = mix(0.02, 0.036, yayRas(k, m + 2u)); let en = mix(0.0052, 0.0078, yayRas(k, m + 3u)) * (1.0 + 0.25 * sin(150.0 * v + 6.0 * yayRas(k, m + 4u))); let s = (u - 0.008 - 0.064 * o - 0.0045 * (2.0 * yayRas(k, m + 8u) - 1.0) + (4.0 + 14.0 * yayRas(k, m + 5u)) * v * v + 0.0018 * sin(210.0 * v + 6.3 * yayRas(k, m + 6u))) / en;
    h += (0.45 + 0.55 * yayRas(k, m + 7u)) * smoothstep(0.0, 0.3, o) * (1.0 - smoothstep(0.62, 1.0, o)) * (1.0 - smoothstep(0.15, 1.0, abs(v) / L)) * (exp(-0.5 * s * s) - 0.5 * exp(-0.125 * s * s)); }
  return 5.0 * A.fon[0].w * w * h;
}
fn ras(a: f32, b: f32) -> f32 { return fract(sin(a * 12.9898 + b * 78.233) * 43758.5453); }
fn cekKivrim(X: vec3f, g: u32) -> f32 {
  let P = A.kat[3u * g]; if (P.w <= 0.0) { return 0.0; } let e = X - P.xyz; if (dot(e, e) > 0.0025) { return 0.0; } let D = A.kat[3u * g + 1u]; let x = dot(e, D.xyz); let y = dot(e, cross(A.kat[3u * g + 2u].xyz, D.xyz)); let l = length(vec2f(x, y)); var h = 0.0;
  for (var j = 0u; j < 5u; j++) { let t = f32(j); let a = 0.36 * (t - 2.0) + 0.18 * (ras(D.w, t) - 0.5) + 14.0 * l * (ras(D.w, t + 7.0) - 0.5); let u = x * cos(a) + y * sin(a); let v = y * cos(a) - x * sin(a); let s = 0.0011 + 0.044 * l; let L = 0.03 + 0.018 * ras(D.w, t + 13.0); let q = v * v / (2.0 * s * s);
    h += (0.45 + 0.55 * ras(D.w, t + 19.0)) * smoothstep(0.005, 0.015, u) * (1.0 - smoothstep(0.4 * L, L, u)) * (exp(-q) - 0.5 * exp(-0.25 * q)); }
  return P.w * h;
}
fn dilim(q: f32, w: f32) -> f32 { let a = (abs(q) - 2.4 * w) / (1.2 * w); let b = q / w; return 0.4 * exp(-a * a) - exp(-b * b); }
/** GENÇ YÜZ SIKILINCA (24; `kivrim.ts` burusPay): kaş arasında iki dik, burun kökünde iki yatay kıvrım, m (dışa +). Gencin çizgi haritası orada boş: suda ve fönde kaş iniyor, deri düz kalıyordu. X: 58 uzayı; ağ orada 1,2–1,4 mm. */
fn sikKat(X: vec3f) -> f32 {
  let p = 1000.0 * X; if (abs(p.x) > 24.0 || p.y < 8.0 || p.y > 52.0 || p.z < 74.0) { return 0.0; } let u = p.y - 32.0; let o = p.x + 1.0;
  let sol = 0.95 * smoothstep(25.0, 31.0, p.y) * (1.0 - smoothstep(38.0, 48.0, p.y)) * dilim(p.x - 6.2 - 0.1 * u - 0.004 * u * u, 1.35); let sag = 0.75 * smoothstep(27.0, 33.0, p.y) * (1.0 - smoothstep(36.0, 44.0, p.y)) * dilim(p.x + 8.6 + 0.16 * u, 1.35);
  return 0.001 * (sol + sag + (1.0 - smoothstep(6.5, 12.0, abs(o))) * (0.85 * dilim(p.y - 21.5 + 0.022 * o * o, 1.3) + 0.5 * dilim(p.y - 16.8 + 0.018 * o * o, 1.2)));
}
/** GÜLEN GÖZÜN ALTI: yanak kalkınca alt kapağın altındaki et rulo rulo katlanır; kapağa koşut yaylar (8: tek yumuşak, dolgun kabarık, altında geniş ve sığ bir geçiş, kabarığın içinde ancak sezilen ikinci çizgi; 24: dolgun rulo, altında dışa doğru ayrılan iki ince yay). Yerleri ve derinlikleri hedef gülüşlerden: karanlık bant çizginin 1–2 mm üstüne, rulonun alta bakan yüzüne düşer, çizgi o kadar aşağıdadır. Yay başına üç satır, 58 uzayı, mm, t = (|x| − 34) / 10:
 * [çizginin yüksekliği y(t), üçüncü derece] [iç ucun başı, dolduğu; dış ucun söndüğü, bittiği |x|] [dip, üst yakanın eni, alt yakanın eni, üstteki rulonun yüksekliği]. Sıra: 8 sol (2), 8 sağ (2), 24 sol (3), 24 sağ (3); sonra kaz ayağı: 24 sol (4), 24 sağ (3), 8 sol, 8 sağ (birer silik çizgi); 58 sol (3), 58 sağ (2). İşlemci ikizi sayıları buradan okur. */
const GK = array<vec4f, 72>(
  /* 8 sol */ vec4f(2.01, -3.71, 2.12, 0.77), vec4f(14.0, 23.0, 42.0, 53.0), vec4f(0.65, 1.5, 2.4, 0.7), vec4f(7.16, -3.01, 2.44, 1.09), vec4f(20.0, 27.0, 40.0, 48.0), vec4f(0.25, 0.95, 1.05, 0.15),
  /* 8 sağ */ vec4f(0.76, -1.0, 1.78, -0.01), vec4f(14.0, 23.0, 42.0, 53.0), vec4f(0.8, 1.5, 2.3, 0.65), vec4f(4.85, -0.06, 2.48, 0.27), vec4f(20.0, 27.0, 40.0, 48.0), vec4f(0.28, 0.95, 1.05, 0.12),
  /* 24 sol */ vec4f(3.0, -0.57, 1.32, 0.51), vec4f(17.0, 26.0, 44.0, 52.0), vec4f(0.9, 0.9, 1.4, 1.05), vec4f(2.0, -1.75, 0.95, -0.23), vec4f(33.0, 40.0, 48.0, 57.0), vec4f(0.95, 0.85, 1.3, 0.42), vec4f(9.2, -1.3, -0.06, 3.0), vec4f(26.0, 32.0, 38.0, 46.0), vec4f(0.32, 0.8, 0.9, 0.22),
  /* 24 sağ */ vec4f(2.1, 2.2, 0.35, -1.05), vec4f(14.0, 22.0, 44.0, 53.0), vec4f(1.05, 0.9, 1.4, 1.05), vec4f(1.1, -1.57, -0.54, 0.18), vec4f(29.0, 36.0, 45.0, 54.0), vec4f(0.85, 0.85, 1.3, 0.42), vec4f(5.5, -1.33, 0.95, 1.35), vec4f(23.0, 29.0, 38.0, 45.0), vec4f(0.4, 0.8, 0.9, 0.25),
  /* 24 sol kaz */ vec4f(20.1, -4.66, 1.2, 0.0), vec4f(48.0, 52.0, 61.0, 66.0), vec4f(1.35, 1.0, 1.0, 0.45), vec4f(16.34, -0.82, -0.09, 0.0), vec4f(53.0, 57.0, 61.0, 66.0), vec4f(1.1, 0.95, 0.95, 0.3), vec4f(19.55, -4.26, 0.31, 0.0), vec4f(50.0, 53.0, 61.0, 66.0), vec4f(1.3, 1.0, 1.0, 0.4), vec4f(9.37, 0.01, -1.11, 0.0), vec4f(48.0, 52.0, 60.0, 66.0), vec4f(1.1, 1.0, 1.0, 0.35),
  /* 24 sağ kaz */ vec4f(13.15, -4.32, 1.43, 0.0), vec4f(49.0, 53.0, 62.0, 67.0), vec4f(1.35, 1.0, 1.0, 0.45), vec4f(7.12, -1.5, 0.98, 0.0), vec4f(52.0, 56.0, 62.0, 67.0), vec4f(1.2, 1.0, 1.0, 0.35), vec4f(4.15, -0.56, -0.65, 0.0), vec4f(46.0, 50.0, 58.0, 64.0), vec4f(1.1, 1.0, 1.0, 0.35),
  /* 8 kaz */ vec4f(12.9, -0.2, 0.05, 0.0), vec4f(45.0, 49.0, 56.0, 62.0), vec4f(0.9, 1.0, 1.0, 0.0), vec4f(23.5, -11.9, 3.4, 0.0), vec4f(46.0, 50.0, 56.0, 61.0), vec4f(0.9, 1.0, 1.0, 0.0),
  /* 58 */ vec4f(8.06, -1.83, 0.5, 3.41), vec4f(28.0, 35.0, 44.0, 50.0), vec4f(0.74, 0.9, 1.0, 0.29), vec4f(1.83, -2.75, 0.84, 0.35), vec4f(22.0, 29.0, 44.0, 55.0), vec4f(0.89, 0.9, 1.4, 1.3), vec4f(-0.12, -2.48, 0.82, 0.85), vec4f(26.0, 33.0, 41.0, 51.0), vec4f(1.1, 0.85, 1.3, 0.58), vec4f(0.7, -1.05, 0.82, 0.12), vec4f(14.0, 22.0, 48.0, 56.0), vec4f(0.87, 0.9, 1.4, 1.3), vec4f(-0.74, -0.54, 0.27, -0.21), vec4f(18.0, 26.0, 42.0, 49.0), vec4f(1.18, 0.85, 1.3, 0.63));
fn gulYay(n: u32, x: f32, y: f32) -> f32 { // mm
  let c = GK[3u * n]; let s = GK[3u * n + 1u]; let k = GK[3u * n + 2u]; if (x <= s.x || x >= s.w) { return 0.0; } let t = 0.1 * x - 3.4; let e = 0.1 * (c.y + t * (2.0 * c.z + 3.0 * t * c.w)); let d = (y - c.x - t * (c.y + t * (c.z + t * c.w))) / sqrt(1.0 + e * e); let g = 1.0 + 0.5 * smoothstep(38.0, 50.0, x); /* ağ dışa doğru seyrekleşir (0,6 → 1,3 mm): ince yayın kenarı tırtık tırtık kalıyordu */ let b = d / (g * select(k.z, k.y, d > 0.0)); let r = (d - 2.2 * g * k.y) / (1.4 * g * k.y);
  return smoothstep(s.x, s.y, x) * (1.0 - smoothstep(s.z, s.w, x)) * (k.w * exp(-r * r) - k.x * exp(-b * b));
}
/** 24 GÜLÜNCE oluğun alt ucu ve yanağın dolgunluğu, m: `kivrim.ts` KAT ağız köşesinin 15 mm üstünde sönüyor, hedefte çizgi köşenin dışından aşağı iner, dışında dolgun, ışıklı bir yanak durur. Çizgi x(y), t = (y + 56) / 10. */
fn olukAlt(X: vec3f, ham: f32) -> f32 {
  let x = 1000.0 * abs(X.x); let y = 1000.0 * X.y; if (x < 24.0 || x > 66.0 || y < -76.0 || y > 6.0 || X.z < 0.05) { return 0.0; } let t = 0.1 * y + 5.6; let sol = X.x > 0.0; let v = x - select(36.5, 38.5, sol) + 1.8 * t * t; let ust = 1.0 - smoothstep(-43.0, -34.0, y); var h = 0.0;
  if (sol) { /* gölgedeki yan: iç yakası dik (koyu, ince çizgi), dış yakası yatık, ötede geniş ve alçak kabarık. Alt ucu 13 mm'de erir: orada et zaten ışığa dönük, sönmeyen dik dış yaka yara izi gibi parlıyordu. Dişsiz gülümsemede kasın kendi kıvrımı sığ, çizgi daha derin çizilir */ let gk = smoothstep(1.0, 1.2, ham); let d = select(v / 2.8, v / 1.5, v < 0.0); let r = (v - 7.0) / 4.5; h = smoothstep(-62.0, -49.0, y) * ust * (0.6 * exp(-r * r) * smoothstep(-2.0, 2.0, v) - (5.2 - 1.6 * gk) * exp(-d * d) * smoothstep(-8.0, -4.0, v));
    if (gk > 0.0 && y < -36.0) { /* dişli gülüşte oluğun ucundaki yanak ışığa dönük dar bir sırttı (68 L*, hedef 57): iç yanı dolar, sırt alçalır */ let a = vec2f((x - 35.3) / 5.55, (y + 54.7) / 6.9); let b = vec2f((x - 36.6) / 6.2, (y + 55.65) / 7.7); h += gk * smoothstep(28.0, 33.0, x) * (3.95 * exp(-dot(a, a)) - 3.64 * exp(-dot(b, b))); } }
  else { let ac = exp(-max(0.0, v) / 1.2); let c = max(0.0, v - 6.0) / 9.0; let i = v / 2.4; h = smoothstep(-64.0, -57.0, y) * ust * (1.4 * (1.0 - ac) * exp(-c * c) - 1.5 * select(ac, exp(-i * i) * smoothstep(-8.0, -4.0, v), v < 0.0)); }
  let a = vec2f((x - 41.0) / 9.5, (y + 23.0) / 12.0); return 0.001 * (h + 1.1 * exp(-dot(a, a)));
}
/** 58 GÜLÜNCE oluğun ağız köşesinin dışından dolanan alt ucu, m (`kivrim.ts` OLGUN köşenin 15 mm üstünde sönüyor, köşenin yanında tek başına ak bir sırt kalıyordu). Kesit hedef gülümsemeden (çizgi 18 L*, iç yaka 25, dış sırt 36, ötesi 22). Çizgi x(y), t = (y + 56) / 10; kh: kahkahanın payı (kas orada kendi kıvrımını açar: tam derinlikte kesik gibi duruyordu). */
fn olukYasli(X: vec3f, kh: f32) -> f32 {
  let x = 1000.0 * abs(X.x); let y = 1000.0 * X.y; if (x < 26.0 || x > 70.0 || y < -74.0 || y > -35.0 || X.z < 0.05) { return 0.0; } let t = 0.1 * y + 5.6; let uc = smoothstep(0.05, 0.06, X.z) /* dış kabarık orada bitmemişti */ * smoothstep(-74.0 + 3.0 * kh, -60.0 + 7.0 * kh, y) * (1.0 - smoothstep(-44.0, -35.0, y));
  if (X.x > 0.0) { /* gölgedeki yan: koyuluğu dik iç yaka verir */ let v = x - 39.0 + 1.8 * t * t; let d = v / select(3.8, 1.9 + 0.5 * kh, v < 0.0); let r = (v - 9.0) / 7.0; return 0.001 * uc * (0.9 * exp(-r * r) * smoothstep(-1.0, 4.0, v) - (3.2 - 1.1 * kh) * exp(-d * d) * smoothstep(-9.0, -4.5, v)); }
  let v = x - 37.5 + select(0.4, 1.2, t > 0.0) * t * t; let ac = exp(-max(0.0, v) / 2.0); let c = max(0.0, v - 7.0) / 10.0; let i = v / 2.6; return 0.001 * uc * ((2.2 - 0.4 * kh) * (1.0 - ac) * exp(-c * c) - (1.9 - 0.5 * kh) * select(ac, exp(-i * i) * smoothstep(-9.0, -4.5, v), v < 0.0));
}
/** 58 KAHKAHADA göz kuyruğundan yanağın ortasına yayılan ince çizgiler (adamın solu), m. İki satır: x(s) = a + b s + c s², s = (y + 8) / 10, dip mm; y uçları [başlar, tam, söner, biter]. */
const YC = array<vec4f, 10>(vec4f(48.2, -5.5, -1.4, 0.45), vec4f(-2.0, -7.0, -13.0, -23.0), vec4f(52.6, -5.6, -1.5, 0.65), vec4f(1.5, -4.0, -11.0, -23.0), vec4f(57.2, -5.0, -2.3, 0.7), vec4f(3.0, -2.0, -8.0, -18.0), vec4f(61.7, -4.5, -3.2, 0.6), vec4f(4.0, -1.0, -7.0, -16.0), vec4f(66.3, -3.2, -5.0, 0.45), vec4f(5.0, 1.0, -4.0, -11.0));
fn yanakCizgi(X: vec3f) -> f32 {
  let x = 1000.0 * X.x; let y = 1000.0 * X.y; if (A.sik.w >= 0.0 || x < 38.0 || x > 72.0 || y < -28.0 || y > 5.0 || X.z < 0.02) { return 0.0; } let p = -A.sik.w * smoothstep(0.5, 1.0, A.sik.y); if (p == 0.0) { return 0.0; } let s = 0.1 * y + 0.8; var h = 0.0;
  for (var j = 0u; j < 10u; j += 2u) { let c = YC[j]; let u = YC[j + 1u]; let e = 0.1 * (c.y + 2.0 * c.z * s); let d = (x - c.x - s * (c.y + c.z * s)) / sqrt(1.0 + e * e); if (abs(d) < 7.0) { let r = (d - 2.6) / 1.6; h += (1.0 - smoothstep(u.y, u.x, y)) * smoothstep(u.w, u.z, y) * c.w * (0.45 * exp(-r * r) - exp(-d * d / 2.6)); } }
  return 0.001 * p * h;
}
/** Yükselme, m (dışa +). Pay iki yanda ayrı (`kivrim.ts` gozKatPay; 1'in üstü yalnız 8'in yaylarını yukarı kaydırır); yaşın payları A.sik.w (artı: 8, eksi: 58) ve A.dudak[1].w (24). */
fn gulKat(X: vec3f, kz: f32) -> f32 {
  let x = 1000.0 * abs(X.x); let y = 1000.0 * X.y; if (x < 12.0 || x > 67.0 || y < -8.0 || y > 28.0 || X.z < 0.05) { return 0.0; } let sag = X.x < 0.0; let ham = select(A.sik.y, A.sik.z, sag); let p = min(ham, 1.0); let kal = 4.0 * (ham - p); /* kahkahada 1 mm'ye dek yukarı (8) */ let q = p * max(kz, 0.75); /* kaz ayağı: gözü kısan kas derinleştirir */ var h = 0.0;
  if (A.sik.w > 0.0) { let n = select(0u, 2u, sag); let kk = 1.0 - smoothstep(5.2, 8.7, select(y - 2.0, y, sag)); /* kapağın kenarına (sol 11,7, sağ 9,7 mm) varmadan söner: ince üçgenler orada ters dönüyordu */ h += A.sik.w * (p * kk * (gulYay(n, x, y - kal) + gulYay(n + 1u, x, y - kal)) + q * gulYay(select(17u, 18u, sag), x, y)); }
  if (A.dudak[1].w > 0.0) { let n = select(4u, 7u, sag); h += A.dudak[1].w * p * (gulYay(n, x, y) + gulYay(n + 1u, x, y) + gulYay(n + 2u, x, y)); if (x > 46.0) { for (var j = select(10u, 14u, sag); j < select(14u, 17u, sag); j++) { h += A.dudak[1].w * q * gulYay(j, x, y); } } }
  if (A.sik.w < 0.0) { /* 58 (`huy/yas.ts` gozKat58; satır 19–21 sol, 22–23 sağ) */ for (var j = select(19u, 22u, sag); j < select(22u, 24u, sag); j++) { h -= A.sik.w * p * gulYay(j, x, y); } }
  return 0.001 * h;
}
/** YÜZ BURUŞUNCA toplam sıkışmanın sınırı (`kivrim.ts` sinirPay): ağın kendi sıkışması, `sikis` eki ve göz sıkmanınki üst üste binince çizgi haritası tavana dayanıyor, burnun yanında kırık siyah çentikler, kaş arasında kısa çizgilerin yerinde siyah delikler açılıyordu. En büyük sıkışma L'ye yumuşakça yaklaşır; öbür yön değişmez. */
fn sinirla(E: vec3f, L: f32) -> vec3f { let d = 0.5 * (E.x - E.y); let r = sqrt(d * d + E.z * E.z); let x = r - 0.5 * (E.x + E.y); if (x <= 0.0 || r < 1e-6) { return E; } return E + (x - L * (1.0 - exp(-x / L))) * 0.5 * vec3f(1.0 - d / r, 1.0 + d / r, -E.z / r); }
fn burunYeri(X: vec3f) -> f32 { return (1.0 - smoothstep(0.019, 0.027, abs(X.x))) * smoothstep(-0.022, -0.014, X.y) * (1.0 - smoothstep(0.012, 0.02, X.y)) * smoothstep(0.074, 0.082, X.z); }
fn kasYeri(X: vec3f) -> f32 { return (1.0 - smoothstep(0.015, 0.022, abs(X.x + 0.002))) * smoothstep(0.012, 0.02, X.y) * (1.0 - smoothstep(0.054, 0.062, X.y)) * smoothstep(0.074, 0.082, X.z); }
/** GÜLEN GENCİN GÖZ ALTI VE ELMACIĞI: yanak yukarı toplanınca deri −0,1…−0,2 kısalır, 58'in çizgi haritası orada saç teli gibi koyu çizgiler açıyordu; hedef gülüşte gencin yanağı düz. Kaz ayağının yeri (|x| > 46 mm) dışarıda. */
fn telYeri(X: vec3f) -> f32 { let x = abs(X.x); return smoothstep(0.014, 0.019, x) * (1.0 - smoothstep(0.041, 0.048, x + 0.4 * max(0.0, X.y) - 0.01 * smoothstep(0.0, 0.008, -X.y))) * smoothstep(-0.04, -0.03, X.y) * (1.0 - smoothstep(0.009, 0.012, X.y)) * smoothstep(0.066, 0.074, X.z); }
fn cekPay(X: vec3f, g: u32) -> f32 { return A.kat[3u * g + 2u].w * (1.0 - smoothstep(CEK_YAKIN, CEK_UZAK, distance(X, A.kat[3u * g].xyz))); } // `cikis.ts` cekPay
override CEK_YAKIN = 0.03; override CEK_UZAK = 0.055;
// Dinamik kırışık: derinin alanı küçülünce şablonun kendi oluğu derinleşir, gerilince açılır (`cikis.ts` kirisik).
fn kirisik(A: f32, w: f32, cek: f32) -> f32 { return 1.0 + w * (KIR * (1.0 - cek) * clamp(0.97 - A, 0.0, 0.3) - 1.6 * clamp(A - 1.03, 0.0, 0.35) - 0.6 * cek); }
const YANAK = vec3f(0.043, -0.022, 0.074);
override KIR = 7.0; override DUZ = 0.6; override TUT_K = 250.0; /* parmak ucunun yarıçapı (m), kıyısı 10 mm yumuşak; en çok basıncı (kPa) */ override PARMAK = 0.004; override PARMAK_PA = 3.0; // parmak arasında kabartı düzleşir
@compute @workgroup_size(64) fn cikis(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x + id.y * 65536u; if (i >= arrayLength(&kose)) { return; } let k = kose[i]; var a = vec4f(0.0); var b = a; var c = a; var p = vec2f(0.0);
  for (var q = bas[k.satir]; q < bas[k.satir + 1u]; q++) { let e = agr[q]; let w = f32(e >> 14u) / 262143.0; let f = Fo[e & 16383u]; a += w * f.a; b += w * f.b; c += w * f.c; p += w * f.p.xy; }
  let u = vec3f(dot(a.xyz, k.tu.xyz), dot(b.xyz, k.tu.xyz), dot(c.xyz, k.tu.xyz)); let v = vec3f(dot(a.xyz, k.tv.xyz), dot(b.xyz, k.tv.xyz), dot(c.xyz, k.tv.xyz));
  let kp0 = A.yanak.z; let kr = kirisik(dot(a.xyz, cross(b.xyz, c.xyz)), k.kir, max(cekPay(k.X, 0u), cekPay(k.X, 1u))); let kb = k.kab * select(1.0 + (kr - 1.0) * kp0, kr, kp0 >= 1.0) * (1.0 - DUZ * clamp(p.y, 0.0, 1.0)) * (1.0 - A.ger.z * bitcast<f32>(k.sikis.z) * acPay(k.X)); var x = k.X - k.kab + vec3f(a.w, b.w, c.w) + vec3f(dot(a.xyz, kb), dot(b.xyz, kb), dot(c.xyz, kb)); if (kp0 < 1.0 && A.yanak.w == 0.0) { x += (1.0 - kp0) * (k.kab - vec3f(dot(a.xyz, kb), dot(b.xyz, kb), dot(c.xyz, kb))); } /* 58'in kabartısı genç yüzde kıpırdamaz: yaşın biçimi kendi derisidir (`huy/yas.ts` cizgi) */ let kp = unpack4x8unorm(A.kiv); var oy = 0.0; if (A.sik.w < 0.0) { let p = select(A.sik.z, A.sik.y, k.X.x > 0.0); if (p > 0.0) { oy = -A.sik.w * min(1.0, 3.0 * p) * olukYasli(k.X, smoothstep(0.5, 1.0, p)); } } if (k.tu.w != 0.0 || k.tv.w != 0.0 || oy != 0.0 || (A.dudak[1].z > 0.0 && k.sikis.w != 0u)) { let gn = 0.008 * unpack2x16snorm(k.sikis.w); var ol = select(k.tu.w, mix(k.tu.w, gn.x, A.dudak[1].z), A.dudak[1].z > 0.0); var kzy = select(k.tv.w * mix(A.goz.x, A.goz.y * mix(1.0, smoothstep(0.004, 0.011, distance(vec2f(abs(k.X.x), k.X.y), vec2f(0.05, 0.014))), min(1.0, 5.0 * abs(A.goz.y - 1.0))) /* çizgiler köşede üst üste binip yumru oluyordu */, smoothstep(0.048, 0.055, abs(k.X.x))), k.tv.w, A.goz.x == 1.0 && A.goz.y == 1.0); if (A.dudak[1].z > 0.0) { kzy = mix(kzy, gn.y * mix(A.goz.x, A.goz.y, smoothstep(0.038, 0.046, abs(k.X.x))), A.dudak[1].z); } if (A.dudak[1].w > 0.0) { let gp = A.dudak[1].w * min(1.0, select(A.sik.z, A.sik.y, k.X.x > 0.0)); kzy *= 1.0 - gp; ol += gp * olukAlt(k.X, select(A.sik.z, A.sik.y, k.X.x > 0.0)); } /* 24 gülünce: göz altı ve kaz ayağı gulKat'ın */ if (A.sik.w < 0.0) { kzy *= 1.0 + A.sik.w * min(1.0, select(A.sik.z, A.sik.y, k.X.x > 0.0)) * (1.0 - smoothstep(0.046, 0.052, abs(k.X.x))); if (k.X.x > 0.0) { kzy *= 1.0 + 0.7 * A.sik.w * smoothstep(0.5, 1.0, A.sik.y) * (1.0 - smoothstep(0.007, 0.011, k.X.y)) * smoothstep(0.046, 0.052, k.X.x); } } /* 58: yalnız göz altının tek yayı yerini bırakır, kaz ayağı kalır; kahkahada elmacığın kısa çizgileri yerini yanakCizgi'ye bırakır */ ol += oy; let nr = normalize(cross(u, v)); let pk = select(kp.yw, kp.xz, k.X.x > 0.0); let yo = select(1.0, -1.0, dot(cross(k.tu.xyz, k.tv.xyz), vec3f(k.X.x, 0.0, k.X.z)) < 0.0); x += nr * pk.y * kzy + normalize(mix(nr, yo * vec3f(select(-0.4, 0.4, k.X.x > 0.0), -0.1, 0.911), 0.6)) * pk.x * ol; /* oluk yanağın sabit yönüne yakın iter: kasın kapattığı kıvrımda iki yaka kendi normali boyunca itilince birbirine çarpıyor, üçgenler ters dönüyordu */ } if (A.sik.x > 0.0) { x += normalize(cross(u, v)) * A.sik.x * sikKat(k.X); } if (A.sik.y + A.sik.z > 0.0) { let gk = gulKat(k.X, select(kp.w, kp.z, k.X.x > 0.0)) + yanakCizgi(k.X); if (gk != 0.0) { let nr = normalize(cross(u, v)); x += nr * gk * clamp(4.0 * nr.z - 0.2, 0.0, 1.0); /* yalnız dış deri: kapağın iç yüzü aynı yerde, ters bakar */ } } let nd = cross(k.tu.xyz, k.tv.xyz); let ck = cekKivrim(k.X, 0u) * clamp(4.0 * dot(nd, A.kat[2].xyz), -1.0, 1.0) + cekKivrim(k.X, 1u) * clamp(4.0 * dot(nd, A.kat[5].xyz), -1.0, 1.0); if (ck != 0.0) { x += normalize(cross(u, v)) * ck * smoothstep(0.03, 0.15, k.kir); }
  if (A.yanak.x + A.yanak.y > 0.0) { let e = vec3f(abs(k.X.x), k.X.yz) - YANAK; x += normalize(cross(u, v)) * select(A.yanak.y, A.yanak.x, k.X.x > 0.0) * exp(-dot(e, e) / (2.0 * 0.0125 * 0.0125)); } // genç yanağın elması gülünce yuvarlanır (`huy/yas.ts` yanak)
  if (A.fon[0].w > 0.0) { x += normalize(cross(u, v)) * fonSirt(k.X); }
  konum[3u * i] = x.x; konum[3u * i + 1u] = x.y; konum[3u * i + 2u] = x.z;
  var ek = vec3f(0.0); if (k.sikis.x != 0u) { let w = unpack4x8unorm(k.sikis.x) * mix(A.sikis[1], A.sikis[0], smoothstep(-0.012, 0.012, k.X.x)); let t = 3.14159265 * unpack4x8unorm(k.sikis.y); let co = cos(t); let si = sin(t); ek = vec3f(dot(w, co * co), dot(w, si * si), dot(w, co * si)); } // ifadenin sıkıştırması (`kivrim.ts` sikisKur)
  var e = vec3f(0.5 * (dot(u, u) - 1.0), 0.5 * (dot(v, v) - 1.0), 0.5 * dot(u, v)) - ek; if (A.sinir.x + A.sinir.y + A.sinir.z > 0.0) { let q = max(A.sinir.x * burunYeri(k.X) + A.sinir.y * kasYeri(k.X), A.sinir.z * telYeri(k.X)); if (q > 0.0) { e = sinirla(e, 1.0 / q); } } ger[i] = vec4f(e, p.x);
}
// YAŞIN KENDİ TABLOSU (yaş değişince bir kez): kaba köşe, açılma yolu ve kabartı o yaşın derisinden; 58 uzayında çözülen yer değiştirme bunun üstüne biner (`cikis.ts` YasYuzey). Her şey `boy`a bölünür: `yas/kart.ts` sonucu boyla çarpar.
struct Yas { /** 8, 24, 90'nın ağırlığı | başın boyu */ w: vec4f, /** 58'in ağırlığı, köşe sayısı */ d: vec4f }
@group(0) @binding(7) var<uniform> Y: Yas;
@group(0) @binding(6) var<storage, read> fark: array<f32>;
@group(0) @binding(3) var<storage, read> yn: array<vec2u>; // kaba köşenin çizim köşesi, açılma payı (f32)
fn yasFark(v: u32) -> vec3f { let n = 3u * u32(Y.d.y); let a = 3u * v; let b = a + n; let c = b + n; return Y.w.x * vec3f(fark[a], fark[a + 1u], fark[a + 2u]) + Y.w.y * vec3f(fark[b], fark[b + 1u], fark[b + 2u]) + Y.w.z * vec3f(fark[c], fark[c + 1u], fark[c + 2u]); }
@compute @workgroup_size(64) fn yasKaba(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= arrayLength(&kaba)) { return; } ku[i] = vec4f((kaba[i].X + yasFark(yn[i].x)) / Y.w.w, bitcast<f32>(yn[i].y)); }
@compute @workgroup_size(64) fn yasYum(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&kug)) { return; } let u = kug[i]; if (u.w <= 0.0) { ku[i] = u; return; } var s = vec3f(0.0); var T = 0.0; for (var q = yb[i]; q < yb[i + 1u]; q++) { let e = yk[q]; let w = f32(e >> 14u); s += w * kug[e & 16383u].xyz; T += w; } ku[i] = vec4f(mix(u.xyz, s / max(T, 1.0), u.w), u.w);
}
@group(0) @binding(1) var<storage, read> yX: array<vec4f>;
@compute @workgroup_size(64) fn yasAc(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (i >= arrayLength(&kug)) { return; } ku[i] = vec4f(kug[i].xyz - yX[i].xyz, 0.0); }
@group(0) @binding(5) var<storage, read_write> koseY: array<Kose>;
override KIR_COK = 0.0008;
@compute @workgroup_size(64) fn yasKose(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x + id.y * 65536u; if (i >= arrayLength(&kose)) { return; } var k = kose[i]; var s = vec4f(0.0); for (var q = bas[k.satir]; q < bas[k.satir + 1u]; q++) { let e = agr[q]; s += f32(e >> 14u) / 262143.0 * yX[e & 16383u]; }
  k.kab = (k.X + yasFark(i)) / Y.w.w - s.xyz; k.kir = mix(min(k.kir, KIR_COK / (0.3 * KIR * max(length(k.kab) * Y.w.w, 1e-6))), k.kir, Y.d.x); k.sikis.z = bitcast<u32>(clamp(s.w, 0.0, 1.0)); koseY[i] = k;
}
