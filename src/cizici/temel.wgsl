// ORTAK: sahne kaydı, alan ışığı, deri rengi, saçılma ağırlıkları, parlaklık. Bağlamalar adla (boru.ts); kullanılmayan düşer.
const PI = 3.14159265;
struct Isik { m: vec3f, alan: f32, u: vec3f, ilk: f32, v: vec3f, adet: f32, L: vec3f, /** piksel, karede görünümlerin 1/adim'ini örnekler */ adim: f32 }
/** Işık karesindeki bir noktadan bakış: x, y birim eksen / tan; f ileri; karo = atlas (kayma, boy). Derinlik doğrusal: 0 yakın, 1 yakın + boy. */
struct Gorunum { s: vec3f, yakin: f32, x: vec3f, boy: f32, y: vec3f, w: f32, f: vec3f, /** siperin kenarı + 1 m; 0: siper yok (golge.wgsl) */ siper: f32, karo: vec4f }
struct Sahne {
  vp: mat4x4f, vpOnce: mat4x4f, goz: vec3f, kare: f32, sag: vec3f, tan: f32, ust: vec3f, oran: f32, ileri: vec3f, portre: f32,
  ekran: vec2f, poz: f32, fon: f32, /** x: 0 tam, >0 parça görüntüsü */ goster: vec4f, ayar: vec4f, isik: array<Isik, 3>, g: array<Gorunum, 32>,
  titre: vec2f, /** TAA payı */ pay: f32, sayac: f32, odak: f32, diyafram: f32, titreOnce: vec2f, /** yüzdeki yağ filmi, 0–1 (dar lobu besler) */ yag: f32, /** deri kabartısının eğim çarpanı */ kabart: f32, /** yakın planda dama düzeni: 0 kapalı, 1 / 2 bu karede boyanan piksellerin eşi */ dama: f32, /** kamera kaç karedir aynı; kesri 0,5 ise ışın sekmesi ile saçılma dönüşümlü (çok yakın plan) */ kam: f32,
}
@bag var<uniform> S: Sahne;

