/** KULAĞIN İZİ: hedefin yakın kulağından ölçülen damar, benek, soluk sırt, kırışık, ıslak nokta (kulakiz.ts; renk atlasının 2. katmanında, üç yaşın lekelerinden boş kalan dördüncü çeyrek). Kulak iki yanda aynalı. Önü (u 308–320 mm) yanağa doğru söner; ondan önce hiç çalışmaz. */
const KIU = vec4f(306.0, 367.0, 223.0, 284.0); const KIN = 244.0;
/** [8, 24, 58, 90]: açıklığın boyaya, oyuğa, parıltıya payı; kabartının yüksekliği (mm / L*); kızıllık → ln kan */
const KIB = vec4f(0.008, 0.007, 0.005, 0.008); const KIO = vec4f(0.028, 0.022, 0.018, 0.030); const KIP = vec4f(0.07, 0.06, 0.05, 0.09); const KIH = vec4f(0.008, 0.007, 0.006, 0.012); const KIK = vec4f(0.06, 0.05, 0.045, 0.065);
/** Tırmığın önündeki dar yüz (u 320,5 mm): geniş parıltı orada kısılır. DİKKAT: 26.12 08:55'te aynı yerde ışık da kısılıyor (KIS), önündeki bant açılıyordu (KIACIK); ikisi kenar lambasının sızıntısını örtüyordu. Lambanın siperi onarılınca telafi, kulağın önünde 20 L* koyu bir çizgiye döndü: kaldırıldı (oyuk 0,54–1,46 → 1,01–1,08). */ const KIS = vec4f(0.0, 0.55, 0.50, 0.60);
fn kiYer(uv: vec2f) -> vec2f { return 400.0 * vec2f(select(1.0 - uv.x, uv.x, uv.x > 0.5), uv.y); }
fn kiVar(uv: vec2f) -> bool { let p = kiYer(uv); return p.x > 308.0 && p.x < KIU.y && p.y > KIU.z && p.y < KIU.w; }
fn kiPay(p: vec2f) -> f32 { return smoothstep(308.0, 318.0, p.x) * smoothstep(367.0, 365.0, p.x) * smoothstep(223.0, 225.0, p.y) * smoothstep(284.0, 282.0, p.y); }
/** x: açıklık (L*), y: kızıllık (a*) */
fn kiOku(p: vec2f) -> vec2f {
  let b = vec2f(textureDimensions(dRenk).xy); let t = clamp(vec2f(p.x - KIU.x, KIU.w - p.y) * 4.0, vec2f(0.5), vec2f(KIN - 0.5)); var o = vec2f(0.0); if (b.x < 4.0 * KIN + 32.0) { return o; }
  for (var i = 0u; i < 4u; i++) { let w = dA.agr[i]; if (w <= 0.0) { continue; } o += w * (textureSampleLevel(dRenk, dOrn, (floor(0.5 * b) + 16.0 + vec2f(f32(i & 1u), f32(i >> 1u)) * KIN + t) / b, 2, 0.0).xy - 0.50196); } return o * 2.00787 * vec2f(12.0, 8.0);
}
fn kiDeri(d: Deri, uv: vec2f) -> Deri {
  if (!kiVar(uv)) { return d; } let p = kiYer(uv); let z = kiPay(p) * kiOku(p); let zb = min(z.x, 5.0); /* daha parlağı boya değil parıltıdır */ var o = d;
  o.melanin *= exp(-dot(dA.agr, KIB) * zb); o.kan *= exp(dot(dA.agr, KIK) * z.y); o.oyuk *= exp(dot(dA.agr, KIO) * zb); o.parlak *= exp(dot(dA.agr, KIP) * clamp(z.x, -6.0, 9.0)); let c = (p.x - 320.5) / 1.8; let bo = smoothstep(226.0, 234.0, p.y) * smoothstep(262.0, 248.0, p.y); let s = dot(dA.agr, KIS) * exp(-c * c) * bo; o.parlak *= exp(-1.6 * s); return o;
}
/** Kabartının eğimi (koyu yer çukur), gerçek mm/mm, u ve v ekseninde; tu, tv: m / uv */
fn kiEgim(uv: vec2f, tu: vec3f, tv: vec3f) -> vec2f {
  if (!kiVar(uv)) { return vec2f(0.0); } let p = kiYer(uv); let e = 0.25; let g = vec2f(kiOku(p + vec2f(e, 0.0)).x - kiOku(p - vec2f(e, 0.0)).x, kiOku(p + vec2f(0.0, e)).x - kiOku(p - vec2f(0.0, e)).x) / (2.0 * e);
  let s = kiPay(p) * dot(dA.agr, KIH) * g * 0.4 / vec2f(length(tu), length(tv)); return select(vec2f(-s.x, s.y), s, uv.x > 0.5);
}
