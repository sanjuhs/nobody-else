/**
 * Yaşın dudağının kazancı: 58'in çizilmiş dudağını o yaşın dudağına çeviren çarpan (logaritması), hedef portreye oturtularak bulunur.
 * Izgara: 2 dudak (üst, alt) × 11 satır (ağız çizgisi → kırmızının sınırı → 5 mm dışı) × 25 sütun (köşeden köşeye; köşelerde sık) × RGB.
 */
import { agirlik } from '../yas/yas.ts';
import { TABLO } from './dudak_tablo.ts';
import { KOSE, KOSE_SATIR, KOSE_SUTUN } from './kose_tablo.ts';
import { YUZ, YUZ_SATIR, YUZ_SUTUN } from './dudak_yuz.ts';
export const SATIR = 11, SUTUN = 25, ORTA = (SUTUN - 1) / 2, HUCRE = 2 * SATIR * SUTUN, /** baytın adımı: log kazanç = (b − 128) / 64, ±2 */ ADIM = 64;
/** Kırmızının boyu payı (1: sınır; üstü 5 mm'de bir 1) → satır. */ export const satir = (s: number): number => 10 * Math.min(1, Math.max(0, s / 2)) ** 0.6;
/** Kenar yeri 0–128 → sütun. */ export const sutun = (k: number): number => { const q = k / 64 - 1; return ORTA + ORTA * Math.sign(q) * (1 - Math.max(0, 1 - Math.abs(q)) ** 0.7); };
export const coz = (s: string): Float32Array => Float32Array.from(atob(s), (c) => (c.charCodeAt(0) - 128) / ADIM);
export const kodla = (v: ArrayLike<number>): string => btoa(String.fromCharCode(...Array.from(v, (x) => Math.max(0, Math.min(255, Math.round(x * ADIM + 128))))));
/** Birleşimin satırları (0–5) dinlenirken neredeyse siyah zeminde oturur; oradaki büyük kazanç ağız kıpırdayınca (zemin aydınlanınca) kırmızı bir kor gibi parlıyordu. Kırmızının öteki iki renge üstünlüğü sınırlı kalır (parıldayan buydu; renksiz aydınlatma 0,85'e dek serbest, yoksa çizgi simsiyah oluyor); köşe sütunları serbest. */
export function yatistir<T extends Float32Array | number[]>(v: T, kiz = 0 /* kızılın üstünlüğüne ek pay: 90'ın çizgisi siyah değil bordo */): T {
  /* Köşede hedefin birkaç pikseli bir sütunu doldurur: komşu sütunlar arasında 2–3 kat zıplar, kimi hücre pembe / mavi parlar. Uçta sütunlar yan yana yumuşar. */
  for (let e = 0; e < 3; e++) for (let d = 0; d < 2; d++) for (let r = 0; r <= 5; r++) { const at = (c: number) => 3 * ((d * SATIR + r) * SUTUN + c) + e, Q = Array.from({ length: SUTUN }, (_, c) => v[at(c)]); for (let c = 1; c < SUTUN - 1; c++) if (Math.abs(c - ORTA) >= 8) v[at(c)] = 0.5 * Q[c] + 0.25 * (Q[c - 1] + Q[c + 1]); }
  for (let d = 0; d < 2; d++) for (let r = 0; r <= 5; r++) for (let c = 0; c < SUTUN; c++) { const i = 3 * ((d * SATIR + r) * SUTUN + c), m0 = 0.5 * (v[i + 1] + v[i + 2]), f = Math.max(-0.2, Math.min(0.2, 0.5 * (v[i + 1] - v[i + 2]))); v[i + 1] = m0 + f; v[i + 2] = m0 - f; const gb = m0, ust = [0.85, 0.95, 1, 0.95, 1, 1.4][r] - [0.5, 0.5, 0.5, 0.35, 0.2, 0.2][r] * Math.min(1, Math.max(0, (Math.abs(c - ORTA) - 7) / 2)) /* köşede az: saçak kapanınca (dudak.ts) çizgi zaten kara değil, fazlası turuncu nokta bırakıyordu */; v[i] = Math.max(gb - 0.35, Math.min(v[i], Math.max(gb + kiz + (r < 3 ? 0.18 : r < 5 ? 0.3 : 0.42), -1.6))); const m = Math.max(v[i], v[i + 1], v[i + 2]) - ust; if (m > 0) for (let e = 0; e < 3; e++) v[i + e] -= m; }
  return v;
}
/** Alt dudağın geniş parlak bantları 58'in dudak kabartısından gelir (24'te 5 mm'lik iki yastık, "sosis"); hedefin alt dudağının aynı yerdeki parlaklığına çeken karşı çarpan: 8 ve 24 yaş, kenar yeri 16–112, dörder adım, log RGB × 1000. */
export const BANT_N = 25; const BANT: readonly (readonly number[])[] = [
  [0, 0, 0, 14, 21, 28, 0, 19, 21, -41, -32, -45, -49, -59, -76, -22, -40, -53, 5, 3, -10, -1, 14, 4, -24, -20, -25, -38, -55, -58, -27, -57, -59, -17, -45, -47, -5, -4, -4, -7, 15, 15, -11, 5, 0, -7, -5, -13, -6, -14, -21, -3, -15, -17, 15, 11, 5, 41, 42, 23, 51, 47, 25, 52, 44, 52, 34, 31, 64, 6, 7, 22, 0, 0, 0],
  [0, 0, 0, 5, 0, 2, -15, -23, -14, -50, -52, -40, -41, -38, -29, -4, 1, 4, -1, -4, -6, -39, -63, -67, -40, -61, -62, -10, -6, -2, -3, -2, 0, -28, -55, -58, -31, -53, -56, -22, -21, -25, -12, 9, -3, -1, 28, 13, -5, 27, 13, -1, 36, 23, 21, 59, 54, 63, 96, 103, 79, 89, 115, 54, 37, 64, 20, 0, 13, 2, -6, -3, 0, 0, 0]];
