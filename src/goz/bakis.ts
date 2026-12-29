/**
 * BAKIŞ ve KAPAK denetleyicisi (saf işlemci, tohumlu, saatten bağımsız: `adim(dt, girdi)`). 
 * Açılar derece: x adamın soluna +, y yukarı +. Bakış = baş + göz. Uzunluk mm (kapak, göz bebeği), konum metre (dünya).
 */
import { gauss, gozDon, kis, rasgele, type V3 } from './olcu.ts';

export interface BakisGirdi {
  /** Bakılan nokta (dünya, m): fare ışınının izdüşümü. null: ilgi yok. */ hedef: V3 | null;
  /** Gülüyor: gözünü bakandan kaçırmaz. */ gulen?: boolean; /** Hedef gerçekten imleç mi (huyun baktırdığı yer değil): yalnız o zaman arada başka yere kaçar. */ isaret?: boolean;
  /** Kameranın yeri (dünya, m). */ kamera: V3;
  /** Gözün gördüğü akı: ışıma (cd/m²) × alan (derece²). Stüdyo ~4·10⁴. */ F?: number;
  /** 0–1. */ sikinti?: number; /** Göz kısma 0–1 (ışık, gülümseme, kuşku): `huy` / mimik verir. */ kisma?: number; /** Su, fön, dokunma: 0 açık, 1 sımsıkı. */ yum?: number;
  /** Bu adımda olan: irkilme ya da dışarıdan istenen kırpma. */ olay?: 'irkil' | 'kirp' | null;
}
export interface GozDurum { /** Işık ekseni, başa göre (derece). */ x: number; y: number; /** Göz uzayı → yuva. */ don: [V3, V3, V3]; /** Bu gözün kendi kapağı (mm) ve kapanması (0–1); yoksa iki gözün ortak sayısı. */ ust?: number; alt?: number; altYan?: number; kapali?: number }
export interface BakisCikti {
  /** Görme ekseni (başa göre, iki gözün ortası) ve baş açısı. */ goz: [number, number]; bas: [number, number]; L: GozDurum; R: GozDurum;
  /** Üst kapağın dinlenme yerinden inişi, alt kapağın yükselişi, alt kapağın yana kayması (mm). */ ust: number; alt: number; altYan: number;
  /** Kapanma payı 0–1 (yalnız kırpma). */ kirpma: number; /** Göz bebeği yarıçapı (mm), iki göz aynı. */ rp: number; /** Kaşın bakışla gidişi, mm (eksi iner). */ kas: number; /** Kısma, yumuşatılmış. */ kisma: number;
  sicrama: boolean; /** İmleçten kısa bir an kaçtı: baş katılmaz. */ kacamakta: boolean; hedefte: 'fare' | 'kamera' | 'kacis';
}
/** Görme ekseni – ışık ekseni (kappa): ışık ekseni 5,5° dışa, 1,5° aşağı (hedef adamın 12 iris merkezinden; erişkinde 4–8°). HER: 3.2 and 0.2, from where her irises sit between her lids in the front picture. */ export const KAPPA: [number, number] = [3.2, 0.2];
const YAS = 58, SINIR = 35, RAHAT = 18, DER = 180 / Math.PI, GOZ: Record<'L' | 'R', V3> = { L: [0.0322, 0.0167, 0.0750], R: [-0.0312, 0.0154, 0.0752] };

