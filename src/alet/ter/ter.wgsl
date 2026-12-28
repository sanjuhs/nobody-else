//# ortak
// TER: gözenekten doğan boncuklar. Bez listesi üstünde çalışır (doku boyu iş yok); çıktı `terH` (r32uint 1024²):
//   (üst 1024 satır: her tekselde bir küçük boncuk; altındaki 256 × 256: 4 × 4 tekselik göz başına bir ÖNCÜ boncuk, yer gözün içinde /64, hacim birimi IRI)
//   bit 0–5 yer x, 6–11 yer y (teksel içi, /64) · 12–27 hacim (1e-6 mm³) · 28–31 tohum. 0 = boncuk yok. Hacim V = 1,136·r³ (küre takkesi, değme açısı 65°, r değme yarıçapı).
struct TerU { dt: f32, kare: u32, n: u32, /** yüze su çarptı, 1 → 0 (1,2 sn): boncuk suya karışır */ yika: f32,
  /** boncuk akısı ve yalnız nemin film akısı (mm³/sn, payı 1 olan bez) */ aki: f32, nem: f32, /** 0–1: ter; uyanan bez payı */ ter: f32, uyanan: f32, /** kuruma katı */ kuru: f32, /** 0: erişkin */ cocuk: f32, /** çocukta fazla boncukların çekilmesi, 1/sn */ cek: f32, /** boynun ıslaklığı, 0–1 (yuzey.wgsl `terBoyun`) */ boy: f32, /** ter görünümünün payı, açılınca 1,2 sn'de 0 → 1: yüz suyla ıslakken sıcağa geçince deri bir karede ağarmasın */ giris: f32, b0: f32, b1: f32, b2: f32 }
@bag var<uniform> U: TerU;
const TACI = 1.136; const DEVIR = 0.06; /** öncü boncuğun hacim birimi, mm³ (en çok 3,3) */ const IRI = 5e-5; /** iç birim: 1e-7 mm³ */ const IB = 1e7;
fn krs(a: u32, b: u32) -> u32 { var h = (a * 0x9e3779b1u) ^ (b * 0x85ebca77u + 0x3c6ef372u); h ^= h >> 15u; h *= 0x2c1b3c6du; h ^= h >> 12u; h *= 0x297a2d39u; h ^= h >> 15u; return h; }
fn rst(h: u32) -> f32 { return f32(h >> 8u) / 16777216.0; }
fn yari(V: f32) -> f32 { return pow(max(V, 0.0) / TACI, 0.333333); }
/** Gözün içindeki boncuk: teksel cinsinden yeri. */ fn iriYer(g: vec2i, k: u32) -> vec2f { return 4.0 * (vec2f(g) + (vec2f(f32(k & 63u), f32((k >> 6u) & 63u)) + 0.5) / 64.0); }
fn teksel(a: u32) -> vec2i { return vec2i(i32(a & 1023u), i32((a >> 10u) & 1023u)); }
fn ici(a: u32) -> vec2f { return vec2f(f32((a >> 20u) & 63u), f32(a >> 26u)) / 64.0 + 0.0078; }

//# topla
// Ham bez listesi: 8×8 tekselik kutular sırayla, kutuda tarama sırasıyla (kutu başı dizisi komşu aramaya yarar). SAY: yalnız say. Yer gözenek düğümünden gelir: önce küçük ağızlar, sonra ağzı görünmeyen düğüm, iri gözenek en çok %15.
@bag var payT: texture_2d<f32>; @bag var<storage, read> dDug: array<u32>; /** mm, kenardaki hücre, hücre mm, tohum */ @bag var<uniform> dA: vec4f; @bag var<storage, read_write> blok: array<u32>; @bag var<storage, read_write> ham: array<u32>;
fn bez(t: vec2u) -> u32 {
  let o = t.y * 1024u + t.x; if (rst(krs(o, 71u)) >= textureLoad(payT, t / 4u, 0).r) { return 0xffffffffu; }
  let n = u32(dA.y); let k0 = n / 1024u; var en = 9.0; var y = vec2f(rst(krs(o, 5u)), rst(krs(o, 6u)));
  if (arrayLength(&dDug) >= n * n && k0 > 0u) { for (var j = 0u; j < k0; j++) { for (var i = 0u; i < k0; i++) { let h = t * k0 + vec2u(i, j); let k = dDug[h.y * n + h.x]; if (k == 0u) { continue; } let r = krs(h.y * n + h.x, 9u); let cap = f32((k >> 16u) & 255u) * 0.004; if (cap > 0.13 && rst(r) > 0.15) { continue; } let s = select(select(2.0, 0.0, cap > 0.03 && cap <= 0.13), 1.0, cap <= 0.03) + 0.9 * rst(krs(r, 3u)); if (s < en) { en = s; y = (vec2f(vec2u(i, j)) + vec2f(f32(k & 255u), f32((k >> 8u) & 255u)) / 256.0) / f32(k0); } } } }
  let c = min(vec2u(y * 64.0), vec2u(63u)); return t.x | (t.y << 10u) | (c.x << 20u) | (c.y << 26u);
}
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = id.y * 128u + id.x; var m = 0u; let bas = blok[b];
  for (var c = 0u; c < 64u; c++) { let a = bez(id.xy * 8u + vec2u(c & 7u, c >> 3u)); if (a == 0xffffffffu) { continue; } if (!SAY) { let y = bas + m; if (y < arrayLength(&ham)) { ham[y] = a; } } m++; }
  if (SAY) { blok[b] = m; ham[0] = 0u; }
}

