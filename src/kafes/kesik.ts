/** UV dikişinin ağı: ense–tepe orta çizgisi ve ağız torbası kesilir. Yer çözülmüş olarak `tablo.ts`den gelir. */
import { N, kk, type Cok, type Kafes } from './ag.ts';
/** Dikişin tepedeki ucu: `t/0/UC`. */ export const UC = 3;
export const TORBA = new Set(['agiz/ic', 'agiz/b2', 'agiz/b1', 'agiz/g4', 'agiz/g3', 'agiz/g2', 'agiz/g1', 'agiz/i3']);
/** ag: kafesin kendisi ya da 1. düzey. Yüz sırası korunur; `asil[i]`: kesik köşenin asıl köşesi. */
export function kesikAg(k: Kafes, ag: Cok & { kenarNo?: Map<number, number> }) {
  const ince = ag.kenarNo ? 1 : 0, kay = 2 * ince, ara = (a: number, b: number): number[] => { const v = ag.kenarNo?.get(kk(a, b)); return v === undefined ? [] : [v]; };
  const F = ag.q.length / 4, parca = (f: number) => k.parca[f >> kay], sol = new Uint8Array(k.q.length / 4); { let f = 0; const yari = k.q.length / 8; for (; f < 2 * yari; f++) sol[f] = f < yari ? 1 : 0; }
  // Kesik ağın köşeleri: dikişte yan başına, torbada ayrı.
  const dikis = new Uint8Array(ag.n), orta = new Uint8Array(ag.n), al = (a: string) => k.ad.get(a)!, zincir = [...Array.from({ length: 32 }, (_, j) => al(`g/${N}/${31 - j}`)), ...Array.from({ length: 7 - UC }, (_, t) => al(`t/0/${6 - t}`))];
  zincir.forEach((v, i) => { if (i < zincir.length - 1) { dikis[v] = 1; for (const m of ara(v, zincir[i + 1])) dikis[m] = 1; } });
  const yanlar = new Uint8Array(ag.n); for (let f = 0; f < F; f++) for (let j = 0; j < 4; j++) yanlar[ag.q[4 * f + j]] |= sol[f >> kay] ? 1 : 2; for (let v = 0; v < ag.n; v++) if (yanlar[v] === 3) orta[v] = 1;
  const no = new Map<number, number>(), asil: number[] = [], q = new Array<number>(4 * F); for (const tur_ of [0, 1]) for (let f = 0; f < F; f++) for (let j = 0; j < 4; j++) { // önce asıl kopyalar, sonra yinelenenler: çözüm sırası sabit
    const v = ag.q[4 * f + j], t = TORBA.has(parca(f)) ? 2 : dikis[v] && !sol[f >> kay] ? 1 : 0; if (tur_ === 0 && t) continue; const a = v * 4 + t; let i = no.get(a); if (i === undefined) { i = asil.length; no.set(a, i); asil.push(v); } q[4 * f + j] = i; }
  return { ince, kay, ara, sol, dikis, orta, zincir, no, asil, q };
}
