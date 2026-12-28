/**
 * SU PARÇASI: elin bardağı ve serpintisi → `Su` (src/su/su.ts). Kipini su kendisi açar kapar: kuruyken hiçbir geçiş yok, bırakınca bellek ≤ 1 MB.
 * Yaş: 18'in altında bardak yok, atış yok, basınç yok; serpinti sınırlarını `Su.serpinti` ve kart ayrıca tutar.
 */
import { BOLGELER, type V3 } from '../../sozlesme/kafa.ts';
import { SAAT } from '../../cizici/boru.ts';
import { varisi } from '../../su/bardak.ts';
import { Su, SU_ALET, type SuOzet } from '../../su/su.ts';
import type { AletKare, AracGirdi, Ortam, Parca, ParcaKur } from '../tur.ts';

const ters = (M: number[][], v: V3): V3 => [0, 1, 2].map((j) => M[0][j] * v[0] + M[1][j] * v[1] + M[2][j] * v[2]) as V3, git = (M: number[][], T: V3, v: ArrayLike<number>): V3 => M.map((r, i) => r[0] * v[0] + r[1] * v[1] + r[2] * v[2] + T[i]) as V3, fark = (a: V3, b: V3): V3 => a.map((v, i) => v - b[i]) as V3, bir = (v: V3): V3 => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l) as V3; };
const AGIZ = BOLGELER.map((b, i) => (/dudak|agiz/i.test(b) ? i : -1)).filter((i) => i >= 0), tampon = (b: unknown): GPUBuffer | null => (b instanceof GPUBuffer && b.size > 4096 ? b : null);
/** Kapalı ağıza, göze çarpan su 60 ml / karede 1 sayılır. */ const TAM = 60000;