/** Sıçrama süresi (sn), genlik derece: 30 + 2,4·A ms, en çok 80 (30–80 ms; 25 ms'den kısası 60 kare/sn'de tek karelik sıçrama görünür). */ export const sicramaSure = (A: number): number => Math.min(80, 30 + 2.4 * A) / 1000;
/** Sıçramanın yol payı 0–1, u = t/T. Hız ∝ s^a (1−s)^b, a + b = 2,6; tepe anı ≤ 10°'de 0,45, ≥ 50°'de 0,20. */
const TABLO = new Map<number, Float64Array>();
export function sicramaYol(u: number, A: number): number {
  const p = Math.round((0.45 - 0.25 * kis((A - 10) / 40)) * 40) / 40; let t = TABLO.get(p);
  if (!t) { t = new Float64Array(65); const a = 2.6 * p, b = 2.6 - a, n = 8; for (let i = 1; i <= 64; i++) { let s = 0; for (let k = 0; k < n; k++) { const q = (i - 1 + (k + 0.5) / n) / 64; s += q ** a * (1 - q) ** b; } t[i] = t[i - 1] + s; } for (let i = 0; i <= 64; i++) t[i] /= t[64]; TABLO.set(p, t); }
  const x = kis(u) * 64, i = Math.min(63, Math.floor(x)); return t[i] + (t[i + 1] - t[i]) * (x - i);
}
/** Stüdyo ışığının göze gelen akısı: hedef portrede bebek çapı ~3,2 mm. */
export const SAHNE_F = 6e4;
/** Göz bebeği çapı, mm (Watson-Yellott 2012 biçimi, yaşla). F = cd/m² × derece². */
export function gozBebegi(F: number, yas = YAS): number { const p = (F / 846) ** 0.41, D0 = 7.75 - 5.75 * (p / (p + 2)); return D0 + (yas - 28.58) * (0.02132 - 0.009562 * D0) + 0.0025 * Math.max(0, yas - 58) - 0.0068 * Math.min(40, Math.max(0, 58 - yas)) - 0.6 * Math.max(0, 1 - Math.abs(yas - 30) / 24) /* hers, measured on the portrait: 3.3 mm */; /* yakın hedef portrelerden ölçüldü (karanlık yuvarlağın alanı): çap 8'de 4,0, 24'te 3,9, 90'da 3,7 mm */ }
/** Kırpmanın kapanma payı; t sn. 130 ms kapanır, beklemez (0,9 üstünde ~55 ms kalır), 190 ms’de onda dokuzu açılır (100–150 / 150–250 ms). `agir`: yaşlıda her şey bu kat uzar. */
export const KIRPMA = { kapan: 0.134, bekle: 0.004, acil: 0.300 } as const;
export function kirpmaYol(t: number, agir = 1): number { t /= agir; const { kapan, bekle, acil } = KIRPMA; if (t <= 0) return 0; if (t < kapan) { const u = t / kapan; return u * u * (1.95 - 0.95 * u); } if (t < kapan + bekle) return 1; const s = (t - kapan - bekle) / 0.064; return s * 0.064 >= acil * 1.6 ? 0 : (1 + 0.5 * s) * Math.exp(-s); } // sıfır hızla başlar: kapak "fırlamaz"; dipte sekerek döner (yumuşak dönüşte göz ~120 ms kapalı kalıyor, "ağır" okunuyordu)
/** Kırpmanın dibi (1/120 sn adım). */ const DIP = 120 * (KIRPMA.kapan + KIRPMA.bekle / 2);
/** Kapağın bakışla gidişi (mm): küre üstünde 0,209 mm/derece. Aşağı 0,9, yukarı 0,8; alt kapak aşağı bakışta 0,45. */
export function kapakBakis(y: number): { ust: number; alt: number; /** kaş */ kas: number } { return { ust: -y * 0.209 * (y < 0 ? 0.9 : 0.8), alt: y * 0.209 * (y < 0 ? 0.45 : 0.12), kas: y * (y < 0 ? 0.075 : 0.11) }; }

/** Dünya noktasına bakış açısı (derece), `o`dan. */
const aci = (p: V3, o: V3): [number, number] => { const d: V3 = [p[0] - o[0], p[1] - o[1], p[2] - o[2]]; return [Math.atan2(d[0], d[2]) * DER, Math.atan2(d[1], Math.hypot(d[0], d[2])) * DER]; };
const ORTA: V3 = [0.0005, 0.016, 0.0751];

