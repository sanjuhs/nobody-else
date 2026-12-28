/**
 * PATLAMA YAKALAYICI (araç kolu): canlı sayfada bir iki karede yerinden fırlayıp dönen köşe.
 * Ölçü: E = |orta − (önce + sonra) / 2| − |önce − sonra| / 2. Orta karenin, önceki ile sonrakini çap alan kürenin ne kadar dışında kaldığı: et ne kadar hızlı giderse gitsin düz yolda 0, gidip dönende fırladığı kadar.
 * E1 tek karelik (t−1; t ile t−2 arasında), E2 iki karelik patlama. Ham: ardışık iki kare arasındaki yol. Basamak: o yoldan bir önceki ve bir sonraki karenin yolu çıkınca kalan (dururken tek karede atlayıp orada kalan köşe; bırakılan et birkaç karede hızlanıp yavaşlar, kalan küçüktür). Deri başın uzayında ölçülür (fizik + yaş + kapak; başın dönüşü yok), kumaş gövdeninkinde.
 * Zincirin her halkası ayrı parçadır: deri → gövdeye karışan deri → yön haritasının ham derisi → harita → kumaş ızgarası → çizilen yüzey → ekran. İlk sıçrayan halka kusurun yeridir.
 */
import type { Kaynaklar } from '../cizici/boru.ts';
import { type Denetim, KARE } from './denetim.ts';
import { NP, NT } from '../giysi/beden.ts';
import { A, R, TISORT } from '../giysi/kalip.ts';
import { FS, satirlar } from '../giysi/yuzey.ts';
import type { Bag, Gpu } from '../ortak/gpu.ts';
import type { Girdi } from '../sayfa/ileti.ts';
import type { Bakan } from '../sayfa/kamera.ts';
import { BOLGELER, type Kafa, type V3 } from '../sozlesme/kafa.ts';

/** `al`: tampon karede değişebilir (yaş, kademe). `adim`: öğe başına sayı; `uc`: 3 nokta, 1 sayı; `kat`: birim → 0,01 mm (ekranda 0,01 basamak). */
export interface Parca { ad: string; al(): GPUBuffer; n: number; adim: number; uc: 1 | 3; kat: number }
/** Bir karenin bir parçası: E1, E2, ham, basamak (mm; ekranda parlaklık) ve köşeleri. */
export interface Kayit { E1: number; E2: number; ham: number; bs: number; k1: number; k2: number; kh: number; kb: number }
const EN_KARE = 12000, WGSL = /* wgsl */ `
struct U { n: u32, adim: u32, uc: u32, kare: u32, yaz: u32, kat: f32, _a: u32, _b: u32 }
@group(0) @binding(0) var<uniform> u: U; @group(0) @binding(1) var<storage, read> x: array<f32>; @group(0) @binding(2) var<storage, read_write> h: array<f32>; @group(0) @binding(3) var<storage, read_write> en: array<atomic<u32>>;
/** k kare önce (4: üzerine yazılacak yuva). */ fn ha(k: u32, i: u32) -> vec3f { let o = 3u * (((u.kare + 4u - k) % 4u) * u.n + i); return vec3f(h[o], h[o + 1u], h[o + 2u]); }
fn E(m: vec3f, a: vec3f, b: vec3f) -> f32 { return length(m - 0.5 * (a + b)) - 0.5 * length(a - b); }
fn yaz(k: u32, d: f32, i: u32) { var v = 16383u; if ((bitcast<u32>(d) & 0x7f800000u) != 0x7f800000u) { v = u32(clamp(d * u.kat, 0.0, 16382.0)); } if (v > 0u) { atomicMax(&en[u.yaz + k], (v << 18u) | i); } }
@compute @workgroup_size(256) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= u.n) { return; } let o = i * u.adim; var a = vec3f(x[o], 0.0, 0.0); if (u.uc > 1u) { a.y = x[o + 1u]; a.z = x[o + 2u]; }
  if (u.kare >= 1u) { yaz(2u, distance(a, ha(1u, i)), i); } if (u.kare >= 2u) { yaz(0u, E(ha(1u, i), a, ha(2u, i)), i); } if (u.kare >= 4u) { yaz(1u, max(E(ha(1u, i), a, ha(3u, i)), E(ha(2u, i), a, ha(4u, i))), i); yaz(3u, distance(ha(1u, i), ha(2u, i)) - distance(ha(2u, i), ha(3u, i)) - distance(a, ha(1u, i)), i); }
  let s = 3u * ((u.kare % 4u) * u.n + i); h[s] = a.x; h[s + 1u] = a.y; h[s + 2u] = a.z;
}`, DOKU = /* wgsl */ `
@group(0) @binding(0) var t: texture_2d<f32>; @group(0) @binding(1) var<storage, read_write> c: array<f32>; @group(0) @binding(2) var<uniform> b: vec4u;
/** Ekranın yaka ve altı: 8 × 8 pikselin ortalama parlaklığı (0–255). */ @compute @workgroup_size(8, 8) fn blok(@builtin(global_invocation_id) id: vec3u) { if (id.x >= b.x || id.y >= b.y) { return; } var s = 0.0; for (var j = 0u; j < 8u; j++) { for (var i = 0u; i < 8u; i++) { s += dot(textureLoad(t, vec2u(8u * id.x + i, b.z + 8u * id.y + j), 0).rgb, vec3f(0.299, 0.587, 0.114)); } } c[id.y * b.x + id.x] = s * 255.0 / 64.0; }
@compute @workgroup_size(8, 8) fn duz(@builtin(global_invocation_id) id: vec3u) { if (id.x >= b.x || id.y >= b.y) { return; } c[id.y * b.x + id.x] = textureLoad(t, id.xy, 0).x; }`;

