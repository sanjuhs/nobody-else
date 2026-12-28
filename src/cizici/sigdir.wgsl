// IŞIN AĞACINI SIĞDIRMA: biçim değişince üçgenler köşelerden yeniden okunur (ucg), kutular en derin düzeyden köke hesaplanır (kutu; düzey başına bir gönderim). Ağaç dalları aynı kalır.
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
struct Dugum { a0: vec3f, ar: u32, a1: vec3f, an: u32, b0: vec3f, br: u32, b1: vec3f, bn: u32 }
@bag var<storage, read> kose: array<Kose>;
@bag var<storage, read_write> agacD: array<Dugum>;
@bag var<storage, read_write> agacU: array<vec4f>;
@bag var<uniform> aralik: vec4u; // ilk düğüm, adet
@compute @workgroup_size(64) fn ucg(@builtin(global_invocation_id) id: vec3u) { let i = id.x + id.y * 65535u * 64u; if (i >= arrayLength(&agacU)) { return; } let v = agacU[i].w; agacU[i] = vec4f(kose[bitcast<u32>(v)].p, v); }
fn cocuk(r: u32, n: u32) -> array<vec3f, 2> {
  var a = vec3f(1e9); var b = vec3f(-1e9); if (n == 0u) { let D = agacD[r]; return array<vec3f, 2>(min(D.a0, D.b0), max(D.a1, D.b1)); }
  for (var i = 3u * r; i < 3u * (r + n); i++) { a = min(a, agacU[i].xyz); b = max(b, agacU[i].xyz); } return array<vec3f, 2>(a - 1e-6, b + 1e-6);
}
@compute @workgroup_size(64) fn kutu(@builtin(global_invocation_id) id: vec3u) { if (id.x >= aralik.y) { return; } let i = aralik.x + id.x; let D = agacD[i]; let A = cocuk(D.ar, D.an); let B = cocuk(D.br, D.bn); agacD[i] = Dugum(A[0], D.ar, A[1], D.an, B[0], D.br, B[1], D.bn); }
