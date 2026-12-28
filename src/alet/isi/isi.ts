/**
 * ORTAM SICAKLIĞI → bedenin yavaş sinyalleri. Saf: kart ve saat yok, aynı girdi aynı sonuç.
 * Her sinyal: smoothstep(başlar → tam), GELİŞTE gecikme, geliş ve gidişte ayrı τ. Gecikme hedefin son `gecikme` sn'deki en küçüğüdür: yükseliş o kadar geç başlar, düşüş hemen; kaydırıcı ağır ağır çekilince de aynı kural.
 * `soluk`: 0–1, sıklık çarpanı 1 + 0,35·soluk. `kar` ve `bugu` havanındır, çocukta da işler (birikmeyi `kar` parçası `cocuk` ile kapatır); öbürleri bedenin. 90'ın titreme genliği (×0,7) huyda.
 */
import { cocukPay, type Isi, type IsiHal } from '../tur.ts';

export const ORTA = 21, BAND = 0.25, EN_SOGUK = -15, EN_SICAK = 45;
const kis = (x: number, a: number, b: number): number => Math.max(a, Math.min(b, x)), yum = (a: number, b: number, x: number): number => { const t = kis((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, karis = (a: number, b: number, t: number): number => a + (b - a) * t;
type Ad = 'usu' | 'bunal' | 'al' | 'nem' | 'soluk' | 'ter' | 'sol' | 'bugu' | 'tuy' | 'burun' | 'titre' | 'gozyasi' | 'kar';
/** başlar °C, tam °C, gecikme sn, τ gelir, τ gider. `konfor` = bunal − usu. */
export const TABLO: Record<Ad, readonly [number, number, number, number, number]> = {
  usu: [21, 10, 1, 2, 3], bunal: [21, 32, 1, 2, 3], al: [21, 40, 0.5, 11, 10.5], nem: [24, 34, 0.6, 1.2, 6], soluk: [26, 43, 2, 3, 5], ter: [28, 42, 1.6, 1.1, 1], sol: [21, 4, 2, 2, 4],
  bugu: [11, -2, 0.3, 0.3, 0.3], tuy: [15, 3, 1.5, 0.8, 3], burun: [12, -8, 3, 4, 8], titre: [9, -12, 1.5, 1.2, 3], gozyasi: [4, -15, 6, 6, 6], kar: [2, -15, 0, 2, 2],
};
const ADLAR = Object.keys(TABLO) as Ad[], ISIK = 1.5;
/** Çocuğun payı (`cocukPay` = 1): 0 → o sinyal hiç yok. Burun 0,35: yumuşak tavan erişkini daha çok kısar, 0,4 ile artış erişkininkinin 0,49'u çıkıyordu (sınır 0,45). Üşümesi yarım: omuz kısmaz, neşelidir. */
const COCUK: Partial<Record<Ad, number>> = { usu: 0.5, bunal: 0.5, al: 0.35, nem: 0.4, soluk: 0, ter: 0.25, sol: 0, tuy: 0, burun: 0.35, titre: 0, gozyasi: 0 };
/** Sıcakta al basmanın yaş payı: hedef resimde 58 ve 90'ın teni neredeyse kuru rengindedir (24'ün artışının ~%35'i; kan yumuşak tavanlı olduğundan pay 0,2). Al 25–40 sn'de yavaş gelir, geç söner. */
const alPay = (y: number): number => karis(1, 0.2, yum(24, 55, y));
/** Terin yaş payı: 24'e dek 1, 58'de 0,85, 90'da 0,45 ve 1,4 kat geç. */
const terPay = (y: number): number => (y <= 58 ? karis(1, 0.85, yum(24, 58, y)) : karis(0.85, 0.45, yum(58, 90, y))), terGec = (y: number): number => karis(1, 1.4, yum(58, 90, y));
/** Sıcakta solumanın yaş payı: 58'e dek 1, 90'da 0,3. Ağzı açan, kapağı indiren, üfleten bu işarettir; 90'da tam gelince bitkin duruyordu (istenen: sakin, zorlanma yok). */
const solukPay = (y: number): number => karis(1, 0.3, yum(58, 90, y));

/** Son 12,8 sn'nin en soğuk ve en sıcak hedefi, 0,05 sn'lik gözlerde. */
const GOZ = 0.05, NG = 256;

export function isiKur(): Isi {
  const mn = new Float64Array(NG).fill(ORTA), mx = new Float64Array(NG).fill(ORTA), v = Object.fromEntries(ADLAR.map((a) => [a, 0])) as Record<Ad, number>;
  let bas = 0, birik = 0, C = ORTA, istek = ORTA, sure = 0, taraf = 0, ilik = 0, ferah = 0;
  const pencere = (sn: number, sicak: boolean): number => { const n = Math.min(NG - 1, Math.round(sn / GOZ)); let r = istek; for (let i = 0; i < n; i++) { const j = (bas - i + NG) % NG; r = sicak ? Math.min(r, mn[j]) : Math.max(r, mx[j]); } return r; };
  const git = (x: number, hedef: number, gelir: number, gider: number, dt: number): number => { const y = hedef + (x - hedef) * Math.exp(-dt / (hedef > x ? gelir : gider)); return hedef === 0 && y < 0.001 ? 0 : y; };

  const ilerle = (dt: number, yas: number, su: number, fon: number): void => {
    birik += dt; while (birik >= GOZ) { birik -= GOZ; bas = (bas + 1) % NG; mn[bas] = mx[bas] = istek; } mn[bas] = Math.min(mn[bas], istek); mx[bas] = Math.max(mx[bas], istek);
    const orta = Math.abs(istek - ORTA) <= BAND, yeni = orta ? 0 : Math.sign(istek - ORTA), c = cocukPay(yas); sure = yeni && yeni === taraf ? sure + dt : 0; taraf = yeni;
    C = orta && Math.abs(C - ORTA) < 0.024 ? ORTA : (orta ? ORTA : istek) + (C - (orta ? ORTA : istek)) * Math.exp(-dt / ISIK);
    // Yüze değen ılık su ve fön: soğukta ısıtır (su 8°'nin altında ılık sayılır), sıcakta ferahlatır.
    ilik = git(ilik, Math.max(su * yum(8, 5, C), fon * yum(21, 12, C)), 0.5, 4, dt); ferah = git(ferah, Math.max(0.7 * su, fon) * yum(23, 30, C), 0.8, 3, dt);
    for (const ad of ADLAR) {
      const [a, b, gec, gelir, gider] = TABLO[ad], sicak = b > a, hava = ad === 'kar' || ad === 'bugu', g = ad === 'ter' ? terGec(yas) : 1; let T = pencere(gec * g, sicak); if (!hava) T = karis(T, Math.max(T, 0), c); /* çocuğun duyduğu hiç 0°'nin altına inmez */
      let h = orta ? 0 : yum(a, b, T); if (!hava) h *= karis(1, COCUK[ad] ?? 1, c); if (ad === 'ter') h *= terPay(yas); else if (ad === 'al') h *= alPay(yas); else if (ad === 'soluk') h *= solukPay(yas);
      if (ad === 'titre') h *= 1 - ilik; else if (ad === 'usu') h *= 1 - 0.8 * ilik; else if (ad === 'sol' || ad === 'tuy') h *= 1 - 0.6 * ilik; else if (ad === 'bunal' || ad === 'ter') h *= 1 - 0.7 * ferah; else if (ad === 'soluk' || ad === 'nem') h *= 1 - 0.5 * ferah; else if (ad === 'al') h *= 1 - 0.25 * ferah;
      // Yaş çocuğa kayınca erişkinden kalan işaret (sulanan göz, solgunluk, hızlı soluk) saniyelerce sürmez: çocuğun tavanının üstü 0,25 sn'de iner. Erişkinde tavan 1: eskisiyle aynı.
      const sonme = ad === 'titre' ? karis(gider, 1.1, ilik) : gider, tavan = hava ? 1 : karis(1, COCUK[ad] ?? 1, c); v[ad] = git(v[ad], h, gelir * g, v[ad] > tavan ? karis(sonme, 0.25, c) : sonme, dt);
    }
  };
  return {
    adim(dt, hedefC, yas, yerel): IsiHal {
      if (Number.isFinite(hedefC)) istek = kis(hedefC, EN_SOGUK, EN_SICAK); const su = kis(yerel.su || 0, 0, 1), fon = kis(yerel.fon || 0, 0, 1);
      for (let k = kis(dt || 0, 0, 2); k > 1e-9; k -= GOZ) ilerle(Math.min(k, GOZ), yas, su, fon);
      const { usu, bunal, ...o } = v; return { C, sure, konfor: bunal - usu, ...o, ilik };
    },
  };
}
