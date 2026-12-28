/**
 * RÜZGÂR (kıl yaması): saç, kaş ve kirpik fönde savrulur. `src/kil`e dokunmaz; `donustur`da telin eğriliği kurulduktan hemen sonra girer.
 * Tel ince çubuk: yük f = ½ρ|W|²·Cd·2r, uçta dönme q = f·L³ / 4EI, akış yönüne varınca durur: a·(1 − e^(−q/a)). Kısa saç tek tel gibi değil tutamla yatar: q'nun altı (hız/15)^1,5 · L/12 mm · 2,4. Üstüne gezen girdap (`ruzgarDalga`) ve 8–13 Hz uç titremesi. Durum saklanmaz; fön gidince biçimin dörtte biri `havaKalinti`dan ağır ağır söner.
 * Uzun tel L³ ile kendiliğinden çok döner; sık saçta alttaki tel örtülüdür (`ortu`), dış kenardaki uzun ve tek teller açıkta kalır. Perçem (16 üçgenlik kök hücresi) birlikte oynar.
 * Kısa saçın üstünden otlaktaki gibi yatma bandı geçer; sakal (1,2 mm'den uzunsa) yatar ve titrer, kirpik titrer: üçü de 6,5 m/sn'nin üstünde başlar, çocukta yoktur. Ayva ve 2,5 mm'den kısa saç oynamaz. `acik` 0 iken T0 ve KK'ya hiç dokunulmaz.
 */
import type { AletMetin, KilYama } from '../tur.ts';
import { ISLAKW } from './islak.ts';

