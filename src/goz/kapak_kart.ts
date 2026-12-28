/**
 * KAPAK GEÇİŞLERİ (kart): `kapak.wgsl` parçalarını sürer; geri okuma yok. Kare başına işlemci yalnız iki gözün `Hal` kaydını (160 bayt) yazar.
 *   const k = await KapakKart.kur(g, kafa, dinlenme);  k.hal(hal, yuk);  k.is(e, { gyL, gyR }, girdi?, gerinimH?)
 * Çıktı: `k.konum` (f32×3, `kafa.konum` sırası, m), `k.gerinimH` (UV 512²), `k.ag` (sıvı, raf, pınar: göz.ts köşe düzeni), GzVeri'nin eğri tablosu.
 */
import { Cizim, Hesap, type Kaynaklar, SAAT } from '../cizici/boru.ts';
import type { Gpu } from '../ortak/gpu.ts';
import type { Kafa } from '../sozlesme/kafa.ts';
import type { AgT } from './goz.ts';
import { EGRI_N, PINAR_YER, pinarBicim } from './kapak.ts';
import { geriMm, KAPALI, KAYIT, KIRP_CEVRE, kapakTablo, type KapakTablo, type Kurgu, kurguAl, kurguVer, SUTUN, YANLAR, type KapakHal, type Yan } from './kapak_oynat.ts';
import { YUZEY_TABLO } from './olcu.ts';
import KOD from './kapak.wgsl?raw';

