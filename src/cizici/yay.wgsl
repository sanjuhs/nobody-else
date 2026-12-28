// Saçılma basamağı: 7 örnekli Gauss, adım σ; ∂P/∂u ile mm'ye çevrilir. YON 0: u, 1: v. SIGMA mm.
@bag var gir: texture_2d<f32>; @bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = f32(textureDimensions(yaz).x); if (f32(id.x) >= n || f32(id.y) >= n) { return; } let uv = asilUv(id.xy, n); if (uv.x < -1.5) { textureStore(yaz, id.xy, vec4f(0.0)); return; } let Y = yuzeyde(uv); if (Y[0].w == 0.0) { textureStore(yaz, id.xy, vec4f(0.0)); return; }
  let b = SIGMA * 1e-3 / max(Y[YON].w, 1e-3); let e = select(vec2f(b, 0.0), vec2f(0.0, b), YON == 1); let w = array<f32, 4>(0.39894, 0.24197, 0.05399, 0.00443); var t = w[0] * textureSampleLevel(gir, orn, uv, 0.0);
  for (var i = 1; i < 4; i++) { let k = f32(i) * e; t += w[i] * (textureSampleLevel(gir, orn, uv + k, 0.0) + textureSampleLevel(gir, orn, uv - k, 0.0)); } textureStore(yaz, id.xy, vec4f(t.rgb / max(t.a, 1e-4), select(0.0, 1.0, t.a > 0.02)));
}