// --- Dikdörtgen ışık: ufka kırpılmış çokgenin kosinüs tümlevi (Lambert; Heitz ve ark. 2016, kenar tümlevinin kesirli uydurması). Dönüş E/(πL).
fn kenarK(x: f32) -> f32 { let y = abs(x); let p = (0.8543985 + (0.4965155 + 0.0145206 * y) * y) / (3.4175940 + (4.1616724 + y) * y); return select(0.5 * inverseSqrt(max(1.0 - x * x, 1e-7)) - p, p, x > 0.0); }
fn kenarN(a: vec3f, b: vec3f, n: vec3f) -> f32 { return dot(cross(a, b), n) * kenarK(dot(a, b)); }
struct Ufuk { t: f32, gir: vec3f, cik: vec3f }
fn kenarU(a: vec3f, za: f32, b: vec3f, zb: f32, n: vec3f, u: ptr<function, Ufuk>) { if (za <= 0.0 && zb <= 0.0) { return; } var p = a; var q = b; if (za <= 0.0 || zb <= 0.0) { let h = normalize(a * abs(zb) + b * abs(za)); if (za <= 0.0) { p = h; (*u).gir = h; } else { q = h; (*u).cik = h; } } (*u).t += kenarN(p, q, n); }
/** Birim köşeli dörtgenin n yarımküresine kırpılmış kosinüs tümlevi. Kırpma dizisiz: ufku kesen iki kenarın kesişimleri birbirine bağlanır (dizili kırpma pikselde iki kat pahalıydı). */
fn dortgen(n: vec3f, a: vec3f, b: vec3f, c: vec3f, d: vec3f) -> f32 {
  let z = vec4f(dot(n, a), dot(n, b), dot(n, c), dot(n, d)); if (all(z <= vec4f(0.0))) { return 0.0; } if (all(z > vec4f(0.0))) { return max(0.0, kenarN(a, b, n) + kenarN(b, c, n) + kenarN(c, d, n) + kenarN(d, a, n)); }
  var u = Ufuk(0.0, vec3f(0.0), vec3f(0.0)); kenarU(a, z.x, b, z.y, n, &u); kenarU(b, z.y, c, z.z, n, &u); kenarU(c, z.z, d, z.w, n, &u); kenarU(d, z.w, a, z.x, n, &u); return max(0.0, u.t + kenarN(u.cik, u.gir, n)); /* döngüye çevirme: ağzın iç yüz hattı (`agizZar`) 5 sn yerine 7 dakikadan uzun derleniyor */
}
fn cokgen(q: array<vec3f, 4>) -> f32 { return dortgen(vec3f(0.0, 0.0, 1.0), normalize(q[0]), normalize(q[1]), normalize(q[2]), normalize(q[3])); }
/** Işığın iki dikdörtgeni (büyük 0,65 + iç 0,35), M ile dönüştürülmüş uzayda. */
fn kareler(l: Isik, P: vec3f, M: mat3x3f) -> f32 {
  let m = M * (l.m - P); let u = M * l.u; let v = M * l.v; let p = 0.55 * u; let q = 0.55 * v; let n = vec3f(0.0, 0.0, 1.0);
  return 0.65 * dortgen(n, normalize(m - u - v), normalize(m + u - v), normalize(m + u + v), normalize(m - u + v)) + 0.35 * dortgen(n, normalize(m - p - q), normalize(m + p - q), normalize(m + p + q), normalize(m - p + q));
}
fn cati(n: vec3f) -> mat3x3f { let s = select(-1.0, 1.0, n.z >= 0.0); let a = -1.0 / (s + n.z); let b = n.x * n.y * a; return mat3x3f(vec3f(1.0 + s * n.x * n.x * a, s * b, -s * n.x), vec3f(b, s + n.y * n.y * a, -n.y), n); } // Duff 2017
/** Gölgesiz aydınlık E (W/m²), beyaz ışıkta ×L. */
fn aydinlik(l: Isik, P: vec3f, n: vec3f) -> f32 { return aydinV(n, isikV(l, P)); }
/** Işığın iki dörtgeninin noktadan görünen köşe yönleri: noktada bir kez kurulur, her normale yeter. */
struct IsikV { a: vec3f, b: vec3f, c: vec3f, d: vec3f, e: vec3f, f: vec3f, g: vec3f, h: vec3f }
fn isikV(l: Isik, P: vec3f) -> IsikV { let m = l.m - P; let p = 0.55 * l.u; let q = 0.55 * l.v; return IsikV(normalize(m - l.u - l.v), normalize(m + l.u - l.v), normalize(m + l.u + l.v), normalize(m - l.u + l.v), normalize(m - p - q), normalize(m + p - q), normalize(m + p + q), normalize(m - p + q)); }
fn aydinV(n: vec3f, v: IsikV) -> f32 { return PI * (0.65 * dortgen(n, v.a, v.b, v.c, v.d) + 0.35 * dortgen(n, v.e, v.f, v.g, v.h)); }
fn kutuPay(q: vec2f) -> f32 { return select(0.65, 1.0, all(abs(q) < vec2f(0.55))); }

// --- Deri rengi: 64×64×4 tablo (renk.ts), log melanin, log kan, oksijen.
@bag var orn: sampler;
@bag var renkTablo: texture_3d<f32>;
fn deriRenk(mel: f32, kan: f32, oks: f32) -> vec3f {
  let t = vec3f(log(clamp(mel, 0.005, 0.15) / 0.005) / log(30.0), log(clamp(kan, 0.001, 0.15) / 0.001) / log(150.0), clamp((oks - 0.3) / 0.65, 0.0, 1.0));
  /* HER lips are redder than the table reaches: more blood than 0.15 goes on taking green and blue away */ let more = max(log(max(kan, 0.001) / 0.15), 0.0);
  return textureSampleLevel(renkTablo, orn, (t * vec3f(63.0, 63.0, 3.0) + 0.5) / vec3f(64.0, 64.0, 4.0), 0.0).rgb * exp(-more * vec3f(0.08, 0.58, 0.60));
}
/** Burley uzaklığı d (mm), kana bağlı (kırmızı 0,36). */
fn sacilmaD(kan: f32) -> vec3f { let k = clamp(kan, 0.004, 0.15) / 0.02; return vec3f(0.36, 0.128, 0.096) * pow(vec3f(k), vec3f(-0.13, -0.37, -0.27)); }

