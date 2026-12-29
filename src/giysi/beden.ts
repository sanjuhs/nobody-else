/**
 * BEDEN: boyun ve omuz derisi + görünmeyen devamı (göğüs, omuz başı, kol) = göğsün içindeki bir noktadan her yöne uzaklık (yön haritası). mm, baş uzayı.
 * İşlemcide burada, ekran kartında aynı düzenle `kumas.wgsl` (deri oynayınca yenilenir). Boyun ve gövde bu noktadan bakınca tek yüzlüdür.
 */
import { BOLGELER, type Kafa } from '../sozlesme/kafa.ts';
export const MB: [number, number, number] = [0, -230, -25], NP = 384, NT = 192;
export interface Beden { /** yarıçap, normal xyz */ h: Float32Array; /** göz başına [devamın yarıçapı, derinin payı, en yakın tam deri gözü, onun oynamasından alınan pay]: oynayan deri bununla birleşir (kartta kumas.wgsl `yari`, burada bedenKur'un `dinlen`i) */ devam: Float32Array }
/**
 * Boyun ve gövde üçgenleri (çizim ağı köşeleri), YALNIZ gövdeye bağlı olanlar. Bölge adı yere bakar (`kafes/nitelik.ts`): çenenin en alt ucunda 36 üçgenlik bir ada da 'boyun' adını taşıyor.
 * Çocukta çene boynun önüne, yakanın hizasına iner; kıl gibi yandan görünen o ada baş oynadıkça tek karede tek göze giriyor, harita orada 75 yerine 185 mm okuyor, yaka 5 cm fırlıyordu.
 */
