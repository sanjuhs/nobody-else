/**
 * FÖNÜN DERİDEKİ LEKELERİ (saf; parca.ts sayfada kullanır; işlemci fiziği denemesi de aynı işlevi çağırır).
 * Havanın vurduğu yerde çukur (0), oradan yüzün önüne akan havanın altında koşan dalga (1: yanak, 2: ağız köşesi, burun kanadı).
 * 26.12'ye dek ikinci leke kulağın arkasına gidiyordu: görünen yanak hiç basınç almıyordu.
 */
import type { V3 } from '../../sozlesme/kafa.ts';
import { ic } from './jet.ts';
export interface FonLeke { no: number; P: V3; yon: V3; akis: V3; R: number; pa: number; dalga: number; hz: number }
const top = (a: V3, b: V3, t = 1): V3 => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]], bir = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, yum = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Yüzün kaba dış normali: başın dik ekseninden. */ const disa = (P: V3): V3 => bir([P[0], 0.2 * P[1], P[2] + 0.015]), teget = (v: V3, n: V3): V3 => bir(top(v, n, -ic(v, n)));
/** Düzensiz: üç sinüs, −1…1. */ const oynak = (t: number, f: number, faz: number): number => 0.5 * Math.sin(6.283 * f * t + faz) + 0.3 * Math.sin(6.283 * 1.73 * f * t + 2.1 * faz) + 0.2 * Math.sin(6.283 * 2.9 * f * t + 3.7 * faz);
/** Ayar (sınama değiştirir): R yarıçap m, D dalga payı, G basınç payı; 0 vuruş, 1 gerdan / çene kıyısı, 2 ağız köşesi. */
export const LEKE = { R: [0.062, 0.038, 0.03], D: [0.7, 1.6, 1.8], G: [0.34, 0.4, 0.22], hz2: 1.35, /** vuruştaki çukurun düzensiz soluması, basınç payı */ nabiz: 0.7, /** koşan yayın gücü (24, 90 yaş), m; biçimi `fizik/cikis.ts` YAY */ sirt: [0.0011, 0.0010] };
/**
 * P0: vuruş, d: hava yönü (baş uzayı); yuzey: verilen noktaya en yakın deri; pa: vuruştaki tepe basınç; t: sn; hz: dalganın orta sıklığı. Vuruşta (0) hava deriyi geniş, yumuşak basar ve düzensiz soluyarak bırakır; ondan uzağa koşan yaylar çizim ağında. Bir ara burada dalga her yana halka halka koşuyordu: kapalı halka, bardak izi.
 */
export function fonLeke(P0: V3, d: V3, yuzey: (P: V3) => V3 | null, pa: number, t: number, hz: number): FonLeke[] {
  const { R, D, G } = LEKE, yan = Math.sign(P0[0]) || 1, n0 = disa(P0), yanda = yum(0.35, 0.8, Math.abs(n0[0])), dt = top(d, n0, -ic(d, n0)); /* yandan gelen hava yüzün önüne, ağza ve buruna akar */ const a0 = teget([dt[0] - 0.7 * yan * yanda, dt[1] - 0.3 + 0.18 * oynak(t, 0.9, 1), dt[2] + 1.1 * yanda], n0);
  const L: FonLeke[] = [{ no: 0, P: P0, yon: d, akis: a0, R: R[0], pa: pa * G[0] * (1 + 0.2 * oynak(t, 2.3, 0) + LEKE.nabiz * oynak(t, 0.5 * hz, 5)), dalga: D[0], hz: hz * (1 + 0.15 * oynak(t, 0.7, 2)) }];
  const on = yuzey(top(top(P0, a0, 0.062), [0, -1, 0], 0.012)), alt = yuzey(top(top(P0, a0, 0.02), [0, -1, 0], 0.05)); // ağız köşesi; çenenin altı, gerdan
  if (alt) { const n = disa(alt), a = teget([0.25 * a0[0], -1, 0.25 * a0[2] + 0.2 * oynak(t, 0.8, 4)], n); L.push({ no: 1, P: alt, yon: bir(top(a, n, -1.2)), akis: a, R: R[1], pa: pa * G[1] * (1 + 0.3 * oynak(t, 1.9, 1.7)), dalga: D[1], hz: hz * (1 + 0.2 * oynak(t, 0.8, 3)) }); }
  if (on) { const n = disa(on), a = teget([a0[0], a0[1] + 0.2 * oynak(t, 1.1, 2), a0[2] - 0.35], n); L.push({ no: 2, P: on, yon: bir(top(a, n, -1.1)), akis: a, R: R[2], pa: pa * G[2] * (1 + 0.35 * oynak(t, 2.6, 3.4)), dalga: D[2], hz: hz * LEKE.hz2 * (1 + 0.25 * oynak(t, 0.8, 6)) }); }
  return L;
}
