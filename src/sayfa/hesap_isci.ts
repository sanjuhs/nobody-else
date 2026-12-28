/** Hesap işçisi: ilk ileti sahne işçisine giden kapıyı getirir; sonra işi alır, sonucu kopyalamadan geri yollar (hesap.ts). */
import { onbellekli, onbellekTemizle } from '../cizici/onbellek.ts';
import { isiYap, tamponlar, type IsIleti, type IsSonuc } from './hesap.ts';
/** Depoya konacak sonuçlar: yüz ekrana geldikten sonra, sayfa boşken, sırayla yazılır (`ana.ts` söyler). */ const bekleyen: (() => Promise<boolean>)[] = [];
let surum = '';
self.onmessage = (k) => {
  if (k.data === 'yaz' || k.data === 'temizle') { void (async () => { let n = 0, olmadi = 0; if (k.data === 'temizle') await onbellekTemizle(surum); else for (const y of bekleyen.splice(0)) { if (await y()) n++; else { olmadi++; bekleyen.length = 0; break; } } self.postMessage({ n, olmadi }); })().catch(() => self.postMessage({ n: 0, olmadi: 1 })); return; }
  surum = k.data as string; const kapi = k.ports[0]; kapi.onmessage = async (e: MessageEvent<IsIleti>) => {
    const { no, ad, v } = e.data, t = performance.now(), yolla = (s: IsSonuc, b: ArrayBuffer[] = []) => kapi.postMessage(s, b);
    try { const { v: c, okundu } = await onbellekli(surum, ad, v, () => isiYap(ad, v), (yaz) => bekleyen.push(yaz)); performance.measure(`is ${ad}${no}`, { start: t }); yolla({ no, v: c, ms: performance.now() - t, okundu }, tamponlar(c)); } catch (h) { yolla({ no, hata: String((h as Error).stack ?? h), ms: performance.now() - t }); }
  };
};
/** Betik okundu: ötekiler şimdi doğabilir. */ self.postMessage('uyandi');
