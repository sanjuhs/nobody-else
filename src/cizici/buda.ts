/** ÖLÜ KOL BUDAMASI. Bir yaş aralığına sabit hatta (`yasSabit`) öbür yaşların kolları hiç çalışmaz, ama gövdeleri ve çağırdıkları işlevler derleyicinin bütün aşamalarından geçiyordu: 58'in ışınım hattında sürenin %85'i oydu.
 * Burada koşulu metinden bilinen `if`ler çözülür: yanlışsa gövdesi, doğruysa `else`i atılır; kesin dönüşten sonraki satırlar da. Kalan metin aynı metindir, hesap değişmez. Koşulun bir harfi bile bilinmiyorsa dokunulmaz.
 * Bilinen: `sabit`te verilen adlar (`dA.agr.x` …; aynı adlı yerel değişken de öyle sayılır), sayılar, modülün sayı sabitleri ve gövdede bunlardan kurulan `let`ler. */
type Deger = number | boolean | undefined;
const IM = /\/\/[^\n]*|\/\*[\s\S]*?\*\/|[A-Za-z_]\w*|(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?[iufh]?|&&|\|\||[<>=!]=|->|[^\s\w]/g;
interface Im { s: string; /** metindeki yeri */ b: number }
/** Küçük ifade çözücü: tanımadığı her şey `undefined`. `L[i0..i1)`. */
function coz(L: Im[], i0: number, i1: number, bak: (ad: string) => Deger): Deger {
  let i = i0; const s = (): string => (i < i1 ? L[i].s : ''), atla = (): void => { let d = 0; do { const c = L[i++].s; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; } while (d > 0 && i < i1); };
  const tek = (): Deger => {
    const c = s(); if (c === '-') { i++; const v = tek(); return typeof v === 'number' ? -v : undefined; } if (c === '!') { i++; const v = tek(); return typeof v === 'boolean' ? !v : undefined; }
    let v: Deger; if (c === '(') { const a = i; atla(); v = coz(L, a + 1, i - 1, bak); } else if (/^[\d.]/.test(c) && c !== '.') { i++; v = c.endsWith('u') ? undefined /* işaretsiz: çıkarma sarar */ : parseFloat(c); } else if (/^[A-Za-z_]/.test(c)) { let ad = c; i++; while (s() === '.' && i + 1 < i1) { ad += `.${L[i + 1].s}`; i += 2; } if (ad === 'select' && s() === '(') { const a = i + 1; atla(); const P = [a]; for (let k = a, d = 0; k < i - 1; k++) { const c = L[k].s; if (c === '(' || c === '[') d++; else if (c === ')' || c === ']') d--; else if (c === ',' && !d) P.push(k + 1); } const [x, y, k] = [0, 1, 2].map((q) => (q < P.length ? coz(L, P[q], q + 1 < P.length ? P[q + 1] - 1 : i - 1, bak) : undefined)); v = k === true ? y : k === false || x === y ? x : undefined; } else if (ad === 'abs' && s() === '(') { const a = i + 1; atla(); const x = coz(L, a, i - 1, bak); v = typeof x === 'number' ? Math.abs(x) : undefined; } else v = ad === 'true' ? true : ad === 'false' ? false : bak(ad); } else { i++; return undefined; }
    while (s() === '(' || s() === '[' || s() === '.') { v = undefined; if (s() === '.') i += 2; else atla(); } return v;
  };
  const carp = (): Deger => { let a = tek(); while (s() === '*' || s() === '/' || s() === '%') { const o = s(); i++; const b = tek(); a = o !== '*' ? undefined /* tamsayı bölmesi olabilir */ : a === 0 || b === 0 ? 0 : typeof a === 'number' && typeof b === 'number' ? a * b : undefined; } return a; };
  const topla = (): Deger => { let a = carp(); while (s() === '+' || s() === '-') { const o = s(); i++; const b = carp(); a = typeof a === 'number' && typeof b === 'number' ? (o === '+' ? a + b : a - b) : undefined; } return a; };
  const kiyas = (): Deger => { const a = topla(), o = s(); if (!/^([<>]=?|[=!]=)$/.test(o)) return a; i++; const b = topla(); if (typeof a !== 'number' || typeof b !== 'number') return undefined; return o === '<' ? a < b : o === '>' ? a > b : o === '<=' ? a <= b : o === '>=' ? a >= b : o === '==' ? a === b : a !== b; };
  const ve = (): Deger => { let a = kiyas(); while (s() === '&&') { i++; const b = kiyas(); a = a === false || b === false ? false : a === true && b === true ? true : undefined; } return a; };
  let a = ve(); while (s() === '||') { i++; const b = ve(); a = a === true || b === true ? true : a === false && b === false ? false : undefined; } return i >= i1 ? a : undefined; // okunmamış bir şey kaldıysa (bit işlemi) bilinmiyor
}
export function buda(kod: string, sabit: Record<string, number | boolean>): string {
  const L: Im[] = []; for (const m of kod.matchAll(IM)) if (!m[0].startsWith('//') && !m[0].startsWith('/*')) L.push({ s: m[0], b: m.index }); const n = L.length, es = new Int32Array(n).fill(-1), Y: number[] = []; for (let i = 0; i < n; i++) { const c = L[i].s; if (c === '(' || c === '{' || c === '[') Y.push(i); else if (c === ')' || c === '}' || c === ']') { const a = Y.pop()!; es[a] = i; es[i] = a; } }
  const at: [number, number][] = [], sil = (a: number, b: number): void => { if (b > a) at.push([L[a].b, L[b].b]); } /* L[a]..L[b) */, kok = new Map<string, Deger>(Object.entries(sabit));
  type Alan = Map<string, Deger>; const bakar = (A: Alan[]) => (ad: string): Deger => { if (ad in sabit) return sabit[ad]; for (let k = A.length - 1; k >= 0; k--) if (A[k].has(ad)) return A[k].get(ad); return undefined; }, bul = (i: number, c: string): number => { while (L[i].s !== c) i = es[i] > i ? es[i] + 1 : i + 1; return i; };
  /** L[a..b) deyimleri; dönüş: kesin `return` ile biter mi. */
  const gez = (a: number, b: number, A: Alan[]): boolean => {
    const D: Alan = new Map(), S = [...A, D], bak = bakar(S); let i = a; while (i < b) {
      const c = L[i].s;
      if (c === 'if') { let k = i, bitti = true, once = -1; for (;;) { // zincir: if … else if … else …
          const p = k + 1; if (L[p].s !== '(') { /* parantezsiz koşul: dokunma */ const g = bul(p, '{'); gez(g + 1, es[g], S); k = es[g] + 1; bitti = false; } else { let g = es[p] + 1; if (L[g].s !== '{') { g = bul(g, '{'); gez(g + 1, es[g], S); k = es[g] + 1; bitti = false; } else { const v = coz(L, p + 1, es[p], bak), son = es[g] + 1, ek = son < b && L[son].s === 'else';
                if (v === true) { const d = gez(g + 1, es[g], S); let z = son; while (z < b && L[z].s === 'else') { z = L[z + 1].s === 'if' ? bul(z + 1, '{') : z + 1; z = es[z] + 1; } sil(k, g); if (z > son) at.push([L[son - 1].b + 1, z < n ? L[z].b : kod.length]); if (once >= 0) { /* `else if (true)` → `else {…}` */ } bitti = bitti && d; k = z; break; }
                if (v === false) { if (!ek) { if (once >= 0) at.push([L[once].b, L[es[g]].b + 1]); else at.push([L[k].b, L[es[g]].b + 1]); bitti = false; k = son; break; } /* gövde gider, `else`in ardı onun yerine geçer */ at.push([L[k].b, L[son + 1].b]); if (L[son + 1].s === 'if') { k = son + 1; continue; } const h = son + 1, d = gez(h + 1, es[h], S); bitti = bitti && d; k = es[h] + 1; break; }
                bitti = gez(g + 1, es[g], S) && bitti; k = son; } }
          if (k < b && L[k].s === 'else') { once = k; if (L[k + 1].s === 'if') { k++; continue; } const h = k + 1; bitti = gez(h + 1, es[h], S) && bitti; k = es[h] + 1; } else bitti = false; break; }
        i = k; if (bitti) { sil2(i, b); return true; } continue; }
      if (c === '{') { const d = gez(i + 1, es[i], S); i = es[i] + 1; if (d) { sil2(i, b); return true; } continue; }
      if (c === 'for' || c === 'while' || c === 'loop' || c === 'switch') { const g = bul(i + 1, '{'); if (c !== 'switch') gez(g + 1, es[g], S.concat([golge(i + 1, g)])); i = es[g] + 1; continue; }
      const s = bul(i, ';'); if (c === 'return') { sil2(s + 1, b); return true; }
      if (c === 'let' || c === 'var' || c === 'const') { let k = i + 1; if (L[k].s === '<') while (L[k++].s !== '>'); const ad = L[k].s; let e = k + 1; while (e < s && L[e].s !== '=') e++; D.set(ad, c !== 'var' && e < s ? coz(L, e + 1, s, bak) : undefined); }
      i = s + 1; }
    return false; };
  const sil2 = (a: number, b: number): void => { if (a < b) at.push([L[a - 1].b + L[a - 1].s.length, L[b].b]); }, golge = (a: number, b: number): Alan => { const m: Alan = new Map(); for (let i = a; i < b; i++) if (L[i].s === 'var' || L[i].s === 'let') m.set(L[i + 1].s, undefined); return m; };
  for (let i = 0; i < n; i++) { const c = L[i].s; if (c === 'const' && L[i + 2]?.s === '=' && L[i + 4]?.s === ';' && /^[\d.].*[^u]$/.test(L[i + 3].s) && !kok.has(L[i + 1].s)) kok.set(L[i + 1].s, parseFloat(L[i + 3].s)); if (c === '{') i = es[i]; }
  for (let i = 0; i < n; i++) if (L[i].s === 'fn') { const p = i + 2, g = bul(es[p] + 1, '{'), P: Alan = new Map(); for (let k = p + 1; k < es[p]; k++) if (L[k + 1].s === ':') P.set(L[k].s, undefined); gez(g + 1, es[g], [kok, P]); i = es[g]; }
  at.sort((x, y) => x[0] - y[0] || y[1] - x[1]); let o = '', y = 0; for (const [a, b] of at) { if (a > y) o += kod.slice(y, a); y = Math.max(y, b); } return o + kod.slice(y);
}
/** Girişlerin ulaşmadığı işlevler ve sabitler metinden düşer: sürücünün ana iş parçacığı her hattın bütün metnini baştan okuyup denetliyor (yarım milyon harf). Yapılar, bağlar ve değişkenler kalır. */
export function erisilen(kod: string, giris: readonly string[]): string {
  const L: Im[] = []; for (const m of kod.matchAll(IM)) if (!m[0].startsWith('//') && !m[0].startsWith('/*')) L.push({ s: m[0], b: m.index }); const n = L.length, P = new Map<string, { a: number; b: number; tur: 'fn' | 'const' }[]>(), dis: number[] = [];
  for (let i = 0; i < n; i++) { // modül düzeyi bildirimler: [ilk im, son im]
    const a = i; let ad = '', tur: 'fn' | 'const' | '' = ''; while (L[i]?.s === '@') { i += 2; if (L[i]?.s === '(') { let d = 0; do { if (L[i].s === '(') d++; else if (L[i].s === ')') d--; i++; } while (d); } } if (L[i].s === 'fn' || L[i].s === 'const') { tur = L[i].s as 'fn' | 'const'; ad = L[i + 1].s; }
    let d = 0; for (; i < n; i++) { const c = L[i].s; if (c === '(' || c === '{' || c === '[') d++; else if (c === ')' || c === '}' || c === ']') { d--; if (c === '}' && !d && (tur === 'fn' || L[i + 1]?.s !== ';')) break; } else if (c === ';' && !d) break; } if (i >= n) i = n - 1;
    if (tur) (P.get(ad) ?? P.set(ad, []).get(ad)!).push({ a, b: i, tur }); else for (let k = a; k <= i; k++) dis.push(k); }
  const kal = new Set<string>(), Y: string[] = [], bak = (k: number): void => { const c = L[k].s; if (P.has(c) && !kal.has(c) && L[k - 1]?.s !== '.') { kal.add(c); Y.push(c); } }; for (const g of giris) { if (!P.has(g)) throw new Error(`giriş yok: ${g}`); kal.add(g); Y.push(g); } dis.forEach(bak); while (Y.length) for (const q of P.get(Y.pop()!)!) for (let k = q.a; k <= q.b; k++) bak(k);
  const at = [...P].flatMap(([ad, q]) => (kal.has(ad) ? [] : q)).sort((x, y) => x.a - y.a); let o = '', y = 0; for (const { a, b } of at) { o += kod.slice(y, L[a].b); y = L[b].b + L[b].s.length; } return o + kod.slice(y);
}
