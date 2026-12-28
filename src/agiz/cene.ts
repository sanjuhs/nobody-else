/** Çenenin dönüşü, fizikle aynı (fizik/denetim.ts `ceneMat`): eklem başı + öne ve aşağı kayma. 3 × 4, satır düzeni, metre. */
import type { Kafa } from '../sozlesme/kafa.ts';
export function ceneMat(der: number): number[] { const t = der * Math.PI / 180, c = Math.cos(t), s = Math.sin(t), E = [0, -0.003, 0.012], k = 0.014 * der / 34, a = 37 * Math.PI / 180, T = [0, -k * Math.sin(a), k * Math.cos(a)]; return [1, 0, 0, T[0], 0, c, -s, E[1] + T[1] - c * E[1] + s * E[2], 0, s, c, E[2] + T[2] - s * E[1] - c * E[2]]; }
/** Fiziksiz deneme: yüz `kafa.cene` ağırlığıyla açılır. */
export function ceneAc(kafa: Pick<Kafa, 'konum' | 'cene'>, der: number): Float32Array<ArrayBuffer> { const R = ceneMat(der), P = kafa.konum, o = new Float32Array(P); for (let i = 0; i < kafa.cene.length; i++) { const w = kafa.cene[i], j = 3 * i; if (w > 0) for (let a = 0; a < 3; a++) o[j + a] += w * (R[4 * a] * P[j] + R[4 * a + 1] * P[j + 1] + R[4 * a + 2] * P[j + 2] + R[4 * a + 3] - P[j + a]); } return o; }
/** Şablonun ağız içi sırtı (kaba diş yeri, damak, taban) mı, dudağın ve yanağın iç yüzü mü? Dinlenmede, metre. Elips: bizim diş etinin dış zarfı; oluk onun hemen dışında. */
export const sirtMi = (x: number, z: number): boolean => Math.hypot(x / 0.031, Math.max(0, z - 0.0505) / 0.041) < 1;
