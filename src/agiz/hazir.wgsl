// AÇIKLIK VE ÇENE: dudak kenarından açıklık, alt diş sırtının üç köşesinden çenenin katı dönüşümü, dolaylı çizim sayıları. Geri okuma yok: yüzü kim oynatırsa oynatsın ağız uyar.
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> kose: array<Kose>;
@bag var<uniform> durus: mat4x4f;
@bag var<storage, read_write> agV: AgizVeri;
/** çizim sayıları: [ağız, dil, sırt silme, zar, ağız ön + yarım + büyütme, dil aynı, seyrek ağız, derinliği indiren üçgen] × 5 */ @bag var<storage, read_write> agSay: array<u32>;
/** [üst sayı, alt sayı, 3 çene köşesi, sayı(ağız), sayı(dil), sayı(sırt), sayı(zar), sayı(seyrek ağız), üst…, alt…] */ @bag var<storage, read> agNo: array<u32>;
/** çene köşelerinin dinlenme yeri (m) */ @bag var<uniform> agDin: array<vec4f, 6>; // son üçü: 58'in ağız içi → o yaş (3 × 4, satır satır, m)
@bag var<uniform> agS: AgizSabit;
var<workgroup> kY: array<vec4f, 32>; var<workgroup> kV: array<vec3f, 32>; var<workgroup> kC: array<vec4f, 1>; var<workgroup> kX: array<vec4f, 3>;
fn mm(M: mat4x4f) -> mat4x4f { return mat4x4f(M[0] * 1e-3, M[1] * 1e-3, M[2] * 1e-3, M[3]); }
fn taban3(a: vec3f, b: vec3f, c: vec3f) -> mat3x3f { let x = normalize(b - a); let z = normalize(cross(x, c - a)); return mat3x3f(x, cross(z, x), z); }
@compute @workgroup_size(32) fn cs(@builtin(local_invocation_index) j: u32) {
  let nu = agNo[0]; let na = agNo[1];
  if (j == 0u) { var t = vec3f(0.0); for (var i = 0u; i < nu; i += 4u) { t += kose[agNo[10u + i]].p; } for (var i = 0u; i < na; i += 4u) { t += kose[agNo[10u + nu + i]].p; } t /= f32((nu + 3u) / 4u + (na + 3u) / 4u);
    let a = kose[agNo[10u]].p; let b = kose[agNo[10u + nu - 1u]].p; let x = normalize(b - a); let y0 = normalize(durus[1].xyz); let y = normalize(y0 - x * dot(x, y0)); kC[0] = vec4f(t, 0.0); kX[0] = vec4f(x, 0.5 * distance(a, b)); kX[1] = vec4f(y, 0.0); kX[2] = vec4f(cross(x, y), 0.0); }
  workgroupBarrier();
  let C = kC[0].xyz; let X = kX[0].xyz; let Y = kX[1].xyz; let Z = kX[2].xyz; let hw = kX[0].w; let xs = hw * (2.0 * (f32(j) + 0.5) / 32.0 - 1.0); var s = vec4f(1.0, 0.0, -1.0, 0.0);
  for (var k = 0u; k < 2u; k++) { let n = select(na, nu, k == 0u); let o = 10u + select(nu, 0u, k == 0u); var e = kose[agNo[o]].p - C; for (var i = 1u; i < n; i++) { let q = kose[agNo[o + i]].p - C; let a = dot(e, X); let b = dot(q, X); if ((a - xs) * (b - xs) <= 0.0 && a != b) { let r = mix(e, q, (xs - a) / (b - a)); let y = dot(r, Y); let z = dot(r, Z); if (k == 0u) { if (y < s.x) { s.x = y; s.y = z; } } else if (y > s.z) { s.z = y; s.w = z; } } e = q; } }
  if (s.x > 0.5 || s.z < -0.5) { s = vec4f(0.0, 0.0, 0.0, 0.0); } kY[j] = s;
  // Açıklığa düşen ışık: her görünümün üç noktadaki görünürlüğü.
  { let g = S.g[j]; var l = 0u; if (j >= 16u) { l = select(1u, 2u, j >= 24u); } let I = S.isik[l]; var t = 0.0; for (var k = -1; k <= 1; k++) { t += gorunur(j, C + f32(k) * 0.45 * hw * X + Z * 0.007, Z, 1.0); } kV[j] = I.L * t / 3.0 / I.adet; }
  workgroupBarrier(); if (j != 0u) { return; }
  var A = 0.0; var en = 0.0; var gir = vec3f(0.0); for (var i = 0u; i < 32u; i++) { let h = max(0.0, kY[i].x - kY[i].z); A += h * 2.0 * hw / 32.0; en = max(en, h); let l = select(0u, select(1u, 2u, i >= 24u), i >= 16u); gir += kV[i] * aydinlik(S.isik[l], C + Z * 0.001, Z); agV.kes[i] = kY[i]; }
  let ilk = agV.C.w == 0.0 && agV.X.w == 0.0; let E = transpose(mat4x4f(agDin[3], agDin[4], agDin[5], vec4f(0.0, 0.0, 0.0, 1.0))); let U = mm(durus * E); let R0 = taban3(agDin[0].xyz, agDin[1].xyz, agDin[2].xyz); let p0 = kose[agNo[2]].p; let R1 = taban3(p0, kose[agNo[3]].p, kose[agNo[4]].p); let R = R1 * transpose(R0); let t = p0 - R * agDin[0].xyz;
  let L = mm(mat4x4f(vec4f(R[0], 0.0), vec4f(R[1], 0.0), vec4f(R[2], 0.0), vec4f(t, 1.0)) * E); if (ilk) { agV.ustO = U; agV.altO = L; } else { agV.ustO = agV.ust; agV.altO = agV.alt; } agV.ust = U; agV.alt = L;
  agV.C = vec4f(C, A); let ky = aralikKay(500.0 * (kY[15].x + kY[16].x) - 1000.0 * dot((U * vec4f(0.0, agY.c.x, agY.c.z, 1.0)).xyz - C, Y), 1000.0 * dot((L * vec4f(0.0, agY.c.y, agY.c.z, 1.0)).xyz - C, Y) - 500.0 * (kY[15].z + kY[16].z), en); agV.X = vec4f(X, hw); agV.Y = vec4f(Y, ky.x); agV.Z = vec4f(Z, en); agV.gir = vec4f(gir, length(cross(normalize(U[1].xyz), normalize(L[1].xyz)))); /* w: çenenin açılma açısı, rad */ agV.cev = vec4f((PI * oda(Z) + vec3f(0.215, 0.150, 0.124) * gir) * mix(vec3f(1.08, 0.95, 0.92), vec3f(1.0), smoothstep(0.003, 0.014, en)), ky.y); /* dar aralıkta oda ışığının çoğu kızıl dudağa çarpıp girer */
  let acik = en > agS.c.x; let genis = yariBoy(); /* ön geçiş değer */ for (var i = 0u; i < 8u; i++) { var n = agNo[5u + i % 4u]; if (i == 6u) { n = agNo[9]; } if (i == 7u) { n = 3u; } let ciz = select(i >= 1u && i != 4u && i != 5u && i != 7u, i != 0u && i != 1u && i != 6u, genis); /* genişken renk yarım boyda (yari.wgsl): 4 ve 5 üç geçişte de aynı sayı */ agSay[5u * i] = select(0u, n, acik && ciz); agSay[5u * i + 1u] = 1u; agSay[5u * i + 2u] = 0u; agSay[5u * i + 3u] = 0u; agSay[5u * i + 4u] = 0u; }
}
