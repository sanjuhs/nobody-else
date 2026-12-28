// SEKME: texel başına YUVA çarpma yeri saklanır, karede biri yeniden izlenir; ışınım her karede çarpma yerinden okunur.
@bag var<storage, read_write> carpma: array<u32>;
@bag var<storage, read> uvler: array<vec2f>;
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = u32(SN); if (id.x >= n || id.y >= n) { return; } let uv = asilUv(id.xy, f32(n)); let kare = kareY(); let yuva = kare % YUVA; let yer = (id.y * n + id.x) * YUVA + yuva; if (uv.x < -1.5) { return; } let Y = yuzeyde(uv); if (Y[0].w == 0.0) { return; }
  let N = normalize(Y[1].xyz); if (beklesin(Y[0].xyz, N, id.xy, kareY())) { return; } var t = karma(id.x + id.y * n, yuva, select(0u, kare / YUVA + 1u, S.portre > 0.0)); let dil = (yuva * 5u + karma(id.x, id.y, 77u) + kare / YUVA) % 16u; // dilim sırası texele göre karışık: 16 kare dolmadan da yarımkürenin her yanı görülür
  let u1 = (f32(dil % 4u) + pcg(&t)) / 4.0; let u2 = (f32(dil / 4u) + pcg(&t)) / 4.0;
  let r = sqrt(u1); let f = 2.0 * PI * u2; let d = cati(N) * vec3f(r * cos(f), r * sin(f), sqrt(1.0 - u1)); let c = disari(Y[0].xyz + 2e-4 * N, d, 0.4); var k = 0xffffffffu; // ıska
  if (c.no != 0xffffffffu) { let a = uvler[bitcast<u32>(agacU[3u * c.no].w)]; let h = a + c.u * (uvler[bitcast<u32>(agacU[3u * c.no + 1u].w)] - a) + c.v * (uvler[bitcast<u32>(agacU[3u * c.no + 2u].w)] - a); k = select(pack2x16unorm(h), 0xfffffffeu, h.x < 0.0); } // …fe: göz küresi
  carpma[yer] = k;
}
