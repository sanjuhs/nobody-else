/**
 * KAMERA KOLU: saf, saatsiz. UZUN MERCEK: `uzak` GÖRÜNEN uzaklıktır (büyütmeyi söyler, 1,5 m → 12 cm). Lens 1,2 m'ye dek gerçekten yaklaşır, sonrasını mercek büyütür (`lens`: en yakın ~0,67 m); yoksa burun geniş açı selfie gibi büyüyor (24.12). Sürükleme → adamın çevresinde ±40° / ±15°; yaklaşma → işaretçinin altındaki noktaya doğru, 1,5 m'den deriye 12 cm'ye. Hepsi yaylı: her an kesilir, hızı korunur, sınırda sertleşir.
 * YAKINDA GEZME: görünen yükseklik 20 cm'nin altındayken sürükleme çevirmez, yüzü kaydırır. Tutulan nokta tam imlecin altında durur; kamera yüzey kılavuzunu (`kilavuz.ts`) izler, bakış yüzeye dike yaklaşır. 20–30 cm arasında iki hareket ağırlıkla karışır; uzaklaşınca gezinin eklediği açı erir, ziyaretçinin kendi çevirdiği kalır.
 * Yaklaşma "çapalı"dır: P işaretçinin altındaki nokta, k = yeni / eski uzaklık olmak üzere hedef' = P + k (hedef − P). Yay yalnız ln(uzaklık)ta yürür; çapa ekranda kıpırdamaz.
 */
import type { V3 } from '../sozlesme/kafa.ts';
import { type Kamera } from '../cizici/studyo.ts';
import { ekle, ic, kis, lastik, RAD, uz, Yay, yum } from './hesap_kucuk.ts';
import type { Kilavuz } from './kilavuz.ts';

export const EV: V3 = [-0.004, -0.018, 0.03], UZAK = 1.5, /** HER: how far back the camera may go, times the first view: her whole upper body */ PULL = 1.62, /** and how far it walks back by itself when she uses her hands */ BODY = 1.34, YAKIN = 0.12, YAN = 40, DIK = 15;
/** Ev uzaklığında görülen yükseklik (m) ve 85 mm f/5 merceğin yarıçapı. */
/** İlk bakış: açılar (derece), görülen yükseklik (m), hedefin yüksekliği (m). Araç denerken değiştirir. */ export const EVI = { yan: 16, dik: 3, yukseklik: 0.41, y: -0.034 }; /* göz hizası: −2 iken kamera ağızdan bakıyordu, adam aşağı bakınca kapağı iniyor, gözün ışığı kapanıyordu (25.12) */
const MERCEK = 85 / 5 / 2000, R_EV = 0.17, /** yakında hedefin evden en çok uzaklığı, m: saç tepesi, kulak, köprücük içinde */ R_YAKIN = 0.24, /** kadrajın inebileceği en alt yer (m): tişört buranın altına iner */ ALT = -0.435, PAY_YAN = 14, /** Bundan yakını merceğin işi, m */ DOLLY = 1.2, PAY_DIK = 7, PAY_UZAK = 0.16, /** Lensin önünde deriye kalan en az yer, m (ön kesme düzlemi 5 cm: daha yakını kesilir, içi görünür) */ BOSLUK = 0.095, /** Engel ışınları hedef düzleminin bu kadar önünden başlar */ ENGEL = 0.35;
/** Gezme. Görünen yükseklik (m): tam kayma, yalnız çevirme. */ const YAKINDA = [0.2, 0.3] as const, /** gidilebilen yer: eksen çevresinde ± derece; yükseklik (m) */ GEZ_ACI = 88, GEZ_Y = [-0.172, 0.115] as const, /** kameranın yakında dönebildiği yer (yan: yüzün önünden), derece */ GEZ_YAN = 84, GEZ_DIK = [-20, 46] as const, /** yüzeyin dikine uyma payı: alın ile çene altında baş aşağı bakmasın */ DIK_PAY = 0.8, /** bakışın yüzeyden sapması ve hedefin derinlik farkı bu yolda erir, m */ ERI = 0.07, /** bırakınca süzülme, rad/sn: 0,25 sn'de durur */ SUZ = 13, /** ok tuşu, yarı ekran / sn */ TUS_HIZ = 1.25;
/** Kayan tutuş. `P`: tutulan nokta (dünya); `k`: ekranda durması gereken yer (ndc); `d`: bu karenin yolu, `v`: hızı (yarı ekran); `e`: hedefin yüzeye derinliği; `n`: son yüzey açısı, `sap`: bakışın ondan sapması (derece); `asim`: tutulduğunda sınırın ötesinde olan pay. */
interface Tutus { P: V3; k: [number, number]; d: [number, number]; v: [number, number]; e: number; n: [number, number]; sap: [number, number]; asim: [number, number]; tus: boolean }
/** [a, b] içinde kendisi, dışında sertleşir. */ const sinirla = (x: number, a: number, b: number, pay: number): number => (a + b) / 2 + lastik(x - (a + b) / 2, (b - a) / 2, pay), asan = (x: number, a: number, b: number): number => Math.max(0, x - b, a - x);
export interface Bakan { /** kameranın yeri ve eksenleri */ goz: V3; ileri: V3; sag: V3; ust: V3; /** görüş yarı yüksekliği / uzaklık */ tan: number; oran: number }
export type IsinAt = (o: V3, d: V3) => { yer: V3 } | null;