//# birles
// Değen iki boncuk: küçük olan (eşitse numarası büyük olan) ~100 ms'de en irisine boşalır. Komşular önceki karenin terH'sinden okunur; hacim atomik gelen kutusuna gider, defter kapanır.
@bag var<storage, read> liste: array<vec2u>; @bag var<storage, read_write> hal: array<vec2f>; @bag var<storage, read_write> gelen: array<atomic<u32>>; @bag var<storage, read> blok: array<u32>; @bag var terH: texture_2d<u32>; @bag var konumH: texture_2d<f32>; @bag var normalH: texture_2d<f32>;
//SAY @bag var<storage, read_write> say: array<atomic<u32>>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= U.n) { return; } let V = hal[i].x; if (V < 2e-6) { return; } let a = liste[i].x; let t = teksel(a); let ben = textureLoad(terH, t, 0).r; let oncu = ((liste[i].y >> 18u) & 7u) == 0u; let vb = (ben >> 12u) & 0xffffu; if (vb == 0u && !oncu) { return; }
  let mu = vec2f(textureLoad(konumH, t, 0).w, textureLoad(normalH, t, 0).w) / 1.024; let p = ici(a); let ri = yari(V); var en = vb; var h = vec2i(-1); let no = t.y * 1024 + t.x;
  { let g0 = t / 4; let py = vec2f(t) + p; var iv = V; for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { let g = g0 + vec2i(x, y); if (any(g < vec2i(0)) || any(g > vec2i(255)) || (oncu && x == 0 && y == 0)) { continue; } let k = textureLoad(terH, g + vec2i(0, 1024), 0).r; let v = f32((k >> 12u) & 0xffffu) * IRI; if (v <= iv) { continue; } let q = iriYer(g, k); if (length((q - py) * mu) < 0.97 * (ri + yari(v))) { iv = v; h = vec2i(floor(q)); } } } }
  if (h.x < 0 && !oncu) { for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) { let o = t + vec2i(x, y); if ((x == 0 && y == 0) || any(o < vec2i(0)) || any(o > vec2i(1023))) { continue; } let k = textureLoad(terH, o, 0).r; let v = (k >> 12u) & 0xffffu; if (v < en || v == 0u) { continue; } if (v == vb && o.y * 1024 + o.x > no) { continue; } if (v == en && h.x >= 0) { continue; }
    let d = (vec2f(vec2i(x, y)) + vec2f(f32(k & 63u), f32((k >> 6u) & 63u)) / 64.0 - p + 0.0078) * mu; if (length(d) < ri + yari(f32(v) * 1e-6)) { en = v; h = o; } } } }
  if (h.x < 0) { return; } let b = u32((h.y >> 3u) * 128 + (h.x >> 3u)); var j = blok[b]; let son = blok[b + 1u]; for (; j < son; j++) { if (all(teksel(liste[j].x) == h)) { break; } } if (j >= son) { return; }
  //SAY if (vb >= 3834u) { atomicAdd(&say[6], 1u); }
  let q = u32(select(V * (1.0 - exp(-U.dt / select(0.035, 0.07, oncu))), V, V < 6e-5) * IB); atomicAdd(&gelen[j], q); hal[i].x = max(0.0, V - f32(q) / IB);
}

