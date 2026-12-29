// DRAWING AND LIGHTING LONG HAIR. Runs inside the engine's hair pass (src/kil/kil.wgsl): it fills the same point, colour and slice buffers,
// and the engine's own rasteriser, coverage and layer sorting take over from there.
const LONG_MID = vec3f(0.0, 0.042, -0.012); // the point the skull is measured from, as in groom.ts
/** Loss of light per millimetre of hair: x what still arrives as a sharp beam, yzw the soft light that bounced on, red deepest. */
const LONG_LOSS = vec4f(0.36, 0.080, 0.140, 0.220); /** The same for the combed hair, which lies closer. */ const LONG_LOSS_CROWN = vec4f(0.17, 0.042, 0.075, 0.120);
/** Auburn: brown-black pigment as the engine has it, the red one with less loss of red and more of green than its own, which turns out sandy when it is laid on this thick. */
fn longSigma(p: vec2f, copper: f32) -> vec3f { return p.x * vec3f(0.419, 0.697, 1.37) + max(p.y, 0.0) * mix(vec3f(0.105, 0.405, 1.10), vec3f(0.095, 0.335, 1.05), copper); }
fn longGrey(age: f32, dice: f32) -> f32 { return step(dice, 0.02 + 0.98 * smoothstep(42.0, 86.0, age)) * smoothstep(36.0, 44.0, age); }

/** The four ways light leaves a fibre: off its surface (white), through it, off its far wall (coloured), the rest. Loose, unpolished hair keeps little of the white one. */
const LONG_SHINE = vec4f(0.38, 1.0, 1.15, 1.0);
fn longLight(P: vec3f, T: vec3f, V: vec3f, N: vec3f, sa: vec3f, ak: f32, open: f32, seed: u32, sheen: f32, through: f32, veil: f32, loss: vec4f) -> vec3f {
  let so = clamp(dot(T, V), -0.999, 0.999); let co = sqrt(1.0 - so * so); let to = asin(so); let Vd = (V - so * T) / co; let Y = cross(T, Vd); let shine = vec4f(sheen, LONG_SHINE.y, through, LONG_SHINE.w); var L = vec3f(0.0); var soft = vec3f(0.0);
  for (var i = 0u; i < min(K.isik, 3u); i++) {
    let q = K.isiklar[i]; let d = q.m - P; let r2 = dot(d, d); let w = d / sqrt(r2); let X = hairLight(i, P, w, loss, seed); if (X.y < 0.004) { continue; } let E = q.E * (q.d2 / r2) * select(1.0, 0.35, i == 1u && loss.x < 0.3); /* the side lamp only grazes the combed hair, or one half of her head turns grey */
    let si = clamp(dot(T, w), -0.999, 0.999); let ci = sqrt(1.0 - si * si); let wd = (w - si * T) / ci; let fi = atan2(dot(wd, Y), dot(wd, Vd));
    let m1 = M3(si, ci, so, co, q.yay, ak); let m2 = M3(si, ci, so, co, q.yay + 3.0 * v0(), ak); var f1: vec3f; var f2: vec3f; for (var c = 0; c < 3; c++) { let n = tabloOku(fi, to, sa[c], ak); f1[c] = dot(m1 * shine, n); f2[c] = dot(m2 * shine, n); }
    let bounced = max(X.yzw - vec3f(X.x), vec3f(0.0)); L += E * (X.x * f1 + 0.75 * bounced * f2); soft += E * X.yzw * ci * (0.35 + 0.65 * saturate(0.5 + 0.5 * dot(N, w)));
  }
  // Light that has been through many strands has lost its direction, and every strand has taken some more green and blue out of it.
  let deepTint = 2.1 * exp(-2.7 * sqrt(sa)) + 0.012; let many = 0.14 * deepTint * soft / PI; let room = shE(normalize(N + 0.4 * V)); let sky = mix(room, vec3f(dot(room, vec3f(0.2126, 0.7152, 0.0722))), 0.8) / PI * deepTint * 0.46 * open;
  return L + many + sky + veil * open * dot(room, vec3f(0.2126, 0.7152, 0.0722)) / PI * vec3f(1.0, 0.93, 0.86);
}

