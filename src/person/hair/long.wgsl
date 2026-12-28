// DRAWING AND LIGHTING LONG HAIR. Runs inside the engine's hair pass (src/kil/kil.wgsl): it fills the same point, colour and slice buffers,
// and the engine's own rasteriser, coverage and layer sorting take over from there.
const LONG_MID = vec3f(0.0, 0.042, -0.012); // the point the skull is measured from, as in groom.ts
/** Loss of light per millimetre of hair: x what still arrives as a sharp beam, yzw the soft light that bounced on, red deepest. */
const LONG_LOSS = vec4f(0.20, 0.050, 0.092, 0.150);
/** Auburn: brown-black pigment as the engine has it, the red one with less loss of red and more of green than its own, which turns out sandy when it is laid on this thick. */
fn longSigma(p: vec2f) -> vec3f { return p.x * vec3f(0.419, 0.697, 1.37) + max(p.y, 0.0) * vec3f(0.115, 0.47, 1.12); }
fn longGrey(age: f32, dice: f32) -> f32 { return step(dice, 0.02 + 0.98 * smoothstep(42.0, 86.0, age)) * smoothstep(36.0, 44.0, age); }

/** The four ways light leaves a fibre: off its surface (white), through it, off its far wall (coloured), the rest. Loose, unpolished hair keeps little of the white one. */
const LONG_SHINE = vec4f(0.38, 1.0, 1.15, 1.0);
fn longLight(P: vec3f, T: vec3f, V: vec3f, N: vec3f, sa: vec3f, ak: f32, open: f32, seed: u32) -> vec3f {
  let so = clamp(dot(T, V), -0.999, 0.999); let co = sqrt(1.0 - so * so); let to = asin(so); let Vd = (V - so * T) / co; let Y = cross(T, Vd); var L = vec3f(0.0); var soft = vec3f(0.0);
  for (var i = 0u; i < min(K.isik, 3u); i++) {
    let q = K.isiklar[i]; let d = q.m - P; let r2 = dot(d, d); let w = d / sqrt(r2); let X = hairLight(i, P, w, LONG_LOSS, seed); if (X.y < 0.004) { continue; } let E = q.E * (q.d2 / r2);
    let si = clamp(dot(T, w), -0.999, 0.999); let ci = sqrt(1.0 - si * si); let wd = (w - si * T) / ci; let fi = atan2(dot(wd, Y), dot(wd, Vd));
    let m1 = M3(si, ci, so, co, q.yay, ak); let m2 = M3(si, ci, so, co, q.yay + 3.0 * v0(), ak); var f1: vec3f; var f2: vec3f; for (var c = 0; c < 3; c++) { let n = tabloOku(fi, to, sa[c], ak); f1[c] = dot(m1 * LONG_SHINE, n); f2[c] = dot(m2 * LONG_SHINE, n); }
    let bounced = max(X.yzw - vec3f(X.x), vec3f(0.0)); L += E * (X.x * f1 + 0.75 * bounced * f2); soft += E * X.yzw * ci * (0.35 + 0.65 * saturate(0.5 + 0.5 * dot(N, w)));
  }
  // Light that has been through many strands has lost its direction, and every strand has taken some more green and blue out of it.
  let deepTint = 2.1 * exp(-2.7 * sqrt(sa)) + 0.012; let many = 0.17 * deepTint * soft / PI; let sky = shE(normalize(N + 0.4 * V)) / PI * deepTint * 0.46 * open;
  return L + many + sky;
}

