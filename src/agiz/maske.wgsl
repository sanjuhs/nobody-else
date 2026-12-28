// Şablonun ağız içi sırtı (kaba diş yeri), 1: bu pikselde görünen yüzey sırt mı? Derinlik okunur, yazılmaz (bağlama ayrı dosyada: aynı doku hem okunup hem hedef olamaz).
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> kose: array<Kose>;
@vertex fn sirtVs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return S.vp * vec4f(kose[i].p, 1.0); }
@bag var agDer: texture_depth_2d;
@fragment fn maskeFs(@builtin(position) y: vec4f) -> @location(0) vec4f { let d = textureLoad(agDer, vec2i(y.xy), 0); if (y.z < d * 0.99995) { discard; } return vec4f(1.0); }
