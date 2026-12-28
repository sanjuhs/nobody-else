/**
 * FENER PARÇASI: ışık kaydı (`fenerU`), gölge haritası (`fenerG`), gözün dördüncü ışığı, göze gelen lüks.
 * Kolun (`AletHal`) yeri ve yönü olduğu gibi alınır; yanma burada yumuşar: 150 ms, iki geçiş arası en az 0,5 sn (ışığa duyarlılık).
 * Kare: `adim` (kayıt, lüks) → çizici köşeleri yazar → `golge` (harita: o an `k.kose` tazedir) → opak geçişte gözün kancası (`goz/ek.ts` `sonra`).
 */
import { isikRengi } from '../../cizici/renk.ts';
import { Cizim, Hesap, type Kaynaklar, SAAT } from '../../cizici/boru.ts';
import { sonGoz, type GozEk } from '../../goz/ek.ts';
import GOZW from '../../goz/goz.wgsl?raw';
import type { V3 } from '../../sozlesme/kafa.ts';
import type { AletKare, AracGirdi, Parca, ParcaKur, Yan } from '../tur.ts';
import FENER from './fener.wgsl?raw';
import FENERGOZ from './goz.wgsl?raw';
import HARITA from './harita.wgsl?raw';
import { kilBirak, kilFenerYaz, tutamKur } from './kil.ts';
import { birim, boyu, fenerKayit, ic, koni, top } from './kayit.ts';

/** Harita kenarı; eksende 0,35 m'de E/π ve o gücün göze verdiği lüks; çocukta güç payı. */
const BOY = 2048, GUC = 2.8, LUKS = 365, COCUK = 0.45, YANLAR: Yan[] = ['L', 'R'], BAS: V3 = [0, -0.01, 0.05];
const kis = (v: number): number => Math.max(0, Math.min(1, v)), kis2 = (v: number, a: number, b: number): number => Math.max(a, Math.min(b, v)), yum = (a: number, b: number, v: number): number => { const t = kis((v - a) / (b - a)); return t * t * (3 - 2 * t); }, parlaklik = (c: V3): number => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];

export interface FenerParca extends Parca { /** Göz başına süzülmüş lüks (kosinüs, gölge, kapak, çocuk payı içinde): [L, R]. */ readonly lux: [number, number]; /** 0–1 */ readonly acik: number }

