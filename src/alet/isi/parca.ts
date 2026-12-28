/** ISI PARÇASI (ad 'isi', sırada ilk): ısı haritasını kurar, `paylas('isiH')`; yaş durulunca alacayı yeniler. Kanı `Fizik` yürütür: `f.isiTak(isiH)`, her kare `f.isi` (sayfa fizikten önce yazar; burada yalnız eksikse tamamlanır). */
import type { Fizik } from '../../fizik/kur.ts';
import type { AletKare, IsiHal, Parca, ParcaKur } from '../tur.ts';
import { HN, isiHaritaCanli, type IsiHarita } from './harita.ts';

const isler = (h: IsiHal): boolean => h.C !== 21 || !!(h.konfor || h.al || h.nem || h.ter || h.soluk || h.sol || h.burun || h.tuy || h.bugu || h.titre || h.kar || h.gozyasi || h.ilik);
const kur: ParcaKur = async (o): Promise<Parca> => {
  let T: GPUTexture | null = null, H: IsiHarita | null = null, takili: Fizik | null = null, etkin = false, yas = -1, son = -1, dur = 0; const { g } = o;
  const yaz = (y: number): void => { if (!T || !H) return; g.d.queue.writeTexture({ texture: T }, H.yap(y), { bytesPerRow: 4 * HN }, [HN, HN]); yas = y; };
  return {
    ad: 'isi', tepeMs: 0.1, ekler: [], get etkin() { return etkin; },
    async ac() { if (T) return; H ??= await isiHaritaCanli(o.kafa); T = g.doku([HN, HN], 'rgba8unorm', { usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.COPY_DST }); yaz(son < 0 ? o.kisi.yas : son); o.paylas('isiH', T); },
    adim(q: AletKare) {
      etkin = isler(q.isi); if (q.yas !== son) { son = q.yas; dur = 0; } else if (yas !== son && (dur += q.dt) > 0.25) yaz(son); // kaydırıcı oynarken yazmaz
      if (T && q.fizik) { if (takili !== q.fizik) { q.fizik.isiTak(T); takili = q.fizik; } q.fizik.isi = q.isi; }
    },
    birak() { if (takili) { takili.isi = null; takili.isiTak(null); takili = null; } if (T) { const t = T; T = null; yas = -1; etkin = false; o.paylas('isiH', null); void g.bitti().then(() => t.destroy()); } },
    mb: () => (T ? (4 * HN * HN) / 1048576 : 0),
  };
};
export default kur;
