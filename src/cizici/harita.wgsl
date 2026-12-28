// UV'DE ÇİZİM: konum + normal haritası (karede bir) ve köşe niteliklerinin haritası (açılışta).
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> kose: array<Kose>;
@bag var<storage, read> uvler: array<vec2f>;
@bag var<storage, read> ten: array<vec4f>;
struct Ara { @builtin(position) y: vec4f, @location(0) a: vec4f, @location(1) b: vec4f }
fn yeri(i: u32) -> vec4f { let t = uvler[i]; return vec4f(2.0 * t.x - 1.0, 1.0 - 2.0 * t.y, 0.0, 1.0); }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Ara { let k = kose[i]; return Ara(yeri(i), vec4f(k.p, length(k.tu)), vec4f(k.n, length(k.tv))); }
@vertex fn vsTen(@builtin(vertex_index) i: u32) -> Ara { return Ara(yeri(i), ten[2u * i], ten[2u * i + 1u]); }
struct Cik { @location(0) a: vec4f, @location(1) b: vec4f }
@fragment fn fs(v: Ara) -> Cik { return Cik(v.a, v.b); }
