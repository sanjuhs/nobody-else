// HER HANDS AND FOREARMS. Goes after the scene's own definitions (temel.wgsl): lamps, room, camera, skin colour.
struct HandCorner { a: vec4f, b: vec4f, nail: vec2f, bones: vec2u } // place, normal; along the finger from its nearest joint, back or palm
@bag var<storage, read> corner: array<HandCorner>;
/** Three rows a bone, 18 bones, now and one picture ago, left hand and right. */ @bag var<storage, read> bone: array<vec4f>;
@bag var<uniform> handU: vec4f; // which hands: first, how many
@bag var<uniform> durus: mat4x4f;
@bag var atlas: texture_depth_2d;
struct HV { @builtin(position) y: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) rest: vec3f, @location(3) mark: vec4f, @location(4) s: vec4f, @location(5) o: vec4f, @location(6) nr: vec3f }
struct HOut { @location(0) c: vec4f, @location(1) motion: vec2f }
/** A corner carried by its bones; the right hand is the left one in the mirror. Metres, the space of her body. */
fn handAt(q: HandCorner, side: u32, then: u32) -> mat2x3f {
  let base = (side * 2u + then) * 54u; var p = vec3f(0.0); var n = vec3f(0.0); let P = vec4f(q.a.xyz, 1.0); let N = vec3f(q.a.w, q.b.xy);
  for (var i = 0u; i < 4u; i++) { let w = f32((q.bones.y >> (8u * i)) & 255u) / 255.0; if (w <= 0.0) { continue; } let b = base + 3u * ((q.bones.x >> (8u * i)) & 255u); p += w * vec3f(dot(bone[b], P), dot(bone[b + 1u], P), dot(bone[b + 2u], P)); n += w * vec3f(dot(bone[b].xyz, N), dot(bone[b + 1u].xyz, N), dot(bone[b + 2u].xyz, N)); }
  let m = vec3f(select(1.0, -1.0, side == 1u), 1.0, 1.0); return mat2x3f(m * p * 0.001, m * n);
}
@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) o: u32) -> HV {
  let q = corner[i]; let side = u32(handU.x) + o; let now = handAt(q, side, 0u); let P = (durus * vec4f(now[0], 1.0)).xyz; let y = S.vp * vec4f(P, 1.0);
  return HV(y, P, (durus * vec4f(now[1], 0.0)).xyz, q.a.xyz, vec4f(q.b.zw, q.nail), y, S.vpOnce * vec4f((durus * vec4f(handAt(q, side, 1u)[0], 1.0)).xyz, 1.0), vec3f(q.a.w, q.b.xy));
}
@vertex fn lampVs(@builtin(vertex_index) i: u32, @builtin(instance_index) o: u32) -> @builtin(position) vec4f { let g = S.g[o >> 1u]; let q = (durus * vec4f(handAt(corner[i], o & 1u, 0u)[0], 1.0)).xyz - g.s; let w = dot(q, g.f); return vec4f(dot(q, g.x), dot(q, g.y), (w - g.yakin) / g.boy * w, w); }