const YUZ_N = YUZ_SATIR * YUZ_SUTUN, YL = YUZ.map((k) => coz(k)), KOSE_N = KOSE_SATIR * KOSE_SUTUN, KL = KOSE.map((k) => coz(k));
/** Alt dudağın orta sütunları yan yana yatışır: hedefteki tek ıslak leke sütundan sütuna 1,9 kat fark bırakmıştı, dudağın ortasında dikey bir renk basamağı gibi okunuyordu (8 ve 24). */ const orta = (v: Float32Array): Float32Array => { for (let n = 0; n < 2; n++) for (let r = 4; r <= 8; r++) for (let e = 0; e < 3; e++) { const at = (c: number) => 3 * ((SATIR + r) * SUTUN + c) + e, Q = Array.from({ length: SUTUN }, (_, c) => v[at(c)]); for (let c = 5; c <= 19; c++) v[at(c)] = 0.5 * Q[c] + 0.25 * (Q[c - 1] + Q[c + 1]); } return v; };
/** 24'ün birleşme çizgisinin hemen üstü: tablonun iki sütunu komşusunun iki katıydı, kapalı dudakta kor kızılı bir tel çiziyordu (L* 28 a* 39; hedef 20-25 / 27-31). */ const tel = (v: Float32Array): Float32Array => { for (let r = 0; r <= 3; r++) for (let c = 6; c <= 18; c++) { const i = 3 * (r * SUTUN + c), f = Math.max(0, Math.max(v[i], v[i + 1], v[i + 2]) - 0.4); for (let e = 0; e < 3; e++) v[i + e] -= f; } return v; };
const L = TABLO.map((s, i) => (s ? (i < 2 ? orta(i ? tel(coz(s)) : coz(s)) : coz(s)) : new Float32Array(3 * HUCRE)));
/** Kartın tablosu: hücre başına vec4 (log RGB, 0). 58'de sıfır. */
export function dudakKazanc(yas: number, ham?: ArrayLike<number>): Float32Array<ArrayBuffer> {
  const w = agirlik(yas), v = new Float32Array(4 * (HUCRE + BANT_N + KOSE_N + YUZ_N)), kat = ham ? [[1, ham] as const] : ([[w[0], L[0]], [w[1], L[1]], [w[3], L[2]]] as const); for (const [a, t] of kat) if (a) for (let i = 0; i < HUCRE; i++) for (let e = 0; e < 3; e++) v[4 * i + e] += a * t[3 * i + e]; for (let i = 0; i < BANT_N; i++) for (let e = 0; e < 3; e++) v[4 * (HUCRE + i) + e] = (w[0] * BANT[0][3 * i + e] + w[1] * BANT[1][3 * i + e]) / 1000; const g = w[0] + w[1]; if (g > 0) for (let i = 0; i < KOSE_N; i++) for (let e = 0; e < 3; e++) v[4 * (HUCRE + BANT_N + i) + e] = (w[0] * KL[0][3 * i + e] + w[1] * KL[1][3 * i + e]) / g; if (g > 0) for (let i = 0; i < YUZ_N; i++) for (let e = 0; e < 3; e++) v[4 * (HUCRE + BANT_N + KOSE_N + i) + e] = w[0] * YL[0][3 * i + e] + w[1] * YL[1][3 * i + e]; if (!ham) onun(v); return v;
}
/** HER: this table was fitted to portraits of a man. It also corrected the skin up to 5 mm around his mouth, where he shaves, which left pale stains on hers.
 * Inside the lips its light and shade stay and most of its tint goes; outside nothing of it is left. */
function onun(v: Float32Array): void {
  const pay = [0.9, 0.9, 0.9, 0.8, 0.7, 0.5, 0.22];
  for (let i = 0; i < HUCRE; i++) { const p = pay[Math.floor(i / SUTUN) % SATIR] ?? 0, o = 4 * i, m = (v[o] + v[o + 1] + v[o + 2]) / 3; for (let e = 0; e < 3; e++) v[o + e] = p * (0.8 * m + 0.3 * (v[o + e] - m)); }
  for (let i = 4 * (HUCRE + BANT_N); i < v.length; i++) v[i] = 0;
}
