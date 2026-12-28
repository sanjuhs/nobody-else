/** Uzaklık alanı parçaları (mm). Dışarısı +, içerisi −. Birleşimler üçüncü derece: eğriliği de sürekli, ışıkta iz bırakmaz. */
export type Alan = (x: number, y: number, z: number) => number;
export const smin = (a: number, b: number, k: number) => { const h = k - Math.abs(a - b); return (a < b ? a : b) - (h > 0 ? h * h * h / (6 * k * k) : 0); };
export const smax = (a: number, b: number, k: number) => -smin(-a, -b, k);
export const gecis = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
export const kar = (a: number, b: number, t: number) => a + (b - a) * t;

/** Noktalardan geçen doğal kübik eğri, y = f(x); uçların dışında son eğimle sürer. */
export function cizgi(p: number[][]): (x: number) => number {
  p = [...p].sort((a, b) => a[0] - b[0]);
  const n = p.length, m = new Float64Array(n), c = new Float64Array(n), d = new Float64Array(n);
  for (let i = 1; i < n - 1; i++) {
    const h0 = p[i][0] - p[i - 1][0], h1 = p[i + 1][0] - p[i][0], w = 2 * (h0 + h1) - h0 * c[i - 1];
    c[i] = h1 / w; d[i] = (6 * ((p[i + 1][1] - p[i][1]) / h1 - (p[i][1] - p[i - 1][1]) / h0) - h0 * d[i - 1]) / w;
  }
  for (let i = n - 2; i > 0; i--) m[i] = d[i] - c[i] * m[i + 1];
  const tam = (x: number) => {
    let i = 0; while (i < n - 2 && x > p[i + 1][0]) i++;
    const h = p[i + 1][0] - p[i][0], u = Math.min(p[n - 1][0], Math.max(p[0][0], x)), a = (p[i + 1][0] - u) / h, b = 1 - a;
    const y = a * p[i][1] + b * p[i + 1][1] + ((a * a * a - a) * m[i] + (b * b * b - b) * m[i + 1]) * h * h / 6;
    const e = (p[i + 1][1] - p[i][1]) / h + ((3 * b * b - 1) * m[i + 1] - (3 * a * a - 1) * m[i]) * h / 6;
    return y + (x - u) * e;
  };
  const x0 = p[0][0], x1 = p[n - 1][0], N = 512, T = Float64Array.from({ length: N + 1 }, (_, i) => tam(x0 + (x1 - x0) * i / N)), q = N / (x1 - x0);
  return (x) => { if (x <= x0 || x >= x1) return tam(x); const t = (x - x0) * q, i = t | 0; return T[i] + (T[i + 1] - T[i]) * (t - i); };
}

/** Noktalardan geçen uzay eğrisi (merkezcil Catmull-Rom), aralık başına `alt` parça; her nokta istenen sayıda bileşen (x, y, z, r…). */
export function egri(p: number[][], alt = 8): number[][] {
  const cik: number[][] = [], n = p.length, q = [p[0].map((v, k) => 2 * v - p[1][k]), ...p, p[n - 1].map((v, k) => 2 * v - p[n - 2][k])];
  const adim = (a: number[], b: number[]) => Math.sqrt(Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])) || 1e-6;
  for (let i = 1; i < n; i++) {
    const [a, b, c, d] = [q[i - 1], q[i], q[i + 1], q[i + 2]], t1 = adim(a, b), t2 = t1 + adim(b, c), t3 = t2 + adim(c, d);
    for (let j = 0; j < alt; j++) {
      const t = t1 + (t2 - t1) * j / alt;
      cik.push(b.map((_, k) => {
        const A1 = (a[k] * (t1 - t) + b[k] * t) / t1, A2 = (b[k] * (t2 - t) + c[k] * (t - t1)) / (t2 - t1), A3 = (c[k] * (t3 - t) + d[k] * (t - t2)) / (t3 - t2);
        const B1 = (A1 * (t2 - t) + A2 * t) / t2, B2 = (A2 * (t3 - t) + A3 * (t - t1)) / (t3 - t1); return (B1 * (t2 - t) + B2 * (t - t1)) / (t2 - t1);
      }));
    }
  }
  cik.push(p[n - 1]); return cik;
}

/** Hesap kipi. 0: düz; 1: komşuları da sorulacak nokta; 2: 1'dekinin en çok 0,1 mm yanı (en yakın eğri parçası ve taban türevi yeniden aranmaz). */
export let kip = 0;
export const kipKur = (k: number) => { kip = k; };

