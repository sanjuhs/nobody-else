// IŞIK KÖŞEDE: üç ışığın görünürlüğü (çizicinin 32 görünümlü atlası) ve sekme (çizicinin ışın ağacı + derinin çıkan ışığı), zamanla birikir. Sonunda kumaşın kendi çıkan ışığı UV karesinin boş köşesine yazılır: deri kumaşı görür.
struct Ince { p: vec3f, islak: f32, n: vec3f, ara: f32 }
@bag var<uniform> gy: array<vec4f, 9>; // [2]: renk
@bag var<storage, read> satir: array<vec4f>;
@bag var<storage, read> inceO: array<Ince>;
/** Izgara köşesi → ince köşe. */
fn ornekNo(i: u32) -> u32 { let c = i % A; return vekilSatir[i / A] * FS + select(4u * c, 4u * c + 1u, c > NF); }
@bag var<storage, read> vekilSatir: array<u32>;
//=== gor
@bag var<storage, read_write> gorV: array<vec4f>;
/** Kumaş alıcısı vekilden 1 mm'ye dek ayrılır: kendi kendini gölgelemesin diye normal boyunca 1,2 mm. */
fn acikK(i: u32, P0: vec3f, N: vec3f, c: f32) -> f32 { let g = S.g[i]; let tx = g.boy / (g.karo.z * f32(textureDimensions(atlas).x)); let P = P0 + N * (KAY + 1.5 * tx * sqrt(max(0.0, 1.0 - c * c))); let t = izle(g, P); if (any(t.xy < g.karo.xy) || any(t.xy > g.karo.xy + g.karo.zw)) { return 1.0; } return textureSampleCompareLevel(atlas, ornK, t.xy, t.z); }
@compute @workgroup_size(64) fn gor(@builtin(global_invocation_id) id: vec3u) {
  let ilk = S.kare < 0.5; let canli = S.portre < 0.5 && S.kare > 24.0; var no = id.x; var adim = 1u; var bas = 0u; var pay = select(S.ayar.x, 1.0, ilk);
  if (canli) { let f = u32(S.kare); no = 4u * id.x + f % 4u; adim = 2u; bas = (f / 4u) % 2u; pay = min(1.0, 2.5 * pay); } // gerçek zamanda her karede köşelerin dörtte biri, görünümlerin yarısı
  if (no >= FS * u32(gy[0].z)) { return; } let v = inceO[no]; let N = normalize(v.n); var o = gorV[no]; let say = select(o.w, 0.0, S.ayar.x > 0.999 || (S.portre > 0.5 && S.sayac < 0.5)) + 1.0; pay = max(pay, 1.0 / say); // w: köşenin örnek sayısı, ilk örnekler sıfırla karışmasın
 
  for (var l = 0u; l < 3u; l++) { let I = S.isik[l]; let nL = normalize(cross(I.v, I.u)); var w = 0.0; var wv = 0.0; for (var i = u32(I.ilk) + bas; i < u32(I.ilk + I.adet); i += adim) { let q = S.g[i].s - v.p; let r2 = dot(q, q); let L = q / sqrt(r2); let c = dot(N, L); if (c <= 0.0) { continue; } let k = S.g[i].w * max(dot(-L, nL), 0.0) / r2 * c; w += k; wv += k * acikK(i, v.p, N, c); } if (w > 0.0) { o[l] = mix(o[l], wv / w, pay); } else if (ilk) { o[l] = 0.0; } }
  o.w = say; gorV[no] = o;
}
//=== sekme
@bag var<storage, read_write> sek: array<vec4f>;
@bag var<storage, read> uvler: array<vec2f>;
@bag var cikan: texture_2d<f32>;
@compute @workgroup_size(64) fn sekme(@builtin(global_invocation_id) id: vec3u) {
  let kare = u32(S.kare); let canli = S.portre < 0.5 && kare > 32u; let i = select(id.x, 4u * id.x + kare % 4u, canli); if (i >= u32(gy[1].y)) { return; } let v = inceO[ornekNo(i)]; let N = normalize(v.n); var t = karma(i, kare, 91u); var E = vec3f(0.0); let M = select(2u, 1u, canli);
  for (var k = 0u; k < M; k++) { let dil = (select(kare, kare / 4u, canli) * M + k + karma(i, 7u, 3u)) % 16u; let u1 = (f32(dil % 4u) + pcg(&t)) / 4.0; let u2 = (f32(dil / 4u) + pcg(&t)) / 4.0; let r = sqrt(u1); let f = 2.0 * PI * u2; let d = cati(N) * vec3f(r * cos(f), r * sin(f), sqrt(1.0 - u1)); let c = disari(v.p + 1.5e-3 * N, d, 0.5);
    if (c.no == 0xffffffffu) { E += PI * oda(d); } else { let a = uvler[bitcast<u32>(agacU[3u * c.no].w)]; let h = a + c.u * (uvler[bitcast<u32>(agacU[3u * c.no + 1u].w)] - a) + c.v * (uvler[bitcast<u32>(agacU[3u * c.no + 2u].w)] - a); if (h.x >= 0.0) { E += textureSampleLevel(cikan, orn, h, 0.0).rgb; } } }
  let c = select(sek[i].w, 0.0, S.ayar.x > 0.999 || (S.portre > 0.5 && S.sayac < 0.5)) + 1.0; let pay = select(max(1.0 / c, select(0.03, 0.04, canli)), 2.5 / (c + 1.5), S.portre > 0.5); sek[i] = vec4f(mix(sek[i].rgb, E / f32(M), pay), c); // w: köşenin kendi örnek sayısı (portre kareyi 16'dan sayar)
}
//=== cik
@bag var<storage, read> gorV: array<vec4f>;
@bag var<storage, read> sek: array<vec4f>;
@bag var yaz: texture_storage_2d<rgba16float, write>;
@compute @workgroup_size(8, 8) fn cik(@builtin(global_invocation_id) id: vec3u) {
  let b = vec2f(textureDimensions(yaz)); let a = vec2u(ceil(HUCRE.xy * b)); let p = a + id.xy; let t = ((vec2f(p) + 0.5) / b - HUCRE.xy) / HUCRE.zw; if (any(t >= vec2f(1.0)) || any(t < vec2f(0.0))) { return; }
  let i = min(u32(t.x * f32(A)), A - 1u) + A * min(u32(t.y * f32(R)), R - 1u); let v = inceO[ornekNo(i)]; let N = normalize(v.n); var E = sek[i].rgb; let V = gorV[ornekNo(i)]; for (var l = 0u; l < 3u; l++) { E += S.isik[l].L * aydinlik(S.isik[l], v.p, N) * V[l]; } textureStore(yaz, p, vec4f(E * gy[2].rgb * 1.1, 1.0));
}
