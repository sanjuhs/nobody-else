// Deriden çıkan ışık (π·L), sekmenin okuduğu harita: √A · 1 mm saçılmış (√A·E).
@bag var yay1: texture_2d<f32>; @bag var gecenH: texture_2d<f32>; @bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = f32(textureDimensions(yaz).x); if (f32(id.x) >= n || f32(id.y) >= n) { return; } let uv = asilUv(id.xy, n); if (uv.x < -1.5) { textureStore(yaz, id.xy, vec4f(0.0)); return; } let H = textureSampleLevel(yay1, orn, uv, 0.0); let d = kanli(deri(uv, vec2f(1.0 / n, 0.0), vec2f(0.0, 1.0 / n), vec3f(0.0)), uv);
  textureStore(yaz, id.xy, vec4f(sqrt(tenRengi(d) * kilKok(uv)) * H.rgb / max(H.a, 1e-3) + PI * textureSampleLevel(gecenH, orn, uv, 0.0).rgb, H.a)); // arkadan sızan ışık da sekmeye girer
}