/** Göz başına ağ: [nu, nv, ilk köşe]; kapak.wgsl `ag` ile aynı sıra. */ const IZ = { sivi: [[2 * EGRI_N, 7, 0]], raf: [[2 * EGRI_N, 10, 1344]], pinar: [[80, 48, 3264], [28, 28, 7104]] } as const, TOP = 7888, HN = 512;
const parca = (ad: string): string => { const p = KOD.split(/^\/\/#/m), q = p.find((s) => s.startsWith(ad)); if (!q) throw new Error(`kapak.wgsl: ${ad}`); return p[0] + q.slice(q.indexOf('\n')); };
/** Gölcüğün genişlik payı (1 = 6,8 mm), iç köşenin yerinden. */ const pinarEn = (K: Kafa, y: Yan): number => { const v = 3 * K.egri[`kapak_ust_on_${y}`][0]; return Math.min(1.1, Math.max(0.6, (-10.5 - 1000 * (K.konum[v] - K.goz[y].merkez[0]) * (y === 'L' ? 1 : -1)) / 6.8)); };
/** Kayıtların kopyası, köşe numaraları yerinde. */ const kayitli = (t: KapakTablo): Float32Array<ArrayBuffer> => { const o = t.kay.slice(), u = new Uint32Array(o.buffer); for (let i = 0; i < t.no.length; i++) u[KAYIT * i + 23] = t.no[i]; return o; };
export class KapakKart {
  readonly konum: GPUBuffer; readonly gerinimH: GPUTexture; ag!: Record<Yan, Record<'sivi' | 'raf' | 'pinar', AgT>>;
  private k: Kaynaklar = {}; private h: Record<string, Hesap> = {}; private c!: Cizim; private n = 0; private ng = 0; private halT: GPUBuffer; private agO: GPUBuffer; private v = new Float32Array(40); private ilk = true; private en = [1, 1]; private mz = [0, 0];
  private readonly g: Gpu; private readonly kafa: Kafa;
  private constructor(g: Gpu, kafa: Kafa) {
    this.g = g; this.kafa = kafa; const DEPO = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC, KOSE = DEPO | GPUBufferUsage.VERTEX, k = this.k; this.konum = k.konumY = k.konum = g.tampon(kafa.konum.byteLength, KOSE); k.hal = this.halT = g.duzgun(160); k.yuzT = g.tampon(YUZEY_TABLO);
    k.kenarY = k.kenarD = g.tampon(16 * 8 * SUTUN); k.egriY = k.egriT = g.tampon(16 * (12 * EGRI_N + 2)); { const B = YANLAR.map((y, i) => pinarBicim(this.en[i] = pinarEn(kafa, y))), t = new Float32Array(2 * B[0].length); B.forEach((q, i) => t.set(q, i * q.length)); k.pinarT = g.tampon(t); } k.agP = g.tampon(12 * 2 * TOP, KOSE); k.agN = g.tampon(12 * 2 * TOP, KOSE); k.agE = g.tampon(16 * 2 * TOP, KOSE); this.agO = g.tampon(12 * 2 * TOP, KOSE); k.uvT = g.sabit(kafa.uv);
    this.gerinimH = g.doku([HN, HN], 'rgba16float', { usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT | GPUTextureUsage.COPY_SRC | GPUTextureUsage.COPY_DST });
    k.zincir = g.tampon(Uint32Array.from(YANLAR.flatMap((y) => ['ust_on', 'ust_arka', 'alt_on', 'alt_arka', 'dis0', 'dis1'].flatMap((a) => (a.startsWith('dis') ? Array(SUTUN).fill(0) : [...kafa.egri[`kapak_${a}_${y}`]])))));
    // Üçgen numaraları: üç parça, iki göz (sağda sarım ters).
    const uc: number[] = [], ag = {} as Record<Yan, Record<string, AgT>>; YANLAR.forEach((yan, s) => { ag[yan] = {}; for (const [ad, l] of Object.entries(IZ)) { const bas = uc.length; for (const [nu, nv, o] of l) for (let j = 0; j + 1 < nv; j++) for (let i = 0; i + 1 < nu; i++) { const a = s * TOP + o + j * nu + i, b = a + 1, c = a + nu, e = b + nu; uc.push(...(s ? [a, b, c, b, e, c] : [a, c, b, b, c, e])); } ag[yan][ad] = { p: k.agP as GPUBuffer, n: k.agN as GPUBuffer, e: k.agE as GPUBuffer, o: this.agO, u: null as unknown as GPUBuffer, bas, say: uc.length - bas }; } });
    const u = g.tampon(Uint32Array.from(uc), GPUBufferUsage.INDEX | GPUBufferUsage.COPY_DST); for (const y of YANLAR) for (const a of Object.values(ag[y])) a.u = u; this.ag = ag as KapakKart['ag'];
  }
  static async kur(g: Gpu, kafa: Kafa, dinlenme: Float32Array, kurgu?: Promise<Record<Yan, Kurgu>>): Promise<KapakKart> {
    const z = new KapakKart(g, kafa); if (!kurgu) z.bicim(dinlenme); const [, PY, PZ, SI, RI] = PINAR_YER, sabit = { PINAR_Y: PY, PINAR_Z: PZ, SIVI_IC: SI, RAF_IC: RI };
    await Promise.all([kurgu?.then((k) => { kurguVer(dinlenme, k); z.bicim(dinlenme); }), ...['kolon', 'kayma', 'egri', 'paket', 'ag'].map(async (a) => { z.h[a] = await Hesap.kur(g, `kapak ${a}`, parca(a), sabit); }), (async () => { z.c = await Cizim.kur(g, 'kapak gerinim', parca('gerinim'), { hedef: ['rgba16float'], karisim: { color: { srcFactor: 'one', dstFactor: 'zero', operation: 'add' }, alpha: { srcFactor: 'zero', dstFactor: 'one', operation: 'add' } } }); })()]); return z;
  }
  /** Dinlenme biçimi değişti (yaş, kişi): kayıtlar ve tablolar yeniden (işlemcide ~50 ms, kare dışında). */
  bicim(dinlenme: Float32Array): void {
    const { g, k } = this, K = kurguAl({ ...this.kafa, konum: dinlenme }), ana = this.ana = kapakTablo(K), nk = ana.no.length, T = ana.kenar, kay = kayitli(ana);
    YANLAR.forEach((y, s) => { const q = K[y]; this.v.set([0, 0, 0, q.yon, ...q.C, 0], 20 * s + 8); this.mz[s] = q.C[2]; }); this.C = YANLAR.map((y) => [...K[y].C]);
    const yaz = (ad: string, v: Float32Array | Uint32Array): void => { const b = k[ad] as GPUBuffer | undefined; if (b && b.size === v.byteLength) g.d.queue.writeBuffer(b, 0, v as Float32Array<ArrayBuffer>); else k[ad] = g.tampon(v as Float32Array<ArrayBuffer>); };
    yaz('kapakT', kay); yaz('kenarT', T); yaz('dinlen', dinlenme); this.dinlen58 = k.dinlen as GPUBuffer; yaz('capaT', Uint32Array.from(YANLAR.flatMap((y) => [...K[y].capa[0], ...K[y].capa[1]]))); YANLAR.forEach((y, s) => K[y].dis.forEach((d, a) => g.d.queue.writeBuffer(k.zincir as GPUBuffer, 4 * SUTUN * (6 * s + 4 + a), d as Uint32Array<ArrayBuffer>)));
    const deg = new Uint8Array(dinlenme.length / 3); for (const y of YANLAR) for (const v of K[y].kopya) deg[v] = 1; const uc: number[] = []; for (let f = 0; f < this.kafa.ucgen.length; f += 3) { const [a, b, c] = this.kafa.ucgen.subarray(f, f + 3); if (deg[a] && deg[b] && deg[c]) uc.push(a, b, c); } this.ng = uc.length; yaz('gerU', Uint32Array.from(uc)); this.n = nk; this.ilk = true;
  }
  /** Sürüklerken yeniden kurulmasın: 58'in kayıtları, çalışma dizileri ve farkların yalnız dolu yerleri. */ private asilT: { ana: KapakTablo; kay: Float32Array<ArrayBuffer>; kenar: Float32Array<ArrayBuffer>; o: Record<'kay' | 'kenar', Float32Array<ArrayBuffer>> } | null = null; private readonly dolu = new WeakMap<object, [Uint32Array, Float32Array]>();
  private ana!: KapakTablo; private C: number[][] = []; private dinlen58!: GPUBuffer;
  get kenar(): Float32Array { return this.ana.kenar; }
  /** Yaş karışımı (`src/yas`): kayıtlar = 58 + Σ w · fark, işlemcide ~1 ms; `goz`: merkezlerin kayması, m; `dinlen`: o yaşın dinlenme tamponu. `w` boşsa 58'e döner. */
  yasKat(w: readonly number[], fark: readonly KapakTablo[], goz: readonly (readonly number[])[], dinlen: GPUBuffer | null): void {
    const { k, g, ana } = this; if (this.asilT?.ana !== ana) this.asilT = { ana, kay: kayitli(ana), kenar: ana.kenar.slice(), o: { kay: ana.kay.slice(), kenar: ana.kenar.slice() } }; const A = this.asilT;
    const kat = (ad: 'kay' | 'kenar'): Float32Array<ArrayBuffer> => { const o = A.o[ad]; o.set(A[ad]); fark.forEach((f, j) => { const c = w[j], x = f[ad]; if (!c) return; let q = this.dolu.get(x); if (!q) { let m = 0; for (let i = 0; i < x.length; i++) if (x[i]) m++; const no = new Uint32Array(m), d = new Float32Array(m); m = 0; for (let i = 0; i < x.length; i++) if (x[i]) { no[m] = i; d[m++] = x[i]; } this.dolu.set(x, q = [no, d]); } const [no, d] = q; for (let i = 0; i < no.length; i++) o[no[i]] += c * d[i]; }); return o; };
    g.d.queue.writeBuffer(k.kapakT as GPUBuffer, 0, kat('kay')); g.d.queue.writeBuffer(k.kenarT as GPUBuffer, 0, kat('kenar')); this.C.forEach((c, s) => { this.v.set(c.map((v, a) => v + goz[s][a]), 20 * s + 12); this.mz[s] = c[2] + goz[s][2]; }); k.dinlen = dinlen ?? this.dinlen58;
  }
  private readonly altYay = [0, 0];
  /** Bu karenin kapak hâli. `yuk`: sıvı şeridinin yüksekliği, mm. */
  hal(h: Record<Yan, KapakHal>, yuk: number): void { const { v } = this; YANLAR.forEach((y, s) => { const q = h[y], o = 20 * s, yon = v[o + 11], z = q.don[2]; v.set([q.ust / KAPALI, q.alt / 12.6, (q.altYan ?? 0) / 12, yuk, (q.kisma ?? 0) + KIRP_CEVRE * (q.kirp ?? 0), q.kas ?? 0, PINAR_YER[0] * this.en[s], 0, z[0] * yon, z[1], z[2]], o); v[o + 15] = geriMm(q); v[o + 14] = this.mz[s] - 1e-3 * v[o + 15]; v[o + 16] = q.pinar ?? 0; v[o + 17] = (q.dudak ?? 0) / 12.6; v[o + 18] = q.disKose ?? 0; v[o + 19] = (q.altDudak ?? 0) / 12.6; this.altYay[s] = q.altYay || ((q.altGul ?? 0) > 1e-4 /* daha küçüğü 1'e yuvarlanır, 8'in tam payı gibi okunurdu */ ? 1 + q.altGul! : 0); }); }
  /** Bir karenin geçişleri. `girdi`: fiziğin konum tamponu (yoksa dinlenme). `gerinimH` verilirse göz çevresi onun üstüne yazılır (basınç kanalı kalır); `null`: yazma. */
  is(e: GPUCommandEncoder, gy: { L: GPUBuffer; R: GPUBuffer }, girdi?: GPUBuffer, gerinimH?: GPUTexture | null): void {
    const { k, h, v, g } = this; v[7] = girdi ? 1 + this.altYay[0] : 0; v[27] = girdi ? 1 + this.altYay[1] : 0; g.d.queue.writeBuffer(this.halT, 0, v); const kay: Kaynaklar = { ...k, girdi: girdi ?? k.dinlen, gyL: gy.L, gyR: gy.R };
    e.copyBufferToBuffer((girdi ?? k.dinlen) as GPUBuffer, 0, this.konum, 0, Math.min(this.konum.size, (girdi ?? (k.dinlen as GPUBuffer)).size)); if (!this.ilk) this.eskit(e);
    h.kolon.is(e, kay, 2 * SUTUN / 64); h.kayma.is(e, kay, this.n / 64); h.egri.is(e, kay, 12); h.paket.is(e, kay, 1, 2); h.ag.is(e, kay, 2 * TOP / 64); if (this.ilk) { this.eskit(e); this.ilk = false; }
    if (gerinimH === null) return; const p = e.beginRenderPass({ label: 'kapak gerinim', ...SAAT.yer('kapak gerinim'), colorAttachments: [{ view: (gerinimH ?? this.gerinimH).createView(), loadOp: gerinimH ? 'load' : 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }] }); this.c.kullan(p, kay); p.draw(this.ng); p.end();
  }
  /** Önceki karenin ağ yeri = şimdiki (hareket vektörü). */ eskit(e: GPUCommandEncoder): void { e.copyBufferToBuffer(this.k.agP as GPUBuffer, 0, this.agO, 0, this.agO.size); }
}
