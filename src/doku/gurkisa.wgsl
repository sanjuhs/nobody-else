// Çizimin `gur`u (ortak.wgsl'dekinin yerine; deri.ts deriKod): değer aynı, metin kısa. Açılışta pişen haritalar da bunu kullanır (26.12: derlemenin dörtte biri uzun metindeydi).
fn gur(p1: vec2f, t: u32) -> vec3f {
  let dn = array<vec2f, 4>(vec2f(0.8, 0.6), vec2f(0.28, 0.96), vec2f(0.936, -0.352), vec2f(0.6, -0.8))[(t ^ (t >> 7u)) & 3u]; let p = vec2f(dn.x * p1.x - dn.y * p1.y, dn.y * p1.x + dn.x * p1.y);
  let i = vec2i(floor(p)); let f = p - floor(p); let u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); let du = 30.0 * f * f * (f * (f - 2.0) + 1.0);
  /* dört köşe tek metinle: 200 yerde satır içine açılıyor, açık yazılınca derlemenin yarısını tutuyordu. Değer aynı: her tur bir köşe, sıra kayar */ var A = vec3f(0.0); var B = A; var C = A; var D = A;
  for (var n = 0; n < 4; n++) { let e = vec2i(n & 1, n >> 1); let h = kar(i + e, t).x * 2.0 * PI; let q = vec2f(cos(h), sin(h)); A = B; B = C; C = D; D = vec3f(q, dot(q, f - vec2f(e))); }
  let k = A - B - C + D; let v = A + u.x * (B - A) + u.y * (C - A) + u.x * u.y * k; /* xy: köşe yönlerinin, z: değerlerin karışımı */ let g = v.xy + du * vec2f(B.z - A.z + u.y * k.z, C.z - A.z + u.x * k.z);
  return vec3f(v.z, dn.x * g.x + dn.y * g.y, dn.x * g.y - dn.y * g.x);
}
