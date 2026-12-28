// YAŞIN KENDİ KATMANI (yaskatman.ts): harita.wgsl'in ardına eklenir, onun kümesini ve işlevlerini kullanır. 8, 24 ve 90'ın kendi portresinden ölçülmüş atomları, 58'inkiyle aynı biçimde.
// İki hedef, ikisi de arka planda, karo karo: yükseklik dizisinde o yaşın kabartısı (mm); renk dizisinde o yaşın ince boyası (R, G: ln melanin, ln kan farkı × 100 + 128; B: kabartının, A: boyanın ölçüldüğü pay).
// Izgaranın son kanalı (2, w): şakaktaki parıltıyı kesen uzun ince kırışığın derinliği (mm; harita.wgsl kenarKirisik).
// Izgara (OG): 0 = iri biçim, ince güç, orta güç (mm), kabartı payı; 1 = ince boya (ln melanin, ln kan sapması), hücre ağının gücü (mm), ölçeği; 2 = boya payı, 3–8 mm'lik alaca (ln melanin, ln kan), boş.
/** Yüzeyin yönlü ölçüsü (√metrik, belirteci 1): UV burunda enine 0,65 kat sıkışık; UV'de yuvarlak hücre yüzde uzuyordu. */ fn yasOlc(uv: vec2f) -> vec3f { let A = textureSampleLevel(P, orn, uv, 4, 0.0).xyz; return A / sqrt(max(A.x * A.z - A.y * A.y, 0.04)); }
/** Yaşın burnu 58'inkinden başka gerilir (yasburun.ts burunEnBoy): tanenin en-boy düzeltmesi; öbür yerde 1. */ var<private> yasD: vec2f = vec2f(1.0); fn enBoy(w: f32) { yasD = select(vec2f(1.0), vec2f(exp(w + 1.0), exp(-w - 1.0)), w < -0.2); }
/** Yüzeyde yönsüz gürültü (sapması 1), ad: boyu mm. */
fn yasGur(x: vec2f, M: vec3f, ad: f32, t: u32) -> f32 { let p = x / (0.55 * ad); let i = vec2i(floor(p)); let f = p - floor(p) - 0.5; var s = 0.0; var k = 0.0; for (var b = -3; b <= 3; b++) { for (var a = -3; a <= 3; a++) { let d = olc(M, yasD * (vec2f(f32(a), f32(b)) - f)); let w = exp(-1.1 * dot(d, d)); s += w * (kar(i + vec2i(a, b), t).x - 0.5); k += w * w; } } return s * 3.4641 / sqrt(k); }
/** DERİ TANESİ (ortalaması 0, sapması 1): düzensiz çokgen hücreler, kenarı oluk (kimi derin, kimi yok), tepesi kendi boyunda. Yönlü gürültü parıltıyı uzun kıvrık çizgi, burun sırtında dikey fırça izi gibi akıtıyordu (kör panel 2). */
fn yasTane(q0: vec2f, M: vec3f, t: u32) -> f32 { let q = q0 + 0.3 * gurIki(q0 / 1.4, t ^ 3u, t ^ 4u); let i = vec2i(floor(q)); let f = q - floor(q); var d1 = 99.0; var d2 = 99.0; var r1 = vec2f(0.0); var r2 = r1; var h1 = vec2i(0); var h2 = h1;
  for (var b = -2; b <= 2; b++) { for (var a = -2; a <= 2; a++) { let h = i + vec2i(a, b); let v = olc(M, yasD * (vec2f(f32(a), f32(b)) + 0.05 + 0.9 * kar(h, t).xy - f)); let e = dot(v, v); if (e < d1) { d2 = d1; r2 = r1; h2 = h1; d1 = e; r1 = v; h1 = h; } else if (e < d2) { d2 = e; r2 = v; h2 = h; } } }
  let g = kar(h1 + h2, t ^ 5u).x; let x = dot(0.5 * (r1 + r2), normalize(r2 - r1 + vec2f(1e-5, 0.0))); return (smoothstep(0.0, 0.4, x) * (0.55 + 0.9 * kar(h1, t ^ 6u).x) - 0.55 * (0.12 + 0.88 * g * g) * exp(-x * x / 0.012) - 0.341) / 0.46; }
const YTA = vec2f(0.95, 0.56); /* hücre aralığı, mm: iri, ince. Genlikleri ölçülmüş ızgarada (öğretmenin eğim gücü − atomlarınki) */
@fragment fn yasH(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let x = q.xy * u.c / u.k3; let uv = x / boy(); let g0 = izg(uv, 0); if (g0.w <= 0.004) { return vec4f(0.0); }
  let g1 = izg(uv, 1); let p0 = textureSampleLevel(P, orn, uv, 0, 0.0); let yn = yonu(p0.xy); let yp = yerPay(x);
  var h = g0.x + textureLoad(K, vec2i(q.xy), 0).x;
  let kk = izg(uv, 2).w; enBoy(kk); let M = yasOlc(uv); h += yp * (max(0.0, g0.z) * yasTane(x / YTA.x, M, u.tohum ^ 107u) + max(0.0, g0.y) * yasTane(x / YTA.y + 5.5, M, u.tohum ^ 101u));
  if (g1.z > 0.0002) { h += AG_GUC * g1.z * yp * agi(x, yn, p0.z, clamp(g1.w, 0.0, 1.0)).y; }
  if (kk > 0.03) { h += kenarKirisik(x, kk); }
  return vec4f(h, 0.0, 0.0, 1.0);
}
@fragment fn yasR(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let x = q.xy * u.c / u.k3; let uv = x / boy(); let g2 = izg(uv, 2); let py = clamp(g2.x, 0.0, 1.0); let ph = clamp(izg(uv, 0).w, 0.0, 1.0); if (py <= 0.002) { return vec4f(0.50196, 0.50196, ph, 0.0); }
  let g1 = izg(uv, 1); let a = g2.yz + textureLoad(K, vec2i(q.xy), 0).xy;
  enBoy(g2.w); let M = yasOlc(uv); let n = 0.95 * yasGur(x, M, 0.36, u.tohum ^ 103u) + 0.3 * yasGur(x, M, 0.85, u.tohum ^ 104u); let k = 0.9 * yasGur(x, M, 0.42, u.tohum ^ 105u) + 0.44 * yasGur(x, M, 1.05, u.tohum ^ 106u);
  let r = py * (a + mix(1.0, yerPay(x + 40.0), 0.6) * max(vec2f(0.0), g1.xy) * vec2f(n, 0.46 * n + 0.89 * k)); return vec4f((clamp(100.0 * r, vec2f(-127.0), vec2f(127.0)) + 128.0) / 255.0, ph, py);
}
