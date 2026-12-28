// KÖPRÜ PAYI (bir kez): gölge haritaları kaba ağdan çizilir; kaba ağ çukurlarda derinin üstünden köprü kurar ve altındaki deriyi gölgede bırakırdı (köprücük kemiğinde koyu lekeler). Deriden dışa ışın, kaba ağın iç yüzüne çarpıyorsa uzaklık: gölge oradan sorulur.
@bag var yaz: texture_storage_2d<rgba16float, write>; @bag var<uniform> kumasB: vec4u; // kumaş vekilinin köşeleri [x, y): kumaş köprü değildir, gölgesi gerçek
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = f32(textureDimensions(yaz).x); if (f32(id.x) >= n || f32(id.y) >= n) { return; } let uv = asilUv(id.xy, n); var h = 0.0; if (uv.x > -1.5) { let Y = yuzeyde(uv); if (Y[0].w > 0.0) {
    let N = normalize(Y[1].xyz); var c = isinla(Y[0].xyz - 1e-5 * N, N, 6e-3, false); for (var i = 0; i < 4 && c.no != 0xffffffffu; i++) { let v = bitcast<u32>(agacU[3u * c.no].w); if (v < kumasB.x || v >= kumasB.y) { break; } let t = c.t + 1e-5; c = isinla(Y[0].xyz + (t - 1e-5) * N, N, 6e-3 - t, false); c.t += t; }
    if (c.no != 0xffffffffu) { let A = agacU[3u * c.no].xyz; if (dot(cross(agacU[3u * c.no + 1u].xyz - A, agacU[3u * c.no + 2u].xyz - A), N) > 0.0) { h = c.t + 2e-4; } } } }
  textureStore(yaz, id.xy, vec4f(h, 0.0, 0.0, 1.0));
}
