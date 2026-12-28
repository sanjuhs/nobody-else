/**
 * KIL YAMASI: `src/kil`e dokunmadan, derlenmeden hemen önce 'kil' metnine girer (`kopru.ts` kilTak). Saf metin işi.
 *   bag   `@bag var …` satırları group(1)'de 3'ten numara alır; iki yama aynı adı isterse bir kez bağlanır.
 *   kod   üst düzey bildirimler; aynı ad aynı metinle ikinci kez gelirse atılır (iki yama da `hava.wgsl`i olduğu gibi koyabilir), başka metinle gelirse o yama kapanır.
 *   gor   zincir: asıl `gor` → `gor0`, sonra her yamanınki sırayla, öncekinin sonucunu `t` olarak alır.
 *   degis `bul`, o ana dek yamalanmış metinde tam bir kez geçmeli. Aynı yere iki yama girecekse `koy`, `bul`u olduğu gibi içinde tutar.
 * Son `gor` her bağı durağan kullanır: aynı küme `donustur` ve `ayvaUret`e verilir, düzen 'auto' kullanılmayan bağı düşürür. Bu yüzden `degis` yalnız bu iki girişin yolunda bağ okuyabilir.
 */
import type { Bag, Gpu } from '../ortak/gpu.ts';
import type { KilYama } from './tur.ts';

const ILK = 3, sade = (s: string): string => s.replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, ' '), duz = (s: string): string => s.replace(/\s+/g, '');
/** Üst düzey bildirimler: [ad, metin]. */
function bildirimler(kod: string): [string, string][] {
  const s = sade(kod), o: [string, string][] = []; let d = 0, b = 0;
  for (let i = 0; i < s.length; i++) {
    if (s[i] === '{') d++; else if (s[i] === '}') d--; else if (s[i] !== ';') continue; if (d || s[i] === '{') continue; const m = s.slice(b, i + 1).trim(); b = i + 1; if (m === ';') continue;
    o.push([/\b(?:fn|struct|const|alias|override)\s+(\w+)|\bvar\s*(?:<[^>]*>)?\s*(\w+)/.exec(m)?.slice(1).find(Boolean) ?? m, m]);
  } return o;
}
/** Yamalanmış metin ve bağların adları (sırası numarası: 3, 4, …). Tutmayan yama tek başına atılır, `uyar` bir kez çağrılır. */
export function yamala(asil: string, yamalar: KilYama[], uyar: (s: string) => void): { kod: string; bag: string[] } {
  const GOR = 'fn gor('; if (!yamalar.length) return { kod: asil, bag: [] }; if (asil.split(GOR).length !== 2) { uyar('kıl yaması kapalı: gor yok'); return { kod: asil, bag: [] }; }
  let kod = asil.replace(GOR, 'fn gor0('), say = 0; const bag = new Map<string, string>(), ek: string[] = [], zincir: string[] = [], adlar = new Map(bildirimler(kod).map(([a, m]) => [a, duz(m)])); adlar.set('gor', '');
  for (const y of yamalar) try {
    let k = kod; for (const { bul, koy } of y.degis) { const p = k.split(bul); if (p.length !== 2) throw new Error(`"${bul.slice(0, 60)}" ${p.length - 1} kez geçiyor`); k = p.join(koy); }
    const b = new Map<string, string>(), yeni: [string, string][] = [], govde = sade(`${y.bag}\n${y.kod}`).replace(/@bag\s+var\s*(<[^>]*>)?\s*(\w+)\s*:\s*([^;]+);/g, (_, uzay: string | undefined, ad: string, tip: string) => { b.set(ad, `var${uzay ?? ''} ${ad}: ${tip.trim()};`); return ''; });
    for (const [ad, m] of b) { const v = bag.get(ad); if (v !== undefined ? duz(v) !== duz(m) : adlar.has(ad)) throw new Error(`bağ çakışıyor: ${ad}`); }
    for (const [ad, m] of bildirimler(govde)) { const v = adlar.get(ad); if (v === undefined) yeni.push([ad, m]); else if (v !== duz(m)) throw new Error(`ad çakışıyor: ${ad}`); }
    if (y.gor && !yeni.some(([a]) => a === y.gor) && !adlar.has(y.gor)) throw new Error(`işlev yok: ${y.gor}`);
    kod = k; say++; for (const [ad, m] of b) bag.set(ad, m); for (const [ad, m] of yeni) { adlar.set(ad, duz(m)); ek.push(m); } if (y.gor) zincir.push(y.gor);
  } catch (h) { uyar(`kıl yaması "${y.ad}" kapalı: ${(h as Error).message}`); }
  if (!say) return { kod: asil, bag: [] }; const B = [...bag];
  return { bag: B.map(([a]) => a), kod: [kod, ...B.map(([, m], i) => `@group(1) @binding(${ILK + i}) ${m}`), ...ek,
    `fn gor(l: u32, p: vec3f, N: vec3f, w: vec3f) -> f32 { ${B.map(([a, m]) => `_ = ${m.startsWith('var<') ? '&' : ''}${a};`).join(' ')} var t = gor0(l, p, N, w); ${zincir.map((a) => `t = ${a}(l, p, N, w, t);`).join(' ')} return t; }`].join('\n') };
}
/** Derlenmeyen metin yalnız çağıranı durdurur: `Gpu` yakalanmamış cihaz hatasını saklayıp sonraki ilk `bitti()`de fırlatıyor, yüzün açılışı düşüyordu. */
export const kapsamli = (g: Gpu): Gpu['modul'] => { const m = g.modul; return (kod, ad) => { g.d.pushErrorScope('validation'); const p = m.call(g, kod, ad); g.d.popErrorScope().catch(() => {}); return p; }; };
/** `kilTak`a verilen: metin geçerken yamalar, kümeye bağları ekler. Yamalı metin derlenmezse `kapat`: yüz yamasız açılır. */
export class KilSarma {
  private ad: string[] = []; private soyledi = false;
  private readonly yamalar: KilYama[]; private readonly al: (ad: string) => Bag;
  /** `al`: adıyla kaynak (`Cizici.k`: kukla ya da gerçeği). */ constructor(yamalar: KilYama[], al: (ad: string) => Bag) { this.yamalar = yamalar; this.al = al; }
  private readonly uyar = (s: string): void => { if (!this.soyledi) console.warn(s); this.soyledi = true; };
  kod(asil: string): string { const y = yamala(asil, this.yamalar, this.uyar); this.ad = y.bag; return y.kod; }
  kaynak(): Record<number, Bag> { return Object.fromEntries(this.ad.map((a, i) => [ILK + i, this.al(a)])); }
  /** Bu bağ yamalı metne gerçekten girdi mi. */ takili(bag: string): boolean { return this.ad.includes(bag); }
  /** Etkin yama var mı. */ get acik(): boolean { return this.ad.length > 0 || this.yamalar.length > 0; }
  kapat(neden: unknown): void { this.ad = []; this.uyar(`kıl yaması kapalı: ${String(neden).slice(0, 300)}`); }
}
