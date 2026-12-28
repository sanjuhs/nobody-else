/** PARÇALI DERİ HATTI (parcala.ts), kart tarafı: küçük hatlar yan yana derlenir, art arda çizilir. İlk parçalar ara dokulara, son parça `ana`nın hedefine çizer. Tek hattın yerine geçen bir `Cizim` döner; onu çizen `ciz`dir. Aynı yaşı çizen tek hat gelince `birak`: ara dokular silinir. */
import type { Gpu } from '../ortak/gpu.ts';
import { Cizim, type CizimAyar, type Kaynaklar, SAAT } from './boru.ts';
import { BANT_YER, type Parcalar } from './parcala.ts';

/** Ara dokuların bellek payı, MB: ekran ona sığan yatay bantlara bölünür (dört parçada 96 bayt / piksel: 1440p'de bütün ekran 354 MB). */ export const BANT_MB = 64;
export interface ParcaAyar { /** 0: bant yok, ara dokular ekran boyunda */ mb?: number; /** sınama: bant kayık görüş alanıyla değil, ışın yerden (taşan görüş alanı vermeyen tarayıcının yolu) */ yerden?: boolean; /** ölçü: parça parça süre */ bitti?: (i: number) => void }
/** Görüş alanı hedefin dışına taşabilir mi (yeni kural; eski tarayıcı denetimde reddeder): bant, bütün ekranın görüş alanı kaydırılarak çizilir. */ const kayarMi = async (g: Gpu): Promise<boolean> => { g.d.pushErrorScope('validation'); try { const t = g.doku([4, 4], 'r8unorm', { usage: GPUTextureUsage.RENDER_ATTACHMENT }), e = g.d.createCommandEncoder(), p = e.beginRenderPass({ colorAttachments: [{ view: t.createView(), loadOp: 'clear', storeOp: 'discard' }] }); p.setViewport(0, -4, 4, 8, 0, 1); p.end(); e.finish(); t.destroy(); } catch { await g.d.popErrorScope(); return false; } return (await g.d.popErrorScope()) === null; };
/** `P`: `parcala`nın yanıtı; `ayar`, `sabit`: tek hattınkiler (`Cizim.kur`). Parçalar birlikte istenir. */
export async function deriParcali(g: Gpu, P: Parcalar, ayar: CizimAyar, sabit?: Record<string, number | string>, { mb = BANT_MB, yerden = false, bitti }: ParcaAyar = {}): Promise<Cizim> {
  const [kayar, ...hat] = await Promise.all([!yerden && (!mb || kayarMi(g)), ...P.kod.map((k, i) => Cizim.kur(g, `deri${'ABCD'[i]}`, k, { ...ayar, hedef: P.hedef[i] ?? ayar.hedef }, sabit).then((h) => { bitti?.(i); return h; }))]);
  /* okuyanı kalmayan ara doku sonraki geçişin hedefi olur (dört parçada dokuz ad, altı doku) */ const yuva = new Map<string, number>(), okur: number[] = []; P.hedef.forEach((L, i) => L.forEach((_, j) => { const ad = `ara${'ABC'[i]}${j}`, son = P.kod.findLastIndex((k) => (k.match(new RegExp(`\\b${ad}\\b`, 'g'))?.length ?? 0) > 1), bos = okur.findIndex((s) => s < i), y = bos < 0 ? okur.length : bos; okur[y] = Math.max(son, i); yuva.set(ad, y); }));
  const bayt = 16 /* rgba32: dört 32 bitlik sayı */ * okur.length; let ara: Kaynaklar = {}, boyA = [0, 0]; const [son] = hat.slice(-1);
  son.birak = () => { for (const t of new Set(Object.values(ara))) (t as GPUTexture).destroy(); ara = {}; boyA = [0, 0]; };
  son.ciz = (e, k, [W, H], yari, ac, damga) => {
    const hB = mb ? Math.min(H, Math.max(64, 16 * Math.floor((mb * 1e6) / (bayt * W * 16)))) : H, tek = hB === H; if (boyA[0] !== W || boyA[1] !== hB) { son.birak!(); boyA = [W, hB]; const D: GPUTexture[] = []; for (const [ad, y] of yuva) ara[ad] = D[y] ??= g.doku([W, hB], P.hedef[0][0], { usage: GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.TEXTURE_BINDING, label: `deri ara ${y}` }); }
    const kay = { ...k, ...ara }, kume = hat.map((h) => h.kume(kay)), en = yari ? Math.ceil(W / 2) : W, bagla = (p: GPURenderPassEncoder, i: number): void => { p.setPipeline(hat[i].p); kume[i].forEach((b, j) => p.setBindGroup(j, b)); };
    for (let y0 = 0; y0 < H; y0 += hB) { const b = tek ? 0 : (kayar ? 0 : BANT_YER) + y0 + 1, kalan = Math.min(hB, H - y0);
      P.hedef.forEach((L, i) => { const p = e.beginRenderPass({ ...(i === 0 && y0 === 0 && damga ? { timestampWrites: damga } : SAAT.yer(`ana${'ABC'[i]}`)), colorAttachments: L.map((_, j) => ({ view: (ara[`ara${'ABC'[i]}${j}`] as GPUTexture).createView(), loadOp: 'load' /* silinmez: yalnız bu karede yazılan pikseller okunur */, storeOp: 'store' })) }); bagla(p, i); if (kayar) p.setViewport(0, -y0, en, H, 0, 1); else if (yari) p.setViewport(0, 0, en, hB, 0, 1); if (kalan < hB) p.setScissorRect(0, 0, W, kalan); p.draw(3, 1, 0, b); p.end(); });
      const p = ac(y0 > 0, y0 + hB >= H); bagla(p, hat.length - 1); if (yari) p.setViewport(0, 0, en, H, 0, 1); if (!tek) p.setScissorRect(0, y0, W, kalan); p.draw(3, 1, 0, b); p.end(); }
  };
  return son;
}
