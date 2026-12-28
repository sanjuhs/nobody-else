// 32 piksellik karo ve komşularındaki en büyük ön daire (≤ 24 px).
@bag var onR: texture_2d<f32>; @bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2i(textureDimensions(onR)); let p = 8 * vec2i(id.xy); if (any(id.xy >= textureDimensions(yaz))) { return; } var r = 0.0; for (var y = -6; y < 14; y++) { for (var x = -6; x < 14; x++) { r = max(r, textureLoad(onR, clamp(p + vec2i(x, y), vec2i(0), b - 1), 0).r); } } textureStore(yaz, id.xy, vec4f(r, 0.0, 0.0, 0.0));
}