const KOD = /* wgsl */`
struct Ruzgar { T: vec3f, K: vec3f, don: f32 }
/** Akış yönüne dönme (T0'a dik yön × açı). on: kirpikte başın önü, ötekilerde kök normali: tel bu düzlemin altına yatmaz. guc: saç ve kaşta tutamın birlikte aldığı yük (tek tel fiziğinin altına inmez). */
fn ruzgarDon(W0: vec3f, on: vec3f, enAz: f32, T0: vec3f, L: f32, r: f32, pay: f32, yana: f32, guc: f32) -> vec4f {
  let l0 = length(W0); if (l0 < 0.05) { return vec4f(0.0); } var W = W0 + yana * cross(on, W0); W += on * max(0.0, enAz * l0 - dot(W, on)); let l = length(W); let w = W / l;
  let c = clamp(dot(T0, w), -0.9999, 0.9999); let a = acos(c); let f = 0.5 * 1.2 * l * l * pay * pay * 1.6 * 2.0 * r; let u = pay * l / 15.0; let q = max(f * L * L * L / (4.0 * 4.0e9 * 0.7854 * r * r * r * r), guc * u * sqrt(u) * L / 0.012);
  return vec4f((w - c * T0) / sqrt(1.0 - c * c) * a * (1.0 - exp(-q / max(a, 1e-3))), a);
}
/** Saçta gezen girdap: 5,5 ve 3,2 cm'lik (yarım dalga 27 / 16 mm) iki boy, 4 ve 9 Hz; tutamı bastırır, bırakır, yana ve yukarı savurur. havaOku'nunkinden sert: derinin dibinde akış yüzeye yapışık değildir. */
fn ruzgarDalga(P: vec3f, W: vec3f, N: vec3f, pay: f32, basik: f32) -> vec3f {
  let l = length(W); if (l < 0.05) { return W; } let e = W / l; let p = (havaU.ters * vec4f(P, 1.0)).xyz; let d = (havaU.ters * vec4f(e, 0.0)).xyz; let z = havaU.zaman;
  let n = 0.62 * havaBant(p / 0.055, d, 4.0 * z, HAVA_R2) + 0.42 * havaBant(p / 0.032, d, 9.0 * z, HAVA_R3); return W * max(0.1, 1.0 + 0.85 * pay * n.x) + l * pay * (1.15 * n.y * cross(N, e) + 0.5 * (1.0 - basik) * max(n.z, -0.2) * N);
}
/** Saç teli havada: x yüzeyde (N çevresinde) dönme açısı, y akışın deriden kalkışı, z ne kadarı gerçekleşti (0–1). */
fn ruzgarSac(W0: vec3f, N: vec3f, T0: vec3f, L: f32, r: f32, pay: f32, yana: f32, guc: f32) -> vec3f {
  let l = length(W0); let W = W0 + yana * cross(N, W0); let wn = dot(W, N); let wt = W - wn * N; let lt = length(wt); if (l < 0.05 || lt < 0.02) { return vec3f(0.0); } let w = wt / lt; let t = T0 - dot(T0, N) * N;
  let f = 0.5 * 1.2 * l * l * pay * pay * 1.6 * 2.0 * r; let u = pay * l / 15.0; let q = max(f * L * L * L / (4.0 * 4.0e9 * 0.7854 * r * r * r * r), guc * u * sqrt(u) * L / 0.012);
  let aci = acos(clamp(dot(T0, w), -1.0, 1.0)); let z = 1.0 - exp(-q / max(aci, 0.3)); return vec3f(atan2(dot(cross(t, w), N), dot(t, w)) * z, clamp(wn / lt, 0.0, 0.7), z);
}
fn ruzgarCevir(v: vec3f, N: vec3f, a: f32) -> vec3f { let c = cos(a); return v * c + cross(N, v) * sin(a) + N * dot(N, v) * (1.0 - c); }
fn ruzgar(tur: u32, tek: bool, uc: u32, toh: u32, ort: f32, ust: f32, kok: vec3f, N: vec3f, L: f32, r: f32, T0: vec3f, KK: vec3f, esk: bool) -> Ruzgar {
  let kirpik = tur == 3u || tur == 4u; let P = kok + 0.6 * L * T0; let H = havaOku(P); var W = H.xyz; let basik = select(smoothstep(12.0, 120.0, H.w), 0.0, kirpik); /* vuruş yerinde saç başa yapışır: kalkmaz */ if (!kirpik && H.w > 0.5) { /* fönün tam altında hava deriye dik çarpar: hız kalmaz, basınç kalır (½ρU²). Teller vuruştan dışa, fönden uzağa yatar (alanın teğet yönü); üstünde 5 cm'lik öbekler hafif gezinir. Yalnız öbekle (0,9) o yanın saçı her yöne diken diken kalkıyordu. */ var h = 1.7 * havaBant((havaU.ters * vec4f(kok, 1.0)).xyz / 0.05, vec3f(0.0), 4.0 * havaU.zaman, HAVA_R2); h -= dot(h, N) * N; let t = H.xyz - dot(H.xyz, N) * N; W += sqrt(H.w / 0.6) * (0.3 * h / max(length(h), 1.0) + 0.75 * t / max(length(t), 1.5) - 0.3 * basik * N); } let Z = havaKalinti(P); if (dot(W, W) < 0.0025 && Z.w < 0.002) { return Ruzgar(T0, KK, 0.0); }
  let V = Z.xyz / max(Z.w, 1e-3); W = mix(W, V, 0.6 * Z.w * smoothstep(0.02, 0.06, L) * smoothstep(0.3, 0.8, length(W) / max(length(V), 0.1))); /* uzun tel hızlı girdaba yetişemez: ortalama akışı izler */
  let sert = length(W); let boyP = clamp(0.014 / max(L, 1e-3), select(0.45, 0.8, tur == 0u && sert > 5.5), 1.3); /* girdabın payı boya göre: uç yolu her telde benzer, uzun tel karede sıçramaz */ if (!kirpik) { W = ruzgarDalga(P, W, N, select(1.0, 0.55, tur == 2u) * boyP, basik); }
  let p = rast(uc / 16u + 919u); let ortu = select(mix(1.0, RZ_ALT + (RZ_UST - RZ_ALT) * smoothstep(0.45, 1.0, ust), ort), 1.0, tek || kirpik); let pay = ortu * (1.0 + 0.35 * (2.0 * p - 1.0)) * (0.94 + 0.12 * rast(toh + 917u));
  let on = select(N, durus()[2].xyz, kirpik); let enAz = select(mix(0.08, 0.02, basik), 0.30, kirpik); let yana = 0.7 * (rast(uc / 16u + 521u) - 0.5); let hizli = smoothstep(6.5, 10.0, sert); /* çocuğun havası (≤ 5 m/sn) buraya varmaz */ let guc = select(select(3.4 + 2.0 * hizli * smoothstep(0.03, 0.018, L), mix(1.7, 2.1, hizli), tur == 2u), 0.0, kirpik);
  if (tur == 0u) { /* SAÇ yüzeyde döner, sonra yatar. En kısa yoldan (kök normalinin üstünden) dönünce fönden yana büyüyen tel yarı yolda dimdik kalıyor, lülenin yanı diken diken duruyordu. */
    let A = ruzgarSac(W, N, T0, L, r, pay, yana, guc); let B = ruzgarSac(V, N, T0, L, r, pay, yana, guc); let kal = RZ_KAL * Z.w; let ek = kal * max(0.0, 1.0 - A.z / max(kal * B.z, 1e-4)); let isl = 1.0 - 0.6 * islakW;
    /* yatma dalgası: öbek öbek yatar, dalga geçince kendi duruşuna doğrulur (DALGA, aşağıda kaşta da) */ let e = V / max(length(V), 1e-3); let kisa = hizli * smoothstep(0.045, 0.022, L); let n = havaBant((havaU.ters * vec4f(P, 1.0)).xyz / mix(0.045, 0.06, kisa), (havaU.ters * vec4f(e, 0.0)).xyz, 5.0 * havaU.zaman, HAVA_R1).x + mix(0.35, 0.15, kisa) * (p - 0.5); let m = mix(1.0, mix(mix(0.72, 0.52, kisa), 1.0, smoothstep(-0.35, 0.35, n)), smoothstep(3.0, 9.0, sert));
    let z = min(1.0, m * A.z + ek * B.z) * isl; if (z < 1e-4) { return Ruzgar(T0, KK, 0.0); } let ti = 0.26 * smoothstep(0.004, 0.014, L) * boyP * min(sert / 15.0, 1.2) * isl; let fr = 8.0 + floor(4.99 * p); let s = sin(6.2831853 * (fract(vec2f(fr, fr + 1.0) * havaU.zaman) + vec2f(p * 7.3, p * 3.1) + 0.12 * rast(toh + 733u))); /* uç titremesi: 8–13 Hz, tutam tutam */
    let don = (m * A.x + ek * B.x) * isl + ti * s.x; let el0 = asin(clamp(dot(T0, N), -0.99, 0.99)); let el = mix(el0, min(el0, 0.04 + 0.6 * A.y * (1.0 - basik)), z) + 0.45 * ti * (1.0 - 0.7 * basik) * s.y * step(0.05, el0);
    let kok2 = 0.75 * (1.0 - smoothstep(2.0, 2.9, abs(don))); /* tam karşıdan gelen tel iki yana sıçramasın: o kökten değil boyunca kıvrılır */ let t = normalize(T0 - dot(T0, N) * N + 1e-5 * cross(N, vec3f(0.3, 0.5, 0.8))); let elK = mix(el0, el, 0.75);
    let Tk = cos(elK) * ruzgarCevir(t, N, kok2 * don) + sin(elK) * N; let T1 = cos(el) * ruzgarCevir(t, N, don) + sin(el) * N; let c = clamp(dot(Tk, T1), -0.999, 0.999); let kal2 = acos(c); let y = (T1 - c * Tk) / sqrt(1.0 - c * c);
    var K2 = ruzgarCevir(KK, N, kok2 * don) * (1.0 - 0.75 * z) + y * (kal2 / max(L, 1e-3)) - N * (z * mix(0.25, 0.9, basik) / 0.09); /* yatan tel başın yuvarlağını izler (yarıçap ~9 cm) */ K2 -= dot(K2, Tk) * Tk; return Ruzgar(Tk, K2, z);
  }
  let d = ruzgarDon(W, on, enAz, T0, L, r, pay, yana, guc); let e = ruzgarDon(V, on, enAz, T0, L, r, pay, yana, guc); let dn = length(d.xyz); let kal = select(RZ_KAL, 1.0, kirpik) * Z.w; let en = kal * length(e.xyz);
  var D = d.xyz + kal * e.xyz * max(0.0, 1.0 - dn / max(en, 1e-4)); let ti = select(select(0.26 * smoothstep(0.004, 0.014, L), 0.2 * hizli, tur == 1u), 0.12 * hizli, kirpik) * boyP * min(sert / 15.0, 1.2);
  if (ti > 0.0) { let f = 8.0 + floor(4.99 * p); let y = fract(vec2f(f, f + 1.0) * havaU.zaman) + vec2f(p * 7.3, p * 3.1) + 0.12 * rast(toh + 733u); let s = sin(6.2831853 * y); let b = cross(N, T0); D += ti * (s.x * b / max(length(b), 0.2) + 0.6 * (1.0 - 0.7 * basik) * s.y * cross(T0, b)); D -= dot(D, T0) * T0; } /* uç titremesi: 8–13 Hz, tutam tutam */
  if (tur <= 2u) { /* YATMA DALGASI: öbek öbek yatar, dalga geçince kalkar. Hız doyunca (kısa saç yapışınca) girdap tek başına görünmüyordu: dalga dönmenin kendisini kısar. 4,5 cm'lik cepheler akış yönünde ~22 cm/sn yürür. */
    let e = V / max(length(V), 1e-3); let bp = (havaU.ters * vec4f(P, 1.0)).xyz; let bd = (havaU.ters * vec4f(e, 0.0)).xyz; let n = havaBant(bp / 0.045, bd, 5.0 * havaU.zaman, HAVA_R1).x + 0.35 * (p - 0.5); D *= mix(1.0, mix(0.4, 1.15, smoothstep(-0.4, 0.4, n)), smoothstep(3.0, 9.0, sert) * select(1.0, 0.7, tur == 2u)); }
  D *= 1.0 - 0.6 * islakW; /* ıslak tutam ağırdır (islak.ts) */ let th = length(D); if (th < 1e-4) { return Ruzgar(T0, KK, 0.0); } let y = D / th; let a = max(mix(e.w, d.w, saturate(dn / max(en, 1e-4))), th); let b = dot(KK, y);
  if (esk) { let h = 0.5 * th; let c = dot(KK, y); return Ruzgar(cos(h) * T0 + sin(h) * y, KK + c * ((cos(h) - 1.0) * y - sin(h) * T0), th); } /* kıvrımı yarıda ters dönen kaş teli kökünden döner */
  let h = select(0.35, 0.0, kirpik) * th; let ch = cos(h); let sh = sin(h); /* kısa tel dibinden de yatar */ return Ruzgar(ch * T0 + sh * y, (KK + b * ((ch - 1.0) * y - sh * T0)) * (1.0 - th / a) + (ch * y - sh * T0) * ((th - h) / max(L, 1e-3)), th);
}`;
/** Örtü payı: en alttaki ve en üstteki tel (sık saçta). `RZ_KAL`: fön gidince saçta kalan biçimin payı (kalıntı ~8 sn'de söner). */ const ORTU = 'const RZ_ALT = 0.65; const RZ_UST = 1.0; const RZ_KAL = 0.25;\n';
const BUL = 'let k = max(length(KK), 1e-3); let U = KK / k;';

export const KIL = (m: AletMetin): KilYama | null => m.hava ? {
  ad: 'ruzgar', bag: '', kod: m.hava + ISLAKW + ORTU + KOD, gor: '',
  degis: [{ bul: BUL, koy: `if (havaU.acik > 0.0 && L > select(0.0025, 0.0012, tur == 1u)) { let rzG = saturate(-8.0 * unpack2x16float(q.kume).x); let rzO = sikligi(tur, S.y, BR.x); let rz = ruzgar(tur, tur == 0u && m == 6u && rzG > 0.0, q.ucgen, toh, rzO, ustPayi(rzO, toh, q.ucgen), kok, N, L, r0, T0, KK, esk); T0 = rz.T; KK = rz.K; } ${BUL}` }],
} : null;
