// GOLD HOOPS AND BUTTERFLY CLIPS. Goes after the scene's own definitions (temel.wgsl): lamps, room, camera.
struct Jewel { p: vec3f, mat: f32, n: vec3f, ear: f32, uv: vec2f, _a: vec2f }
struct JewelU { left: vec4f, right: vec4f, age: vec4f } // resting place of the two lobe corners, their number; her age
struct SkinCorner { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> jewel: array<Jewel>;
@bag var<uniform> jewelU: JewelU;
@bag var<storage, read> kose: array<SkinCorner>;
@bag var<uniform> durus: mat4x4f;
@bag var<uniform> durusOnce: mat4x4f;
@bag var atlas: texture_depth_2d;
struct JV { @builtin(position) y: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) uv: vec2f, @location(3) @interpolate(flat, either) mat: f32, @location(4) s: vec4f, @location(5) o: vec4f }
struct JOut { @location(0) c: vec4f, @location(1) motion: vec2f }
/** Earrings follow the lobe, which moves with age and expression; clips follow the hair, which grows with the head. */
fn jewelAt(q: Jewel, D: mat4x4f) -> vec3f {
  if (q.ear > 0.5) { let a = select(jewelU.left, jewelU.right, q.ear > 1.5); return (D * vec4f(q.p, 1.0)).xyz + kose[u32(a.w)].p - (durus * vec4f(a.xyz, 1.0)).xyz; }
  return (D * vec4f(headScale(q.p, jewelU.age.x), 1.0)).xyz;
}
@vertex fn vs(@builtin(vertex_index) i: u32) -> JV { let q = jewel[i]; let P = jewelAt(q, durus); let y = S.vp * vec4f(P, 1.0); return JV(y, P, (durus * vec4f(q.n, 0.0)).xyz, q.uv, q.mat, y, S.vpOnce * vec4f(jewelAt(q, durusOnce), 1.0)); }
@vertex fn lampVs(@builtin(vertex_index) i: u32, @builtin(instance_index) view: u32) -> @builtin(position) vec4f { let g = S.g[view]; let q = jewelAt(jewel[i], durus) - g.s; let w = dot(q, g.f); return vec4f(dot(q, g.x), dot(q, g.y), (w - g.yakin) / g.boy * w, w); }

/** Part of lamp l that reaches P. */
fn jewelLit(l: u32, P: vec3f) -> f32 {
  let n = u32(S.isik[l].adet); let b = u32(S.isik[l].ilk); let step_ = max(n / 6u, 1u); var t = 0.0; var c = 0.0; let size = vec2f(textureDimensions(atlas));
  for (var i = 0u; i < n; i += step_) { let g = S.g[b + i]; let q = P - g.s; let z = dot(q, g.f); let e = vec2f(dot(q, g.x), dot(q, g.y)) / z; c += 1.0; if (any(abs(e) > vec2f(0.99))) { t += 1.0; continue; } let u = g.karo.xy + g.karo.zw * (vec2f(e.x, -e.y) * 0.5 + 0.5); t += 1.0 - smoothstep(0.0012, 0.004, z - g.yakin - g.boy * textureLoad(atlas, vec2i(u * size), 0)); } return t / c;
}
/** Mirror image of the studio, blurred by the roughness m. */
fn jewelGloss(P: vec3f, R: vec3f, m: f32, lit: vec3f) -> vec3f { let C = transpose(cati(R)); let M = mat3x3f(vec3f(1.0 / m, 0.0, 0.0), vec3f(0.0, 1.0 / m, 0.0), vec3f(0.0, 0.0, 1.0)) * C; var t = oda(R) * (1.4 + R.y); for (var i = 0; i < 3; i++) { t += S.isik[i].L * kareler(S.isik[i], P, M) * lit[i]; } return t; }
fn line_(d: f32, w: f32, px: f32) -> f32 { return saturate(0.5 + (w - d) / max(px, 1e-5)) * saturate(2.0 * w / max(px, 1e-5)); }

