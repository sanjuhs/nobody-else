// KAR: tanenin yürüyüşü, konması, erimesi. Dünya, metre; bütün taneler tek tamponda. Kutu dünyada durur (kamerayla kaymaz), kenarı karşı kenarına bağlıdır.
//=== ortak
const TAM = 6.2831853;
/** a: yer xyz, çap mm · b: hız xyz, hal (0 uyur, 1 uçar, 2 deride, 3 kılda, 4 kumaşta, 5 kılda erimiş: tel ucunda damla) · c: konduğu yer (2, 3: baş uzayı), konalı sn · n: konduğu yüzün yönü (aynı uzay), ömrü sn · u: deri uv, faz 0–1, tür (0–15 biçim). Kumaşta (4) a.xyz: en yakın vekil köşesinden fark, u.x: o köşe + 1: tane kumaşla birlikte oynar. 3 ve 4'te u.y: sıcakta erimenin saati, 0–1 */
struct Tane { a: vec4f, b: vec4f, c: vec4f, n: vec4f, u: vec4f }
struct Kar { /** baş: x → M x + T */ m0: vec4f, m1: vec4f, m2: vec4f, /** w: bütün karın payı (bitince söner) */ T: vec4f, /** xyz: ortalama rüzgâr; w: adım sn */ yel: vec4f, /** saat, uyanık tane sayısı, kare no, kar payı 0–1 */ z: vec4f, /** göz bebekleri, dünya; w yarıçap m */ gozL: vec4f, gozR: vec4f, /** burnun önünden geçen tane: yer, çap mm (0 yok); hızı */ yildiz: vec4f, yildizV: vec4f, /** çocuk payı; derinin dizin sayısı; kumaşın üst sınırı, dünya y; hava esiyor */ e: vec4f, /** x: hava sıcağa geçeli sn (0: soğuk); y, z: konmuş tanenin bu sıcaklıkta en kısa, en uzun erime süresi, sn */ s: vec4f }
@bag var<uniform> karU: Kar;
fn kr(v: u32) -> f32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return f32((w >> 22u) ^ w) / 4294967296.0; }
fn basla(p: vec3f) -> vec3f { return karU.m0.xyz * p.x + karU.m1.xyz * p.y + karU.m2.xyz * p.z; }
fn tersi(p: vec3f) -> vec3f { return vec3f(dot(karU.m0.xyz, p), dot(karU.m1.xyz, p), dot(karU.m2.xyz, p)); }
//=== yuru
struct Liste { n: atomic<u32>, d: array<vec4f> }
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read_write> karP: array<Tane>;
@bag var<storage, read_write> damlaEk: Liste;
@bag var<storage, read_write> kumasEk: Liste;
@bag var<storage, read> kose: array<Kose>;
@bag var<storage, read> uvler: array<vec2f>;
@bag var<storage, read> ucgen: array<u32>;
@bag var ucgenH: texture_2d<u32>;
@bag var derinlikH: texture_depth_2d;
/** Havanın dönüşü, m/sn: ~70, 25 ve 13 cm'lik burgaçlar. Her bileşen öbür iki eksene bağlı: sıkışma yok, taneler yığılmaz. */
fn burgac(p: vec3f, t: f32) -> vec3f {
  let a = sin(p.yzx * vec3f(9.1, 8.3, 9.7) + vec3f(0.0, 2.1, 4.2) + 0.55 * t * vec3f(1.0, 0.8, 1.2)) + sin(p.zxy * vec3f(8.7, 9.4, 7.9) + vec3f(1.3, 5.2, 3.1) - 0.45 * t);
  let q = p + 0.05 * a; let b = sin(q.yzx * vec3f(25.1, 23.7, 26.3) + vec3f(4.0, 0.7, 2.9) + 1.3 * t) + sin(q.zxy * vec3f(24.2, 26.9, 22.8) + vec3f(2.2, 3.9, 0.4) - 1.6 * t);
  let c = sin(q.zxy * vec3f(47.0, 51.0, 44.0) + 2.0 * b + 2.7 * t); return vec3f(0.17, 0.10, 0.17) * a + vec3f(0.15, 0.10, 0.15) * b + 0.05 * c;
}
fn uzak(p: vec2i, d: vec2i) -> f32 { return 0.05 / max(textureLoad(derinlikH, clamp(p, vec2i(0), d - 1), 0), 1e-4); }
fn yuzey(p: vec2i, d: vec2i) -> vec3f { let q = (vec2f(p) + 0.5) / vec2f(d) * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0); return S.goz + (S.ileri + S.sag * (q.x * S.tan * S.oran) + S.ust * (q.y * S.tan)) * uzak(p, d); }
/** Yeni doğan tanenin boyu, biçimi: 0,6–3,2 mm, küçüğü çok, irisi seyrek. */
fn dogur(k: ptr<function, Tane>, h: u32) {
  let c = kr(h + 3u); var tur = 0.0; var D = 0.6 + 2.6 * pow(kr(h + 1u), 1.15);
  if (c < 0.65) { tur = floor(kr(h + 4u) * 9.99); } else if (c < 0.85) { tur = 10.0 + floor(kr(h + 4u) * 2.99); D = min(D * 1.25, 3.2); } else if (c < 0.93) { tur = 13.0 + floor(kr(h + 4u) * 1.99); D = min(D, 2.4); } else { tur = 15.0; D = max(D, 1.4); } // küme %65, yıldız %20, plaka %8, iğne %7
  (*k).a.w = D; (*k).u = vec4f(0.0, 0.0, kr(h + 5u), tur);
}
@compute @workgroup_size(64) fn yuru(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= NT) { return; } var k = karP[i]; let dt = karU.yel.w; let t = karU.z.x; let h = i * 97u + u32(karU.z.z) * 7919u; var hal = u32(k.b.w + 0.5);
  if (i == 0u) { let y = karU.yildiz; if (y.w > 0.0) { karP[0] = Tane(vec4f(y.xyz, y.w), vec4f(karU.yildizV.xyz, 1.0), vec4f(0.0), vec4f(0.0), vec4f(0.0, 0.0, 0.37, 10.0)); } else { karP[0].b.w = 0.0; } return; }
  if (k.a.w == 0.0) { dogur(&k, i * 131u); k.a = vec4f((vec3f(kr(i * 7u + 11u), kr(i * 7u + 12u), kr(i * 7u + 13u)) - 0.5) * KUTU + ORTA, k.a.w); k.b = vec4f(0.0, -0.9, 0.0, 0.0); hal = 0u; }
  let sicak = karU.s.x; if (sicak > 0.0) { // sıcakta havadaki tane kendi süresinde küçülüp söner; konmuş olan sıcaklığa göre (45 °C: 1–3 sn, 21 °C: 6–10 sn), her biri kendi saatinde erir
    if (hal == 1u) { let kalan = mix(0.4, 2.3, kr(i + 4000u)) - sicak; if (kalan <= dt) { k.b.w = 0.0; hal = 0u; } else { k.a.w *= 1.0 - dt / kalan; } } else if (hal == 3u || hal == 4u) { let ad = dt / mix(karU.s.y, karU.s.z, kr(i + 3000u)); let kal = max(1.0 - k.u.y, 1e-4); k.u.y += ad; k.c.w += (k.n.w - k.c.w) * min(ad / kal * 1.0001, 1.0) - dt; /* aşağıdaki + dt ile: kalan ömür kalan süreye yayılır, boyu zıplamaz */ if (k.u.y >= 1.0) { k.c.w = k.n.w; } } }
  if (hal >= 3u && karU.e.x > 0.0 && k.n.w - k.c.w > mix(60.0, 0.7, karU.e.x)) { k.c.w += dt * k.n.w; } // yaş çocuğa inerken büyüğün üstünde birikmiş kar bir saniyede erir
  if (hal == 4u && k.u.x > 0.5) { k.c = vec4f(kose[u32(k.u.x + 0.5) - 1u].p + k.a.xyz, k.c.w); }
  if (hal >= 2u) { // konmuş: erir, sonunda damla ya da kumaşta ıslak nokta olur
    k.c.w += dt; if (k.c.w >= k.n.w && hal == 3u && sicak > 0.0 && karU.e.x <= 0.0 && kr(i + 6000u) < 0.4) { k.b.w = 5.0; k.c.w = 0.0; k.n.w = mix(1.5, 4.0, kr(h + 21u)); karP[i] = k; return; } // saçta eriyenin beşte ikisi tel ucunda damla bırakır; hepsi bıraksa erimemiş kar sanılır
    if (k.c.w >= k.n.w) { let V = max(0.073 * pow(k.a.w, 1.4), 0.055); if (i >= IZLI) { /* iz bırakmaz */ } else if (hal == 2u && karU.e.x <= 0.0) { let y = atomicAdd(&damlaEk.n, 1u); if (y < arrayLength(&damlaEk.d)) { damlaEk.d[y] = vec4f(k.u.xy, V, 0.0); } else { atomicSub(&damlaEk.n, 1u); } } else if (hal == 4u) { let y = atomicAdd(&kumasEk.n, 1u); if (y < arrayLength(&kumasEk.d)) { let rl = clamp(0.5 * k.a.w, 1.05, 1.7); kumasEk.d[y] = vec4f(k.c.xyz, select(V, 1000.0 + select(V, 0.36 * 3.1416 * rl * rl, sicak > 0.0), karU.e.x <= 0.0)); /* 1000 + mm³: yerinde kalan nokta (kart.wgsl), ~3 mm: daha büyüğü omuzdaki 200 tanede yamaya birleşir; donda kuru kar az ıslatır, tişört sırılsıklam olmaz */ } else { atomicSub(&kumasEk.n, 1u); } }
      dogur(&k, h); k.a = vec4f((vec3f(kr(h + 6u), 1.0, kr(h + 7u)) - 0.5) * KUTU + ORTA, k.a.w); k.b = vec4f(0.0, -0.9, 0.0, select(0.0, 1.0, f32(i) < karU.z.y)); k.c = vec4f(0.0); }
    karP[i] = k; return; }
  let D = k.a.w; let yassi = k.u.w >= 10.0; let f = mix(1.0, 2.5, kr(i + 5000u)); let w = TAM * (f * t + k.u.z); // yalpalama
  var hedef = karU.yel.xyz + vec3f(0.0, -clamp(0.92 * pow(D / 1.7, -0.32) * select(1.0, 0.85, yassi) * mix(0.75, 1.25, kr(i + 9000u)), 0.5, 1.4) /* iri, gevşek küme yavaş; küçük, sıkı olan hızlı */, 0.0); if (hal == 1u) { hedef += burgac(k.a.xyz, t) + select(0.13, 0.24, yassi) * mix(0.6, 1.5, smoothstep(0.9, 2.6, D)) /* iri olan salınarak iner */ * (0.6 + 0.8 * kr(i + 7000u)) * vec3f(cos(w), 0.35 * cos(2.0 * w), 0.8 * sin(w + TAM * k.u.z)); /* sarmal çizerek iner */ if (karU.e.w > 0.5) { hedef += havaOku(k.a.xyz).xyz; } }
  let once = k.a.xyz; let v = mix(hedef, k.b.xyz, exp(-dt / 0.07)); k.a = vec4f(once + v * dt, D); k.b = vec4f(v, k.b.w);
  if (hal == 1u && dt > 0.0) { // görünen bir yüze çarptı mı: derinlik haritasında önünden arkasına geçti mi
    // dört ara adımda: tepeye düşen tane bir karede 15 mm iner, yuvarlak yüzün önü o arada 4 cm öne gelir
    let d = vec2i(textureDimensions(derinlikH)); let son = k.a.xyz; var onde = false; for (var s = 0u; s <= 4u; s++) { let p = mix(once, son, f32(s) / 4.0); let q1 = S.vp * vec4f(p, 1.0); if (q1.w < 0.2 || any(abs(q1.xy) >= vec2f(q1.w))) { onde = s == 0u; continue; }
      let p1 = vec2i((q1.xy / q1.w * vec2f(0.5, -0.5) + 0.5) * vec2f(d)); let y = uzak(p1, d); if (q1.w <= y) { onde = true; continue; }
      if (onde && q1.w < y + 0.05) { k.a = vec4f(p, D);
        let P = S.goz + (k.a.xyz - S.goz) * (y / q1.w); var no = textureLoad(ucgenH, clamp(vec2i(vec2f(p1) / vec2f(d) * vec2f(textureDimensions(ucgenH))), vec2i(0), vec2i(textureDimensions(ucgenH)) - 1), 0).r; var N = cross(yuzey(p1 + vec2i(3, 0), d) - yuzey(p1 - vec2i(3, 0), d), yuzey(p1 - vec2i(0, 3), d) - yuzey(p1 + vec2i(0, 3), d)); N = normalize(N + 1e-9 * (S.goz - P)); hal = select(3u, 4u, P.y < karU.e.z);
        if (no >= 0x10000000u) { no = 0u; } if (no > 0u) { let j = 3u * (no - 1u); let a = vec3u(ucgen[j], ucgen[j + 1u], ucgen[j + 2u]); let A = kose[a.x].p; let B = kose[a.y].p; let C = kose[a.z].p; let g = cross(B - A, C - A); let l = max(dot(g, g), 1e-20);
          if (abs(dot(P - A, g)) < 0.0012 * sqrt(l)) { if (f32(j) >= karU.e.y) { hal = select(0u, 4u, P.y < karU.e.z); } else { hal = 2u; let e = vec2f(dot(cross(B - P, C - P), g), dot(cross(C - P, A - P), g)) / l; let m = clamp(vec3f(e, 1.0 - e.x - e.y), vec3f(0.0), vec3f(1.0)); let uv = uvler[a.x] * m.x + uvler[a.y] * m.y + uvler[a.z] * m.z; k.u.x = uv.x; k.u.y = uv.y; N = normalize(kose[a.x].n * m.x + kose[a.y].n * m.y + kose[a.z].n * m.z); } } }
        let r = kr(h + 8u); var omur = 0.30 + 0.12 * D * (0.6 + 0.8 * r); if (hal == 3u) { N = normalize(N + vec3f(0.0, 0.8, 0.0) + 0.7 * (vec3f(r, kr(h + 9u), kr(h + 10u)) - 0.5)); omur = mix(mix(1.5, mix(20.0, 60.0, r), karU.z.w), 0.4, karU.e.x); } else if (hal == 4u) { let yat = mix(0.2, 1.0, smoothstep(0.05, 0.55, N.y)); /* dik kumaşta tutunmaz, omzun üstünde birikir */ N = normalize(N + 0.4 * (vec3f(r, kr(h + 9u), kr(h + 10u)) - 0.5)); omur = mix(mix(0.6, mix(10.0, 30.0, r) * yat, karU.z.w), 0.35, karU.e.x); } // deride hemen; soğukta omuzda 10–30, saçta 20–60 sn; çocukta birikmez
        if (hal >= 3u && i >= IZLI) { omur *= 0.8; } k.b = vec4f(0.0, 0.0, 0.0, f32(hal)); if (hal == 4u) { k.c = vec4f(P, 0.0); k.n = vec4f(N, omur); k.u.x = 0.0; k.u.y = 0.0; if (omur > 1.0) { var en = 4e-4; for (var m = KU0; m < min(KU0 + KUN, arrayLength(&kose)); m++) { let f = P - kose[m].p; let u = dot(f, f); if (u < en) { en = u; k.u.x = f32(m + 1u); k.a = vec4f(f, D); } } } } else { k.c = vec4f(tersi(P - karU.T.xyz), 0.0); k.n = vec4f(tersi(N), omur); if (hal == 3u) { k.u.y = 0.0; } }
        karP[i] = k; return; } onde = false; } }
  // Kutunun dışına çıkan, karşı kenardan girer; uyanma ve uyuma yalnız altta (kadraj dışında) olur.
  let o = k.a.xyz - ORTA; let y = 0.5 * KUTU; if (o.y < -y.y) { dogur(&k, h); k.a = vec4f(vec3f((kr(h + 6u) - 0.5) * KUTU.x, o.y + KUTU.y, (kr(h + 7u) - 0.5) * KUTU.z) + ORTA, k.a.w); k.b.w = select(0.0, 1.0, f32(i) < karU.z.y); } else if (o.y > y.y) { k.a.y -= KUTU.y; }
  if (abs(o.x) > y.x) { k.a.x -= sign(o.x) * KUTU.x; } if (abs(o.z) > y.z) { k.a.z -= sign(o.z) * KUTU.z; }
  karP[i] = k;
}
//=== sac
// Kıldan sonra: `ucgenH` kıl karolarında artık üçgen değil, telin derinliğinin bitleri (src/kil/ek.ts). Saça, sakala değen tane orada tutunur; kafa derisine yeni konan da üstündeki tele çekilir.
@bag var<storage, read_write> karP: array<Tane>;
@bag var ucgenH: texture_2d<u32>;
@bag var derinlikH: texture_depth_2d;
/** Saçın önünden süzülenin tutunma sıklığı, 1/sn. */ const TUTAR = 6.0;
@compute @workgroup_size(64) fn sac(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i == 0u || i >= NT) { return; } var k = karP[i]; let hal = u32(k.b.w + 0.5); let deri = hal == 2u && k.c.w == 0.0;
  if ((hal == 3u || hal == 5u) && k.n.w > 1.0 && karU.yel.w > 0.0) { // altındaki saç gitti (yaş değişti): havada asılı kalmaz, erir
    let P = basla(k.c.xyz) + karU.T.xyz; let q = S.vp * vec4f(P, 1.0); if (q.w > 0.2 && all(abs(q.xy) < vec2f(0.98 * q.w))) { let d = vec2i(textureDimensions(derinlikH)); let x = vec2i((q.xy / q.w * vec2f(0.5, -0.5) + 0.5) * vec2f(d)); var y = 1e9; for (var j = 0; j < 9; j++) { y = min(y, 0.05 / max(textureLoad(derinlikH, clamp(x + 4 * vec2i(j % 3 - 1, j / 3 - 1), vec2i(0), d - 1), 0), 1e-4)); } if (y > q.w + 0.015) { k.c.w += 0.8 * karU.yel.w * k.n.w; karP[i] = k; } } return; } if (!(hal == 1u || deri) || karU.yel.w <= 0.0) { return; }
  let son = select(k.a.xyz, basla(k.c.xyz) + karU.T.xyz, deri); let once = select(son - k.b.xyz * karU.yel.w, son, deri); let d = vec2i(textureDimensions(derinlikH)); var onde = deri;
  for (var s = select(0u, 4u, deri); s <= 4u; s++) { let p = mix(once, son, f32(s) / 4.0); let q = S.vp * vec4f(p, 1.0); if (q.w < 0.2 || any(abs(q.xy) >= vec2f(q.w))) { onde = s == 0u; continue; }
    let x = clamp(vec2i((q.xy / q.w * vec2f(0.5, -0.5) + 0.5) * vec2f(d)), vec2i(0), d - 1); let y = 0.05 / max(textureLoad(derinlikH, x, 0), 1e-4); /* saçın, kaşın 22 cm önünden süzülen de tutunur (bakış doğrusu boyunca: ekranda yeri değişmez), yoksa 10 sn'de seçilecek kar birikmiyor; göz hizası ve altı hariç */ var tutar = false; if (!deri && s == 4u && karU.e.x <= 0.0 && karU.s.x <= 0.0 && kr(i + 31u * u32(karU.z.z) + 17u) < TUTAR * karU.yel.w && kr(i + 8000u) >= 0.5 /* ciz.wgsl: burada görünmeyen tane saçta birden belirmesin */ && q.w > y - 0.22 && textureLoad(ucgenH, x, 0).r >= 0x10000000u) { let h = tersi(S.goz + (p - S.goz) * (y / q.w) - karU.T.xyz); tutar = h.y > 0.031 && (h.y > 0.055 || kr(i + 13u * u32(karU.z.z)) < 0.4) /* kaşta daha seyrek */; } if (!tutar && q.w <= y + select(0.0, 0.0011, deri)) { onde = true; continue; }
    if ((onde || tutar) && q.w < y + 0.05 && textureLoad(ucgenH, x, 0).r >= 0x10000000u) { let P = S.goz + (p - S.goz) * (y / q.w); let r = kr(i * 97u + u32(karU.z.z) * 7919u + 8u); let N = normalize(vec3f(r - 0.5, 0.9, kr(i + 31u * u32(karU.z.z)) - 0.2)); k.b = vec4f(0.0, 0.0, 0.0, 3.0); k.c = vec4f(tersi(P - karU.T.xyz), 0.0); k.n = vec4f(tersi(N), mix(mix(1.5, mix(20.0, 60.0, r), karU.z.w), 0.4, karU.e.x)); k.u.y = 0.0; karP[i] = k; return; } onde = false; }
}
//=== bicim
// 16 biçim, üç katlı örneklenmiş: x kapsama, y yüzün parlaklığı. Kusursuz bakışım yok: her kolun boyu, açısı, dalları ayrı bozulur.
@bag var bicimY: texture_storage_2d_array<rgba8unorm, write>;
struct Dz { d: vec4u }
@bag var<uniform> bicimU: Dz;
fn br(v: u32) -> f32 { let s = v * 747796405u + 2891336453u; let w = ((s >> ((s >> 28u) + 4u)) ^ s) * 277803737u; return f32((w >> 22u) ^ w) / 4294967296.0; }
/** a'dan b'ye incelen çubuk: içi 1, kenarı yumuşak. */
fn cubuk(p: vec2f, a: vec2f, b: vec2f, w0: f32, w1: f32) -> f32 { let e = b - a; let u = clamp(dot(p - a, e) / max(dot(e, e), 1e-9), 0.0, 1.0); return 1.0 - smoothstep(0.7, 1.3, length(p - a - e * u) / mix(w0, w1, u)); }
fn don2(p: vec2f, a: f32) -> vec2f { let c = cos(a); let s = sin(a); return vec2f(c * p.x - s * p.y, s * p.x + c * p.y); }
/** Dallı yıldız; `R` yarıçap, `dal` yan dal sayısı. */
fn yildiz(p: vec2f, R: f32, dal: u32, t: u32) -> f32 {
  var o = 1.0 - smoothstep(0.75, 1.25, length(p) / (0.13 * R)); if (length(p) > 1.25 * R) { return 0.0; }
  for (var k = 0u; k < 6u; k++) { let z = t * 61u + k * 17u; let L = R * (0.88 + 0.24 * (br(z) - 0.5)) * select(1.0, 0.55, br(z + 9u) < 0.10); let q = don2(p, -(f32(k) * 1.0471976 + 0.16 * (br(z + 1u) - 0.5))); if (q.x < -0.3 * R || abs(q.y) > 0.55 * R) { continue; } o = max(o, cubuk(q, vec2f(0.0), vec2f(L, 0.0), 0.055 * R, 0.022 * R));
    for (var j = 0u; j < dal; j++) { for (var s = 0u; s < 2u; s++) { let y = z * 3u + j * 7u + s * 101u; let x = L * ((f32(j) + 0.8 + 0.25 * (br(y) - 0.5)) / (f32(dal) + 0.5)); let b = 0.42 * R * (1.0 - 0.75 * x / L) * (0.75 + 0.5 * br(y + 1u)) * select(1.0, 0.25, br(y + 2u) < 0.12); let g = select(-1.0, 1.0, s == 1u) * (1.0472 + 0.12 * (br(y + 3u) - 0.5)); o = max(o, cubuk(q, vec2f(x, 0.0), vec2f(x + b * cos(g), b * sin(g)), 0.034 * R, 0.016 * R)); } } }
  return o;
}
fn bicimi(p: vec2f, i: u32) -> vec2f {
  if (i >= 15u) { let a = cubuk(p, vec2f(-0.84, -0.06), vec2f(0.86, 0.05), 0.055, 0.04); let b = cubuk(p, vec2f(-0.35, -0.42), vec2f(0.45, 0.38), 0.045, 0.03); return vec2f(max(a, b), 0.6 + 0.4 * a); } // iğne
  if (i >= 13u) { var d = 0.0; for (var k = 0u; k < 6u; k++) { let g = (f32(k) + 0.5) * 1.0471976; d = max(d, dot(p, vec2f(cos(g), sin(g))) / (0.74 + 0.10 * (br(i * 31u + k) - 0.5))); } let kap = 1.0 - smoothstep(0.96, 1.03, d); let ic = 0.5 * yildiz(p, 0.80, 0u, i); let hal = smoothstep(0.08, 0.02, abs(d - 0.62)) * 0.3 + smoothstep(0.86, 0.97, d) * 0.35; return vec2f(kap * (0.45 + ic + hal), 0.6 + 0.6 * (ic + hal)); } // plaka
  if (i >= 10u) { let a = yildiz(p, 0.92, 4u + (i % 2u), i); return vec2f(0.92 * a, 0.7 + 0.3 * a); } // yıldız
  // Küme: birbirine takılmış 6–10 küçük billur; aralarında boşluk, kenarı saçaklı.
  var kap = 0.0; var gec = 1.0; var isik = 0.0; let n = 6u + i % 5u; for (var k = 0u; k < n; k++) { let z = i * 211u + k * 29u + 7u; let a = TAM2 * br(z); let r = 0.60 * sqrt(br(z + 1u)) * select(1.0, 0.25, k == 0u); let q = (p - vec2f(cos(a), sin(a)) * r * vec2f(1.0, 0.8)) * vec2f(1.0, 1.0 + 0.9 * br(z + 2u)); let R = 0.33 + 0.21 * br(z + 3u); let u = don2(q, TAM2 * br(z + 4u)); let c = max(0.62 * (1.0 - smoothstep(0.35 * R, 0.95 * R, length(u) * (1.0 + 0.25 * sin(5.0 * atan2(u.y, u.x) + 9.0 * br(z + 5u))))), 0.85 * yildiz(u, 1.15 * R, 2u, z)); gec *= 1.0 - c; isik = max(isik, c * (0.65 + 0.35 * br(z + 6u))); }
  kap = (1.0 - gec) * (1.0 - smoothstep(0.80, 1.0, length(p) + 0.09 * sin(5.0 * atan2(p.y, p.x) + f32(i)))); /* karenin kenarında kesilmesin */ return vec2f(kap, 0.55 + 0.45 * isik);
}
const TAM2 = 6.2831853;
@compute @workgroup_size(8, 8) fn bicim(@builtin(global_invocation_id) id: vec3u) {
  let n = bicimU.d.x; if (id.x >= n || id.y >= n) { return; } let a = bicimU.d.y; var o = vec2f(0.0); for (var y = 0u; y < a; y++) { for (var x = 0u; x < a; x++) { let p = (vec2f(id.xy) + (vec2f(f32(x), f32(y)) + 0.5) / f32(a)) / f32(n) * 2.0 - 1.0; let b = bicimi(p * 1.06, id.z); o += vec2f(b.x, b.x * b.y); } }
  o /= f32(a * a); textureStore(bicimY, id.xy, id.z, vec4f(o.x, o.y / max(o.x, 1e-3), 0.0, 1.0));
}