export class Patlama {
  kare = 0; private readonly halka: GPUBuffer[]; private readonly u: GPUBuffer[]; private readonly en: GPUBuffer; /** ekran bloğu: [en, boy, ilk satır] */ readonly blok: [number, number, number]; private readonly dokular: { p: GPUComputePipeline; al(): GPUTexture; b: GPUBuffer; u: GPUBuffer; w: number; h: number }[] = [];
  private constructor(private readonly g: Gpu, private readonly p: GPUComputePipeline, readonly parca: Parca[], blok: [number, number, number]) { this.blok = blok; this.halka = parca.map((q) => g.tampon(48 * q.n)); this.u = parca.map(() => g.duzgun(32)); this.en = g.tampon(16 * parca.length * EN_KARE); }
  /** `ekran`: çizicinin sonucu, `ust`: ölçülen ilk satır (yakanın biraz üstü), `derin`: yön haritasının ham derisi (doku). */
  static async kur(g: Gpu, parca: Parca[], ekran: () => GPUTexture, ust: number, derin: () => GPUTexture): Promise<Patlama> {
    const m = await g.modul(DOKU, 'patlama doku'), [p, blok, duz] = await Promise.all([g.boru(WGSL, 'cs'), g.boru(m, 'blok'), g.boru(m, 'duz')]), E = ekran(), D = derin(), bs = Math.max(0, Math.min(E.height - 16, Math.round(ust))), w = Math.floor(E.width / 8), h = Math.floor((E.height - bs) / 8), bE = g.tampon(4 * w * h), bD = g.tampon(4 * D.width * D.height);
    const y = new Patlama(g, p, [...parca, { ad: 'derin', al: () => bD, n: D.width * D.height, adim: 1, uc: 1, kat: 1e5 }, { ad: 'ekran', al: () => bE, n: w * h, adim: 1, uc: 1, kat: 50 }], [w, h, bs]);
    y.dokular.push({ p: duz, al: derin, b: bD, u: g.duzgun(new Uint32Array([D.width, D.height, 0, 0])), w: D.width, h: D.height }, { p: blok, al: ekran, b: bE, u: g.duzgun(new Uint32Array([w, h, bs, 0])), w, h }); return y;
  }
  /** Karenin çizimi gönderildikten sonra. */
  olc(): void {
    if (this.kare >= EN_KARE) return; const { g } = this, e = g.d.createCommandEncoder(); for (const q of this.dokular) g.is(q.p, { 0: q.al(), 1: q.b, 2: q.u } as Record<number, Bag>, Math.ceil(q.w / 8), Math.ceil(q.h / 8), 1, e);
    this.parca.forEach((q, i) => { const v = new Uint32Array([q.n, q.adim, q.uc, this.kare, 4 * (this.kare * this.parca.length + i), 0, 0, 0]); new Float32Array(v.buffer)[5] = q.kat; g.d.queue.writeBuffer(this.u[i], 0, v); g.is(this.p, { 0: this.u[i], 1: q.al(), 2: this.halka[i], 3: this.en }, Math.ceil(q.n / 256), 1, 1, e); }); g.d.queue.submit([e.finish()]); this.kare++;
  }
  /** Parça → kare kare. E1 kare t−1'in, E2 kare t−1 ya da t−2'nin sıçraması: dizide patlayan karenin kendisine yazılır. */
  async oku(): Promise<Record<string, Kayit[]>> {
    const P = this.parca.length, v = new Uint32Array(await this.g.oku(this.en, 0, 16 * P * Math.max(1, this.kare))), o: Record<string, Kayit[]> = {}; this.parca.forEach((q, i) => {
      const al = (t: number, k: number): [number, number] => { const w = t < this.kare ? v[4 * (t * P + i) + k] : 0, x = w >>> 18; return [x === 16383 ? Infinity : +(x / (q.kat === 50 ? 50 : 100)).toFixed(2), w & 0x3ffff]; }; // kat: 0,01 mm ya da 0,02 basamak
      o[q.ad] = Array.from({ length: this.kare }, (_, t) => { const [E1, k1] = al(t + 1, 0), [E2, k2] = al(t + 1, 1), [ham, kh] = al(t, 2), [bs, kb] = al(t + 1, 3); return { E1, E2, ham, bs, k1, k2, kh, kb }; });
    }); return o;
  }
  /** Son karede görülen tek karelik sıçrama ya da basamak (bir önceki karenin). */ async anlik(ad: string): Promise<number> { const i = this.parca.findIndex((q) => q.ad === ad), v = new Uint32Array(await this.g.oku(this.en, 16 * ((this.kare - 1) * this.parca.length + i), 16)); return Math.max(v[0] >>> 18, v[3] >>> 18) / 100; }
  birak(): void { for (const b of [...this.halka, ...this.u, this.en, ...this.dokular.flatMap((q) => [q.b, q.u])]) b.destroy(); }
}

