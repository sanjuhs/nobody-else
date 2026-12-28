/** HAT METİNLERİ: bir hattın kaynağından derleyiciye gidecek son metin. Yalnız metin işidir (~120 ms / hat): sayfada hesap işçisi yapar (`metin` işi), çizen işçi donmasın; işçi yoksa çizici aynı işlevleri kendisi çağırır, sonuç harfi harfine aynı.
 * Bu dosya çiziciyi almaz: hesap işçisine yalnız bu ile `buda.ts` girer. */
import { buda, erisilen } from './buda.ts';
import { sade } from './olu.ts';

/** Yaş sınıfı: 58 (sabit), genç 8–24, orta 24–58, yaşlı 58–90; '' genel. Ağırlıklar (yas.ts `agirlik`) komşu iki anahtar yaşa düşer, öbür ikisi hep 0. */
export type YasSinif = '' | '58' | 'G' | 'O' | 'Y'; const AGR: Record<Exclude<YasSinif, ''>, string> = { 58: 'vec4f(0.0, 0.0, 1.0, 0.0)', G: 'vec4f(dA.agr.xy, 0.0, 0.0)', O: 'vec4f(0.0, dA.agr.yz, 0.0)', Y: 'vec4f(0.0, 0.0, dA.agr.zw)' };
/** BÜYÜK SABİT DİZİLER TAMPONA: metne gömülü ölçü tabloları (boyun, kulak, şakak, ince ağ) değişken sırayla okununca kart onları piksel başına geçici belleğe kopyalıyordu: 90'da `ana`nın %32'si, dört yaşın tablosunu taşıyan genel hatta 6 katı. Sayılar aynı, tek düzgün tampondan (`sabitT`) okunur; kaynak dosyalar değişmez.
 * `sabitDepo(tam)`: bütün tabloları içeren metinden yerler ve sayılar; `sabitCevir`: aynı tabloların bir bölümünü içeren herhangi bir metni çevirir. */
const TABLO = () => /const (\w+) = array<(u32|vec4u), \d+>\(((?:[^()]|\([^()]*\))*)\);/g;
/** `yer`: tablonun adı → tampondaki yeri (u32); `boy`: tamponun boyu (vec4). Düz nesne: işçiye iletiyle gider. */ export interface SabitYer { yer: Record<string, number>; boy: number }
export function sabitDepo(tam: string): SabitYer & { kod: (k: string) => string; veri: Uint32Array<ArrayBuffer> } {
  const yer: Record<string, number> = {}, v: number[] = []; for (const [, ad, , ic] of tam.matchAll(TABLO())) { const t = [...ic.matchAll(/\b(\d+)u\b/g)]; if (t.length < 48) continue; while (v.length & 3) v.push(0); yer[ad] = v.length; for (const q of t) v.push(Number(q[1])); } while (v.length & 3) v.push(0);
  const y = { yer, boy: v.length / 4 }; return { ...y, veri: Uint32Array.from(v), kod: (k) => sabitCevir(k, y) };
}
export function sabitCevir(k: string, { yer, boy }: SabitYer): string {
  const var_: [string, boolean][] = []; k = k.replace(TABLO(), (m, ad: string, tip: string) => (ad in yer ? (var_.push([ad, tip === 'u32']), '') : m)); for (const [ad, tek] of var_) { const o = yer[ad]; k = k.replace(new RegExp(`\\b${ad}\\[([^\\[\\]]+)\\]`, 'g'), (_, i: string) => (tek ? `sabitOku(${o}u + u32(${i}))` : `sabitT[${o / 4}u + u32(${i})]`)); if (new RegExp(`\\b${ad}\\[`).test(k)) throw new Error(`sabit dizi ${ad}: çevrilemeyen kullanım`); }
  return var_.length ? `${k}\n@bag var<uniform> sabitT: array<vec4u, ${boy}>;\nfn sabitOku(i: u32) -> u32 { return sabitT[i >> 2u][i & 3u]; }\n` : k;
}
/** Sınıfta hep aynı kalan sayılar (`buda`). */ const BILINEN: Record<Exclude<YasSinif, ''>, Record<string, number>> = { 58: { 'dA.agr.x': 0, 'dA.agr.y': 0, 'dA.agr.z': 1, 'dA.agr.w': 0, 'dA.yas.x': 0, /* yalnız öbür yaşların yazdığı değişkenler (deri.wgsl) ilk değerinde kalır */ 'yk_.kab': 0, yKap: 0, yKag: 0 }, G: { 'dA.agr.z': 0, 'dA.agr.w': 0 }, O: { 'dA.agr.x': 0, 'dA.agr.w': 0 }, Y: { 'dA.agr.x': 0, 'dA.agr.y': 0 } };
/** Yüzün UV haritalarında (ışınım, çıkış) göz kapağının anlık yeri ve ikinci kabartı okuması yoktur: ekran geçişinin yazdığı bu değişkenler ilk değerinde kalır. */ export const UV_BILINEN = { kpPay: 0, 'genisPx.x': 0 };
/** `ek`: o hatta hep aynı kalan başka adlar. */
export function yasSabit(kod: string, q: YasSinif, uzak = false, ek: Record<string, number> = {}): string { if (uzak) kod = kod.replace('var<private> uzakta = 0.0;', 'const uzakta = 1.0;').replace('uzakta = uzakPayi(yr); ', ''); if (q) kod = buda(kod, { ...BILINEN[q], ...(uzak && q === '58' ? { 'kb_.kis': 0 /* kubbe uzakta okunmaz */ } : {}), ...ek }); if (q) kod = kod.replaceAll('dA.agr', AGR[q]); return q === '58' ? kod.replaceAll('dA.yas.x', '0.0') : kod; }

/** Bir hattın metin işi: yaş sınıfına sabitle ve buda (`yasSabit`), girişlerin ulaşmadığını at (`erisilen`), büyük tabloları tampona çevir (`sabitCevir`). */
export interface MetinIs extends SabitYer { kod: string; q: YasSinif; uzak: boolean; ek?: Record<string, number>; giris: string[]; /** çıktıya gitmeyen hesap da atılsın (`sade`): deriyi yalnız rengi için okuyan UV haritaları */ sade?: boolean; /** ardına dört parçası da eklensin (kisalt.ts `uvMetni`) */ bol?: boolean }
const kis = (k: string, v: MetinIs): string => (v.sade ? sade(k, v.giris, v.ek) : erisilen(k, v.giris));
export const metinYap = (v: MetinIs): string => sabitCevir(kis(yasSabit(v.kod, v.q, v.uzak, v.ek), v), v);
/** Aynısı çizen işçide: üç adım, aralarında `nefes` (kare çizilebilsin). */
export async function metinAdimla(v: MetinIs, nefes: () => Promise<void>): Promise<string> { await nefes(); let k = yasSabit(v.kod, v.q, v.uzak, v.ek); await nefes(); k = kis(k, v); await nefes(); return sabitCevir(k, v); }
