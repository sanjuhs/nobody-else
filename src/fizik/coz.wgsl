// Köşe blok inişi. Başvurusu `basvuru.ts` + `denetim.ts` (hazirla): aynı işlem, aynı sıra. Birim m, N, Pa; u: dinlenmeden yer değiştirme.
struct Dugum { X: vec3f, kutle: f32, yon: vec3f, cene: f32, kn: f32, kt: f32, adim: f32, bayrak: u32, kapak: vec4f, pay: f32, dudakPay: f32, dudakYon: f32, alan: f32, tet: vec2u, ken: vec2u, es: vec2u, dudak: vec2u }
// Köşe başına ardışık (dörtyüzlü dört kez yazılı: bir dolaylı okuma eksilir). tur: malzeme 4 bit, bu köşenin sırası 2 bit, kaslar 3×8 bit.
struct Tet { v: vec4u, g1: vec3f, V: f32, g2: vec3f, kas: u32, g3: vec3f, tur: u32 }
struct Durum { y: vec3f, k0: f32, bagU: vec3f, s0: f32, bagN: vec3f, k1: f32, hedef: vec4f, kuvvet: vec3f, s1: f32, d0: vec4f, d1: vec4f, tut: vec4f, /* HER: scanned expression, now and one step ago */ ifade: vec4f, ifadeT: vec4f }
struct Renk { bas: u32, say: u32, durgun: f32, bos: f32, mal: array<vec4f, 16> }
@group(0) @binding(0) var<uniform> K: array<vec4f, 96>;
@group(0) @binding(1) var<uniform> R: Renk;
@group(0) @binding(2) var<storage, read> D: array<Dugum>;
@group(0) @binding(3) var<storage, read> T: array<Tet>;
@group(0) @binding(4) var<storage, read> L: array<u32>;
@group(0) @binding(5) var<storage, read> W: array<vec4f>;
@group(0) @binding(6) var<storage, read_write> U: array<vec4f>;
@group(0) @binding(7) var<storage, read_write> Ut: array<vec4f>;
@group(0) @binding(8) var<storage, read_write> S: array<Durum>;
@group(0) @binding(9) var<storage, read> G: array<vec4u>; // [0, 2n): tutma u0, ağırlık; sonra denge alanları, ikişer ikişer (yarım duyarlık: u, yapışma yayı k), ardından yayların kalan kuvveti
override SIKISIK = 0.15; override GECIS = 0.03; override ZAR_BAS = 1.15; override ZAR_B = 14.0; override ZAR_COK = 4.0; override HIZ = 3.0; override J_TABAN = 0.1; override J_ILK = 0.0; override KACAK = 0.045; override ASIRI = 1.0; override EZIK = 12.0; override TAKILI_K = 150.0;
override DIS_A = 0.036; override DIS_B = 0.0435; override DIS_Z = 0.048; override DIS_Y = -0.055; override DUDAK_R = 0.0036; override KAT_KALK = 1.0;
const KAPAK = 4u; const BAKIS = 5u; const IVME = 7u; const TUT = 8u; const BAS = 16u; const KAS = 20u; override ALAN = 42u; override YUK = 54u; override HAVA = 66u; override DALGA = 0.026; override HAVA_DIP = 0.009; const HAVA_SUR = 0.45; override ALAN_N = 47u; /** HER: which fields are scanned movements (bit per field). They move the skin itself and are never pulled back by the flesh. */ override HER0 = 0u; override HER1 = 0u; override ITME = 75u; override IT_EN = 0.022; override IT_GUC = 0.4;
override GOZ_LX = 0.0; override GOZ_LY = 0.0; override GOZ_LZ = 0.0; override GOZ_RX = 0.0; override GOZ_RY = 0.0; override GOZ_RZ = 0.0;
fn goz(i: u32) -> vec3f { return select(vec3f(GOZ_RX, GOZ_RY, GOZ_RZ), vec3f(GOZ_LX, GOZ_LY, GOZ_LZ), i == 0u); }

