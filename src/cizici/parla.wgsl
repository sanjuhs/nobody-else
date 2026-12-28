// PARLAMA basamakları: iniş (13 örnek, Jimenez 2014), çıkış (3×3 çadır) + üst basamakla karışım.
@bag var gir: texture_2d<f32>; @bag var ust: texture_2d<f32>; @bag var ornC: sampler; @bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn in(@builtin(global_invocation_id) id: vec3u) {
  let b = textureDimensions(yaz); if (any(id.xy >= b)) { return; } let uv = (vec2f(id.xy) + 0.5) / vec2f(b); let e = 1.0 / vec2f(textureDimensions(gir)); var t = vec3f(0.0);
  for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) { if (((x + y) & 1) != 0) { continue; } let w = select(select(0.03125, 0.0625, x == 0 || y == 0), 0.125, abs(x) < 2 && abs(y) < 2); t += w * textureSampleLevel(gir, ornC, uv + vec2f(f32(x), f32(y)) * e, 0.0).rgb; } } textureStore(yaz, id.xy, vec4f(t, 1.0));
}
@compute @workgroup_size(8, 8) fn cik(@builtin(global_invocation_id) id: vec3u) {
  let b = textureDimensions(yaz); if (any(id.xy >= b)) { return; } let uv = (vec2f(id.xy) + 0.5) / vec2f(b); let e = 1.0 / vec2f(textureDimensions(gir)); var t = vec3f(0.0);
  for (var y = -1; y <= 1; y++) { for (var x = -1; x <= 1; x++) { t += (2.0 - f32(abs(x))) * (2.0 - f32(abs(y))) / 16.0 * textureSampleLevel(gir, ornC, uv + vec2f(f32(x), f32(y)) * e, 0.0).rgb; } } textureStore(yaz, id.xy, vec4f(0.75 * t + 0.25 * textureLoad(ust, id.xy, 0).rgb, 1.0)); // geniş basamak ağır: taşma fotoğrafta 8–60 piksele yayılıyor (0,55 / 0,45 iken ilk 4 pikselde kalıyordu)
}
