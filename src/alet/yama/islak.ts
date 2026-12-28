/**
 * ISLAK KIL (kıl yaması): saç sivri tutamlara toplanır, yatar, koyulaşır, her tutamın sırtında tek ıslak çizgi parlar; kaş ve kirpik küçük tutamlarla; sakal yalnız koyulaşır. `src/kil`e dokunmaz.
 * Islaklık telin KÖKÜNDEN okunur: `islakV` (r8, 64×80×64, hava kutusu, baş uzayı; su ve ter yazar). Geçişi tel kendi hatırlar: `telKare.w`nin üst baytı YALNIZ ıslaklığındır, kuruda 0 (dördüncü ışığın, fenerin görünürlüğü oraya yazılmaz: kuru saçı ıslak gösteriyordu; koniyi telIsik zaten uygular) + kök normalinin son 3 biti; yeni bellek yok. Islanma 0,6 sn, kuruma ~34 sn (60 kare/sn).
 * Tutam: başa bağlı, titretilmiş hücrelerin en yakını, sınırı dar ama yumuşak: mimikle kayan kök hücre değiştirince tel sıçramaz. Bir tutamın telleri AYNI yönü, kalkıklığı ve kıvrımı alır (hepsi tutamın merkezinden ve sayılarından), kökler merkeze toplanır: yarı yolda birleşip tek uçta biter.
 * Kirpikte hücre yalnız kapak boyunca (x): göz kırpınca tutam değişmez. Hiç su yokken T0, KK, renk ve telKare'ye dokunulmaz.
 * `islakW` rüzgâr yamasında da aynı metinle bildirilir; bu yama önce girer (dosya adı sırası), ıslak tel fönde az oynar.
 */
import type { AletMetin, KilYama } from '../tur.ts';

/** Yamaların ortak değişkeni: telin ıslaklığı, 0 kuru. */ export const ISLAKW = 'var<private> islakW: f32 = 0.0;\n';
/** Tutam boyu, mm: 24, 8, 58 ve sonrası, kaş, kirpik; uca varan toplanma; tellerin birleştiği yol, m; saçın ortak yöne dönmesi, tutamdan tutama sapma, kalkıklık, kanca; koyulaşma, 24'ün derinlik payının ondan düştüğü; pürüzün azalması; tutam sırtındaki çizgi; çocuğun payı. */
export const ISLAK = { sac: 5.5, sac8: 3.6, sac58: 3, /* TERLİ KIR SAÇ (58, 90): deriye yapışmaz, teli okunur; uçları küçük tutamlarda birleşir, dibi koyu, parıltı telin kendi boyunca. [yatma ve ortak yön payı, dibin koyuluğu, tutam çizgisi, pürüz payı] */ terYat: 0.28, terDip: 0.34, terPar: 0.12, terPuruz: 0.3, kas: 2, kirpik: 1.5, kSac: 0.97, bir: 0.008, yon: 0.985, sap: 0.45, kalk: 0.3, kanca: 1.6, kKas: 0.95, kKirpik: 0.9, yat: 0.5, koyu: 0.42, derin: 0.6, puruz: 0.35, parla: 0.5, cocuk: 0.8, es: 0.03, esY: 0.45, esG: 0.16, ana: 1.9, kisa: 5, uzar: 15, yana: 1.3 };
const s = (x: number): string => x.toFixed(4);

