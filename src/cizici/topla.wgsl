@bag var<storage, read> carpma: array<u32>;
@bag var cikan: texture_2d<f32>; @bag var gecmisE: texture_2d<f32>; @bag var yazE: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = u32(SN); if (id.x >= n || id.y >= n) { return; } let uv = asilUv(id.xy, f32(n)); if (uv.x < -1.5) { textureStore(yazE, id.xy, vec4f(0.0)); return; } let Y = yuzeyde(uv); if (Y[0].w == 0.0) { textureStore(yazE, id.xy, vec4f(0.0)); return; }
  let N = normalize(Y[1].xyz); var E = vec3f(0.0); var acik = 0.0; /* odaya kaçan ışının payı: alfada durur (yuzey.wgsl, yaşın dolgusu) */ let kare = u32(S.kare); let dolu = min(kare + 1u, YUVA); let B = textureSampleLevel(cikan, orn, uv, 0.0).rgb;
  for (var i = 0u; i < dolu; i++) {
    let k = carpma[(id.y * n + id.x) * YUVA + i]; if (k == 0xffffffffu) { E += PI * oda(N); acik += 1.0; } else if (k == 0xfffffffeu) { E += 0.45 * B; } else { E += textureSampleLevel(cikan, orn, unpack2x16unorm(k), 0.0).rgb; }
  } let yeniE = mix(textureLoad(gecmisE, id.xy, 0), vec4f(E, acik) / f32(dolu), S.ayar.w); textureStore(yazE, id.xy, select(vec4f(0.0), yeniE, sonlu4(yeniE)));
}
