/**
 * YÜKLEME ÇİZGİSİ (saf): açılışta biten işlerden ilerlemeyi ve o an ne hazırlandığını çıkarır. Saniyeleri sayfa verir (`adim`), biten işleri sahne işçisi söyler (`bitti`).
 * Kural: her işin beklenen bitiş anı var (bu makinede önceki ziyaretin ölçüsü; yoksa aşağıdaki çizelge). Makinenin hızı biten işlerden okunur. Çizgi, kalan sürenin tamamında sona varacak hızla yürür: hiç geri gitmez.
 * İş beklenenden uzun sürerse kalan süre geçenin en az üçte biri sayılır: çizgi yavaşlar ama durmaz, dakikalarca %99'da beklemez. Sayı ancak her şey bitince 100 olur.
 */
export type YukSoz = 'yuz' | 'sac' | 'goz' | 'agiz' | 'dokunma' | 'yas' | 'alet' | 'deri' | 'isik';
/** İş → [ilk ziyarette bittiği an, sonraki ziyarette, sn (betik başlayalı; RTX 4060 Ti, 16 iz; 28.12.2026, ortancalar), sözü (ekran okuyucu)]. İlk sütun gerçek ilk ziyaretçinin: tarayıcı da ekran kartının sürücüsü de bu hatları ilk kez görüyor; sürücüsü tanıyorsa açılış üçte bir kısa sürer, sayı sonda hızlanır. */
export const ISLER = {
  bas: [1.6, 0.7, 'yuz'], dokunma: [19.1, 9.9, 'dokunma'], sac: [21.9, 12.2, 'sac'], yas: [22.5, 12.6, 'yas'], agiz: [22.5, 10.2, 'agiz'], goz: [22.6, 11.6, 'goz'], /* en uzunu: her yaşı ve açık aleti çizen dört parça; aletler onların ardından biter */ deri: [23.7, 10.4, 'deri'], alet: [23.7, 12.2, 'alet'],
} as const satisfies Record<string, readonly [number, number, YukSoz]>;
export type Is = keyof typeof ISLER; export type Sureler = Partial<Record<Is, number>>;
/** Bu tarayıcıda ölçü yokken ilk ziyaretin çizelgesi işlemcinin izine göre uzar: 50 sn'lik açılışta sayı yarı yolda %86'da duruyordu. */ export const izKati = (iz: number): number => (iz >= 16 ? 1 : iz >= 12 ? 1.25 : iz >= 8 ? 1.45 : 2.2);
/** Aşan işin en az kalanı: geçen sürenin payı. */ const ASAN = 0.3; /** Beklenen hıza güven, sn: ilk biten küçük iş hızı tek başına belirlemesin. */ const GUVEN = 4; /** Bitmeden görülecek en büyük pay. */ const EN_COK = 0.99; /** Söz en az bu kadar durur, sn. */ const SOZ_DUR = 1.4;
/** Sözlerin sırası: çizgi her sekizde bir ilerleyince sıradaki söylenir. İşler hep birlikte sürüyor; söylenen, o an gerçekten bitmemiş olanlardan biri. */ const SIRA: readonly Is[] = ['bas', 'goz', 'sac', 'agiz', 'dokunma', 'yas', 'deri', 'alet'];
export class Yukleme {
  /** Geçen süre, sn. */ t = 0; /** 0–1 */ pay = 0; readonly biten: Sureler = {}; private bek: Record<Is, number>; /** çizelgenin şu anki katı; 0: ölçü var ya da sonraki ziyaret, uzamaz */ private kati: number; private sozu: YukSoz = 'yuz'; private sozT = -9;
  constructor(onceki: Sureler = {}, sicak = false, /** `izKati`; yalnız ilk ziyaretin ölçüsüz çizelgesine */ kati = 1) { this.kati = sicak || Object.keys(onceki).length ? 0 : kati; this.bek = Object.fromEntries((Object.keys(ISLER) as Is[]).map((k) => { const v = onceki[k]; return [k, typeof v === 'number' && v > 0.05 && v < 600 ? v : ISLER[k][sicak ? 1 : 0] * (sicak || Object.keys(onceki).length ? 1 : kati)]; })) as Record<Is, number>; }
  /** Zayıf bilgisayar olduğu sonradan anlaşıldı (usul.ts): çizelge o kata uzar, sayı yavaşlar ama geri gitmez. */ uzat(kati: number): void { if (!this.kati || kati <= this.kati) return; for (const k of Object.keys(ISLER) as Is[]) if (k !== 'bas') /* işlemci işi, usulden önce başlar: kart zayıf diye uzamaz */ this.bek[k] *= kati / this.kati; this.kati = kati; }
  bitti(k: Is): void { if (k in ISLER) this.biten[k] ??= Math.max(this.t, 0.05); }
  /** Bu makine beklenenin kaç katı sürüyor. */ get kat(): number { let a = GUVEN, b = GUVEN; for (const [k, v] of Object.entries(this.biten) as [Is, number][]) { a += v; b += this.bek[k]; } return a / b; }
  /** Kalan süre, sn. */ get kalan(): number { const k = this.kat; let r = 0; for (const i of Object.keys(ISLER) as Is[]) if (!(i in this.biten)) r = Math.max(r, k * this.bek[i] - this.t, ASAN * this.t); return Math.max(r, 0.8); }
  /** `dt` sn ilerler; dönen pay hiç azalmaz. Uzun uyuyan sekme parça parça sayılır. */
  adim(dt: number): number { for (let k = Math.min(dt, 600); k > 0; k -= 0.25) { const d = Math.min(k, 0.25); this.t += d; this.pay = Math.min(EN_COK, this.pay + (1 - this.pay) * Math.min(1, d / this.kalan)); } return this.pay; }
  /** Sıradaki, henüz bitmemiş işin sözü (sırada kalmadıysa ondan öncekilerin sonuncusu). Ekranda yazmaz: ekran okuyucu yüzdeyle birlikte okur. */
  get soz(): YukSoz { if (this.t - this.sozT < SOZ_DUR) return this.sozu; const n = Math.min(SIRA.length - 1, Math.floor(this.pay * SIRA.length)), k = [...SIRA.slice(n), ...SIRA.slice(0, n).reverse()].find((i) => !(i in this.biten)), y: YukSoz = k ? ISLER[k][2] : 'isik'; if (y !== this.sozu) { this.sozu = y; this.sozT = this.t; } return this.sozu; }
}
/** Beklerken adamın altında duran sözler (dil.ts). */ export type BekleSoz = 'izle' | 'izleDokun' | 'resim' | 'resimDokun' | 'cizgi' | 'sonra' | 'yaslar';
/** Açılıştaki ad, betik başlayalı en az bu kadar durur, sn. Daha uzunu hızlı bilgisayarda son sözlerden birini düşürüyor. */ export const AD_SN = 2.5;
/** Son söz bu paydan sonra gelir ve ışığa dek durur. */ const SON_PAY = 0.8;
/** Çizginin oraya varmasına kalan, sn (tahmin). */ export const sonaDek = (y: { pay: number; kalan: number }): number => (y.pay >= SON_PAY ? 0 : (y.kalan * (SON_PAY - y.pay)) / (1 - y.pay));
/** SÖZLERİN SIRASI (saf): kalan süre sözlere bölünür, biri 4,5 sn'den az, 9 sn'den çok durmaz; sığmayan söylenmez. Zamanlayıcı yok: her karede sorulur. */
export class BekleSira {
  /** Ekrandaki söz; null: açılıştaki ad. */ soz: BekleSoz | null = null; private readonly sira: BekleSoz[]; private t = 0; private sure: number; private bitti = false;
  /** `bekle`: ilk söz en erken o kadar sonra, sn (açılıştaki ad okunsun). */ constructor(sira: readonly BekleSoz[], bekle = 0) { this.sira = [...sira]; this.sure = bekle; }
  /** Işık geliyor: yeni söz başlamaz. */ topla(): void { this.bitti = true; }
  adim(dt: number, y: { pay: number; kalan: number; biten?: Sureler }): BekleSoz | null {
    this.t += dt; if (this.bitti || this.soz === 'yaslar') return this.soz; const k = sonaDek(y), n = this.sira.length;
    if (y.pay >= SON_PAY || Object.keys(y.biten ?? {}).length > 3 /* dördüncü iş bitti: ışığa sürenin beşte biri kaldı */) { if (!this.soz || this.t >= 3) this.koy('yaslar', 0); } else if (n && this.t >= this.sure && k >= 4) this.koy(this.sira.shift()!, Math.min(9, Math.max(4.5, k / n)));
    return this.soz;
  }
  private koy(soz: BekleSoz, sure: number): void { this.soz = soz; this.t = 0; this.sure = sure; }
}
