/**
 * KÖPRÜ: `src/cizici/dikis.ts`in aynı sonucu veren hızlı hâli (sayfa derlemesinde onun yerine geçer: vite.config.ts `kopru`). Özgünü her boy için ~990 bin kenarı baştan sayıyor (3 boy × 0,7 sn);
 * burada kenarlar bir kez, düz dizide sayılır, üç boy birlikte ~0,25 sn; işçide koşar, sonucu `dikisVer` ile çizicinin eline konur. Sonuç özgünüyle bit bit aynıdır.
 */
import type { Kafa } from '../sozlesme/kafa.ts';
type Ag = Pick<Kafa, 'uv' | 'ucgen' | 'asil'>;
const hazir = new Map<number, Float32Array<ArrayBuffer>>();
export const dikisVer = (N: number, v: Float32Array<ArrayBuffer>): void => { hazir.set(N, v); };
export const dikisHaritasi = (K: Ag, N: number, gen = 16): Float32Array<ArrayBuffer> => hazir.get(N) ?? dikisHaritalari(K, [N], gen)[0];

export function dikisHaritalari({ uv, ucgen: F, asil }: Ag, boylar: number[], gen = 16): Float32Array<ArrayBuffer>[] {
  // UV köşesiyle tek üçgene ait kenarlar (ada kenarı): açık adresli karma, anahtar iki köşe.
  const H = 1 << 21, A = new Int32Array(H).fill(-1), B = new Int32Array(H), say = new Uint8Array(H), yer = new Int32Array(F.length);
  for (let i = 0; i < F.length; i += 3) for (let j = 0; j < 3; j++) { const p = F[i + j], q = F[i + ((j + 1) % 3)], a = p < q ? p : q, b = p < q ? q : p; let h = (Math.imul(a, 0x9e3779b1) ^ Math.imul(b, 0x85ebca77)) >>> 11; while (A[h] !== -1 && (A[h] !== a || B[h] !== b)) h = (h + 1) & (H - 1); A[h] = a; B[h] = b; say[h]++; yer[i + j] = h; }
  const ken: [number, number, number][] = [], es = new Map<number, number[]>(), G = 2 ** 26, no = (a: number, b: number): number => Math.min(asil[a], asil[b]) * G + Math.max(asil[a], asil[b]);
  for (let i = 0; i < F.length; i += 3) for (let j = 0; j < 3; j++) { const a = F[i + j], b = F[i + ((j + 1) % 3)]; if (say[yer[i + j]] === 1 && asil[a] !== asil[b]) ken.push([a, b, F[i + ((j + 2) % 3)]]); }
  ken.forEach(([a, b], i) => { const q = no(a, b), l = es.get(q); if (l) l.push(i); else es.set(q, [i]); }); const cift = ken.map(([a, b], i) => es.get(no(a, b))!.find((x) => x !== i) ?? i);
  return boylar.map((N) => {
    const D = new Float32Array(2 * N * N).fill(-2), uz = new Float32Array(N * N).fill(gen);
    for (let i = 0; i < F.length; i += 3) {
      const a = 2 * F[i], b = 2 * F[i + 1], c = 2 * F[i + 2], ax = uv[a] * N - 0.5, ay = uv[a + 1] * N - 0.5, bx = uv[b] * N - 0.5, by = uv[b + 1] * N - 0.5, cx = uv[c] * N - 0.5, cy = uv[c + 1] * N - 0.5, d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(d) < 1e-9) continue;
      const y1 = Math.min(N - 1, Math.max(ay, by, cy)), x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx))), x1 = Math.min(N - 1, Math.max(ax, bx, cx));
      for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= y1; y++) for (let x = x0; x <= x1; x++) { const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / d, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / d; if (u >= -1e-5 && v >= -1e-5 && u + v <= 1 + 1e-5) D[2 * (y * N + x)] = -1; }
    }
    /** Kenarın içeri bakan birim normali. */
    const icN = (px: number, py: number, qx: number, qy: number, rx: number, ry: number): [number, number] => { let x = -(qy - py), y = qx - px; const l = Math.hypot(x, y) || 1, s = x * (rx - px) + y * (ry - py) < 0 ? -1 : 1; x *= s / l; y *= s / l; return [x, y]; }, X_ = (v: number) => uv[2 * v] * N, Y_ = (v: number) => uv[2 * v + 1] * N;
    ken.forEach(([a, b, c], i) => {
      const j = cift[i], [ea, eb, ec] = ken[j], ters = asil[ea] !== asil[a], px = X_(a), py = Y_(a), rx = X_(b), ry = Y_(b), k = icN(px, py, rx, ry, X_(c), Y_(c)), P = ters ? eb : ea, R = ters ? ea : eb, Px = X_(P), Py = Y_(P), Rx = X_(R), Ry = Y_(R), k2 = icN(Px, Py, Rx, Ry, X_(ec), Y_(ec)), L = Math.hypot(rx - px, ry - py), ol = Math.hypot(Rx - Px, Ry - Py) / (L || 1);
      for (let y = Math.max(0, Math.floor(Math.min(py, ry) - gen)); y < Math.min(N, Math.max(py, ry) + gen); y++) for (let x = Math.max(0, Math.floor(Math.min(px, rx) - gen)); x < Math.min(N, Math.max(px, rx) + gen); x++) {
        const o = y * N + x; if (D[2 * o] === -1) continue; const X = x + 0.5 - px, Y = y + 0.5 - py, t = Math.min(1, Math.max(0, (X * (rx - px) + Y * (ry - py)) / (L * L || 1))), dx = X - t * (rx - px), dy = Y - t * (ry - py), d = Math.hypot(dx, dy); if (d >= uz[o] || dx * k[0] + dy * k[1] > 0.2) continue;
        uz[o] = d; const g = j === i ? 0.75 : Math.max(0.75, d * Math.min(2, ol)); D[2 * o] = (Px + t * (Rx - Px) + g * k2[0]) / N; D[2 * o + 1] = (Py + t * (Ry - Py) + g * k2[1]) / N;
      }
    }); return D;
  });
}
