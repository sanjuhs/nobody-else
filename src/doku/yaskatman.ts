/**
 * YAŞIN KENDİ PİŞMİŞ KATMANI (8, 24, 90): 58'in derisini fotoğraf yapan yolun aynısı. Her yaşın portresinden ölçülmüş kabartı ve renk atomları (`ogrenci08/24/90.ts`)
 * kendi katmanına pişer: yükseklik dizisinin sonuna kabartı (mm), renk dizisinin sonuna ince boya (ln melanin, ln kan farkı) ve ölçülmüş payları. 58 açılışta eskisi gibi pişer ve bit bit aynıdır; bunlar açılıştan
 * sonra arka planda, birkaç ms'lik dilimlerle (atomlar öbek öbek, tam kare geçişler karo karo, her dilim ayrı gönderim). Pişene dek yaşın eski görünüşü (yasboya.ts) sürer, pişince yumuşak geçer.
 * Okuyan: deri.wgsl `dYasKat`: iki komşu yaşın katmanı yama yama yer değiştirir, güç kareler toplamıyla düzelir; ara yaşta ince ayrıntı sönmez, çift desen durmaz.
 */
import ham from './yaskatman.wgsl?raw';
import type { Gpu } from '../ortak/gpu.ts';
import type { Kabart } from '../hucre/yaskabart.ts';
import { IZGARA } from './ogrencikur.ts';
import { alinYatay, doksanAtom, lekeEk, morPay } from './yasdoksan.ts'; import { burunAtom, burunEk, burunEnBoy, kabaRenk, olukPay, yanAtom } from './yasburun.ts';
import { alaca8, CIL_ALACA, cilAtom, cilEk, cilYeri, yakaPay, yuvarla } from './yascil.ts';
import { solAtom } from './yassol.ts';
import { cepDoku, cepPay, gencAlaca, gencAtom, gencTane } from './yasgenc.ts'; import { GENIS_MEL, genisKat, KIMLIK_BEN } from './yasboya.ts';
import { katsayi, KOD64 as KOD, type Kayit, ornekle, YAS_OGRENCI as VERI } from './yasogrenci.ts';
export const KATMAN_WGSL = ham;
/** Ölçülmüşün çizimdeki payı [8, 24, 90]: iri biçim, ince tane, iri tane, hücre ağı, atom kabartısı, atom rengi, ince boya (melanin, kan). İnce güçler pişmiş katman öğretmenin bant gücünü tutsun diye ayarlı. */
const PAY = [[1, 1, 1, 1, 1, 1, 1.6, 1.5], [1, 0.95, 0.9, 0.95, 1, 1, 1.6, 1.45] /* 24: kabartı portredeki gibi, genç olan yalnız leke ve yatay iz (yasgenc.ts) */, [1, 0, 0, 1, 1, 1, 1.65, 1.5]] as const; /* 90'ın tanesi hucre/kubbe.wgsl kbTane'dedir: uzakta ve yakında AYNI taneler (çokgen hücre burun sırtında ve kaş arasında kertenkele derisi gibi duruyordu) */
/** 90'ın sağ alın köşesinden kulağa inen parlak yol (UV mm; hucre/kubbe.wgsl KBSTY ile aynı) ve onu kesen ince kırışığın derinliği (mm). */ const SAKAK_YOL = [[243, 359], [253.5, 351], [259, 337], [265, 325.5], [272, 317]], SAKAK_DER = 0.09;
type Dizi = Float32Array<ArrayBuffer>;
/** Kaydın ızgarası → IZGARA² katsayı (aynı boydaysa olduğu gibi). */
const izgaraAc = (z: [number, number, number, string]): Float32Array => (z[0] === IZGARA ? katsayi(z) : ornekle(katsayi(z), z[0], IZGARA, IZGARA));
/** Sayılar → atomlar (8 sayı: x, y mm, yön, σ, yarı boy, iki genlik) ve ızgara (3 katman, rgba). Birkaç ms'de bir durur. */
export function* ac(O: Kayit, pay: readonly number[], yas: number): Generator<undefined, { kab: Dizi; renk: Dizi; izgara: Dizi }, undefined> {
  const G = IZGARA, izgara = new Float32Array(G * G * 12), koy = (ad: string, yer: number, kat: number): void => { const z = O[ad]; if (!z) return; const v = izgaraAc(z as [number, number, number, string]); for (let i = 0; i < G * G; i++) izgara[(yer >> 2) * G * G * 4 + i * 4 + (yer & 3)] = v[i] * kat; };
  for (const [ad, yer, kat] of [['hlo', 0, 0.001 * pay[0]], ['hin', 1, pay[1]], ['hor', 2, pay[2]], ['ph', 3, 1], ['gm', 4, pay[6]], ['gk', 5, pay[7]], ['aGuc', 6, 0.001 * pay[3]], ['aOlcek', 7, 1], ['pr', 8, 1]] as const) { koy(ad, yer, kat); yield; }
  if (yas === 0) for (let i = 0; i < G * G; i++) if (cilYeri((((i % G) + 0.5) / G) * 400, ((Math.floor(i / G) + 0.5) / G) * 400)) for (const k of [0, 1]) izgara[(G * G + i) * 4 + k] *= CIL_ALACA; // rastgele alaca çilin yanında ikinci bir benek örtüsü oluyordu
  for (const [ad, k] of [['mel', 1], ['kan', 2]] as const) { // geniş renk çıkar, 3–8 mm'lik alaca kalır
    const v = kabaRenk(O[ad] as [number, number, number, string], k === 2 ? 1 : GENIS_MEL, yas, genisKat); yield;
    for (let i = 0; i < G * G; i++) izgara[(2 * G * G + i) * 4 + k] = v[i] * (yas < 2 ? (yas ? gencAlaca((((i % G) + 0.5) / G) * 400, ((Math.floor(i / G) + 0.5) / G) * 400) : yakaPay((((i % G) + 0.5) / G) * 400, ((Math.floor(i / G) + 0.5) / G) * 400) * alaca8((((i % G) + 0.5) / G) * 400, ((Math.floor(i / G) + 0.5) / G) * 400)) * (1 - olukPay((((i % G) + 0.5) / G) * 400, ((Math.floor(i / G) + 0.5) / G) * 400)) : 1 - morPay((((i % G) + 0.5) / G) * 400, ((Math.floor(i / G) + 0.5) / G) * 400)); }
  if (yas === 2) for (let i = 0; i < G * G; i++) { const x = (((i % G) + 0.5) / G) * 400, y = ((Math.floor(i / G) + 0.5) / G) * 400; let d = 1e9; for (let k = 0; k + 1 < SAKAK_YOL.length; k++) { const [a, b] = SAKAK_YOL[k], [p, q] = SAKAK_YOL[k + 1], t = Math.min(1, Math.max(0, ((x - a) * (p - a) + (y - b) * (q - b)) / ((p - a) ** 2 + (q - b) ** 2))); d = Math.min(d, Math.hypot(x - a - t * (p - a), y - b - t * (q - b))); } izgara[(2 * G * G + i) * 4 + 3] = SAKAK_DER * Math.exp(-0.5 * (d / 10) ** 2); }
  else for (let i = 0; i < G * G; i++) izgara[(2 * G * G + i) * 4 + 3] = burunEnBoy(yas, (((i % G) + 0.5) / G) * 400, ((Math.floor(i / G) + 0.5) / G) * 400) - 1; // eksi: yaskatman.wgsl enBoy
  if (yas < 2) for (let i = 0; i < G * G; i++) { const x = (((i % G) + 0.5) / G) * 400, y = ((Math.floor(i / G) + 0.5) / G) * 400, c = (1 - 0.8 * cepPay(x, y)) * (yas ? 1 : solAtom(x, y)); for (const k of [1, 2]) { izgara[(2 * G * G + i) * 4 + k] *= c; if (yas) izgara[i * 4 + k] *= gencTane(x, y); } } yield;
  const cep = yas < 2 ? cepDoku(izgara, G) : (o: Dizi): Dizi => o; yield;
  const EN = O.en as number[], S = [EN.slice(0, 4), EN.slice(8, 12)], BU = EN.slice(4, 8), RB = EN.slice(12, 16), cik: Dizi[] = [];
  for (const [ad, renk] of [['kab', 0], ['renk', 1]] as const) {
    const [n, kar, yl, xl, t, s, p, q] = O[ad] as [number, ...string[]], o = new Float32Array(n * 8), k = (z: string, i: number): number => KOD[z.charCodeAt(i)], [e0, e1] = O[`${ad}O`] as number[]; let m = 0, c = -1, kr = 0, kal = 0; // kar: 64 × 64 karonun atom sayısı (63 = sürüyor)
    for (let i = 0; i < n; i++) {
      while (!kal) { c++; let v: number; do { v = k(kar, kr++); kal += v; } while (v === 63); } kal--;
      const a = (k(t, i) / 64) * Math.PI, iv = k(s, i) >> 2, ib = k(s, i) & 3, x = (((c & 63) * 64 + k(xl, i) + 0.5) / 4096) * 400, y = (((c >> 6) * 64 + k(yl, i) + 0.5) / 4096) * 400; let g1: number, g2: number; const gp = pay[renk ? 5 : 4];
      if (renk) { g1 = ((k(p, i) - 31) / 31) * e0; g2 = ((k(q, i) - 31) / 31) * e0; if (8.4 * g1 + 8 * g2 > 2 && KIMLIK_BEN.some(([bx, by, R]) => Math.hypot(x - bx, y - by) < 1.3 * R + 0.8)) continue; /* kimlik beni ayrı çizilir (deri.wgsl KBEN): iki kez koyulmasın */ } else { const u = Math.exp(e0 + (k(p, i) / 27) * (e1 - e0)), f = (k(q, i) / 24) * 2 * Math.PI; const yt = yas === 0 ? alinYatay(x, y, a) : 1; g1 = yt * u * Math.cos(f); g2 = yt * u * Math.sin(f); }
      if (yas === 0 && yakaPay(x, y) < 0.35) continue; /* yakanın kenarı deri değil */ const yv = yas === 0 && renk ? yuvarla(x, y, ib) : 1, sg = S[renk][iv] * yv; if (yas < 2) { const koyu = renk ? 8.4 * g1 + 8 * g2 : 0; if (!burunAtom(x, y, renk, iv, ib, koyu) || (yas === 0 && renk && !cilAtom(x, y, iv, ib, koyu)) || (yas === 1 && renk && !yanAtom(x, y, ib))) continue; } else if (!doksanAtom(x, y, renk)) continue; if (yas < 2) { const q = (yas ? gencAtom(x, y, a, renk, ib, renk ? 8.4 * g1 + 8 * g2 : 0) : 1) * (renk ? (1 - 0.7 * cepPay(x, y)) * (yas ? 1 : solAtom(x, y)) : 1); g1 *= q; g2 *= q; } o.set([x, y, Math.cos(a), Math.sin(a), sg, renk ? sg * RB[yv > 1 ? 0 : ib] : BU[ib], gp * g1, gp * g2], 8 * m++); if ((i & 1023) === 1023) yield;
    } cik.push(cep(renk ? (yas < 2 ? cilEk(yas, burunEk(yas, o.subarray(0, 8 * m) as Dizi)) : lekeEk(burunEk(yas, o.subarray(0, 8 * m) as Dizi))) : o.subarray(0, 8 * m) as Dizi)); yield; }
  return { kab: cik[0], renk: cik[1], izgara };
}
export interface KatmanKur { g: Gpu; modul: GPUShaderModule; /** harita.wgsl U */ u: ArrayBuffer; /** bölge sayıları; iş bitince burada bırakılır */ P: GPUTexture; orn: GPUSampler; A: GPUTexture; B: GPUTexture; /** ilk yaş katmanının sırası: yükseklik dizisi, renk dizisi */ a0: number; b0: number; /** bir yaş bitince */ bitti: (i: number) => void; /** kipler kurulmadan, katmanın üstünden son geçiş (hucre/yaskabart.ts) */ son?: Kabart }
export interface Katman { /** hazır pay, 0–1 [8, 24, 90] */ hazir: number[]; /** en çok `ms` işlemci süresi; en çok bir kart işi. `once`: önce bu yaşlar. false: iş kalmadı */ adim: (ms: number, once?: readonly number[]) => boolean; /** hatları geldi: `adim` gerçekten iş yapar */ derlendi: () => boolean; /** bu yaşları şimdi bitir (ölçü karesi) */ simdi: (i: readonly number[]) => void; birak: () => void }
const DILIM = 1500 /* bir gönderimde atom */, KARO = 8 /* tam kare geçiş 8 × 8 karo */;
export function yasKatmanKur({ g, modul: m, u, P, orn, A, B, a0, b0, bitti, son: sonGec }: KatmanKur): Katman {
  const d = g.d, S2 = A.width, TB = GPUTextureUsage.TEXTURE_BINDING, RA = GPUTextureUsage.RENDER_ATTACHMENT, U = g.duzgun(u), hazir = [0, 0, 0], ogV = P.createView({ dimension: '2d-array' });
  let birakildi = false;
  const BORU = { atomH: ['r16float', 'atdort', true], atomR: ['rg16float', 'atdort', true], yasH: ['r16float', 'tam', false], yasR: ['rgba8unorm', 'tam', false], mip: ['r16float', 'tam', false], mip8: ['rgba8unorm', 'tam', false] } as const; type Ad = keyof typeof BORU;
  const boru: Partial<Record<Ad, GPURenderPipeline>> = {}, betim = (ad: Ad): GPURenderPipelineDescriptor => { const [format, dort, topla] = BORU[ad]; return { label: `yaş ${ad}`, layout: 'auto', vertex: { module: m, entryPoint: dort }, fragment: { module: m, entryPoint: ad, targets: [{ format, ...(topla ? { blend: { color: { srcFactor: 'one', dstFactor: 'one' }, alpha: { srcFactor: 'one', dstFactor: 'one' } } } : {}) }] } }; };
  /** gerekince hemen derler */ const al = (ad: Ad): GPURenderPipeline => (boru[ad] ??= d.createRenderPipeline(betim(ad)));
  const tek = (t: GPUTexture, mip: number, kat: number): GPUTextureView => t.createView({ dimension: '2d', baseMipLevel: mip, mipLevelCount: 1, baseArrayLayer: kat, arrayLayerCount: 1 });
  const kume = (ad: Ad, b: Record<number, GPUBindingResource>): GPUBindGroup => d.createBindGroup({ layout: al(ad).getBindGroupLayout(0), entries: Object.entries(b).map(([i, resource]) => ({ binding: Number(i), resource })) });
  const gec = (ad: Ad, k: GPUBindGroup, v: GPUTextureView, ne: (r: GPURenderPassEncoder) => void, sil = false): void => { const e = d.createCommandEncoder(), r = e.beginRenderPass({ colorAttachments: [{ view: v, loadOp: sil ? 'clear' : 'load', clearValue: [0, 0, 0, 0], storeOp: 'store' }] }); r.setPipeline(al(ad)); r.setBindGroup(0, k); ne(r); r.end(); d.queue.submit([e.finish()]); };
  /** Her `yield` bir kart işi (true) ya da işlemci dilimi (false). */
  function* pisir(i: number): Generator<boolean, void, undefined> {
    const it = ac(VERI[i]!, PAY[i], i); let r = it.next(); while (!r.done) { yield false; r = it.next(); } const v = r.value, G = IZGARA, og = d.createTexture({ label: 'yaş ızgarası', size: [G, G, 3], format: 'rgba16float', usage: TB | GPUTextureUsage.COPY_DST });
    d.queue.writeTexture({ texture: og }, new Float16Array(v.izgara), { bytesPerRow: G * 8, rowsPerImage: G }, [G, G, 3]); yield false; const OG = og.createView({ dimension: '2d-array' });
    for (const [atom, son, format, veri, hedef, kat, mip] of [['atomH', 'yasH', 'r16float', v.kab, A, a0 + i, 'mip'], ['atomR', 'yasR', 'rg16float', v.renk, B, b0 + i, 'mip8']] as const) {
      const T = d.createTexture({ label: 'yaş atomu', size: [S2, S2], format, usage: TB | RA }), tv = T.createView(), b = g.tampon(veri), n = veri.length / 8; yield false; { const k = kume(atom, { 0: { buffer: U }, 16: { buffer: b } }); for (let s = 0; s < n; s += DILIM) { gec(atom, k, tv, (p) => p.draw(6, Math.min(DILIM, n - s), 0, s), !s); yield true; } }
      { const k = kume(son, { 0: { buffer: U }, 1: ogV, 2: orn, 12: tv, 17: OG }), h = tek(hedef, 0, kat), q = S2 / KARO; for (let c = 0; c < KARO * KARO; c++) { gec(son, k, h, (p) => { p.setScissorRect(q * (c % KARO), q * Math.floor(c / KARO), q, q); p.draw(3); }, !c); yield true; } }
      if (sonGec) yield* sonGec.gec(i, format === 'r16float' ? 0 : 1);
      for (let l = 1; l < hedef.mipLevelCount; l++) { const k = kume(mip, { 12: tek(hedef, l - 1, kat) }), h = tek(hedef, l, kat); gec(mip, k, h, (p) => p.draw(3), true); if (l < 4) yield true; }
      yield true; T.destroy(); b.destroy(); }
    og.destroy();
  }
  const isler = VERI.map((v, i) => (v ? pisir(i) : null)); let kalan = isler.filter(Boolean).length, derle = false; const kapat = (): void => { U.destroy(); P.destroy(); }, biter = (i: number): void => { isler[i] = null; hazir[i] = 1; if (!--kalan) kapat(); bitti(i); }; if (!kalan) kapat();
  return { hazir, derlendi: () => (Object.keys(BORU) as Ad[]).every((ad) => boru[ad]) && sonGec?.hazir() !== false,
    adim(ms, once = []) { if (birakildi || !kalan) return false; if (!derle) { derle = true; for (const ad of Object.keys(BORU) as Ad[]) if (!boru[ad]) d.createRenderPipelineAsync(betim(ad)).then((p) => { boru[ad] ??= p; }, () => {}); } if ((Object.keys(BORU) as Ad[]).some((ad) => !boru[ad]) || sonGec?.hazir() === false) return true; const i = [...once, 1, 2, 0].find((k) => isler[k])!, t = performance.now(); do { const r = isler[i]!.next(); if (r.done) { biter(i); break; } if (r.value) break; } while (performance.now() - t < ms); return kalan > 0; },
    simdi(hangi) { if (birakildi) return; for (const i of hangi) { const it = isler[i]; if (!it) continue; while (!it.next().done); biter(i); } },
    birak() { if (!birakildi && kalan) kapat(); birakildi = true; } };
}
