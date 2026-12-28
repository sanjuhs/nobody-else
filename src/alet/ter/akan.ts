/**
 * AKAN TER: yüzün görünen yerinde yavaş başlayan, takılan, toplanıp yine kayan damla ve ardındaki ince ıslak iz (0,5–1 mm; 6–10 sn'de solar).
 * Su parçasına verilmez: orada kıl damlayı tutuyor, uzak şakakta ak inci gibi kalıyordu. Yol yüz noktalarından bir kez çizilir (UV; yaşla kaymaz), damla işlemcide yürür;
 * her kare değişen gözler (`terH`in 256²'lik alt parçası, 1,6 mm) karta yazılır (ter.wgsl `iz`), `ciz.wgsl` çizer. Göz: bit 0–11 yer, 12–27 değer, 28–31 tür: 14 baş (hacim, IRI), 15 iz (yön 7 · tazelik 6 · en 3 bit).
 */
import { BOLGELER, type Kafa } from '../../sozlesme/kafa.ts';
import { PN, type TerHarita } from './liste.ts';

export const AKAN_ENCOK = 1024; const IRI = 5e-5, ADIM = 0.5; /** ter eşiği aşılınca ilk damlaya dek, sn: sıcağın ~5. saniyesi */ const ILK = 2;
const kis = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x));
/** Yüz uzayında durak noktaları, mm (x: adamın solu). `kas`: ter kaşta toplanır. Sıra: kameranın gördüğü yan önce. */
const YOLLAR: readonly { ad: string; p: readonly (readonly [number, number, number])[]; kas?: number; /** ilk nokta saç çizgisine çekilir */ sac?: boolean; /** yalnız derin olukta (75 yaş üstü): dudağa inen oluğun içinden akar */ oluk?: boolean }[] = [
  { ad: 'alnın yanı', kas: 3, sac: true, p: [[42, 71, 85], [48, 58, 83], [54, 44, 79], [59, 32, 73], [62, 19, 65], [61, 5, 71], [58, -10, 75], [57, -28, 69], [54, -46, 70], [49, -64, 65], [47, -82, 52]] },
  { ad: 'alnın ortası', kas: 3, sac: true, p: [[11, 75, 97], [13, 60, 102], [15, 45, 102], [16, 32, 100], [11, 21, 95], [11, 9, 95], [17, -2, 92], [25, -18, 94], [30, -34, 89], [37, -51, 82], [36, -66, 83], [32, -84, 80], [30, -95, 70]] },
  { ad: 'şakak', p: [[62, 42, 62], [66, 25, 51], [68, 8, 50], [67, -10, 50], [64, -28, 48], [60, -48, 44], [54, -72, 40]] },
  { ad: 'ışıktaki yanak', p: [[-43, 2, 83], [-46, -14, 83], [-45, -32, 82], [-42, -50, 80], [-39, -68, 78], [-33, -88, 76]] },
  { ad: 'bıyık üstü', p: [[15, -34, 99], [16, -42, 101], [17, -49, 99]] },
  { ad: 'alnın ortası, sağ', kas: 3, sac: true, p: [[-13, 70, 98], [-11, 57, 103], [-14, 44, 103], [-16, 32, 100], [-11, 21, 95], [-11, 9, 95], [-17, -2, 92], [-25, -18, 94], [-30, -34, 89], [-37, -51, 82]] },
  { ad: 'oluk, sol', oluk: true, p: [[17, -3, 92], [22, -14, 94], [26, -24, 93], [28, -30, 90], [31, -36, 88], [34, -42, 86], [36, -48, 84], [38, -54, 83], [38, -66, 81], [35, -80, 79]] },
  { ad: 'oluk, sağ', oluk: true, p: [[-18, -3, 94], [-22, -14, 95], [-25, -24, 93], [-29, -30, 92], [-33, -36, 89], [-35, -42, 87], [-36, -48, 85], [-38, -54, 84], [-38, -66, 82], [-34, -80, 80]] },
];
const rast = (a: number, b: number): number => { let h = Math.imul(a + 1, 374761393) ^ Math.imul(b + 7, 668265263); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const dalga = (x: number, z: number): number => { const i = Math.floor(x), t = x - i, u = t * t * (3 - 2 * t); return 2 * (rast(i, z) * (1 - u) + rast(i + 1, z) * u) - 1; };
export interface Yol { ad: string; oluk: boolean; /** 0,5 mm arayla UV */ uv: Float32Array; boy: number; /** durduğu yerler: [mm, sn] */ dur: [number, number][]; /** değdiği gözler: göz, örnek no, yer kodu, yön kodu */ goz: Uint32Array; /** her örneğin tazeliği 0–1 ve ömrü, sn */ taze: Float32Array; omur: Float32Array }

export function yollariKur(K: Kafa, H: TerHarita): Yol[] {
  void K; const Y = H.yer, on: number[] = []; for (let o = 0; o < PN * PN; o++) if (1000 * Y[3 * o + 2] > 35) on.push(o); const yer = (u: number, v: number): number[] | null => { const x = kis(u * PN - 0.5, 0, PN - 1.001), y = kis(v * PN - 0.5, 0, PN - 1.001), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = j * PN + i, c = [0, 0, 0]; for (let e = 0; e < 3; e++) c[e] = 1000 * ((Y[3 * o + e] * (1 - a) + Y[3 * (o + 1) + e] * a) * (1 - b) + (Y[3 * (o + PN) + e] * (1 - a) + Y[3 * (o + PN + 1) + e] * a) * b); return Number.isNaN(c[0] + c[1] + c[2]) ? null : c; };
  const bul = (w: readonly number[]): [number, number] => { let en = 1e9, k = 0; for (const o of on) { const z = 1000 * Y[3 * o + 2], d = (1000 * Y[3 * o] - w[0]) ** 2 + (1000 * Y[3 * o + 1] - w[1]) ** 2 + 0.5 * (z - w[2]) ** 2; if (d < en) { en = d; k = o; } } return [((k % PN) + 0.5) / PN, (Math.floor(k / PN) + 0.5) / PN]; };
  /** Alında, ilk noktanın üstünde, saçlı deriye varmadan en yüksek yer. */ const alin = BOLGELER.indexOf('alin'), kafa = BOLGELER.indexOf('kafaderisi'), cizgi = (w: readonly number[]): readonly number[] => { let en: readonly number[] = w; for (const o of on) { const x = 1000 * Y[3 * o], y = 1000 * Y[3 * o + 1]; if (H.bolge[o] === alin && Math.abs(x - 0.94 * w[0]) < 2.5 && y > en[1] + 1 && [4, -4, 4 * PN, -4 * PN].every((d) => H.bolge[o + d] !== kafa)) en = [x, y, 1000 * Y[3 * o + 2]]; } return en; };
  return YOLLAR.map((q, no) => {
    const p0 = q.sac ? cizgi(q.p[0]) : q.p[0], D = (p0 === q.p[0] ? q.p : [p0, ...q.p]).map(bul), kas = q.kas === undefined ? undefined : q.kas + D.length - q.p.length, al = (i: number): [number, number] => D[Math.max(0, Math.min(D.length - 1, i))], ham: number[][] = []; let kasMm = -1;
    for (let i = 0; i + 1 < D.length; i++) for (let t = 0; t < 1; t += 0.02) { const [a, b, c, d] = [al(i - 1), al(i), al(i + 1), al(i + 2)], f = (e: number): number => 0.5 * (2 * b[e] + (c[e] - a[e]) * t + (2 * a[e] - 5 * b[e] + 4 * c[e] - d[e]) * t * t + (3 * b[e] - a[e] - 3 * c[e] + d[e]) * t ** 3); ham.push([f(0), f(1), i + t]); }
    // Yer çekimi yolu gözenek ve kırışıkla sapar: iki dalga, ±1,3 mm (UV 1 = 400 mm); uçta sıfır.
    let s = 0; const N = ham.length, sapma = ham.map((p, i) => { if (i) s += 400 * Math.hypot(p[0] - ham[i - 1][0], p[1] - ham[i - 1][1]); const a = ham[Math.max(0, i - 1)], b = ham[Math.min(N - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, k = ((q.oluk ? 0.35 : 1) * (1.3 * dalga(s / 8, 11 + no) + 0.5 * dalga(s / 3, 31 + no))) / 400 * Math.min(1, s / 6); return [p[0] - (k * (b[1] - a[1])) / L, p[1] + (k * (b[0] - a[0])) / L, p[2]]; });
    const uv: number[] = [sapma[0][0], sapma[0][1]]; let P0 = yer(uv[0], uv[1]), top = 0, son = 0; for (let i = 1; i < N; i++) { const a = sapma[i - 1], b = sapma[i], P1 = yer(b[0], b[1]); const d = P0 && P1 ? Math.min(3, Math.hypot(P1[0] - P0[0], P1[1] - P0[1], P1[2] - P0[2])) : 400 * Math.hypot(b[0] - a[0], b[1] - a[1]); while (top + d >= son + ADIM) { son += ADIM; const t = kis((son - top) / Math.max(d, 1e-6)); uv.push(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t); } top += d; if (kas !== undefined && kasMm < 0 && b[2] >= kas) kasMm = top; if (P1) P0 = P1; }
    const n = uv.length / 2, boy = (n - 1) * ADIM, dur: [number, number][] = []; for (let x = 5 + 6 * rast(no, 1), k = 0; x < boy - 4; k++) { if (kasMm < 0 || Math.abs(x - kasMm) > 5) dur.push([x, 0.18 + 0.75 * rast(no, 50 + k) ** 1.6]); x += 8 + 15 * rast(no, 90 + k); } if (kasMm > 0) dur.push([kasMm, 1.5]); dur.sort((a, b) => a[0] - b[0]);
    const en = new Map<number, [number, number]>(); for (let i = 0; i < n; i++) { const x = uv[2 * i] * PN, y = uv[2 * i + 1] * PN, o = Math.floor(y) * PN + Math.floor(x), d = Math.hypot(x - Math.floor(x) - 0.5, y - Math.floor(y) - 0.5), e = en.get(o); if (!e || d < e[1]) en.set(o, [i, d]); }
    const goz: number[] = []; for (const [o, [i]] of en) { const x = uv[2 * i] * PN, y = uv[2 * i + 1] * PN, a = Math.max(0, i - 2), b = Math.min(n - 1, i + 2), aci = Math.atan2(uv[2 * b + 1] - uv[2 * a + 1], uv[2 * b] - uv[2 * a]), c = Math.round((((aci / Math.PI) % 1) + 1) * 128) & 127; goz.push(o, i, yerKod(x, y), c); }
    const omur = new Float32Array(n); for (let i = 0; i < n; i++) omur[i] = 8 + 2 * dalga(i / 14, 70 + no);
    return { ad: q.ad, oluk: !!q.oluk, uv: new Float32Array(uv), boy, dur, goz: new Uint32Array(goz), taze: new Float32Array(n), omur };
  });
}
const yerKod = (x: number, y: number): number => Math.min(63, Math.floor((x - Math.floor(x)) * 64)) | (Math.min(63, Math.floor((y - Math.floor(y)) * 64)) << 6);

interface Damla { yol: Yol; s: number; v: number; V: number; bekle: number; dur: number; /** doğalı, sn */ t: number; bitti: number }
/** İşlemcide yürüyen damlalar (en çok 6) ve izler. */
export class AkanTer {
  readonly d: Damla[] = []; private bek = ILK; private no = 0; private say = 0; private acik = new Set<Yol>(); /** gözün listedeki yeri */ private readonly sira = new Uint16Array(PN * PN); /** önceki karede başların gözleri */ private readonly basta: number[] = []; readonly liste = new Uint32Array(2 * AKAN_ENCOK);
  readonly yol: Yol[]; /** 75 yaşa dek; üstü: oluktan akan öne geçer */ private readonly genc: Yol[]; private readonly yasli: Yol[]; constructor(yol: Yol[]) { this.yol = yol; this.genc = yol.filter((q) => !q.oluk); const O = yol.filter((q) => q.oluk); this.yasli = O.length === 2 ? [O[0], this.genc[0], O[1], this.genc[1], this.genc[5]] : this.genc; }
  sifirla(): void { this.d.length = 0; this.bek = ILK; this.no = 0; for (const y of this.yol) y.taze.fill(0); }
  /** Şimdi başlat (sınama). */ simdi(): void { this.bek = 0; }
  /** `ter`: terliyor (erişkin, akı açık). `solma`: izin solma katı. `yasli`: oluklu yol, seyrek ve ağır. `yika`: yüze su çarptı; damla ve iz 0,3 sn'de suya karışır, 5 sn yenisi çıkmaz. Dönüş: karta yazılacak göz sayısı. */
  adim(dt: number, ter: boolean, solma = 1, yasli = false, yika = false): number {
    if (yika) { this.bek = Math.max(this.bek, 5); solma = 25; }
    if (ter) { this.bek -= dt; if (this.bek <= 0 && this.d.length < 6) { const Y = yasli ? this.yasli : this.genc; let y = Y[this.no++ % Y.length]; for (let k = 1; k < Y.length && this.d.some((q) => q.yol === y); k++) y = Y[this.no++ % Y.length]; /* sıradaki yol doluysa boş olana */ if (!this.d.some((q) => q.yol === y)) this.d.push({ yol: y, s: 0, v: 0, V: 0.12, bekle: 1.1, dur: 0, t: 0, bitti: 0 }); this.bek = (yasli ? 1.5 : 1) * (2.5 + 1.5 * rast(this.say++, 5)); } } else if (!this.d.length) this.bek = Math.max(this.bek, ILK);
    for (const y of this.acik) for (let i = 0; i < y.taze.length; i++) if (y.taze[i] > 0) y.taze[i] = Math.max(0, y.taze[i] - (dt * solma) / y.omur[i]);
    for (const q of this.d) { const y = q.yol; q.t += dt; this.acik.add(y);
      if (q.bitti > 0 || !ter || yika) { q.bitti += dt; q.V -= (q.V + 0.05) * Math.min(1, dt / (yika ? 0.1 : ter ? 0.9 : 2.6)); q.v = 0; continue; } // çenenin altında, serinleyince (~8 sn'de) ya da suya filme karışır
      if (q.bekle > 0) { q.bekle -= dt; q.v = 0; q.V += (1.6 - q.V) * Math.min(1, dt / 0.8); continue; } // takılınca arkadan gelen terle büyür
      const hed = y.dur[q.dur], kal = (hed ? hed[0] : y.boy) - q.s; const ist = Math.min(11 + 26 * kis((q.V - 0.6) / 0.8) + 5 * dalga(q.s / 5, 3), 3 + 5 * Math.max(0, kal)); q.v += ((yasli ? 0.6 : 1) * ist - q.v) * Math.min(1, dt / 0.35); const ds = Math.min(Math.max(0.5 * dt, q.v * dt), Math.max(0, y.boy - q.s)); const i0 = Math.floor(q.s / ADIM); q.s += ds; q.V = Math.max(0.6, q.V - 0.02 * ds); for (let i = i0; i <= Math.floor(q.s / ADIM); i++) y.taze[i] = 1;
      if (hed && q.s >= hed[0]) { q.dur++; q.bekle = hed[1]; } if (q.s >= y.boy - 0.01) q.bitti = dt; }
    for (let i = this.d.length - 1; i >= 0; i--) if (this.d[i].V < 0.02) this.d.splice(i, 1);
    return this.yaz();
  }
  /** Önce silinenler, sonra izler, en son başlar: aynı göze sonra yazılan kalır. */
  private yaz(): number {
    const L = this.liste, sil: number[] = [], iz: number[] = [], bas: number[] = []; for (const o of this.basta) sil.push(o, 0); this.basta.length = 0; /* baş iki örneğin arasında, izin göz listesinde olmayan bir göze düşebilir: önceki karenin başı hep silinir (yanakta sönmeyen ak boncuklar kalıyordu) */
    for (const y of this.acik) { let var_ = false; const g = y.goz; for (let k = 0; k < g.length; k += 4) { const t = y.taze[g[k + 1]]; if (t > 0) { var_ = true; const en = Math.round(7 * kis(0.5 + 0.5 * dalga(g[k + 1] / 9, 400))); iz.push(g[k], (g[k + 2] | ((g[k + 3] | (Math.max(1, Math.round(63 * t)) << 7) | (en << 13)) << 12) | (15 << 28)) >>> 0); } else sil.push(g[k], 0); } if (!var_ && !this.d.some((q) => q.yol === y)) this.acik.delete(y); }
    for (const q of this.d) { const u = q.yol.uv, i = Math.min(u.length / 2 - 2, Math.floor(q.s / ADIM)), t = kis(q.s / ADIM - i), x = (u[2 * i] + (u[2 * i + 2] - u[2 * i]) * t) * PN, y = (u[2 * i + 1] + (u[2 * i + 3] - u[2 * i + 1]) * t) * PN; const o = Math.floor(y) * PN + Math.floor(x); this.basta.push(o); bas.push(o, (yerKod(x, y) | (Math.min(65535, Math.round(q.V / IRI)) << 12) | (14 << 28)) >>> 0); }
    /* göz başına tek yazma: kart listeyi koşut işler, aynı göze iki yazmanın hangisi kalır belli değildir (baş kendi izine yenilip titreyebilirdi) */ let n = 1; const Z = this.sira; for (const B of [sil, iz, bas]) for (let k = 0; k < B.length; k += 2) { const o = B[k], e = Z[o]; if (e > 0 && e < n && L[2 * e] === o) { L[2 * e + 1] = B[k + 1]; continue; } if (n >= AKAN_ENCOK) continue; L[2 * n] = o; L[2 * n + 1] = B[k + 1]; Z[o] = n++; } L[0] = n - 1; return n - 1;
  }
}