class SuParca implements Parca {
  readonly ad = 'su' as const; /** Bardak eldeyken ve atışta 6, yalnız deri ıslakken 1,5. */ get tepeMs(): number { return this.elde || !!this.su.bardak || (this.su.son?.canli ?? 0) > 200 ? 6 : 1.5; } private elde = false; readonly ekler: Parca['ekler']; private acik = false; private eskiIslak: Ortam['k'][string] | null = null; private tohum: number | null = null; private atis: { yer: V3; yon: V3; pa: number; an: number } | null = null; private giden: AracGirdi = {}; private once: SuOzet | null = null;
  constructor(private readonly o: Ortam, readonly su: Su) { this.ekler = [{ ek: su.ek, sira: 'ust' }]; }
  get etkin(): boolean { return this.acik && !this.su.uyku; }
  async ac(): Promise<void> {
    if (this.acik) return; const { o, su } = this; await su.ac(); su.basKutusu(o.kafa.konum); this.eskiIslak = o.k.islakH ?? null; o.k.islakH = su.islakH; o.paylas('damlaNo', su.k.sahipL); o.paylas('islakV', su.k.islakV); this.acik = true;
  }
  adim(q: AletKare): void {
    if (!this.acik) return; const { o, su } = this, { M, T } = q.bas, el = q.kol?.ad === 'su' && q.kol.elde > 0 ? q.kol : null, s = el?.su, cocuk = q.cocuk > 0; this.giden = {}; this.elde = !!el; su.a.boyPay = [0.75, 0.62, 0.6, 0.6][(o as { kis?: number }).kis ?? 0]; /* bellek darsa su dokuları küçülür */
    const dis = su.dis; dis.etkin = !!(o.parca('ter')?.etkin || o.parca('kar')?.etkin); dis.suEk = tampon(q.k.suEk); dis.damlaEk = tampon(q.k.damlaEk); dis.kumasEk = tampon(q.k.kumasEk); dis.kumasU = tampon(q.k.vekilU); dis.kumas = o.aralik.kumas;
    su.yasla(q.cocuk); su.yas = q.yas; su.bos = !q.kol; { const h = o.parca('hava'), U = q.k.havaU, H = q.k.havaH; su.yel = !!h?.etkin && !!U && !!H; if (su.hava) Object.assign(su.k, { havaU: U, havaH: H, havaO: q.k.havaO }); } if (cocuk) { this.atis = null; this.tohum = null; }
    if (!cocuk && el && s?.kip === 'bardak') {
      if (s.atis && s.atis.tohum !== this.tohum) { // atış: elin o anki duruşundan ve hızından
        this.tohum = s.atis.tohum; const an = su.savur(s.atis, s.poz); const yon = bir(fark(s.atis.hedef, s.poz.p)), yer = q.vur(fark(s.atis.hedef, yon.map((v) => 0.25 * v) as V3), yon) ?? s.atis.hedef, varis = an ?? varisi(s.poz.p, s.atis);
        this.atis = { yer, yon, pa: 500 * s.atis.hiz ** 2 * (1 + 0.5 * Math.min(1, Math.max(0, (q.yas - 58) / 32))), an: q.t + varis }; this.giden.atis = { varis, miktar: 1, yan: ters(M, fark(s.poz.p, T))[0] > 0 ? 'L' : 'R' };
      } else if (!s.atis && !su.bardak?.atis) { this.tohum = null; su.tut(s.poz); }
    } else if (su.bardak && !su.bardak.atis) su.tut(null);
    if (el && s?.kip === 'serpinti' && s.serp > 0) su.serpinti({ ml: s.serp, agiz: el.agiz, hedef: el.nisan, ust: M.map((r) => r[1]) as V3, goz: [o.kafa.goz.L, o.kafa.goz.R].map((g) => git(M, T, g.merkez)) });
    su.adim(q.k, q.dt, 1, q.bas, q.e); if (o.k.islakH !== su.islakH) o.k.islakH = su.islakH;
    this.duy(q);
  }
  /** Okunan özetten (1–3 kare geriden) huyun duyduğu; suyun ilk değdiği karede derinin basıncı. */
  private duy(q: AletKare): void {
    const { su, giden } = this, y = su.son, x = this.once; if (y && y !== x) {
      const fk = (a: number, b: number | undefined): number => Math.max(0, a - (b ?? 0)), d = fk(y.carpan, x?.carpan); this.once = y;
      if (d > 0) {
        const agiz = AGIZ.reduce((t, i) => t + fk(y.bolge[i], x?.bolge[i]), 0); giden.carpti = { miktar: Math.min(1, d / TAM), goz: [0, 1].map((i) => Math.min(1, fk(y.goz[i], x?.goz[i]) / 60)) as [number, number], agiz: Math.min(1, agiz / 1500) };
        const a = this.atis; if (a && d > 300 && q.t > a.an - 0.12) { const { M, T } = q.bas; q.fizik?.denetim.basinc(ters(M, fark(a.yer, T)), ters(M, a.yon), 0.032, a.pa, { no: 2, sure: 0.12 }); this.atis = null; }
      }
    }
    if (this.atis && q.t > this.atis.an + 2) this.atis = null; /* ıskaladı */
    if (y && !su.uyku) { giden.akis = su.bardak && !su.bardak.atis ? 0 : Math.min(1, y.ucan / 15000); /* elde duran bardağın suyu akmıyor */ giden.islak = Math.min(1, (y.film + y.damla) / 12000); }
  }
  duyu(): AracGirdi | null { return Object.keys(this.giden).length ? this.giden : null; }
  birak(): void { if (!this.acik) return; const { o, su } = this; this.acik = false; this.elde = false; o.paylas('damlaNo', null); o.paylas('islakV', null); if (this.eskiIslak) o.k.islakH = this.eskiIslak; su.birak(); this.atis = null; this.tohum = null; this.once = null; this.giden = {}; }
  mb(): number { return this.su.mb(); }
}
const kur: ParcaKur = async (o) => { const su = Su.tembel(o.g, o.kafa, SU_ALET); if (o.metin.hava && o.k.havaU && o.k.havaH && o.k.havaO) su.hava = o.metin.hava; (globalThis as { suOlc?: (s: Su, o: Ortam, saat: typeof SAAT) => void }).suOlc?.(su, o, SAAT); /* yalnız ölçüm aracı koyar */ return new SuParca(o, su); };
export default kur;
