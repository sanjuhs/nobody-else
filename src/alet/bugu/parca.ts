/**
 * BUĞU: soğukta görünen soluk, ılık su değen ya da terli yüzden kalkan buhar. 11 °C'nin üstünde hiçbir geçiş yok.
 * Soluk üç yolda yürüyen kısa parçalardır (iki burun deliği: öne ve aşağı ince huni; dudak arası: öne tek huni); yer deriden okunur, parça dünyada durur. Biçim ızgarada değil ışında, soluğun kendi koordinatında kurulur: 6 mm'lik alan ipliği tutamıyor, yumuşak leke yapıyordu.
 * Kare: parçalar → (varsa) yüzden kalkan buharın alanı → küçük boyda ışın → alan derinliğinden sonra görüntüye.
 * Görünen sis = o payda havanın taşıyamadığı su (`doygunluk`): sıcak öz boştur, seyrelince sis olur, sonra buharlaşıp biter.
 */
import TEMEL_FENER from './bos.wgsl?raw';
import BUGU from './bugu.wgsl?raw';
import CIZ from './ciz.wgsl?raw';
import { Cizim, Hesap, type Kaynaklar } from '../../cizici/boru.ts';
import type { Ek } from '../../cizici/cizici.ts';
import { BOLGELER, type Bolge, type V3 } from '../../sozlesme/kafa.ts';
import type { AletKare, Ortam, Parca } from '../tur.ts';