export function bedenUcgen(K: Pick<Kafa, 'konum' | 'ucgen' | 'bolge'>): Uint32Array {
  const G = BOLGELER.indexOf('govde'), iz = BOLGELER.map((b) => b === 'boyun' || b === 'govde'), o: number[] = [], { konum: P, ucgen: F, bolge: B } = K; for (let i = 0; i < F.length; i += 3) if (iz[B[F[i]]] && iz[B[F[i + 1]]] && iz[B[F[i + 2]]]) o.push(F[i], F[i + 1], F[i + 2]);
  // Birleşik kümeler: üçgenin köşeleri ve dikişin iki yanındaki eş köşeler (aynı yer, 10 µm göz) birdir.
  const ust = new Int32Array(B.length).fill(-1), kok = (i: number): number => { while (ust[i] !== i) i = ust[i] = ust[ust[i]]; return i; }, yer = new Map<number, number>();
  for (const v of o) if (ust[v] < 0) { const k = ((Math.round(1e5 * P[3 * v]) + 32768) * 65536 + Math.round(1e5 * P[3 * v + 1]) + 32768) * 65536 + Math.round(1e5 * P[3 * v + 2]) + 32768, e = yer.get(k); if (e === undefined) yer.set(k, v); ust[v] = e ?? v; }
  for (let i = 0; i < o.length; i += 3) { const a = kok(o[i]), b = kok(o[i + 1]), c = kok(o[i + 2]); ust[b] = a; ust[c] = a; } const govde = new Uint8Array(B.length); for (const v of o) if (B[v] === G) govde[kok(v)] = 1;
  let n = 0; for (let i = 0; i < o.length; i += 3) if (govde[kok(o[i])]) { o[n++] = o[i]; o[n++] = o[i + 1]; o[n++] = o[i + 2]; } o.length = n; return Uint32Array.from(o);
}
/** Koni değil kapsül: a → b, yarıçap r. */ export function kap(x: number, y: number, z: number, ax: number, ay: number, az: number, bx: number, by: number, bz: number, r: number): number { bx -= ax; by -= ay; bz -= az; x -= ax; y -= ay; z -= az; const t = Math.min(1, Math.max(0, (x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz))); x -= t * bx; y -= t * by; z -= t * bz; return Math.sqrt(x * x + y * y + z * z) - r; }
export function eli(x: number, y: number, z: number, a: number, b: number, c: number): number { x /= a; y /= b; z /= c; const k = Math.sqrt(x * x + y * y + z * z); x /= a; y /= b; z /= c; const g = Math.sqrt(x * x + y * y + z * z); return g ? (k * (k - 1)) / g : -Math.min(a, b, c); }
export const ek = (a: number, b: number, k: number) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - (h * h * k) / 4; };
/** HER BODY under the T-shirt (|x| symmetric, mm, measured at the engine's oldest size; person.ts `body` makes it hers): rib cage, bust, waist, shoulders and arms as a few soft solids. Where there is skin it stays a little below the skin. */
export const FIGURE = {
  /** middle [y, z] and half sizes [x, y, z] */ ribs: [-345, -20, 134, 200, 90], waist: [-600, -14, 112, 240, 80], hips: [-770, -20, 160, 170, 100],
  /** the slope from the collarbones, and the bust: middle [x, y, z], half sizes */ slope: [60, -285, 24, 78, 72, 42], bust: [70, -354, 50, 62, 60, 56],
  blades: [62, -300, -74, 76, 150, 46],
  /** radius of shoulder and arm, and where the arm hangs at the elbow */ shoulder: 35, arm: 38, elbow: [194, -490, -22],
} as const;
function devam(x: number, y: number, z: number): number {
  x = Math.abs(x); const F = FIGURE, ball = (q: readonly number[]) => eli(x - q[0], y - q[1], z - q[2], q[3], q[4], q[5]), core = (q: readonly number[]) => eli(x, y - q[0], z - q[1], q[2], q[3], q[4]);
  let d = ek(core(F.ribs), core(F.waist), 60); d = ek(d, core(F.hips), 60); d = ek(d, kap(x, y, z, 84, -202, -44, 166, -228, -36, F.shoulder), 20); d = ek(d, kap(x, y, z, 172, -246, -32, ...F.elbow, F.arm), 22);
  d = ek(d, ball(F.slope), 34); d = ek(d, ball(F.bust), 26); d = ek(d, ball(F.blades), 30); return Math.min(d, kap(x, y, z, 0, -200, -22, 0, -60, -4, 44));
}
/** Derisiz devam haritası (kaba ızgarada kök arama, sonra ara değer). */
export function devamHarita(bicim: typeof devam = devam): Float32Array {
  const a = 145, b = 97, G = new Float64Array(a * b), o = new Float32Array(NP * NT);
  for (let j = 0; j < b; j++) for (let i = 0; i < a - 1; i++) {
    const t = (j / (b - 1)) * Math.PI, f = (i / (a - 1)) * 2 * Math.PI - Math.PI, x = Math.sin(t) * Math.sin(f), y = Math.cos(t), z = Math.sin(t) * Math.cos(f); let r = 560;
    for (let k = 0; k < 40; k++) { const e = bicim(MB[0] + r * x, MB[1] + r * y, MB[2] + r * z); r -= e * 1.05; if (Math.abs(e) < 0.12 || r < 10) break; } G[j * a + i] = r;
  }
  for (let j = 0; j < b; j++) G[j * a + a - 1] = G[j * a]; for (let y = 0; y < NT; y++) for (let x = 0; x < NP; x++) { const u = ((x + 0.5) / NP) * (a - 1), v = ((y + 0.5) / NT) * (b - 1), i = Math.floor(u), j = Math.floor(v), s = u - i, t = v - j; o[y * NP + x] = (G[j * a + i] * (1 - s) + G[j * a + i + 1] * s) * (1 - t) + (G[(j + 1) * a + i] * (1 - s) + G[(j + 1) * a + i + 1] * s) * t; } return o;
}
/**
 * Derinin açık ucu ile devamı basamaksız birleştirir: devam, en yakın deri ucundaki farkı taşıyarak başlar, SON gözde kendi biçimine döner; uçta iki yana birkaç göz yumuşatılır.
 * (Ayrı ayrı durduklarında beden yeniden yontulunca uçta basamak kalıyordu: kumaş orada kendi üstüne kıvrılıp siyah delik gösterdi.) D: deri (0 = yok). Dönüş: Beden.devam.
 */