// --- araç kolu
/** Sahnenin burada kullanılan yüzü (`src/sayfa/sahne_isci.ts` Sahne). */
export interface Sahnem { g: Gpu; y: { kafa: Kafa; goz: { konumT: GPUBuffer }; govde: { govde: GPUBuffer }; giysi: { ic: Kaynaklar } }; c: { z: { k: Kaynaklar } }; dunyada(P: V3): V3; kol: { bakan(): Bakan }; kare(dt: number, ciz?: boolean): void; girdi(g: Girdi): void; okuma: Promise<void>; hal: { bas: number[]; basYer: number[] } | null; fizik: { denetim: Denetim; U: GPUBuffer; k: { ag: { n: number; X: ArrayLike<number>; kok: ArrayLike<number> } }; /** fiziğin çizim derisi, 58 uzayında */ konum: GPUBuffer } | null }
/** Tutuş: nokta, sağa ve yukarı mm, çekme ve tutma süresi (sn), sallama (mm), bırakınca bekleme (sn). `bak`: imleç şu yoldan geçer (−1…1), baş izler. `cevir`: kamera sürüklenir. */
export type Oyun = { nokta: string; dx: number; dy: number; cek: number; tut: number; salla?: number; bekle: number } | { bak: [number, number][]; sure: number } | { cevir: [number, number]; sure: number } | { /** [başlama sn, ad, tarif, çevik]: kimse dokunmaz, yüz mimik oynatır */ mimik: [number, string, unknown[], boolean?][]; sure: number };
const kalan: number[] = [], /** denetimin kaydı (`denetim.ts` KARE), kare kare */ kareler = new Map<number, number[]>(); const yum = (a: number, b: number, t: number): number => { const u = Math.min(1, Math.max(0, (t - a) / (b - a))); return u * u * (3 - 2 * u); };
let acik: { y: Patlama; asil: Sahnem['kare']; /** başın duruşu kare kare: açı (°), yer (mm) */ bas: number[][]; /** şu karelerin tamponları (inceleme) */ dok: Map<number, Record<string, GPUBuffer>> } | null = null;
let dokum: { esik: number; parca: string; /** en çok bu kadar sıçrama */ en: number; /** ne olursa olsun şu kareler */ an: number[]; ad: string[] } | null = null;
const sayi = (s: Sahnem) => ({ nd: s.y.kafa.konum.length / 3 - Number(s.y.giysi.ic.vekilNo && (s.y.giysi.ic.vekilNo as GPUBuffer).size / 4) });
export async function patlamaKolu(s: Sahnem, nokta: (ad: string) => { x: number; y: number; mm: number }, oran: number, is: string, v?: unknown): Promise<unknown> {
  const ic = s.y.giysi.ic, tek = async (): Promise<void> => {
    s.kare(1 / 60); await s.g.d.queue.onSubmittedWorkDone(); await s.okuma; if (!dokum || !acik) return; const { y, dok } = acik, t = y.kare - 1; // sıçrayan karenin (t−1) ve öncesinin kopyası kalır, ötekiler silinir
    if (dokum.an.includes(t)) kalan.push(t); if (dokum.en > 0 && (await y.anlik(dokum.parca)) > dokum.esik) { dokum.en--; kalan.push(t - 1); } for (const [k, o] of dok) if (k < t - 1 && !kalan.includes(k) && !kalan.includes(k + 1)) { for (const b of Object.values(o)) b.destroy(); dok.delete(k); }
  };
  if (is === 'ac') { // kareyi sarar: her çizimden sonra bir ölçüm
    if (acik) { s.kare = acik.asil; acik.y.birak(); } const nd = Math.floor(sayi(s).nd), b = s.kol.bakan(), q = s.dunyada([0, -0.172, 0.045]).map((v, a) => v - b.goz[a]), z = q.reduce((t, v, a) => t + v * b.ileri[a], 0), E = s.c.z.k.sonuc as GPUTexture, ust = ((1 - q.reduce((t, v, a) => t + v * b.ust[a], 0) / (z * b.tan)) / 2) * E.height; /* boynun dibi, yakanın ~12 mm üstü */
    const y = await Patlama.kur(s.g, [
      ...(s.fizik ? [{ ad: 'et', al: () => s.fizik!.U, n: s.fizik.k.ag.n, adim: 4, uc: 3 as const, kat: 1e5 }, { ad: 'cikti', al: () => s.fizik!.konum, n: nd, adim: 3, uc: 3 as const, kat: 1e5 }] : []),
      { ad: 'deri', al: () => s.y.goz.konumT, n: nd, adim: 3, uc: 3, kat: 1e5 }, { ad: 'govde', al: () => s.y.govde.govde, n: nd, adim: 3, uc: 3, kat: 1e5 },
      { ad: 'harita', al: () => ic.beden as GPUBuffer, n: NP * NT, adim: 4, uc: 1, kat: 1e5 }, { ad: 'kumas', al: () => ic.kum as GPUBuffer, n: A * R, adim: 4, uc: 3, kat: 1e5 }, { ad: 'ince', al: () => ic.ince as GPUBuffer, n: FS * satirlar(TISORT).s.length, adim: 8, uc: 3, kat: 1e5 },
    ], () => s.c.z.k.sonuc as GPUTexture, ust, () => ic.deriR as GPUTexture), asil = s.kare.bind(s); const bas: number[][] = []; const dok = new Map<number, Record<string, GPUBuffer>>(); acik = { y, asil: Object.getPrototypeOf(s).kare.bind(s), bas, dok }; s.kare = (dt, ciz = true) => { asil(dt, ciz); if (ciz) { y.olc(); { const d = s.fizik?.denetim, k = d?.kare, c = KARE.cene; bas.push([...s.hal!.bas, ...s.hal!.basYer, ...(k ? [(Math.atan2(k[c + 9], k[c + 10]) * 180) / Math.PI, k[KARE.bakis + 11], k[KARE.bakis + 3], k[KARE.tut + 31], d!.tut[0] ? (d!.tut[0].geri ? 2 : 1) : 0] : [0, 0, 0, 0, 0])]); } if (dokum) { const e = s.g.d.createCommandEncoder(), o: Record<string, GPUBuffer> = {}; for (const q of y.parca) if (dokum.ad.includes(q.ad)) { const b = q.al(); o[q.ad] = s.g.tampon(b.size); e.copyBufferToBuffer(b, 0, o[q.ad], 0, b.size); } s.g.d.queue.submit([e.finish()]); dok.set(y.kare - 1, o); if (s.fizik) kareler.set(y.kare - 1, Array.from(s.fizik.denetim.kare)); } } }; return y.parca.map((q) => [q.ad, q.n]);
  }
  if (is === 'oyna') { // → olaylar: [kare, ne]
    const olay: [number, string][] = [], an = (ne: string) => olay.push([acik?.y.kare ?? 0, ne]); let el: [number, number] = [0.5, -0.5];
    for (const o of v as Oyun[]) {
      if ('nokta' in o) {
        const c0 = el; let n = nokta(o.nokta); for (let i = 1; i <= 10; i++) { n = nokta(o.nokta); const w = yum(0, 9, i); el = [c0[0] + (n.x - c0[0]) * w, c0[1] + (n.y - c0[1]) * w]; s.girdi({ tur: 'oyna', x: el[0], y: el[1] }); await tek(); }
        an(`tut ${o.nokta}`); s.girdi({ tur: 'bas', x: n.x, y: n.y, dokunmatik: false }); for (let i = 0; i < Math.round((o.cek + o.tut) * 60); i++) { const t = i / 60, w = yum(0, o.cek, t), z = (o.salla ?? 0) * yum(o.cek, o.cek + 0.3, t) * Math.sin(8.5 * (t - o.cek)); el = [n.x + ((o.dx * w + 0.5 * z) * n.mm) / oran, n.y + (o.dy * w + z) * n.mm]; s.girdi({ tur: 'oyna', x: el[0], y: el[1] }); await tek(); }
        an(`bırak ${o.nokta}`); s.girdi({ tur: 'birak' }); for (let i = 0; i < Math.round(o.bekle * 60); i++) await tek();
      } else if ('mimik' in o) { const h = (s as unknown as { davranis: { c: { huy: { tarif(...v: unknown[]): void } } } }).davranis.c.huy; let j = 0; s.girdi({ tur: 'cik' }); for (let i = 0; i < Math.round(o.sure * 60); i++) { const m = o.mimik[j]; if (m && i / 60 >= m[0]) { an(m[1]); h.tarif(m[1], m[2], 5, m[3] ?? false); j++; } await tek(); }
      } else if ('bak' in o) { an('bak'); const m = o.bak.length - 1; for (let i = 0; i <= Math.round(o.sure * 60); i++) { const t = Math.min(m - 1e-6, (i / Math.round(o.sure * 60)) * m), k = Math.floor(t); el = [0, 1].map((a) => o.bak[k][a] + (o.bak[k + 1][a] - o.bak[k][a]) * (t - k)) as [number, number]; s.girdi({ tur: 'oyna', x: el[0], y: el[1] }); await tek(); } }
      else { an('çevir'); s.girdi({ tur: 'bas', x: -0.9, y: -0.9, dokunmatik: false, kamera: true }); const m = Math.round(o.sure * 60); for (let i = 0; i < m; i++) { s.girdi({ tur: 'surukle', dx: o.cevir[0] / m, dy: o.cevir[1] / m }); await tek(); } s.girdi({ tur: 'birak' }); for (let i = 0; i < 12; i++) await tek(); }
    } await s.g.bitti(0); return olay;
  }
  if (is === 'oku') { // parça → { dizi: [E1, E2, ham, basamak] kare kare, tepe: en büyük `n` sıçrama ve yeri }
    const D = await acik!.y.oku(), K = s.y.kafa, dur = new Float32Array(await s.g.oku(ic.dur as GPUBuffer)), mm = (a: ArrayLike<number>, i: number) => [0, 1, 2].map((c) => (1000 * a[i + c]).toFixed(0)).join('/'), yer = (ad: string, k: number): string => (ad === 'et' ? `${BOLGELER[K.bolge[s.fizik!.k.ag.kok[k]]]} ${mm(s.fizik!.k.ag.X, 3 * k)}` : ad === 'deri' || ad === 'govde' || ad === 'cikti' ? `${BOLGELER[K.bolge[k]]} ${mm(K.konum, 3 * k)}` : ad === 'kumas' ? `sütun ${k % A} satır ${Math.floor(k / A)} (${mm(dur, 4 * k)})` : ad === 'ince' ? `sütun ${(k % FS) / 4} sıra ${Math.floor(k / FS)}` : ad === 'ekran' ? `piksel ${8 * (k % acik!.y.blok[0])}, ${acik!.y.blok[2] + 8 * Math.floor(k / acik!.y.blok[0])}` : `yan ${(((k % NP) + 0.5) / NP * 360 - 180).toFixed(1)}° dik ${((Math.floor(k / NP) + 0.5) / NT * 180).toFixed(1)}°`);
    const B = acik!.bas, sic = B.map((m, i) => { const a = B[i - 1], b = B[i + 1]; if (!a || !b) return 0; const o = [0, 1, 2, 3, 4, 5].map((c) => (c < 3 ? 1.745 : 1)); /* 100 mm kolda 1° = 1,745 mm */ return Math.max(0, Math.hypot(...o.map((k, c) => k * (m[c] - (a[c] + b[c]) / 2))) - Math.hypot(...o.map((k, c) => (k * (a[c] - b[c])) / 2))); });
    return Object.fromEntries([['denetim', { ad: ['çene °', 'dudak mührü', 'sönüm', 'kurtarma', 'tutuş (1 elde, 2 süzülüyor)'], dizi: B.map((m) => m.slice(6)) }] as [string, unknown], ['bas', { dizi: sic.map((x) => [x, 0, 0, 0]), tepe: sic.map((E, kare) => ({ kare, E: +E.toFixed(2), E1: +E.toFixed(2), E2: 0, k: 0, yer: 'başın duruşu' })).sort((a, b) => b.E - a.E).slice(0, 3) }] as [string, unknown], ...Object.entries(D).map(([ad, l]) => [ad, { dizi: l.map((q) => [q.E1, q.E2, q.ham, q.bs]), tepe: l.map((q, kare) => ({ kare, E: Math.max(q.E1, q.E2), E1: q.E1, E2: q.E2, k: q.E1 >= q.E2 ? q.k1 : q.k2 })).sort((a, b) => b.E - a.E).slice(0, Number(v ?? 12)).map((q) => ({ ...q, yer: yer(ad, q.k) })), /** en büyük basamaklar */ yol: l.map((q, kare) => ({ kare, mm: q.bs, k: q.kb })).sort((a, b) => b.mm - a.mm).slice(0, 40).map((q) => ({ ...q, yer: yer(ad, q.k) })) }] as [string, unknown])]);
  }
  if (is === 'dok') { dokum = v as typeof dokum; kalan.length = 0; return null; } if (is === 'dokvar') return kalan.filter((k) => acik!.dok.has(k) && acik!.dok.has(k - 1)); /** Saklanan karenin bir tamponu, ham baytlar. */ if (is === 'dokoku') { const [kare, ad] = v as [number, string]; if (ad === 'kare') return Float32Array.from([-6, -5, -4, -3, -2, -1, 0, 1, 2, 3].flatMap((k) => kareler.get(kare + k) ?? new Array(KARE.boy).fill(0))).buffer; const b = ad === 'ucgen' ? ic.govdeU as GPUBuffer : ad === 'beden0' || ad === 'devam' || ad === 'dur' ? ic[ad] as GPUBuffer : acik!.dok.get(kare)?.[ad]; return b ? s.g.oku(b) : null; }
  if (is === 'kapat') { if (acik) { s.kare = acik.asil; acik.y.birak(); acik = null; } return null; }
  throw new Error(`patlama: ${is}`);
}
