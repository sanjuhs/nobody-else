/**
 * HAVA OKUMA: saç, kumaş, su, ter, buğu, kar aynı alanı buradan okur. Metin kendi başına yeter; bağlar adla (`havaU`, `havaH`, `havaO`).
 * `havaH`: baş uzayında 64×80×64, xyz m/sn, w Pa; ardındaki 7 katman boşluk + kalıntı (aşağıda). `acik` 0 iken doku hiç okunmaz.
 * Izgaradan (6,25 mm) küçük girdap burada eklenir: 5 / 9 / 14 Hz'lik üç boy (yarım dalga 35 / 23 / 15 mm), hız boyunca en çok ±%35, yana ±%21.
 * `zaman` girdap saatidir (sn, 512'de başa döner; tam uyar). Kare hızı 50'nin altına inince yavaşlatılır: en hızlı bant ≤ 0,28 × kare hızı.
 */
struct Hava { ters: mat4x4f, kok: vec3f, acik: f32, boy: vec3f, zaman: f32 }
@bag var<uniform> havaU: Hava;
@bag var havaH: texture_3d<f32>;
@bag var havaO: sampler;
const HAVA_R1 = mat3x3f(vec3f(0.36, 0.48, -0.80), vec3f(-0.80, 0.60, 0.0), vec3f(0.48, 0.64, 0.60));
const HAVA_R2 = mat3x3f(vec3f(0.6667, -0.3333, 0.6667), vec3f(0.6667, 0.6667, -0.3333), vec3f(-0.3333, 0.6667, 0.6667));
const HAVA_R3 = mat3x3f(vec3f(0.2857, 0.8571, 0.4286), vec3f(0.4286, -0.5143, 0.7429), vec3f(0.8571, -0.0286, -0.5143));
/** Bir girdap boyu. q: yer / dalga boyu; s: geçen salınım (Hz × saat). Örüntü akış yönünde salınım başına bir dalga boyu yürür; iki yarım kaydırmalı kopya sırayla sönüp yenilenir, yoksa dönen akış örüntüyü sonsuza dek burar. */
fn havaBant(q: vec3f, d: vec3f, s: f32, R: mat3x3f) -> vec3f {
  let a = 0.5 * s; let b = a + 0.5; let f = fract(a); let g = fract(b); let w = 3.14159265 * f;
  let u = fract((floor(a) % 256.0 + 1.0) * vec3f(0.618034, 0.754878, 0.569840)); let v = fract((floor(b) % 256.0 + 1.5) * vec3f(0.754878, 0.569840, 0.618034));
  return sin(w) * sin(6.2831853 * (R * (q - d * (2.0 * f - 1.0)) + u)) + abs(cos(w)) * sin(6.2831853 * (R * (q - d * (2.0 * g - 1.0)) + v));
}
/** Dünya yeri (m) → dünya hızı (m/sn) ve basınç (Pa, durgun havanın üstü). Kutunun dışında 0; kenarda 12 mm'de söner. */
fn havaOku(P: vec3f) -> vec4f {
  if (havaU.acik <= 0.0) { return vec4f(0.0); }
  let p = (havaU.ters * vec4f(P, 1.0)).xyz; let t = (p - havaU.kok) / havaU.boy; let k = min(t, 1.0 - t) * havaU.boy; let pay = clamp(min(k.x, min(k.y, k.z)) / 0.0125, 0.0, 1.0); if (pay <= 0.0) { return vec4f(0.0); }
  let h = textureSampleLevel(havaH, havaO, vec3f(t.xy, t.z * 64.0 / 71.0), 0.0) * pay; let l = length(h.xyz); if (l < 0.02 && abs(h.w) < 0.02) { return vec4f(0.0); }
  let d = h.xyz / (l + 0.3); let z = havaU.zaman; let n = clamp(0.45 * havaBant(p / 0.070, d, 5.0 * z, HAVA_R1) + 0.32 * havaBant(p / 0.046, d, 9.0 * z, HAVA_R2) + 0.23 * havaBant(p / 0.030, d, 14.0 * z, HAVA_R3), vec3f(-1.0), vec3f(1.0));
  let e = h.xyz / max(l, 1e-4); let en = dot(n, e); let boyuna = clamp(en, -1.0, 1.0); let v = h.xyz * (1.0 + 0.35 * boyuna) + 0.21 * l * (n - e * en);
  /* durma noktasında hız yok, basınç yine oynar */ let b = 1.0 + 0.35 * mix(n.y, boyuna, dot(d, d));
  return vec4f(v * mat3x3f(havaU.ters[0].xyz, havaU.ters[1].xyz, havaU.ters[2].xyz), h.w * b * b);
}
/** KALINTI: saçın son yediği yel. 32×32×24 hücre (~13–17 mm), `havaH`nin 65–70. katmanında ikişerden dört döşeme. Fön üflerken 0,6 sn'de dolar, gidince 8 sn'de %25'e, 22 sn'de sıfıra iner. */
fn havaKat(x: vec2f, a: f32) -> vec4f { let k = a % 4.0; return textureSampleLevel(havaH, havaO, vec3f((x + 32.0 * vec2f(k % 2.0, floor(0.5 * k))) / vec2f(64.0, 80.0), (65.5 + floor(0.25 * a)) / 71.0), 0.0); }
/** Dünya yeri → dünya hızı × pay (girdapsız ortalama), w: pay 0–1. Hız = xyz / w. */
fn havaKalinti(P: vec3f) -> vec4f {
  if (havaU.acik <= 0.0) { return vec4f(0.0); } let t = ((havaU.ters * vec4f(P, 1.0)).xyz - havaU.kok) / havaU.boy; if (any(t <= vec3f(0.0)) || any(t >= vec3f(1.0))) { return vec4f(0.0); }
  let x = clamp(32.0 * t.xy, vec2f(0.5), vec2f(31.5)); let z = clamp(24.0 * t.z - 0.5, 0.0, 23.0); let a = floor(z); let h = mix(havaKat(x, a), havaKat(x, min(a + 1.0, 23.0)), z - a);
  return vec4f(h.xyz * mat3x3f(havaU.ters[0].xyz, havaU.ters[1].xyz, havaU.ters[2].xyz), h.w);
}
