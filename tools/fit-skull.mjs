/**
 * How the skull differs between ages, written to src/person/skull.ts.
 * The hair is laid out once, on the head at 58. For every direction from the middle of the skull this measures how much further out
 * (or in) the skin lies at 8, 24 and 90, so that hair and clips can follow. Run it again after changing src/person/shape.ts:
 *   node tools/fit-skull.mjs
 */
import { writeFileSync } from 'node:fs'; import { pathToFileURL } from 'node:url'; import { dirname, resolve } from 'node:path'; import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), im = (f) => import(pathToFileURL(root + '/src/' + f));
const { kafaKur } = await im('kafes/kafa.ts'), { ADAM } = await im('sozlesme/kisi.ts'), { BOLGELER } = await im('sozlesme/kafa.ts');
const W = 36, H = 18, MID = [0, 42, -12], SKIP = new Set(['kulak', 'govde', 'agizici', 'burunici', 'kapakici'].map((a) => BOLGELER.indexOf(a))), CHILD = 0.915;
const dir = (a, b) => { const u = ((a + 0.5) / W) * 2 * Math.PI - Math.PI, v = ((b + 0.5) / H) * Math.PI; return [Math.sin(v) * Math.sin(u), Math.cos(v), Math.sin(v) * Math.cos(u)]; };
/** Distance from MID to the skin along every direction: outermost triangle that the ray meets. */
function radii(k) {
  const P = k.konum, U = k.ucgen, out = new Float32Array(W * H), cell = Array.from({ length: W * H }, () => []), q = (v) => [0, 1, 2].map((e) => 1e3 * P[3 * v + e] - MID[e]);
  for (let t = 0; t < U.length; t += 3) { if (SKIP.has(k.bolge[U[t]])) continue; const T = [q(U[t]), q(U[t + 1]), q(U[t + 2])]; if (T[0][1] < -150) continue; const c = [0, 1, 2].map((e) => (T[0][e] + T[1][e] + T[2][e]) / 3), l = Math.hypot(...c), a = Math.floor(((Math.atan2(c[0], c[2]) / Math.PI + 1) / 2) * W), b = Math.floor((Math.acos(c[1] / l) / Math.PI) * H); const wide = b < 2 || b > H - 3 ? W >> 1 : 1; for (let y = -1; y <= 1; y++) for (let x = -wide; x <= wide; x++) if (b + y >= 0 && b + y < H) cell[(b + y) * W + ((a + x + W) % W)].push(T); }
  const X = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], D = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (let b = 0; b < H; b++) for (let a = 0; a < W; a++) { const d = dir(a, b); let r = 0; for (const [A, B, C] of cell[b * W + a]) { const e = B.map((v, i) => v - A[i]), f = C.map((v, i) => v - A[i]), h = X(d, f), g = D(e, h); if (Math.abs(g) < 1e-9) continue; const s = A.map((v) => -v), u = D(s, h) / g, w = X(s, e), v = D(d, w) / g, t = D(f, w) / g; if (u >= -1e-4 && v >= -1e-4 && u + v <= 1.0001 && t > r) r = t; } out[b * W + a] = r; }
  return out;
}
const heads = Object.fromEntries([8, 24, 58, 90].map((yas) => [yas, radii(kafaKur({ ...ADAM, yas }))])), rows = [];
for (const age of [8, 24, 90]) { const k = age === 8 ? CHILD : 1, o = Array.from(heads[age], (r, i) => (r && heads[58][i] ? r - k * heads[58][i] : null)); // no skin that way (towards the neck): take it from the neighbours
  for (let pass = 0; pass < 40 && o.includes(null); pass++) { const c = [...o]; for (let i = 0; i < o.length; i++) if (c[i] === null) { const n = [i - W, i + W, i - 1, i + 1].map((j) => c[j]).filter((v) => v != null); if (n.length) o[i] = n.reduce((s, v) => s + v, 0) / n.length; } }
  rows.push(o.map((v) => Math.max(-25, Math.min(25, v ?? 0)))); const top = o.slice(0, W * 9); console.log(age, 'upper half, mm: least', Math.min(...top).toFixed(1), 'most', Math.max(...top).toFixed(1), 'front hairline', [2, 3, 4, 5, 6].map((b) => o[b * W + (W >> 1)].toFixed(1)).join(' ')); }
writeFileSync(root + '/src/person/skull.ts', `/** Written by tools/fit-skull.mjs, do not edit. Millimetres that the skin lies further out than at 58, ${W} directions around by ${H} from top to bottom; at 8 after scaling by ${CHILD}. */\nexport const SKULL = { across: ${W}, down: ${H}, child: ${CHILD}, mm: {\n${[8, 24, 90].map((a, i) => `  ${a}: [${rows[i].map((v) => +v.toFixed(1)).join(', ')}],`).join('\n')}\n} };\n`);
