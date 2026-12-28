// YER TUTUCU DERİ: doku/deri.wgsl'i gelene dek aynı imza, aynı kayıt. Bölge değeri köşeden pişmiş haritadan, benek ve kabartı gürültüden.
struct Deri { egim: vec2f, yukseklik: f32, oyuk: f32, puruz: vec3f, yag: f32, melanin: f32, kan: f32, oksijen: f32, sakal: f32, parlak: f32, /** 0–1: mikro çukuru dolduran yağ filmi (dar lob) */ film: f32, /** sıyıran ışıkta: ayna payının katı, yağ filmi, α katı */ islak: vec3f, /** saçılma uzaklığının katı */ sacil: f32 }
var<private> kbKis: f32 = 1.0; /* kubbe.wgsl: 24, arka lambanın payı */ var<private> yaG: vec4f = vec4f(0.0); /* yanakag.wgsl: sol yanağın ağı */
@bag var tenH: texture_2d<f32>; // melanin, kan, oksijen, + sakal / − ince yer
@bag var yagH: texture_2d<f32>; // α dar, α geniş, dar payı, F0 çarpanı
fn hsh(p: vec2i, t: u32) -> vec2f { let h = karma(bitcast<u32>(p.x), bitcast<u32>(p.y), t); return vec2f(f32(h & 0xffffu), f32(h >> 16u)) / 65536.0; }
fn gurl(p: vec2f, t: u32) -> vec3f { // değer ve türev
  let i = vec2i(floor(p)); let f = fract(p); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); let du = 30.0 * f * f * (f * (f - 2.0) + 1.0); let a = hsh(i, t).x; let b = hsh(i + vec2i(1, 0), t).x; let c = hsh(i + vec2i(0, 1), t).x; let d = hsh(i + vec2i(1, 1), t).x;
  return vec3f(a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d) - 0.5, du * vec2f(b - a + u.y * (a - b - c + d), c - a + u.x * (a - b - c + d)));
}
fn deri(uv: vec2f, fpx: vec2f, fpy: vec2f, gerinim: vec3f) -> Deri {
  let T = textureSampleLevel(tenH, orn, uv, 0.0); let Y = textureSampleLevel(yagH, orn, uv, 0.0); let p = uv * 400.0; let fp = 400.0 * max(length(fpx), length(fpy)); let y = saturate((Y.z - 0.15) / 0.25); // mm
  let b1 = gurl(p / 9.0, 1u).x + 0.6 * gurl(p / 3.7, 2u).x; let b2 = gurl(p / 7.0 + 31.0, 3u).x + 0.7 * gurl(p / 2.4, 4u).x + 0.5 * gurl(p / 1.1, 5u).x; var e = vec2f(0.0); var h = 0.0; var oy = 1.0; var s2 = 0.0;
  // Kabartı: ince kırışık dalgası (1,3 / 0,6 mm) ve gözenek çukurları; ayak izinden küçüğü pürüze geçer.
  for (var i = 0; i < 2; i++) { let L = select(0.55, 1.25, i == 0); let g = gurl(p / L + 7.0 * f32(i), 6u + u32(i)); let k = 1.0 - smoothstep(0.25, 0.8, fp / L); let a = select(0.022, 0.035, i == 0); e += k * a * g.yz / L; h += k * a * g.x; s2 += (1.0 - k * k) * 0.35 * a * a / (L * L); }
  let c = 0.95; let q = p / c; let ic0 = vec2i(floor(q)); let kg = 1.0 - smoothstep(0.25, 0.7, fp); if (kg > 0.0) { for (var j = -1; j <= 1; j++) { for (var i = -1; i <= 1; i++) { let g = ic0 + vec2i(i, j); let r = hsh(g, 9u); let r2 = hsh(g, 10u); let x = (q - vec2f(g) - 0.15 - 0.7 * r) * c; let s = mix(0.07, 0.15, r2.x * y); let G = exp(-dot(x, x) / (2.0 * s * s)) * step(r2.y, 0.35 + 0.6 * y); let D = kg * mix(0.02, 0.07, y * r2.x); e += D * G * x / (s * s); h -= D * G; oy -= 0.5 * kg * G * r2.x * (0.3 + 0.7 * y); } } }
  var o: Deri; o.egim = e; o.yukseklik = h; o.oyuk = max(oy, 0.3); let a = sqrt(Y.x * Y.x + 2.0 * s2 * 0.5); o.puruz = vec3f(a / 0.92, a / 0.92, 0.0); o.yag = y; o.melanin = T.x * exp(0.32 * b1); o.kan = T.y * exp(0.42 * b2); o.oksijen = T.z; o.sakal = max(T.w, 0.0); o.parlak = 1.0; o.islak = vec3f(1.0, 0.0, 1.0); o.sacil = 1.0; return o;
}
// Yaşın alanları (deri.wgsl DeriAyar'ın yuzey.wgsl'de okunanı): burada hep 58.
struct YasYer { yas: vec4f, agr: vec4f } const dA = YasYer(vec4f(0.0, 0.58, 1.0, 1.0), vec4f(0.0, 0.0, 1.0, 0.0)); const YAS_KULAK = vec4f(0.0); const YAS_GOLGE = vec4f(0.0); const YAS_DOLGU = mat4x4f(); const YAS_DOLGUR = vec3f(0.0);
fn kapAc(k: f32) -> f32 { return k; }
fn kapakYeri(pay: f32, kap: f32, yer: vec2f, px: vec2f, py: vec2f, fx: vec2f, fy: vec2f, boy: vec2f) {}
fn kiEgim(uv: vec2f, tu: vec3f, tv: vec3f) -> vec2f { return vec2f(0.0); } fn kapakSuz(mm: f32) {} fn yzUzak(fp: f32) -> f32 { return 1.0; } fn yzGer(uv: vec2f) -> f32 { return 0.0; }
