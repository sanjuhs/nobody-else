// ÖN KATMAN (yalnız ONDE): 4×4 piksel → bir texel: önde kalan renk (paylı), en büyük daire.
@bag var yazR: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2i(textureDimensions(ham)); let p = 4 * vec2i(id.xy); if (any(p >= b)) { return; } var t = vec4f(0.0); var r = 0.0;
  for (var i = 0; i < 16; i++) { let q = min(p + vec2i(i & 3, i >> 2), b - 1); let c = textureLoad(ham, q, 0); let s = c.a; let k = onde(s); if (k > 0.0) { t += k * vec4f(c.rgb, 1.0); r = max(r, -s); } }
  textureStore(yaz, id.xy, t / 16.0); textureStore(yazR, id.xy, vec4f(r, 0.0, 0.0, 0.0));
}