fn longStrand(i: u32, q: Tel) {
  // Far away fewer strands are drawn, and thicker; up close all of them. Decided first, from the size of a pixel on her head: the rest of the work is for the ones that stay.
  let br = unpack2x16float(q.boy); let thick = 2e-3 * br.y / max(K.mm, 1e-3); let keep = clamp(thick / (0.42 * max(K._a.y, 1.0)), 0.2, 1.0); let pay = seyrelt(f32(q.sira & 65535u) / 65535.0, keep);
  if (pay <= 0.0) { nokta[2u * K.nokta + 2u * i] = nokYaz(vec4f(0, 0, 1, 0)); nokta[2u * K.nokta + 2u * i + 1u] = nokYaz(vec4f(0, 0, 1, 0)); return; }
  let h = longRead(q, i); let toh = q.tur >> 16u; let D = durus(); let R = mat3x3f(D[0].xyz, D[1].xyz, D[2].xyz); let m = (q.tur >> 8u) & 255u;
  let root = (D * vec4f(longPoint(h, 0.0), 1.0)).xyz; let rootOut = normalize(R * (longPoint(h, 0.0) - LONG_MID)); let zk = dot(root - K.goz, K.ileri); telKare[i] = vec4u(bitcast<vec3u>(select(-K.ileri, rootOut, h.kind == 0u || h.kind == 3u)), 0u);
  nokta[2u * K.nokta + 2u * i] = nokYaz(vec4f(0, 0, 1, 0)); nokta[2u * K.nokta + 2u * i + 1u] = nokYaz(vec4f(0, 0, 1, 0)); if (zk < 0.03) { return; }
  let whole = array<f32, 4>(0.19, 0.50, 0.30, 0.22)[min(h.kind, 3u)] * (h.b - h.a); let n = clamp(u32(ceil(whole * K.odak / zk / 11.0)) + 1u, min(m, 5u), m);
  let yas = max(bitcast<f32>(teller[arrayLength(&teller) - 1u].egri), 1.0); let grey = longGrey(select(yas, 58.0, yas < 2.0), rast(toh + 31u)); let pig = unpack2x16float(q.pigment);
  let parca0 = q.ilk - i; var last = vec4f(0.0); let first = longPoint(h, 0.0); var here = first; var before = here; var next = here;
  for (var j = 0u; j < n; j++) {
    let t = f32(j) / f32(n - 1u); if (j + 1u < n) { next = longPoint(h, f32(j + 1u) / f32(n - 1u)); } let u = mix(h.a, h.b, t);
    let P = (D * vec4f(here, 1.0)).xyz; let T = normalize(R * (next - before) + vec3f(1e-7, 0.0, 0.0)); let V = normalize(K.goz - P); let out = normalize(here - LONG_MID); let N = R * select(normalize(normalize(h.off + vec3f(1e-4)) + 0.6 * out), out, h.kind == 0u || h.kind == 3u);
    /* beside the parting the hair lies open to the light, and the lamp glances off it */ let seam = select(0.0, smoothstep(0.019, 0.003, abs(here.x)) * smoothstep(0.030, 0.055, here.z) * smoothstep(0.136, 0.118, here.y), h.kind == 0u || h.kind == 3u);
    let tip = (1.0 - 0.7 * smoothstep(0.8, 1.0, t) * select(1.0, 0.0, h.kind == 0u && h.b > 0.99)) * mix(mix(0.40, 0.85, seam), 1.0, smoothstep(0.0, mix(0.10, 0.03, smoothstep(0.005, -0.02, first.z)), u)); /* thin where it leaves the skin: a soft hairline, shorter at the nape */ let e = ekran(P); let r = br.y * 1e-6 * tip * pay * K.odak / e.z; let simdi = vec4f(e, r); nokta[q.ilk + j] = nokYaz(simdi);
    // Roots are darker than ends that have seen the sun.
    let sun = select(mix(vec2f(0.43, 0.95), vec2f(0.17, 1.0), smoothstep(0.1, 1.0, u)), mix(vec2f(3.7, 0.40), vec2f(2.8, 0.60), smoothstep(0.02, 0.75, u)), h.kind == 0u || h.kind == 3u); let sa = longSigma(pig * sun * (1.0 - 0.60 * seam) * mix(1.0 - 0.5 * smoothstep(40.0, 80.0, yas), mix(0.22, 0.03, smoothstep(50.0, 88.0, yas)), grey), f32(h.kind == 1u));
    let open = mix(mix(1.0, select(0.32, 0.5, h.kind == 0u), h.deep) * select(1.0, mix(0.45, 1.0, smoothstep(0.0, 0.12, t)), h.kind == 0u), 1.0, seam); // how much of the room a strand sees from inside the bundle
    var isi = longLight(P, T, V, N, sa, 0.0, open, toh /* one dice for the whole strand: a new one at every point drew it as a row of dots */, select(0.60, mix(0.42, 1.5, seam), h.kind == 0u || h.kind == 3u), select(1.35, 1.70, h.kind == 1u), select(0.060, 0.012, h.kind == 1u), select(LONG_LOSS_CROWN, LONG_LOSS, h.kind == 1u) * (1.0 - 0.8 * seam)) * select(mix(0.55, 1.45, rast(select(toh + 12u, 131u * (q.kume >> 16u) + 12u, (q.kume >> 16u) != 0u))), mix(0.22, 2.20, rast(select(toh + 12u, 131u * (q.kume >> 16u) + 12u, (q.kume >> 16u) != 0u))) * mix(1.25, 0.18, h.deep * h.deep), h.kind == 1u) * select(mix(vec3f(0.96, 0.74, 0.62), vec3f(1.06, 1.03, 1.14), smoothstep(0.092, 0.125, here.y)) /* the sweeps beside the forehead are redder than the top */, vec3f(0.74, 0.66, 0.78), h.kind == 1u); if (h.kind == 1u) { isi /= 1.0 + dot(isi, vec3f(0.2126, 0.7152, 0.0722)) / 0.24; } /* the ponytail keeps its brown where a lamp shines straight on it */ else { isi *= 1.0 + 1.0 * smoothstep(0.15, 0.85, -out.x) + 0.6 * smoothstep(0.25, 0.90, out.x) * smoothstep(0.110, 0.085, here.y) + 0.6 * smoothstep(0.095, 0.130, here.y) + 0.8 * smoothstep(0.1, 0.7, -out.z); /* light from the white room on the sides, the back and the top */ } renk[q.ilk + j] = vec2u(pack2x16float(isi.rg), pack2x16float(vec2f(isi.b, t)));
    if (j > 0u && !(h.kind == 0u && dot(R * out, V) < -0.45)) { dilimYay(parca0 + j - 1u, last, simdi, false, j == n - 1u, true); } last = simdi; before = here; here = next;
  }
}
/** Up close a strand is a few pixels wide: a round thread, brighter along its middle. */
fn longWide(c: vec3f, h: f32) -> vec3f { return c * mix(0.62, 1.2, sqrt(max(1.0 - h * h, 0.0))); }