/** Yaşa göre bakış ve kırpma çarpanları (58: 1; `huy/mizac.ts` YAS_HUY). */ export interface BakisYas { gozDur: number; gozIlgi: number; gozGec: number; kacamak: number; kirpAra: number; kirpAgir: number }
export class Bakis {
  private r: () => number; private t = 0;
  /** Bakış (dünyada, derece; iki gözün ortası): sıçramaların hedefi ve şimdiki yer. */ private yer: [number, number] = [0, 0]; private uzak = 1.5;
  private sic: { bas: [number, number]; son: [number, number]; t0: number; T: number; A: number } | null = null; private sonSic = -1; private duzelt: { t: number; h: [number, number] } | null = null;
  private bas: [number, number] = [0, 0]; private basHiz: [number, number] = [0, 0]; private suz: [number, number] = [0, 0]; private mikro = 0.6; /** Duran başın salınımı (derece) ve kapağın kıpırtısı (mm). */ private salin: [number, number] = [0, 0]; private salinY: [number, number] = [0, 0]; private kapakGur = 0; private kapakHam = 0; private sonKirp = 0;
  private ilgi: 'fare' | 'kamera' | 'kacis' = 'kamera'; private ilgiSon = 3; private kacis: [number, number] = [0, 0]; private ucgen: [number, number] = [0, 0]; private ucgenSon = 0; private sonFare = -9; private fare: V3 | null = null; private fareAci: [number, number] = [0, 0]; private fareHiz: [number, number] = [0, 0]; private gor: [number, number] | null = null; private hataBas = -1; private tekrar: { t: number; a: [number, number] }[] = []; private bikti = 0; private durdu = true;
  private kirp: { t0: number; g: number; /** süre çarpanı: çoğu olağan, ara sıra biri ağır; dip bir adıma denk gelir ki kapak gerçekten kapansın */ s: number } | null = null; private sonraki = 2.4; private D = 3.3; private gurP = [0, 0, 0]; private kapakY = 0; private kisY = 0; private gec: [number, number][] = []; /** Son irkilme anı. */ private irk = -9; /** Son büyük sıçrama: göz bir yerde en az ~0,24 sn durur (0,15 sn'de gidip dönen bakış yay gibi görünüyordu). */ private sonBuyuk = -9;
  private yas: number; constructor(tohum: number, yas = YAS) { this.r = rasgele(tohum ^ 0xba515); this.yas = yas; this.D = gozBebegi(SAHNE_F, yas); }
  /** Yaş kaydırıcısı: göz bebeği yaşla küçülür. */ yasla(yas: number, y?: BakisYas): void { this.yas = yas; if (y) this.Y = y; } private Y: BakisYas = { gozDur: 1, gozIlgi: 1, gozGec: 1, kacamak: 1, kirpAra: 1, kirpAgir: 1 };
  /** İzlerken arada başka yere kısa bakış: ne zaman, bitişi, yeri. */ private kac: { ne: number; son: number; h: [number, number] } = { ne: 3.5, son: -9, h: [0, 0] };
  /** Olağan aralık (ortalama 7,4 sn, σ 0,6); huyun ve bakışın kırpmalarıyla birlikte dakikada 10–15. */ private aralik(): number { return Math.exp(Math.log(7.4) - 0.18 + 0.6 * gauss(this.r)) * this.Y.kirpAra; }
  /** İlk izlenim (`huy.ts` karsila): 0,8 sn'de tek tam kırpma, sonra ~4 sn yok. */ karsila(): void { this.kars = this.t; this.sonraki = this.t + 0.8; } private kars = -9; private get karsiliyor(): boolean { return this.t - this.kars < 3.3; }
  private kirpBasla(tam = false): void { if (this.kirp) return; const kars = this.karsiliyor, q = this.r(), g = tam || kars || q < 1 - 0.12 * this.Y.kirpAra /* seyrek kırpan yaşlıda payı büyük, sayısı aynı */ ? 1 : 0.62 + 0.2 * this.r() /* yarım: seyrek ve derin; yarıda asılı kapak uykulu duruyordu */; this.kirp = { t0: this.t, g, s: Math.round(DIP * this.agir * (1 + 0.26 * this.r() ** 3)) / DIP }; const cift = g === 1 && !this.ikinci && this.r() < 0.13 && !kars; this.ikinci = cift; this.sonraki = kars ? this.kars + 4 + 2 * this.r() : this.t + (cift ? this.agir * (0.56 + 0.18 * this.r()) : Math.max(0.9, this.aralik())); }
  /** Son kırpma çiftin ilki mi; yaşlıda kapağın ağırlığı. */ private ikinci = false; private get agir(): number { return this.Y.kirpAgir; } /* 0,3 iken 90 yaşta kapanma 174 ms sürüyordu; istenen 100–150 ms */
  private sicra(h: [number, number], eksik = true): void {
    const A = Math.hypot(h[0] - this.yer[0], h[1] - this.yer[1]); if (A < 0.05) return; const k = eksik && A > 4 ? 0.95 - 0.03 * this.r() : 1, son: [number, number] = [this.yer[0] + (h[0] - this.yer[0]) * k, this.yer[1] + (h[1] - this.yer[1]) * k];
    this.sic = { bas: [...this.yer], son, t0: this.t, T: sicramaSure(A * k), A: A * k }; this.sonSic = this.t; if (A > 3) this.sonBuyuk = this.t; if (k < 1) this.duzelt = { t: this.t + this.sic.T + 0.15, h }; if (A > 20 && this.t - this.sonKirp > 2.5 && this.r() < 0.6 && !this.karsiliyor) this.kirpBasla(); // art arda kırpmasın
  }
  /** İmleci izlerken arada (olağanda 4–9 sn'de bir) 0,3–0,6 sn bakanın yüzüne ya da yana kayar, geri döner. İmleç hızlıyken, elle tutulurken olmaz. */
  private kacamak(g: BakisGirdi, kamA: [number, number]): boolean {
    const { t, kac } = this; if (!g.isaret) { kac.son = -9; kac.ne = Math.max(kac.ne, t + 2); return false; } if (t < kac.son) return true; if (kac.son > 0) { kac.son = -9; this.hataBas = t - 1; return false; }
    if (t < kac.ne || this.sic || Math.hypot(...this.fareHiz) > 25) return false; const r = this.r, s = r() < 0.5 ? -1 : 1; kac.ne = t + (4 + 5 * r()) / this.Y.kacamak; kac.son = t + (0.3 + 0.3 * r()) * this.Y.gozDur;
    const yuze: [number, number] = [kamA[0] + 1.2 * s, kamA[1] + 0.5]; kac.h = r() < 0.5 && Math.hypot(yuze[0] - this.fareAci[0], yuze[1] - this.fareAci[1]) > 4 ? yuze : [this.fareAci[0] + s * (5 + 7 * r()), this.fareAci[1] - 4 + 7 * r()]; this.hataBas = t - 1; return true;
  }
  adim(dt: number, g: BakisGirdi): BakisCikti {
    const r = this.r; this.t += dt; const t = this.t;
    // — 1. Fare: kıpırtı, hız, ilgi.
    if (g.hedef) {
      const h = g.hedef, d = Math.hypot(h[0] - ORTA[0], h[1] - ORTA[1], h[2] - ORTA[2]), a = aci(h, ORTA); if (this.fare) {
        const yol = Math.hypot(h[0] - this.fare[0], h[1] - this.fare[1], h[2] - this.fare[2]); if (yol > 0.02 * dt) { this.sonFare = t; } else if (t - this.sonFare > 0.15 && !this.durdu) { // hareket bitti: aynı yere üçüncü kez mi?
          this.durdu = true; this.tekrar = this.tekrar.filter((q) => t - q.t < 8); this.tekrar.push({ t, a }); if (this.tekrar.filter((q) => Math.hypot(q.a[0] - a[0], q.a[1] - a[1]) < 3).length >= 3) { this.bikti = t + 4 + 3 * r(); this.tekrar = []; } } if (yol > 0.02 * dt) this.durdu = false;
        const d0 = Math.hypot(this.fare[0] - ORTA[0], this.fare[1] - ORTA[1], this.fare[2] - ORTA[2]), e = 1 - Math.exp(-dt / 0.05); for (const q of [0, 1] as const) this.fareHiz[q] += ((a[q] - this.fareAci[q]) / dt - this.fareHiz[q]) * e;
        if (d < 0.25 && (d0 - d) / dt > 1.5 && t - this.irk > 1.2) { this.irk = t; this.kirpBasla(true); } else if (d < 0.06 && t - this.irk > 2.5) { this.irk = t; this.kirpBasla(); }
      } else this.sonFare = t; this.fare = h; this.fareAci = a;
    } else { this.fare = null; this.fareHiz = [0, 0]; }
    if (g.olay === 'irkil') { this.irk = t; this.kirpBasla(true); } else if (g.olay === 'kirp' && t - this.sonKirp > 2 && !this.karsiliyor) this.kirpBasla(true);
    // Fare 2 sn kıpırdamazsa ilgi düşer: kamera 3,3 ± 0,7 sn, sonra 0,6–1,5 sn kaçırma.
    const canli = this.fare !== null && t - this.sonFare < 2 && t > this.bikti;
    if (canli) { if (this.ilgi !== 'fare') { this.ilgi = 'fare'; this.hataBas = t; } }
    else if (this.ilgi === 'fare' || t > this.ilgiSon || g.gulen && this.ilgi === 'kacis') { if (this.ilgi === 'kamera' && !g.gulen) { this.ilgi = 'kacis'; this.ilgiSon = t + (0.5 + 0.8 * r()) * this.Y.gozIlgi; const q = r(), s = r() < 0.5 ? -1 : 1; this.kacis = q < 0.6 ? [s * (6 + 7 * r()), -2 + 4 * gauss(r) * 0.6] : q < 0.9 ? [s * 5 * r(), -(6 + 6 * r())] : [s * 6 * r(), 5 + 3 * r()]; } else { this.ilgi = 'kamera'; this.ilgiSon = t + kis(6.5 + 2 * gauss(r), 3.2, 12) * this.Y.gozIlgi; } this.ucgenSon = 0; }
    // — 2. Bakılacak yön (dünya, derece).
    const kamA = aci(g.kamera, ORTA); let h: [number, number], uz: number, gecikme = 0.2 * this.Y.gozGec;
    if (this.ilgi === 'fare' && this.fare && this.kacamak(g, kamA)) { h = this.kac.h; uz = 1.2; gecikme = 0.02; }
    else if (this.ilgi === 'fare' && this.fare) { h = this.fareAci; uz = Math.max(0.4, Math.hypot(this.fare[0] - ORTA[0], this.fare[1] - ORTA[1], this.fare[2] - ORTA[2])); }
    else {
      // Bakan kişinin göz–göz–ağız üçgeninde dolaşır, durak 250–600 ms: hiçbir an 700 ms'den uzun tam sabit değil.
      if (t > this.ucgenSon) { const q = Math.floor(3 * r()); this.ucgen = [[-1.5, 0.6], [1.5, 0.6], [0, -1.6]][q].map((v) => v + 0.2 * gauss(r)) as [number, number]; this.ucgenSon = t + (0.22 + 0.5 * r() * r() + 0.1 * r()) * this.Y.gozDur; }
      h = this.ilgi === 'kamera' ? [kamA[0] + this.ucgen[0], kamA[1] + this.ucgen[1]] : [kamA[0] + this.kacis[0] + 0.5 * this.ucgen[0], kamA[1] + this.kacis[1] + 0.5 * this.ucgen[1]]; uz = this.ilgi === 'kamera' ? Math.max(0.4, Math.hypot(g.kamera[0], g.kamera[1], g.kamera[2] - 0.0746)) : 2; gecikme = 0.02;
    }
    this.uzak += (uz - this.uzak) * (1 - Math.exp(-dt / 0.12));
    // — 3. Sıçrama, izleme, mikro sıçrama, süzülme.
    const hiz = Math.hypot(...this.fareHiz);
    if (this.sic) { const s = this.sic, u = (t - s.t0) / s.T, k = sicramaYol(u, s.A); this.yer = [s.bas[0] + (s.son[0] - s.bas[0]) * k, s.bas[1] + (s.son[1] - s.bas[1]) * k]; if (u >= 1) this.sic = null; }
    else {
      const e: [number, number] = [h[0] - this.yer[0], h[1] - this.yer[1]], hata = Math.hypot(...e), izle = this.ilgi === 'fare' && t >= this.kac.son && hiz > 0.8 && hiz < 90, kazanc = (0.95 - 0.35 * kis((hiz - 25) / 60)) * (1 - 0.08 * kis(0.5 + this.gurP[2])); /* dikkat dalgalanır: geride kalır, küçük sıçramayla yetişir */ /* düzgün izleme 90°/sn'ye dek, hızlandıkça geride kalır; açığı yakalama sıçraması kapatır */ if (hata > (this.ilgi === 'fare' ? 1.3 : 0.35)) { if (this.hataBas < 0) this.hataBas = t + (this.ilgi === 'fare' ? 0.03 * gauss(r) : 0); } else this.hataBas = -1;
      if (izle) { this.gor ??= [0, 0]; for (const q of [0, 1] as const) { this.gor[q] += (this.fareHiz[q] * kazanc - this.gor[q]) * (1 - Math.exp(-dt / 0.07)); this.yer[q] += this.gor[q] * dt; } } else this.gor = null;
      if (this.duzelt && t > this.duzelt.t) { const d = this.duzelt.h; this.duzelt = null; if (hiz < 30 && Math.hypot(d[0] - h[0], d[1] - h[1]) < 3) this.sicra(h, false); }
      else if (this.hataBas >= 0 && t - this.hataBas > gecikme && t - this.sonSic > 0.15 && (hata < (this.ilgi === 'fare' ? 3 : 1.5) || t - this.sonBuyuk > 0.28) && (this.ilgi !== 'fare' || hiz < 120)) { this.sicra(h); this.hataBas = -1; this.mikro = t + (0.35 + 0.6 * r()) * this.Y.gozDur; }
      else if (t > this.mikro) { const b = r() * 2 * Math.PI, A = this.ilgi === 'fare' && g.isaret ? 0.3 + 0.7 * r() : this.ilgi === 'fare' && r() < 0.4 && hiz < 2 ? 0.6 + 0.8 * r() : 0.2 + 0.4 * r(); /* duran nesnenin çevresinde de gezinir */ this.sicra(hata > 0.15 && hata < 1.5 ? [this.yer[0] + e[0] * 0.8, this.yer[1] + e[1] * 0.8] : [this.yer[0] + A * Math.cos(b), this.yer[1] + A * Math.sin(b) * 0.6], false); this.mikro = t + (0.45 + 0.5 * r()) * this.Y.gozDur; }
    }
    for (const q of [0, 1] as const) { this.suz[q] += -this.suz[q] * dt / 0.8 + 0.12 * Math.sqrt(dt) * gauss(r); }
    // — 4. Baş payı: göz ±18° içindeyse yalnız göz; ötesi 0,7 pay, gözden 50 ms sonra, yaylı (400–700 ms). Göz karşı döner.
    this.gec.push([...this.yer]); const N = Math.max(1, Math.round(0.05 / dt)); while (this.gec.length > N) this.gec.shift(); const eski = this.gec[0], bh = [0, 1].map((q) => { const v = eski[q], s = q ? 12 : RAHAT; return Math.sign(v) * (0.24 * Math.max(0, Math.min(Math.abs(v), s) - 2) + (this.ilgi === 'fare' ? 0.65 : 0.45) * Math.max(0, Math.abs(v) - s)); }); // rahat açının içinde de baş küçük payla katılır
    for (const q of [0, 1] as const) { const w = 7.5; this.basHiz[q] += (w * w * (bh[q] - this.bas[q]) - 2 * w * this.basHiz[q]) * dt; this.bas[q] += this.basHiz[q] * dt; this.salin[q] += -this.salin[q] * dt / 5 + (q ? 0.38 : 0.55) * Math.sqrt(2 * dt / 5) * gauss(r); }
    for (const q of [0, 1] as const) this.salinY[q] += (this.salin[q] - this.salinY[q]) * (1 - Math.exp(-dt / 0.9));
    const bas: [number, number] = [this.bas[0] + this.salinY[0], this.bas[1] + this.salinY[1] + 0.22 * Math.sin(2 * Math.PI * 0.24 * t)]; // nefes; göz karşı döner, bakış yerinde kalır
    // — 5. Kırpma.
    if (t > this.sonraki && (!this.sic && (g.kisma ?? 0) < 0.4 || this.karsiliyor)) this.kirpBasla(); /* kısıkken yarım kırpma takılma gibi görünür */ let kp = 0; if (this.kirp) { kp = this.kirp.g * kirpmaYol(t - this.kirp.t0, this.kirp.s); if (t - this.kirp.t0 > 0.42 * this.kirp.s && kp < 0.03 || t - this.kirp.t0 > 0.7) this.kirp = null; } const yu = kis(g.yum ?? 0), kapan = Math.max(kp, yu);
    // — 6. Göz açıları: yakınsama, kappa, kırpmada 1,5° aşağı-içe.
    const goz: [number, number] = [kis(this.yer[0] + this.suz[0] - bas[0], -SINIR, SINIR), kis(this.yer[1] + this.suz[1] - bas[1], -28, 25)];
    const tek = (yan: 'L' | 'R'): GozDurum => { const s = yan === 'L' ? 1 : -1, m = this.yon(goz, this.uzak, GOZ[yan]), x = m[0] + s * (KAPPA[0] - 1.0 * kp), y = m[1] + KAPPA[1] - 1.1 * kp; return { x, y, don: gozDon(x, y) }; }, L = tek('L'), R = tek('R');
    // — 7. Kapaklar: bakışla neredeyse birlikte gider (12 ms); kırpma üstüne biner.
    this.kapakY += (goz[1] - this.kapakY) * (1 - Math.exp(-dt / 0.012)); const kb = kapakBakis(this.kapakY), acik = Math.max(0, 9.3 - kb.ust), irk = Math.exp(-(t - this.irk) / 0.5) * (t - this.irk < 3 ? 1 : 0), oyna = (0.6 * this.kapakGur + 0.12 * (1 - Math.exp(-(t - this.sonKirp) / 5))) * (1 - kapan) /* 0,35 mm ağırlaşma uykulu gösteriyordu */, ust = kb.ust + kapan * acik - 0.5 * irk * (1 - kapan) + oyna, alt = kb.alt + kp * 1.5 + yu * 2;
    this.kapakHam += -this.kapakHam * dt / 1.6 + 0.2 * Math.sqrt(2 * dt / 1.6) * gauss(r); this.kapakGur += (this.kapakHam - this.kapakGur) * (1 - Math.exp(-dt / 0.35)); /* süzülmeden kapak ve kaş kare kare titriyordu */ this.kisY += (kis(g.kisma ?? 0) - this.kisY) * (1 - Math.exp(-dt / 0.09)); if (kapan > 0.3) this.sonKirp = t; // kapak iki kırpma arasında yavaşça ağırlaşır, hafifçe oynar
    // — 8. Göz bebeği: gecikme yerine süzgeç; daralma τ 0,25, genişleme τ 1,2 sn (son %30'da 4 sn); ilgi, sıkıntı, irkilme, hippus.
    if (g.F !== undefined) this.refleks(dt, g.F, irk, g.sikinti ?? 0); else {
    const hed = gozBebegi(SAHNE_F, this.yas) + (this.ilgi === 'fare' ? 0.3 : 0) - 0.1 * (g.sikinti ?? 0) + 0.6 * irk, f = hed - this.D, tau = f < 0 ? 0.25 : Math.abs(f) < 0.15 ? 4 : 1.2; this.D += kis(f * (1 - Math.exp(-dt / tau)), -4 * dt, 2 * dt); }
    [0.10, 0.28, 0.9].forEach((T, i) => { this.gurP[i] += -this.gurP[i] * dt / (T * 6) + Math.sqrt(2 * dt / (T * 6)) * gauss(r); }); const hip = 0.10 * (0.55 * this.gurP[1] + 0.83 * this.gurP[2]) * (g.F === undefined ? 1 : Math.max(0.3, kis((this.D - 1.8) / 2))) /* dar bebekte dalga küçülür */;
    return { goz, bas, L, R, ust, alt, altYan: 0.8 * kis(goz[0] / 30, -1, 1) + 2.4 * kp, kirpma: kapan, kisma: kis(this.kisY + 0.05 * kis(0.5 + 0.9 * this.gurP[2]) * (1 - kapan)), /* kas hiç tam durmaz */ rp: kis((this.D + hip) / 2, 0.9, 3.9), kas: kb.kas + 1.6 * this.kapakGur + 0.35 * this.salinY[1] + 0.8 * irk - 0.7 * kp /* 1,7 iken her kırpma alnı ve saç dibini 0,7 mm çekip bırakıyordu: titreme gibi */ - 2.2 * yu, kacamakta: t < this.kac.son, sicrama: this.sic !== null && this.sic.A > 0.6, hedefte: this.ilgi };
  }
  /** Son 0,27 sn'nin akısı: [an, F]. */ private akis: [number, number][] = []; /** Gevşeme 0–1: ışık sürdükçe büyür. */ private gevse = 0;
  /**
   * IŞIK REFLEKSİ (yalnız `F` verilince; el feneri, loş stüdyo): bebek ışığa 0,23 sn sonra karşılık verir (90'da 0,27), hızla daralır (τ 0,25 sn; tavan 4 mm/sn, yaşla düşer:
   * 8 ve 24'te 1, 58'de 0,85, 90'da 0,65), ışık çekilince 1–1,5 sn'de açılır (ziyaretçi görsün diye; gerçekte 3–4 sn; yaşlıda daha ağır). Bol ışıkta ilgi ve irkilme bebeği az oynatır.
   */
  private refleks(dt: number, F: number, irk: number, sikinti: number): void {
    const { akis: A, t, yas } = this, y = kis((yas - 58) / 32), gec = 0.23 + 0.04 * y, tavan = 1 - 0.15 * kis((yas - 24) / 34) - 0.2 * y; A.push([t, F]); while (A.length > 1 && A[1][0] <= t - gec + 1e-9) A.shift();
    const ham = gozBebegi(A[0][1], yas), oyna = kis((ham - 2.1) / 1.8), dar = Math.max(0, gozBebegi(7200, yas) - ham); this.gevse += ((dar > 0.3 ? 1 : 0) - this.gevse) * (1 - Math.exp(-dt / (dar > 0.3 ? 4 : 1.5))); /* uzun ışıkta daralmanın %8'i geri açılır; karanlıkta sıfırlanır */ const hed = Math.max(1.8, ham + 0.08 * dar * this.gevse ** 2 + ((this.ilgi === 'fare' ? 0.3 : 0) + 0.6 * irk) * oyna - 0.1 * sikinti * oyna), f = hed - this.D, tau = f < 0 ? 0.25 : (0.36 + 0.24 * (1 - kis((f - 0.1) / 0.5))) * (1 + 0.4 * y);
    this.D += kis(f * (1 - Math.exp(-dt / tau)), -4 * tavan * dt, 2.6 * tavan * dt);
  }
  /** Ortadan `a` yönünde `uz` metredeki noktaya, tek gözden bakış (yakınsama buradan çıkar). */
  private yon(a: [number, number], uz: number, o: V3): [number, number] { const x = a[0] / DER, y = a[1] / DER; return aci([ORTA[0] + uz * Math.sin(x) * Math.cos(y), ORTA[1] + uz * Math.sin(y), ORTA[2] + uz * Math.cos(x) * Math.cos(y)], o); }
}
