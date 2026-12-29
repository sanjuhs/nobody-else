/**
 * KAPAK YAMASI: göz kapağı, katı, göz yarığının kenarı ve pınarın çevresi için sık örgü (şablonun köşe sırası donuk; yama onun üstüne biner). Kaba kenar 0,4–2,3 mm'ydi: çok yakında (piksel 0,03 mm) kapağın çizgisi köşe köşe, kabartısı yüz yüz görünüyordu.
 * Kenarlar ikiye bölünür (karar kenarın kendisinden: komşu üçgen aynı kararı verir, çatlak olmaz) ta ki kapakta ≤ 0,18 mm olsun (6 piksel). Yeni köşenin yeri karttan (src/cizici/yama.wgsl): kaba üçgenin üç köşesi ve normalinden kübik yüzey (Vlachos ve ark. 2001, PN üçgeni); yamanın dış kıyısında düz üçgene iner. Kapak nasıl oynarsa yama onunla yürür.
 * KAPAK YERİ: her köşede (kapak boyunca mm, kenardan mm). İkincisi her karede yeniden ölçülür (kapaktaki yayın o anki boyu): doku kenara bağlıdır, kapak açılınca gerilmez, katın içine girer.
 */
import type { Kafa } from '../sozlesme/kafa.ts';
import { halBul, KAYIT, kapakKayma, kaymaUygula, kurguAl, SUTUN, YANLAR } from './kapak_oynat.ts';

/** Yay tablosu: göz × kapak (üst, alt) × sütun × basamak; basamak dinlenmede 0,5 mm. */
export const BASAMAK = 25, BAS_MM = 0.5;
export interface Yama { /** köşe UV'leri, işçide hazırlanmışsa (`cizici/yamauv.ts`) */ uv?: Float32Array<ArrayBuffer>;
  /** Köşe başına 4 u32: kaba üçgen; b1 | b2 (unorm16); sütun | dinlenmede kenardan mm (float16); eğrilik payı (unorm16) | kapak (0–3; 4, 5: iki kapak arası, göz) << 16 | mm behind the wet edge × 512 << 19. */ kose: Uint32Array<ArrayBuffer>;
  /** Yerel köşe numaraları. */ ucgen: Uint32Array<ArrayBuffer>; /** Yamanın örttüğü kaba üçgenler, bit bit. */ sil: Uint32Array<ArrayBuffer>;
  /** Kapaktaki kaba köşeler: numara; sütun | mm (float16); kapak. */ kaba: Uint32Array<ArrayBuffer>;
  /** Yay tablosunun düğümleri: kaba üçgen; b1 | b2. */ dugum: Uint32Array<ArrayBuffer>;
  /** Yama üçgeni → kaba üçgeni (dokunma ve imleç kaba üçgeni bekler). */ kabasi: Uint32Array<ArrayBuffer>;
}
const F16 = new Float16Array(1), U16 = new Uint16Array(F16.buffer), yarim = (v: number): number => { F16[0] = v; return U16[0]; }, kis = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v)), un16 = (v: number): number => Math.round(65535 * kis(v));
/** İstenen en uzun kenar, mm: kapakta ve kenarda ince, kaşa ve yanağa doğru seyrelir. */ const boyIste = (s: number, ust: boolean): number => 0.18 + 0.4 * kis((s - (ust ? 5 : 2.5)) / 4) + 0.3 * kis((-s - 1.8) / 1);