@fragment fn fs(v: JV) -> JOut {
  let wide = fwidth(v.uv); let V = normalize(S.goz - v.p); var N = normalize(v.n); if (dot(N, V) < 0.0) { N = -N; } let nv = max(dot(N, V), 0.02); let lit = vec3f(jewelLit(0u, v.p), jewelLit(1u, v.p), jewelLit(2u, v.p)); let kind = u32(v.mat + 0.5) % 4u;
  var c = vec3f(0.0); let R = reflect(-V, N); let q = 1.0 - nv; let q5 = q * q * q * q * q; let away = saturate(0.6 + 0.4 * lit.x);
  if (v.mat > 7.5) { // the hair tie: matt cloth
    var E = oda(N); for (var i = 0; i < 3; i++) { E += S.isik[i].L * aydinlik(S.isik[i], v.p, N) / PI * lit[i]; } c = vec3f(0.0045, 0.047, 0.030) * E * mix(0.55, 1.15, 0.5 + 0.5 * sin(v.uv.x * 144.0 + 1.5 * sin(v.uv.x * 19.0))) + 0.02 * q5 * E;
  } else if (kind == 0u || kind == 3u) { // polished gold
    let F0 = select(vec3f(0.40, 0.185, 0.045), vec3f(0.42, 0.27, 0.11), kind == 3u); let m = select(0.16, 0.26, kind == 3u); let F = F0 + (vec3f(1.0) - F0) * q5; let warm = vec3f(0.030, 0.016, 0.010) * S.fon * away; c = F * (jewelGloss(v.p, R, m, lit) + warm) + F0 * 0.10 * jewelGloss(v.p, N, 0.9, lit);
  } else { // enamelled wing: colour under a clear glossy coat, a little light through it from behind
    let r = v.uv.x; let w = v.uv.y; let px = wide.x + 1e-4; let pw = (wide.y + 1e-5) * 6.0; let cells = 6.0; let x = w * cells; let near = abs(x - round(x)); let mid = abs(fract(x) - 0.5);
    let vein = max(line_(near * max(r, 0.15) * 0.62, 0.020 * (1.25 - 0.6 * r), 0.62 * pw * max(r, 0.15)), line_(abs(r - (0.46 + 0.05 * cos(6.2832 * x))), 0.011, px)); let rim = smoothstep(0.86, 0.95, r) + line_(min(w, 1.0 - w) * r, 0.012, pw / 6.0);
    let dots = line_(length(vec2f((r - 0.885) * 1.0, mid * 0.17)), 0.021, px) + 0.8 * line_(length(vec2f((r - 0.70) * 1.0, mid * 0.17)), 0.013, px);
    var a = mix(vec3f(0.006, 0.165, 0.185), vec3f(0.003, 0.105, 0.128), smoothstep(0.35, 1.0, r)); a = mix(a, vec3f(0.018, 0.24, 0.25), 0.6 * smoothstep(0.45, 0.0, r)); a = mix(a, vec3f(0.008, 0.060, 0.080), saturate(rim) * 0.8); a = mix(a, vec3f(0.07, 0.40, 0.41), vein * 0.75); a = mix(a, vec3f(0.80, 0.92, 0.88), saturate(dots));
    var E = oda(N); var B = oda(-N); for (var i = 0; i < 3; i++) { E += S.isik[i].L * aydinlik(S.isik[i], v.p, N) / PI * lit[i]; B += S.isik[i].L * aydinlik(S.isik[i], v.p, -N) / PI * lit[i]; } c = a * E + 0.45 * a * sqrt(a) * B + (0.024 + 0.45 * q5) * jewelGloss(v.p, R, 0.2, lit);
  }
  return JOut(vec4f(c, 1.0), (v.s.xy / v.s.w - v.o.xy / v.o.w) * vec2f(0.5, -0.5) + (S.titre - S.titreOnce) / S.ekran);
}