const KOD = (a: typeof ISLAK): string => /* wgsl */`
/** Tutamın kendi sayıları, 0–1. */ var<private> islakR: vec3f = vec3f(0.5);
/** Telin tutamın enindeki yeri, −1 … 1. */ var<private> islakYan: f32 = 0.0;
/** 24'ün saçı: yatan teli yükseklik gölgesi (derin24) zaten karartır, koyulaşma payı kısılır. */ var<private> islakDerin: f32 = 0.0;
/** 8 ve 24'ün saçı 1, kır saç 0. */ var<private> islakGenc: f32 = 0.0;
/** Çizgi parıltısının payı: çocukta kısık (açık telde pul gibi duruyordu). */ var<private> islakPar: f32 = 1.0;
/** Ucunda damla parlayan tel. */ var<private> islakUc: bool = false;
/** Terle ıslanan kır saç, 0–1 (üstüne su atılınca 0): beyaz-sarı lekelere bölünüp teli kayboluyordu. */ var<private> islakTer: f32 = 0.0;
/** Saçı ıslatan ter mi (0–1), her yaşta: ıslak çizgi yarıya iner, saç su dökülmüş gibi parlamaz. */ var<private> islakSic: f32 = 0.0;
fn islakBas(P: vec3f) -> vec3f { let D = durus(); let q = P - D[3].xyz; return vec3f(dot(D[0].xyz, q), dot(D[1].xyz, q), dot(D[2].xyz, q)); }
fn islakDunya(v: vec3f) -> vec3f { let D = durus(); return D[0].xyz * v.x + D[1].xyz * v.y + D[2].xyz * v.z; }
fn islakOku(b: vec3f) -> f32 { return textureSampleLevel(islakV, havaO, (b - vec3f(-0.2, -0.26, -0.18)) / vec3f(0.4, 0.5, 0.4), 0.0).x; }
/** Suyun söylediği; su kapalıysa −1. genis: saçta payı telin değil TUTAMININ merkezi okur, 5 mm çevresiyle: sınır çizgi değil, tutam tutam söner. */
fn islakHedef(b: vec3f, genis: bool) -> f32 { if (textureDimensions(islakV).x < 2u) { return -1.0; } if (!genis) { return islakOku(b); } let e = 0.005; return 0.25 * (islakOku(b + vec3f(e, e, e)) + islakOku(b + vec3f(-e, -e, e)) + islakOku(b + vec3f(-e, e, -e)) + islakOku(b + vec3f(e, -e, -e))); }
/** Kılcal: saç, 6–12 mm önündeki ıslak alından ve şakaktan su çeker (ter saçın içine en çok 0,17 yazıyor, 8 mm'den sonra 0; sayfada ölçüldü, 26.12). n: kök normali, baş uzayı. */
fn islakKilcal(b: vec3f, n: vec3f) -> f32 { if (textureDimensions(islakV).x < 2u) { return -1.0; } var y = vec3f(0.0, -0.6, 0.8); y -= dot(y, n) * n; y /= max(length(y), 0.2); return max(0.95 * islakOku(b + 0.006 * y), 0.8 * islakOku(b + 0.012 * y)); }
/** Yüzeyde d yönünde r kadar gidip suya bakar; 5 mm çevresiyle, eşiğin (0,62) altı 0: ter en çok 0,55 yazar, o hiç yayılmaz. n, d: baş uzayı; başın yarıçapı 95 mm. */
fn islakGit(b: vec3f, n: vec3f, d: vec3f, r: f32) -> f32 { let a = r / 0.095; return smoothstep(0.62, 0.82, islakHedef(b + 0.095 * (sin(a) * d + (cos(a) - 1.0) * n), true)); }
/** SU SAÇIN İÇİNDE YAYILIR: önündeki ıslak alından 5, tepenin önüne dökülenden 8 cm; uzağa az gider, tutam tutam biter. Yalnız deri suyunun değdiği kök ıslanıyordu: tepeden dökülünce tepenin ardı ve yanlar kuru, kabarık kalıyordu. */
fn islakUzak(b: vec3f, n: vec3f) -> f32 {
  if (textureDimensions(islakV).x < 2u) { return 0.0; } var y = vec3f(0.0, -0.6, 0.8); y -= dot(y, n) * n; y /= max(length(y), 0.2); var t = vec3f(0.0, 0.11, 0.05) - b; t /= max(length(t), 1e-3); t -= dot(t, n) * n; t /= max(length(t), 0.2);
  return max(max(0.95 * islakGit(b, n, y, 0.012), max(0.9 * islakGit(b, n, y, 0.03), 0.8 * islakGit(b, n, y, 0.05))), max(0.9 * islakGit(b, n, t, 0.03), max(0.8 * islakGit(b, n, t, 0.055), 0.7 * islakGit(b, n, t, 0.08))));
}
const ISLAK_TAM = 2039.0;
/** Önceki karenin payı; yazılmadıysa −1. */
fn islakOnce(v: vec4u) -> f32 { let b = v.w >> 24u; if (b == 0u) { return -1.0; } return f32((b - 1u) * 8u + (v.z & 7u)) / ISLAK_TAM; }
fn islakDamga(N: vec3f, go: vec4f, w: f32) -> vec4u { let v = bitcast<vec3u>(N); let q = u32(round(ISLAK_TAM * saturate(w))); return vec4u(v.xy, (v.z & 0xfffffff8u) | (q & 7u), (pack4x8unorm(go) & 0xffffffu) | (((q >> 3u) + 1u) << 24u)); }
/** Kare başına en çok 1/90 ıslanır (tutam eşiğini ayrı anda geçer: hepsi ~1,5 sn'de); su kapanınca 1/2039 kurur, su açıkken kurumayı su yürütür (fön), tel en çok 32/2039 ile izler (8 iken 30 kare/sn'de saniyede 0,12: fön 5 sn'de kurutamıyordu). Yazılmamış tel (ekrana yeni giren) doğrudan suyun söylediğinden başlar. */
fn islakAdim(hedef: f32, once: f32) -> f32 { let h = max(hedef, 0.0); if (once < 0.0) { return h; } return select(max(h, once - select(1.0, 32.0, hedef >= 0.0) / ISLAK_TAM), min(h, once + 1.0 / 90.0), h > once); }
struct IslakTutam { d: vec3f, R: vec3f }
/** p: baş uzayı, hücre biriminde. Merkeze giden yol (hücre) ve tutamın üç sayısı. */
fn islakTutam(p: vec3f) -> IslakTutam {
  let b = floor(p - 0.5); var d0 = vec3f(0.0); var R = vec3f(0.0); var g = 1e-30;
  for (var i = 0u; i < 8u; i++) { let c = b + vec3f(f32(i & 1u), f32((i >> 1u) & 1u), f32(i >> 2u)); let q = vec3u(vec3i(c) + 512); let h = (q.x + 1024u * (q.y + 1024u * q.z)) * 4u; let d = c + 0.5 + 0.6 * (vec3f(rast(h), rast(h + 1u), rast(h + 2u)) - 0.5) - p; let e = exp(-60.0 * dot(d, d)); d0 += e * d; R += e * vec3f(rast(h + 3u), rast(3u * h + 11u), rast(3u * h + 12u)); g += e; }
  return IslakTutam(d0 / g, saturate(R / g));
}
struct Islak { T: vec3f, K: vec3f, /** boyun çarpanı */ L: f32 }
fn islakBoy(tur: u32, genc: f32, cocuk: f32) -> f32 { return 1e-3 * select(select(mix(${s(a.sac58)}, mix(${s(a.sac)}, ${s(a.sac8)}, cocuk), genc), ${s(a.kas)}, tur == 2u), ${s(a.kirpik)}, tur == 3u || tur == 4u); }
/** islakW'yi kurar; telin yönünü ve eğriliğini verir. genc: 24 ve 8'in saçı; cocuk: 0–1; derin: derin24 payı. */
fn islakTel(i: u32, tur: u32, genc: f32, cocuk: f32, derin: f32, toh: u32, pay: f32, y: IslakTutam, boy: f32, bas: vec3f, N: vec3f, L0: f32, T0: vec3f, K0: vec3f, esk: bool) -> Islak {
  var o = Islak(T0, K0, 1.0); let kirpik = tur == 3u || tur == 4u; let R = y.R; islakR = R; islakDerin = derin; islakGenc = genc; islakPar = 1.0 - 0.65 * cocuk; let es = select(0.04 + 0.2 * R.x, ${s(a.es)} + ${s(a.esY)} * R.x * R.x + 0.5 * smoothstep(0.95, 1.0, R.x), tur == 0u); islakW = smoothstep(es, es + ${s(a.esG)}, pay) * mix(1.0, ${s(a.cocuk)}, cocuk); if (tur == 0u) { islakW *= mix(0.6, 1.0, smoothstep(0.55, 0.95, pay)); } /* ter: tutam yarım ıslak */ if (islakW <= 0.0 || tur == 1u || tur == 5u || L0 < 1e-3) { return o; }
  let w = islakW; if (kirpik) { var d = islakDunya(vec3f(y.d.x * boy, 0.0, 0.0)); d -= dot(d, T0) * T0; o.K += 2.0 * ${s(a.kKirpik)} * w * d / (L0 * L0); o.K -= dot(o.K, T0) * T0; return o; }
  var d = islakDunya(y.d) * boy; d -= dot(d, N) * N; let tn = dot(T0, N); let tt = T0 - tn * N; let tl = max(length(tt), 1e-3); let h0 = tt / tl; let kn = dot(K0, N);
  if (tur == 2u) { let f = 1.0 - w * ${s(a.yat)}; o.T = normalize(tl * h0 + f * tn * N + 0.5 * w * (R.y - 0.5) * cross(N, h0)); o.K = K0 - (1.0 - f) * kn * N; { let B = normalize(cross(N, o.T)); d = dot(d, B) * B; } d *= min(1.0, 0.75 * L0 / max(length(d), 1e-6)) * ${s(a.kKas)} * w; if (esk) { o.T = normalize(o.T + d / L0); } else { o.T = normalize(o.T + 1.75 * d / L0); o.K -= 1.5 * d / (L0 * L0); } /* tutam komşusundan biraz ayrı yöne: arada deri görünür */ o.K -= dot(o.K, o.T) * o.T; return o; }
  // Saç: tutamın yönü merkezinden; tepeden dışa, aşağı, önde alna, yanlarda öne. Kısa kök tüyü (< 2 mm) kendi hâlinde.
  let uzun = smoothstep(0.002, 0.0045, L0); let ab = boy * ${s(a.ana)}; let u = islakTutam((bas + y.d * boy) / ab + 40.0); let onde = genc * smoothstep(0.1, 0.45, dot(N, durus()[2].xyz)); let birli = onde * smoothstep(0.48, 0.56, u.R.z); let Ry = mix(R.y, u.R.y, birli); /* ANA TUTAM: komşu iki üç tutam uçta birleşir, aynı yöne bakar */
  let b = ${s(a.yon)} * w * uzun * mix(1.0, ${s(a.terYat)}, islakTer); let q = bas + y.d * boy - vec3f(0.008, 0.115, -0.055); var F = islakDunya(q); F -= dot(F, N) * N; F = F / max(length(F), 6e-3) + 0.5 * (vec3f(0.0, -1.0, 0.0) + N.y * N);
  let on = durus()[2].xyz; let yan = smoothstep(0.5, 0.85, abs(dot(N, durus()[0].xyz))); F += (0.45 * yan + 0.3 * (1.0 - yan) * smoothstep(0.3, 0.7, N.y)) * (on - dot(on, N) * N); F = normalize(F); F = normalize(F + ${s(a.sap)} * ((1.0 - 0.5 * yan - 0.25 * onde) * (2.0 * Ry - 1.0) + ${s(a.yana)} * onde * pow(abs(2.0 * Ry - 1.0), 5.0) * sign(Ry - 0.5)) * cross(N, F)); /* çoğu aşağı bakar, biri ikisi yana yatar */
  let h = normalize(mix(h0, F, b)); let dik = 0.6 * (1.0 - cocuk) * smoothstep(0.86, 0.94, R.z) * smoothstep(0.6, 0.85, N.y); /* tepede birkaç diken dik kalır */ let el = mix(mix(tn, ${s(a.kalk)} * mix(0.4, 1.0, genc) /* kır saç deriye yapışır */ * (0.7 + 0.6 * R.z), b), 0.85, dik * b); o.T = normalize(sqrt(max(1.0 - el * el, 0.0)) * h + el * N); let B = cross(N, h);
  /* Önde boy: tutamın bütün telleri tek uçta biter (kökü geride olan uzar, önde olan kısalır); ucun yeri tutamdan tutama ${a.kisa}–${a.uzar} mm, birleşen kalın diken uzundur. */ let kur = mix(fract(7.0 * R.z + 3.0 * R.y), 0.55 + 0.45 * u.R.x, birli); let boyu = 1e-3 * mix(${s(a.kisa)}, ${s(a.uzar)}, kur) + dot(islakDunya(y.d * boy + 0.9 * birli * ab * u.d), h); let L = mix(L0, clamp(boyu, 0.5 * L0, 2.2 * L0), w * onde * uzun); o.L = L / L0;
  o.K = (1.0 - b) * K0 + b / max(0.014, L) * (${s(a.kanca)} * (fract(5.0 * Ry + R.z * (1.0 - birli)) - 0.5) * B - 1.3 * el * (1.0 - 0.8 * dik) * N);
  let en = dot(d, B); let m = abs(en); islakYan = clamp(-2.0 * en / boy, -1.0, 1.0); d = en * B; /* yalnız enine: boyuna çekilen tel ortayı aşıp öbür yana geçiyor, tutam X gibi açılıyordu */ d *= min(1.0, 0.75 * L / max(m, 1e-6)) * ${s(a.kSac)} * w * smoothstep(0.0015, 0.004, L) * mix(0.35, 1.0, smoothstep(0.0055, 0.0095, L)) * select(1.0, 0.35, rast(7u * i + 733u) < 0.05); /* kısa dip telleri yayılı kalır: araları kel deri değil koyu dip doldurur; yirmide biri tutamın dışında */
  let Lc = min(L, ${s(a.bir)}); o.T = normalize(o.T + d * (1.0 / Lc + 1.0 / L)); o.K -= 2.0 * d / (Lc * L); /* ortaya 8 mm'de varır, uzun tel oradan ucuna dek tutamda kalır (en çok %20 aşar) */ let G = vec3f(0.0, -1.0, 0.0) + N.y * N; { let e2 = birli * w * uzun * 0.9 * ab * dot(islakDunya(u.d), B); let e3 = clamp(e2, -0.6 * L, 0.6 * L) * B; let Lp = min(L, 0.01); o.T = normalize(o.T + e3 * (1.0 / Lp + 1.0 / L)); o.K -= 2.0 * e3 / (Lp * L); } o.K += 0.5 * w * smoothstep(0.012, 0.03, L) * G / L; /* uzun ıslak tel ağırdır */ o.K -= dot(o.K, o.T) * o.T;
  islakUc = rast(toh * 3u + i * 7u + 733u) < 0.0010; /* kafada ~150, görünende ~50 */ return o;
}
/** Islak telin rengi: film ışığı içeri alır, tel koyulaşır; tutam ıslak bir koni gibi parlar: sırtında, ışığa bakan yerde tek ince, kırık çizgi. */
fn islakRenk(isi: vec3f, tur: u32, P: vec3f, T: vec3f, V: vec3f, N: vec3f, go: vec4f, t: f32) -> vec3f {
  let w = islakW; var kk = 1.0 - w * mix(${s(a.koyu)} * (1.0 - ${s(a.derin)} * islakDerin), ${s(a.terDip)} * kare2(1.0 - 0.85 * saturate(t)), islakTer); if (tur == 1u) { return isi * kk; } if (tur == 0u) { kk *= mix(1.0, (0.8 + 0.4 * islakR.x) * (1.0 - 0.25 * islakYan * islakYan), w * (1.0 - 0.45 * islakTer)); } /* tutamlar ton ton; kıyıları gölgeli */ kk = mix(kk, max(kk, 0.68), islakSic); /* ter: en çok −8 L*; alnın kıyısındaki ıslak kökler tek, simsiyah bir yay oluyordu */ var c = isi * kk; let kiyi = select(0.0, smoothstep(0.50, 0.12, dot(N, V)), tur == 0u); if (kiyi > 0.0) { /* uzak şakağın kıyısında lambayı sıyıran ıslak tel ak inci gibi yanıyordu: yalnız ucu bastırılır, tel kararmaz */ let lw = vec3f(0.2126, 0.7152, 0.0722); let q = 3.1416 * dot(c, lw) / max(dot(K.isiklar[0].E, lw), 1e-6); c *= mix(1.0, min(1.0, (0.10 + 0.05 * (1.0 - exp(-max(q - 0.10, 0.0) / 0.05))) / max(q, 1e-6)), kiyi * min(1.0, 1.4 * w)); }
  var S = vec3f(0.0); var A = vec3f(0.0); let B = normalize(cross(N, T)); let Q = cross(T, B); let n = cos(1.2 * islakYan) * Q + sin(1.2 * islakYan) * B;
  for (var l = 0u; l < min(K.isik, 3u); l++) { let d = K.isiklar[l].m - P; let r2 = dot(d, d); let u = d / sqrt(r2); let E = K.isiklar[l].E * K.isiklar[l].d2 / r2 * go[l] * smoothstep(-0.1, 0.4, dot(N, u)); let H = normalize(u + V); let th = dot(T, H); var g = exp(-kare2((th + 0.02) / 0.10)); if (tur == 0u) { g *= exp(-(1.0 - dot(n, H) / sqrt(max(1.0 - th * th, 1e-3))) / 0.02); } else { g *= 0.08; } /* kaş ve kirpik ıslanınca koyulaşır, parlamaz */ S += E * g; A += E; }
  let kirik = 0.45 + 0.55 * smoothstep(-0.5, 0.6, sin(9.0 * t + 40.0 * islakR.y + 5.0 * islakYan)); c += S * ${s(a.parla)} * mix(1.0 - 0.5 * islakSic, ${s(a.terPar)}, islakTer) * (1.0 - 0.9 * kiyi) * islakPar * w * kirik * smoothstep(0.05, 0.3, t); if (islakUc && t > 0.9) { c += 0.05 * w * A; } return c;
}
`;
const BUL = 'let k = max(length(KK), 1e-3); let U = KK / k;';
export const islakKur = (a: typeof ISLAK = ISLAK): KilYama => ({
  ad: 'islak', bag: '@bag var havaO: sampler;\n@bag var islakV: texture_3d<f32>;', kod: ISLAKW + KOD(a), gor: '',
  degis: [
    { bul: 'let L = BR.x * 1e-3;', koy: 'var L = BR.x * 1e-3;' },
    { bul: 'let y = dot(P - kok0, N) * 1e3 / (0.2 * f32((u >> 5u) & 31u));', koy: 'let y = dot(P - kok0, N) * 1e3 / (0.2 * f32((u >> 5u) & 31u) * (1.0 - 0.6 * islakW)); /* ıslak tabaka incelir: yatan tel kuru saçın dibindeymiş gibi kararmaz */' },
    { bul: BUL, koy: `var isP = -1.0; { let isO = islakOnce(telKare[i]); if (isO >= 0.0 || textureDimensions(islakV).x > 1u) { let isB = islakBas(kok0); let isG = select(0.0, saturate(-8.0 * unpack2x16float(q.kume).x), tur == 0u); let isC = isG * (1.0 - f32((q.sira >> 16u) & 31u) / 31.0); islakSic = 0.0; if (tur == 0u) { islakSic = 1.0 - smoothstep(0.25, 0.6, islakHedef(isB, true)); } islakTer = islakSic * max(1.0 - 2.0 * isG, 0.0); let isM = islakBoy(tur, isG, isC); var isY = IslakTutam(vec3f(0.0), vec3f(0.5)); if (tur != 1u) { isY = islakTutam(select(isB, vec3f(isB.x, 0.0, 0.0), tur == 3u || tur == 4u) / isM); }
      let isK = isB + select(0.0, isM, tur == 0u) * isY.d; var isH = islakHedef(isK, tur == 0u); if (tur == 0u) { let D = durus(); let isN = vec3f(dot(D[0].xyz, N), dot(D[1].xyz, N), dot(D[2].xyz, N)); isH = max(isH, islakKilcal(isK, isN)); if (isH < 0.95 && isC < 0.5) { let isU = islakUzak(isK, isN) * (1.0 - 2.0 * isC); isH = max(isH, isU); islakSic = min(islakSic, 1.0 - smoothstep(0.25, 0.6, isU)); islakTer = islakSic * max(1.0 - 2.0 * isG, 0.0); } } isP = islakAdim(isH, isO); if (isP > 0.0 && (tur != 1u || S.y > 0.0)) { let isT = islakTel(i, tur, isG, isC, select(0.0, f32((q.sira >> 16u) & 31u) / 31.0, tur == 0u), toh, isP, isY, isM, isB, N, L, T0, KK, esk); T0 = isT.T; KK = isT.K; L *= isT.L; } } } ${BUL}` },
    { bul: 'telKare[i] = vec4u(bitcast<vec3u>(N), pack4x8unorm(go));', koy: 'telKare[i] = vec4u(bitcast<vec3u>(N), pack4x8unorm(vec4f(go.xyz, 0.0))); if (isP >= 0.0) { telKare[i] = islakDamga(N, go, isP); }' },
    { bul: 'let v = v0(); let s = so * CA', koy: `var v = v0(); if (islakW > 0.0) { v *= kare2(1.0 - ${s(a.puruz)} * islakW * mix(1.0, ${s(a.terPuruz)}, islakTer)); } let s = so * CA` },
    { bul: 'if (ucI.r > 0.0) { isi += ucI * smoothstep(0.1, 0.9, t); }', koy: 'if (ucI.r > 0.0) { isi += ucI * smoothstep(0.1, 0.9, t); } if (islakW > 0.0) { if (tur == 2u && ak > 0.5 && rast(toh * 3u + i * 7u + 733u) < 0.05) { islakUc = true; } /* kaşın ak telinde boncuk */ isi = islakRenk(isi, tur, P, T, V, N, go, t); }' },
    { bul: 'let simdi = vec4f(e, rp); nokta[q.ilk + j]', koy: 'var simdi = vec4f(e, rp); if (islakW > 0.0 && tur == 0u) { simdi.w *= 1.0 + (0.05 + 0.25 * islakGenc) * islakW; } /* su teli sarar: diken alnın önünde seçilir; kısa kır saç kalınlaşınca alında siyah çizgi oluyordu */ if (islakUc && j == mk - 1u) { simdi.w *= 1.0 + 2.0 * islakW; } nokta[q.ilk + j]' },
  ],
});
/** `havaO` örnekleyicisi hava metniyle birlikte gelir; metin gerekmez. */
export const KIL = (_: AletMetin): KilYama | null => islakKur();