fn gozR(c: f32) -> f32 { if (c < 0.07) { return 0.0116; } let s = 23.04 * (1.0 - c * c); return select(0.0116, max(0.0116, (4.8 * c + sqrt(max(0.0, 60.84 - s))) * 0.001), s < 60.84); }
fn dis(x: f32, z: f32) -> vec3f { let p = x / DIS_A; let q = (z - DIS_Z) / DIS_B; let r = sqrt(p * p + q * q) + 1e-9; let g = vec2f(p / DIS_A, q / DIS_B) / r; let l = length(g) + 1e-9; return vec3f((r - 1.0) / l, g / l); }
fn kat(s: f32, t: f32, a: f32, enBoy: f32) -> vec3f { let en = fract(enBoy); let boy = floor(enBoy) * 0.1; let ust = KAT_KALK * en * (1.0 - cos(a)); let l = length(vec2f(s, t)); let p = length(vec2f(s, t / boy)) / en; if (l < 1e-7 || a <= 0.0) { return vec3f(0.0, 0.0, ust); } let r = l / p; let q = min(p, a); let g = r * (sin(q) + (p - q) * cos(q)) / l - 1.0; return vec3f(s * g, t * g, ust - r * (1.0 - cos(q) + (p - q) * sin(q))); }
/** İtme alanı (denetim.ts itmeAlan): e tutulan yere göre yer → [öndeki yayın gücü, yol payı, tümsek payı, düz gidenin payı]. */
fn itmeAlan(e: vec3f, g: vec3f, b: vec4f, n: vec3f) -> vec4f { let s = dot(e, g); let r = dot(e, n); let y2 = max(0.0, dot(e, e) - s * s - r * r); let yan = exp(-y2 / (IT_EN * IT_EN)); let t = sin(3.14159265 * clamp((s + 0.002) / (b.x + 0.004), 0.0, 1.0)); let G_ = 0.003 + 0.05 * b.y; return vec4f(IT_GUC * yan * sqrt(yan) * smoothstep(0.0, 0.006, s) * (1.0 - smoothstep(b.x + 0.3 * G_, b.x + G_, s)), yan * (1.0 - (1.0 - b.y) * clamp(s / b.x, 0.0, 1.0)) * (1.0 - smoothstep(b.x, b.x + G_, s)), t * t * yan, smoothstep(0.35 * b.x, 0.95 * b.x, s)); }
/** Sonlu mu: derleyici NaN yokmuş gibi sadeleştirebildiğinden bitlere bakılır. */ fn sonlu(a: vec3f) -> bool { return all((bitcast<vec3u>(a) & vec3u(0x7f800000u)) != vec3u(0x7f800000u)); }
fn havaDip(q: f32) -> f32 { if (q < 1.0) { return min(1.0, 1.0 - q); } return -min(6.0, 6.0 * (q - 1.0)); }
fn cene(p: vec3f) -> vec3f { return vec3f(dot(K[1].xyz, p), dot(K[2].xyz, p), dot(K[3].xyz, p)); }

