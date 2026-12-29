/** AÇILIŞIN AĞIR HESABI: saf işlemci işleri. İşçinin kendisi hesap_isci.ts, dağıtan havuz.ts (sahne işçisi bu dosyayı içeri almasın: bütün hesap kodu ve tabloları sayfaya ikinci kez girer). */
import { type Agiz, agizKur } from '../agiz/kur.ts';
import { type AgizKafa, type AgizOn, agizOnden } from '../agiz/sirt.ts';
import { agacKur, type Agac } from '../cizici/agac.ts';
import { uvMetni } from '../cizici/kisalt.ts';
import { type MetinIs, type SabitYer } from '../cizici/metin.ts';
import { type Parcalar, parcaYap } from '../cizici/parcala.ts';
import { yamaUv } from '../cizici/yamauv.ts';
import type { DeriDilim } from '../doku/deri.ts';
import { deriIsi, type DeriIs } from '../doku/hazir.ts';
import { haritaIsi, type GozHarita, type HaritaIs } from '../goz/harita.ts';
import { type Yama, yamaKur } from '../goz/yama.ts';
import { type Kurulum, fizikHazirla } from '../fizik/kur.ts';
import { dik, type Dikilmis, type DikKafa, yakaYatir } from '../giysi/dik.ts'; import { bedenKur, bedenUcgen } from '../giysi/beden.ts'; import { BEDEN } from '../yas/yas.ts';
import { kalipKur, TISORT } from '../giysi/kalip.ts'; import { uzamaKay } from '../giysi/yuzey.ts';
import { kafaKur, yasGozler, yasKonum } from '../kafes/kafa.ts';
import type { KilYari } from '../kil/hazir.ts';
import { normaller, type Teller } from '../kil/kok.ts';
import type { Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { dikisHaritalari } from './dikis.ts';
import { tersiSustur } from './hesap_kucuk.ts';
import { gencIs, type GencIs, kilIs, type KilIs } from './kil_is.ts';
import { tenKur, type TenSonuc } from './yumusat.ts';
import { yasGoz, type YasGozIs, type YasHazir, yasHazirla, type YasKok, yasKok } from '../yas/hazir.ts';
import { type KapakTablo, type Kurgu, kurguTek, kurguVer, type Yan } from '../goz/kapak_oynat.ts';

export interface Isler {
  /** Sayfanın ilk işi: karanlıkta duran adamın kaba başı (2. düzey, 82 bin üçgen; tam başın yarı süresinde). */ siluet: [Kisi, { konum: Float32Array<ArrayBuffer>; normal: Float32Array<ArrayBuffer>; sac: Float32Array<ArrayBuffer>; ucgen: Uint32Array<ArrayBuffer> }];
  kafa: [Kisi, { kafa: Kafa; /** köşe normalleri: silüet için */ normal: Float32Array<ArrayBuffer> }];
  goz: [HaritaIs, GozHarita | Float32Array<ArrayBuffer>];
  kil: [KilIs, KilYari];
  /** Yalnız gençken olan teller, yüz göründükten sonra (yarı başına ~1–2 sn). */ genc: [GencIs, Teller];
  /** Derinin bölge haritaları, dilim dilim. */ deri: [DeriIs, DeriDilim];
  dikis: [{ kafa: Pick<Kafa, 'uv' | 'ucgen' | 'asil'>; boylar: number[] }, Float32Array<ArrayBuffer>[]];
  ten: [{ kafa: Pick<Kafa, 'konum' | 'ucgen' | 'asil' | 'bolge' | 'maske'>; kisi: Kisi; kumasKose: number; gozKose: number }, TenSonuc];
  /** Tişört: beden, kalıp, oturtma. */ dik: [DikKafa, Dikilmis];
  /** Dişler, diş eti, damak; dudağın ve sırtın tabloları. */ agiz: [{ kisi: Kisi; kafa: AgizKafa }, { agiz: Omit<Agiz, 'yay'>; on: AgizOn }];
  /** Yumuşak dokunun ağı (~5 sn): yüz onu beklemez. */ fizik: [Kafa, Kurulum];
  /** Göz kapağının 58'deki kayıtları, göz başına bir iş (~2 sn; eskiden sahne işçisini her açılışta durduruyordu). */ kapak: [{ kafa: Pick<Kafa, 'konum' | 'ucgen' | 'asil' | 'egri' | 'goz'>; yan: Yan }, Kurgu];
  /** Yaş kaydırıcısının farkları, bölünmüş (havuz.ts `yasTopla`): kök, sonra göz × yaş altı iş. */ yasKok: [null, YasKok]; yasGoz: [YasGozIs, KapakTablo];
  /** Aynısı tek iş (~10 işlemci-sn): bölünmüş yol tutmazsa. */ yas: [null, YasHazir];
  /** Göz kapağının sık örgüsü (yalnız çok yakında çizilir). `kapak`: iki `kapak` işinin kaydı; verilmezse iş onu yeniden kurar (3,5 yerine ~1 sn). */ yama: [Pick<Kafa, 'konum' | 'ucgen' | 'asil' | 'maske' | 'egri' | 'goz' | 'nokta' | 'bolge' | 'uv'> & { kapak?: Record<Yan, Kurgu> }, Yama];
  /** Arkadan gelen bir hattın metni (~0,1 sn; çizen işçide yüzü o kadar donduruyordu). */ metin: [MetinIs, string];
  /** Genel deri hattının metni, dört parçaya bölünmüş (~0,25 sn). */ parca: [SabitYer & { kod: string }, Parcalar];
  /** M: baş duruşu (satırlar). */
  agac: [{ konum: Float32Array; ucgen: Uint32Array; M: number[][] }, Agac];
}
export type IsAdi = keyof Isler;
export interface IsIleti { no: number; ad: IsAdi; v: unknown }
export interface IsSonuc { no: number; v?: unknown; hata?: string; ms: number; /** depodan okundu */ okundu?: boolean }

const TABLO: { [A in IsAdi]: (v: Isler[A][0]) => Isler[A][1] } = {
  siluet(kisi) {
    const { konum, ucgen, asil, maske, goz } = kafaKur(kisi, { duzey: 2 }), n = konum.length / 3, KAT = 8, DIL = 14, nk = (KAT + 1) * DIL, K = new Float32Array(3 * (n + 2 * nk)), N = new Float32Array(K.length), S = new Float32Array(n + 2 * nk), U: number[] = []; K.set(konum); N.set(normaller(konum, ucgen, asil)); S.set(maske.sac);
    /* Göz küreleri (kapkara: perde.ts maskesi): kapak aralığı açık kalınca başın içinden öbür kulağın ardı görünüyordu. */ [goz.L, goz.R].forEach(({ merkez: m }, g) => { for (let i = 0; i <= KAT; i++) for (let j = 0; j < DIL; j++) { const a = (Math.PI * i) / KAT, b = (2 * Math.PI * j) / DIL, v = 3 * (n + g * nk + i * DIL + j), e = [Math.sin(a) * Math.cos(b), Math.cos(a), Math.sin(a) * Math.sin(b)]; e.forEach((x, k) => { N[v + k] = x; K[v + k] = m[k] + 0.0115 * x; }); if (i < KAT) { const p = n + g * nk + i * DIL, q = (j + 1) % DIL; U.push(p + j, p + q, p + DIL + j, p + q, p + DIL + q, p + DIL + j); } } });
    const T = new Uint32Array(ucgen.length + U.length); T.set(ucgen); T.set(U, ucgen.length); return { konum: K, normal: N, sac: S, ucgen: T };
  },
  kafa(kisi) { const { konum, uv, ucgen, asil, bolge, maske, kalinlik, cene, vekil, fizik, nokta, egri, goz, ifade } = kafaKur(kisi), [gl, gr] = yasGozler(24), young = { konum: yasKonum(24), goz: { L: { merkez: gl }, R: { merkez: gr } } }; /* kopya: `kafaKur` sonucunu saklar; saklı dizilerin tamponu iletiyle giderse aynı işçide sonra gelen `yas` işi boş dizi bulur ("yaş açılmadı … detached", 9 açılışın 2'sinde) */ return structuredClone({ kafa: { konum, uv, ucgen, asil, bolge, maske, kalinlik, cene, vekil, fizik, nokta, egri, goz, ifade, young }, normal: normaller(konum, ucgen, asil) }) as Isler['kafa'][1]; },
  goz: (v) => haritaIsi(v),
  kil: (v) => kilIs(v),
  deri: (v) => deriIsi(v),
  dikis: ({ kafa, boylar }) => dikisHaritalari(kafa, boylar),
  ten: ({ kafa, kisi, kumasKose, gozKose }) => tenKur(kafa, kisi, kumasKose, gozKose),
  dik: (kafa) => { const d = dik(TISORT, kafa), her = { ...kafa, konum: yasKonum(24) }; yakaYatir(d.P, bedenKur(her.konum, bedenUcgen(her)), BEDEN.olcek[1], BEDEN.kay[1].map((x) => 1e3 * x), 1.7); return { ...d, uzama: uzamaKay(kalipKur(TISORT), d.P) }; },
  agiz({ kisi, kafa }) { const { yay: _, ...a } = agizKur(kisi); return { agiz: a, on: agizOnden(kafa) }; }, // `yay` işlev taşır, iletiyle geçmez; çizime gerekmiyor
  genc: (v) => gencIs(v),
  kapak: ({ kafa, yan }) => kurguTek(kafa as Kafa, yan),
  yasKok: () => yasKok(),
  yasGoz: (v) => yasGoz(v),
  yas: () => yasHazirla(),
  yama({ kapak, ...kafa }) { if (kapak) kurguVer(kafa.konum, kapak); const Y = yamaKur(kafa as Kafa); return { ...Y, uv: yamaUv(Y, kafa) }; },
  metin: (v) => uvMetni(v),
  parca: (v) => parcaYap(v),
  fizik: (kafa) => tersiSustur(fizikHazirla(kafa)),
  agac({ konum: V, ucgen, M }) { const W = new Float32Array(V.length); for (let i = 0; i < V.length; i += 3) for (let k = 0; k < 3; k++) W[i + k] = M[k][0] * V[i] + M[k][1] * V[i + 1] + M[k][2] * V[i + 2]; return agacKur(W, ucgen); },
};
export const isiYap = (ad: IsAdi, v: unknown): unknown => (TABLO[ad] as (v: unknown) => unknown)(v);
/** İçindeki bütün dizilerin tamponları (kopyalanmadan geçsin), yinelenmeden. */
export function tamponlar(x: unknown, k = new Set<ArrayBuffer>()): ArrayBuffer[] { if (ArrayBuffer.isView(x)) k.add(x.buffer as ArrayBuffer); else if (x && typeof x === 'object') for (const v of Object.values(x)) tamponlar(v, k); return [...k]; }
