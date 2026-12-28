// KARONUN DAİRESİ: 16 piksellik karoda ve oradan taşabilecek komşularında (r) odaktan yakın cismin, (g) her cismin en büyük karışıklık dairesi; (b) fon görünüyor mu. odak.wgsl neyin nereye taşabileceğini buradan bilir.
@bag var ham: texture_2d<f32>; @bag var karo: texture_2d<f32>; @bag var ornC: sampler; @bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn topla(@builtin(global_invocation_id) id: vec3u) {
  if (any(id.xy >= textureDimensions(yaz))) { return; } let b = vec2f(textureDimensions(ham)); let p = 16.0 * vec2f(id.xy); var on = 0.0; var en = 0.0; var fon = 0.0;
  for (var i = 0; i < 16; i++) { /* 4 pikselde bir 2×2 */ let s = textureGather(3, ham, ornC, (p + 4.0 * vec2f(f32(i & 3), f32(i >> 2)) + 1.0 + 2.0 * f32((i >> 2) & 1) * vec2f(1.0, 0.0)) / b); let a = min(s.xy, s.zw); let c = max(s.xy, s.zw); let d = min(a.x, a.y); if (any(s == vec4f(0.0))) { fon = 1.0; } on = max(on, -d); en = max(en, max(-d, max(c.x, c.y))); }
  textureStore(yaz, id.xy, vec4f(on, en, fon, 0.0));
}
@compute @workgroup_size(8, 8) fn yay(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2i(textureDimensions(yaz)); let p = vec2i(id.xy); if (any(p >= b)) { return; } var t = vec3f(0.0);
  for (var y = -2; y <= 2; y++) { for (var x = -2; x <= 2; x++) { let q = p + vec2i(x, y); if (any(q < vec2i(0)) || any(q >= b)) { continue; } let r = textureLoad(karo, q, 0).rgb; let u = 16.0 * length(vec2f(max(abs(vec2i(x, y)) - 1, vec2i(0)))); t = max(t, select(vec3f(0.0), r, vec3f(r.rg + 1.0, 25.0 * r.b) > vec3f(u))); } }
  textureStore(yaz, p, vec4f(t, 0.0));
}
