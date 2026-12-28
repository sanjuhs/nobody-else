/** Dikiş payı: ada dışındaki her texel, en yakın ada kenarının karşı yakasındaki UV'yi tutar. rg32f: (−1, ·) ada içi, (−2, ·) boş. */
import type { Kafa } from '../sozlesme/kafa.ts';
export function dikisHaritasi(K: Pick<Kafa, 'uv' | 'ucgen' | 'asil'>, N: number, gen = 16): Float32Array<ArrayBuffer> {
  const { uv, ucgen: F, asil } = K, D = new Float32Array(2 * N * N).fill(-2), uz = new Float32Array(N * N).fill(gen);
  for (let i = 0; i < F.length; i += 3) {
    const [a, b, c] = [F[i], F[i + 1], F[i + 2]], [ax, ay, bx, by, cx, cy] = [a, b, c].flatMap((v) => [uv[2 * v] * N - 0.5, uv[2 * v + 1] * N - 0.5]), d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(d) < 1e-9) continue;
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy))); y <= Math.min(N - 1, Math.max(ay, by, cy)); y++) for (let x = Math.max(0, Math.ceil(Math.min(ax, bx, cx))); x <= Math.min(N - 1, Math.max(ax, bx, cx)); x++) { const u = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / d, v = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / d; if (u >= -1e-5 && v >= -1e-5 && u + v <= 1 + 1e-5) D[2 * (y * N + x)] = -1; }
  }
  // Ada kenarı: UV köşesiyle tek üçgene ait kenar; eşi aynı asıl köşeleri paylaşan öteki kenar.
  const say = new Map<number, number>(), B = 2 ** 26, ken: [number, number, number][] = []; for (let i = 0; i < F.length; i += 3) for (let j = 0; j < 3; j++) { const a = F[i + j], b = F[i + ((j + 1) % 3)], q = Math.min(a, b) * B + Math.max(a, b); say.set(q, (say.get(q) ?? 0) + 1); }
  for (let i = 0; i < F.length; i += 3) for (let j = 0; j < 3; j++) { const a = F[i + j], b = F[i + ((j + 1) % 3)]; if (say.get(Math.min(a, b) * B + Math.max(a, b)) === 1 && asil[a] !== asil[b]) ken.push([a, b, F[i + ((j + 2) % 3)]]); }
  const es = new Map<number, number[]>(); ken.forEach(([a, b], i) => { const q = Math.min(asil[a], asil[b]) * B + Math.max(asil[a], asil[b]); (es.get(q) ?? es.set(q, []).get(q)!).push(i); });
  const nok = (v: number): [number, number] => [uv[2 * v] * N, uv[2 * v + 1] * N], icN = (p: number[], q: number[], r: number[]) => { let x = -(q[1] - p[1]), y = q[0] - p[0]; const l = Math.hypot(x, y) || 1, s = x * (r[0] - p[0]) + y * (r[1] - p[1]) < 0 ? -1 : 1; x *= s / l; y *= s / l; return [x, y]; };
  ken.forEach(([a, b, c], i) => {
    const q = Math.min(asil[a], asil[b]) * B + Math.max(asil[a], asil[b]), j = es.get(q)!.find((x) => x !== i) ?? i, [ea, eb, ec] = ken[j], ters = asil[ea] !== asil[a], p = nok(a), r = nok(b), k = icN(p, r, nok(c)), P = nok(ters ? eb : ea), R = nok(ters ? ea : eb), k2 = icN(P, R, nok(ec)), L = Math.hypot(r[0] - p[0], r[1] - p[1]), ol = Math.hypot(R[0] - P[0], R[1] - P[1]) / (L || 1);
    for (let y = Math.max(0, Math.floor(Math.min(p[1], r[1]) - gen)); y < Math.min(N, Math.max(p[1], r[1]) + gen); y++) for (let x = Math.max(0, Math.floor(Math.min(p[0], r[0]) - gen)); x < Math.min(N, Math.max(p[0], r[0]) + gen); x++) {
      const o = y * N + x; if (D[2 * o] === -1) continue; const X = x + 0.5 - p[0], Y = y + 0.5 - p[1], t = Math.min(1, Math.max(0, (X * (r[0] - p[0]) + Y * (r[1] - p[1])) / (L * L || 1))), dx = X - t * (r[0] - p[0]), dy = Y - t * (r[1] - p[1]), d = Math.hypot(dx, dy); if (d >= uz[o] || dx * k[0] + dy * k[1] > 0.2) continue;
      uz[o] = d; const g = j === i ? 0.75 : Math.max(0.75, d * Math.min(2, ol)); D[2 * o] = (P[0] + t * (R[0] - P[0]) + g * k2[0]) / N; D[2 * o + 1] = (P[1] + t * (R[1] - P[1]) + g * k2[1]) / N;
    }
  }); return D;
}
