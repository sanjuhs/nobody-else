// Işın–ağaç kesişimi (agac.ts). Yığın 32; üçgen: Möller-Trumbore, iki yüzlü.
struct Dugum { a0: vec3f, ar: u32, a1: vec3f, an: u32, b0: vec3f, br: u32, b1: vec3f, bn: u32 }
struct Carpma { t: f32, u: f32, v: f32, no: u32 }
@bag var<storage, read> agacD: array<Dugum>;
@bag var<storage, read> agacU: array<vec4f>;
fn kutuT(a: vec3f, b: vec3f, o: vec3f, id: vec3f, t: f32) -> f32 { let p = (a - o) * id; let q = (b - o) * id; let n = min(p, q); let f = max(p, q); let g = max(max(n.x, n.y), max(n.z, 0.0)); let c = min(min(f.x, f.y), min(f.z, t)); return select(1e30, g, g <= c); }
fn isinla(o: vec3f, d: vec3f, uzak: f32, herhangi: bool) -> Carpma {
  let id = 1.0 / select(d, vec3f(1e-12), abs(d) < vec3f(1e-12)); var c = Carpma(uzak, 0.0, 0.0, 0xffffffffu); var y: array<u32, 32>; var n = 1; y[0] = 0u;
  while (n > 0) {
    n--; let D = agacD[y[n]]; let ta = kutuT(D.a0, D.a1, o, id, c.t); let tb = kutuT(D.b0, D.b1, o, id, c.t); let once = ta <= tb;
    for (var k = 0u; k < 2u; k++) { // önce uzak çocuk yığına
      let a = (k == 1u) == once; let t = select(tb, ta, a); if (t >= c.t) { continue; } let r = select(D.br, D.ar, a); let m = select(D.bn, D.an, a);
      if (m == 0u) { if (n < 32) { y[n] = r; n++; } continue; }
      for (var i = r; i < r + m; i++) {
        let A = agacU[3u * i].xyz; let e1 = agacU[3u * i + 1u].xyz - A; let e2 = agacU[3u * i + 2u].xyz - A; let p = cross(d, e2); let det = dot(e1, p); if (abs(det) < 1e-18) { continue; } let q = o - A; let u = dot(q, p) / det; if (u < 0.0 || u > 1.0) { continue; }
        let s = cross(q, e1); let v = dot(d, s) / det; if (v < 0.0 || u + v > 1.0) { continue; } let w = dot(e2, s) / det; if (w > 1e-6 && w < c.t) { c = Carpma(w, u, v, i); if (herhangi) { return c; } }
      }
    }
  } return c;
}
/** Yüzeyden dışarı giden ışın: ağ kapalı, o hâlde içeriden (arka yüze) çarpma kendi yüzeyidir (ince yüzey kaba vekilin altında, ya da düz üçgende yumuşak normal); geçilir. */
fn disari(o: vec3f, d: vec3f, uzak: f32) -> Carpma {
  var c = isinla(o, d, uzak, false); var t = 0.0;
  for (var i = 0; i < 4 && c.no != 0xffffffffu; i++) { let A = agacU[3u * c.no].xyz; if (dot(cross(agacU[3u * c.no + 1u].xyz - A, agacU[3u * c.no + 2u].xyz - A), d) <= 0.0) { break; } t += c.t + 1e-5; c = isinla(o + t * d, d, uzak - t, false); }
  c.t += t; return c;
}
