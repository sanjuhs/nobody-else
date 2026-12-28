/**
 * YAN SAÇIN TUTAMI (58–90; 26.12): yan saç tel tel parlıyor ama 1–4 mm'de karşıtlığı yoktu, keçe gibi duruyordu. Fotoğrafta kısa saç ucu ışıklı, dibi karanlık küçük tutamlardır.
 * Telin görünen yeri (boyunun üçte ikisi) hangi sarsılmış kafes ortasına yakınsa o tutamdandır. Kimlik dinlenen başta bir kez hesaplanır, telin 10. sözcüğünün üst yarısında durur: deri oynasa da değişmez.
 * 58'in tablosunu kok.ts, yaşlınınkini yas.ts yazar (aynı işlev iki dilde); kil.wgsl `tutamli` okur. 46 yaşın altında bu yer 24'ün tabakasınındır (derin24).
 * Sözcük: 0–3 tutamın zarı, 4–7 eksene enine uzaklık (±1,6 mm), 8–11 kenara yakınlık, 12–14 pay, 15 dolu.
 */
/** Tutamın aralığı, mm: 58, 90. */
export const TUTAMARA = [1.6, 3] as const;
/** Görünen yer: kökten boyun bu payı kadar ilerde. UZAMA: tutam akış boyunca uzundur (uzaklığın o yöndeki karesinden düşen pay). */
const GORUNEN = 0.65, UZAMA = 0.5;
/** p: kök, mm; h, n: telin deri üstündeki yönü ve derinin normali; Lt: telin deriye izdüşen boyu, mm; pay 0–1. */
export function tutamKod(px: number, py: number, pz: number, hx: number, hy: number, hz: number, nx: number, ny: number, nz: number, Lt: number, D: number, pay: number): number {
  const w = Math.round(7 * pay); if (w <= 0) return 0; const g = GORUNEN * Lt; px += g * hx; py += g * hy; pz += g * hz;
  const cx = ny * hz - nz * hy, cy = nz * hx - nx * hz, cz = nx * hy - ny * hx, a0 = Math.floor(px / D - 0.5), b0 = Math.floor(py / D - 0.5), c0 = Math.floor(pz / D - 0.5), s = 0.7 / 1023; let en = 1e9, en2 = 1e9, dv = 0, zar = 0;
  for (let k = 0; k < 8; k++) {
    const a = a0 + (k & 1), b = b0 + ((k >> 1) & 1), c = c0 + (k >> 2); let z = Math.imul(a + 512, 73856093) ^ Math.imul(b + 512, 19349663) ^ Math.imul(c + 512, 83492791); z = Math.imul(z ^ (z >>> 13), 1274126177); z ^= z >>> 16;
    const x = (a + 0.15 + s * (z & 1023)) * D - px, y = (b + 0.15 + s * ((z >>> 10) & 1023)) * D - py, q = (c + 0.15 + s * ((z >>> 20) & 1023)) * D - pz, m = x * hx + y * hy + q * hz, l = x * x + y * y + q * q - UZAMA * m * m;
    if (l < en) { en2 = en; en = l; dv = x * cx + y * cy + q * cz; zar = (Math.imul(z >>> 5, 40503) >>> 8) & 15; } else if (l < en2) en2 = l;
  }
  return 0x8000 | (w << 12) | (Math.round(15 * Math.sqrt(Math.max(en, 0) / Math.max(en2, 1e-6))) << 8) | (Math.round(7.5 + 7.5 * Math.min(1, Math.max(-1, dv / 1.6))) << 4) | zar;
}
export const TUTAM_WGSL = /* wgsl */ `
fn tutamKod(p0: vec3f, h: vec3f, n: vec3f, Lt: f32, D: f32, pay: f32) -> u32 {
  let w = u32(round(7.0 * pay)); if (w == 0u) { return 0u; } let p = p0 + ${GORUNEN} * Lt * h; let c = cross(n, h); let i = vec3i(floor(p / D - 0.5)); var en = 1e9; var en2 = 1e9; var dv = 0.0; var zar = 0u;
  for (var k = 0; k < 8; k++) { let g = i + vec3i(k & 1, (k >> 1) & 1, k >> 2); let b = bitcast<vec3u>(g + 512); var z = (b.x * 73856093u) ^ (b.y * 19349663u) ^ (b.z * 83492791u); z = (z ^ (z >> 13u)) * 1274126177u; z ^= z >> 16u;
    let m = (vec3f(g) + 0.15 + ${0.7 / 1023} * vec3f(vec3u(z, z >> 10u, z >> 20u) & vec3u(1023u))) * D - p; let u = dot(m, h); let l = dot(m, m) - ${UZAMA} * u * u; if (l < en) { en2 = en; en = l; dv = dot(m, c); zar = (((z >> 5u) * 40503u) >> 8u) & 15u; } else if (l < en2) { en2 = l; } }
  return 0x8000u | (w << 12u) | (u32(round(15.0 * sqrt(max(en, 0.0) / max(en2, 1e-6)))) << 8u) | (u32(round(7.5 + 7.5 * clamp(dv / 1.6, -1.0, 1.0))) << 4u) | zar;
}`;
/**
 * ÖN SAÇ VE TEPE (58–90; 26.12): ön 25 mm keçe gibiydi, alna rastgele yönlü uzun koyu teller dağılmıştı. Hedefte teller tek tek seçilir: önde sola yatık, dışbükey virgül gibi kısa koyu teller, geriye doğru dikleşir, dibi koyu ucu aktır.
 * Aynı 16 bitin 15. biti boşsa sözcük budur (58'in tablosu aynı kalır: 46 yaşın altında üst yarı silinir, 8 ve 24 değişmez). kil.wgsl `donustur` okur.
 * Sözcük: 0–5 telin kendi yönünden yeni yöne dönüş (±π), 6–9 yeni boy (1,2 + 0,3 mm; 0: tel çizilmez), 10–11 öndelik, 12–14 pay.
 */
