/** DERİNİN İŞLEMCİ PAYI İŞÇİDE: bölge haritaları birkaç dilime bölünür (her dilim yüz eşlemesini kendisi kurar); kart payı boru hatlarını o sürerken derler.
 *   işçi tarafı:  deri: (v) => deriIsi(v)
 *   sahne tarafı: deriIscide(g, kisi, kafaP.then((kafa) => deriTopla((v) => havuz.is('deri', v, true), kafa, kisi)), kilP.then((h) => h.teller.kok))   // kart açılır açılmaz çağrılabilir
 * Dilimlerin birleşimi tek parçanın bit bit aynısıdır. */
import type { Gpu } from '../ortak/gpu.ts';
import { BOLGELER, type Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { yuzKur } from './basta.ts';
import { deriBasla, deriVeri, type DeriDilim, type DeriVeri, type Kokler, type Secim } from './deri.ts';

/** `yuzKur`un karesi (basta.ts `MM`). */
const BAS_MM = 400;
type Bas = Pick<Kafa, 'konum' | 'uv' | 'ucgen' | 'asil' | 'bolge' | 'maske' | 'nokta' | 'egri'>;
export interface DeriIs { kafa: Bas; kisi: Kisi; dilim: [number, number]; /** yarı boy haritalar */ hafif?: true }
export function deriIsi({ kafa, kisi, dilim, hafif }: DeriIs): DeriDilim { const yuz = yuzKur(kafa as Kafa, kisi); yuz.uv3 = enYakin(kafa); return deriVeri(kisi, yuz, undefined, hafif ? { hafif } : {}, dilim); }
/** `kafa.konum` hemen kopyalanır: göz kapağı onu sonradan oynatır, eşleme dinlenmedeki yüzdendir. */
export function deriTopla(is: (v: DeriIs) => Promise<DeriDilim>, { konum, uv, ucgen, asil, bolge, maske, nokta, egri }: Bas, kisi: Kisi, adet = 3, hafif = false): Promise<DeriDilim[]> {
  const kafa = { konum: konum.slice(), uv, ucgen, asil, bolge, maske, nokta, egri }; return Promise.all(Array.from({ length: adet }, (_, i) => is({ kafa, kisi, dilim: [i, adet], ...(hafif ? { hafif } : {}) })));
}
export function deriIscide(g: Gpu, kisi: Kisi, dilimler: Promise<DeriDilim[]>, kok?: Promise<Kokler>, /** yeni ince katman */ ince?: Secim['ince'], /** hafif kip: yarı boy, küçük karolarla pişer, yaş katmanı istenince */ hafif = false, /** zayıf kart: ağır hesaplar bantlı */ bant = hafif): Promise<DeriVeri> { const kur = deriBasla(g, kisi, BAS_MM, { kok, ince, bant, ...(hafif ? { hafif, tembel: true, karo: 512 } : {}) }); return dilimler.then(kur); }

/** basta.ts `uv3`ün aynısı (en yakın dış köşe; eşitlikte küçük numara), 165 bin köşeyi her soruda taramadan: 6 mm'lik kutular. */
export function enYakin({ konum, uv, bolge }: Pick<Bas, 'konum' | 'uv' | 'bolge'>): (p: ArrayLike<number>) => [number, number] {
  const ic = BOLGELER.map((b) => /ici$/.test(b)), n = bolge.length, K = 6, V = new Float32Array(konum.length), H = new Int16Array(3 * n), a = [1e9, 1e9, 1e9], u = [-1e9, -1e9, -1e9]; for (let i = 0; i < V.length; i++) { V[i] = konum[i] * 1000; const h = H[i] = Math.floor(V[i] / K), e = i % 3; if (h < a[e]) a[e] = h; if (h > u[e]) u[e] = h; }
  // Kutular dolu ızgarada, içlerinde köşe numarası artan sırada (say, topla, yerleştir).
  const X = u[0] - a[0] + 1, Y = u[1] - a[1] + 1, Z = u[2] - a[2] + 1, yer = (v: number): number => ((H[3 * v] - a[0]) * Y + H[3 * v + 1] - a[1]) * Z + H[3 * v + 2] - a[2], bas = new Uint32Array(X * Y * Z + 2), L = new Uint32Array(n);
  for (let v = 0; v < n; v++) if (!ic[bolge[v]]) bas[yer(v) + 2]++; for (let c = 2; c < bas.length; c++) bas[c] += bas[c - 1]; for (let v = 0; v < n; v++) if (!ic[bolge[v]]) L[bas[yer(v) + 1]++] = v;
  return (p) => {
    let en = 1e9, y = 0; const o = [0, 1, 2].map((e) => Math.floor(p[e] / K) - a[e]);
    for (let r = 0; r < 200 && (r < 2 || en >= ((r - 1) * K) ** 2); r++) for (let i = -r; i <= r; i++) for (let j = -r; j <= r; j++) for (let k = -r; k <= r; k += Math.max(Math.abs(i), Math.abs(j)) === r ? 1 : Math.max(1, 2 * r)) {
      const x = o[0] + i, w = o[1] + j, z = o[2] + k; if (x < 0 || w < 0 || z < 0 || x >= X || w >= Y || z >= Z) continue; const c = (x * Y + w) * Z + z;
      for (let m = bas[c]; m < bas[c + 1]; m++) { const v = L[m], d = (V[3 * v] - p[0]) ** 2 + (V[3 * v + 1] - p[1]) ** 2 + (V[3 * v + 2] - p[2]) ** 2; if (d < en || (d === en && v < y)) { en = d; y = v; } }
    }
    return [uv[2 * y] * BAS_MM, uv[2 * y + 1] * BAS_MM];
  };
}
