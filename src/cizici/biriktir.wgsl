// PORTRE: karelerin ortalaması (toplam tamponda f32; 256 karede yuvarlama yok). SIFIR: ilk kare.
@bag var ham: texture_2d<f32>; @bag var<storage, read_write> toplam: array<vec4f>; @bag var yaz: texture_storage_2d<rgba16float, write>; @bag var<uniform> sayi: vec4f;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = textureDimensions(ham); if (any(id.xy >= b)) { return; } let i = id.y * b.x + id.x; var c = textureLoad(ham, id.xy, 0); let y = dot(c.rgb, vec3f(0.2126, 0.7152, 0.0722)); c = vec4f(c.rgb * min(1.0, 24.0 / max(y, 1e-3)), c.a);
  let t = c + select(vec4f(0.0), toplam[i], sayi.x > 0.5); toplam[i] = t; textureStore(yaz, id.xy, t / (sayi.x + 1.0));
}