export function yamaKur(K: Kafa): Yama {
  const nv = K.konum.length / 3, nt = K.ucgen.length / 3, A = K.asil, kap = new Int8Array(nv).fill(-1), dis = new Uint8Array(nv), S = new Float32Array(nv).fill(99), C = new Float32Array(nv), k = kurguAl(K), dugum = new Uint32Array(4 * SUTUN * BASAMAK * 2);
  YANLAR.forEach((yan, g) => { const q = k[yan]; for (let i = 0; i < q.kopya.length; i++) { const v = q.kopya[i], b = q.kopyaBas[i], t = q.on[KAYIT * b + 7]; kap[v] = 2 * g + (t & 2 ? 0 : 1); dis[v] = t & 4 ? 1 : 0; S[v] = q.s[b]; C[v] = q.on[KAYIT * b + 4]; } });
  // How far behind the wet edge of the lid a point lies, mm (0 on the rim and on the skin): the rounded patch must not swell out between the rim and the eyeball.
  const deep = new Float32Array(nv); for (const yan of YANLAR) { const at = (v: number, a: number): number => 1000 * K.konum[3 * v + a], ring = (n: string): number[] => ['ust', 'alt'].flatMap((a) => Array.from(K.egri[`kapak_${a}_${n}_${yan}`])), back = ring('arka'), front = ring('on'); const near = (v: number, R: number[]): number => { let d = 1e9; for (const r of R) d = Math.min(d, Math.hypot(at(v, 0) - at(r, 0), at(v, 1) - at(r, 1), at(v, 2) - at(r, 2))); return d; };
    const wide = new Map<number, number>(back.map((r) => [r, near(r, front)])); for (const v of k[yan].kopya) { if (kap[v] < 0 || dis[v] || S[v] >= 0) continue; let d = 1e9, w = 0; for (const r of back) { const q = Math.hypot(at(v, 0) - at(r, 0), at(v, 1) - at(r, 1), at(v, 2) - at(r, 2)); if (q < d) { d = q; w = wide.get(r)!; } } deep[v] = d < 0.02 || (d < w && near(v, front) < w - 0.02) ? 0 : d; } }
  // Kapalı hâlin yeri: kenar boyu iki uç hâlin uzunundan ölçülür, kapanan kapakta da köşe kalmaz.
  const kapali = Float32Array.from(K.konum), hal = halBul(0, [0, 0], 0); kaymaUygula(kapali, kapakKayma(K, { L: hal, R: hal }));
  // Seçim: kapağın derisi, kenarı ve içinin görünen payı.
  const ic = (v: number): boolean => kap[v] >= 0 && (dis[v] ? S[v] < (kap[v] & 1 ? 6 : 10) : S[v] > -3), secili = new Uint8Array(nt), sil = new Uint32Array(Math.ceil(nt / 32)); let ns = 0;
  for (let t = 0; t < nt; t++) if (ic(K.ucgen[3 * t]) && ic(K.ucgen[3 * t + 1]) && ic(K.ucgen[3 * t + 2])) { secili[t] = 1; ns++; sil[t >> 5] |= 1 << (t & 31); }
  // Kıyı: asıl köşeler arasında yalnız bir seçili üçgeni olan kenar; ucundaki köşelerde eğrilik payı 0.
  const say = new Map<number, number>(), anahtar = (a: number, b: number): number => (a < b ? a * nv + b : b * nv + a), kiyi = new Uint8Array(nv); for (let t = 0; t < nt; t++) if (secili[t]) for (let e = 0; e < 3; e++) { const q = anahtar(A[K.ucgen[3 * t + e]], A[K.ucgen[3 * t + ((e + 1) % 3)]]); say.set(q, (say.get(q) ?? 0) + 1); } for (const [q, s] of say) if (s === 1) { kiyi[Math.floor(q / nv)] = 1; kiyi[q % nv] = 1; }
  // Bölme. Köşe: [kaba üçgen, b1, b2]; kaba köşe ve kaba kenardaki köşe komşularla ortak. Üçgen kendi kaba üçgenini ve köşe ağırlıklarını taşır.
  const COK = 420000, T = new Uint32Array(COK), B1 = new Float32Array(COK), B2 = new Float32Array(COK), P = new Float32Array(3 * COK), Pk = new Float32Array(3 * COK), Sv = new Float32Array(COK), Us = new Uint8Array(COK), kaba = new Int32Array(nv).fill(-1); let n = 0;
  const ekle = (t: number, b1: number, b2: number): number => { const b0 = 1 - b1 - b2, q0 = K.ucgen[3 * t], q1 = K.ucgen[3 * t + 1], q2 = K.ucgen[3 * t + 2]; T[n] = t; B1[n] = b1; B2[n] = b2; for (let a = 0; a < 3; a++) { P[3 * n + a] = 1000 * (b0 * K.konum[3 * q0 + a] + b1 * K.konum[3 * q1 + a] + b2 * K.konum[3 * q2 + a]); Pk[3 * n + a] = 1000 * (b0 * kapali[3 * q0 + a] + b1 * kapali[3 * q1 + a] + b2 * kapali[3 * q2 + a]); } Sv[n] = b0 * S[q0] + b1 * S[q1] + b2 * S[q2]; Us[n] = kap[q0] & 1 ? 0 : 1; return n++; };
  const boy2 = (Q: Float32Array, a: number, b: number): number => { const x = Q[3 * a] - Q[3 * b], y = Q[3 * a + 1] - Q[3 * b + 1], z = Q[3 * a + 2] - Q[3 * b + 2]; return x * x + y * y + z * z; };
  let F = new Uint32Array(3 * COK), W = new Float32Array(6 * COK), U = new Uint32Array(COK), Y = new Uint32Array(3 * COK), Yw = new Float32Array(6 * COK), Yu = new Uint32Array(COK), nf = 0, ny = 0;
  for (let t = 0; t < nt; t++) if (secili[t]) { for (let e = 0; e < 3; e++) { const v = K.ucgen[3 * t + e]; if (kaba[v] < 0) kaba[v] = ekle(t, e === 1 ? 1 : 0, e === 2 ? 1 : 0); F[3 * nf + e] = kaba[v]; W[6 * nf + 2 * e] = e === 1 ? 1 : 0; W[6 * nf + 2 * e + 1] = e === 2 ? 1 : 0; } U[nf++] = t; }
  const HB = 1 << 21, ha = new Int32Array(HB), hb = new Int32Array(HB), hd = new Int32Array(HB), c = new Int32Array(6), c1 = new Float32Array(6), c2 = new Float32Array(6); // c: üç köşe + üç orta
  for (let tur = 0; tur < 5; tur++) {
    ha.fill(-1); let kac = 0; ny = 0; const yaz = (t: number, i: number, j: number, k: number): void => { const o = 3 * ny, w = 6 * ny; Y[o] = c[i]; Y[o + 1] = c[j]; Y[o + 2] = c[k]; Yw[w] = c1[i]; Yw[w + 1] = c2[i]; Yw[w + 2] = c1[j]; Yw[w + 3] = c2[j]; Yw[w + 4] = c1[k]; Yw[w + 5] = c2[k]; Yu[ny++] = t; };
    for (let f = 0; f < nf; f++) {
      const t = U[f]; let kb = 0; for (let e = 0; e < 3; e++) { c[e] = F[3 * f + e]; c1[e] = W[6 * f + 2 * e]; c2[e] = W[6 * f + 2 * e + 1]; }
      for (let e = 0; e < 3; e++) { const h = (e + 1) % 3, i = Math.min(c[e], c[h]), j = Math.max(c[e], c[h]); let o = (Math.imul(i, 0x9e3779b1) ^ Math.imul(j, 0x85ebca77)) >>> 11; while (ha[o] !== -1 && (ha[o] !== i || hb[o] !== j)) o = (o + 1) & (HB - 1); c1[3 + e] = 0.5 * (c1[e] + c1[h]); c2[3 + e] = 0.5 * (c2[e] + c2[h]); if (ha[o] === -1) { ha[o] = i; hb[o] = j; const L = boyIste(0.5 * (Sv[i] + Sv[j]), Us[i] + Us[j] > 0); if (n < COK && Math.max(boy2(P, i, j), boy2(Pk, i, j)) > L * L) { hd[o] = ekle(t, c1[3 + e], c2[3 + e]); kac++; } else hd[o] = -1; } c[3 + e] = hd[o]; if (hd[o] >= 0) kb++; }
      if (!kb) yaz(t, 0, 1, 2); else if (kb === 3) { yaz(t, 0, 3, 5); yaz(t, 3, 1, 4); yaz(t, 5, 4, 2); yaz(t, 3, 4, 5); }
      else if (kb === 1) { const e = c[3] >= 0 ? 0 : c[4] >= 0 ? 1 : 2, h = (e + 1) % 3, l = (e + 2) % 3; yaz(t, e, 3 + e, l); yaz(t, 3 + e, h, l); }
      else { const l = c[3] < 0 ? 0 : c[4] < 0 ? 1 : 2, a = (l + 1) % 3, b = (l + 2) % 3; /* l → a kenarı bölünmez */ yaz(t, 3 + a, b, 3 + b); if (boy2(P, c[l], c[3 + a]) < boy2(P, c[a], c[3 + b])) { yaz(t, l, a, 3 + a); yaz(t, l, 3 + a, 3 + b); } else { yaz(t, l, a, 3 + b); yaz(t, a, 3 + a, 3 + b); } }
    }
    [F, Y] = [Y, F]; [W, Yw] = [Yw, W]; [U, Yu] = [Yu, U]; nf = ny; if (!kac) break;
  }
  const kose = new Uint32Array(4 * n); for (let i = 0; i < n; i++) {
    const t = T[i], b = [1 - B1[i] - B2[i], B1[i], B2[i]]; let C_ = 0, w = 0, ic_ = 0, ilk = -1, ayni = true; for (let e = 0; e < 3; e++) { const v = K.ucgen[3 * t + e]; C_ += b[e] * C[v]; ic_ += b[e] * deep[v]; w += b[e] * (kiyi[A[v]] ? 0 : 1); if (b[e] > 1e-6) { if (ilk < 0) ilk = kap[v]; else if (kap[v] !== ilk) ayni = false; } }
    kose[4 * i] = t; kose[4 * i + 1] = (un16(b[1]) | (un16(b[2]) << 16)) >>> 0; kose[4 * i + 2] = (yarim(C_) | (yarim(Sv[i]) << 16)) >>> 0; if (Sv[i] < 0) w *= kis(1 + Sv[i] / 0.5, 0.05); /* the rim itself stays flat: rounded, it swelled out from under its wet cover */ kose[4 * i + 3] = un16(w) | ((ayni ? ilk : 4 + (ilk >> 1) /* iki kapağa birden değen üçgenin içi: kapağı yok, gözü belli */) << 16) | (Math.min(4095, Math.round(512 * ic_)) << 19);
  }
  // Kaba köşelerin kapak yeri: uzakta yama çizilmezken de doku aynı yerde.
  const kb: number[] = []; for (let v = 0; v < nv; v++) if (kap[v] >= 0 && S[v] < 14 && S[v] > -2) kb.push(v, yarim(C[v]) | (yarim(S[v]) << 16), kap[v], 0);
  // Yay tablosunun düğümleri: (sütun, dinlenme mm) → kaba üçgen; boş kalan düğüm alttakini yineler.
  YANLAR.forEach((_, g) => { for (const a of [0, 1]) {
    const m = 2 * g + a, dolu = new Uint8Array(SUTUN * BASAMAK); for (let t = 0; t < nt; t++) { const q = [K.ucgen[3 * t], K.ucgen[3 * t + 1], K.ucgen[3 * t + 2]]; if (!q.every((v) => kap[v] === m && dis[v] && S[v] < 15)) continue; const x = q.map((v) => C[v]), y = q.map((v) => S[v] / BAS_MM), D = (x[1] - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (y[1] - y[0]); if (Math.abs(D) < 1e-7) continue;
      for (let c = Math.max(0, Math.ceil(Math.min(...x) - 1e-3)); c <= Math.min(SUTUN - 1, Math.floor(Math.max(...x) + 1e-3)); c++) for (let r = Math.max(0, Math.ceil(Math.min(...y) - 1e-3)); r <= Math.min(BASAMAK - 1, Math.floor(Math.max(...y) + 1e-3)); r++) { const b1 = ((c - x[0]) * (y[2] - y[0]) - (x[2] - x[0]) * (r - y[0])) / D, b2 = ((x[1] - x[0]) * (r - y[0]) - (c - x[0]) * (y[1] - y[0])) / D; if (b1 < -2e-3 || b2 < -2e-3 || b1 + b2 > 1.002) continue; dolu[c * BASAMAK + r] = 1; dugum.set([t, un16(b1) | (un16(b2) << 16)], 2 * ((m * SUTUN + c) * BASAMAK + r)); } }
    for (let c = 0; c < SUTUN; c++) { let ilk = -1; for (let r = 0; r < BASAMAK; r++) if (dolu[c * BASAMAK + r]) { ilk = r; break; } for (let r = 0; r < BASAMAK; r++) if (!dolu[c * BASAMAK + r]) { let son = ilk; for (let h = r - 1; h >= 0; h--) if (dolu[c * BASAMAK + h]) { son = h; break; } if (son < 0) { /* sütun boş: en yakın dolu sütun */ let e = -1; for (let d = 1; d < SUTUN && e < 0; d++) for (const x of [c - d, c + d]) if (x >= 0 && x < SUTUN && dolu[x * BASAMAK + r]) { e = x; break; } if (e >= 0) dugum.copyWithin(2 * ((m * SUTUN + c) * BASAMAK + r), 2 * ((m * SUTUN + e) * BASAMAK + r), 2 * ((m * SUTUN + e) * BASAMAK + r) + 2); } else dugum.copyWithin(2 * ((m * SUTUN + c) * BASAMAK + r), 2 * ((m * SUTUN + c) * BASAMAK + son), 2 * ((m * SUTUN + c) * BASAMAK + son) + 2); } }
  } });
  return { kose, ucgen: F.slice(0, 3 * nf), sil, kaba: Uint32Array.from(kb), dugum, kabasi: U.slice(0, nf) };
}
