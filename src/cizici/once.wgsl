// Karenin başında: köşelerin son yeri saklanır (hareket vektörü için). Bütün köşe kaydının ikinci kopyası yerine 16 bayt (köşe başına 64'tü: 16 MB).
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> kose: array<Kose>;
@bag var<storage, read_write> onceY: array<vec4f>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) { if (id.x < arrayLength(&onceY)) { onceY[id.x] = vec4f(kose[id.x].p, 0.0); } }
