/**
 * BEKLEYİŞ: yüz hazırlanırken karanlıkta duran adam. Kaba başın (2. düzey, sayfanın ilk işi) yalnız kenar ışığı görünür: yüz ayrıntısı seçilmez (süzülen ışıkta kaba baş ve boş göz çukurları görünüyordu). İçindeki adam canlıdır (`Davranis`): nefes alır, omzu kalkar, başı oynar. Ne kadar kaldığını alttaki çizgi söyler (`yukleme.ts`).
 * Beklerken fareyi / parmağı ağır ağır izler; kimse kıpırdamıyorsa bakışı kendiliğinden gezer, arada sana döner. Gözlerinden yalnız iki ıslak nokta görünür: bakışla gezer, kırpınca söner. Hareket azaltılmışsa durağandır.
 * Kareler düzenli akana dek (`basla`) heykel gibi durur: kart süreci metinleri okurken görüntü bir saniye takılıyordu, kıpırdamayan şey takılmaz.
 * Yüz hazır olunca aynı davranış `Sahne`ye geçer: ışık, aynı duruştan süren adamın üstüne açılır.
 */
import { HEDEF, type Kamera } from '../cizici/studyo.ts';
import type { V3 } from '../sozlesme/kafa.ts';
import { govdeYer } from '../huy/govde.ts';
import { type Davranis, type Hal, PIVOT } from './hal.ts';
import { devrik, donus, ekle, kis, type M3, RAD, uygula, uz, Yay, yum } from './hesap_kucuk.ts';
import type { Girdi } from './ileti.ts';
import { type Bakan, KameraKolu } from './kamera.ts';
import type { Perde } from './perde.ts';

