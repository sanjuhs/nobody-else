/**
 * HAVA VE FÖN (alet parçası): `adim` jet yasasını başın kabuğuyla `havaH`ya yazar, `ekler` makineyi çizer, `duyu` huya söyler, deriye iki basınç lekesi verir.
 * Kapalıyken geçiş ve bellek yok: doku `ac()` ile gelir; fön gidince hava 2 sn'de durulur (belleğin ~10 MB'ı o an döner), saçın kalıntısı ~22 sn'de söner, sonra `etkin` düşer, `birak()` geri verir.
 * ÇOCUK (16 altı, pay `cocuk`): ağız 5 m/sn, en az 25 cm, okunan hız (girdap dahil) ≤ 5 m/sn, basınç dalgasının tepesi ≤ 15 Pa. Sınır burada, alet kolundan bağımsız.
 */
import type { Jet } from '../../person/hair/sway.ts';
import { Cizim, Hesap, type Kaynaklar, SAAT } from '../../cizici/boru.ts';
import type { Ek } from '../../cizici/cizici.ts';
import type { V3 } from '../../sozlesme/kafa.ts';
import type { AletKare, AracGirdi, Parca, ParcaKur } from '../tur.ts';
import { fonAg } from './ag.ts';
import { Kablo, KABLO, KABLO_WGSL } from './kablo.ts';
import ALAN from './alan.wgsl?raw';
import CIZ from './ciz.wgsl?raw';
import GOLGE from './golge.wgsl?raw';
import { fonDeri, ic, JET, jetHiz, TEPE } from './jet.ts';
import { fonLeke, LEKE } from './leke.ts';

/** Baş uzayındaki kutu: köken, boy (m), hücre. */ export const KUTU = { kok: [-0.2, -0.26, -0.18] as V3, boy: [0.4, 0.5, 0.4] as V3, n: [64, 80, 64] as V3 } as const;
/** Saçın hatırladığı yel (hava.wgsl `havaKalinti`): `havaH`nin sonundaki katmanlar, hücre; 0,6 sn'de dolar, w(t) = 1,031·e^(−t/6,2) − 0,031: 8 sn'de 0,25, 21,7 sn'de 0. */ const KALINTI = { kat: 7, n: 32 * 32 * 24, dol: 0.6, tau: 6.2, dus: 0.005 } as const;
/** Süzgeç, sn. */ const TAU = 0.12; /** Erişkinde makine kolun tuttuğundan bu kadar yakın durur: 22 → 15 cm (kol.ts nişanın, uzaklığı burada kısalır). */ const YAKIN = 0.32; export const yaklas = (uzak: number, cocuk: number): number => YAKIN * (1 - cocuk) * Math.min(uzak, 0.4);
/** Okuyan girdabı en çok 1,40 katına çıkarır. */ const GIRDAP = 1.4;
const kis = (x: number, a = 0, b = 1): number => Math.min(b, Math.max(a, x)), yum = (a: number, b: number, x: number): number => { const t = kis((x - a) / (b - a)); return t * t * (3 - 2 * t); }, kar = (a: number, b: number, t: number): number => a + (b - a) * t;
const top = (a: V3, b: V3, t = 1): V3 => [a[0] + t * b[0], a[1] + t * b[1], a[2] + t * b[2]], bir = (a: V3): V3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, capraz = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const uygula = (M: number[][], v: V3): V3 => M.map((r) => ic(r, v)) as V3, geri = (M: number[][], v: V3): V3 => [0, 1, 2].map((c) => M[0][c] * v[0] + M[1][c] * v[1] + M[2][c] * v[2]) as V3;
/** Saçın örneklendiği yerler (baş uzayı): tepe, alın üstü, iki yan, arka; normalleri merkezden. */ const SACLI: V3[] = [[0, 0.115, 0.02], [0, 0.09, 0.075], [0.075, 0.05, 0.01], [-0.075, 0.05, 0.01], [0, 0.05, -0.09]];
/** Yaşa göre sınırlar. */ export const fonSinir = (cocuk: number): { u0: number; enAz: number; tavan: number; pa: number } => ({ u0: kar(JET.U0, JET.cocukU0, cocuk), enAz: kar(0.1, JET.cocukUzak, cocuk), tavan: kar(JET.U0, JET.cocukU0 / GIRDAP, cocuk), pa: kar(TEPE, JET.cocukPa / 1.8, cocuk) });

