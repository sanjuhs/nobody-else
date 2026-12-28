// FENER: el fenerinin kaydı, konisi, yumuşak gölgesi. Dünya, metre. Başına TEMEL istemez; bütün özel adlar `fener…`.
// Kapalıyken (acik 0 ya da kukla: 1×1 sıfır) fenerE = 0, fenerGolge = (1, 0): okuyan dallanmak zorunda değil.
/** yer: camın ortası; yon: birim, fenerden yüze; guc: eksende 0,35 m'de E/π (erişkin 2,8, çocuk 1,26; kameranın uyumu içinde); renk: parlaklığı 1; uzak: haritanın uzak düzlemi (m); vp: dünya → harita, derinlik 0 yakın 1 uzak */
struct Fener { yer: vec3f, acik: f32, yon: vec3f, guc: f32, renk: vec3f, uzak: f32, vp: mat4x4f }
@bag var<uniform> fenerU: Fener;
@bag var fenerG: texture_depth_2d;
@bag var fenerO: sampler_comparison;
/** Camın yarıçapı, m (22 mm'lik kaynak). */ const FENER_CAM = 0.011;
/** Haritanın yarı açısının tanjantı: 34°. */ const FENER_TAN = 0.67450852;

/** Koni payı, c = cos θ; 0,35 m'de: 2,5 cm'lik düz tepeli göbek, 8–10 cm'de sınırı belli etek, dışında ince halka ve 32°'de biten döküntü. */
fn fenerKoni(c: f32) -> f32 { if (c < 0.848) { return 0.0; } let t = degrees(acos(min(c, 1.0))); let a = t / 4.7; let b = t / 9.0; let h = (t - 17.6) / 1.1; return 0.81 * exp(-a * a * a * a) + (0.12 + 0.055 * exp(-b * b)) * (1.0 - smoothstep(10.5, 14.8, t)) + 0.012 * exp(-h * h) + 0.015 * (1.0 - smoothstep(26.0, 32.0, t)); }
/** Koni × 1/r² × renk, E/π; kosinüs ve gölge YOK. */
fn fenerE(P: vec3f) -> vec3f { if (fenerU.acik <= 0.0) { return vec3f(0.0); } let q = P - fenerU.yer; let r2 = max(dot(q, q), 4e-4); return fenerU.renk * (fenerU.guc * fenerU.acik * 0.1225 / r2 * fenerKoni(dot(q, fenerU.yon) / sqrt(r2))); }

fn fenerSayi(n: u32) -> f32 { let s = n * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return f32((w >> 22u) ^ w) / 4294967296.0; }
/** Ayçiçeği dizilişi: k. örnek / n, birim daire; a: dönme (radyan). */
fn fenerNokta(k: u32, n: f32, a: f32) -> vec2f { let t = f32(k) * 2.39996323 + a; return sqrt((f32(k) + 0.5) / n) * vec2f(cos(t), sin(t)); }
/** Haritadaki derinlik → eksen boyunca uzaklık, m. A: izdüşümün derinlik kazancı. */
fn fenerUzakta(z: f32, A: f32) -> f32 { return fenerU.uzak * (A - 1.0) / max(A - z, 1e-6); }
/**
 * x: görünürlük 0–1 (22 mm'lik camın yarı gölgesi), y: ışığın P'ye dek ette aldığı yol, mm (2 mm çevrenin ortalaması; ışık gören yerde ~0).
 * N: geometrik yüzey yönü. n: örneklerin dönüşü; pikselde `piksel karması + kare`, tane için sabit bir sayı.
 * Pay: normal boyunca 0,15 mm + 0,75 texel × eğim (1,5 texel iken yalayan ışıkta gölgenin kenarı 1,4 mm kayıyordu; teğet düzlem sınaması yarısını gereksiz kılıyor, benek artmadı); geniş örnekler P'nin teğet düzlemine göre sınanır (yalayan ışıkta yüzey kendini benek benek gölgelemesin).
 */
