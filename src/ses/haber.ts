/** ALETİN SES HABERLERİ (saf): kolun ve parçaların durumundan sayfaya giden `aletSes` iletileri. Değişmeyen şey yollanmaz; sürekliler saniyede en çok 16. */
import type { AletHal, AletSes, AracGirdi, IsiHal } from '../alet/tur.ts';
import type { V3 } from '../sozlesme/kafa.ts';

const kis = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x)), ARA = 0.06;
/** Yüze sn'de çarpan suyun (60 ml'lik birimle, `AracGirdi.carpti`) tam sayıldığı yer: bir bardağı dökmek ~2. */ const TAM_DEBI = 2.2;
export class SesHaber {
  private fon = { guc: 0, uzak: 0, yer: 'bos' as NonNullable<AletSes['yer']>, yan: 0 }; private fonT = 9; private yanik = false; private once = 0; private hiz = 3; private suT = 0; private suBirik = 0; private debi = 0; private damT = 9; private damBirik = 0; private damlayan = 0; private isi = { C: 21, titre: 0, soluk: 0 }; private isiT = 9; private yolla: (m: AletSes) => void;
  constructor(yolla: (m: AletSes) => void) { this.yolla = yolla; }
  /** `damlayan`: suyun saydığı kopan damla; bas, sag: başın yeri, ekranın sağı. */
  adim(dt: number, h: AletHal | null, a: AracGirdi | null, q: IsiHal, damlayan: number, bas: V3, sag: V3): void {
    const { yolla } = this, yan = h ? kis(h.agiz.reduce((t, v, i) => t + (v - bas[i]) * sag[i], 0) / 0.16, -1, 1) : 0, yer = !h?.bolge ? 'bos' : h.bolge === 'kafaderisi' ? 'sac' : h.bolge === 'govde' ? 'kumas' : 'deri';
    { const o = this.fon, guc = h?.ad === 'fon' ? h.guc * h.elde : 0; this.fonT += dt; const uzak = h?.uzak ?? o.uzak, degis = Math.abs(guc - o.guc) > 0.05 || (guc === 1 && o.guc < 1) || (guc > 0 && (yer !== o.yer || Math.abs(uzak - o.uzak) > 0.012 || Math.abs(yan - o.yan) > 0.08)); if ((!guc && o.guc) || (degis && this.fonT > ARA)) { this.fon = { guc, uzak, yer: guc ? yer : o.yer, yan: guc ? yan : o.yan }; this.fonT = 0; yolla({ t: 'aletSes', ad: 'fon', ...this.fon }); } }
    { const g = h?.ad === 'fener' ? h.guc : 0, y = g > this.once || (g === this.once && this.yanik && g > 0); this.once = g; if (y !== this.yanik) { this.yanik = y; if (h?.ad === 'fener') yolla({ t: 'aletSes', ad: 'tik', guc: 1 }); } }
    // Su: atış (varacağı an, parçanın söylediği), yüze dökülenin debisi, kopan damla.
    if (h?.su?.atis) this.hiz = h.su.atis.hiz; if (a?.atis) yolla({ t: 'aletSes', ad: 'savur', guc: kis((this.hiz - 1) / 2.6, 0.4, 1), sn: Math.max(0.02, a.atis.varis - dt - 0.05) /* ölçüldü: şlap resimden 60 ms geç geliyordu */, yer: yer === 'bos' ? 'deri' : yer, yan }); if (h?.su?.serp) yolla({ t: 'aletSes', ad: 'savur', guc: 0.1, sn: 0.14, yer: 'deri', yan });
    this.suT += dt; this.suBirik += a?.carpti?.miktar ?? 0; if (this.suT > 0.08) { const v = kis(this.suBirik / this.suT / TAM_DEBI), y = v < 0.004 ? 0 : v; if (Math.abs(y - this.debi) > 0.02 || (!y && this.debi)) { this.debi = y; yolla({ t: 'aletSes', ad: 'su', guc: y }); } this.suT = this.suBirik = 0; }
    this.damT += dt; this.damBirik += Math.max(0, damlayan - this.damlayan); this.damlayan = damlayan; if (this.damBirik && this.damT > 0.1) { yolla({ t: 'aletSes', ad: 'damla', guc: 0.7, adet: Math.min(3, this.damBirik) }); this.damBirik = this.damT = 0; }
    this.isiT += dt; const i = this.isi; if (this.isiT > 0.2 && (Math.abs(q.C - i.C) > 0.4 || Math.abs(q.titre - i.titre) > 0.04 || Math.abs(q.soluk - i.soluk) > 0.05 || (q.C === 21 && i.C !== 21) || (!q.titre && i.titre))) { this.isiT = 0; this.isi = { C: q.C, titre: q.titre, soluk: q.soluk }; yolla({ t: 'aletSes', ad: 'isi', guc: 0, ...this.isi }); }
  }
}