//# adim
// Bezin karesi: akı → film (suEk) + boncuk; parmak, üstünden geçen damla, kuruma, suya devir, yaka. hal: hacim mm³, bekleme sn.
struct Liste { n: atomic<u32>, a: u32, b: u32, c: u32, d: array<vec4f> }
@bag var<storage, read> liste: array<vec2u>; @bag var<storage, read_write> hal: array<vec2f>; @bag var<storage, read_write> gelen: array<atomic<u32>>; @bag var<storage, read_write> suEk: array<atomic<u32>>; @bag var<storage, read_write> kumasEk: Liste; @bag var<storage, read> damlaNo: array<u32>;
@bag var konumH: texture_2d<f32>; @bag var isiH: texture_2d<f32>; @bag var gerinimH: texture_2d<f32>; @bag var terY: texture_storage_2d<r32uint, write>;
//SAY @bag var<storage, read_write> say: array<atomic<u32>>;
//SAY fn defter(k: u32, mm3: f32, z: u32) { atomicAdd(&say[k], u32(mm3 * 1e6 + rst(z))); }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i == 0u) { textureStore(terY, vec2i(1023, 1279), vec4u(u32(255.0 * U.boy + 0.5) | (u32(255.0 * U.giris + 0.5) << 8u), 0u, 0u, 0u)); /* boş köşe: deri hattı buradan okur (boyun, görünümün payı) */ } if (i >= U.n) { return; } let L = liste[i]; let t = teksel(L.x); let o = u32(t.y * 1024 + t.x); var s = hal[i]; let gir = atomicExchange(&gelen[i], 0u); var V = s.x + f32(gir) / IB; let K = textureLoad(konumH, t, 0); let z = krs(i, U.kare);
  let kod = L.y & 1023u; let cocukBezi = ((L.y >> 25u) & 1u) == 1u; let yaka = ((L.y >> 26u) & 1u) == 1u; let pay = select(0.0, exp2(f32(kod) / 64.0 - 10.0), kod > 0u) * textureLoad(isiH, vec2i(vec2u(t) * textureDimensions(isiH) / 1024u), 0).a;
  var q = 0.0; var nem = 0.0; let calisir = U.cocuk <= 0.0 || cocukBezi; if (K.w > 0.0 && calisir) {
    if (U.ter > 0.0 && (U.cocuk > 0.0 || f32(L.y >> 27u) < 32.0 * U.uyanan)) { if (s.y < 0.0) { s.y += U.dt; if (s.y >= 0.0) { s.y = 26.0; } /* mola bitti: gecikme ikinci kez beklenmez */ } else if (s.y < f32((L.y >> 10u) & 255u) * 0.1) { s.y += U.dt; } else { q = U.aki * pay * U.dt; } } nem = U.nem * min(pay, 1.0) * U.dt; }
  let oncu = ((L.y >> 18u) & 7u) == 0u; var f = nem + select(q * f32((L.y >> 18u) & 7u) / 7.0, 0.0, U.cocuk > 0.0) /* çocuğun 12 bezinde ter boncukta kalır: film payı büyütmüyordu, hiç görünmüyordu */; V += nem + q; if (q == 0.0 && V < 3e-5) { f = V; } /* boncuk olmayan nem: birikip filme geçer */ var goster = true; let gz = vec2f(textureDimensions(gerinimH));
  //SAY defter(0u, nem + q, z ^ 1u);
  if (damlaNo[min(o, arrayLength(&damlaNo) - 1u)] != 0u) { f = V; goster = false; } /* üstünde damla var: hepsi filme, damla filmi içer */
  else if (abs(textureLoad(gerinimH, vec2i((vec2f(t) + 0.5) / 1024.0 * gz), 0).w) > 0.5) { let g = 0.7 * V; V -= g; f = V; goster = false; s.y = -(4.0 + 4.0 * rst(z ^ 7u)); /* parmak: ezilen boncuğun çoğu parmakta kalır, iz mat; 4–8 sn sonra yeniden terler */
    //SAY defter(1u, g, z ^ 2u);
  }
  if (U.yika > 0.0) { f = max(f, V * (1.0 - exp(-7.0 * U.yika * U.dt))); s.y = min(s.y, -(3.0 + 4.0 * rst(z ^ 9u))); }
  // Kuruma: en iri boncuk 20–40 sn (r² doğrusal erir); terlerken derinin üstü nemli, neredeyse durur; yel hızlandırır.
  if (V > f && goster) { let T = mix(20.0, 40.0, rst(krs(i, 3u))); var g = 1.5 * pow(V, 0.33333) * 0.1533 / T * U.dt * U.kuru * (1.0 + 2.2 * yel(K.xyz)) * (1.0 - 0.92 * U.ter); /* serinleyince öncü üstel söner (−12 °C'de yarıçapı 6. sn'de ~%68, 12'de ~%46, 24'te ~%21): 2 piksellik damla %45'te göze yok oluyordu */ if (oncu) { g = mix(V * U.dt * U.kuru * (1.0 + 0.6 * yel(K.xyz)) / (12.5 + 5.0 * rst(krs(i, 19u))), g, saturate(4.0 * U.ter)); } else if (V > 0.06) { g = max(g, V * U.dt / 6.0 * U.kuru * (1.0 - 0.99 * saturate(4.0 * U.ter))); } if (U.cek > 0.0 && !cocukBezi) { g += (V + 1e-4) * (1.0 - exp(-U.cek * U.dt)); } g = min(g, V - f); V -= max(g, 0.0);
    //SAY defter(2u, max(g, 0.0), z ^ 3u);
  }
  let uv = (vec2f(t) + ici(L.x)) / 1024.0; /* öncünün boyu kendi sınırında durur (çap 0,4–1,6 mm, saç çizgisinin altında 2,5'e dek; liste.ts `oncuTavan`), fazlası filme karışır. Suya devretmez: kılın tuttuğu damla uzak şakakta ak inci gibi asılı kalıyordu; akan ter akan.ts'te */ let sinir = select(DEVIR, exp(-5.0 + 5.4 * pow(saturate((f32(kod) / 64.0 - 9.5) / 4.8), 1.3)), oncu && U.cocuk <= 0.0);
  /* öncü olmayan bezin boncuğu ince kalır (çap 0,4–1 mm, yassı), fazlası deriyi ıslatır; suya yalnız öncü devreder */ if (!oncu && !yaka && U.cocuk <= 0.0) { let en = mix(0.0006, 0.014, pow(rst(krs(i, 13u)), 5.0)); /* çoğu göze görünmez nem: hepsi aynı boyken yanak yakında tozlu duruyordu */ if (V - f > en) { f = V - en; } }
  if (yaka && U.cocuk <= 0.0) { if (V > 0.012) { let y = atomicAdd(&kumasEk.n, 1u); if (y < arrayLength(&kumasEk.d)) { kumasEk.d[y] = vec4f(K.xyz, V * (1.0 + 2.0 * saturate(U.boy))); /* boyun ıslandıkça süzülen de yakaya iner */
    //SAY defter(4u, V, z ^ 6u);
    V = 0.0; f = 0.0; } else { atomicSub(&kumasEk.n, 1u); } } }
  else if (V - f >= sinir) {
    if (U.cocuk > 0.0) { let g = V - f - DEVIR; V -= g;
      //SAY defter(2u, g, z ^ 4u);
      } else { f = V - sinir; } }
  // Film 1e-5 mm³'lük tamsayı: kesri boncukta kalır, 240 Hz'de de kaybolmaz. Yanındaki teksellerden birine düşer, noktalı durmaz.
  if (f > 0.0) { var b = u32(f * 1e5 + rst(z)); if (f32(b) * 1e-5 > V) { b = u32(V * 1e5); } if (b > 0u) { var y = t + vec2i(i32(rst(z ^ 21u) * 3.0) - 1, i32(rst(z ^ 22u) * 3.0) - 1); if (any(y < vec2i(0)) || any(y > vec2i(1023)) || textureLoad(konumH, y, 0).w == 0.0) { y = t; } atomicAdd(&suEk[y.y * 1024 + y.x], b);
    //SAY atomicAdd(&say[5], b);
    V = max(0.0, V - f32(b) * 1e-5); } }
  hal[i] = vec2f(V, s.y); let v = min(65535u, u32(V * 1e6)); textureStore(terY, t, vec4u(select(0u, (L.x >> 20u) | (v << 12u) | (((L.y >> 21u) & 15u) << 28u), goster && v >= 20u && !oncu), 0u, 0u, 0u));
  if (oncu) { let yer = (vec2f(t & vec2i(3)) + ici(L.x)) * 16.0; let vi = min(65535u, u32(V / IRI)); textureStore(terY, t / 4 + vec2i(0, 1024), vec4u(select(0u, min(u32(yer.x), 63u) | (min(u32(yer.y), 63u) << 6u) | (vi << 12u) | (min((L.y >> 21u) & 15u, 13u) << 28u), goster && vi > 0u), 0u, 0u, 0u)); }
}

//# iz
// AKAN TER (akan.ts): başı ve izi göz göz yazar; aynı gözdeki öncü boncuğun üstüne gelir (`adim`dan sonra koşar). 0: siler.
@bag var<storage, read> izB: array<vec2u>; @bag var terY: texture_storage_2d<r32uint, write>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) { let i = id.x + 1u; if (i > izB[0].x) { return; } let e = izB[i]; textureStore(terY, vec2i(i32(e.x & 255u), i32(e.x >> 8u) + 1024), vec4u(e.y, 0u, 0u, 0u)); }