/** S: [x, y, z, değer, eğim]; komşu noktada doğrusal uzatma. */
export const dogru = (S: Float64Array, x: number, y: number, z: number) => S[3] + S[4] * (x - S[0]) + S[5] * (y - S[1]) + S[6] * (z - S[2]);

/** `yol` sorgusunun yanıtı: uzaklık, oradaki dördüncü bileşen, parça, parçadaki yer (0–1), ucun ötesine taşma (mm). */
export const Y = { d: 0, w: 0, j: 0, t: 0, tas: 0 };
/**
 * Kırık çizgiye en yakın yer; e: [x, y, z, w]. boru: w yarıçaptır, uzaklıktan düşülür. `uzak`tan ötede false.
 * Her `H` mm'lik hücre, içindeki noktalara en yakın olabilecek parça aralığını ilk soruda öğrenir.
 */
export function yol(e: number[][], uzak: number, boru: boolean, H = 2): (x: number, y: number, z: number) => boolean {
  const n = e.length, A = Float64Array.from(e.flatMap((q) => [q[0], q[1], q[2], q[3] ?? 0])), pay = uzak + (boru ? Math.max(...e.map((q) => q[3])) : 0);
  const [ax, ay, az] = [0, 1, 2].map((k) => Math.min(...e.map((q) => q[k])) - pay), [bx, by, bz] = [0, 1, 2].map((k) => Math.max(...e.map((q) => q[k])) + pay), genis = !(uzak < 60) || n < 5;
  const nx = genis ? 0 : Math.ceil((bx - ax) / H), ny = genis ? 0 : Math.ceil((by - ay) / H), nz = genis ? 0 : Math.ceil((bz - az) / H), hucre = new Int32Array(nx * ny * nz), orta = new Float64Array(n), S = new Float64Array(7); let son = 0;
  const parca = (j: number, x: number, y: number, z: number) => {
    const i = 4 * j, ux = A[i + 4] - A[i], uy = A[i + 5] - A[i + 1], uz = A[i + 6] - A[i + 2], px = x - A[i], py = y - A[i + 1], pz = z - A[i + 2]; let t = (px * ux + py * uy + pz * uz) / (ux * ux + uy * uy + uz * uz); t = t < 0 ? 0 : t > 1 ? 1 : t;
    const qx = px - t * ux, qy = py - t * uy, qz = pz - t * uz, d = Math.sqrt(qx * qx + qy * qy + qz * qz); return boru ? d - A[i + 3] - t * (A[i + 7] - A[i + 3]) : d;
  };
  return (x, y, z) => {
    if (kip === 2) { if (son < 0) return false; Y.d = dogru(S, x, y, z); return true; }
    if (x < ax || y < ay || z < az || x > bx || y > by || z > bz) { son = -1; return false; }
    let i = 0, m = n - 2;
    if (!genis) {
      const q = (Math.min(nz - 1, (z - az) / H | 0) * ny + Math.min(ny - 1, (y - ay) / H | 0)) * nx + Math.min(nx - 1, (x - ax) / H | 0); let h = hucre[q];
      if (h === 0) {
        const X = ax + (Math.floor((x - ax) / H) + 0.5) * H, Yy = ay + (Math.floor((y - ay) / H) + 0.5) * H, Z = az + (Math.floor((z - az) / H) + 0.5) * H; let en = 1e9, ilk = -1, sonuncu = 0;
        for (let j = 0; j < n - 1; j++) { const d = orta[j] = parca(j, X, Yy, Z); if (d < en) en = d; }
        if (en > uzak + H) h = -1; else { for (let j = 0; j < n - 1; j++) if (orta[j] <= en + 1.95 * H) { if (ilk < 0) ilk = j; sonuncu = j; } h = (ilk + 1) * 4096 + sonuncu; } hucre[q] = h;
      }
      if (h === -1) { son = -1; return false; }
      i = (h >> 12) - 1; m = h & 4095;
    }
    // En yakın köşe, sonra onun iki yanındaki parçalar.
    let d2 = 1e18, J = i; for (let k = 4 * i, l = i; l <= m + 1; l++, k += 4) { const px = x - A[k], py = y - A[k + 1], pz = z - A[k + 2], q = boru ? Math.sqrt(px * px + py * py + pz * pz) - A[k + 3] : px * px + py * py + pz * pz; if (q < d2) { d2 = q; J = l; } }
    let en = J < n - 1 ? parca(J, x, y, z) : 1e9; if (J > 0) { const d = parca(J - 1, x, y, z); if (d < en) { en = d; J--; } }
    son = J; Y.d = en; Y.j = J; if (en > uzak) { son = -1; return false; } if (boru && !kip) return true;
    const k = 4 * J, ux = A[k + 4] - A[k], uy = A[k + 5] - A[k + 1], uz = A[k + 6] - A[k + 2], u2 = ux * ux + uy * uy + uz * uz, t0 = ((x - A[k]) * ux + (y - A[k + 1]) * uy + (z - A[k + 2]) * uz) / u2, t = t0 < 0 ? 0 : t0 > 1 ? 1 : t0;
    Y.t = t; Y.w = A[k + 3] + t * (A[k + 7] - A[k + 3]); Y.tas = J === 0 && t0 < 0 ? -t0 * Math.sqrt(u2) : J === n - 2 && t0 > 1 ? (t0 - 1) * Math.sqrt(u2) : 0;
    if (kip) { const qx = x - A[k] - t * ux, qy = y - A[k + 1] - t * uy, qz = z - A[k + 2] - t * uz, l = 1 / (Math.sqrt(qx * qx + qy * qy + qz * qz) || 1), r = boru && t === t0 ? (A[k + 7] - A[k + 3]) / u2 : 0; S[0] = x; S[1] = y; S[2] = z; S[3] = en; S[4] = qx * l - r * ux; S[5] = qy * l - r * uy; S[6] = qz * l - r * uz; }
    return true;
  };
}

