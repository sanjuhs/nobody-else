/**
 * YAKIN BİÇİM (26.12): telin ikinci biçimi. 58'in sakalında yalnız yakından görünür (kaşının tek biçimi var: kas.ts); 24'ün sakalında her uzaklıkta (kil.wgsl `telX`). Ev bakışında ince, sık teller doğru duruyor; aynı teller 10 cm'den kürk gibi, 10 cm'de doğru duran kalın teller de evde kar tanesi gibiydi.
 * Parça sayısı sınırda (öbür yaşlarda 2^20'ye 1600 kaldı), bu yüzden yakın biçim yeni tel açmaz: eski telin yuvasında (nokta ve parça aralığı) çizilir. Her tel yaklaşırken kendi eşiğinde incelip biter, aynı yuvadan yakın biçimi büyür (kil.wgsl `telAl`).
 * Uzun telin noktası yetmezse boşalan yuvalar arkasını taşır: yuva a…a + m − 1, telin bütünü M parça.
 * Yer: tel sözcüğü 8'in üst 11 biti (tür 3, a 4, M 4), sözcük 10'un üst yarısı satır numarası (1…); satırlar tel tamponunun sonundan geriye, en sonda yaş payları (`yakinPay`).
 */
import { KELIME } from './kok.ts';
export const YBIT = 21, YAKINTUR = { sakal58: 1, sakal24: 2, kas8: 3 } as const;
export interface Bicim { /** kendi yuvası: listedeki eski tel */ yuva: number; /** istenen nokta */ m: number; /** 12 sözcük; 8 ve 10 boş, 7'de yalnız tür ve zar */ k: ArrayLike<number> }
/** `katilan`: yakında kaybolan bütün teller. Biçimleri yuvalarına yerleştirir, `tel`e işaretleri yazar, satırları döndürür. */
export function yuvala(tel: Uint32Array, katilan: number[], bicim: Bicim[], tur: number, /** önceki satırlar */ once = 0): Uint32Array {
  const say = (i: number): number => ((tel[i * KELIME + 7] >>> 8) & 255) - 1, isaret = (i: number, a: number, M: number, no: number): void => { tel[i * KELIME + 8] = (tel[i * KELIME + 8] | ((tur | (a << 3) | (M << 7)) << YBIT)) >>> 0; tel[i * KELIME + 10] = ((tel[i * KELIME + 10] & 0xffff) | (no << 16)) >>> 0; };
  const dolu = new Set(bicim.map((b) => b.yuva)), bos = katilan.filter((i) => !dolu.has(i)), o = new Uint32Array(bicim.length * KELIME); let b = 0;
  bicim.forEach(({ yuva, m, k }, no) => { const al = [yuva]; let M = say(yuva); while (M < m - 1 && b < bos.length) { const i = bos[b++]; if (M + say(i) > 15) { b--; break; } al.push(i); M += say(i); } let a = 0; for (const i of al) { isaret(i, a, M, once + no + 1); a += say(i); } o.set(Array.from({ length: KELIME }, (_, e) => k[e]), no * KELIME); });
  for (; b < bos.length; b++) isaret(bos[b], 0, 0, 0); return o;
}
const yum = (a: number, b: number, x: number): number => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
/** Yaş payları [boş (58'in kaşıydı), 24'ün sakalı, 8'in kaş ucu, 90'ın sakalı (satırı yok: kil.wgsl `sakal90`), 58'in sakalı, yaşın kendisi]: dışında tel eski biçiminde kalır. */
export const yakinPay = (yas: number): number[] => [yum(50, 57, yas) * (1 - yum(59, 66, yas)), 1 - yum(26, 46, yas), 1 - yum(10, 16, yas), yum(68, 80, yas), yum(36, 54, yas) * (1 - yum(59, 66, yas)), yas];
/** Tel tablosunun kuyruğu: satırlar geriye doğru, en sonda paylar. */
export function kuyruk(tel: Uint32Array, satir: Uint32Array[], yas: number, /** her hair's guides sit right after the strands; the last row says where */ guides: Uint32Array = new Uint32Array(0)): Uint32Array {
  const n = satir.reduce((t, s) => t + s.length, 0) / KELIME, z = new Uint32Array(tel.length + guides.length + (n + 1) * KELIME); z.set(tel); z.set(guides, tel.length); let p = 1; for (const s of satir) for (let i = 0; i < s.length; i += KELIME) z.set(s.subarray(i, i + KELIME), z.length - (1 + p++) * KELIME); z.set(new Uint32Array(new Float32Array(yakinPay(yas)).buffer), z.length - KELIME); z[z.length - KELIME + 6] = tel.length / KELIME; return z;
}
