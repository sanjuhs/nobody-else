/** İLK GÖRÜNTÜNÜN HAFİF EŞLERİ (58, ev bakışı, 0,32 mm/piksel): yüzü en çok bekleten üç hat (`deri`, `isinim`, `cikis`) bunlarla ~3 kat çabuk derlenir; tam hatlar arkadan gelip tek karede yerine geçer (`Cizici.tamEv`).
 * Metin aynı kaynaktan çıkar: aşağıdaki satırlar tam bir kez bulunmalı (kaynak değiştiyse `aletli` atar, sayfa tam hatlarla açılır). `ek`: budayıcının (buda.ts) hafif hatta bildiği sayılar. */
import { aletli, yasSabit } from './cizici.ts';

/** Ekran (ilk fark piksel 0,24 mm'nin altına inince: kubbe, gözenek; sayfa tam hatlar gelene dek 0,16 mm'den ileri yaklaştırmaz): 0,09 mm'den ince deri (yayla tümseği, ikincil çizgi, boynuz hücresi), ikinci kabartı okuması, su filmi, portre ve kanal görüntüsü yok. Hiçbiri ev bakışında açılışta çalışmaz. */
const EKRAN: [string, string][] = [
  ['let kt = 1.0 - smoothstep(0.03, 0.09, fp);', 'let kt = 0.0;'], ['let ki = select(1.0 - smoothstep(0.018, 0.045, fp), 0.0, gzT);', 'let ki = 0.0;'], ['let kb = select(1.0 - smoothstep(0.008, 0.02, fp), 0.0, gzT);', 'let kb = 0.0;'],
  ['if (fp < 0.24) { genisIste(gw); }', ''], ['if (fp < 0.24) { kapakSuz(0.45);', 'if (false) { kapakSuz(0.45);'],
  ['let su = max(min(Vh.w + 0.5 * olk, 1.0), ty.x);', 'let su = 0.0;'], ['let kal = max(max(saturate(Vh.w - 1.0), ty.y), 0.35 * olk);', 'let kal = 0.0;'],
  ['if (g < 3u) {', 'if (true) {'], ['if (uc < 0.12 && g < 1u) {', 'if (uc < 0.12) {'],
];
export const ilkDeri = (ana: string): string => yasSabit(aletli('ilk deri', ana, EKRAN).replaceAll('S.portre', '0.0'), '58', true, { 'genisPx.x': 0 });
/** UV haritaları yalnız derinin rengini okur: melanin, kan, oksijen ve sakal gölgesi, pişmiş haritadan (kırışığın kızıllığı ve kulağın payı sonra gelir). */
const RENK = `{ var o: Deri; let q = textureSampleGrad(dRenk, dOrn, uv, 0, fpx * KES, fpy * KES); let y = 2.0 * q.w - 1.0;
  o.melanin = q.x * q.x * dA.y3.y * (1.0 + 1.3 * max(0.0, y - dA.y2.w)); o.kan = q.y * q.y * dA.y3.z * (1.0 + 2.5 * dA.y3.x * max(0.0, -y)); let ci = u32(uv.x > 0.4965); let cq = (uv - CVK[ci]) / CVB; let cw = select(0.0, cevreUc(uv).x, all(cq > vec2f(0.004)) && all(cq < vec2f(0.996))); /* göz çevresinin payı: yoksa tam hat gelince sağ göz çevresi morarıyordu */ o.oksijen = clamp(dPk(1, uv).w * dA.y3.w * (1.0 - CVFI.z * select(1.0, 0.4, ci == 1u) * cw), 0.0, 1.0); o.sakal = 0.42 * dPk(3, uv).w * dA.y2.z; o.oyuk = 1.0; o.parlak = 1.0; o.sacil = 1.0; o.puruz = vec3f(0.4, 0.4, 0.0); return o; }`;
export function ilkUv(kod: string): string {
  const b = kod.indexOf('\nfn deri('), g = kod.indexOf('{', b); if (b < 0) throw new Error('ilk ışınım: deri() yok'); let i = g, d = 0; for (; i < kod.length; i++) if (kod[i] === '{') d++; else if (kod[i] === '}' && !--d) break; return yasSabit(kod.slice(0, g) + RENK + kod.slice(i + 1), '58');
}
