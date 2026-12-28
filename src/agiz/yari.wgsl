// Yarım boy, 1: tam derinlik (deri + ağzın ön geçişi) 2 × 2 öbeğin en uzağına iner; örtülen diş yarım boyda da boyanmaz.
@bag var agDer: texture_depth_2d;
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }
@fragment fn fs(@builtin(position) y: vec4f) -> @builtin(frag_depth) f32 { let p = 2 * vec2i(y.xy); let s = vec2i(textureDimensions(agDer)) - 1; var z = 1.0; for (var i = 0; i < 4; i++) { z = min(z, textureLoad(agDer, min(p + vec2i(i & 1, i >> 1u), s), 0)); } return z * 0.9995; }
