/**
 * BAŞA GİYDİRME: `yuzKur(kafa, kisi)` baş ağını UV'de bir kez tarar ve derinin istediği her şeyi oradan okur: bölge ağırlığı, yerel ölçek (metrik), oluk yönü,
 * önden görünüş ↔ UV, dudak kenarına uzaklık ve AĞDAKİ VADİLER (kırışığın ince dibi oraya oturur). Biçim değişince hepsi yeniden bulunur; elle UV yok. Mm; UV karesi 400 mm.
 */
import { BOLGELER, type Kafa } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { ADLAR, yon, type Yuz } from './bolge.ts';

export type N2 = [number, number];
/** Ağdaki kıvrımın dip çizgisi: UV karesinde mm noktalar (~0,4 mm arayla), her noktada içbükey eğrilik (1/mm), ortadaki bölgenin adı. */
export interface Vadi { n: N2[]; k: number[]; bolge: string }
export interface BasYuz extends Yuz { vadi: Vadi[]; /** gerçek yerdeki (mm) deri noktasının UV'si (kare mm) */ uv3(p: ArrayLike<number>): N2; /** işaret noktası, mm; ağda yoksa null (ona bağlı çizgiler çizilmez) */ nokta(ad: string): [number, number, number] | null; /** köşe dizisi → kare mm */ egri(ad: string): N2[]; ms: Record<string, number> }

const MM = 400, ES: Record<string, string> = { ustdudakderisi: 'ustdudak', kafaderisi: 'kafa', dudak: 'ustdudak' /* kırmızı dudak uzaklıktan boyanır; altındaki deri budur */, kapakici: 'gozalti', agizici: 'ustdudak' /* zarın kendisi `ic` maskesinden */, burunici: 'burunkanadi', govde: 'boyun' };
/** Vadi aranan bölgeler. Kapak, burun kanadı, kulak ve ağızdaki içbükeylik kırışık değil, organın kendi biçimi. */
const VADILI: Record<string, number> = { alin: 4, kasarasi: 1.3, sakak: 2, gozalti: 1, kazayagi: 2, elmacik: 1.3, yanak: 1.3, oluk: 1, cene: 0.8, cenealti: 1.3, boyun: 1.6, burunsirti: 0.8 }; // eşik çarpanı: alın kıvrımı geniş ve sığ