// Alt adım başı: hız, ilk tahmin, hedefler, temas düzlemleri.
@compute @workgroup_size(64) fn hazirla(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&D)) { return; } let d = D[i]; var u = U[i].xyz; let h = K[0].x; var v = u - Ut[i].xyz; let hl = length(v); if (hl > HIZ * h) { v *= HIZ * h / hl; } var b0 = S[i].bagU; if (!sonlu(b0)) { b0 = vec3f(0.0); } let bozuk = !sonlu(u) || !sonlu(v) || !(length(u - b0) < KACAK); if (bozuk) { u = b0; v = vec3f(0.0); } // EMNİYET: bozulan ya da kaçan köşe aşağıda mimiğin denge yerine, hızı 0 döner; Ut.w sayar (`bekci.wgsl`)
  var s: Durum; var p = d.X + u; var ifade = vec3f(0.0); let t = vec3f(K[1].w, K[2].w, K[3].w); s.bagU = d.cene * (cene(d.X) + t - d.X);
  var hk = 0.0; var hs = vec3f(0.0); var denge = s.bagU; // yapışma yayları, kapak, tutma; mimiğin denge yeri
  // Mimiğin denge kayması: yer ve xᵗ birlikte taşınır (denetim.ts `kay`).
  if (arrayLength(&G) > 2u * arrayLength(&D)) { let n = arrayLength(&D); var k = s.bagU - b0; var to = s.bagU; var kf = vec3f(0.0); for (var j = 0u; j < ALAN_N; j++) { let q = K[ALAN + (j >> 2u)][j & 3u]; let r = K[YUK + (j >> 2u)][j & 3u]; if (q == 0.0 && r == 0.0) { continue; } let y = n * (2u + (j >> 1u)) + i; let g = G[y]; let e = select(g.zw, g.xy, (j & 1u) == 0u); let c = unpack2x16float(e.y); let a = vec3f(unpack2x16float(e.x), c.x); if (((select(HER1, HER0, j < 32u) >> (j & 31u)) & 1u) == 1u) { ifade += r * a; continue; } k += q * a; to += r * a; if (c.y > 0.0) { hk += c.y * min(1.0, 3.0 * r); let z = G[y + n * ((ALAN_N + 1u) >> 1u)]; let b = select(z.zw, z.xy, (j & 1u) == 0u); kf += r * vec3f(unpack2x16float(b.x), unpack2x16float(b.y).x); } } u += k; hs = hk * to + kf; denge = to; }
  ifade = mix(ifade, cene(ifade), d.cene); /* the shapes were taken with the jaw shut: what hangs on the jaw turns with it */ if (!sonlu(ifade)) { ifade = vec3f(0.0); } s.ifadeT = select(S[i].ifade, vec4f(ifade, 0.0), bozuk || !sonlu(S[i].ifade.xyz)); s.ifade = vec4f(ifade, 0.0); p += ifade;
  if (bozuk) { u = denge; } let toparla = K[94].x; if (toparla > 0.0) { u = mix(u, denge, toparla); v *= 1.0 - toparla; } /* bütün et yumuşakça yerine (kur.ts toparla) */ let sayi = Ut[i].w; Ut[i] = vec4f(u, select(0.0, sayi, sonlu(vec3f(sayi))) + select(0.0, 1.0, bozuk)); s.y = u + v; s.bagN = normalize(mix(d.yon, cene(d.yon), d.cene) + vec3f(0.0, 0.0, 1e-12));
  if (d.kapak.y > 0.0) { let g = u32(d.kapak.z); let k4 = K[KAPAK]; let e = 2u * g + select(1u, 0u, d.kapak.w > 0.0); let a = d.kapak.x * k4[e]; let it = 1.0 + (abs(d.kapak.w) - 1.0) * max(0.0, k4[e]); let q = d.X - goz(g); hk += d.kapak.y; hs += d.kapak.y * vec3f(0.0, it * (cos(a) * q.y + sin(a) * q.z) - q.y, it * (cos(a) * q.z - sin(a) * q.y) - q.z); }
  if (hk > 0.0 && sonlu(hs)) { s.hedef = vec4f(hs / hk, hk); }
  hk = 0.0; hs = vec3f(0.0); for (var j = 0u; j < 2u; j++) { let q = TUT + 4u * j; let w = bitcast<vec4f>(G[2u * i + j]); if (w.w < 0.0) { let kz = K[q].w * fract(-w.w); hk += kz; hs += kz * (w.xyz + 0.01 * floor(-w.w) * K[q + 1u].xyz); continue; } /* ağız köşesinin zarı (denetim.ts ZARBAG) */ let e = d.X + w.xyz - K[q].xyz; let ia = K[ITME + 2u * j]; let ib = K[ITME + 2u * j + 1u]; let yanda = 1.0 - smoothstep(0.05, 0.066, abs(d.X.x)); /* alan kulağa varmadan söner */ let itir = ia.w > 0.0 && (d.bayrak & 136u) != 0u && yanda > 0.0 && K[q].w > 0.0; var al = vec4f(0.0); if (itir) { al = itmeAlan(e, ia.xyz, ib, K[q + 3u].xyz); } let k = K[q].w * max(w.w, ia.w * al.x * yanda); if (k <= 0.0) { continue; } if (K[q + 1u].w < 0.0) { let ek = K[q + 2u].xyz; let r = d.X + w.xyz - K[q + 3u].xyz; let ca = cos(K[q + 1u].w); let sa = -sin(K[q + 1u].w); hk += k; hs += k * (w.xyz + (ca - 1.0) * r + sa * cross(ek, r) + (1.0 - ca) * dot(ek, r) * ek + w.w * K[q + 1u].xyz); continue; } /* kulak: kökünden döner (denetim.ts MENTESE) */ let kt = cross(K[q + 2u].xyz, K[q + 3u].xyz); let c = kat(dot(e, K[q + 2u].xyz), dot(e, kt), K[q + 1u].w, K[q + 2u].w); var yol = K[q + 1u].xyz + c.x * K[q + 2u].xyz + c.y * kt + c.z * K[q + 3u].xyz; if (itir) { let dudak = (d.bayrak & 128u) != 0u; let mu = select(al.w, 1.0, dudak); let tg = ia.xyz - dot(ia.xyz, d.yon) * d.yon; yol = mix(yol, al.y * ib.w * ((1.0 - mu) / max(0.3, length(tg)) * tg + mu * ia.xyz) + select(al.z, 0.0, dudak) * ib.z * d.yon + al.y * dot(K[q + 1u].xyz, K[q + 3u].xyz) * K[q + 3u].xyz, 1.0 - (1.0 - ia.w) * min(1.0, w.w / k)); } /* itilen et: her düğüm kendi yüzeyi boyunca kayar (denetim.ts ITME); yalnız öndeki yayın tuttuğu et parmağın katını değil itme yolunu alır */ hk += k; hs += k * (w.xyz + yol); }
  if (hk == 0.0 && (d.bayrak & 64u) != 0u && K[TUT + 7u].w > 0.0) { let e = length(u - denge); let es = K[TUT + 5u].w; if (e > es) { hk = TAKILI_K * K[TUT + 7u].w * smoothstep(es, 2.0 * es, e); hs = hk * denge; } } // takılan yeri geri çeker (denetim.ts KURTAR)
  if (hk > 0.0 && sonlu(hs)) { s.tut = vec4f(hs / hk, hk); } // tutma ayrı: derideki basınç; hedef (mimik, kapak) ezilen yerde gevşer
  var n = 0u; var pd: array<vec4f, 2>; var ps: array<vec2f, 2>;
  if ((d.bayrak & 3u) != 0u) { let g = select(1u, 0u, (d.bayrak & 1u) != 0u); let c = goz(g); let q = (p - c) / (length(p - c) + 1e-9); pd[0] = vec4f(q, dot(q, c) + gozR(dot(q, K[BAKIS + g].xyz)) + d.pay); ps[0] = vec2f(150.0, 0.03); n = 1u; }
  if ((d.bayrak & 4u) != 0u) {
    var q: vec3f; var f: vec3f; if (p.y > DIS_Y) { f = dis(p.x, p.z); q = vec3f(f.y, 0.0, f.z); } else { let r = p - t; f = dis(K[1].x * r.x + K[2].x * r.y + K[3].x * r.z, K[1].z * r.x + K[2].z * r.y + K[3].z * r.z); q = cene(vec3f(f.y, 0.0, f.z)); }
    pd[n] = vec4f(q, dot(q, p) - f.x + d.pay); ps[n] = vec2f(150.0, 0.05); n++;
  }
  if (d.dudak.y > 0u) { var a = 0.0; var b = 0.0; for (var q = d.dudak.x; q < d.dudak.x + d.dudak.y; q++) { let j = L[q]; let r = D[j].X + U[j].xyz + S[j].ifade.xyz; let e = r.xz - p.xz; let w = max(0.0, 1.0 - dot(e, e) / (DUDAK_R * DUDAK_R)); a += w * w * r.y; b += w * w; } if (b > 0.05) { let m = min(n, 1u); let y = K[IVME].w > 0.0 && d.dudakPay < 0.002; pd[m] = vec4f(0.0, d.dudakYon, 0.0, d.dudakYon * a / b + select(min(0.0, d.dudakPay), d.dudakPay, y)); ps[m] = vec2f(select(150.0, -150.0, y), 0.3); n++; } }
  if ((d.bayrak & 8u) != 0u) { for (var j = 0u; j < 2u; j++) { let b = K[BAS + 2u * j]; if (b.w <= 0.0) { continue; } let e = p - b.xyz; let l = length(e) + 1e-9; if (l < b.w + 0.004) { let m = min(n, 1u); pd[m] = vec4f(e / l, dot(e / l, b.xyz) + b.w); ps[m] = K[BAS + 2u * j + 1u].xy; n++; } } }
  s.d0 = pd[0]; s.d1 = pd[1]; s.k0 = ps[0].x; s.s0 = ps[0].y; s.k1 = ps[1].x; s.s1 = ps[1].y;
  s.kuvvet = d.kutle * K[IVME].xyz; if ((d.bayrak & 16u) != 0u && K[0].w > 0.0 && d.X.z > 0.045) { s.kuvvet -= K[0].w * d.alan * smoothstep(0.014, 0.026, abs(d.X.x)) * d.yon; }
  if ((d.bayrak & 8u) != 0u) { for (var j = 0u; j < 3u; j++) { let a = K[HAVA + 3u * j]; let b = K[HAVA + 3u * j + 1u]; let c = K[HAVA + 3u * j + 2u]; if (b.w <= 0.0) { continue; } let e = p - a.xyz; let w = 1.0 - dot(e, e) / (a.w * a.w); if (w <= 0.0) { continue; } let l = length(c.xyz); var q = b.w * w * d.alan * max(0.0, -dot(d.yon, b.xyz)) * havaDip(-dot(u - s.bagU, d.yon) / HAVA_DIP); if (l > 0.0) { q *= 1.0 + l * sin(6.2831853 * dot(e, c.xyz) / (DALGA * l) - c.w); } s.kuvvet += q * (0.3 * b.xyz - 0.7 * d.yon + HAVA_SUR * c.xyz); /* dalgalı leke hava akımıdır: deriyi akış yönüne de sürükler (suyun lekesinde c = 0) */ } }
  S[i] = s;
}
// İlk tahmin; bir dörtyüzlüyü eziyorsa (J < 0) hızlı köşe xᵗ'den başlar.
@compute @workgroup_size(64) fn basla(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&D)) { return; } let y = S[i].y; let d = D[i]; var o = y;
  if (length(y - Ut[i].xyz) > 0.3 * d.adim) { for (var q = d.tet.x; q < d.tet.x + d.tet.y; q++) { let t = T[q]; let u0 = S[t.v.x].y; let a1 = S[t.v.y].y - u0; let a2 = S[t.v.z].y - u0; let a3 = S[t.v.w].y - u0; let J = dot(vec3f(1.0, 0.0, 0.0) + a1.x * t.g1 + a2.x * t.g2 + a3.x * t.g3, cross(vec3f(0.0, 1.0, 0.0) + a1.y * t.g1 + a2.y * t.g2 + a3.y * t.g3, vec3f(0.0, 0.0, 1.0) + a1.z * t.g1 + a2.z * t.g2 + a3.z * t.g3)); if (J < J_ILK) { o = Ut[i].xyz; break; } } }
  U[i] = vec4f(o, 0.0);
}