fn longStrand(i: u32, q: Tel) {
  let h = longRead(q, i); let toh = q.tur >> 16u; let D = durus(); let R = mat3x3f(D[0].xyz, D[1].xyz, D[2].xyz); let br = unpack2x16float(q.boy); let m = (q.tur >> 8u) & 255u;
  let root = (D * vec4f(longPoint(h, 0.0), 1.0)).xyz; let rootOut = normalize(R * (longPoint(h, 0.0) - LONG_MID)); let zk = dot(root - K.goz, K.ileri); telKare[i] = vec4u(bitcast<vec3u>(select(-K.ileri, rootOut, h.kind == 0u || h.kind == 3u)), 0u);
  nokta[2u * K.nokta + 2u * i] = nokYaz(vec4f(0, 0, 1, 0)); nokta[2u * K.nokta + 2u * i + 1u] = nokYaz(vec4f(0, 0, 1, 0)); if (zk < 0.03) { return; }
  // Far away fewer strands are drawn, and thicker; up close all of them.
  let thick = 2.0 * br.y * 1e-6 * K.odak / zk; let keep = clamp(thick / (0.30 * max(K._a.y, 1.0)), 0.2, 1.0); let pay = seyrelt(f32(q.sira & 65535u) / 65535.0, keep); if (pay <= 0.0) { return; }
  let whole = array<f32, 4>(0.19, 0.50, 0.30, 0.22)[min(h.kind, 3u)] * (h.b - h.a); let n = clamp(u32(ceil(whole * K.odak / zk / 9.0)) + 1u, min(m, 5u), m);
  let yas = max(bitcast<f32>(teller[arrayLength(&teller) - 1u].egri), 1.0); let grey = longGrey(select(yas, 58.0, yas < 2.0), rast(toh + 31u)); let pig = unpack2x16float(q.pigment);
  let parca0 = q.ilk - i; var last = vec4f(0.0); var here = longPoint(h, 0.0); var before = here; var next = here;
  for (var j = 0u; j < n; j++) {
    let t = f32(j) / f32(n - 1u); if (j + 1u < n) { next = longPoint(h, f32(j + 1u) / f32(n - 1u)); } let u = mix(h.a, h.b, t);
    let P = (D * vec4f(here, 1.0)).xyz; let T = normalize(R * (next - before) + vec3f(1e-7, 0.0, 0.0)); let V = normalize(K.goz - P); let out = normalize(here - LONG_MID); let N = R * select(normalize(normalize(h.off + vec3f(1e-4)) + 0.6 * out), out, h.kind == 0u || h.kind == 3u);
    let tip = 1.0 - 0.7 * smoothstep(0.8, 1.0, t) * select(1.0, 0.0, h.kind == 0u && h.b > 0.99); let e = ekran(P); let r = br.y * 1e-6 * tip * pay * K.odak / e.z; let simdi = vec4f(e, r); nokta[q.ilk + j] = nokYaz(simdi);
    // Roots are darker than ends that have seen the sun.
    let sun = select(mix(1.0, 0.72, smoothstep(0.1, 1.0, u)), mix(1.2, 1.0, smoothstep(0.0, 0.8, u)), h.kind == 0u || h.kind == 3u); let sa = longSigma(pig * sun * mix(1.0 - 0.5 * smoothstep(40.0, 80.0, yas), mix(0.22, 0.03, smoothstep(50.0, 88.0, yas)), grey));
    let open = mix(1.0, select(0.32, 0.5, h.kind == 0u), h.deep) * select(1.0, mix(0.45, 1.0, smoothstep(0.0, 0.12, t)), h.kind == 0u); // how much of the room a strand sees from inside the bundle
    let isi = longLight(P, T, V, N, sa, 0.0, open, toh + j) * mix(0.82, 1.18, rast(toh + 12u)); renk[q.ilk + j] = vec2u(pack2x16float(isi.rg), pack2x16float(vec2f(isi.b, t)));
    if (j > 0u && !(h.kind == 0u && dot(R * out, V) < -0.45)) { dilimYay(parca0 + j - 1u, last, simdi, false, j == n - 1u, true); } last = simdi; before = here; here = next;
  }
}
/** Up close a strand is a few pixels wide: a round thread, brighter along its middle. */
fn longWide(c: vec3f, h: f32) -> vec3f { return c * mix(0.62, 1.2, sqrt(max(1.0 - h * h, 0.0))); }