const kur: ParcaKur = async (o) => {
  const { g, k } = o, [bas, ...parcalar] = ALAN.split(/^\/\/=== /m).map((s) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '')), hat: Record<string, Hesap> = {}, cizimler: Cizim[] = [];
  const derinlik = (depthWriteEnabled: boolean): GPUDepthStencilState => ({ format: 'depth32float', depthCompare: 'greater', depthWriteEnabled }), hedef: GPUTextureFormat[] = ['rgba16float', 'rg16float'], kod = o.TEMEL + KABLO_WGSL + CIZ;
  await Promise.all([...parcalar.map(async (s) => { const i = s.indexOf('\n'), ad = s.slice(0, i).trim(); hat[ad] = await Hesap.kur(g, `hava ${ad}`, bas + s.slice(i), {}, ad); }),
    Cizim.kur(g, 'fon', kod, { hedef, derinlik: derinlik(true) }, { KENAR: 'false' }).then((c) => { cizimler[0] = c; }),
    Cizim.kur(g, 'fonGolge', o.TEMEL + GOLGE, { hedef: [], fs: null, derinlik: { format: 'depth16unorm', depthCompare: 'less', depthWriteEnabled: true } }).then((c) => { cizimler[2] = c; }),
    Cizim.kur(g, 'fonKenar', kod, { hedef, vs: 'kenarVs', derinlik: derinlik(false), karisim: { color: { srcFactor: 'src-alpha', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'zero', dstFactor: 'one' } } }, { KENAR: 'true' }).then((c) => { cizimler[1] = c; })]);
  const G = o.kafa.goz, GOZ = [G.L, G.R].map((q) => top(q.merkez, [0, 0, q.yaricap])), havaU = new Float32Array(24), jetF = new Float32Array(20), jetI = new Uint32Array(jetF.buffer), fonF = new Float32Array(52), kablo = new Kablo();
  let yakin = -1, lekem = false; let R: { K: Kaynaklar; dok: GPUTexture[]; tam: GPUBuffer[]; /** yalnız hava eserken: kabuk, birikim (~10 MB); fön bırakılınca 2 sn'de geri verilir, saçın kalıntısı onlarsız söner */ agir: [GPUTexture, GPUBuffer, GPUBuffer] | null; ucgenN: number; vekilN: number; kenarN: number; mb: number } | null = null, etkin = false, sakin = 0, iz = 0, kare = 0, motor = 0, saat = 0, faz = 0, girdi: AracGirdi | null = null, gorunur = false, ilkCizim = true;

  const ek: Ek = { sirasi: 'ust', ad: 'fon', oynuyor: () => etkin, eser: () => etkin && (motor > 0 || sakin < 0.8), ciz(e, h, S, kaynak) {
    if (!R || !gorunur) return; const kay: Kaynaklar = { ...kaynak, fonU: R.K.fonU, fonD: R.K.fonD, fonK: R.K.fonK, S }, p = e.beginRenderPass({ label: 'fön', ...SAAT.yer('fön'), colorAttachments: [h.renk, h.hareket].map((view) => ({ view, loadOp: 'load' as const, storeOp: 'store' as const })), depthStencilAttachment: { view: h.derinlik, depthLoadOp: 'load', depthStoreOp: 'store' } });
    cizimler[0].kullan(p, kay); p.setIndexBuffer(R.K.fonU3 as GPUBuffer, 'uint32'); p.drawIndexed(R.ucgenN); cizimler[1].kullan(p, kay); p.draw(6, R.kenarN); p.end();
  } };

  /** Makinenin duruşu (dünya): z üfleme yönü, sap aşağı ve dışa; `elde` 0'a giderken yana aşağı çekilir. */
  const durus = (agiz: V3, yon: V3, elde: number, dt: number): void => {
    const z = yon, dis = Math.sign(agiz[0]) || 1, asagi = top([0.32 * dis, -1, 0], z, -ic([0.32 * dis, -1, 0], z)), y = bir(asagi).map((v) => -v) as V3, x = capraz(y, z), c = 1 - yum(0, 1, elde), T = top(agiz, [0.30 * dis, -0.34, 0.06], c); fonF.copyWithin(16, 0, 16); fonF.set([...x, 0, ...y, 0, ...z, 0, ...T, 1], 0);
    { const a = KABLO.a; kablo.adim([0, 1, 2].map((e) => T[e] + a[0] * x[e] + a[1] * y[e] + a[2] * z[e]) as V3, dis, dt, ilkCizim); fonF.copyWithin(44, 36, 44); fonF.set([...kablo.p[0], 0, ...kablo.p[1], 0], 36); } if (ilkCizim) { fonF.copyWithin(16, 0, 16); fonF.copyWithin(44, 36, 44); ilkCizim = false; }
  };

  const agirMb = (N: number): number => N * (24 + 4 * (1 + 1 / 8 + 1 / 64)) / 1e6, agirAc = (): void => {
    if (!R || R.agir) return; const D = GPUTextureUsage, H = KUTU.n, N = H[0] * H[1] * H[2], dep = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC, kati = g.doku([...H], 'rgba8snorm', { usage: D.TEXTURE_BINDING | D.STORAGE_BINDING, mipLevelCount: 3, label: 'hava kabuk' }), say = g.tampon(16 * N, dep, 'hava saç'), onceki = g.tampon(8 * N, dep, 'hava önceki');
    Object.assign(R.K, { say, onceki, kati }); for (let i = 0; i < 3; i++) R.K[`kati${i}`] = kati.createView({ baseMipLevel: i, mipLevelCount: 1 }); R.agir = [kati, say, onceki]; R.mb += agirMb(N); kare = 0;
  }, agirBirak = (): void => { const a = R?.agir; if (!R || !a) return; R.agir = null; R.mb -= agirMb(KUTU.n[0] * KUTU.n[1] * KUTU.n[2]); for (const ad of ['say', 'kati', 'kati0', 'kati1', 'kati2']) delete R.K[ad]; R.K.onceki = R.K.durgun; /* `kalinti` okur: hava durdu, hep 0 */ void g.d.queue.onSubmittedWorkDone().then(() => { for (const t of a) t.destroy(); }); };

  const parca: Parca & { readonly jet: Jet | null; golgeEk(p: GPURenderPassEncoder, i: number, karo: unknown): void } = {
    ad: 'hava', tepeMs: 1.5, /** for her hair (src/person/hair/sway.ts) */ get jet() { const U0 = jetF[3]; return etkin && U0 > 0.3 ? { at: jetF.subarray(0, 3), dir: jetF.subarray(4, 7), speed: (P: V3) => jetHiz(U0, [jetF[0], jetF[1], jetF[2]], [jetF[4], jetF[5], jetF[6]], P) } : null; }, ekler: [{ ek, sira: 'ust' }], get etkin() { return etkin; },
    async ac() {
      if (R) { agirAc(); etkin = true; sakin = 0; return; } const D = GPUTextureUsage, H = KUTU.n, N = H[0] * H[1] * H[2], kul = D.TEXTURE_BINDING | D.STORAGE_BINDING, A = fonAg();
      const havaH = g.doku([H[0], H[1], H[2] + KALINTI.kat], 'rgba16float', { usage: kul | D.COPY_SRC, label: 'havaH' }), dep = GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC, U = GPUBufferUsage;
      const kalan = g.tampon(8 * KALINTI.n, dep, 'hava kalıntı'), durgun = g.tampon(64, dep, 'hava durgun'), fonD = g.tampon(A.kose, U.STORAGE | U.COPY_DST), fonK = g.tampon(A.kenar, U.STORAGE | U.COPY_DST), fonU3 = g.tampon(A.ucgen, U.INDEX | U.COPY_DST), fonV = g.tampon(A.vekil.kose, U.STORAGE | U.COPY_DST), fonV3 = g.tampon(A.vekil.ucgen, U.INDEX | U.COPY_DST), u = g.duzgun(96), J = g.duzgun(80), fonU = g.duzgun(208);
      R = { K: { havaU: u, J, fonU, fonD, fonK, fonU3, fonV, fonV3, kalan, durgun, yazH: havaH, orn: g.d.createSampler({ magFilter: 'linear', minFilter: 'linear', mipmapFilter: 'linear' }) }, dok: [havaH], agir: null, tam: [kalan, durgun, fonD, fonK, fonU3, fonV, fonV3, u, J, fonU], ucgenN: A.ucgen.length, vekilN: A.vekil.ucgen.length, kenarN: A.kenar.length / 4, mb: 0 };
      R.mb = (8 * KALINTI.kat * H[0] * H[1] + N * 8 + R.tam.reduce((t, b) => t + b.size, 0)) / 1e6; agirAc(); etkin = true; sakin = iz = kare = motor = 0; ilkCizim = true; o.paylas('havaU', u); o.paylas('havaH', havaH);
    },
    adim(q: AletKare) {
      girdi = null; if (!R) return; const { K } = R, kol = q.kol?.ad === 'fon' && q.kol.elde > 0 ? q.kol : null, dt = kis(q.dt, 0, 0.1), sin = fonSinir(q.cocuk); motor = kis(motor + kis((kol ? yum(0, 0.45, kol.guc) * yum(0.3, 0.9, kol.elde) : 0) - motor, -dt / 0.35, dt / 0.12)); /* tam güç ~0,2 sn'de */ if (!kol) { yakin = -1; ilkCizim = true; } if (kol || motor > 0) { sakin = 0; agirAc(); } else sakin += dt; if (sakin > 2 && iz <= 0) { etkin = gorunur = false; g.d.queue.writeBuffer(K.havaU as GPUBuffer, 76, new Float32Array(1)); /* acik 0: saç yaması eski hâline */ return; } etkin = true; gorunur = !!kol;
      const M = q.bas.M, T = q.bas.T, icine = (P: V3): V3 => geri(M, top(P, T, -1)); let U0 = 0;
      if (kol) {
        const yon = bir(kol.yon); let agiz = kol.agiz, vur = q.vur(agiz, yon); /* yüze uzaklık: ışın boşa giderse başın küresi */ const kure = Math.hypot(...icine(agiz)) - 0.115, uzak = Math.min(vur ? Math.hypot(...top(vur, agiz, -1)) : Infinity, Math.max(0, kure)); { /* yaklaşma payı yavaş izler: ışın burundan yanağa düşünce makine sıçramaz */ const h = yaklas(uzak, q.cocuk); yakin = yakin < 0 ? h : yakin + (h - yakin) * (1 - Math.exp(-dt / 0.12)); const kay = Math.min(yakin, uzak - sin.enAz); /* eksi: çok yakınsa geri */ agiz = top(agiz, yon, kay); jetF[19] = vur ? Math.max(0.01, uzak - kay) : 0; }
        durus(agiz, yon, kol.elde, dt); U0 = sin.u0 * motor; const a = icine(agiz), d = geri(M, yon); jetF.set([...a, U0, ...d], 0);
        // Huyun duyduğu: jet yasası × yüzün o yanı rüzgâra bakıyor mu.
        const hiz = (P: V3, n: V3): number => Math.min(sin.tavan, jetHiz(U0, a, d, P)) * yum(-0.35, 0.25, -ic(n, d)), goz = GOZ.map((P) => hiz(P, [Math.sign(P[0]) * 0.3, 0, 0.95])) as [number, number], sac = Math.max(...SACLI.map((P) => hiz(P, bir(top(P, [0, 0.02, 0], -1))))), yz = Math.max(...goz, hiz([0, -0.03, 0.09], [0, 0, 1]));
        if (yz > 0.05 || sac > 0.05) girdi = { fon: { yon, siddet: kis(yz / 12), goz: [kis(goz[0] / 12), kis(goz[1] / 12)], sac: kis(sac / 12) } };
        // Deri: vurduğu yerde çukur, oradan kulağa, çeneye, ağza koşan dalga; gerdan ve dudak ayrıca titrer (leke.ts). Basınç, yön ve sıklık gezinir.
        if (q.fizik && vur && U0 > 0.3) {
          faz += dt; const P0 = icine(vur), D = fonDeri(q.yas), hz = Math.min(0.28 * q.fps, 9.5), /* yakın tutulunca (≤ 24 cm) yanak dalgalanır, 36 cm'de yalnız ürperir */ yanas = q.cocuk > 0 ? 1 : 0.14 + 0.86 * yum(0.36, 0.24, yakin / YAKIN), merkez: V3 = [0, 0, 0], yuzey = (P: V3): V3 | null => { /* noktanın dışından başın eksenine ışın */ const n = bir(top([P[0], 0.2 * P[1], P[2] + 0.015], merkez, -1)), h = q.vur(top(uygula(M, top(P, n, 0.05)), T), uygula(M, n.map((v) => -v) as V3)); if (!h) return null; const Q = icine(h); return Math.hypot(...top(Q, P, -1)) < 0.05 ? Q : null; };
          const u = Math.min(sin.tavan, jetHiz(U0, a, d, P0)), pa = Math.min(sin.pa, 0.5 * JET.RO * u * u) * kar((yanas * D.pa) / TEPE, 1, q.cocuk), su2 = q.fizik.denetim?.leke[2] /* sınamada yok */, bosta = !su2 || lekem; lekem = false;
          for (const l of fonLeke(P0, d, yuzey, pa, faz, hz)) { if (l.no === 2 && !bosta) continue; /* üçüncü yer suyun da: o basarken karışılmaz */ if (l.no === 2) lekem = true; q.fizik.basinc(l.P, l.yon, l.R, Math.min(l.pa, kar(2000, sin.pa, q.cocuk)), { no: l.no, dalga: kar(l.dalga, Math.min(l.dalga, 0.8), q.cocuk), hz: Math.min(l.hz, 14), akis: l.akis, sure: 0.1, sirt: l.no || q.cocuk > 0 ? 0 : yanas * Math.min(1, u / 20) ** 2 * kar(LEKE.sirt[0], LEKE.sirt[1], kis((q.yas - 24) / 66)) }); }
        }
      } else jetF[3] = 0;
      jetF[3] = U0; jetF[7] = Math.exp(-dt / TAU); jetF.set(KUTU.kok, 8); jetF[11] = sin.tavan; jetF.set(KUTU.boy, 12); jetI[15] = o.aralik.deri / 3; const son = Math.exp(-dt / KALINTI.tau), dus = KALINTI.dus * KALINTI.tau * (1 - son); jetF.set([1 - Math.exp(-dt / KALINTI.dol), son, dus], 16); iz = U0 > 0.3 ? 1 : Math.max(0, iz * son - dus); g.d.queue.writeBuffer(K.J as GPUBuffer, 0, jetF); fonF[32] = 0.6 * motor * (1 - q.cocuk); g.d.queue.writeBuffer(K.fonU as GPUBuffer, 0, fonF);
      saat = (saat + dt * Math.min(1, (0.28 * q.fps) / 14)) % 512; const t = geri(M, T).map((v) => -v); havaU.set([M[0][0], M[0][1], M[0][2], 0, M[1][0], M[1][1], M[1][2], 0, M[2][0], M[2][1], M[2][2], 0, ...t, 1, ...KUTU.kok, 1, ...KUTU.boy, saat]); g.d.queue.writeBuffer(K.havaU as GPUBuffer, 0, havaU);
      const [x, y, z] = KUTU.n.map((v) => v / 4); if (kare++ % 4 === 0 && kol) { hat.kabuk.is(q.e, { ...K, konum: q.konum, ucgen: k.ucgen }, Math.max(1, jetI[15] / 64)); hat.topla.is(q.e, { ...K, yazK: K.kati0 }, x, y, z); for (const i of [1, 2]) hat.yarila.is(q.e, { ...K, kati: K[`kati${i - 1}`], yazK: K[`kati${i}`] }, x >> i, y >> i, z >> i); }
      if (sakin <= 2 && R.agir) hat.alan.is(q.e, K, x, y, z); else agirBirak(); hat.kalinti.is(q.e, K, 8, 8, 6);
    },
    duyu: () => girdi,
    /** Işık atlası: `i` görünüm, viewport kurulu (Cizici.golgeEk). */ golgeEk(p, i) { if (!R || !gorunur) return; if (i === 0) { cizimler[2].kullan(p, { ...o.k, fonU: R.K.fonU, fonV: R.K.fonV }); p.setIndexBuffer(R.K.fonV3 as GPUBuffer, 'uint32'); } p.drawIndexed(R.vekilN, 1, 0, 0, i); },
    birak() { etkin = gorunur = false; girdi = null; const r = R; if (!r) return; agirBirak(); R = null; o.paylas('havaU', null); o.paylas('havaH', null); void g.d.queue.onSubmittedWorkDone().then(() => { for (const t of r.dok) t.destroy(); for (const b of r.tam) b.destroy(); }); },
    mb: () => R?.mb ?? 0,
  };
  return parca;
};
export default kur;