export class KameraKolu {
  /** Ham açı hedefi (derece): parmak buraya yazar, ekrana lastikli hâli gider. */ private ham: [number, number] = [EVI.yan, EVI.dik]; private yan = new Yay(EVI.yan); private dik = new Yay(EVI.dik); private ln = new Yay(Math.log(UZAK)); private lnHedef = Math.log(UZAK);
  private hedef: V3 = [...EV]; private capa: V3 = [...EV]; private capaDerin = UZAK; private odak = new Yay(1 / (UZAK - 0.055)); private odakHedef = 1 / (UZAK - 0.055); private tutuyor = false; private hiz: [number, number] = [0, 0]; private sonTeker = 9;
  /** Dar ekranda baş sığsın: yükseklik en / boya göre büyür. */ private oran = 1.6; private get tan0(): number { return Math.max(EVI.yukseklik, 0.25 / this.oran) / 2 / UZAK; } private get tan(): number { return (this.tan0 * this.uzak) / this.lens; }
  /** Ev noktası. Çok dik ekranda yukarı çıkar: tişörtün alt kenarı görünmesin. */ private get ev(): V3 { return [EV[0], Math.max(EVI.y + 0.012 * yum(1.9, 2.3, this.oran) - 0.125 * Math.max(0, this.uzak / UZAK - 1) /* further back she stands higher in the picture */, ALT + this.tan0 * Math.max(UZAK, this.uzak)), EV[2]]; }
  private get uzak(): number { return Math.exp(this.ln.x); } /** Görüntü hızlı mı akıyor: saniyede 10 dereceden çok dönüş ya da %35'ten çok yaklaşma. */ get akiyor(): boolean { return Math.abs(this.yan.v) + Math.abs(this.dik.v) > 10 || Math.abs(this.ln.v) > 0.35; }
  /** Lensin hedef düzlemine gerçek uzaklığı, m. */ private get lens(): number { const u = this.uzak; return u > DOLLY ? u : DOLLY * (u / DOLLY) ** 0.25; }
  /** Lens ile hedef düzleminin arası: `uzak` + önüne çıkan burundan kaçış. */ private get ara(): number { return this.lens + this.geri.x; } private geri = new Yay(0); private geriHedef = 0;

