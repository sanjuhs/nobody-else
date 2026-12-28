// IŞINIM ve ÇIKIŞ TEK HATTA: ikisinin derlemesinin %98'i aynı `deri()` çağrısıdır (genelde ~20 sn'lik iki derleme bire iner). Formüller isinim.wgsl ve cikis.wgsl ile aynı, sıra aynı; değişen biri öbürüne de işlenir
// (iki harita bit bit). `uvIs.x`: 0 ışınım (isinimH), 1 çıkış (cikan).
@bag var gorusH: texture_2d<f32>; @bag var sekmeH: texture_2d<f32>; @bag var yay1: texture_2d<f32>; @bag var gecenH: texture_2d<f32>; @bag var yaz: texture_storage_2d<rgba16float, write>; @bag var<uniform> uvIs: vec4f;
/** Yüzeye giren ışık; w: 1 yazılır, 0 yüzey yok (sıfır yazılır), -1 bu karede yazılmaz. */
fn giren(uv: vec2f, id: vec3u) -> vec4f {
  let Y = yuzeyde(uv); if (Y[0].w == 0.0) { return vec4f(0.0); }
  let P = Y[0].xyz; let N = normalize(Y[1].xyz); if (beklesin(P, N, id.xy, kareY())) { return vec4f(0.0, 0.0, 0.0, -1.0); } let V = textureSampleLevel(gorusH, orn, uv, 0.0); let kt = kilTau(uv); var E = textureSampleLevel(sekmeH, orn, uv, 0.0).rgb * kilOrtam(kt); for (var l = 0u; l < 3u; l++) { E += S.isik[l].L * aydinlik(S.isik[l], P, N) * V[l] * kilIsik(kt, dot(N, normalize(S.isik[l].m - P))); }
  return vec4f(E, 1.0);
}
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let n = f32(textureDimensions(yaz).x); if (f32(id.x) >= n || f32(id.y) >= n) { return; } let uv = asilUv(id.xy, n); if (uv.x < -1.5) { textureStore(yaz, id.xy, vec4f(0.0)); return; }
  let cik = uvIs.x > 0.5; var H = vec4f(0.0); if (cik) { H = textureSampleLevel(yay1, orn, uv, 0.0); } else { H = giren(uv, id); if (H.w < 0.0) { return; } if (H.w == 0.0) { textureStore(yaz, id.xy, vec4f(0.0)); return; } }
  let d = kanli(deri(uv, vec2f(1.0 / n, 0.0), vec2f(0.0, 1.0 / n), vec3f(0.0)), uv); let a = sqrt(tenRengi(d) * kilKok(uv));
  if (cik) { textureStore(yaz, id.xy, vec4f(a * H.rgb / max(H.a, 1e-3) + PI * textureSampleLevel(gecenH, orn, uv, 0.0).rgb, H.a)); } else { textureStore(yaz, id.xy, vec4f(a * H.rgb, 1.0)); }
}
