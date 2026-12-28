// Köşe: normal ve ∂P/∂u, ∂P/∂v (alan ağırlıklı; normal dikişte ortak, teğet kendi adasından). Yerler yerles.wgsl'den.
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> yerT: array<vec4f>;
@bag var<storage, read> uvler: array<vec2f>;
@bag var<storage, read> ucgen: array<u32>;
@bag var<storage, read> asil: array<u32>; // alt 22 bit asıl köşe; üst 10 bit uç payı (0 ağın açık ucunda, 1 ondan 5 cm içeride: gövde fona karışır). Tek tampon: varsayılan sınır geçiş başına 8
@bag var<storage, read> komsu: array<u32>; // [asıl köşe → başlangıç …] + üçgen listesi
@bag var<storage, read_write> koseY: array<Kose>;
@bag var<storage, read> koseOnce: array<vec4f>;
@bag var<storage, read_write> hizY: array<atomic<u32>>; // en hızlı köşe, µm / kare: gölge geçmişi buna göre kısalır (geri okunmaz)
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&asil)) { return; } let a = asil[i] & 0x3fffffu; var n = vec3f(0.0); var tu = vec3f(0.0); var tv = vec3f(0.0); var su = 0.0;
  for (var k = komsu[a]; k < komsu[a + 1u]; k++) {
    let f = 3u * komsu[k]; let q = vec3u(ucgen[f], ucgen[f + 1u], ucgen[f + 2u]); let A = yerT[q.x].xyz; let e1 = yerT[q.y].xyz - A; let e2 = yerT[q.z].xyz - A; n += cross(e1, e2);
    if (any(q == vec3u(i))) { let u1 = uvler[q.y] - uvler[q.x]; let u2 = uvler[q.z] - uvler[q.x]; let d = u1.x * u2.y - u1.y * u2.x; let s = sign(d); tu += (e1 * u2.y - e2 * u1.y) * s; tv += (e2 * u1.x - e1 * u2.x) * s; su += abs(d); }
  }
  if ((i & 7u) == 0u) { atomicMax(&hizY[0], u32(min(1e6 * length(yerT[i].xyz - koseOnce[i].xyz), 1e6))); }
  let w = max(su, 1e-12); koseY[i] = Kose(yerT[i].xyz, f32(asil[i] >> 22u) / 1023.0, normalize(n + vec3f(0.0, 0.0, 1e-20)), 0.0, tu / w, 0.0, tv / w, 0.0);
}