  /** Yüzeyin kılavuzu; yokken (açılış) yalnız çevirme. */ kilavuz: Kilavuz | null = null; private tut: Tutus | null = null; /** gezinin açıya eklediği, derece: ham, sınırlı, yaylı */ private ekH: [number, number] = [0, 0]; private ekT: [number, number] = [0, 0]; private ek = [new Yay(0), new Yay(0)] as const; private ekW = 16; /** ek açı bu noktanın çevresinde döner (yoksa hedefin) */ private mil: V3 | null = null; /** sınırın esnemesi: tutarken 1, bırakınca 0 */ private gev = new Yay(1); private tusYon: [number, number] = [0, 0]; private tusHiz = [new Yay(0), new Yay(0)] as const; /** gezilen yol, yarı ekran */ gezdi = 0;
  /** 1: sürükleme yüzü kaydırır, 0: çevirir. */ get yakin(): number { return this.kilavuz ? 1 - yum(YAKINDA[0], YAKINDA[1], 2 * this.tan0 * this.uzak) : 0; }
  /** Kayan tutuş sürüyor (el ya da süzülme). */ get kayiyor(): boolean { return !!this.tut && !this.tut.tus; }

  /** Test only: stands exactly where a photograph was taken from. */ fixedView: { goz: V3; tan: number } | null = null;
  bakan(): Bakan {
    if (this.fixedView) return { ...this.fixedView, ileri: [0, 0, -1], sag: [1, 0, 0], ust: [0, 1, 0], oran: this.oran };
    const y = (this.yan.x + this.ek[0].x) * RAD, e = (this.dik.x + this.ek[1].x) * RAD, ileri: V3 = [-Math.sin(y) * Math.cos(e), -Math.sin(e), -Math.cos(y) * Math.cos(e)], sag: V3 = [Math.cos(y), 0, -Math.sin(y)], ust: V3 = [-Math.sin(y) * Math.sin(e), Math.cos(e), -Math.cos(y) * Math.sin(e)];
    return { goz: ekle(this.hedef, ileri, -this.ara), ileri, sag, ust, tan: this.tan, oran: this.oran };
  }
  /** İşaretçinin (−1..1, y yukarı) ışını; yön, ileri bileşeni 1 olacak boyda. */
  isin(x: number, y: number, b = this.bakan()): { o: V3; d: V3 } { return { o: b.goz, d: ekle(ekle(b.ileri, b.sag, x * b.tan * b.oran), b.ust, y * b.tan) }; }