/** Görüş-izdüşüm, WGSL sütun düzeni; derinlik ters. */
export function gorus(b: Bakan): Float32Array {
  const y = 1 / b.tan, x = y / b.oran, D = (e: V3) => -(e[0] * b.goz[0] + e[1] * b.goz[1] + e[2] * b.goz[2]), vp = new Float32Array(16);
  [[...b.sag.map((v) => v * x), x * D(b.sag)], [...b.ust.map((v) => v * y), y * D(b.ust)], [0, 0, 0, 0.05], [...b.ileri, D(b.ileri)]].forEach((r, i) => r.forEach((v, j) => { vp[4 * j + i] = v; })); return vp;
}
export type Gozler = Record<'L' | 'R', V3>;
/** Gövdenin ve başın bu karedeki yeri (`govdeYer`). */ type Yer = ReturnType<typeof govdeYer>;
/** Kornea: merkezinin göz küresi merkezinden ileri oluşu ve yarıçapı, m. */ const KORNEA = 0.0055, KORNEA_R = 0.0078;
/** iki gözün ortası, baş uzayı */ const GOZ_ORTA: V3 = [0, 0.017, 0.0746];
const birim = (v: V3): V3 => { const L = uz(v) || 1; return [v[0] / L, v[1] / L, v[2] / L]; };
/** İKİ PARILTI, [x, y, z, güç] (dünya, m): önde yukarıda duran bir ışığın korneadaki yansıması. Yeri gerçek geometriden çıkar, onun için bakışla gezer; kapak inince söner. */
export function parilti(h: Hal, gy: Yer, b: Bakan, goz: Gozler, guc: number, /** başa eklenen dönüş, derece: göz o kadar geri döner */ ek: readonly [number, number] = [0, 0]): number[][] {
  const L = ekle(ekle(b.goz, b.ust, 0.42), b.sag, -0.3);
  return (['L', 'R'] as const).map((y) => {
    const q = h.goz[y], a = (q.x - ek[0]) * RAD, e = (q.y - ek[1]) * RAD, K = ekle(goz[y], [Math.sin(a) * Math.cos(e), Math.sin(e), Math.cos(a) * Math.cos(e)], KORNEA);
    const C = ekle(uygula(gy.M, ekle(ekle(uygula(gy.R, ekle(K, PIVOT, -1)), PIVOT), gy.yer)), gy.T), n = birim(ekle(birim(ekle(L, C, -1)), birim(ekle(b.goz, C, -1))));
    return [...ekle(C, n, KORNEA_R), guc * (1 - yum(0.3, 0.62, q.kapali ?? h.goz.kirpma))];
  });
}
/** Kimse kıpırdamazken bakışın durakları (ekran −1..1), süresi sn. Üçte biri sana. */ const DURAK = [[0, 0, 3.4], [-0.42, 0.1, 2.6], [0.16, -0.24, 3.1], [0, 0.04, 4.2], [0.3, 0.06, 2.4], [0.12, 0.3, 2.9], [0, 0, 3.8], [-0.2, -0.2, 2.7], [-0.55, 0.02, 2.3]] as const;
/** İmleç bu kadar durursa bakış kendi yoluna gider, sn. */ const DURDU = 5; /** Bakılan yer imlecin ardından bu hızla gider (1/sn): ağır. */ const AGIR = 2.6; /** Karanlıkta yalnız başın kenarı görünür: dönüşü okunsun diye bakışın bu payı ayrıca başa verilir. */ const EK = 0.4; /** Parıltıların belirişi, sn (`basla`dan sonra). */ const BELIR = [0.2, 1.6] as const;
/** false: lamba hep evinde durur (eski görüntü). */ const GEZER = true;
/** GEZEN IŞIK: tek lamba, hazırlanan adamın ardından yavaşça geçer, tepesinden aşar, bitmiş portrenin kenar lambasının durduğu yerde durur; yeri gerçek ilerlemedir. `b`: tam arkasından sapma, derece (+ izleyicinin sağı). Uzaklığı değişmez; hep tepeden geçer: alçalınca kulakları ve boynu arkadan yakardı. */
export const LAMBA = { bas: -15, ev: 60.5, /** açıya göre güç (stüdyonunki 1) */ guc: [[-15, 2.2], [0, 2], [30, 1.4], [60.5, 1]] } as const;
export class Lamba {
  /** ilerleme, 0–1 */ pay = 0; /** işler bitti: çabucak eve */ evde = false; /** ön izleme (siluet_bak.ts): açı sabit */ sabit: number | null = null; readonly b = new Yay(LAMBA.bas);
  /** `ev`: stüdyonun kenar lambası. Dönen: [x, y, z, güç]. */
  kare(dt: number, ev: V3): readonly number[] {
    const { bas: BAS, ev: EV, guc: GUC } = LAMBA; if (!GEZER) return ev; const h = this.evde ? EV : EV - (EV - BAS) * (1 - kis(this.pay, 0, 1)) ** 1.3, b = this.sabit ?? this.b.git(h, this.evde ? 8 : 1.2, dt); if (Math.abs(b - EV) < 0.05) return ev;
    const d = ekle(ev, HEDEF, -1), R = uz(d), kare2 = (x: number): number => Math.cos(x * RAD) ** 2, e = Math.asin(d[1] / R) + 43.5 * RAD * (kare2(b) - kare2(EV)), a = Math.atan2(d[0], d[2]) + (EV - b) * RAD, i = Math.max(1, GUC.findIndex((q) => b <= q[0])), [p, q] = [GUC[i - 1], GUC[i]], g = p[1] + (q[1] - p[1]) * kis((b - p[0]) / (q[0] - p[0]), 0, 1);
    return [HEDEF[0] + R * Math.cos(e) * Math.sin(a), HEDEF[1] + R * Math.sin(e), HEDEF[2] + R * Math.cos(e) * Math.cos(a), g];
  }
}
export class Bekleyis {
  readonly lamba = new Lamba();
  hal: Hal | null = null; /** İki kare arasındaki en uzun süre, ms (adam ne kadar dondu): [belirdikten sonraki 5 sn, gerisi]; bittiği an (işçinin saati). */ readonly enUzun = [0, 0]; readonly enUzunAn = [0, 0]; private ilkKare = 0; /** Karenin işlemci işi, ms: toplam, en uzun; kare sayısı. */ is = [0, 0, 0]; private readonly kol = new KameraKolu(); private once = 0; private dur_ = false;
  /** Gözlerin merkezi (baş ağıyla gelir). */ goz: Gozler | null = null; private t = 0; /** imleç ya da parmak; yoksa null */ private el: readonly [number, number] | null = null; private durgun = DURDU; private durak = 0; private durakT = 0; private readonly x = new Yay(0); private readonly y = new Yay(0); private readonly ek = [new Yay(0), new Yay(0)] as const; private topluyor = false; private durur = true;
  private readonly perde: Perde; readonly davranis: Davranis; private readonly M0: M3; private readonly isik: (k: Kamera) => V3; private readonly boy: () => readonly [number, number]; private readonly az: boolean;
  constructor(perde: Perde, davranis: Davranis, M0: M3, /** kenar lambasının yeri */ isik: (k: Kamera) => V3, boy: () => readonly [number, number], /** hareket azaltılmış: durağan siluet */ az = false) { this.perde = perde; this.davranis = davranis; this.M0 = M0; this.isik = isik; this.boy = boy; this.az = az; }
  girdi(g: Girdi): void { if (g.tur === 'cik') { this.el = null; this.durgun = DURDU; return; } if ((g.tur !== 'oyna' && g.tur !== 'bas') || g.no) return; if (g.tur === 'bas' && g.tus) return; const e = this.el; if (e && Math.hypot(e[0] - g.x, e[1] - g.y) < 0.004) return; this.el = [kis(g.x, -1, 1), kis(g.y, -1, 1)]; this.durgun = 0; }
  /** Kareler akıyor: nefes, bakış, parıltı başlar. */ basla(): void { this.durur = false; }
  /** Işık geliyor: ziyaretçiye döner; baş fazladan dönüşünü bırakır, `Sahne`nin duruşuna iner. */ topla(): void { this.topluyor = true; this.lamba.evde = true; }
  /** Bakılan yer (ekran), yumuşatılmış. */ private bakilan(dt: number): [number, number] {
    this.durgun += dt; let h: readonly number[] = this.el ?? DURAK[0]; if (!this.el || this.durgun > DURDU) { if ((this.durakT -= dt) < 0) { this.durak = (this.durak + 1) % DURAK.length; this.durakT = DURAK[this.durak][2]; } h = DURAK[this.durak]; } else this.durakT = 0;
    const w = this.topluyor ? 5 : AGIR; if (this.topluyor) h = [0, 0]; return [this.x.git(h[0], w, dt), this.y.git(h[1], w, dt)];
  }
  kare(dt: number): void {
    const t0 = performance.now(), [en, boy] = this.boy(), kam = this.kol.kare(0, en / boy), b = this.kol.bakan(), G = devrik(this.M0); this.perde.boyutla(en, boy); if (this.az || this.durur) dt = 1e-4; this.t += dt;
    // Bakılan nokta yüzle ekran arasında, havada (dar ekranda daha yakında: parmağın yolu kısa). Göz önce gider, baş ardından ağır ağır.
    const [x, y] = this.bakilan(dt), { o, d } = this.kol.isin(x, y, b), on = en > boy ? 0.4 : 0.25, P = uygula(G, ekle(o, d, this.kol.durum().lens - on)) as V3;
    const h = this.hal = this.davranis.adim(dt, { isaret: this.az ? null : P, kamera: uygula(G, b.goz), dokun: [], olay: null }), v = ekle(P, GOZ_ORTA, -1), pay = this.topluyor || this.az ? 0 : EK, w = this.topluyor ? 6 : 2.2, ek: [number, number] = [this.ek[0].git(pay * kis(Math.atan2(v[0], v[2]) / RAD, -30, 30), w, dt), this.ek[1].git(0.7 * pay * kis(Math.atan2(v[1], v[2]) / RAD, -18, 18), w, dt)];
    const gy = govdeYer(this.M0, donus(h.bas[0] + ek[0], h.bas[1] + ek[1], h.bas[2]), PIVOT, h.basYer.map((v) => v / 1000) as V3, h.c.huy.govde); this.perde.siluet(gorus(b), gy.M.map((r, i) => [...r, gy.T[i]]), gy.R, PIVOT, gy.yer, h.nefes, b.goz, this.az ? this.isik(kam) : this.lamba.kare(dt, this.isik(kam)), this.goz && !this.az ? parilti(h, gy, b, this.goz, yum(...BELIR, this.t), ek) : undefined, (2 * b.tan) / boy); this.perde.goster(null, 1);
    const s = performance.now() - t0; this.is[0] += s; this.is[1] = Math.max(this.is[1], s); this.is[2]++;
  }
  /** İki kare arası en az, sn. */ enAz = 0.004;
  /** Ekran tazelendikçe; kart ya da işlemci meşgulken kare atlanır, yavaş harekette görünmez. */
  dongu = (simdi: number): void => { if (this.dur_) return; requestAnimationFrame(this.dongu); if (this.az) { const [e, b] = this.boy(); if (e === this.cizilen[0] && b === this.cizilen[1]) return; this.cizilen = [e, b]; } const dt = this.once ? (simdi - this.once) / 1000 : 1 / 60; if (this.once && dt < this.enAz) return; if (this.once) { const i = simdi - (this.ilkKare ||= simdi) < 5000 ? 0 : 1; if (1000 * dt > this.enUzun[i]) { this.enUzun[i] = 1000 * dt; this.enUzunAn[i] = performance.now(); } } this.once = simdi; this.kare(Math.min(dt, 0.25)); };
  /** durağan siluet yalnız pencere değişince yeniden çizilir */ private cizilen: readonly [number, number] = [0, 0];
  dur(): void { this.dur_ = true; }
}
