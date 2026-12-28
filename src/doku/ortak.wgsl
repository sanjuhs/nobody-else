// Ortak: karma, gürültü, yön. Bütün uzunluklar mm.
const PI = 3.14159265;
// Tamsayı karma pcg3d (Jarzynski & Olano 2020, JCGT 9/3). sin() karması yok: karttan karta değişir.
fn pcg3(q: vec3u) -> vec3u { var v = q * 1664525u + 1013904223u; v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; v ^= v >> vec3u(16u); v.x += v.y * v.z; v.y += v.z * v.x; v.z += v.x * v.y; return v; }
fn kar(p: vec2i, t: u32) -> vec3f { return vec3f(pcg3(vec3u(bitcast<vec2u>(p), t)) >> vec3u(8u)) / 16777216.0; }
fn normalR(r: vec2f) -> f32 { return sqrt(-2.0 * log(max(r.x, 1e-6))) * cos(2.0 * PI * r.y); }
// Gradyan gürültüsü (Perlin), türeviyle: x = değer (~±0,7), yz = d/dp.
// Izgara her tohumda başka döner (dört kesirli dönme): üst üste binen katlar "dokuma" izi bırakmaz.
fn gur(p1: vec2f, t: u32) -> vec3f {
  let dn = array<vec2f, 4>(vec2f(0.8, 0.6), vec2f(0.28, 0.96), vec2f(0.936, -0.352), vec2f(0.6, -0.8))[(t ^ (t >> 7u)) & 3u]; let p = vec2f(dn.x * p1.x - dn.y * p1.y, dn.y * p1.x + dn.x * p1.y);
  let i = vec2i(floor(p)); let f = p - floor(p); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); let du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  let ha = kar(i, t).x * 2.0 * PI; let hb = kar(i + vec2i(1, 0), t).x * 2.0 * PI; let hc = kar(i + vec2i(0, 1), t).x * 2.0 * PI; let hd = kar(i + vec2i(1, 1), t).x * 2.0 * PI;
  let ga = vec2f(cos(ha), sin(ha)); let gb = vec2f(cos(hb), sin(hb)); let gc = vec2f(cos(hc), sin(hc)); let gd = vec2f(cos(hd), sin(hd));
  let a = dot(ga, f); let b = dot(gb, f - vec2f(1.0, 0.0)); let c = dot(gc, f - vec2f(0.0, 1.0)); let d = dot(gd, f - vec2f(1.0, 1.0));
  let k = a - b - c + d; let g = ga + u.x * (gb - ga) + u.y * (gc - ga) + u.x * u.y * (ga - gb - gc + gd) + du * vec2f(b - a + u.y * k, c - a + u.x * k);
  return vec3f(a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * k, dn.x * g.x + dn.y * g.y, dn.x * g.y - dn.y * g.x);
}
/** Aynı yerde iki tohumun `gur().x`'i (bükme): tek metin, iki tur. */
fn gurIki(p: vec2f, t1: u32, t2: u32) -> vec2f { var a = 0.0; var b = 0.0; for (var n = 0; n < 2; n++) { a = b; b = gur(p, select(t1, t2, n == 1)).x; } return vec2f(a, b); }
/** Ayrı yerlerde iki `gur().x`. */
fn gurIkiYer(p: vec2f, q: vec2f, t1: u32, t2: u32) -> vec2f { var a = 0.0; var b = 0.0; for (var n = 0; n < 2; n++) { a = b; b = gur(select(p, q, n == 1), select(t1, t2, n == 1)).x; } return vec2f(a, b); }
/** Art arda iki, üç `gur`: tek metin, değerler aynı. */
fn gurCift(a: vec2f, b: vec2f, ta: u32, tb: u32) -> mat2x3f { var o = mat2x3f(); for (var n = 0; n < 2; n++) { o = mat2x3f(o[1], gur(select(a, b, n == 1), select(ta, tb, n == 1))); } return o; }
fn gurUclu(a: vec2f, b: vec2f, c: vec2f, ta: u32, tb: u32, tc: u32) -> mat3x3f { var o = mat3x3f(); for (var n = 0; n < 3; n++) { o = mat3x3f(o[1], o[2], gur(select(select(a, b, n == 1), c, n == 2), select(select(ta, tb, n == 1), tc, n == 2))); } return o; }
// (cos2θ, sin2θ) → birim yön
fn yonu(c: vec2f) -> vec2f { let l = max(length(c), 1e-6); let k = c / l; return normalize(select(vec2f(abs(k.y), (1.0 - k.x) * sign(k.y + 1e-9)), vec2f(1.0 + k.x, k.y), k.x > 0.0)); }
// Düğüm kaydı (4 B): hücre içi yer 2×8 bit, gözenek çapı 8 bit (0–1,02 mm; 0 = gözenek yok), derinlik 8 bit (0–0,51 mm). 0 = boş hücre.
fn dugYer(k: u32) -> vec2f { return vec2f(f32(k & 255u), f32((k >> 8u) & 255u)) / 256.0; }
fn dugCap(k: u32) -> f32 { return f32((k >> 16u) & 255u) * 0.004; }
fn dugDer(k: u32) -> f32 { return f32(k >> 24u) * 0.002; }
/** Gözeneklerin beşte biri dolu: yağ tıkacı ağzı kapatır, çukur yerine hafif, açık renkli kabarcık olur. Çukurun çarpanı. */
fn dugDolu(ha: vec2i, cap: f32, t: u32) -> f32 { let r = kar(ha, t ^ 0x5bu); return select(1.0, -0.12 - 0.3 * r.y, r.x < 0.24 * smoothstep(0.13, 0.22, cap)); }
// Çizgi derinliği: kenarın kendi rastgelesi (iki uçtaki hücre numarasından, iki yönden de aynı) × yöne göre yavaş değişen pay:
// 1,6 mm'lik alanda bir yön öne çıkar, aynı doğrultudaki kenarlar birlikte derinleşir; ağ kopuk çizik değil, süren oluk olur.
fn kenarCarpan(a: vec2i, b: vec2i, t: u32) -> f32 { let r = kar(a + b, t ^ 0x51u) ; return exp(0.32 * clamp(normalR(r.xy), -2.2, 2.0) - 0.05); }
fn olukYon(p: vec2f, t: u32) -> vec2f { return 1.5 * vec2f(gur(p / 1.6, t ^ 13u).x, gur(p / 1.6 + 71.3, t ^ 14u).x); }
fn olukCarpan(e: vec2f, o: vec2f) -> f32 { let l = max(dot(e, e), 1e-9); return exp(o.x * (e.x * e.x - e.y * e.y) / l + o.y * 2.0 * e.x * e.y / l - 0.1); }
fn yonCarpan(e: vec2f, yn: vec2f, a: f32) -> f32 { let c = dot(e, yn) / max(length(e), 1e-6); return max(0.25, 1.0 + 1.3 * (a - 1.0) * (2.0 * c * c - 1.0)); }
// Gözenek kesiti: üç Gauss (genişlik çarpanı, derinlik payı): yayvan ağız, huni, dar delik.
const GOZ = array<vec2f, 3>(vec2f(1.35, 0.36), vec2f(0.85, 0.34), vec2f(0.42, 0.3));
// Gözeneğin kendi uzaması ve yön sapması
fn gozSekil(h: vec2i, uz: f32, yn: vec2f, t: u32) -> vec3f { let r = kar(h, t ^ 0x7au); let e = max(1.0, 1.0 + (uz - 1.0) * (0.4 + 1.2 * r.x) + 0.12 * (r.z - 0.5)); let q = (r.y - 0.5) * 0.7; return vec3f(vec2f(yn.x * cos(q) - yn.y * sin(q), yn.x * sin(q) + yn.y * cos(q)), e); }
// Yerel ölçü: UV karesinde d mm → deride gerçek mm. A = √metrik (a11, a12, a22), bakışımlı (P katman 4). Ters: eğim ve moment dönüşümü.
fn olc(A: vec3f, d: vec2f) -> vec2f { return vec2f(A.x * d.x + A.y * d.y, A.y * d.x + A.z * d.y); }
fn olcTers(A: vec3f) -> vec3f { return vec3f(A.z, -A.y, A.x) / max(A.x * A.z - A.y * A.y, 1e-4); }
fn olcKov(A: vec3f, S: vec3f) -> vec3f { let a = olc(A, vec2f(S.x, S.z)); let b = olc(A, vec2f(S.z, S.y)); let c = olc(A, vec2f(a.x, b.x)); return vec3f(c.x, A.y * a.y + A.z * b.y, c.y); }
const KARO = 32u; // hücre kaydı bu boyda karolarla tutulur; tablo düğüm tamponunun sonunda (0 = karo yok)
// Üç boyutlu gradyan gürültüsü (yalnız değer): UV'nin gerildiği yerde (kulak arkası, tepe, ense) renk lekeleri çizgi çizgi uzamasın diye deri noktasının kendi yerinden.
fn gur3(p: vec3f, t: u32) -> f32 {
  let i = vec3i(floor(p)); let f = p - floor(p); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); var v = 0.0;
  for (var k = 0; k < 8; k++) { let o = vec3i(k & 1, (k >> 1) & 1, k >> 2); let g = vec3f(pcg3(bitcast<vec3u>(i + o) ^ vec3u(t, t * 7u, t * 13u)) >> vec3u(8u)) / 8388608.0 - 1.0; let w = mix(1.0 - u, u, vec3f(o)); v += w.x * w.y * w.z * dot(g, f - vec3f(o)); }
  return v * 1.15;
}
// İKİ HARİTA (ana geçişin 16 dokuluk sınırı): yükseklikler tek r16float dizide, renk + bölge sayıları + momentler tek rgba8 dizide.
// Yükseklik dizisi: 0…KT²−1 kırışık (KT = 2 ise dört karo; komşu karoyla PAY kadar örtüşür, dikişi yok), sonra kalıcı kabartı, sonra gözenek + ağ.
const PAY = 0.0078125;
struct Karoda { uv: vec2f, k: i32, /** türevlerin çarpanı */ s: f32 }
fn karoda1(uv: vec2f, kt: i32) -> Karoda { if (kt < 2) { return Karoda(uv, 0, 1.0); } let t = step(vec2f(0.5), uv); let s = 1.0 / (0.5 + 2.0 * PAY); return Karoda((uv - 0.5 * t + PAY) * s, i32(t.x + 2.0 * t.y), s); }
// rgba8 dizi: katman 0 renk (T3); katman 1: çeyrek boy karolarda P'nin beş katmanı (ilk iki sıra), sağ alt çeyrekte momentler (T2).
fn momentUv(uv: vec2f, n: f32) -> vec2f { return 0.5 + 0.5 * clamp(uv, vec2f(2.0 / n), vec2f(1.0 - 2.0 / n)); }
fn momentAc(c: vec4f) -> vec4f { let s = 2.0 * c.xy; return vec4f(s * s, (2.0 * c.z - 1.0) * s.x * s.y, c.w); }