export function yuzKur(K: Kafa, _kisi: Kisi): BasYuz {
  const t0 = performance.now(), ms: Record<string, number> = {}, an = (a: string) => { ms[a] = Math.round(performance.now() - t0); }, { uv: U, ucgen: F, asil } = K, nv = U.length / 2, V = new Float32Array(3 * nv), Nk = new Float32Array(3 * nv);
  for (let i = 0; i < V.length; i++) V[i] = K.konum[i] * 1000;
  for (let i = 0; i < F.length; i += 3) { const a = 3 * F[i], b = 3 * F[i + 1], c = 3 * F[i + 2], x1 = V[b] - V[a], y1 = V[b + 1] - V[a + 1], z1 = V[b + 2] - V[a + 2], x2 = V[c] - V[a], y2 = V[c + 1] - V[a + 1], z2 = V[c + 2] - V[a + 2], nx = y1 * z2 - z1 * y2, ny = z1 * x2 - x1 * z2, nz = x1 * y2 - y1 * x2; for (const v of [a, b, c]) { const s = 3 * asil[v / 3]; Nk[s] += nx; Nk[s + 1] += ny; Nk[s + 2] += nz; } }
  for (let v = 0; v < nv; v++) { const s = 3 * asil[v]; if (s === 3 * v) { const l = Math.hypot(Nk[s], Nk[s + 1], Nk[s + 2]) || 1; Nk[s] /= l; Nk[s + 1] /= l; Nk[s + 2] /= l; } } for (let v = 0; v < nv; v++) if (asil[v] !== v) for (let a = 0; a < 3; a++) Nk[3 * v + a] = Nk[3 * asil[v] + a];
  const sakal = new Float32Array(nv); { const M = K.maske; for (let v = 0; v < nv; v++) sakal[v] = Math.max(M.cenesakal[v], M.biyik[v], 0.55 * M.yanaksakal[v], 0.5 * M.boyunsakal[v], M.favori[v]); }

  // --- UV taraması: yer + normal + sakal (7 kanal), en yakın köşenin bölgesi
  const N = 1024, R = new Float32Array(7 * N * N), B = new Uint8Array(N * N).fill(255), h = MM / N;
  tara(F, (v) => U[2 * v] * N - 0.5, (v) => U[2 * v + 1] * N - 0.5, N, N, (o, a, b, c, i, j, k) => { for (let e = 0; e < 3; e++) { R[7 * o + e] = i * V[3 * a + e] + j * V[3 * b + e] + k * V[3 * c + e]; R[7 * o + 3 + e] = i * Nk[3 * a + e] + j * Nk[3 * b + e] + k * Nk[3 * c + e]; } R[7 * o + 6] = i * sakal[a] + j * sakal[b] + k * sakal[c]; B[o] = K.bolge[i > j && i > k ? a : j > k ? b : c]; }); an('uv');

  // --- seyrek ızgara (1,56 mm): bölge payı, metrik, oluk yönü, sakal; ada dışına taşırılır
  const G = 256, q = N / G, M = ADLAR.length, NK = M + 6, S = new Float32Array(G * G * NK), dolu = new Float32Array(G * G), es = BOLGELER.map((b) => ADLAR.indexOf((ES[b] ?? b) as (typeof ADLAR)[number]));
  const YT = new Float32Array(61 * 91 * 2); for (let j = 0; j < 91; j++) for (let i = 0; i < 61; i++) YT.set(yon(-120 + 4 * i, -215 + 4 * j), 2 * (j * 61 + i)); // yön çıpaları 4 mm'lik tabloda: 43 çıpanın üssü her hücrede hesaplanmasın
  const yonT = (x: number, y: number): N2 => { const a = Math.min(59.99, Math.max(0, (x + 120) / 4)), b = Math.min(89.99, Math.max(0, (y + 215) / 4)), i = Math.floor(a), j = Math.floor(b), f = a - i, h = b - j, o = 2 * (j * 61 + i), g = (k: number) => (YT[o + k] * (1 - f) + YT[o + 2 + k] * f) * (1 - h) + (YT[o + 122 + k] * (1 - f) + YT[o + 124 + k] * f) * h; return [g(0), g(1)]; };
  for (let gy = 0; gy < G; gy++) for (let gx = 0; gx < G; gx++) {
    let n = 0, E = 0, Fm = 0, H = 0, sk = 0, m = 0; const o = gy * G + gx, s = o * NK, P = [0, 0, 0], T = [0, 0, 0], pu = [0, 0, 0], pv = [0, 0, 0], nr = [0, 0, 0];
    for (let y = 0; y < q; y++) for (let x = 0; x < q; x++) { const X = gx * q + x, Y = gy * q + y, t = Y * N + X; if (B[t] === 255) continue; n++; S[s + es[B[t]]]++; sk += R[7 * t + 6]; for (let e = 0; e < 3; e++) { P[e] += R[7 * t + e]; nr[e] += R[7 * t + 3 + e]; }
      const x1 = X + 1 < N && B[t + 1] !== 255 ? 1 : 0, y1 = Y + 1 < N && B[t + N] !== 255 ? 1 : 0; if (!x1 || !y1) continue; m++; for (let e = 0; e < 3; e++) { const a = (R[7 * (t + 1) + e] - R[7 * t + e]) / h, b = (R[7 * (t + N) + e] - R[7 * t + e]) / h; E += a * a; Fm += a * b; H += b * b; pu[e] += a; pv[e] += b; } }
    if (!n || !m) continue; for (let k = 0; k < M; k++) S[s + k] /= n; dolu[o] = 1; E /= m; Fm /= m; H /= m; const [a11, a12, a22] = karekok(E, Fm, H), det = a11 * a22 - a12 * a12; S[s + M] = a11; S[s + M + 1] = a12; S[s + M + 2] = a22; S[s + M + 5] = sk / n;
    // Yön: önde çıpalar (bolge.ts), boyun / kafa / kulakta eksene dik (yatay). Teğete izdüşüm → √metrik çerçevesi.
    const nl = Math.hypot(nr[0], nr[1], nr[2]) || 1, X = P[0] / n, Y = P[1] / n, Z = P[2] / n, [c2, s2] = yonT(X, Y), th = Math.atan2(s2, c2) / 2, on = yum(5, 45, Z) * (Y < -100 ? 0 : 1); const yat = 1 - on;
    const yt = [nr[2] / nl, 0, -nr[0] / nl], sg = yt[0] * Math.cos(th) < 0 ? -1 : 1; for (let e = 0; e < 3; e++) T[e] = on * (e === 0 ? Math.cos(th) : e === 1 ? Math.sin(th) : 0) + yat * sg * yt[e];
    let tu = 0, tv = 0; for (let e = 0; e < 3; e++) { tu += (pu[e] / m) * T[e]; tv += (pv[e] / m) * T[e]; } const rx = (a22 * tu - a12 * tv) / det, ry = (a11 * tv - a12 * tu) / det, l2 = rx * rx + ry * ry || 1; S[s + M + 3] = (rx * rx - ry * ry) / l2; S[s + M + 4] = (2 * rx * ry) / l2;
  }
  const ada = dolu.slice();
  for (let r = 0; r < 20; r++) { if (r === 2) ada.set(dolu); const d2 = dolu.slice(); for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const o = y * G + x; if (dolu[o]) continue; let n = 0; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + i, Y = y + j, p = Y * G + X; if (X < 0 || Y < 0 || X >= G || Y >= G || !dolu[p]) continue; n++; for (let k = 0; k < NK; k++) S[o * NK + k] += S[p * NK + k]; } if (n) { for (let k = 0; k < NK; k++) S[o * NK + k] /= n; d2[o] = 1; } } dolu.set(d2); }
  for (let o = 0; o < G * G; o++) if (!dolu[o]) { S[o * NK + ADLAR.indexOf('kafa')] = 1; S[o * NK + M] = S[o * NK + M + 2] = 1; S[o * NK + M + 3] = 1; }
  { const T = new Float32Array(S.length); for (let g = 0; g < 2; g++) for (const [dx, dy] of [[1, 0], [0, 1]]) { for (let y = 0; y < G; y++) for (let x = 0; x < G; x++) { const o = (y * G + x) * NK; for (let k = 0; k < NK; k++) T[o + k] = 0; for (let r = -1; r <= 1; r++) { const p = (Math.min(G - 1, Math.max(0, y + r * dy)) * G + Math.min(G - 1, Math.max(0, x + r * dx))) * NK; for (let k = 0; k < NK; k++) T[o + k] += S[p + k] / 3; } } S.set(T); } }
  const cek = (u: number, v: number, k: number): number => { const x = Math.min(G - 1.001, Math.max(0, u * G - 0.5)), y = Math.min(G - 1.001, Math.max(0, v * G - 0.5)), i = Math.floor(x), j = Math.floor(y), a = x - i, b = y - j, o = (j * G + i) * NK + k; return (S[o] * (1 - a) + S[o + NK] * a) * (1 - b) + (S[o + G * NK] * (1 - a) + S[o + (G + 1) * NK] * a) * b; }; an('ızgara');

  // --- önden görünüş (x, y mm) → UV; 1 mm, en öndeki kazanır
  const GX = 240, GY = 360, X0 = -120, Y0 = -215, on = new Float32Array(3 * GX * GY).fill(-1e9); const icte = (v: number) => /ici$/.test(BOLGELER[K.bolge[v]]);
  tara(F, (v) => V[3 * v] - X0, (v) => V[3 * v + 1] - Y0, GX, GY, (o, a, b, c, i, j, k) => { const z = i * V[3 * a + 2] + j * V[3 * b + 2] + k * V[3 * c + 2]; if (z <= on[3 * o + 2] || Nk[3 * a + 2] < 0.05 || icte(a)) return; on[3 * o] = i * U[2 * a] + j * U[2 * b] + k * U[2 * c]; on[3 * o + 1] = i * U[2 * a + 1] + j * U[2 * b + 1] + k * U[2 * c + 1]; on[3 * o + 2] = z; }); an('önden');
  const onUv = (x: number, y: number): N2 => { const fx = x - X0, fy = y - Y0, i = Math.floor(fx), j = Math.floor(fy); let w = 0, u = 0, v = 0; for (const [p, r] of [[0, 0], [1, 0], [0, 1], [1, 1]]) { const X = i + p, Y = j + r, o = 3 * (Y * GX + X); if (X < 0 || Y < 0 || X >= GX || Y >= GY || on[o + 2] < -1e8) continue; const g = Math.abs(1 - p - (fx - i)) * Math.abs(1 - r - (fy - j)) + 1e-6; w += g; u += g * on[o]; v += g * on[o + 1]; } return w > 0 ? [u / w, v / w] : [-9, -9]; };

  // --- dudak: kırmızı kenarın çokgenine işaretli uzaklık (mm, + içeride), 8 mm'ye dek
  const egri = (ad: string): N2[] => Array.from(K.egri[ad] ?? [], (v): N2 => [U[2 * v] * MM, U[2 * v + 1] * MM]), cok = [...egri('dudak_ust_sinir'), ...egri('dudak_alt_sinir').reverse()], kx = cok.map((p) => p[0]), ky = cok.map((p) => p[1]), [bx0, bx1, by0, by1] = [Math.min(...kx) - 8, Math.max(...kx) + 8, Math.min(...ky) - 8, Math.max(...ky) + 8];
  const dudak = (u: number, v: number): number => { const x = u * MM, y = v * MM; if (!cok.length || x < bx0 || x > bx1 || y < by0 || y > by1) return -8; let en = 64, ic = false; for (let i = 0, j = cok.length - 1; i < cok.length; j = i++) { const [ax, ay] = cok[j], [bx, by] = cok[i], ex = bx - ax, ey = by - ay, t = Math.max(0, Math.min(1, ((x - ax) * ex + (y - ay) * ey) / (ex * ex + ey * ey || 1))), d = (x - ax - t * ex) ** 2 + (y - ay - t * ey) ** 2; if (d < en) en = d; if (ay > y !== by > y && x < ax + ((y - ay) / (by - ay)) * ex) ic = !ic; } return (ic ? 1 : -1) * Math.sqrt(en); };

  const icler = [egri('dudak_ust_ic'), egri('dudak_alt_ic')], islak = (u: number, v: number): number => { const x = u * MM, y = v * MM; if (x < bx0 || x > bx1 || y < by0 || y > by1) return 8; let en = 64; for (const c of icler) for (const p of c) en = Math.min(en, (p[0] - x) ** 2 + (p[1] - y) ** 2); return Math.sqrt(en); };
  const yer = (u: number, v: number): [number, number, number] => { const X = Math.min(N - 1, Math.max(0, Math.floor(u * N))), Y = Math.min(N - 1, Math.max(0, Math.floor(v * N))); for (let r = 0; r < 7; r++) for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i += Math.abs(j) === r ? 1 : Math.max(1, 2 * r)) { const x = X + i, y = Y + j, o = y * N + x; if (x >= 0 && y >= 0 && x < N && y < N && B[o] !== 255) return [R[7 * o], R[7 * o + 1], R[7 * o + 2]]; } return [u * MM, v * MM, 0]; };
  const zar = BOLGELER.map((b) => /^(kapakici|agizici)$/.test(b)), ic = (u: number, v: number): number => { const X = Math.floor(u * N - 0.5), Y = Math.floor(v * N - 0.5); let n = 0, t = 0; for (let j = -1; j < 3; j++) for (let i = -1; i < 3; i++) { const o = Math.min(N - 1, Math.max(0, Y + j)) * N + Math.min(N - 1, Math.max(0, X + i)); if (B[o] !== 255) { n++; t += +zar[B[o]]; } } return n ? t / n : 0; };
  // --- vadiler
  const vadi = vadiBul(R, B, N, h); an('vadi');
  const uv3 = (p: ArrayLike<number>): N2 => { let en = 1e9, y = 0; for (let v = 0; v < nv; v++) { const d = (V[3 * v] - p[0]) ** 2 + (V[3 * v + 1] - p[1]) ** 2 + (V[3 * v + 2] - p[2]) ** 2; if (d < en && !icte(v)) { en = d; y = v; } } return [U[2 * y] * MM, U[2 * y + 1] * MM]; };
  // Öncelik: makroda bakılan deri (yüz, kulak, boynun önü) 1; saç içi, ense, gövde, ağız içi 0. Hücre kaydı yalnız > 0 karolarda tutulur.
  const once = ADLAR.map((a) => (/^kafa$/.test(a) ? 0 : 1)), iy = ADLAR.indexOf('boyun'), onc = new Float32Array(G * G); for (let o = 0; o < G * G; o++) { let t = 0; for (let k = 0; k < M; k++) t += S[o * NK + k] * once[k]; const x = (o % G) * q + 1, y = Math.floor(o / G) * q + 1, p = 7 * (y * N + x), bo = S[o * NK + iy]; t *= 1 - bo * (1 - yum(-25, 0, R[p + 2]) * yum(-185, -165, R[p + 1])); onc[o] = !ada[o] ? -1 : B[y * N + x] === 255 ? 0.06 * +(t > 0.5) : t; }
  // Kısa saçta saç çizgisinin gerisi de görünür: yüzden 25 mm içeri (ızgara 1,56 mm) kayıt sürer; ense ve boyun arkası hariç.
  { const kf = ADLAR.indexOf('kafa'); let uc: number[] = []; const gz = new Uint8Array(G * G); for (let o = 0; o < G * G; o++) if (ada[o] && onc[o] > 0.5 && S[o * NK + iy] < 0.5) { gz[o] = 1; uc.push(o); } for (let t = 0; t < 16; t++) { const y: number[] = []; for (const o of uc) for (const p of [o - 1, o + 1, o - G, o + G]) { if (p < 0 || p >= G * G || gz[p] || !ada[p]) continue; gz[p] = 1; const n = 7 * ((Math.floor(p / G) * q + 1) * N + (p % G) * q + 1); if (S[p * NK + kf] < 0.3 || R[n + 2] < -30) continue; onc[p] = Math.max(onc[p], 0.95); y.push(p); } uc = y; } }
  const oncelik = (u: number, v: number): number => onc[Math.min(G - 1, Math.floor(v * G)) * G + Math.min(G - 1, Math.floor(u * G))];
  return { mm: MM, konum: (u, v) => { const i = Math.min(N - 1, Math.floor(u * N)), j = Math.min(N - 1, Math.floor(v * N)), o = 7 * (j * N + i); return [R[o], R[o + 1]]; }, uv: onUv, agirlik: (u, v) => ADLAR.map((_, k) => cek(u, v, k)), olcek: (u, v) => [cek(u, v, M), cek(u, v, M + 1), cek(u, v, M + 2)], yonu: (u, v) => [cek(u, v, M + 3), cek(u, v, M + 4)], sakal: (u, v) => cek(u, v, M + 5), dudak, islak, ic, oncelik, yer,
    vadi, uv3, egri, nokta: (ad) => { const v = K.nokta[ad]; if (v === undefined) return null; return [V[3 * v], V[3 * v + 1], V[3 * v + 2]]; }, ms };
}
const yum = (a: number, b: number, x: number) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Bakışımlı artı tanımlı 2×2'nin karekökü. */
const karekok = (a: number, b: number, c: number): [number, number, number] => { const s = Math.sqrt(Math.max(1e-9, a * c - b * b)), t = Math.sqrt(a + c + 2 * s); return [(a + s) / t, b / t, (c + s) / t]; };
/** Üçgenleri (x, y) düzleminde tarar; her dolu piksel için ağırlıklarıyla çağırır. */
function tara(F: Uint32Array, X: (v: number) => number, Y: (v: number) => number, W: number, H: number, f: (o: number, a: number, b: number, c: number, i: number, j: number, k: number) => void): void {
  for (let t = 0; t < F.length; t += 3) {
    const a = F[t], b = F[t + 1], c = F[t + 2], ax = X(a), ay = Y(a), bx = X(b), by = Y(b), cx = X(c), cy = Y(c), d = (bx - ax) * (cy - ay) - (by - ay) * (cx - ax); if (Math.abs(d) < 1e-9) continue; const x0 = Math.max(0, Math.ceil(Math.min(ax, bx, cx) - 1e-4)), x1 = Math.min(W - 1, Math.max(ax, bx, cx) + 1e-4), y1 = Math.min(H - 1, Math.max(ay, by, cy) + 1e-4);
    for (let y = Math.max(0, Math.ceil(Math.min(ay, by, cy) - 1e-4)); y <= y1; y++) for (let x = x0; x <= x1; x++) { const i = ((bx - x) * (cy - y) - (by - y) * (cx - x)) / d, j = ((cx - x) * (ay - y) - (cy - y) * (ax - x)) / d, k = 1 - i - j; if (i > -1e-4 && j > -1e-4 && k > -1e-4) f(y * W + x, a, b, c, i, j, k); }
  }
}

