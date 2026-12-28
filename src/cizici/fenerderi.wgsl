// EL FENERİ DERİDE VE FONDA. Yalnız aletli hatta (cizici.ts `aletHatKur`); önüne goz'un fener.wgsl'i eklenir (fenerU, fenerE: E/π, fenerGolge: görünürlük ve etteki yol, mm).
// Stüdyonun üç lambası alan ışığıdır, atlası ve haritaları vardır; fener 22 mm'lik bir nokta: tek harita, tek yön. O yüzden ışık döngüsüne girmez, burada bir kez eklenir.
const FENER_R = 0.011;
/** gözü örten yama: orada `kilIsik` yok (kirpiğin gölgesi iki kez sayılırdı) */ var<private> fenKapak: f32 = 0.0; /** göz çevresinde geri alınan stüdyo koyuluğunun 1'i aşan payı (fenergoz.wgsl) */ var<private> fenGoz: vec3f = vec3f(1.0);
struct FenerPay { /** saçılmanın girdisi, E */ ince: vec3f, /** iki loplu ayna */ par: vec3f, tuy: vec3f, /** su filmi */ film: vec3f, /** etten geçen */ gec: vec3f, /** kulağın renk payı sönsün, 0–1 */ ton: f32 }
/** Pürüzün karesine camın açısı eklenir: nokta değil, 22 mm'lik kaynak. */
fn fenerPuruz(a: vec2f, u: f32) -> vec2f { let c = FENER_R / (2.0 * u); return sqrt(a * a + c * c); }
/** Burun kanadı mı (0–1); q baş ekseninde, mm. Kemerin ve ağız kenarının ince görünen yerinden ışık geçmesin. */
fn fenerKanat(q: vec3f) -> f32 { let x = dot(dA.agr, BAX); let y = q.y - dot(dA.agr, BAY); return smoothstep(0.45 * x, 0.65 * x, abs(q.x)) * smoothstep(x + 4.0, x + 1.0, abs(q.x)) * smoothstep(-5.0, -1.0, y) * smoothstep(17.0, 11.0, y); }
/** TENİN PARILTISI, küçük kaynakta. Stüdyonun `islat` yolu (sıyırmada daralan lob) burada yok: şakakta geniş beyaz ayna, damar gibi çizgi yapıyordu. Sıyırdıkça: normal 1–2 mm süzülür (n2), pürüz büyür, gözenek ve tüy ışığı keser, Fresnel pürüzlü yüzeyin tavanını aşmaz; sonunda E ile orantılı yumuşak tavan. */
const FENER_TAVAN = 0.055; /** ışık sıyırırken: tavan yarıya iner, ayna söner; yoksa gölgenin sınırında gri-mor bir bant kalıyordu (kırmızı / yeşil 1,3) */ const FENER_SIYIR = 0.022;
fn fenerParilti(N: vec3f, n0: vec3f, n2: vec3f, nf: vec3f, V: vec3f, L: vec3f, h: vec3f, u: f32, lop: Lop, oyuk: f32) -> f32 {
  let cN = dot(N, L); let cV = max(dot(N, V), 0.0); let s = 1.0 - smoothstep(0.12, 0.62, min(cN, cV + 0.12)); let nP = normalize(mix(N + nf, mix(n0, n2, 0.8), max(FENTANE.x, 0.35 + 0.6 * s))); let nl = dot(nP, L); if (nl <= 0.0 || cN <= 0.0) { return 0.0; }
  let nv = max(dot(nP, V), 0.05); let nh = saturate(dot(nP, h)); let e = nf - (n2 - N); let a = min(fenerPuruz(sqrt(lop.a * lop.a + 0.008 + 0.12 * s + min(FENTANE.y * dot(e, e), FENTANE.z)), u), vec2f(0.8));
  let q = 1.0 - saturate(dot(V, h)); let q2 = q * q; let F = lop.F0 + 0.11 * q2 * q2 * q; /* tavan 1 değil: pürüzlü, tüylü yüzeyde sıyıran ayna sönük */
  let kes = mix(1.0, oyuk * smoothstep(0.0, 0.5, cN), 0.35 + 0.65 * s); let r = F * mix(ggx(nl, nv, nh, a.y), ggx(nl, nv, nh, a.x), 0.6 * lop.pay) * kes; return smoothstep(0.02, 0.4, cN) * r / (1.0 + r / mix(FENER_SIYIR, FENER_TAVAN, smoothstep(0.15, 0.6, cN)));
}
/** ince tanenin aynadaki yeri: süzülmüş yüzeyin payı; süzülen eğimin pürüze geçen katı ve tavanı. Fener küçük kaynaktır: gözeneğin her kenarı ayrı ayrı parlayıp burunda ak nokta serpintisi bırakıyordu; şimdi yağlı deri gibi birleşir. */ const FENTANE = vec4f(0.80, 1.6, 0.14, 0.0);
/** Fener yanarken aynanın yumuşak tavanı, o yerin aydınlığına göre (stüdyonun kendi noktaları da burada birleşir). */ const FENTAV = vec4f(0.075, 0.6, 0.0, 0.0);
fn fenerParTavan(p: vec3f, E: vec3f) -> vec3f { let W = vec3f(0.2126, 0.7152, 0.0722); let y = dot(p, W); let t = FENTAV.x * dot(E, W) + 0.004; let a = y - t; if (fenerU.acik <= 0.0 || a <= 0.0) { return p; } return p * mix(1.0, (t + a / (1.0 + a / (FENTAV.y * t))) / y, fenerU.acik); }
/** YAKINDA, YALAYAN FENERDE: 1 mm'lik eş boylu yumrular kertenkele derisi gibi, tepeleri ak kabuk gibi duruyordu. x: kabartı eğiminden kesilen, y: parıltıdan kesilen, zw: geniş eğim (n2) bu arayı geçince kırışıktır, `FENKIR` kadar kesilir (kaşla kapak arasındaki iri yumrular da oraya giriyor, pul pul ak kalıyordu; 26.12 film). Yalnız fenerin payında: stüdyonun üç lambası bu dosyaya girmez. */ const FENYAK = vec4f(0.55, 0.72, 0.16, 0.36); const FENKIR = 0.40;
/** 1: karenin o derinlikte gördüğü yükseklik 115 mm'den az ve ışık yalıyor; 150 mm'de ya da ışık dikken 0. */ fn fenerYakin(P: vec3f, cN: f32) -> f32 { return (1.0 - smoothstep(115.0, 150.0, 2000.0 * S.tan * dot(P - S.goz, S.ileri))) * (1.0 - smoothstep(0.50, 0.85, cN)); }
/** P: yüzey; Pg: gölgenin sorulduğu yer (köprü payı); nf: n0'ın ağ normalinden sapması; q: baş ekseninde, mm; w0..w2: saçılmanın piksel payları. */
fn fenerDeri(P: vec3f, Pg: vec3f, N: vec3f, n0_: vec3f, n2_: vec3f, nf_: vec3f, V: vec3f, q: vec3f, d: Deri, lop: Lop, kt: vec4f, su: f32, kal: f32, kul: f32, tuyVar: bool, w0: vec3f, w1: vec3f, w2: vec3f, tohum: u32) -> FenerPay {
  var o = FenerPay(vec3f(0.0), vec3f(0.0), vec3f(0.0), vec3f(0.0), vec3f(0.0), 0.0); let fe = fenerE(P); if (max(fe.r, max(fe.g, fe.b)) < 1e-5) { return o; }
  let k = fenerU.yer - P; let u = length(k); let L = k / u; let cN = dot(N, L); let kanat = fenerKanat(q); if (cN <= -0.45 && kul <= 0.0 && kanat <= 0.0) { return o; }
  let g = fenerGolge(Pg, N, tohum); let E = PI * fe; o.ton = 0.85 * kul * smoothstep(-0.2, 0.3, dot(L, V)) * smoothstep(0.04, 0.4, dot(fe, vec3f(0.2126, 0.7152, 0.0722)));
  // Etten geçen: kulak ve burun kanadı, haritadaki yol kadar. Baş araya girince yol uzundur, kendiliğinden 0.
  // Kepçe ancak ışık ARKADAN gelince kızarır (arka); önden ışıkta oluğun ışığa sırtını dönen duvarı da ince sayılıyor, oluk neon kızıl, meme kökü turuncu kama yanıyordu: orada komşu duvardan seken donuk pay (`kulakIci`).
  if (cN < 0.0) { var G = vec3f(0.0); if (kul > 0.0) { let arka = smoothstep(0.1, -0.5, dot(L, V)); G = kul * smoothstep(0.15, 0.8, -cN) * (0.7 * arka * kulakKizil(max(g.y, 2.5)) + 0.5 * (1.0 - arka) * kulakIci(max(g.y, 3.0))); } else if (kanat > 0.0) { G = kanat * (gecirgen(max(g.y, 4.0)) + 0.35 * kulakKizil(max(0.6 * g.y, 2.0))) * smoothstep(0.0, 0.35, -cN); } G *= 1.6 * fe; /* et ışığı içeride yayar: geçen, geliş açısına az bağlı */ o.gec = G / (1.0 + 2.6 * G); /* tepe kanal kanal yumuşar: yakın fenerde saf neon kırmızı değil, turuncuya dönen kızıl */ }
  // Kıvrımın dibi (gülme çizgisi, burnun yanı): karşı yanaktan seken ve etten sızan kızıl ışık dolar; yalnız gölgede, yol 1–2 cm'yi geçince söner. Bu yokken çizgi siyah bir yarıktı.
  if (kul <= 0.0) { /* kapakta %22: kaş kemerinin gölgesindeki kapak düz bordo levha oluyordu */ o.gec += mix(0.75, 0.16, fenKapak) * fe * (1.0 - g.x) * smoothstep(-0.45, -0.1, cN) * dudakKizil(max(g.y, 1.0)) * smoothstep(24.0, 9.0, g.y); }
  let gol = g.x * smoothstep(0.0, 0.05, cN) * mix(kilIsik(kt, cN), 1.0, fenKapak); if (gol <= 0.0) { return o; }
  let yak = fenerYakin(P, cN); /* gölgenin sınırında (cN → 0) her yumrunun tepesi tek başına ışık alıyor, yalnız mavi ve yeşil kanalda (kırmızı süzülmüş eğimden): mavimsi ak pullar. Işık sıyırdıkça kabartı ağa iner: et orada ışığı zaten yayar. */ let kis = mix(yak * mix(FENYAK.x, FENKIR, smoothstep(FENYAK.z, FENYAK.w, length(n2_ - N))), 0.88, yak * (1.0 - smoothstep(0.10, 0.55, cN))); let n0 = normalize(mix(n0_, N, kis)); let n2 = normalize(mix(n2_, N, kis)); let nf = nf_ * (1.0 - kis);
  let nb = normalize(mix(n0, n2, 0.6));
  o.ince = E * gol * (w0 * max(dot(n0, L), 0.0) + w1 * max(dot(nb, L), 0.0) + w2 * max(dot(n2, L), 0.0));
  let h = normalize(L + V); o.par = E * gol * (1.0 - FENYAK.y * yak) * fenerParilti(N, n0, n2, nf, V, L, h, u, lop, d.oyuk);
  if (su > 0.01) { let nw = filmYuzu(n0_, n2_, N, su, kal, 0.0).xyz; let c = dot(nw, L); if (c > 0.0) { o.film = E * gol * yansi(0.02, dot(V, h)) * ggx(c, max(dot(nw, V), 0.02), saturate(dot(nw, h)), fenerPuruz(vec2f(mix(FILMA.x, FILMA.y, kal)), u).x); } }
  if (tuyVar) { o.tuy = E * gol * smoothstep(0.0, 0.45, cN) * tuyIsik(1.0, max(cN, 1e-3), dot(N, V), dot(L, -V)); } return o;
}
/** Kulağın renk payı (`kulakK.m`) stüdyonun lambalarına göre ölçülmüştür: çukurdaki kızıl, orada gölgede seken ışığındır. Fener çukuru doğrudan aydınlatınca o kızıl neon gibi yanıyordu (konka a* 44, komşusu 27): fenerin baskın olduğu yerde payın rengi söner, koyuluğu kalır. */
fn fenerIlik(m: vec3f, ton: f32) -> vec3f { let y = dot(m, vec3f(0.2126, 0.7152, 0.0722)); return mix(m, vec3f(1.06, 0.985, 0.985) * y, ton); }
/** Perdeye düşen koni ve başın gölgesi. Perde başın 1,5 m arkasında, haritanın dışında: gölge aynı ışının başın hemen ardındaki yerinden sorulur. */
fn fonuA(o: vec3f, d: vec3f) -> vec3f {
  let f = fonu(o, d); let H = vec3f(0.0, -0.01, 0.05); let t = (dot(H - o, S.ileri) + 1.5) / max(dot(d, S.ileri), 0.05); let P = o + t * d; let fe = fenerE(P); if (max(fe.r, max(fe.g, fe.b)) < 1e-5) { return f; }
  let k = P - fenerU.yer; let r = length(k); let yon = k / r; let c = dot(yon, S.ileri); if (c <= 0.0) { return f; } let Q = fenerU.yer + yon * min(r, length(H - fenerU.yer) + 0.25);
  return f + FENER_FON * FON_R * fe * c * fenerFon(Q, k, karma(bitcast<u32>(d.x), bitcast<u32>(d.y), u32(S.kare)));
}
/** perdenin yansıtması: gri kumaş (0,06 iken 1,5 m gerideki leke loş perdede seçilmiyordu) */ const FENER_FON = 0.17;