fn yansi(F0: f32, c: f32) -> f32 { let q = 1.0 - clamp(c, 0.0, 1.0); let q2 = q * q; return F0 + (1.0 - F0) * q2 * q2 * q; }
/** GGX · cos (F'siz): D·G2/(4 nv nl)·nl. */
fn ggx(nl: f32, nv: f32, nh: f32, a: f32) -> f32 { let a2 = a * a; let d = nh * nh * (a2 - 1.0) + 1.0; let g = 0.5 / (nl * sqrt(a2 + (1.0 - a2) * nv * nv) + nv * sqrt(a2 + (1.0 - a2) * nl * nl)); return a2 / (PI * d * d) * g * nl; }
/** Fon perdesi: başın 1,5 m arkasında, makineye dik (stüdyo makineyle durur, adam döner). Koyu gri, sağ alta doğru açılan yumuşak degrade; sayılar on portrenin zemininden. Dönüş: ışınım. */
fn fonu(o: vec3f, d: vec3f) -> vec3f { let h = vec3f(0.0, -0.01, 0.05); let t = (dot(h - o, S.ileri) + 1.5) / max(dot(d, S.ileri), 0.05); let q = o + t * d - h; let r = (vec2f(dot(q, S.sag), dot(q, S.ust)) - FON_M) / FON_S; return S.fon * FON_R * (FON_A + FON_B * exp(-dot(r, r))); }
const FON_M = vec2f(0.44, -0.144); const FON_S = vec2f(0.74, 0.50); const FON_R = vec3f(1.004, 1.0, 1.0); const FON_A = 0.385; const FON_B = 0.06; // 17 karede sapma 0,4 / 255
/** Yüzden kaçan ışının gördüğü oda: önü renksiz (mavi fon gölgeyi morartıyordu), arkası fon. 6,3 kat (kenar lambası daralınca 5'ten): beyaz stüdyo duvarları; portrelerin gölgesi alttan bir kutuyu değil her yandan gelen ışığı istiyor (dört açıda en küçük kareler). */ const ODA = 26.0; /* HER: 19 */
fn oda(d: vec3f) -> vec3f { return ODA * S.fon * mix(vec3f(0.0200, 0.0200, 0.0204) /* HER: neutral, was 0.0204, 0.0199, 0.0192 */, vec3f(0.0329, 0.0345, 0.0378), smoothstep(0.0, -1.0, d.z)); }
/** Karışıklık dairesinin yarıçapı, piksel; + arkada, − önde. Ters derinlik z = 0,05 / uzaklık. Fon (z = 0) zaten bulanık çizilir: 0 (yoksa siluetin yarı pikselleri fona yayılır). */
fn daireZ(z: f32, boy: f32) -> f32 { if (z <= 0.0) { return 0.0; } let u = 0.05 / z; return clamp(S.diyafram * (u - S.odak) / u / S.odak / (2.0 * S.tan) * boy, -24.0, 24.0); }
/** Cismin dairesi: hiç 0 olmaz (alfada 0 fonun işareti). */
fn daireC(z: f32, boy: f32) -> f32 { let r = daireZ(z, boy); return select(r, select(-0.01, 0.01, r >= 0.0), abs(r) < 0.01); }
fn pcg(v: ptr<function, u32>) -> f32 { let s = *v; *v = s * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return f32((w >> 22u) ^ w) / 4294967296.0; }
fn karma(a: u32, b: u32, c: u32) -> u32 { var h = (a * 0x9E3779B1u) ^ (b * 0x85EBCA77u + 0x27D4EB2Fu); h = ((h ^ (h >> 15u)) * 0x2C1B3C6Du) ^ (c * 0xC2B2AE3Du); return (h ^ (h >> 13u)) * 0x297A2D39u; }
/** HER: along the parting her hair lies open and the skin sees the lamps; the strands that cast the shadows stand for forty each and would close it. 1 on the line, 0 elsewhere. Place on the unrolled skin, millimetres of the pattern. */
fn herSeam(uv: vec2f) -> f32 { let q = uv * 400.0; let back = smoothstep(352.0, 372.0, q.y); return smoothstep(mix(3.6, 1.8, back), mix(1.0, 0.2, back), abs(q.x - 199.6 - 0.5 * sin(0.27 * q.y))) * smoothstep(341.0, 347.0, q.y) * smoothstep(372.0, 354.0, q.y); }