const kis = (x: number, a = 0, b = 1): number => Math.max(a, Math.min(b, x)), yum = (a: number, b: number, x: number): number => { const t = kis((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const parca = (kod: string, ad: string): string => { const i = kod.indexOf(`//=== ${ad}`), j = kod.indexOf('//===', i + 5); if (i < 0) throw new Error(`bölüm yok: ${ad}`); return `${kod.slice(kod.indexOf('\n', i), j < 0 ? undefined : j)}\n`; };
/** Doymuş buhar, g/m³ (Magnus). */ const doymus = (T: number): number => (216.7 * 6.112 * Math.exp((17.62 * T) / (243.12 + T))) / (273.15 + T);
/** Soluk payı 0–1 (32 girdi) → sis, g/m³. Soluk 34 °C %95, hava C °C %75; yoğuşan su havayı ısıtır. İki uç yumuşatılır: çıkışın sıcak özü ve payı 0,1'in altına inen kenar boştur. */
export function doygunluk(C: number): number[] {
  return Array.from({ length: 32 }, (_, i) => { const p = i / 31, T = C + p * (34 - C), w = p * 0.95 * doymus(34) + (1 - p) * 0.75 * doymus(C); let a = 0, b = w; if (w <= doymus(T)) return 0; for (let k = 0; k < 30; k++) { const L = (a + b) / 2; if (w - L > doymus(T + 2 * L)) a = L; else b = L; } return a * yum(0.05, 0.16, p) * (1 - yum(0.7, 0.95, p)); });
}
/** Yüzden kalkan buharın kutusu, m; gözü 12 mm. */ const KUTU: V3 = [0.384, 0.384, 0.48], NB: V3 = [32, 32, 40];
/** Yol başına parça, yeni parça aralığı (sn), parçanın ömrü (sn). */ const HALKA = 20, ARA = 0.072, OMUR = 1.4, KAYIT = 9 + 3 * HALKA * 6;
/** Çıkış hızı, m/sn. */ const HIZ = 1.35; /** Işık söndürme, m²/g (damla yarıçapı 2–3 µm). */ const KATI = 3.0; /** En büyük optik kalınlık. */ const ENKALIN = 0.5; /** Çıkıştaki soluk payı; seyrelmenin görünürlüğü kısmaya başladığı yarıçap, m. */ const CIKIS = 0.66, SOL = 0.04; /** Kıvrım: yarıçap başına ve saniye başına girdap gözü, bir adımda bükme. */ const OB = 0.8, BOYU = 5, BUK = 1.1; /** İpliğin sıklığı (göz) ve kalınlığı. */ const SIK = 3.8, INCE = 0.05; /** Çok kez saçılan ışığın payı (tek saçılma hesabının üstüne). */ const PARLAK = 2.0; /** Sisin payı: arkasında yanak, çene varken; boyun varken; kumaş varken. Tenin önündeki söndürme. */ const ONTEN = 2.0, ONBOYUN = 0.45, ONALT = 1.0, ONKES = 0.3;
/** Sınama aynı sayılarla ölçsün. */ export const SAYI = { KATI, ENKALIN, CIKIS, SOL, OMUR, HALKA };
const HAVASIZ = '\nfn havaOku(P: vec3f) -> vec4f { return vec4f(0.0); }\n';

export interface Bugu extends Parca { /** sınama: parça kaydı, son ışın dokusu, açılan geçiş sayısı */ ic(): { kayit: GPUBuffer | null; cey: GPUTexture | null; alan: GPUTexture | null; gecis: number } }
export default async function kur(o: Ortam): Promise<Bugu> {
  const { g, kafa, metin } = o, hava = metin.hava ?? HAVASIZ, fener = metin.fener ? `${metin.fener}\nfn fenerYeri() -> vec3f { return fenerU.yer; }\n` : TEMEL_FENER, ort = parca(BUGU, 'ortak'), bir = 'rgba16float' as const;
  const [hP, hB, hG, hI, cC] = await Promise.all([Hesap.kur(g, 'buguParca', hava + ort + parca(BUGU, 'parca'), { OMUR }), Hesap.kur(g, 'buguBuhar', hava + ort + parca(BUGU, 'buhar')), Hesap.kur(g, 'buguGurultu', parca(BUGU, 'gurultu')), Hesap.kur(g, 'buguIsin', o.TEMEL + fener + ort + parca(CIZ, 'isin'), { KATI, PARLAK, OMUR, ENKALIN, CIKIS, SOL, OB, BOYU, BUK, SIK, INCE, ONTEN, ONBOYUN, ONALT, ONKES }),
    Cizim.kur(g, 'buguCiz', o.TEMEL + parca(CIZ, 'ciz'), { hedef: [bir], karisim: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } })]);

  // Kaynak köşeleri: iki burun deliğinin dört noktası, dudağın iç kenarları; buhar için alın, elmacık, saçın önü.
  const { nokta, egri, konum: K } = kafa, y = (i: number): V3 => [K[3 * i], K[3 * i + 1], K[3 * i + 2]], dilim = (e: Uint32Array, f: number): number => e[Math.round(f * (e.length - 1))], no: number[] = [];
  for (const s of ['L', 'R']) for (const a of ['delik_ic', 'delik_dis', 'delik_on', 'delik_arka']) no.push(nokta[`${a}_${s}`]);
  { const U = egri.dudak_ust_ic, A = egri.dudak_alt_ic, ters = Math.sign(K[3 * U[0]]) !== Math.sign(K[3 * A[0]]); for (const f of [0.3, 0.5, 0.7]) no.push(dilim(U, f)); for (const f of [0.3, 0.5, 0.7]) no.push(dilim(A, ters ? 1 - f : f)); }
  { const sec = (b: Bolge, n: number, kosul: (p: V3) => boolean): void => { const k = BOLGELER.indexOf(b), L: number[] = []; for (let i = 0; i < kafa.bolge.length; i++) if (kafa.bolge[i] === k && kosul(y(i))) L.push(i); const S: number[] = []; for (let i = 0; i < n && L.length; i++) { let en = -1, e = L[0]; for (let j = 0; j < L.length; j += 7) { const p = y(L[j]); let d = 1; for (const q of S) { const r = y(q); d = Math.min(d, Math.hypot(p[0] - r[0], p[1] - r[1], p[2] - r[2])); } if (d > en) { en = d; e = L[j]; } } S.push(e); } no.push(...S); }; sec('alin', 7, (p) => p[2] > 0.06); sec('elmacik', 4, (p) => p[2] > 0.05); sec('kafaderisi', 7, (p) => p[1] > 0.07 && p[2] > 0); }
  if (no.some((i) => i === undefined)) throw new Error('burun ya da dudak noktası yok');
  /** Dinlenen başta ağız, m: kutunun yeri. */ const agiz = [0, 1, 2].map((a) => (y(no[9])[a] + y(no[12])[a]) / 2) as V3;

  const orn = g.d.createSampler({ magFilter: 'linear', minFilter: 'linear' }), rep = 'repeat' as const, gurO = g.d.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: rep, addressModeV: rep, addressModeW: rep });
  let ic: Kaynaklar | null = null, alan: GPUTexture[] = [], gur: GPUTexture | null = null, U: GPUBuffer | null = null, P: GPUBuffer | null = null, noB: GPUBuffer | null = null, cey: GPUTexture | null = null, c = 0, kaba = false;
  let kok: V3 = [0, 0, 0], kirli = true, sonra = 9, dolu = 9, tuter = 9, ara = 0, yuva = 0, once = 0, sap: [number, number] = [0, 0], guc = 1, dalga = 0, t = 0, ilikT = 0, ter = 0, tabloC = NaN, tablo: number[] = [], ciziyor = false, gecis = 0, kamera: V3 | null = null;
  const f = new Float32Array(84), r = (() => { let s = 0x2545f491; return () => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d); s = Math.imul(s ^ (s >>> 12), 0x297a2d39); s ^= s >>> 15; return (s >>> 0) / 4294967296; }; })();
  const sil = (): void => { for (const q of [...alan, gur, U, P, noB, cey]) q?.destroy(); alan = []; gur = U = P = noB = cey = null; ic = null; ciziyor = false; };

  const ek: Ek = { sirasi: 'ust', ad: 'bugu', oynuyor: () => ciziyor, kare: ({ sahne }) => { kamera = sahne.kamera.goz; }, ciz(e, h, sahne, k) {
    if (!ic || !ciziyor) return; const bol = kis(Math.round(h.boy[1] / 440), 2, 4) + (kaba ? 1 : 0), b = h.boy.map((v) => Math.max(1, Math.ceil(v / bol))) as [number, number]; if (!cey || cey.width !== b[0] || cey.height !== b[1]) { cey?.destroy(); cey = g.doku(b, bir, { label: 'bugu isin' }); }
    const q = { ...k, ...ic, S: sahne, alanH: alan[c], buguY: cey, buguH: cey }; hI.is(e, q, b[0] / 8, b[1] / 8); const p = e.beginRenderPass({ colorAttachments: [{ view: h.renk, loadOp: 'load', storeOp: 'store' }] }); cC.kullan(p, q); p.draw(6); p.end(); gecis += 2;
  } };

  return {
    ad: 'bugu', get etkin() { return !!ic && sonra < 2; }, tepeMs: 0.8, ekler: [{ ek, sira: 'son' }],
    async ac() {
      kaba = ((o as { kis?: number }).kis ?? 0) >= 3; const A = (ad: string): GPUTexture => g.doku(NB, bir, { label: ad }); alan = [A('bugu a'), A('bugu b')]; gur = g.doku([48, 48, 48], 'rgba8unorm', { label: 'bugu gurultu' }); U = g.duzgun(4 * f.length); P = g.tampon(16 * KAYIT); noB = g.tampon(new Uint32Array(no)); ic = { buguU: U, buguP: P, buguNo: noB, gurY: gur, gurH: gur, gurO, orn };
      const e = g.d.createCommandEncoder(); hG.is(e, ic, 12, 12, 12); g.d.queue.submit([e.finish()]); kirli = true; sonra = 0; dolu = tuter = 9; yuva = 0; ter = ilikT = 0;
    },
    adim(q: AletKare) {
      if (!ic || !U) return; const { isi, bas: { M, T }, dt } = q, D = Math.min(dt, 1 / 24), pay = isi.bugu; ter = Math.max(ter - dt / 7, isi.ter); if (pay <= 0) { sonra += dt; ciziyor = false; kirli = true; return; } sonra = 0; t = (t + D) % 512;
      // Nefes. `agizdan` huyun ham çıkışında. Her nefesin yönü, gücü ayrı; ağızdan çıkan kameradan 15–20° dışa döner.
      const n = q.hal.nefes, h = q.hal.c?.huy, verir = n.akis < -0.05 ? kis((-n.akis - 0.05) / 0.55) : 0, a = h?.nefes.agizdan ? 1 : 0; if (verir > 0 && once <= 0) { const s = kamera ? M.reduce((q, m, i) => q + m[0] * (kamera![i] - T[i]), 0) : 1; sap = [(s < 0 ? 1 : -1) * (a ? 0.03 + 0.09 * r() : 0.15 + 0.08 * r()), (r() - 0.5) * 0.1]; /* kameradan dışa; ağızda az: çok dönünce çenenin önünden geçmiyor, yanağın arkasından çıkıyor gibiydi */ guc = 0.8 + 0.25 * r(); dalga = r() * 40; } once = verir;
      const G = verir ** 0.7 * guc * (1 + 0.12 * Math.sin(9.1 * t + dalga) + 0.08 * Math.sin(23.7 * t + 2 * dalga)); dolu = verir > 0.05 ? 0 : dolu + D;
      // Yüzden kalkan buhar: ılık su değince 2 sn, sıcaktan soğuğa çekilince kalan ter.
      ilikT = q.kol?.ad === 'su' && isi.ilik > 0.12 && isi.C < 8 ? 2 : Math.max(0, ilikT - dt); const buhar = pay * Math.max(kis(ilikT / 0.8) * 0.9, isi.C < 11 ? kis(ter * 1.4) : 0); tuter = buhar > 0.02 ? 0 : tuter + D; const tut = tuter < 2.6;
      if (dolu > OMUR + 0.1 && !tut) { ciziyor = false; kirli = true; return; } ciziyor = true;
      ara -= D; let yeni = -1; if (ara <= 0) { yuva = (yuva + 1) % HALKA; yeni = yuva; ara = Math.max(ara + ARA, 0); } // yuva sırası soluk yokken de yürür: iki nefes birbirine bağlanmaz
      // Buharın kutusu yüzün önünde, göz göz kayar.
      const hu = KUTU[0] / NB[0], uy = (p: ArrayLike<number>): V3 => M.map((s, i) => s[0] * p[0] + s[1] * p[1] + s[2] * p[2] + T[i]) as V3, yer = uy(agiz), on = M.map((s) => s[2]), mk = [yer[0] + 0.1 * on[0], yer[1] + 0.06, yer[2] + 0.12 * on[2]], eski: V3 = kirli ? [0, 0, 0] : kok; kok = mk.map((v, i) => Math.round((v - KUTU[i] / 2) / hu) * hu) as V3;
      if (Math.abs(isi.C - tabloC) > 0.05 || Number.isNaN(tabloC)) { tabloC = isi.C; tablo = doygunluk(isi.C); }
      const ruzgar = metin.hava && (o.parca('hava')?.etkin ?? false) ? 1 : 0, { L, R } = kafa.goz, cocuk = q.cocuk;
      f.set([M[0][0], M[1][0], M[2][0], 0, M[0][1], M[1][1], M[2][1], 0, M[0][2], M[1][2], M[2][2], 0, T[0], T[1], T[2], 1, ...kok, D, ...(kirli ? kok : eski), t, a ? 0 : G, a ? G : 0, HIZ * (1 - 0.4 * cocuk), yeni, ...sap, 1 - 0.25 * cocuk, buhar, kirli ? 1 : 0, 0.07, yuva, ruzgar, ...KUTU, q.kol?.su?.atis ? 12 : 20, tut ? 1 : 0, 0, 0, 0, ...uy(L.merkez), L.yaricap, ...uy(R.merkez), R.yaricap]); for (let i = 0; i < 32; i++) f[52 + i] = tablo[i] * pay;
      g.d.queue.writeBuffer(U, 0, f); const k: Kaynaklar = { ...q.k, ...ic, konumO: q.konum, alanE: alan[c], alanY: alan[1 - c] }; hP.is(q.e, k, 1); gecis++; if (tut || kirli) { hB.is(q.e, k, NB[0] / 4, NB[1] / 4, NB[2] / 4); c = 1 - c; gecis++; } kirli = false;
    },
    birak() { sil(); sonra = 9; }, mb: () => (ic ? (2 * 8 * NB[0] * NB[1] * NB[2] + 4 * 48 ** 3 + 16 * KAYIT + 500 + (cey ? 8 * cey.width * cey.height : 0)) / 1e6 : 0),
    ic: () => ({ kayit: P, cey, alan: alan[c] ?? null, gecis }),
  };
}
