/**
 * KAR. 2 °C'nin üstünde hiçbir geçiş, hiçbir bellek yok.
 * Taneler dünyada duran, kenarı karşı kenarına bağlı bir kutuda yürür (kar.wgsl); sayı yalnız kutunun altında, kadraj dışında değişir: hiçbir tane gözün önünde belirip kaybolmaz.
 * Kare: yürüyüş + çarpma + erime, görünen derinlikten (derinin ardından, kıldan önce) → kıldan ve alan derinliğinden sonra saça konma ve çizim (ciz.wgsl), her tane kendi karışıklık dairesiyle.
 * Konan tane: deride 0,4–0,9 sn'de erir → `damlaEk`; soğukta omuzda 10–30 sn, sonra `kumasEk`; saçta 20–60 sn. Çocukta birikmez, damla bırakmaz.
 */
import BOS from '../bugu/bos.wgsl?raw';
import CIZ from './ciz.wgsl?raw';
import KAR from './kar.wgsl?raw';
import { Cizim, Hesap, type Kaynaklar } from '../../cizici/boru.ts';
import type { Ek } from '../../cizici/cizici.ts';
import type { V3 } from '../../sozlesme/kafa.ts';
import { A as KS, TISORT } from '../../giysi/kalip.ts';
import { satirlar } from '../../giysi/yuzey.ts';
import type { AletKare, AracGirdi, Ortam, Parca } from '../tur.ts';

/** Havada en çok tane; omuzda ve saçta duranların yerine eklenen. */ const UCAN = 12000, KONAN = 1312; /* toplam 64'ün katı kalmalı (dağıtım) */ /** Bundan sonraki taneler havayı doldurur: omuzda, saçta daha kısa durur, damla ve ıslak nokta bırakmaz (tane 3,4 katına çıkınca tişört sırılsıklam, omuz bembeyaz olmasın). */ const IZLI = 4500;
/** Tane sayısı; kutu ve ortası, m (kamera 1,5 m'de durur); biçim karesi, piksel; hareket izi, sn. */ export const NT = UCAN + KONAN, KUTU: V3 = [2.4, 1.4, 2.4], ORTA: V3 = [0, -0.02, 0.05], BOY = 128, IZ = 1 / 240, KAYIT = 80;
/** Isı bitince kalan taneler bu sürede söner, sn. */ const SONME = 1.2;
/** Hava bundan sıcaksa (°C) kar erir; havadaki tane en çok 2,3 sn'de. */ const SICAK = 2.5, /** saçta eriyenin damlası en çok bu kadar durur, sn */ DAMLA = 4;
/** Konmuş tanenin en kısa ve en uzun erime süresi, sn: 21 °C'de 6–10, 32 °C ve üstünde 0,8–2,6 (hava ~2 sn'de ısınır: kaydırıcıdan 2–4,5). */ export const erime = (C: number): [number, number] => { const u = Math.max(0, Math.min(1, (C - 21) / 11)); return [6 * (0.8 / 6) ** u, 10 * 0.26 ** u]; };
const HAVASIZ = '\nfn havaOku(P: vec3f) -> vec4f { return vec4f(0.0); }\n', vek = (v: V3): string => `vec3f(${v.map((x) => x.toFixed(3)).join(', ')})`;
const bolum = (ad: string): string => { const i = KAR.indexOf(`//=== ${ad}`), j = KAR.indexOf('//===', i + 5); if (i < 0) throw new Error(`kar: bölüm yok: ${ad}`); return `${KAR.slice(KAR.indexOf('\n', i), j < 0 ? undefined : j)}\n`; };
/** Kar payı 0–1 → uyanık tane. Az karda da seçilsin diye hafif içbükey. */ export const kacTane = (kar: number, cocuk: number, atis: boolean): number => Math.round(UCAN * Math.min(kar, 1 - 0.72 * cocuk) ** 0.85 * (atis ? 0.5 : 1));

