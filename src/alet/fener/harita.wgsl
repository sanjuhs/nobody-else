// FENERİN GÖLGE HARİTASI: köşeler dünya uzayında (kose.wgsl), kayıt fener.wgsl'inki. Yalnız derinlik; iki çizim: deri + göz, sonra kumaş vekili.
struct Fener { yer: vec3f, acik: f32, yon: vec3f, guc: f32, renk: vec3f, uzak: f32, vp: mat4x4f } // fener.wgsl'in kaydı; o metin buraya eklenmez (haritayı okuyan bağları da getirirdi)
@bag var<uniform> fenerU: Fener;
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> kose: array<Kose>;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return fenerU.vp * vec4f(kose[i].p, 1.0); }
