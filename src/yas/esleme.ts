/** 58'in uzayı ↔ yaşın uzayı, yüzün ortalaması için (el, imleç, kamera engeli): `hazir.ts` uydurur, burada karışır. */
import type { V3 } from '../sozlesme/kafa.ts';
import { type Agirlik, karis } from './yas.ts';

/** Karışmış eşleme: `yasa` 58'deki noktayı o yaşa, `asla` ışını 58'e (yön boylanmaz: uzaklık payı aynı kalır) çevirir. */
export class YasEsleme {
  private A: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0]; private T: number[] = this.A; private readonly e: number[][]; constructor(e: number[][]) { this.e = e; }
  yasla(w: Agirlik): void {
    const A = this.A = Array.from({ length: 12 }, (_, i) => +(i % 5 === 0) + karis(w, [this.e[0][i], this.e[1][i], 0, this.e[2][i]])), [a, b, c, , d, e, f, , g, h, i] = A, D = a * (e * i - f * h) - b * (d * i - f * g) + c * (d * h - e * g), I = [e * i - f * h, c * h - b * i, b * f - c * e, f * g - d * i, a * i - c * g, c * d - a * f, d * h - e * g, b * g - a * h, a * e - b * d].map((v) => v / D);
    this.T = [0, 1, 2].flatMap((r) => { const q = I.slice(3 * r, 3 * r + 3); return [...q, -(q[0] * A[3] + q[1] * A[7] + q[2] * A[11])]; });
  }
  private uyg(M: number[], p: V3, w: number): V3 { return [0, 1, 2].map((r) => M[4 * r] * p[0] + M[4 * r + 1] * p[1] + M[4 * r + 2] * p[2] + w * M[4 * r + 3]) as V3; }
  yasa(p: V3): V3 { return this.uyg(this.A, p, 1); } asla(o: V3, d: V3): { o: V3; d: V3 } { return { o: this.uyg(this.T, o, 1), d: this.uyg(this.T, d, 0) }; }
}
