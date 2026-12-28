/**
 * CANLI YAŞ: kaydırıcının sahnedeki yarısı. Yaş yayla hedefe yürür (~0,2 sn); her adımda ağırlıklar, kapak kayıtları, göz küresi yeri, deri ve göz yaşı birlikte yazılır.
 * Fizik, el ve imleç 58 uzayında kalır: `deri` sonucu yaşa taşır, `isin` ışını 58'e geri çevirir. 58'de hiçbir geçiş çalışmaz, her şey asıl hâline döner.
 */
import type { AgizEk } from '../agiz/ek.ts';
import type { GiysiEk } from '../giysi/ek.ts';
import type { GozEk } from '../goz/ek.ts';
import { YUZEY } from '../hucre/yuzey824.ts';
import type { Gpu } from '../ortak/gpu.ts';
import type { V3 } from '../sozlesme/kafa.ts';
import { YasEsleme } from './esleme.ts';
import type { YasHazir } from './hazir.ts';
import { YasKart } from './kart.ts';
import { Nazik } from './nazik.ts';
import { ADAM_YAS, beden, EN_AZ, EN_COK, karis, SIRA } from './yas.ts';

type M3 = number[][]; const SIFIR: [V3, V3] = [[0, 0, 0], [0, 0, 0]];
/** Hız (rad/sn): bırakınca 0,2 sn'de oturur. */ const YAY = 26;
export class YasCanli {
  yas = ADAM_YAS; private hedef = ADAM_YAS; private hiz = 0; /** Göz küresi merkezlerinin kayması, m. */ gozKay: [V3, V3] = SIFIR; readonly nazik = new Nazik();
  private constructor(private readonly h: YasHazir, private readonly kart: YasKart, private readonly esle: YasEsleme, private readonly goz: GozEk, private readonly yaz: (yas: number) => void) {}
  /** `konum`: 58'in dinlenme derisi. `yaz`: yaşı okuyan ötekiler (deri, göz bebeği). */
  static async kur(g: Gpu, konum: Float32Array<ArrayBuffer>, h: YasHazir, goz: GozEk, yaz: (yas: number) => void): Promise<YasCanli> { YUZEY.ver(h.yuzey); return new YasCanli(h, await YasKart.kur(g, konum, h.fark), new YasEsleme(h.esleme), goz, yaz); }
  /** Çocuk ve genç hiçbir karede tişörtsüz çizilmez (ölçü karesi dahil): giysi takılı değilse 40'ın altına inilmez. */
  git(yas: number, hemen = false): void { if (yas < 40 && !this.ek?.giysi) throw new Error('genç yaş tişörtsüz çizilmez: takım listesine giysi ekle, git() öncesinde tak(giysi, agiz) çağır'); this.hedef = Math.max(EN_AZ, Math.min(EN_COK, yas)); if (hemen) { this.yas = this.hedef; this.hiz = 0; this.uygula(); } }
  /** Karenin başında: yaş yürüdüyse her şeyi yazar. */
  adim(dt: number): boolean {
    if (this.yas === this.hedef) return false; const d = this.yas - this.hedef, j = this.hiz + YAY * d, e = Math.exp(-YAY * dt); this.yas = this.hedef + (d + j * dt) * e; this.hiz = (this.hiz - YAY * j * dt) * e; if (Math.abs(this.yas - this.hedef) < 0.004 && Math.abs(this.hiz) < 0.2) { this.yas = this.hedef; this.hiz = 0; } this.uygula(); return true;
  }
  private kopruKare = 0; /** Gölgenin köprü payı eskidi mi: yürürken altı karede bir, durunca son bir kez. */ kopru(): boolean { return this.kopruKare > 0 && --this.kopruKare === 0; }
  /** İlk sürükleyiş takılmasın (göz 25, kıl 26, ağız 12 ms, bir kerelik): açılıştan sonra her yaş kare aralarında bir kez kurulur ve aynı adımda 58'e dönülür, ekrana bir şey çıkmaz. Kullanıcı daha önce sürüklerse durur. */
  async isit(kil: (yas: number) => void, /** adımların arası, ms (0: perde arkasında, ağzı beklemeden) */ ara = 30): Promise<void> {
    const bekle = (ms: number): Promise<void> => new Promise((r) => { setTimeout(r, ms); }), bos = (): boolean => this.yas === ADAM_YAS && this.hedef === ADAM_YAS, git = (y: number, p: number): void => { this.yas = y; this.uygula(false, p); };
    for (let i = 0; ara && i < 40 && !this.ek?.agiz; i++) await bekle(100);
    for (const y of [24, 8, 90]) for (const p of [1, 2, 4]) /* göz, giysi, ağız ayrı kare aralarında: hepsi birden 41 ms */ { await bekle(ara); if (!bos()) return; const k = this.kopruKare; git(y, p); git(ADAM_YAS, p); this.kopruKare = k; } await bekle(2 * ara); if (bos()) { kil(24); kil(ADAM_YAS); }
  }
  /** `parca`: 1 göz, 2 giysi, 4 ağız. */ private uygula(yaz = true, parca = 7): void {
    this.kopruKare ||= 6;
    const { kart, h, yas } = this; kart.yasla(yas); const w = SIRA.map((s) => kart.w[s]); this.gozKay = yas === ADAM_YAS ? SIFIR : ([0, 1].map((g) => [0, 1, 2].map((a) => w.reduce((t, c, j) => t + c * h.goz[j][g][a], 0))) as [V3, V3]);
    this.esle.yasla(kart.w); if (parca & 1) this.goz.yasKat(yas, w, h.kapak, this.gozKay, yas === ADAM_YAS ? null : kart.dinlen); if (parca & 2) { this.nazik.yasla(yas); const b = beden(kart.w); this.ek?.giysi.yasla(b.olcek, b.kay); } if (parca & 4) this.agizYaz(); if (yaz) this.yaz(yas);
  }
  private ek: { giysi: GiysiEk; agiz: AgizEk | null } | null = null;
  /** Tişört ve (sonradan gelen) ağız içi de yaşı izler. */ tak(giysi: GiysiEk, agiz: AgizEk | null): void { this.ek = { giysi, agiz }; if (this.yas !== ADAM_YAS) this.uygula(); }
  private agizYaz(): void { const { h, kart: { w } } = this; this.ek?.agiz?.yasla(Array.from({ length: 12 }, (_, i) => +(i % 5 === 0) + karis(w, [h.agiz[0][i], h.agiz[1][i], 0, h.agiz[2][i]])), (v, e) => this.kayE(v, e), this.yas); }
  /** Köşenin (çizim ağı) o yaşta 58'den farkı, m. */ kay(v: number): V3 { return [this.kayE(v, 0), this.kayE(v, 1), this.kayE(v, 2)]; }
  /** Tek eksen: ağız bunu sürüklerken karede binlerce kez sorar, dizi kurulmaz. */ private kayE(v: number, e: number): number { const f = this.h.fark, w = this.kart.w, n = f.length / 9; let t = 0; for (let j = 0; j < 3; j++) t += w[SIRA[j]] * f[3 * (n * j + v) + e]; return t; }
  /** Fiziğin derisi (58) → o yaşın derisi. */ deri(e: GPUCommandEncoder, gir?: GPUBuffer): GPUBuffer | undefined { return this.kart.is(e, gir); }
  /** 8, 24, 90'nın 58'den farkı, kartta: fizik kabartıyı yaşın kendi derisinden okur. */ get fark(): GPUBuffer { return this.kart.fark; }
  /** 58'deki nokta → o yaşta (baş uzayı). */ yasa(p: V3): V3 { return this.yas === ADAM_YAS ? p : this.esle.yasa(p); }
  /** Dünya ışını → 58'in ağacında aynı yeri bulan ışın; uzaklık payı aynı kalır. `M`, `T`: başın duruşu. */
  /** Kaba eşleme yüzün ortalamasıdır; isabet üçgeninin o yaştaki gerçek yeri ışından ayrıksa 58'deki ışın o kadar kaydırılıp yeniden atılır (2 tur, işlemcide). `yer` kendi ışınında kalır. */
  duzelt<I extends { yer: V3; uzak: number; ucgen: [number, number, number]; pay: V3 }>(i: I, o: V3, d: V3, M: M3, T: V3, at: (o: V3, d: V3) => I | null): I {
    const { o: o0, d: d0 } = this.isin(o, d, M, T), n = this.h.fark.length / 9, us = [0, 0, 0] as V3; let son = i;
    for (let t = 0; t < 3; t++) {
      const p = [0, 1, 2].map((e) => o0[e] + us[e] + son.uzak * d0[e]) as V3; if (son.ucgen.some((v) => v >= n)) break; // göz: küre kendi kaymasıyla
      const K = son.ucgen.map((v) => this.kay(v)), k = [0, 1, 2].map((e) => son.pay[0] * K[0][e] + son.pay[1] * K[1][e] + son.pay[2] * K[2][e]), P = M.map((r, e) => p[e] + r[0] * k[0] + r[1] * k[1] + r[2] * k[2]), s = d[0] * (P[0] - o[0]) + d[1] * (P[1] - o[1]) + d[2] * (P[2] - o[2]), a = [0, 1, 2].map((e) => P[e] - (o[e] + s * d[e])); son.yer = [o[0] + s * d[0], o[1] + s * d[1], o[2] + s * d[2]];
      if (t === 2 || Math.hypot(a[0], a[1], a[2]) < 3e-4) break; for (let e = 0; e < 3; e++) us[e] -= a[e]; const y = at([o0[0] + us[0], o0[1] + us[1], o0[2] + us[2]], d0); if (!y) break; son = y;
    }
    return son;
  }
  isin(o: V3, d: V3, M: M3, T: V3): { o: V3; d: V3 } {
    if (this.yas === ADAM_YAS) return { o, d }; const geri = (v: V3): V3 => [0, 1, 2].map((j) => M[0][j] * v[0] + M[1][j] * v[1] + M[2][j] * v[2]) as V3, ileri = (v: V3): V3 => M.map((r) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2]) as V3, q = this.esle.asla(geri([o[0] - T[0], o[1] - T[1], o[2] - T[2]]), geri(d)), p = ileri(q.o); return { o: [p[0] + T[0], p[1] + T[1], p[2] + T[2]], d: ileri(q.d) };
  }
}
