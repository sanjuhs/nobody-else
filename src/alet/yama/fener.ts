/**
 * FENER, KILIN GÖLGELENDİRİCİSİNDE (`KilYama`): dördüncü ışık. Kaydını `src/alet/fener/kil.ts` yazar. Koni telin kendi noktasında, gölge kökte.
 * Fener sönükken ışık sayısı 3'tür: aşağıdaki kolların hiçbiri koşmaz. `gor` bağları yalnız `donustur` ve `ayvaUret`te; ötekiler (`birlestirY`) koniyi kayıttaki yönden bulur.
 */
import type { AletMetin, KilYama } from '../tur.ts';

const KOD = /* wgsl */ `
/** Paketli yön (fener/kil.ts yonPaket). */
fn fenerYonK() -> vec3f { let v = u32(K.isiklar[3].yay); let p = vec2f(f32(v & 4095u), f32(v >> 12u)) / 2047.5 - 1.0; let z = 1.0 - abs(p.x) - abs(p.y); return normalize(vec3f(select((1.0 - abs(p.yx)) * select(vec2f(-1.0), vec2f(1.0), p >= vec2f(0.0)), p, z >= 0.0), z)); }
/** Işığın bu noktadaki koni payı; üç lambada 1. */
fn fenerPay(l: u32, P: vec3f) -> f32 { if (l != 3u) { return 1.0; } return fenerKoni(dot(normalize(P - K.isiklar[3].m), fenerYonK())); }
/** Fenerin P'ye dik düşen aydınlığı (parlaklık); sönükken 0. */
fn fenerParlak(P: vec3f) -> f32 { if (K.isik < 4u) { return 0.0; } let d = K.isiklar[3].m - P; return dot(K.isiklar[3].E, vec3f(0.2126, 0.7152, 0.0722)) * K.isiklar[3].d2 / dot(d, d) * fenerPay(3u, P); }
/** Kökün görünürlüğü; ışığa doğru 12 mm ilerden; engel kendi tutamı kadar inceyse (1,5–4 cm'de söner) en az 0,25: saçın tutamı haritada da var, kökünü bir daha karartmasın (5 mm'de koyu saç tek parça siyahtı); başın arkasındaki saç aydınlanmaz, tabaka içi sönüm \`telIsik\`tedir. */
fn fenerKil(l: u32, p: vec3f, N: vec3f, w: vec3f, t: f32) -> f32 { if (l != 3u) { return t; } let g = fenerGolge(p + w * 0.012, w, 4u); return max(0.25 * smoothstep(40.0, 15.0, g.y), g.x); }`;
export const KIL = (m: AletMetin): KilYama | null => (!m.fener ? null : {
  ad: 'fener', bag: '', kod: m.fener + KOD, gor: 'fenerKil', degis: [
    { bul: 'vec4f(K.sh[6].w, K.sh[7].w, K.sh[8].w, 0.0), vec4f(K.isiklar[3].m, 1.0)); }', koy: 'select(vec4f(K.sh[6].w, K.sh[7].w, K.sh[8].w, 0.0), vec4f(cross(x, vec3f(K.sh[3].w, K.sh[4].w, K.sh[5].w)), 0.0), K.isik > 3u), vec4f(select(K.isiklar[3].m, vec3f(K.sh[6].w, K.sh[7].w, K.sh[8].w), K.isik > 3u), 1.0)); }' }, // başın yeri fener yanarken başka yerde
    { bul: 'if (c < -0.45) { return 0.0; } let n = u32(cS.isik[l].adet);', koy: 'if (c < -0.45 || l > 2u) { return 0.0; } let n = u32(cS.isik[l].adet);' }, // fenerin atlasta görünümü yok
    { bul: 'let q = K.isiklar[i]; let d = q.m - P; let r2 = dot(d, d); let w = d / sqrt(r2); let g = gorunur[i];', koy: 'var q = K.isiklar[i]; let d = q.m - P; let r2 = dot(d, d); let w = d / sqrt(r2); let g = gorunur[i] * fenerPay(i, P); if (i == 3u) { q.yay = 3e-5 / r2; }' },
    { bul: 'K.isiklar[l].d2 / r2 * go[l] * exp(', koy: 'K.isiklar[l].d2 / r2 * go[l] * fenerPay(l, P) * exp(' },
    { bul: '/ max(dot(K.isiklar[0].E, lw), 1e-6)', koy: '/ max(dot(K.isiklar[0].E, lw) + fenerParlak(P), 1e-6)' }, // gencin telinin tavanı en parlak ışığa göre
    { bul: '/ max(dot(lw, K.isiklar[0].E), 1e-6)', koy: '/ max(dot(lw, K.isiklar[0].E) + fenerParlak(P), 1e-6)' }, // çocuğun mat saçınınki
    { bul: '+ 0.25, 0.0) * go[l]; }', koy: '+ 0.25, 0.0) * go[l] * fenerPay(l, kok0); }' },
    { bul: 'K.isiklar[l].d2 / r2 * go[l] * gs', koy: 'K.isiklar[l].d2 / r2 * go[l] * fenerPay(l, P) * gs' },
    { bul: '/ sqrt(r2), 0.0) * go[i]; }', koy: '/ sqrt(r2), 0.0) * go[i] * fenerPay(i, P); }' },
    // `telKare.w`nin üst baytı ıslaklığındır (yama/islak.ts): dördüncü ışık orada 0 durur, okuyan yer 1 koyar; koniyi `telIsik` ve `fenerPay` uygular.
    { bul: 'let nt = telKareO[ti]; let go = unpack4x8unorm(nt.w); let br', koy: 'let nt = telKareO[ti]; var go = unpack4x8unorm(nt.w); go.w = 1.0; let br' },
    { bul: '/ sqrt(r2), 0.0) * go[l]; t += e;', koy: '/ sqrt(r2), 0.0) * select(go[l], fenerPay(l, P), l == 3u); t += e;' },
  ],
});