/** Part of lamp l that reaches P. */
fn handLit(l: u32, P: vec3f) -> f32 {
  let n = u32(S.isik[l].adet); let b = u32(S.isik[l].ilk); let step_ = max(n / 6u, 1u); var t = 0.0; var c = 0.0; let size = vec2f(textureDimensions(atlas));
  for (var i = 0u; i < n; i += step_) { let g = S.g[b + i]; let q = P - g.s; let z = dot(q, g.f); let e = vec2f(dot(q, g.x), dot(q, g.y)) / z; c += 1.0; if (any(abs(e) > vec2f(0.99))) { t += 1.0; continue; } let u = g.karo.xy + g.karo.zw * (vec2f(e.x, -e.y) * 0.5 + 0.5); t += 1.0 - smoothstep(0.0015, 0.0055, z - g.yakin - g.boy * textureLoad(atlas, vec2i(u * size), 0)); } return t / c;
}
fn handGloss(P: vec3f, R: vec3f, m: f32, lit: vec3f) -> vec3f { let C = transpose(cati(R)); let M = mat3x3f(vec3f(1.0 / m, 0.0, 0.0), vec3f(0.0, 1.0 / m, 0.0), vec3f(0.0, 0.0, 1.0)) * C; var t = oda(R); for (var i = 0; i < 3; i++) { t += S.isik[i].L * kareler(S.isik[i], P, M) * lit[i]; } return t; }
fn dice3(p: vec3f) -> f32 { let q = fract(p * vec3f(0.1031, 0.1030, 0.0973)); let r = q + dot(q, q.yzx + 33.33); return fract((r.x + r.y) * r.z); }
fn cloud(p: vec3f) -> f32 { let i = floor(p); let f = p - i; let u = f * f * (3.0 - 2.0 * f); return mix(mix(mix(dice3(i), dice3(i + vec3f(1, 0, 0)), u.x), mix(dice3(i + vec3f(0, 1, 0)), dice3(i + vec3f(1, 1, 0)), u.x), u.y), mix(mix(dice3(i + vec3f(0, 0, 1)), dice3(i + vec3f(1, 0, 1)), u.x), mix(dice3(i + vec3f(0, 1, 1)), dice3(i + vec3f(1, 1, 1)), u.x), u.y), u.z) - 0.5; }
fn curveD(p: vec2f, a: vec2f, b: vec2f, c: vec2f) -> f32 { var d = 1e9; var q = a; for (var i = 1; i <= 8; i++) { let t = f32(i) / 8.0; let r = mix(mix(a, b, t), mix(b, c, t), t); let e = r - q; let h = saturate(dot(p - q, e) / dot(e, e)); d = min(d, length(p - q - h * e)); q = r; } return d; }
/** Fine relief of the skin, mm: a groove at every joint, small folds over the knuckles, the lines of the palm, a grain. */
fn relief(r: vec3f, along: f32, face: f32) -> f32 {
  let inner = smoothstep(0.1, -0.5, face); let outer = smoothstep(0.1, 0.7, face); let wob = 1.2 * cloud(r * 0.22); let s = along + wob; var h = 0.0;
  if (r.y > 78.0 || (r.x > 30.0 && r.y > 40.0)) { h -= inner * 0.34 * (exp(-pow((s - 0.9) / 0.42, 2.0)) + 0.8 * exp(-pow((s + 1.3) / 0.42, 2.0))); h += outer * 0.085 * sin(2.6 * s) * exp(-pow(s / 4.2, 2.0)); }
  else { let palm = inner * smoothstep(-6.0, 4.0, r.y); let q = r.xy + 1.5 * vec2f(cloud(r * 0.12), cloud(r.zxy * 0.12)); let d = min(min(curveD(q, vec2f(-37.0, 61.0), vec2f(-4.0, 58.0), vec2f(14.0, 78.0)), curveD(q, vec2f(33.0, 63.0), vec2f(6.0, 56.0), vec2f(-27.0, 38.0))), curveD(q, vec2f(33.0, 62.0), vec2f(-4.0, 52.0), vec2f(4.0, 8.0))); h -= palm * 0.36 * exp(-pow(d / 0.55, 2.0)); }
  return h + 0.035 * cloud(r * 2.1) + 0.02 * cloud(r * 4.7);
}
@fragment fn fs(v: HV) -> HOut {
  let V = normalize(S.goz - v.p); var N = normalize(v.n); let r = v.rest; let along = v.mark.x; let face = v.mark.y; let nail = v.mark.zw; let px = max(length(fwidth(r)), 1e-4);
  /* the relief leans the surface: its slope, taken on the picture */ let near = saturate(1.6 - px / 0.45); let groove = relief(r, along, face); let h = groove * 0.001 * near; let dx = dpdx(v.p); let dy = dpdy(v.p); let gx = cross(dy, N); let gy = cross(N, dx); let det = dot(dx, gx); let lean = abs(det) * N - sign(det) * (dpdx(h) * gx + dpdy(h) * gy); if (near > 0.0 && dot(lean, lean) > 0.0) { N = normalize(lean); }
  let onNail = smoothstep(1.03, 0.97, abs(nail.x)) * smoothstep(-0.03, 0.03, nail.y - 0.10 * nail.x * nail.x) * smoothstep(1.02, 0.98, nail.y);
  let palm = smoothstep(0.25, -0.45, face); let tip = smoothstep(130.0, 165.0, r.y) + smoothstep(90.0, 104.0, r.y) * smoothstep(50.0, 58.0, r.x); let knuckle = exp(-pow(along / 5.0, 2.0)) * smoothstep(0.0, 0.7, face) * smoothstep(60.0, 80.0, r.y);
  let mel = 0.0235 * exp(-0.55 * palm + 0.16 * knuckle + 0.35 * cloud(r * 0.09) + 0.18 * cloud(r * 0.6)); let blood = 0.0190 * exp(0.50 * palm + 0.40 * saturate(tip) + 0.42 * knuckle + 0.55 * cloud(r.yzx * 0.075) + 0.2 * cloud(r * 0.35));
  var a = deriRenk(mel, blood, 0.72); var F0 = 0.028; var m = 0.40; var soft = vec3f(0.55, 0.22, 0.14);
  a *= mix(vec3f(0.90, 0.850, 0.735), vec3f(0.885, 0.83, 0.70), palm); /* her own colour, measured against her neck */
  if (onNail > 0.0) { let edge = smoothstep(0.90, 0.94, nail.y - 0.05 * nail.x * nail.x); let moon = smoothstep(0.16, 0.10, nail.y - 0.12 * nail.x * nail.x + 0.05); let bed = deriRenk(0.0105, 0.030, 0.85); let plate = mix(mix(bed, vec3f(0.62, 0.52, 0.46), 0.35 * moon), vec3f(0.70, 0.62, 0.54), 0.75 * edge); a = mix(a, plate, onNail); F0 = mix(F0, 0.045, onNail); m = mix(m, 0.17, onNail); }
  let rim = smoothstep(0.16, 0.0, abs(abs(nail.x) - 1.02)) * step(abs(nail.y - 0.45), 0.6) + smoothstep(0.09, 0.0, abs(nail.y - 0.10 * nail.x * nail.x + 0.02)) * step(abs(nail.x), 1.05); a *= 1.0 - 0.28 * saturate(rim);
  a *= mix(1.0, exp(1.3 * min(groove, 0.0)), near);
  /* her sleeve: the cloth of the shirt, a stitched cuff */ let cloth = smoothstep(-32.0, -32.7, r.y); if (cloth > 0.0) { let weave = 0.5 + 0.5 * sin(5.2 * r.x) * sin(5.2 * r.y); let stitch = exp(-pow((r.y + 45.5) / 0.55, 2.0)) + 0.6 * exp(-pow((r.y + 48.0) / 0.5, 2.0)); let green = vec3f(0.0016, 0.0330, 0.0205) * (1.0 + 0.22 * cloud(r * 0.35) + 0.25 * near * (weave - 0.5)) * (1.0 - 0.5 * stitch) * mix(0.55, 1.0, smoothstep(-32.4, -34.5, r.y)); let f = pow(1.0 - max(dot(N, V), 0.0), 3.0); a = mix(a, green * (1.0 + 1.6 * f), cloth); F0 = mix(F0, 0.004, cloth); m = mix(m, 0.9, cloth); soft *= 1.0 - cloth; }
  let nv = max(dot(N, V), 0.03); let lit = vec3f(handLit(0u, v.p), handLit(1u, v.p), handLit(2u, v.p));
  /* light under the skin: red travels furthest, so for red the surface is rounder and shadow edges are wider */
  let G = normalize(v.n); var E = 0.82 * oda(N); let spread = sqrt(lit); for (var i = 0; i < 3; i++) { let q = isikV(S.isik[i], v.p); let sharp = aydinV(N, q); let round_ = aydinV(normalize(G + 0.55 * normalize(S.isik[i].m - v.p)), q); E += S.isik[i].L / PI * mix(vec3f(sharp), vec3f(0.80 * round_), soft * 0.6) * mix(vec3f(lit[i]), vec3f(spread[i]), soft); }
  let q = 1.0 - nv; let F = (F0 + (1.0 - F0) * q * q * q * q * q * 0.09) * (1.0 - 0.93 * cloth); let R = reflect(-V, N); let c = a * E * (1.0 - F) + F * (0.72 * handGloss(v.p, R, m, lit) + 0.28 * handGloss(v.p, R, 0.55 * m, lit));
  return HOut(vec4f(c, 1.0), (v.s.xy / v.s.w - v.o.xy / v.o.w) * vec2f(0.5, -0.5) + (S.titre - S.titreOnce) / S.ekran);
}
