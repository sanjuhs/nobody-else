// FÖN MAKİNESİ: mat koyu plastik, saten halka, altıgen ızgara. TEMEL'in ardına eklenir; TAA'dan ve kıldan sonra, titreşimsiz kamerayla çizilir ('ust'), derinliği gerçektir.
// Kenar: örnekleme yok. Siluet kenarından dışarı bir piksellik şerit (kenarVs) 1 → 0 örtüyle karışır.
struct FonKose { p: vec3f, m: f32, n: vec3f, ao: f32 }
struct FonU { m: mat4x4f, once: mat4x4f, /** x: telin kızıllığı */ ek: vec4f, /** kablonun göbeği ve ucu, dünya; bu kare, önceki kare (kablo.ts) */ kab: array<vec4f, 4> }
@bag var<uniform> fonU: FonU;
@bag var<storage, read> fonD: array<FonKose>;
@bag var<storage, read> fonK: array<vec4u>;
struct FonV { @builtin(position) yer: vec4f, @location(0) P: vec3f, @location(1) N: vec3f, @location(2) L: vec3f, @location(3) ao: f32, @location(4) ort: f32, @location(5) s: vec4f, @location(6) o: vec4f, @location(7) @interpolate(flat, either) mal: f32 }
struct FonC { @location(0) renk: vec4f, @location(1) har: vec4f }
struct FonNok { P: vec3f, N: vec3f }
/** Düz kabloyu dünyadaki eğrisine büker: kesit, sapın yönünü eğrinin yönüne taşıyan en kısa dönüşle taşınır. e: 0 bu kare, 2 önceki. */
fn kabloBuk(p: vec3f, n: vec3f, m: mat4x4f, e: u32) -> FonNok {
  let t = dot(p - KAB_A, KAB_Y) / KAB_BOY; let r = p - KAB_A - KAB_Y * t * KAB_BOY; let a = (m * vec4f(KAB_A, 1.0)).xyz; let y = (m * vec4f(KAB_Y, 0.0)).xyz; let b = a + KAB_SERT * y; let c = fonU.kab[e].xyz; let d = fonU.kab[e + 1u].xyz; let u = 1.0 - t;
  let C = u * u * u * a + 3.0 * u * u * t * b + 3.0 * u * t * t * c + t * t * t * d; let D = normalize(u * u * (b - a) + 2.0 * u * t * (c - b) + t * t * (d - c)); let x = cross(y, D); let k = 1.0 / (1.0 + max(dot(y, D), -0.9)); let R = (m * vec4f(r, 0.0)).xyz; let N = (m * vec4f(n, 0.0)).xyz;
  return FonNok(C + R * dot(y, D) + cross(x, R) + x * dot(x, R) * k, N * dot(y, D) + cross(x, N) + x * dot(x, N) * k);
}
fn fonNok(q: FonKose, m: mat4x4f, e: u32) -> FonNok { if (q.m == 4.0) { return kabloBuk(q.p, q.n, m, e); } return FonNok((m * vec4f(q.p, 1.0)).xyz, (m * vec4f(q.n, 0.0)).xyz); }
fn fonKose(i: u32) -> FonV { let q = fonD[i]; let g = fonNok(q, fonU.m, 0u); var v: FonV; v.P = g.P; v.yer = S.vp * vec4f(g.P, 1.0); v.s = v.yer; v.o = S.vpOnce * vec4f(fonNok(q, fonU.once, 2u).P, 1.0); v.N = g.N; v.L = q.p; v.ao = q.ao; v.ort = 1.0; v.mal = q.m; return v; }
@vertex fn vs(@builtin(vertex_index) i: u32) -> FonV { return fonKose(i); }
fn fonEkran(i: u32) -> vec3f { let q = S.vp * vec4f(fonNok(fonD[i], fonU.m, 0u).P, 1.0); return vec3f(q.xy / max(q.w, 1e-4) * 0.5 * S.ekran, q.w); }
/** Kenarın iki komşu üçgeni ekranda aynı yandaysa kenar silüettir: dışına şerit. */
@vertex fn kenarVs(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> FonV {
  let e = fonK[k]; let a = fonEkran(e.x); let b = fonEkran(e.y); let c = fonEkran(e.z); let d = fonEkran(e.w); var bos: FonV; bos.yer = vec4f(0.0, 0.0, 0.0, 1.0); let t = b.xy - a.xy; let l = length(t); if (l < 1e-4 || min(min(a.z, b.z), min(c.z, d.z)) < 0.05) { return bos; }
  let n = vec2f(-t.y, t.x) / l; let x = dot(c.xy - a.xy, n); let y = dot(d.xy - a.xy, n); if (x * y < 0.0) { return bos; } let dis = n * select(1.0, -1.0, x + y > 0.0); let u = i % 6u; let uc = u == 1u || u == 3u || u == 4u; let on = u == 2u || u == 4u || u == 5u;
  var v = fonKose(select(e.x, e.y, uc)); let kay = select(vec2f(0.0), dis * 1.15, on) + t / l * select(-0.3, 0.3, uc); v.yer = vec4f(v.yer.xy + kay / (0.5 * S.ekran) * v.yer.w, v.yer.zw); v.ort = select(1.0, 0.0, on); return v;
}
/** Parlaklık: yansıma yönü çevresinde m genişliğinde lob, üç lambanın dikdörtgeninde; kalanı oda ve fon. */
fn fonParla(P: vec3f, R: vec3f, m: f32) -> vec3f { let C = transpose(cati(R)); let M = mat3x3f(vec3f(1.0 / m, 0.0, 0.0), vec3f(0.0, 1.0 / m, 0.0), vec3f(0.0, 0.0, 1.0)) * C; var t = oda(R); for (var i = 0; i < 3; i++) { t += S.isik[i].L * kareler(S.isik[i], P, M); } return t; }
/** Altıgen gözlü petek: dönüş, en yakın kenara uzaklık (m); göz aralığı `a`. */
fn petek(p: vec2f, a: f32) -> f32 { let s = vec2f(1.0, 1.7320508) * a; let u = p - s * floor(p / s) - 0.5 * s; let q = p + 0.5 * s; let v = q - s * floor(q / s) - 0.5 * s; let c = abs(select(v, u, dot(u, u) < dot(v, v))); return 0.5 * a - max(c.x, dot(c, vec2f(0.5, 0.8660254))); }
/** Kenarı pikselle yumuşayan çizgi: d < en içeride 1. */
fn fonCizgi(d: f32, en: f32, px: f32) -> f32 { return saturate(0.5 + (en - d) / max(px, 1e-6)) * saturate(2.0 * en / max(px, 1e-6)); }
@fragment fn fs(v: FonV) -> FonC {
  let V = normalize(S.goz - v.P); var N = normalize(v.N); if (dot(N, V) < 0.0) { N = -N; } let nv = max(dot(N, V), 0.02); let px = length(fwidth(v.L)) * 0.7; var al = vec3f(0.030, 0.031, 0.034); var F0 = vec3f(0.045); var m = 0.42; var ao = v.ao; var isi = vec3f(0.0);
  let mal = u32(v.mal + 0.5); let on = normalize(transpose(mat3x3f(fonU.m[0].xyz, fonU.m[1].xyz, fonU.m[2].xyz)) * V);
  switch mal {
    case 1u: { al = vec3f(0.02); F0 = vec3f(0.40, 0.395, 0.385); m = 0.34; /* kumlanmış alüminyum: geniş, sönük parıltı */ }
    case 2u: { // ızgara: petek 2,6 mm; ardında 14 mm derinde iki sargı tel
      let tel = petek(v.L.xy, 0.0026); let k = saturate(0.5 + (0.00028 - tel) / max(px, 1e-5)); let ortu = mix(k, 0.21, smoothstep(0.0007, 0.0016, px)); let p2 = v.L.xy - on.xy / max(on.z, 0.25) * 0.014; let r = length(p2); let a = atan2(p2.y, p2.x);
      let sar = fonCizgi(abs(abs(r - 0.0125) - 0.0035 - 0.0004 * sin(a * 40.0)), 0.0005, px); let kar = step(r, 0.0205) * step(0.05, on.z); isi = kar * (1.0 - ortu) * (vec3f(0.0035) + sar * (vec3f(0.012, 0.010, 0.009) + fonU.ek.x * vec3f(0.30, 0.045, 0.006))); al = vec3f(0.028) * ortu; F0 = vec3f(0.05) * ortu; ao = 0.7; m = 0.35;
    }
    case 3u: { // arka emiş: çember çember yarıklar
      let r = length(v.L.xy); let y = abs(fract(r / 0.0030) - 0.5) * 0.0030; let k = fonCizgi(y, 0.00065, px) * step(0.006, r); ao *= 1.0 - 0.92 * mix(k, 0.43, smoothstep(0.0008, 0.002, px)); F0 *= ao; }
    case 4u: { al = vec3f(0.018); m = 0.5; }
    case 5u: { al = vec3f(0.075, 0.077, 0.080); m = 0.30; }
    case 6u: { al = vec3f(0.05); F0 = vec3f(0.30); m = 0.35; }
    default: { // kalıbın birleşme çizgisi ve ince kumlama
      let ek = fonCizgi(abs(v.L.x), 0.00016, px) * smoothstep(-0.017, -0.019, v.L.z); ao *= 1.0 - 0.45 * ek; let h = vec3u(vec3i(floor(v.L * 3500.0)) + 4096); var t = karma(h.x, h.y, h.z); let g = (pcg(&t) - 0.5) * smoothstep(0.00030, 0.00010, px); al *= 1.0 + 0.25 * g; m *= 1.0 + 0.15 * g;
      /* gövdenin iki halka ek yeri (boğaz, arka kapak): 0,7 mm yiv, iki dudağı pahlı */ let hz = select(v.L.z + 0.148, v.L.z + 0.063, v.L.z > -0.1); let yz = fonCizgi(abs(hz), 0.00035, px) * step(-0.045, v.L.y); ao *= 1.0 - 0.8 * yz; F0 *= 1.0 - 0.8 * yz; let pah = smoothstep(0.0013, 0.0005, abs(hz)) * (1.0 - yz) * smoothstep(0.0012, 0.0004, px); N = normalize(N - 0.5 * pah * sign(hz) * fonU.m[2].xyz); }
  }
  var E = vec3f(0.0); for (var i = 0; i < 3; i++) { E += S.isik[i].L * aydinlik(S.isik[i], v.P, N) / PI; } E += oda(N); let R = reflect(-V, N); let q = 1.0 - nv; let F = F0 + max(vec3f(0.75 * (1.0 - m) * (1.0 - m)) - F0, vec3f(0.0)) * q * q * q * q * q; /* pürüzlü yüzey sıyıran bakışta ayna olmaz: çevresinde ak çizgi kalıyordu */
  let c = al * E * ao + F * fonParla(v.P, R, m) * mix(ao, 1.0, 0.3) + isi; let z = S.ileri; let u = max(dot(v.P - S.goz, z), 0.05);
  var har = (v.s.xy / v.s.w - v.o.xy / v.o.w) * vec2f(0.5, -0.5) - S.titreOnce / S.ekran; if (all(abs(har) < vec2f(2e-6))) { har.x = 2e-6; } // tam 0 "başla gider" demektir (kiltaa.wgsl)
  return FonC(vec4f(c, select(daireC(0.05 / u, S.ekran.y), v.ort, KENAR)), vec4f(har, 0.0, v.ort));
}
