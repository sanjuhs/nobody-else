/** İÇ YÜZ HATTININ KISA METNİ (`agizZar`: dudağın ve yanağın iç yüzü). Ağzın bütün metninden yalnız iç yüzün ulaştığı ve kullandığı kalır: 118 → 31 bin harf, tek başına derleme 2,3 → 1,3 sn; resim bit bit aynı (zar_sina.ts).
 * cizici/olu.ts `sade` ile harfi harfine aynı sonuç; onun üç adımı burada kare aralarıyla yürür: çizen işçide 80 ms'lik tek parça siluetin bir karesini yutuyordu. Anlaşılmayan metinde bütün metin derlenir. */
import { buda, erisilen } from '../cizici/buda.ts';
import { olu } from '../cizici/olu.ts';
import { kareAra } from '../ortak/kare_ara.ts';
const GIRIS = ['zarVs', 'zarFs'];
export async function zarMetni(kod: string): Promise<string> {
  try { await kareAra(); const a = erisilen(kod, GIRIS); await kareAra(); const b = buda(a, { ZAR: true }); await kareAra(); return olu(b, GIRIS); } catch (e) { console.warn('iç yüzün metni kısaltılamadı, bütünü derleniyor', e); return kod; }
}
