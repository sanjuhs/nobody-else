// DAMA → TAM: yarım enli deri rengini yerine koyar; boyanmayan pikselin alfası −8 (TAA atlar), hareketi yanındakinden.
@bag var yariH: texture_2d<f32>; @bag var yariHar: texture_2d<f32>;
struct Cik { @location(0) renk: vec4f, @location(1) har: vec2f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(vec2f(f32((i << 1u) & 2u), f32(i & 2u)) * 2.0 - 1.0, 0.0, 1.0); }
@fragment fn fs(@builtin(position) y: vec4f) -> Cik {
  let p = vec2u(y.xy); let q = vec2u(p.x >> 1u, p.y); let h = textureLoad(yariHar, q, 0).xy;
  if ((p.x & 1u) != ((p.y + u32(S.dama)) & 1u)) { return Cik(vec4f(0.0, 0.0, 0.0, -8.0), h); } return Cik(textureLoad(yariH, q, 0), h);
}
