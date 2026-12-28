// IŞIK GÖRÜNÜMLERİ: her ışık noktasından doğrusal derinlik (atlas karosu görünüş alanıyla seçilir). instance_index = görünüm.
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> kose: array<Kose>;
@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> @builtin(position) vec4f {
  let g = S.g[k]; let q = kose[i].p - g.s; let w = dot(q, g.f); return vec4f(dot(q, g.x), dot(q, g.y), (w - g.yakin) / g.boy * w, w); // z/w doğrusal: küçük üçgende sapma < 5 µm
}
