// DURUNCA BİRİKME ↔ GERÇEK ZAMAN geçişi: gösterilen görüntü yenisine azar azar yürür; kıpırdayınca eskisi hareket vektörüyle taşınır ve yeninin 3×3 sınırına kırpılır (hayalet kalmaz).
@bag var yeni: texture_2d<f32>; @bag var eski: texture_2d<f32>; @bag var hareketH: texture_2d<f32>; @bag var ornC: sampler; @bag var yaz: texture_storage_2d<rgba16float, write>; @bag var<uniform> gec: vec4f; // x: eskinin payı, y: 1 taşı
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2i(textureDimensions(yaz)); let p = vec2i(id.xy); if (any(p >= b)) { return; } let n = textureLoad(yeni, p, 0); var e = textureLoad(eski, p, 0);
  if (gec.y > 0.5) { let uv = (vec2f(p) + 0.5) / vec2f(b) - textureLoad(hareketH, p, 0).xy; var a = n; var c = n; for (var i = 0; i < 9; i++) { let k = textureLoad(yeni, clamp(p + vec2i(i % 3 - 1, i / 3 - 1), vec2i(0), b - 1), 0); a = min(a, k); c = max(c, k); } e = clamp(textureSampleLevel(eski, ornC, uv, 0.0), a * 0.95, c * 1.05); }
  textureStore(yaz, p, mix(n, e, gec.x));
}