const kur: ParcaKur = async (o) => {
  const { g } = o, d = g.d, yapi = /struct GzIsik[^;]*;[^\n]*\nstruct GzVeri \{[\s\S]*?\n\};/.exec(GOZW)![0], renk = ((c) => c.map((v) => v / parlaklik(c)) as V3)(isikRengi(6500));
  const [harita, gozde, tutam] = await Promise.all([Cizim.kur(g, 'fenerHarita', HARITA, { hedef: [], fs: null, derinlik: { format: 'depth16unorm', depthCompare: 'less', depthWriteEnabled: true } }), Hesap.kur(g, 'fenerGoz', yapi + '\n' + FENER + FENERGOZ), tutamKur(g)]);
  const fenerU = g.tampon(112, GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC, 'fenerU'), fenerO = d.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' }), gz = { L: g.duzgun(16), R: g.duzgun(16) };
  let doku: GPUTexture | null = null, gorunum: GPUTextureView | null = null, goz: GozEk | null = null, temiz = true; // temiz: gözün ışık sayısı 3
  let acik = 0, yanik = false, /** kolun istediği: güç artınca yak, azalınca söndür (kol kendisi rampa yapsa da gecikme olmaz) */ iste = false, onceGuc = 0, degis = -9, yer: V3 = [0, 0, 0.4], yon: V3 = [0, 0, -1], elde = false, suren = 0, tohum = 1, /** kameranın pozu: fener yanınca ya da yaklaşınca 0,3 sn'de kısılır */ uyum = 1.35; const lux: [number, number] = [0, 0], gor = [1, 1], kapak = [0, 0], isikYon: V3 = [0, 0, 1];
  const rasgele = (): number => (tohum = (tohum * 48271) % 2147483647) / 2147483647;

  /** Gözün o yaştaki yeri, baş uzayında (90'da 3,5 mm önde, 8'de 3–4 mm geride ve içeride: 58'inki sorulunca ışın kapağa çarpıyor, gözdeki ışık kayıyordu). */ const gozYer = (y: Yan, i: number): V3 => top(o.kafa.goz[y].merkez, ((goz ?? sonGoz)?.kay?.[i] ?? [0, 0, 0]) as V3);
  /** Göze gelen lüks: 365·(0,35/d)²·g(θ)·cos·görünürlük·(1 − kapalı). Görünürlük karede göz başına iki ışınla, camın rasgele yerlerinden; ~50 ms ortalaması. */
  const luksle = (q: AletKare, guc: number): void => {
    const { M, T } = q.bas, don = (v: V3): V3 => [0, 1, 2].map((i) => M[i][0] * v[0] + M[i][1] * v[1] + M[i][2] * v[2]) as V3, orta: V3 = [0, 0, 0]; let isikta = 0;
    YANLAR.forEach((y, i) => {
      const h = q.hal.goz[y], bak = birim(don(h.don[2])), m = top(don(gozYer(y, i)), T), p = top(m, bak, 0.0125), v = top(yer, p, -1), uz = boyu(v), l = birim(v); for (let a = 0; a < 3; a++) orta[a] += m[a] / 2;
      kapak[i] += (kis(h.kapali ?? q.hal.goz.kirpma) - kapak[i]) * (1 - Math.exp(-q.dt / 0.3));
      const x = birim(Math.abs(l[1]) > 0.95 ? [1, 0, 0] : [l[2], 0, -l[0]]), z: V3 = [l[1] * x[2] - l[2] * x[1], l[2] * x[0] - l[0] * x[2], l[0] * x[1] - l[1] * x[0]]; let s = 0;
      for (let k = 0; k < 2; k++) { const a = 2 * Math.PI * rasgele(), r = 0.011 * Math.sqrt(rasgele()), c = top(top(yer, x, r * Math.cos(a)), z, r * Math.sin(a)), w = top(p, c, -1), b = boyu(w), e = q.vur(c, birim(w)); if (!e || boyu(top(e, c, -1)) > b - 0.006 /* kapak ve kirpik kapanma payında sayılır */) s += 0.5; }
      gor[i] += (s - gor[i]) * (1 - Math.exp(-q.dt / 0.05)); const cos = Math.max(0, ic(bak, l)), t = (Math.acos(kis(-ic(l, yon))) * 180) / Math.PI; lux[i] = LUKS * guc * acik * (0.35 / Math.max(uz, 0.05)) ** 2 * koni(t) * cos * gor[i] * (1 - kapak[i]); isikta = Math.max(isikta, lux[i] / (LUKS * 0.45));
    });
    const e = birim(top(yer, orta, -1)); isikYon.splice(0, 3, ...e);
    suren = isikta > 0.15 ? Math.min(3, suren + q.dt) : Math.max(0, suren - 1.5 * q.dt); const pay = 1 - 0.5 * q.cocuk * yum(1.5, 2.3, suren); lux[0] *= pay; lux[1] *= pay; // çocuğun gözüne gelen ışık 1,5 sn sonra yarıya iner
    YANLAR.forEach((y, i) => d.queue.writeBuffer(gz[y], 0, new Float32Array([...gozYer(y, i), pay])));
  };
  const parca: FenerParca = {
    ad: 'fener', get etkin() { return elde || acik > 0 || !temiz; }, tepeMs: 2.4, ekler: [], lux, get acik() { return acik; },
    async ac() {
      if (doku) return; doku = g.doku([BOY, BOY], 'depth16unorm', { usage: GPUTextureUsage.TEXTURE_BINDING | GPUTextureUsage.RENDER_ATTACHMENT, label: 'fenerG' }); gorunum = doku.createView(); d.queue.writeBuffer(fenerU, 0, new Float32Array(28)); o.paylas('fenerU', fenerU); o.paylas('fenerG', doku);
      goz = sonGoz; if (goz) goz.sonra = (e, k, veri, y) => { if (!doku || (temiz && acik <= 0)) return; gozde.is(e, { ...k, fenerU, fenerG: doku, fenerO, fenerGz: gz[y], gy: veri }, 1); if (y === 'R') temiz = acik <= 0; };
    },
    adim(q) {
      const kol = q.kol?.ad === 'fener' && q.kol.elde > 0 ? q.kol : null, guc = kol ? kol.guc : 0; elde = !!kol; if (kol) { yer = [...kol.agiz]; yon = birim(kol.yon); }
      if (guc > onceGuc + 1e-3) iste = true; else if (guc < onceGuc - 1e-3) iste = false; onceGuc = guc; if (!kol) yanik = false; else if (iste !== yanik && q.t - degis >= 0.5) { yanik = iste; degis = q.t; }
      acik = yanik ? Math.min(1, acik + q.dt / 0.15) : Math.max(0, acik - q.dt / 0.15);
      const uz = kol ? Math.max(0.1, boyu(top(kol.nisan, yer, -1))) : 0.35, hedU = kis2((0.35 / uz) ** -1.1, 0.35, 1.25); if (acik <= 0) uyum = 1.35 * hedU; else uyum += (hedU - uyum) * (1 - Math.exp(-q.dt / 0.3)); const pay = 1 + (COCUK - 1) * kis(q.cocuk), poz = 1 + (uyum - 1) * (1 - 0.6 * kis(q.cocuk)) /* çocukta parlama yok denecek kadar */; if (elde || acik > 0) luksle(q, pay); else { lux.fill(0); suren = 0; }
      kilFenerYaz(g, acik > 0 ? { yer, yon, E: renk.map((v) => Math.PI * GUC * pay * poz * acik * v) as V3, T: q.bas.T } : null);
      d.queue.writeBuffer(fenerU, 0, fenerKayit({ yer, yon, acik, guc: GUC * pay * poz, renk, uzak: boyu(top(yer, top(BAS, q.bas.T), -1)) }));
    },
    golge(e, k: Kaynaklar) {
      if (!gorunum || acik <= 0) return; const p = e.beginRenderPass({ label: 'fenerHarita', ...SAAT.yer('fenerHarita'), colorAttachments: [], depthStencilAttachment: { view: gorunum, depthClearValue: 1, depthLoadOp: 'clear', depthStoreOp: 'store' } }), { deri, goz: kure, kumas } = o.aralik;
      harita.kullan(p, { ...k, fenerU }); p.setIndexBuffer(k.ucgen as GPUBuffer, 'uint32'); p.drawIndexed(deri + kure); if (kumas[1]) { p.setIndexBuffer(k.vekilU as GPUBuffer, 'uint32'); p.drawIndexed(kumas[1], 1, kumas[0]); } tutam(p, { ...k, fenerU }); p.end();
    },
    duyu(): AracGirdi | null { return acik > 0 ? { isik: { yon: [...isikYon], lux: [lux[0], lux[1]] } } : null; },
    birak() {
      if (!doku) return; const t = doku; doku = gorunum = null; acik = 0; yanik = elde = false; kilBirak(); lux.fill(0); suren = 0; o.paylas('fenerU', null); o.paylas('fenerG', null);
      if (goz) { goz.sonra = undefined; for (const y of YANLAR) d.queue.writeBuffer(goz.goz.veri(y), 4 * 84, new Float32Array([3])); goz = null; } temiz = true; void d.queue.onSubmittedWorkDone().then(() => t.destroy());
    },
    mb: () => (doku ? (2 * BOY * BOY) / 1048576 : 0) + 0.001,
  };
  return parca;
};
export default kur;
