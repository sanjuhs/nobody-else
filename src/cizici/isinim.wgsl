// Yüzeye giren ışık × √A (saçılmanın girdisi). Gözenek kapanması yalnız çıkışta (yuzey.wgsl) sayılır.
@bag var gorusH: texture_2d<f32>; @bag var sekmeH: texture_2d<f32>; @bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = f32(textureDimensions(yaz).x); if (f32(id.x) >= n || f32(id.y) >= n) { return; } let uv = asilUv(id.xy, n); if (uv.x < -1.5) { textureStore(yaz, id.xy, vec4f(0.0)); return; } let Y = yuzeyde(uv); if (Y[0].w == 0.0) { textureStore(yaz, id.xy, vec4f(0.0)); return; }
  let P = Y[0].xyz; let N = normalize(Y[1].xyz); if (beklesin(P, N, id.xy, kareY())) { return; } let V = textureSampleLevel(gorusH, orn, uv, 0.0); let kt = kilTau(uv); var E = textureSampleLevel(sekmeH, orn, uv, 0.0).rgb * kilOrtam(kt); for (var l = 0u; l < 3u; l++) { E += S.isik[l].L * aydinlik(S.isik[l], P, N) * V[l] * kilIsik(kt, dot(N, normalize(S.isik[l].m - P))); }
  let d = kanli(deri(uv, vec2f(1.0 / n, 0.0), vec2f(0.0, 1.0 / n), vec3f(0.0)), uv); textureStore(yaz, id.xy, vec4f(sqrt(tenRengi(d) * kilKok(uv)) * E, 1.0));
}