var<private> f: vec3f; var<private> hd: vec3f; var<private> ho: vec3f; // H: köşegen; xy, xz, yz
fn dis_(k: f32, v: vec3f) { hd += k * v * v; ho += k * vec3f(v.x * v.y, v.x * v.z, v.y * v.z); }
fn duzlem(p: vec4f, ki: f32, mu: f32, x: vec3f, du: vec3f) { let k = abs(ki); if (k == 0.0) { return; } let s = p.w - dot(p.xyz, x); if (s <= 0.0 && ki > 0.0) { return; } let t = k * mu * min(1.0, abs(s) * 5000.0); f += k * s * p.xyz - t * (du - dot(du, p.xyz) * p.xyz); hd += t; dis_(k - t, p.xyz); }
// Bir renkte ~1600 köşe var: kart dolmuyor, süreyi tek köşenin ardışık okuması belirliyor. Köşenin işi 8 kola bölünür.
const KOL = 8u;
var<workgroup> wf: array<vec3f, 64>; var<workgroup> wd: array<vec3f, 64>; var<workgroup> wh: array<vec3f, 64>; var<workgroup> wo: array<f32, 64>; var<workgroup> wx: array<vec4f, 8>;
@compute @workgroup_size(64) fn coz(@builtin(workgroup_id) grup: vec3u, @builtin(local_invocation_index) li: u32) {
  let ko = li / KOL; let kol = li % KOL; let sira = 8u * grup.x + ko; let var_ = sira < R.say; let i = R.bas + min(sira, R.say - 1u); let d = D[i]; let u = U[i].xyz; let ih = K[0].y * R.durgun; let ut = Ut[i].xyz;
  f = vec3f(0.0); hd = vec3f(0.0); ho = vec3f(0.0); var cs: array<vec4f, 8>; var jm = 9.0;
  if (var_) {
    for (var q = kol; q < d.tet.y; q += KOL) {
      let t = T[d.tet.x + q]; let k = (t.tur >> 4u) & 3u; let u0 = U[t.v.x].xyz; let a1 = U[t.v.y].xyz - u0; let a2 = U[t.v.z].xyz - u0; let a3 = U[t.v.w].xyz - u0; let m = R.mal[t.tur & 15u];
      let g = select(select(t.g3, t.g2, k == 2u), select(t.g1, -t.g1 - t.g2 - t.g3, k == 0u), k < 2u);
      let r0 = vec3f(1.0, 0.0, 0.0) + a1.x * t.g1 + a2.x * t.g2 + a3.x * t.g3; let r1 = vec3f(0.0, 1.0, 0.0) + a1.y * t.g1 + a2.y * t.g2 + a3.y * t.g3; let r2 = vec3f(0.0, 0.0, 1.0) + a1.z * t.g1 + a2.z * t.g2 + a3.z * t.g3; // F satırları
      let c0 = cross(r1, r2); let J = dot(r0, c0); let c = vec3f(dot(c0, g), dot(cross(r2, r0), g), dot(cross(r0, r1), g)); cs[q / KOL] = vec4f(c, J); jm = min(jm, J); let mu = m.x * (1.0 + 9.0 * clamp((0.4 - J) / 0.4, 0.0, 1.0)); let sq = clamp((0.3 - J) / 0.3, 0.0, 1.5); let la = m.y * (1.0 + EZIK * sq * sq); let Fg = vec3f(dot(r0, g), dot(r1, g), dot(r2, g)); let et = m.z * ih * (1.0 + m.w * K[BAKIS].w);
      // (η/h)(F − Fᵗ)g = (η/h) Σ (uⱼ − uⱼᵗ)(gⱼ·g)
      let w0 = Ut[t.v.x].xyz; let b1 = a1 - (Ut[t.v.y].xyz - w0); let b2 = a2 - (Ut[t.v.z].xyz - w0); let b3 = a3 - (Ut[t.v.w].xyz - w0);
      f -= t.V * (mu * Fg + (la * (J - 1.0) - mu) * c + et * (b1 * dot(t.g1, g) + b2 * dot(t.g2, g) + b3 * dot(t.g3, g))); hd += t.V * (mu + et) * dot(g, g); dis_(t.V * la, c);
      if (t.kas > 0u) { for (var j = 0u; j < 3u; j++) { let no = (t.tur >> (8u + 8u * j)) & 255u; if (no == 255u) { break; } let A = W[t.kas + j]; let E = K[KAS + (no >> 1u)]; let ec = select(E.zw, E.xy, (no & 1u) == 0u); let ag = dot(A.xyz, g); let z = vec3f(dot(r0, A.xyz), dot(r1, A.xyz), dot(r2, A.xyz)); let l = length(z) + 1e-12; let ls = 1.0 - ec.y * ec.x; let n = z / l; let kk = t.V * A.w * (0.08 + 0.92 * min(1.0, 2.5 * ec.x)) * clamp(4.0 * J, 0.05, 1.0); let q2 = kk * ag * ag; let y = max(0.0, 1.0 - ls / l); f -= kk * (l - ls) * ag * n; hd += q2 * y; dis_(q2 * (1.0 - y), n); } }
    }
    let x = d.X + u;
    for (var q = d.ken.x + kol; q < d.ken.x + d.ken.y; q += KOL) { let w = W[q]; let j = bitcast<u32>(w.x); let e = x - D[j].X - U[j].xyz; let l = length(e) + 1e-12; let la = l / w.y; var k = w.z; var tg = 0.0; if (la < 1.0) { k *= select(SIKISIK + (1.0 - SIKISIK) * 0.5 * GECIS / max(1.0 - la, 1e-6), 1.0 - (1.0 - SIKISIK) * 0.5 * (1.0 - la) / GECIS, la > 1.0 - GECIS); } else if (la > ZAR_BAS) { let g = ZAR_B * (la - ZAR_BAS); let p = min(g, ZAR_COK); k *= 1.0 + p + p * p * (0.5 + p * (1.0 / 6.0 + p * (1.0 / 24.0 + p / 120.0))); if (g < ZAR_COK) { tg = k * ZAR_B * (la - 1.0); } } let y = k * (1.0 - w.y / l); let kt = max(0.0, y); f -= y * e; hd += kt; dis_((k - kt + tg) / (l * l), e); }
    for (var q = d.es.x + kol; q < d.es.x + d.es.y; q += KOL) { let e = L[q]; let v = bitcast<vec4u>(W[e >> 2u]); let b = W[(e >> 2u) + 1u]; let w = e & 3u; let c = select(-b[max(w, 1u) - 1u], 1.0, w == 0u); let k = b.w * c; f -= k * (U[v.x].xyz - b.x * U[v.y].xyz - b.y * U[v.z].xyz - b.z * U[v.w].xyz); hd += k * c; }
    if (kol == 0u) {
      let s = S[i]; let mh = d.kutle * K[0].z * R.durgun; f += s.kuvvet - mh * (u - s.y); hd += mh;
      f += s.tut.w * (s.tut.xyz - u); hd += s.tut.w;
    }
  }
  wf[li] = f; wd[li] = hd; wh[li] = ho; wo[li] = jm; workgroupBarrier();
  if (kol == 0u) {
    for (var q = li + 1u; q < li + KOL; q++) { f += wf[q]; hd += wd[q]; ho += wh[q]; jm = min(jm, wo[q]); }
    let H = S[i].hedef; let hw = H.w * clamp((jm - 0.1) / 0.3, 0.0, 1.0); f += hw * (H.xyz - u); hd += hw; // hedef, temas ve yumuşak bağ komşu eti ezmeye başlayınca gevşer
    let tw = clamp(jm / 0.2, 0.1, 1.0); if (d.kn > 0.0) { let bn = S[i].bagN; let bw = select(1.0, tw, d.kn < 150.0); let e = u - S[i].bagU; let kt = bw * d.kt; let m = bw * (d.kn - d.kt); f -= kt * e + m * dot(e, bn) * bn; hd += kt; dis_(m, bn); } let du = u - ut; let yeri = d.X + u + S[i].ifade.xyz; duzlem(S[i].d0, tw * S[i].k0, S[i].s0, yeri, du); duzlem(S[i].d1, tw * S[i].k1, S[i].s1, yeri, du);
    let A = hd.y * hd.z - ho.z * ho.z; let B = ho.y * ho.z - ho.x * hd.z; let C = ho.x * ho.z - ho.y * hd.y; let det = hd.x * A + ho.x * B + ho.y * C;
    let dx = vec3f(A * f.x + B * f.y + C * f.z, B * f.x + (hd.x * hd.z - ho.y * ho.y) * f.y + (ho.x * ho.y - hd.x * ho.z) * f.z, C * f.x + (ho.x * ho.y - hd.x * ho.z) * f.y + (hd.x * hd.y - ho.x * ho.x) * f.z) / det;
    let l = length(dx); let w = select(1.0, ASIRI, (d.bayrak & 32u) != 0u && R.durgun > 0.0 && K[TUT + 3u].w < 0.5); /* az taramada aşırı gevşetme kıkırdakta kararsız */ wx[ko] = select(vec4f(0.0), vec4f(dx, select(w, d.adim / l, l * w > d.adim)), var_ && det > 1e-20 && sonlu(dx));
  }
  workgroupBarrier(); let dx = wx[ko]; var o = dx.w;
  if (var_ && o > 0.0) { for (var q = 0u; KOL * q + kol < d.tet.y; q++) { let c = cs[q]; let s = dot(c.xyz, dx.xyz); if (s < 0.0 && c.w > J_TABAN && c.w + o * s < J_TABAN) { o = (J_TABAN - c.w) / s; } } }
  wo[li] = o; workgroupBarrier();
  if (kol == 0u && var_) { for (var q = li + 1u; q < li + KOL; q++) { o = min(o, wo[q]); } U[i] = vec4f(u + o * dx.xyz, 0.0); } // J, xᵢ'ye doğrusal: ters dönme sınırı kesin
}

