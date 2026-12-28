// FÖNÜN GÖLGESİ: kaba eşi (144 üçgen) ışık atlasının her görünümüne (`Cizici.golgeEk`; gorunum.wgsl ile aynı izdüşüm). TEMEL'in ardına eklenir.
struct FonU { m: mat4x4f, once: mat4x4f, ek: vec4f }
@bag var<uniform> fonU: FonU;
@bag var<storage, read> fonV: array<f32>;
@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> @builtin(position) vec4f {
  let g = S.g[k]; let q = (fonU.m * vec4f(fonV[3u * i], fonV[3u * i + 1u], fonV[3u * i + 2u], 1.0)).xyz - g.s; let w = dot(q, g.f);
  return vec4f(dot(q, g.x), dot(q, g.y), max((w - g.yakin) / g.boy, 1e-4) * w, w); // makine görünümün yakın düzleminden önde durabilir: kesilmez, öne yapışır
}
