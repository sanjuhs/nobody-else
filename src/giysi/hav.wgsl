// HAV: kumaştan çıkan tek lifler (pamuk 14 µm, 0,3–1,5 mm), birkaç toz ve saç teli. Kartta seçilir: önce ince ızgara hücreleri (siluete yakın ya da yakından bakılan) tel üretir, sonra şerit olarak çizilir.
// Uzakta az tel, aynı toplam örtme (her tel k kat geniş sayılır): görünen toplam değişmez.
struct Ince { p: vec3f, islak: f32, n: vec3f, ara: f32 }
struct Tel { no: u32, u: f32, v: f32, k: f32 }
@bag var<uniform> gy: array<vec4f, 9>; // [8]: tel / mm², boy mm, çap mm, en çok tel
const EK = 13u;
//=== sec
@bag var<storage, read> inceO: array<Ince>;
@bag var<storage, read> satir: array<vec4f>;
@bag var<storage, read_write> tel: array<Tel>;
@bag var<storage, read_write> cagri: array<atomic<u32>, 4>;
@compute @workgroup_size(64) fn sec(@builtin(global_invocation_id) id: vec3u) {
  let r = id.x / FS; let c = id.x % FS; if (r + 1u >= u32(gy[0].z) || c + 1u >= FS || c == 4u * NF) { return; } if (satir[r].w > 2.0 || satir[r].x > 33.0) { return; }
  let a = inceO[id.x]; let b = inceO[id.x + 1u]; let d = inceO[id.x + FS]; let e = inceO[id.x + FS + 1u]; let m = 0.25 * (a.p + b.p + d.p + e.p); let W = S.vp * vec4f(m, 1.0); if (W.w <= 0.02 || any(abs(W.xy) > vec2f(W.w * 1.05 + 0.004 / S.tan))) { return; }
  let mm = 0.5e6 * length(cross(e.p - a.p, d.p - b.p)); let V = normalize(S.goz - m); let nv = min(min(dot(a.n, V), dot(b.n, V)), min(dot(d.n, V), dot(e.n, V))); let nx = max(max(dot(a.n, V), dot(b.n, V)), max(dot(d.n, V), dot(e.n, V))); if (nx < -0.35) { return; }
  let pik = 2000.0 * S.tan * W.w / S.ekran.y; // piksel, mm
  // siluette tam, içeride yalnız yakından (piksel < 0,06 mm) görünür
  let kenar = 1.0 - smoothstep(0.03, 0.3, abs(nv)); let yakin = 1.0 - smoothstep(0.03, 0.09, pik); let is = 1.0 - 0.9 * a.islak; let w = max(kenar, 0.55 * yakin) * is; if (w < 0.02) { return; }
  let k = clamp(pik / 0.055, 1.0, 9.0); let bek = gy[8].x * mm * w / k; var t = karma(id.x, 3u, 101u); let n = u32(floor(bek + pcg(&t)));
  for (var i = 0u; i < min(n, 40u); i++) { let o = atomicAdd(&cagri[1], 1u); if (f32(o) >= gy[8].w) { return; } tel[o] = Tel(id.x * 64u + i, pcg(&t), pcg(&t), k); }
}
/** Üstüne düşmüş kısa kır saç telleri ve toz lifleri: yeri tohumdan, hep aynı. k < 0: −1 saç, −2 toz lifi. */
@compute @workgroup_size(1) fn son() {
  let n = min(atomicLoad(&cagri[1]), u32(gy[8].w) - EK); for (var i = 0u; i < EK; i++) { var t = karma(i, 19u, 407u); let r = 12u + u32(pcg(&t) * 62.0); let c = u32(pcg(&t) * f32(FS - 2u)); tel[n + i] = Tel((r * FS + select(c, c - 1u, c == 4u * NF)) * 64u + i, pcg(&t), pcg(&t), select(-2.0, -1.0, i < EK / 4u)); } atomicStore(&cagri[1], n + EK);
}
//=== ciz
@bag var<storage, read> inceO: array<Ince>;
@bag var<storage, read> gorV: array<vec4f>;
@bag var<storage, read> satir: array<vec4f>;
@bag var<storage, read> tel: array<Tel>;
const PARCA = 10u;
struct Ara { @builtin(position) y: vec4f, @location(0) x: f32, @location(1) @interpolate(flat) k: vec2f, @location(2) c: vec3f }
/** Tel boyunca t (0–1): kökte dikçe çıkar, kıvrılır. */
fn egri(p: vec3f, n: vec3f, X: vec3f, Y: vec3f, h: ptr<function, u32>, boy: f32, t: f32) -> vec3f {
  let a = 6.2832 * pcg(h); let yat = 0.35 + 1.1 * pcg(h); let b1 = (pcg(h) - 0.5) * 7.0; let b2 = (pcg(h) - 0.5) * 9.0; let f = pcg(h) * 6.2832; let d = cos(a) * X + sin(a) * Y; let q = -sin(a) * X + cos(a) * Y; let s = t * boy; let don = b1 * t;
  return p + s * (n * cos(yat * (0.4 + t)) * 0.9 + (d * cos(don) + q * sin(don)) * sin(yat * (0.4 + 0.8 * t))) + 0.14 * boy * t * (sin(b2 * t + f) * q + cos(1.3 * b2 * t + f) * n * 0.6);
}
/** Kumaşa yatmış kısa tel: 5–8 mm saç ya da 1,5–4 mm toz lifi. */
fn yatan(p: vec3f, n: vec3f, X: vec3f, Y: vec3f, h: u32, sac: bool, t: f32) -> vec3f { var g = h ^ 0x51u; let a = 6.2832 * pcg(&g); let L = 1e-3 * select(1.5 + 2.5 * pcg(&g), 5.0 + 3.0 * pcg(&g), sac); let e = (pcg(&g) - 0.5) * select(5.0, 1.1, sac); let s = (t - 0.5); let w = cos(a) * X + sin(a) * Y; let q = -sin(a) * X + cos(a) * Y; return p + L * (s * w + e * s * s * q + select(0.12, 0.0, sac) * sin(9.0 * t + a) * q) + n * (1.5e-4 + 1.2e-4 * sin(5.0 * t + a)); }
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> Ara {
  let T = tel[ii]; let c = T.no / 64u; let a = inceO[c]; let b = inceO[c + 1u]; let d = inceO[c + FS]; let e = inceO[c + FS + 1u]; let p = mix(mix(a.p, b.p, T.u), mix(d.p, e.p, T.u), T.v); let n = normalize(mix(mix(a.n, b.n, T.u), mix(d.n, e.n, T.u), T.v)); let X = normalize(b.p - a.p); let Y = cross(n, X);
  let gv = mix(mix(gorV[c], gorV[c + 1u], T.u), mix(gorV[c + FS], gorV[c + FS + 1u], T.u), T.v).xyz; var h0 = karma(T.no, 7u, 113u); let z = pcg(&h0); let boy = 1e-3 * gy[8].y * (0.35 + 0.65 * z + 1.3 * pow(z, 9.0)); let acik = pcg(&h0);
  let k = vi / 2u; let t = f32(k) / f32(PARCA); var h1 = h0; var h2 = h0; var q0 = egri(p, n, X, Y, &h1, boy, t); var q1 = egri(p, n, X, Y, &h2, boy, t + 0.04); let ozel = T.k < 0.0; let sac = T.k > -1.5;
  if (ozel) { q0 = yatan(p, n, X, Y, h0, sac, t); q1 = yatan(p, n, X, Y, h0, sac, t + 0.04); } let w = normalize(q1 - q0); let V = normalize(S.goz - q0); let yan = normalize(cross(w, V) + vec3f(1e-9, 0.0, 0.0));
  let W = S.vp * vec4f(q0, 1.0); let pik = 2.0 * S.tan * W.w / S.ekran.y; let en = select(1e-3 * gy[8].z * T.k * (1.0 - 0.6 * t), select(1.5e-5, 4.5e-5 * (1.0 - 0.5 * t), sac), ozel); let ge = max(en, 1.15 * pik); let q = q0 + yan * (f32(vi & 1u) - 0.5) * ge;
  // Işık: tel saçılması (Marschner'in kabası): boyuna lob + ileri geçiş; boyalı pamuk yarı saydam.
  var L0 = vec3f(0.0); var renk = mix(pow(gy[2].rgb, vec3f(0.78)) * 1.15, vec3f(0.45, 0.44, 0.42), step(1.0 - gy[7].w, acik)); if (ozel) { renk = select(vec3f(0.42, 0.41, 0.39), mix(vec3f(0.035, 0.028, 0.022), vec3f(0.38, 0.37, 0.35), step(0.45, acik)), sac); } for (var l = 0u; l < 3u; l++) { let I = S.isik[l]; let D = I.m - q0; let r2 = dot(D, D); let L = D / sqrt(r2); let nL = normalize(cross(I.v, I.u)); let sinT = length(cross(L, w)); let ile = dot(L, -V); let g = 0.55; let faz = (1.0 - g * g) / (4.0 * PI * pow(1.0 + g * g - 2.0 * g * ile, 1.5)); let on = smoothstep(-0.25, 0.25, dot(n, L)); let boyu = dot(normalize(L + V), w); L0 += I.L * I.alan * 0.76 * max(dot(-L, nL), 0.0) / r2 * sinT * mix(gv[l], 1.0, 0.25 * t) * on * (renk * (faz * 0.8 + 0.09) + 0.028 * exp(-boyu * boyu / 0.045)); }
  if (any((bitcast<vec3u>(L0) & vec3u(0x7f800000u)) == vec3u(0x7f800000u))) { L0 = vec3f(0.0); }
  return Ara(S.vp * vec4f(q, 1.0), f32(vi & 1u) * 2.0 - 1.0, vec2f(min(en / ge, 1.0), 0.0), L0 * 0.8);
}
@fragment fn fs(v: Ara) -> @location(0) vec4f { let a = v.k.x * (1.0 - v.x * v.x) * 1.5; return vec4f(v.c * min(a, 1.0), min(a, 1.0) * 0.75); }