fn fenerGolge(P: vec3f, N: vec3f, n: u32) -> vec2f {
  if (fenerU.acik <= 0.0) { return vec2f(1.0, 0.0); }
  let f = fenerU.yon; let q0 = P - fenerU.yer; let w0 = dot(q0, f); if (w0 < 0.01 || w0 < 0.848 * length(q0)) { return vec2f(1.0, 0.0); }
  let M = transpose(fenerU.vp); let A = dot(M[2].xyz, f); let X = M[0].xyz; let Y = M[1].xyz; // X, Y: birim eksen / FENER_TAN
  let boy = f32(textureDimensions(fenerG).x); let tx = 2.0 * FENER_TAN * w0 / boy; let c = dot(N, -normalize(q0));
  let q = q0 + N * (1.5e-4 + 0.75 * tx * sqrt(max(0.0, 1.0 - c * c))); let w = dot(q, f); let o = vec2f(dot(q, X), dot(q, Y)) / w; let a = 6.2831853 * fenerSayi(n);
  // Teğet düzlem: (x, y) ışınında düzlemin uzaklığı = NQ / (N·f + N·X' x + N·Y' y).
  let nq = dot(N, q); let e = vec3f(dot(N, X), dot(N, Y), dot(N, f)) * vec3f(FENER_TAN * FENER_TAN, FENER_TAN * FENER_TAN, 1.0);
  let bak = i32(boy) - 1; var ort = 0.0; var say = 0.0; var yol = 0.0;
  let ara = FENER_CAM * 0.12 / (w * max(w - 0.12, 0.03)) / FENER_TAN; let et = 0.002 / (w0 * FENER_TAN); let o0 = vec2f(dot(q0, X), dot(q0, Y)) / w0; let egik = length(q0) / w0 * 1000.0;
  for (var k = 0u; k < 6u; k++) { // engelleyici ara; ayrıca etteki yol
    let h = fenerNokta(k, 6.0, a); let hh = h * length(h); /* içe sık: dokunan gölgenin engeli burnun dibindedir */ let s = o + hh * ara; let d = fenerUzakta(textureLoad(fenerG, clamp(vec2i((s * vec2f(0.5, -0.5) + 0.5) * boy), vec2i(0), vec2i(bak)), 0), A);
    let sinir = fenerDuzlem(nq, e, s, w, length(hh) * ara * w * FENER_TAN);
    if (d < sinir - 2e-4 && length(hh) * ara <= 1.1 * FENER_CAM * (w - d) / (w * d) / FENER_TAN + 1.0 / boy) { ort += d; say += 1.0; } // yalnız P ile camın arasına gerçekten giren engel: ötekiler yarı gölgeyi şişiriyordu
    let v = o0 + h * et; yol += max(0.0, w0 - fenerUzakta(textureLoad(fenerG, clamp(vec2i((v * vec2f(0.5, -0.5) + 0.5) * boy), vec2i(0), vec2i(bak)), 0), A));
  }
  yol *= egik / 6.0; let b = select(w - 0.004, ort / max(say, 1.0), say > 0.0); // engel bulunmadıysa dar süzgeç: ince engel (kirpik dibi, burun kanadı) kaçmasın
  let r = clamp(FENER_CAM * max(w - b, 0.0) / (w * b) / FENER_TAN, min(2.2 / boy, ara), ara); /* en az 2,2 teksel (3,0: aydınlık deride benek %0,22): 1,5 iken burun kanadının yanında kopuk pembe parça kalıyordu */ var t = 0.0;
  for (var k = 0u; k < 12u; k++) { let h = fenerNokta(k, 12.0, a + 1.7); let s = o + h * r; let d = fenerDuzlem(nq, e, s, w, length(h) * r * w * FENER_TAN); t += textureSampleCompareLevel(fenerG, fenerO, s * vec2f(0.5, -0.5) + 0.5, A - fenerU.uzak * (A - 1.0) / d); }
  return vec2f(t / 12.0, yol);
}
/** Teğet düzlemin s ışınındaki uzaklığı; örnek kayması `kay` (m) olan yerde en çok 3 kat kayar (yalayan açıda patlamasın). */
fn fenerDuzlem(nq: f32, e: vec3f, s: vec2f, w: f32, kay: f32) -> f32 { let p = e.x * s.x + e.y * s.y + e.z; let d = select(w, nq / p, abs(p) > 1e-4); return clamp(d, w - 3.0 * kay, w + 3.0 * kay); }
/** Fondaki görünürlük. Q: ışının başın hemen ardındaki yeri (haritanın içi), k: fenerden perdeye, m. Yarı gölge perdenin gerçek uzaklığından (~10 cm); derideki sınırla kesilince baş gölgesi karton gibi keskindi. Haritanın dışı aydınlık. */
fn fenerFon(Q: vec3f, k: vec3f, n: u32) -> f32 {
  let M = transpose(fenerU.vp); let f = fenerU.yon; let uz = dot(k, f); let q = Q - fenerU.yer; let w = dot(q, f); if (w < 0.02) { return 1.0; } let A = dot(M[2].xyz, f); let o = vec2f(dot(q, M[0].xyz), dot(q, M[1].xyz)) / w; let boy = f32(textureDimensions(fenerG).x); let a = 6.2831853 * fenerSayi(n); var b = 0.0; var say = 0.0;
  for (var k = 0u; k < 8u; k++) { let s = o + fenerNokta(k, 8.0, a) * 0.045; if (any(abs(s) > vec2f(0.99))) { continue; } let d = fenerUzakta(textureLoad(fenerG, vec2i((s * vec2f(0.5, -0.5) + 0.5) * boy), 0), A); if (d < w) { b += d; say += 1.0; } }
  if (say == 0.0) { return 1.0; } b /= say; let r = min(FENER_CAM * max(uz - b, 0.0) / (uz * b) / FENER_TAN, 0.06); let zz = A - fenerU.uzak * (A - 1.0) / w; var t = 0.0;
  for (var k = 0u; k < 24u; k++) { let s = o + fenerNokta(k, 24.0, a + 1.7) * r; t += select(textureSampleCompareLevel(fenerG, fenerO, s * vec2f(0.5, -0.5) + 0.5, zz), 1.0, any(abs(s) > vec2f(0.99))); } return t / 24.0;
}