/**
 * Vadi çizgileri: biçim işlemcisinin (dN·dP) en küçük özdeğeri κ < 0 olan yön boyunca en çukur yerler. En güçlüsünden başlanır, dip boyunca iki yana yürünür
 * (her adımda dibe yeniden oturur), zayıf eşiğin altında biter: süreklilik + iki eşik (Canny'nin gecikmeli eşiği gibi).
 */
function vadiBul(R: Float32Array, B: Uint8Array, N: number, h: number, ALT = 0.05, UST = 0.1): Vadi[] {
  const K = new Float32Array(N * N), D = new Float32Array(2 * N * N), izin = BOLGELER.map((b) => VADILI[b] ?? 0), A = 2; // ±0,8 mm fark
  for (let y = A; y < N - A; y++) for (let x = A; x < N - A; x++) {
    const o = y * N + x; if (B[o] === 255 || !izin[B[o]]) continue; const l = o - A, r = o + A, a = o - A * N, b = o + A * N; if (B[l] === 255 || B[r] === 255 || B[a] === 255 || B[b] === 255) continue;
    let E = 0, F = 0, G = 0, L = 0, M = 0, H = 0; for (let e = 0; e < 3; e++) { const pu = R[7 * r + e] - R[7 * l + e], pv = R[7 * b + e] - R[7 * a + e], nu = R[7 * r + 3 + e] - R[7 * l + 3 + e], nw = R[7 * b + 3 + e] - R[7 * a + 3 + e]; E += pu * pu; F += pu * pv; G += pv * pv; L += nu * pu; M += (nu * pv + nw * pu) / 2; H += nw * pv; }
    const p = Math.sqrt(E), q = F / p, s = Math.sqrt(Math.max(1e-9, G - q * q)), s11 = L / E, s12 = (M - (q / p) * L) / (p * s), s22 = (H - (2 * q * M) / p + ((q * q) / E) * L) / (s * s), t = (s11 + s22) / 2, f = Math.hypot((s11 - s22) / 2, s12), k = -(t - f) * izin[B[o]]; if (k < ALT * 0.7) continue;
    // özvektör (dibe dik, gerçek çerçevede) → dip yönü → UV
    const th = 0.5 * Math.atan2(2 * s12, s11 - s22) + Math.PI / 2, dx = -Math.sin(th), dy = Math.cos(th), dv = dy / s, du = (dx - q * dv) / p, dl = Math.hypot(du, dv) || 1; K[o] = k; D[2 * o] = du / dl; D[2 * o + 1] = dv / dl;
  }
  const oku = (x: number, y: number): number => { const i = Math.floor(x), j = Math.floor(y); if (i < 1 || j < 1 || i >= N - 2 || j >= N - 2) return 0; const a = x - i, b = y - j, o = j * N + i; return (K[o] * (1 - a) + K[o + 1] * a) * (1 - b) + (K[o + N] * (1 - a) + K[o + N + 1] * a) * b; };
  const oturt = (x: number, y: number, dx: number, dy: number, s: number): [number, number, number] => { let en = -1, t = 0; for (let i = -4; i <= 4; i++) { const k = oku(x - dy * i * s, y + dx * i * s); if (k > en) { en = k; t = i * s; } } return [x - dy * t, y + dx * t, en]; };
  const aday: number[] = []; for (let o = 0; o < N * N; o++) if (K[o] > UST) { const dx = D[2 * o], dy = D[2 * o + 1], x = o % N, y = Math.floor(o / N); if (K[o] >= oku(x - dy, y + dx) && K[o] >= oku(x + dy, y - dx)) aday.push(o); } aday.sort((a, b) => K[b] - K[a]);
  const gor = new Uint8Array(N * N), cik: Vadi[] = [], isaret = (x: number, y: number, r: number) => { const X = Math.round(x), Y = Math.round(y); for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) gor[(Y + j) * N + X + i] = 1; };
  for (const o of aday) {
    if (gor[o]) continue; const yol = (yan: 1 | -1): [number, number, number][] => { let x = o % N, y = Math.floor(o / N), dx = yan * D[2 * o], dy = yan * D[2 * o + 1]; const p: [number, number, number][] = []; for (let i = 0; i < 400; i++) { x += dx; y += dy; const [a, b, k] = oturt(x, y, dx, dy, 0.25); if (k < ALT || gor[Math.round(b) * N + Math.round(a)]) break; x = a; y = b; p.push([x, y, k]); const e = Math.round(y) * N + Math.round(x), sg = D[2 * e] * dx + D[2 * e + 1] * dy < 0 ? -1 : 1; let ex = 0.6 * dx + 0.4 * sg * D[2 * e], ey = 0.6 * dy + 0.4 * sg * D[2 * e + 1]; const l = Math.hypot(ex, ey) || 1; ex /= l; ey /= l; dx = ex; dy = ey; } return p; };
    const p = [...yol(-1).reverse(), [o % N, Math.floor(o / N), K[o]] as [number, number, number], ...yol(1)]; for (const [x, y] of p) isaret(x, y, 4); if (p.length * h < 6) continue;
    // üç geçiş yumuşatma: teksel titremesi kalmasın
    for (let t = 0; t < 6; t++) for (let i = 1; i < p.length - 1; i++) for (const e of [0, 1, 2]) p[i][e] = 0.5 * p[i][e] + 0.25 * (p[i - 1][e] + p[i + 1][e]); const m = p[p.length >> 1]; const bo = BOLGELER[B[Math.round(m[1]) * N + Math.round(m[0])]] ?? 'yanak'; cik.push({ n: p.map(([x, y]) => [(x + 0.5) * h, (y + 0.5) * h]), k: p.map((z) => z[2] / (VADILI[bo] ?? 1)), bolge: bo });
  }
  return cik;
}
