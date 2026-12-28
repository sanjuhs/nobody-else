/** 8 YAŞIN YANAK YANI: şakaktan elmacığa inen yüzey bizde önden kulağa 40 mm boyunca düz bir levhaydı; kenar cetvel gibi iniyor, favoriyi ve kulağın önünü kesiyordu. Hedefin ön, 30° ve 60° portrelerinden çözülmüş kamerada ölçüldü. Tablodan ayrı durur (`boyun8.ts` gibi). */
/** İçeri çekilme, 0,1 mm: düzgün kübik B-eğri katsayıları. Satır y = 62, 54 … −26 mm; sütun z = 6, 14 … 78 mm. Kulağın dibinde (z ≤ 10), göz köşesinde (|x| ≤ 48) ve elmacığın altında 0: alt yüzün eni ve kulak yerinde kalır. */
const Y0 = 62, Z0 = 6, ADIM = 8, SUTUN = 10;
const K = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 3, 8, 11, 10, 6, 2, 0, 0,
  0, 0, 8, 22, 30, 26, 14, 4, 0, 0,
  0, 0, 11, 33, 45, 39, 23, 7, 0, 0,
  0, 0, 12, 34, 44, 39, 25, 10, 0, 0,
  0, 0, 10, 25, 32, 29, 20, 11, 1, 0,
  0, 0, 6, 13, 17, 17, 14, 11, 2, 0,
  0, 0, 3, 8, 10, 9, 6, 4, 0, 0,
  0, 0, 1, 4, 4, 4, 2, 1, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
];
const SATIR = K.length / SUTUN, agir = (t: number): [number, number, number, number] => { const u = 1 - t; return [(u * u * u) / 6, (3 * t * t * t - 6 * t * t + 4) / 6, (3 * u * u * u - 6 * u * u + 4) / 6, (t * t * t) / 6]; };
/** 8'in kendi biçiminde (mm) bir noktanın orta düzleme çekilmesi, mm. */
export function yanak8(x: number, y: number, z: number): number {
  const s = (Y0 - y) / ADIM, k = (z - Z0) / ADIM, i = Math.floor(s), j = Math.floor(k), g = (Math.abs(x) - 48) / 8; if (g <= 0 || i < -1 || j < -1 || i > SATIR || j > SUTUN) return 0;
  const a = agir(s - i), b = agir(k - j); let t = 0; for (let p = 0; p < 4; p++) { const r = i - 1 + p; if (r < 0 || r >= SATIR) continue; for (let q = 0; q < 4; q++) { const c = j - 1 + q; if (c >= 0 && c < SUTUN) t += a[p] * b[q] * K[r * SUTUN + c]; } } return (t / 10) * (g >= 1 ? 1 : g * g * (3 - 2 * g));
}
/** Bütün baş (mm, xyz), yerinde değişir; `yon` −1: düzeltmesiz hâline döner. */
export function yanakOturt<T extends Float32Array | Float64Array>(X: T, yon: 1 | -1 = 1): T {
  for (let i = 0; i < X.length; i += 3) { const x = X[i], y = X[i + 1], z = X[i + 2]; let h = yanak8(x, y, z); if (yon < 0) for (let t = 0; t < 12; t++) h = yanak8(x + Math.sign(x) * h, y, z); if (h) X[i] = x - yon * Math.sign(x) * h; } return X;
}
