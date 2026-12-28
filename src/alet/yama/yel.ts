/**
 * TİŞÖRTÜN RÜZGÂRI: `giysiTak(…, { yel: yel(metin) })`. Hava alanı dünyadadır, kumaş gövdenin uzayında çözülür: `durus` ile dünyaya, dönen hız geri.
 * `havaU`, `havaH`, `havaO`: kukla ile gerçeği sayfa `giysi.ic` üzerinden değiştirir; `kaynak` yalnız kuruluştaki değerdir.
 */
import type { Secenek } from '../../giysi/ek.ts';
import type { AletMetin } from '../tur.ts';
export const yel = (m: AletMetin): Secenek['yel'] | null => (m.hava ? { kaynak: {}, kod: `${m.hava}
@bag var<uniform> durus: mat4x4f;
/** Hava kutusu omuzda biter: dışına taşan kumaş en yakın kenarı okur, 12 cm'de söner. */
fn yel(p: vec3f) -> vec3f { let P = (durus * vec4f(p, 1.0)).xyz; if (havaU.acik <= 0.0) { return vec3f(0.0); } let b = (havaU.ters * vec4f(P, 1.0)).xyz; let d = clamp(b, havaU.kok + 0.014, havaU.kok + havaU.boy - 0.014) - b; let h = havaOku(P + d * mat3x3f(havaU.ters[0].xyz, havaU.ters[1].xyz, havaU.ters[2].xyz)).xyz * smoothstep(0.12, 0.0, length(d)); return vec3f(dot(durus[0].xyz, h), dot(durus[1].xyz, h), dot(durus[2].xyz, h)); }` } : null);
