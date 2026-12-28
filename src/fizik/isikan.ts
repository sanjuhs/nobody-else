/**
 * ISININ KANI: `harita.wgsl`in kan adımına bölgeli kızarma ve solma. Eski metin değişmez; bu ek metin yalnız `Fizik.isiTak` çağrılınca derlenir, bütün paylar 0 iken yine eski hat koşar (21 °C'de `kanH` bit bit aynı).
 * pay = burun·r·BURUN + al·b·AL − sol·g·SOL (r, g, b: `isiH`); x = eski·(1 + pay); x > 1 ve pay > 0 ise yumuşak tavan 1 + T(1 − e^(−(x−1)/T)), ama eskinin altına inmez.
 * Oksijen hiç düşmez (morarma olmaz); kızaran yerde pay/0,6 ile 0,95'e çıkar: akış artınca doku az oksijen çeker, kan parlak kırmızı kalır. Yalnız kan ×1,6 burunda a* +3 gösteriyordu, bununla +5–6.
 * Sayılar: ilk formülle (0,9 / 0,65, T 0,8) burun en çok ×1,54, yanak ×1,45 çıkıyordu; istenen ×1,6–1,7 ve ×1,48–1,60. Öfkeyle birlikte ≤ ×2,0 için T 1,1.
 */
export const ISI_KAN = { burun: 1.02, al: 0.8, sol: 0.6 /* 0,35'te alın ve dudak solmuyor, kızarıklık allık gibi duruyordu */, tavan: 1.1, oks: 0.95, oksPay: 0.6 } as const;
/** `Fizik.isi`: `IsiHal`in kana değen üç payı, 0–1 */ export interface IsiKan { al: number; sol: number; burun: number }
/** WGSL'in işlemcideki eşi. */
export const kanKat = (pay: number, eski = 1): number => { const T = ISI_KAN.tavan, x = eski * (1 + pay); return pay > 0 && x > 1 ? Math.max(eski, 1 + T * (1 - Math.exp(-(x - 1) / T))) : x; };
export const kanPay = (i: IsiKan, r: number, g: number, b: number): number => ISI_KAN.burun * r * i.burun + ISI_KAN.al * b * i.al - ISI_KAN.sol * g * i.sol;
/** kızaran yerin oksijeni */ export const kanOks = (pay: number, dingin: number): number => Math.max(dingin, dingin + (ISI_KAN.oks - dingin) * Math.max(0, Math.min(1, pay / ISI_KAN.oksPay)));

const s = (x: number): string => (Number.isInteger(x) ? `${x}.0` : `${x}`);
/** `harita.wgsl` metninden ısılı kan hattı; metin değişmiş de yer bulunamıyorsa hata verir. */
export function isiKanKodu(harita: string): string {
  const degis = (m: string, bul: string, koy: string): string => { if (m.split(bul).length !== 2) throw new Error(`isikan: harita.wgsl'de "${bul}" bir kez geçmeli`); return m.replace(bul, () => koy); };
  let m = degis(harita, 'fn sonlu4(', '@group(0) @binding(4) var isiH: texture_2d<f32>;\n@group(0) @binding(5) var isiO: sampler;\n/** burun, al, sol */ @group(0) @binding(6) var<uniform> I: vec4f;\n/** x → y (hedefi h): en az 0,001. Harita yarım duyarlıklı; 240 Hz\'te adım yuvarlamada kaybolur, kan hedefin 0,14 altında kalırdı. */ fn enAz(x: f32, y: f32, h: f32) -> f32 { let d = h - x; return x + sign(d) * max(abs(y - x), min(abs(d), 0.001)); }\nfn sonlu4(');
  m = degis(m, 'let hedef = max(0.2,', 'let eski = max(0.2,');
  m = degis(m, 'let s = mix(select(0.45, select(K.oksijen, 0.85, H > 0.1), akis), o.y, exp(-K.dt / select(20.0, 1.5, akis)));', `let sh = select(0.45, max(select(K.oksijen, 0.85, H > 0.1), mix(K.oksijen, ${s(ISI_KAN.oks)}, clamp(pay / ${s(ISI_KAN.oksPay)}, 0.0, 1.0))), akis); let sy = mix(sh, o.y, exp(-K.dt / select(20.0, 1.5, akis))); let s = select(sy, enAz(o.y, sy, sh), akis);`);
  const b = 'var b = hedef + (o.x - hedef) * exp(-K.dt / select(0.6 * K.dolma, 0.12, hedef < o.x));';
  return degis(m, b, `let w = textureSampleLevel(isiH, isiO, (vec2f(i) + 0.5) / vec2f(n), 0.0); let pay = ${s(ISI_KAN.burun)} * w.r * I.x + ${s(ISI_KAN.al)} * w.b * I.y - ${s(ISI_KAN.sol)} * w.g * I.z; let x0 = eski * (1.0 + pay); let hedef = select(x0, max(eski, 1.0 + ${s(ISI_KAN.tavan)} * (1.0 - exp((1.0 - x0) / ${s(ISI_KAN.tavan)}))), pay > 0.0 && x0 > 1.0);\n  ${b} b = enAz(o.x, b, hedef);`);
}
