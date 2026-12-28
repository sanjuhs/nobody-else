/**
 * FÖNÜN KABLOSU: sapın dibinden sapın yönünde çıkar, kendi ağırlığıyla içe göbek verip kadrajın altına kıvrılır. Dört noktalı eğri (Bezier), dünya uzayında: ilk ikisi makineye bağlı, son ikisi yaylı (göbek 2 Hz, uç 1,4 Hz),
 * el oynayınca geride kalır, durunca 1 sn'de sakinleşir. Ağdaki düz boruyu köşe gölgelendiricisi büker (ciz.wgsl `kabloBuk`).
 */
import type { V3 } from '../../sozlesme/kafa.ts';
import { SAP } from './ag.ts';

/** Kablonun çıktığı yer (makinenin uzayı), yönü, düz boyu; sert kalan ilk parça; göbeğin ve ucun duruştaki yeri (x: makinenin durduğu yana +), m. */
export const KABLO = { a: [0, 1, 2].map((i) => SAP.ust[i] + SAP.yon[i] * (SAP.boy - 0.004)) as V3, yon: SAP.yon, boy: 0.45, sert: 0.075, gobek: [-0.115, -0.17, 0.02] as V3, uc: [0.13, -0.43, -0.05] as V3 } as const;
/** Yay: sıklık (Hz), sönüm; dikte üç kat sert (kablo uzamaz); en çok kayma, m. */
const YAY = [{ hz: 2.0, son: 0.38, enCok: 0.07 }, { hz: 1.4, son: 0.42, enCok: 0.13 }] as const;
const f = (v: readonly number[]): string => `vec3f(${v.map((x) => x.toFixed(5)).join(', ')})`;
export const KABLO_WGSL = `const KAB_A = ${f(KABLO.a)}; const KAB_Y = ${f(KABLO.yon)}; const KAB_BOY = ${KABLO.boy.toFixed(3)}; const KAB_SERT = ${KABLO.sert.toFixed(3)};\n`;

/** Göbeğin ve ucun dünyadaki yeri; `adim` makinenin yeni yerini alır, `ilk`te duruşa oturur. */
export class Kablo {
  readonly p: V3[] = [[0, 0, 0], [0, 0, 0]]; private readonly v: V3[] = [[0, 0, 0], [0, 0, 0]];
  adim(cikis: V3, dis: number, dt: number, ilk: boolean): void {
    for (let i = 0; i < 2; i++) {
      const o = i ? KABLO.uc : KABLO.gobek, y = YAY[i], h: V3 = [cikis[0] + o[0] * dis, cikis[1] + o[1], cikis[2] + o[2]], p = this.p[i], v = this.v[i]; if (ilk) { p.splice(0, 3, ...h); v.fill(0); continue; }
      const n = Math.max(1, Math.ceil(dt * 120)), d = dt / n; for (let k = 0; k < n; k++) for (let e = 0; e < 3; e++) { const w = 2 * Math.PI * y.hz * (e === 1 ? 3 : 1), s = e === 1 ? 0.8 : y.son; v[e] += d * (w * w * (h[e] - p[e]) - 2 * s * w * v[e]); p[e] += d * v[e]; }
      const u = Math.hypot(p[0] - h[0], p[1] - h[1], p[2] - h[2]); if (u > y.enCok) for (let e = 0; e < 3; e++) { p[e] = h[e] + (p[e] - h[e]) * y.enCok / u; } /* hızlı atışta da kopmaz */
    }
  }
}