export interface Kar extends Parca { /** sınama */ ic(): { tane: GPUBuffer | null; gecis: number; hedef: number } }
export default async function kur(o: Ortam): Promise<Kar> {
  const { g, metin, kafa } = o, [kn, ki] = [kafa.konum.length / 3, satirlar(TISORT)], sbt = `const NT = ${NT}u; const IZLI = ${IZLI}u; const KU0 = ${kn}u; const KUN = ${KS * (ki.dis.length + ki.ic.length)}u; /* kumaş vekilinin köşeleri (giysi/yuzey.ts vekilKur) */ const KUTU = ${vek(KUTU)}; const ORTA = ${vek(ORTA)};\n`, ort = sbt + bolum('ortak'), fener = metin.fener ? `${metin.fener}\nfn fenerYeri() -> vec3f { return fenerU.yer; }\n` : BOS, bir = 'rgba16float' as const;
  const [hY, hS, hB, cC] = await Promise.all([Hesap.kur(g, 'karYuru', `${o.TEMEL}${metin.hava ?? HAVASIZ}${ort}${bolum('yuru')}`, {}, 'yuru'), Hesap.kur(g, 'karSac', `${o.TEMEL}${ort}${bolum('sac')}`, {}, 'sac'), Hesap.kur(g, 'karBicim', bolum('bicim'), {}, 'bicim'), Cizim.kur(g, 'karCiz', `${o.TEMEL}${fener}${ort}const IZ = ${IZ.toFixed(6)}; const BOY = ${BOY}.0;\n${CIZ}`, { hedef: [bir], karisim: { color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } })]);
  const f = new Float32Array(48), r = (() => { let s = 0x1f83d9ab; return () => { s = Math.imul(s ^ (s >>> 15), 0x2c1b3c6d); s = Math.imul(s ^ (s >>> 12), 0x297a2d39); s ^= s >>> 15; return (s >>> 0) / 4294967296; }; })();
  let U: GPUBuffer | null = null, P: GPUBuffer | null = null, bicim: GPUTexture | null = null, ic: Kaynaklar | null = null, t = 0, kare = 0, sonuk = 1, ciziyor = false, gecis = 0, hedef = 0, /** kar yağalı sn: konanlar havayı seyreltmesin diye uyanık tane yavaşça artar */ yagali = 0, adimli = false, sacli = false, sicak = 0, /** en uzun ömürlü tanenin erime saati, 0–1; sonra damlalar için sn */ erim = 0, damlada = 0;
  /** Burnun önünden süzülen iri yıldız: işlemcide yürür, huy izler. */ let yil: { yer: V3; hiz: V3; faz: number; t: number } | null = null, yilT = 2.5, yer: V3 | null = null;
  const orn = g.d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' });

  /** Kıldan önce: yürüyüş, deriye ve kumaşa konma (üçgen numaraları burada geçerli). Hiçbir şey çizmez. */ const yuru: Ek = { sirasi: 'opak', ad: 'kar yuru', oynuyor: () => ciziyor, ciz(e, _h, sahne, k) { if (!ic || !ciziyor || !adimli) return; adimli = false; hY.is(e, { ...k, ...ic, S: sahne }, NT / 64); sacli = true; gecis++; } };
  /** Alan derinliğinden sonra: saça konma, çizim. */ const ek: Ek = { sirasi: 'ust', ad: 'kar', oynuyor: () => ciziyor, ciz(e, h, sahne, k) {
    if (!ic || !U || !ciziyor) return; const q: Kaynaklar = { ...k, ...ic, S: sahne };
    if (sacli) { sacli = false; hS.is(e, q, NT / 64); gecis++; } const p = e.beginRenderPass({ label: 'karCiz', colorAttachments: [{ view: h.renk, loadOp: 'load', storeOp: 'store' }] }); cC.kullan(p, q); p.draw(6, NT); p.end(); gecis++;
  } };
  return {
    ad: 'kar', get etkin() { return !!ic && sonuk > 0 && (ciziyor || hedef > 0); }, tepeMs: 0.9, ekler: [{ ek: yuru, sira: 'opak' }, { ek, sira: 'son' }],
    async ac() {
      const kat = Math.log2(BOY) + 1, T = GPUTextureUsage; bicim = g.d.createTexture({ label: 'kar bicim', size: [BOY, BOY, 16], format: 'rgba8unorm', mipLevelCount: kat, usage: T.TEXTURE_BINDING | T.STORAGE_BINDING }); U = g.duzgun(4 * f.length); P = g.tampon(KAYIT * NT); ic = { karU: U, karP: P, karO: P, bicimH: bicim.createView({ dimension: '2d-array' }), ornK2: orn };
      const e = g.d.createCommandEncoder(), gec: GPUBuffer[] = []; for (let i = 0; i < kat; i++) { const b = g.duzgun(new Uint32Array([BOY >> i, Math.min(48, Math.max(2, Math.ceil(192 / (BOY >> i)))), 0, 0]) as unknown as Float32Array<ArrayBuffer>); gec.push(b); hB.is(e, { bicimU: b, bicimY: bicim.createView({ dimension: '2d-array', baseMipLevel: i, mipLevelCount: 1 }) }, Math.max(1, (BOY >> i) / 8), Math.max(1, (BOY >> i) / 8), 16); } g.d.queue.submit([e.finish()]); void g.d.queue.onSubmittedWorkDone().then(() => gec.forEach((b) => b.destroy()));
      sonuk = 1; sicak = erim = damlada = 0; hedef = 0; kare = 0; yil = null; yer = null; yilT = 2.5; ciziyor = false;
    },
    adim(q: AletKare) {
      if (!ic || !U) return; const { M, T } = q.bas, dt = Math.min(q.dt, 1 / 24), pay = q.isi.kar, C = q.cocuk; const er = erime(q.isi.C); if (q.isi.C > SICAK && ciziyor) { sicak += dt; if (erim < 1.05) erim += dt / er[1]; else damlada += dt; } else { sicak = q.isi.C > SICAK ? 99 : 0; erim = damlada = sicak ? 99 : 0; } if (sicak > 2.5 && damlada > DAMLA) sonuk = 0; else if (pay > 0) sonuk = 1; else if (!sicak) sonuk = Math.max(0, sonuk - q.dt / SONME); if (sonuk <= 0) { ciziyor = false; hedef = 0; yer = null; return; }
      ciziyor = true; adimli = true; t = (t + dt) % 4096; kare++; yagali = pay > 0 && !sicak ? yagali + dt : 0; hedef = sicak ? 0 : kacTane(pay, C, !!q.kol?.su?.atis) + Math.round(KONAN * pay * Math.max(0, 1 - 2 * C) * Math.min(1, yagali / 40));
      const uy = (p: ArrayLike<number>): V3 => M.map((s, i) => s[0] * p[0] + s[1] * p[1] + s[2] * p[2] + T[i]) as V3, { L, R } = kafa.goz;
      // Rüzgâr: yönü yavaşça döner, arada bir savurur.
      const yon = 0.6 + 0.9 * Math.sin(0.11 * t) + 0.5 * Math.sin(0.047 * t + 1), es = 0.15 + 0.10 * Math.sin(0.31 * t) * Math.sin(0.13 * t + 2) + 0.22 * Math.max(0, Math.sin(0.23 * t + 0.8 * Math.sin(0.09 * t)) - 0.72) / 0.28;
      if (!yil) { yilT -= dt; if (pay > 0.15 && !sicak && yilT <= 0) { const y = r() < 0.5 ? 1 : -1, b = uy([y * (0.05 + 0.05 * r()), 0.24, 0.17 + 0.04 * r()]); yil = { yer: b, hiz: [-y * (0.035 + 0.03 * r()), -0.40, 0], faz: 6.28 * r(), t: 0 }; } } else { yil.t += dt; const s = yil.t; yil.hiz[1] = -0.40 + 0.09 * Math.sin(2.1 * s + yil.faz); yil.yer = [yil.yer[0] + (yil.hiz[0] + 0.10 * Math.cos(3.4 * s + yil.faz)) * dt, yil.yer[1] + yil.hiz[1] * dt, yil.yer[2] + 0.05 * Math.sin(2.7 * s + yil.faz) * dt]; if (yil.yer[1] < T[1] - 0.3) { yil = null; yilT = 7 + 6 * r(); } }
      const by = yil && yil.yer[1] - T[1]; yer = yil && by! < 0.16 && by! > -0.16 ? [...yil.yer] : null; const s = yil?.t ?? 0;
      f.set([M[0][0], M[1][0], M[2][0], 0, M[0][1], M[1][1], M[2][1], 0, M[0][2], M[1][2], M[2][2], 0, ...T, sonuk, es * Math.cos(yon), 0, es * Math.sin(yon), dt, t, hedef, kare % 65521, pay, ...uy(L.merkez), 0.0065, ...uy(R.merkez), 0.0065, ...(yil ? [...yil.yer, (C > 0 ? 3.8 : 4.6) * Math.max(0, 1 - sicak / 1.2)] : [0, 0, 0, 0]), ...(yil ? [yil.hiz[0] + 0.10 * Math.cos(3.4 * s + yil.faz), yil.hiz[1], 0.05 * Math.sin(2.7 * s + yil.faz), 0] : [0, 0, 0, 0]), C, o.aralik.deri, T[1] - 0.118, o.parca('hava')?.etkin ? 1 : 0, sicak, ...er, 0]); g.d.queue.writeBuffer(U, 0, f);
      if (!o.parca('su') && q.k.damlaEk && 'size' in q.k.damlaEk) q.e.clearBuffer(q.k.damlaEk as GPUBuffer, 0, 16); // damlayı yürüten yoksa birikmesin
    },
    duyu: (): AracGirdi | null => (yer ? { yildiz: yer } : null),
    birak() { for (const q of [U, P, bicim]) q?.destroy(); U = P = bicim = null; ic = null; ciziyor = false; hedef = 0; yer = null; }, mb: () => (ic ? (KAYIT * NT + 192 + (16 * 4 * BOY * BOY * 4) / 3) / 1e6 : 0),
    ic: () => ({ tane: P, gecis, hedef }),
  };
}