/** Eğri boyunca değişen yarıçaplı boru; p: [x, y, z, r]. `uzak`tan ötede `uzak` verir: birleşimin k'sinden büyük olmalı. */
export function boru(p: number[][], alt = 6, uzak = 14): Alan { const q = yol(egri(p, alt), uzak, true); return (x, y, z) => (q(x, y, z) ? Y.d : uzak); }

/** Elipsoit: merkez, yarıçaplar, isteğe bağlı dönüş (derece; önce x, sonra y, sonra z ekseni çevresinde). `uzak`tan ötede `uzak` verir. */
export function elips(c: number[], r: number[], don = [0, 0, 0], uzak = 1e9): Alan {
  const [a, b, g] = don.map((q) => q * Math.PI / 180), [ca, sa, cb, sb, cg, sg] = [Math.cos(a), Math.sin(a), Math.cos(b), Math.sin(b), Math.cos(g), Math.sin(g)];
  const m = Float64Array.from([cb * cg, sa * sb * cg - ca * sg, ca * sb * cg + sa * sg, cb * sg, sa * sb * sg + ca * cg, ca * sb * sg - sa * cg, -sb, sa * cb, ca * cb]), [cx, cy, cz] = c, [i, j, k] = r.map((q) => 1 / q), en = (Math.max(...r) + uzak) ** 2;
  const S = new Float64Array(7), dip = -Math.min(...r); let uzakta = false;
  return (x, y, z) => {
    if (kip === 2) return uzakta ? uzak : dogru(S, x, y, z);
    const X = x - cx, Yy = y - cy, Z = z - cz; if (X * X + Yy * Yy + Z * Z > en) { uzakta = true; return uzak; } uzakta = false;
    const u = (m[0] * X + m[3] * Yy + m[6] * Z) * i, v = (m[1] * X + m[4] * Yy + m[7] * Z) * j, w = (m[2] * X + m[5] * Yy + m[8] * Z) * k;
    const k0 = Math.sqrt(u * u + v * v + w * w), k1 = Math.sqrt(u * u * i * i + v * v * j * j + w * w * k * k); if (k1 < 1e-9) { S[3] = dip; S[4] = S[5] = S[6] = 0; return dip; }
    const d = k0 * (k0 - 1) / k1; if (!kip) return d;
    const a = (2 * k0 - 1) / (k0 * k1), b = d / (k1 * k1), p = u * i * (a - b * i * i), q = v * j * (a - b * j * j), s = w * k * (a - b * k * k);
    S[0] = x; S[1] = y; S[2] = z; S[3] = d; S[4] = m[0] * p + m[1] * q + m[2] * s; S[5] = m[3] * p + m[4] * q + m[5] * s; S[6] = m[6] * p + m[7] * q + m[8] * s; return d;
  };
}
export const kure = (cx: number, cy: number, cz: number, r: number): Alan => (x, y, z) => Math.sqrt((x - cx) ** 2 + (y - cy) ** 2 + (z - cz) ** 2) - r;