/** Ön saçın sıklığı, tel/cm² (s: çizginin gerisi mm, değer): tablodaki (`var`, sik.ts), istenen (`hedef`: portrede sayılan). yama: sağ köşedeki ak yamada koyuya dönen telin payı. */
export const ONSAC = { var: [-12, 25, -4, 55, 4, 95, 12, 140, 22, 170, 40, 240], hedef: [-14, 5, -4, 26, 4, 52, 12, 82, 24, 120, 40, 190, 60, 260], /** boy mm: tepe, ön */ boy: [4.8, 3.7], yama: 0.35 } as const;
export function onKod(don: number, boy: number, on: number, pay: number): number { const w = Math.round(7 * pay); if (w <= 0) return 0; return (w << 12) | (Math.round(3 * on) << 10) | ((boy <= 0 ? 0 : Math.max(1, Math.min(15, Math.round((boy - 1.2) / 0.3)))) << 6) | (Math.round((don / (2 * Math.PI)) * 64) & 63); }
/** Ön saçın altındaki deri: teller arasından gri örtü değil pembe deri görünür. Haritanın (UV; 400 mm = 1) yalnız bu parçası değişir. pay: kalan örtü; en: |u| mm, boy: v mm, iki uç yumuşak. */
export const ONDERI = { pay: 0.25, en: [62, 86], boy: [362, 380], kutu: [-88, 88, 316, 380] } as const;
/** `kok` haritasının (rgba8, n²) ön saç parçası. w: 0 asıl hâli (46 yaşın altı), 1 ön saçınki. */
export function onDeri(kok: Uint8Array, n: number, w: number): { x: number; y: number; en: number; boy: number; veri: Uint8Array<ArrayBuffer> } {
  const O = ONDERI, k = n / 400, x = Math.floor((O.kutu[0] + 200) * k), y = Math.floor(O.kutu[2] * k), en = Math.ceil((O.kutu[1] + 200) * k) - x, boy = Math.ceil(O.kutu[3] * k) - y, veri = new Uint8Array(4 * en * boy), yum = (a: number, b: number, v: number): number => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  for (let j = 0; j < boy; j++) for (let i = 0; i < en; i++) { const o = 4 * (j * en + i), s = 4 * ((y + j) * n + x + i), m = w * (1 - O.pay) * (1 - yum(O.en[0], O.en[1], Math.abs((x + i + 0.5) / k - 200))) * (1 - yum(O.boy[0], O.boy[1], (y + j + 0.5) / k)); for (let c = 0; c < 3; c++) veri[o + c] = Math.round(255 - (255 - kok[s + c]) * (1 - m)); veri[o + 3] = kok[s + 3]; }
  return { x, y, en, boy, veri };
}
