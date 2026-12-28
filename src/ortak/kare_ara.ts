/**
 * UZUN İŞLEMCİ İŞİNİN ARALARI. Birkaç hesap `setTimeout(0)` ile art arda dönerken aynı iplikte çizilen kare sıraya giremiyordu: her adım 4–12 ms, ama kareler arası 0,4–1,2 sn (28.12 izi).
 * Bütün zincirler ortak saate bakar: son kareden bu yana `PAY` ms geçtiyse hepsi sıradaki kareyi bekler (en çok `EN_COK`), geçmediyse yalnız soluk alınır. Kare üst üste altı kez gelmediyse (arkadaki sekme) iş yarım saniye beklemeden yürür.
 */
const PAY = 24, EN_COK = 34 /* 100'dü: saniyede 15'ten az kare çizen cihazda iş hep bekliyor, ışık 1–3,5 sn geç geliyordu */; let son = 0, gelmeyen = 0, sira: { p: Promise<void>; gec(): void } | null = null;
const gec = (s: typeof sira, geldi: boolean): void => { const n = performance.now(); gelmeyen = geldi ? 0 : gelmeyen + 1; son = Math.max(son, n + (gelmeyen > 5 ? 500 : 0)); if (s && sira === s) { sira = null; s.gec(); } };
export const kareAra = (): Promise<void> => {
  if (typeof requestAnimationFrame !== 'function' || performance.now() - son < PAY) return new Promise((r) => setTimeout(r, 0));
  if (sira) return sira.p; let ac!: () => void; const s = (sira = { p: new Promise<void>((r) => { ac = r; }), gec: () => ac() }), z = setTimeout(() => gec(s, false), EN_COK); requestAnimationFrame(() => { clearTimeout(z); gec(s, true); /* geç kalan kare de karedir */ }); return s.p;
};
/** Adımlı hesabı, aralarını vererek bitirir. */
export const adimla = async <T>(a: Generator<unknown, T, void>): Promise<T> => { for (;;) { const r = a.next(); if (r.done) return r.value; await kareAra(); } };