// Açılışta denge alanları: Chebyshev hızlandırması ve sonucun yarım duyarlıkla saklanması. K[95] = [ω, alan çifti no, çene mi, yapışma yayı çarpanı].
@group(0) @binding(10) var<storage, read_write> O: array<vec4f>; // [uₖ₋₁ …, uₖ …]
@group(0) @binding(11) var<storage, read_write> Gy: array<vec4u>;
@compute @workgroup_size(64) fn hizlan(@builtin(global_invocation_id) id: vec3u) { let n = arrayLength(&U); let i = id.x; if (i >= n) { return; } let p = O[i]; let s = (K[95].x - 1.0) * (U[i].xyz - p.xyz); let l = length(s); let x = vec4f(U[i].xyz + s * min(1.0, 0.0004 / max(l, 1e-12)), U[i].w); O[i] = O[n + i]; O[n + i] = x; U[i] = x; }
fn sakla(a: vec4f) -> vec2u { return vec2u(pack2x16float(a.xy), pack2x16float(a.zw)); }
// Kasta iki yan orta çizgide ayrılır; çenede çiftin öbür yarısına dokunulmaz (tek sayıda alan).
@compute @workgroup_size(64) fn alanYaz(@builtin(global_invocation_id) id: vec3u) {
  let n = arrayLength(&D); let i = id.x; if (i >= n) { return; } let no = u32(K[95].y); let c = K[95].z > 0.5; let u = U[i].xyz - select(vec3f(0.0), S[i].bagU, c); let w = bitcast<vec4f>(G[2u * i]); let k = w.w * K[95].w; let f = k * (w.xyz - U[i].xyz); let y = n * (2u + (no >> 1u)) + i; let z = y + n * ((ALAN_N + 1u) >> 1u);
  if (c) { let a = sakla(vec4f(u, k)); let b = sakla(vec4f(f, 0.0)); if ((no & 1u) == 0u) { Gy[y] = vec4u(a, Gy[y].zw); Gy[z] = vec4u(b, Gy[z].zw); } else { Gy[y] = vec4u(Gy[y].xy, a); Gy[z] = vec4u(Gy[z].xy, b); } return; }
  let s = smoothstep(-0.006, 0.006, D[i].X.x); Gy[y] = vec4u(sakla(s * vec4f(u, k)), sakla((1.0 - s) * vec4f(u, k))); Gy[z] = vec4u(sakla(vec4f(s * f, 0.0)), sakla(vec4f((1.0 - s) * f, 0.0)));
}