  /** Tutuş: (x, y) işaretçi, `isabet` altındaki deri (yoksa hedef düzlemi). `tus`: ok tuşu, yalnız uzakta çevirir. */
  bas(x = 0, y = 0, isabet: V3 | null = null, tus = false): void { this.tutuyor = true; this.hiz = [0, 0]; this.ham = [this.yan.x, this.dik.x]; if (tus) { if (!this.tut?.tus) this.birakTut(); return; } if (!this.kilavuz) return; const { o, d } = this.isin(x, y); this.tutusAc(isabet ?? ekle(o, d, this.ara), [x, y], false); }
  private tutusAc(P: V3, k: [number, number], tus: boolean): void {
    const q = this.kilavuz!.at(this.hedef), n: [number, number] = [q.yan, DIK_PAY * q.dik]; this.gev.x = 1; this.gev.v = 0; this.ekW = 16;
    this.tut = { P, k, d: [0, 0], v: [0, 0], e: q.r - q.R, n, sap: [this.yan.x + this.ekH[0] - n[0], this.dik.x + this.ekH[1] - n[1]], asim: [asan(q.aci, -GEZ_ACI, GEZ_ACI), asan(q.y, ...GEZ_Y)], tus };
  }
  private birakTut(): void { if (this.tut) { this.mil = this.tut.P; this.tut = null; } }
  /** Basılı ok tuşları (−1, 0, 1; +x: sağa bak, +y: yukarı bak). */ gez(x: number, y: number): void { this.tusYon = [x, y]; }
  /** Baş bu karede kıpırdadı: tutulan nokta çizilecek yerinde de imlecin altında kalır. */ oturt(P: V3): Kamera { const T = this.tut; if (T) { this.hedef = ekle(this.hedef, ekle(P, T.P, -1), this.yakin); T.P = P; } return { ...this.son, goz: this.bakan().goz, hedef: this.hedef }; }
  /** Bakılan yer kaydı (yaş yürüyor): çerçeve onunla gider. */ tasi(v: V3): void { this.hedef = ekle(this.hedef, v); this.capa = ekle(this.capa, v); if (this.mil) this.mil = ekle(this.mil, v); }
  /** Yol, ekran yüksekliğinin yarısı biriminde (ndc y; x aynı ölçekte). Parmak başın yüzeyini tutuyormuş gibi: 10 cm yarıçaplı küre. */
  surukle(dx: number, dy: number, dt: number, tus = false): void {
    if (this.tut && !this.tut.tus && !tus) { this.tut.d[0] += dx; this.tut.d[1] += dy; this.gezdi += this.yakin * Math.hypot(dx, dy); const g = 1 - Math.exp(-dt / 0.045); for (const q of [0, 1] as const) this.tut.v[q] += ((q ? dy : dx) / Math.max(dt, 1e-3) - this.tut.v[q]) * g; }
    const m = ((1 - this.yakin) * this.tan0 * UZAK * Math.sqrt(this.uzak / UZAK)) / 0.1 / RAD, a: [number, number] = [-dx * m, -dy * m]; this.ham[0] = kis(this.ham[0] + a[0], -3 * YAN, 3 * YAN); this.ham[1] = kis(this.ham[1] + a[1], -5 * DIK, 5 * DIK);
    const e = 1 - Math.exp(-dt / 0.05); for (const q of [0, 1] as const) this.hiz[q] += (a[q] / Math.max(dt, 1e-3) - this.hiz[q]) * e;
  }
  /** Bırakınca hızıyla biraz daha gider, sınırın içinde durur. `durdu`: bırakmadan önce beklediyse savrulmaz. */
  birak(durdu = false): void { if (!this.tutuyor) return; this.tutuyor = false; if (this.tut && !this.tut.tus) { const v = this.tut.v, L = Math.hypot(...v), s = durdu ? 0 : Math.min(1, (0.4 * SUZ) / (L || 1)); this.tut.v = [v[0] * s, v[1] * s]; } const s = durdu ? 0 : 0.22; this.ham = [kis(this.ham[0] + kis(this.hiz[0] * s, -30, 30), -YAN, YAN), kis(this.ham[1] + kis(this.hiz[1] * s, -12, 12), -DIK, DIK)]; }
  /** `kat` < 1 yaklaşır. (x, y) işaretçi; `isabet` altındaki deri noktası (yoksa hedef düzlemi). */
  yaklas(kat: number, x: number, y: number, isabet: V3 | null): void {
    if (!this.tutuyor) this.birakTut(); const b = this.bakan(), { o, d } = this.isin(x, y, b); this.capaDerin = isabet ? (ic(ekle(isabet, o, -1), b.ileri) * this.uzak) / this.lens : this.uzak; this.capa = isabet ?? ekle(o, d, this.ara); this.mil = this.capa; this.sonTeker = 0;
    // Çapa derinliği 12 cm'den az kalmasın: sınırın ötesinde yaklaşma sertleşir, bırakınca geri gelir.
    const alt = this.enYakin(), ustSinir = Math.log(UZAK * PULL), h = this.lnHedef + Math.log(kat); this.istek = this.enDar && h < alt ? Math.max(-1, this.istek + Math.log(kat)) : 0; this.lnHedef = h < alt ? alt - PAY_UZAK * (1 - 1 / (1 + (alt - h) / PAY_UZAK)) : h > ustSinir ? ustSinir + PAY_UZAK * (1 - 1 / (1 + (h - ustSinir) / PAY_UZAK)) : h;
  }
  /** ln(uzaklık) alt sınırı: çapanın önünde 12 cm. */ private enYakin(): number { return Math.max(this.enDar ? Math.log(this.enDar / (2 * this.tan0)) : -Infinity, this.ln.x + Math.log(YAKIN / Math.max(this.capaDerin, 0.05))); } /** Kadraj bundan dar olamaz (yükseklik, m; 0: sınır yok). Yaklaşma öbür sınırdaki gibi sertleşir; kalkınca görüntü yerinde durur, tekerlek sürer. */ enDar = 0;
  /** `enDar`da yutulan yaklaşma (ln); sınır kalkınca, tekerlek son 4 sn içindeyse sürer. */ private istek = 0; surdur(): void { if (this.istek < 0 && this.sonTeker < 4 && !this.tutuyor) this.lnHedef = Math.max(this.lnHedef + this.istek, this.enYakin()); this.istek = 0; }
  /** Netlik: işaretçinin altındaki nokta (yoksa null: yakın göz). */
  netle(isabet: V3 | null): void { const b = this.bakan(); this.odakHedef = 1 / Math.max(0.06, isabet ? ic(ekle(isabet, b.goz, -1), b.ileri) : Math.max(0.1, ic(ekle([EV[0], EV[1], 0.085], b.goz, -1), b.ileri))); }
  /** Walks back until her hands have room in the picture, or comes home again; a visitor who chooses a distance keeps it. */ private stoodBack = false; private walk: number | null = null; body(on: boolean): void { if (on === this.stoodBack) return; const near = this.walk !== null || Math.abs(this.lnHedef - Math.log(on ? UZAK : UZAK * BODY)) < 0.12; this.stoodBack = on; if (!near || this.tutuyor) return; this.birakTut(); this.capa = this.ev; this.capaDerin = this.uzak; this.walk = Math.log(on ? UZAK * BODY : UZAK); }
  eve(): void { this.birakTut(); this.istek = 0; this.ekH = [0, 0]; this.ekT = [0, 0]; this.ekW = 9; this.mil = null; this.ham = [EVI.yan, EVI.dik]; this.capa = this.ev; this.capaDerin = UZAK; this.lnHedef = Math.log(UZAK); this.sonTeker = 9; }