function birlestir(D: Float32Array, dev: Float32Array): Float32Array {
  const n = NP * NT, UZ = 1e4, SON = 44, U = new Float32Array(n), I = new Float32Array(n), Y = new Int32Array(n), o = new Float32Array(4 * n); let R = new Float32Array(n), T = new Float32Array(n);
  /** Göz uzaklığı (iki geçiş, sütunlar döngülü); `ne`: en yakın gözün numarası. */
  const uzaklik = (d: Float32Array, var_: (i: number) => boolean, ne?: Int32Array) => { for (let i = 0; i < n; i++) { d[i] = var_(i) ? 0 : UZ; if (ne) ne[i] = i; } const bak = (o2: number, c: number, r: number, l: number) => { if (r < 0 || r >= NT) return; const q = r * NP + ((c + NP) % NP); if (d[q] + l < d[o2]) { d[o2] = d[q] + l; if (ne) ne[o2] = ne[q]; } }; for (let k = 0; k < 2; k++) { for (let r = 0; r < NT; r++) for (let c = 0; c < NP; c++) { const q = r * NP + c; if (!d[q]) continue; bak(q, c - 1, r, 1); bak(q, c, r - 1, 1); bak(q, c - 1, r - 1, 1.414); bak(q, c + 1, r - 1, 1.414); } for (let r = NT - 1; r >= 0; r--) for (let c = NP - 1; c >= 0; c--) { const q = r * NP + c; if (!d[q]) continue; bak(q, c + 1, r, 1); bak(q, c, r + 1, 1); bak(q, c + 1, r + 1, 1.414); bak(q, c - 1, r + 1, 1.414); } } };
  uzaklik(U, (i) => D[i] > 0, Y); uzaklik(I, (i) => !D[i]);
  for (let i = 0; i < n; i++) { const t = Math.max(0, 1 - U[i] / SON); R[i] = D[i] || dev[i] + (D[Y[i]] ? (D[Y[i]] - dev[Y[i]]) * t * t * (3 - 2 * t) : 0); }
  const F = Float32Array.from(R); for (let k = 0; k < 14; k++) { for (let r = 0; r < NT; r++) for (let c = 0; c < NP; c++) { const q = r * NP + c; if (I[q] > 16 || U[q] > SON + 8) { T[q] = R[q]; continue; } const u = Math.max(0, r - 1) * NP + c, a = Math.min(NT - 1, r + 1) * NP + c, sg = r * NP + ((c + 1) % NP), sl = r * NP + ((c + NP - 1) % NP); T[q] = Math.max(D[q], 0.2 * (R[q] + R[u] + R[a] + R[sg] + R[sl])); /* deri ucunun altına inmez */ } [R, T] = [T, R]; }
  for (let i = 0; i < n; i++) { const t = Math.min(1, Math.max(0, (I[i] - 2) / 9)); o[4 * i] = I[i] > 16 ? F[i] : R[i]; o[4 * i + 1] = D[i] ? t * t * (3 - 2 * t) : 0; }
  uzaklik(U, (i) => o[4 * i + 1] === 1, Y); for (let i = 0; i < n; i++) { const t = Math.max(0, 1 - U[i] / 70); o[4 * i + 2] = Y[i]; o[4 * i + 3] = o[4 * Y[i] + 1] === 1 ? t * t * (3 - 2 * t) : 0; } return o;
}
export function bedenKur(konum: Float32Array, F: Uint32Array, /** oynamış deri: devam dinlenmedekinden */ dinlen?: Beden, /** derinin altındaki beden (çocuk: cocuk_dik.ts) */ bicim?: typeof devam, /** yarıçapların son düzeltmesi (normalden önce) */ duzelt?: (h: Float32Array) => void): Beden {
  const D = new Float32Array(NP * NT), h = new Float32Array(4 * NP * NT), DP = 2 * Math.PI, x = [0, 0, 0], y = [0, 0, 0], Q = new Float64Array(9);
  for (let i = 0; i < F.length; i += 3) {
    for (let k = 0; k < 3; k++) { const v = 3 * F[i + k], a = 1000 * konum[v] - MB[0], b = 1000 * konum[v + 1] - MB[1], c = 1000 * konum[v + 2] - MB[2]; Q[3 * k] = a; Q[3 * k + 1] = b; Q[3 * k + 2] = c; x[k] = ((Math.atan2(a, c) + Math.PI) / DP) * NP - 0.5; y[k] = (Math.acos(b / Math.sqrt(a * a + b * b + c * c)) / Math.PI) * NT - 0.5; }
    for (let k = 1; k < 3; k++) { if (x[k] - x[0] > NP / 2) x[k] -= NP; else if (x[0] - x[k] > NP / 2) x[k] += NP; }
    const ax = Q[3] - Q[0], ay = Q[4] - Q[1], az = Q[5] - Q[2], bx = Q[6] - Q[0], by = Q[7] - Q[1], bz = Q[8] - Q[2], n0 = ay * bz - az * by, n1 = az * bx - ax * bz, n2 = ax * by - ay * bx, w = n0 * Q[0] + n1 * Q[1] + n2 * Q[2]; if (w <= 0) continue;
    const d = (x[1] - x[0]) * (y[2] - y[0]) - (y[1] - y[0]) * (x[2] - x[0]); if (Math.abs(d) < 1e-9) continue;
    for (let r = Math.max(0, Math.ceil(Math.min(y[0], y[1], y[2]))); r <= Math.min(NT - 1, Math.max(y[0], y[1], y[2])); r++) for (let c = Math.ceil(Math.min(x[0], x[1], x[2])); c <= Math.max(x[0], x[1], x[2]); c++) {
      const u = ((x[1] - c) * (y[2] - r) - (y[1] - r) * (x[2] - c)) / d, v = ((x[2] - c) * (y[0] - r) - (y[2] - r) * (x[0] - c)) / d; if (u < -1e-6 || v < -1e-6 || u + v > 1 + 1e-6) continue;
      const t = ((r + 0.5) / NT) * Math.PI, f = ((c + 0.5) / NP) * DP - Math.PI, s = Math.sin(t), g = n0 * s * Math.sin(f) + n1 * Math.cos(t) + n2 * s * Math.cos(f), o = r * NP + ((c + NP) % NP), R = w / g; if (g > 0 && R > D[o] && R < 620) D[o] = R; } }
  const devam = dinlen?.devam ?? birlestir(D, devamHarita(bicim)); for (let o = 0; o < D.length; o++) { const w = devam[4 * o + 1], e = devam[4 * o + 2], r = devam[4 * o] + (dinlen && D[e] ? devam[4 * o + 3] * (D[e] - dinlen.h[4 * e]) : 0); h[4 * o] = D[o] ? r + w * (D[o] - r) : r; }
  duzelt?.(h); for (let j = 0; j < NT; j++) for (let i = 0; i < NP; i++) { // yüzeyin normali: F = |q| − R(φ, θ)
    const o = j * NP + i, r = h[4 * o], a = h[4 * (j * NP + ((i + 1) % NP))], b = h[4 * (j * NP + ((i + NP - 1) % NP))], c = h[4 * (Math.min(NT - 1, j + 1) * NP + i)], e = h[4 * (Math.max(0, j - 1) * NP + i)], t = ((j + 0.5) / NT) * Math.PI, f = ((i + 0.5) / NP) * DP - Math.PI, s = Math.max(0.02, Math.sin(t)), ct = Math.cos(t), sf = Math.sin(f), cf = Math.cos(f), gf = (a - b) * (NP / DP / 2) / (r * s), gt = (c - e) * (NT / Math.PI / 2) / r;
    const nx = s * sf - gf * cf - gt * ct * sf, ny = ct + gt * s, nz = s * cf + gf * sf - gt * ct * cf, l = Math.sqrt(nx * nx + ny * ny + nz * nz); h[4 * o + 1] = nx / l; h[4 * o + 2] = ny / l; h[4 * o + 3] = nz / l; }
  return { h, devam };
}
/** Noktanın deriye uzaklığı ve normali → s = [uzaklık, nx, ny, nz]. */
export function yokla(B: Beden, x: number, y: number, z: number, s: Float64Array): void {
  x -= MB[0]; y -= MB[1]; z -= MB[2]; const r = Math.sqrt(x * x + y * y + z * z), u = ((Math.atan2(x, z) + Math.PI) / (2 * Math.PI)) * NP - 0.5, v = Math.min(NT - 1.001, Math.max(0, (Math.acos(y / r) / Math.PI) * NT - 0.5)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, i0 = (i + NP) % NP, i1 = (i + 1) % NP, h = B.h;
  const o = 4 * (j * NP + i0), p = 4 * (j * NP + i1), q = o + 4 * NP, t = p + 4 * NP, w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b; const R = h[o] * w0 + h[p] * w1 + h[q] * w2 + h[t] * w3; let nx = h[o + 1] * w0 + h[p + 1] * w1 + h[q + 1] * w2 + h[t + 1] * w3, ny = h[o + 2] * w0 + h[p + 2] * w1 + h[q + 2] * w2 + h[t + 2] * w3, nz = h[o + 3] * w0 + h[p + 3] * w1 + h[q + 3] * w2 + h[t + 3] * w3; const l = 1 / Math.sqrt(nx * nx + ny * ny + nz * nz); nx *= l; ny *= l; nz *= l;
  s[0] = (r - R) * ((nx * x + ny * y + nz * z) / r); s[1] = nx; s[2] = ny; s[3] = nz;
}