  kare(dt: number, oran: number): Kamera {
    const b0 = this.bakan(), T = this.tut, k0 = T && this.yeri(T.P), yk = this.yakin, u0 = this.uzak; this.oran = oran; const w = this.tutuyor ? 34 : 9; this.yan.git(lastik(this.ham[0], YAN, PAY_YAN), w, dt); this.dik.git(lastik(this.ham[1], DIK, PAY_DIK), w, dt);
    this.geri.git(this.geriHedef, 14, dt); this.sonTeker += dt; if (this.walk !== null) { if (this.sonTeker < 0.3 || this.tutuyor) this.walk = null; else { const d = this.walk - this.lnHedef; this.lnHedef += kis(d, -0.36 * dt, 0.36 * dt); if (Math.abs(d) < 1e-4) this.walk = null; } } if (this.sonTeker > 0.14) this.lnHedef = kis(this.lnHedef, Math.min(this.enYakin(), Math.log(UZAK * PULL)), Math.log(UZAK * PULL));
    const once = this.ln.x, L0 = this.lens, k = Math.exp(this.ln.git(this.lnHedef, 13, dt) - once), L1 = this.lens, il = this.bakan().ileri, f = ekle(this.hedef, this.capa, -1), a = ic(f, il), kp = (k * (L0 / L1) * (L1 - k * a)) / (L0 - a) /* mercek de büyütürken çapanın ekranda durması için bakışa dik pay; yalnız kamera yürüse k */; this.capaDerin *= kp; this.hedef = ekle(ekle(this.capa, ekle(f, il, -a), kp), il, k * a);
    // Uzaklaştıkça hedef eve döner: ev noktasından en çok (1 − uzaklık / 1,5 m) · 17 cm.
    const ev = this.ev, s = ekle(this.hedef, ev, -1), L = uz(s), u1 = this.uzak / UZAK, en = Math.max(0, 1 - u1) * R_EV + (this.kilavuz ? (R_YAKIN - 0.5 * R_EV) * (1 - yum(0.5, 0.75, u1)) : 0); if (L > en) this.hedef = ekle(ev, s, en / L); this.hedef[1] = Math.max(this.hedef[1], Math.min(ev[1], ALT + this.tan0 * this.uzak));
    this.gezin(dt, yk, u0, k0);
    // Netlik düzlemi yüzle kalır, kamerayla gitmez; yay yalnız yeni noktaya geçerken çalışır.
    const b = this.bakan(), u = this.ara, tasi = (x: number) => 1 / Math.max(0.06, ic(ekle(ekle(b0.goz, b0.ileri, 1 / x), b.goz, -1), b.ileri)); this.odak.x = tasi(this.odak.x); this.odakHedef = tasi(this.odakHedef); this.odak.git(this.odakHedef, 8, dt); this.son = { goz: b.goz, hedef: this.hedef, yukseklik: 2 * this.tan * u, odak: 1 / kis(this.odak.x, 0.2, 18), diyafram: (MERCEK * (1 - 0.35 * yum(DOLLY, 0.4, this.uzak)) /* yakında kısılır: yanağa bakarken ağız köşesi ile bıyık okunsun (daire 0,65 kat); 1,2 m ve ötesi aynı */ * (this.uzak / UZAK) ** 1.15 * u) / this.uzak /* aynı büyütmede aynı netlik derinliği */ }; return this.son;
  }
  private son!: Kamera;
  /** Dünya noktasının ekrandaki yeri (ndc). */ yeri(P: V3): [number, number] { const b = this.bakan(), f = ekle(P, b.goz, -1), z = ic(f, b.ileri) || 1e-6; return [ic(f, b.sag) / (z * b.tan * b.oran), ic(f, b.ust) / (z * b.tan)]; }
  /** Açı `P`nin çevresinde değişir: `P` ekranda yerinde kalır. */
  private don(P: V3, yap: () => void): void { const a = this.bakan(), f = ekle(P, a.goz, -1), c = [ic(f, a.sag), ic(f, a.ust), ic(f, a.ileri)]; yap(); const b = this.bakan(); this.hedef = ekle(this.hedef, ekle(ekle(ekle(ekle(P, b.sag, -c[0]), b.ust, -c[1]), b.ileri, -c[2]), b.goz, -1)); }
  /** Yakında gezme. `yk`: ağırlık; `u0`, `k0`: karenin başındaki uzaklık ve tutulan noktanın yeri. */
  private gezin(dt: number, yk: number, u0: number, k0: [number, number] | null): void {
    const L = this.kilavuz; if (!L) return; const { ek, ekH, ekT } = this, iki = [0, 1] as const;
    // Uzaklaşırken gezinin açısı erir.
    const pay = (u: number): number => 1 - yum(0.4, 1, u / UZAK), p0 = pay(u0), p1 = pay(this.uzak); if (p1 < p0) this.don(this.capa, () => { for (const i of iki) { const s = p1 / p0; ekH[i] *= s; ekT[i] *= s; ek[i].x *= s; ek[i].v *= s; } });
    const parmak = this.tutuyor && !!this.tut && !this.tut.tus, hiz = this.tusHiz.map((q, i) => q.git(parmak ? 0 : this.tusYon[i] * TUS_HIZ, 34, dt)), tusla = !parmak && yk > 0 && Math.hypot(...hiz) > 0.01; if (tusla && !this.tut?.tus) this.tutusAc(this.hedef, [0, 0], true);
    const T = this.tut, elde = tusla || parmak; if (T && k0 && !(yk <= 0 && !elde)) {
      if (T.tus) { T.P = this.hedef; T.k = [0, 0]; T.d = [-hiz[0] * dt, -hiz[1] * dt]; this.gezdi += yk * Math.hypot(...T.d); } else if (!elde) { const s = Math.exp(-SUZ * dt); for (const i of iki) { T.d[i] += (T.v[i] / SUZ) * (1 - s); T.v[i] *= s; } }
      const k1 = this.yeri(T.P); T.k = [yk * (T.k[0] + T.d[0] / this.oran) + (1 - yk) * k1[0], yk * (T.k[1] + T.d[1]) + (1 - yk) * k1[1]]; T.d = [0, 0];
      const h0 = this.hedef, gev = this.gev.git(elde ? 1 : 0, 18, dt), b = this.bakan(), f = ekle(T.P, b.goz, -1), z = ic(f, b.ileri); this.hedef = ekle(ekle(h0, b.sag, ic(f, b.sag) - T.k[0] * z * b.tan * b.oran), b.ust, ic(f, b.ust) - T.k[1] * z * b.tan); // kamera ekrana koşut kayar
      // Hedef yüzeyi izler: kamera tutulan noktanın ışınında ilerler, nokta ekranda kıpırdamaz.
      let q = L.at(this.hedef); const { d } = this.isin(...T.k); this.hedef = ekle(this.hedef, d, kis((yk * (T.e - (q.r - q.R))) / Math.min(-0.45, ic(q.n, d)), -0.03, 0.03)); q = L.at(this.hedef);
      // Sınır: saç tepesi, köprücük, iki kulak. Esner, bırakınca döner.
      T.asim = [Math.min(T.asim[0], asan(q.aci, -GEZ_ACI, GEZ_ACI)), Math.min(T.asim[1], asan(q.y, ...GEZ_Y))]; const [sa, sy] = T.asim.map((v) => v * gev), a = sinirla(q.aci, -GEZ_ACI - sa, GEZ_ACI + sa, 12 * gev), y = sinirla(q.y, GEZ_Y[0] - sy, GEZ_Y[1] + sy, 0.025 * gev);
      if (a !== q.aci || y !== q.y) { this.hedef = ekle(this.hedef, L.yol([q.aci, q.y, q.r], [a, y, q.r]), yk); q = L.at(this.hedef); }
      // Bakış yüzeyle döner; eğik başladıysa yol aldıkça dikleşir.
      const er = Math.exp((-yk * uz(ekle(this.hedef, h0, -1))) / ERI), n: [number, number] = [q.yan, DIK_PAY * q.dik]; T.e *= er; for (const i of iki) { ekH[i] += yk * (n[i] - T.n[i] + (er - 1) * T.sap[i]); T.sap[i] *= er; } T.n = n;
      ekT[0] = sinirla(this.yan.x + ekH[0], L.on - GEZ_YAN, L.on + GEZ_YAN, 5) - this.yan.x; ekT[1] = sinirla(this.dik.x + ekH[1], ...GEZ_DIK, 6) - this.dik.x;
    }
    if (ek.some((e, i) => Math.abs(e.x - ekT[i]) + Math.abs(e.v) > 1e-4)) this.don(T?.P ?? this.mil ?? this.hedef, () => { for (const i of iki) ek[i].git(ekT[i], this.ekW, dt); });
    if (T && !elde && (yk <= 0 || (Math.hypot(...T.v) < 0.01 && this.gev.x < 0.01 && ek.every((e, i) => Math.abs(e.x - ekT[i]) < 0.05)))) this.birakTut();
  }
  /** Kadrajın içinde hedef düzleminden öne çıkan deri (yakında, baş dönünce burun) lense değmesin: kamera o kadar geri çekilir. `at`: yüzün ışın sınaması. */
  engel(at: IsinAt): void {
    this.geriHedef = 0; if (this.lens > 0.5) return; const b = this.bakan(), h = b.tan * this.lens + 0.006, w = b.tan * b.oran * this.lens + 0.006; let en = 0;
    for (let i = 0; i < 15; i++) { const o = ekle(ekle(ekle(this.hedef, b.ileri, -ENGEL), b.sag, w * ((i % 5) / 2 - 1)), b.ust, h * (Math.floor(i / 5) - 1)), q = at(o, b.ileri); if (q) en = Math.max(en, ENGEL - ic(ekle(q.yer, o, -1), b.ileri)); }
    this.geriHedef = Math.max(0, en + BOSLUK - this.lens);
  }
  durum(): { yan: number; dik: number; /** görünen */ uzak: number; /** gerçek */ lens: number; odak: number; hedef: V3 } { return { yan: this.yan.x + this.ek[0].x, dik: this.dik.x + this.ek[1].x, uzak: this.uzak, lens: this.lens, odak: 1 / this.odak.x, hedef: this.hedef }; }
}
