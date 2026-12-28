// EKRAN KARTINDA HAZIRLIK: çizicinin sahne kaydından ve baş duruşundan gözün kaydını (GzVeri) doldurur; göz başına bir gönderim.
struct GzEk { merkez: vec4f, /** kapak üstü, yanak, burun yanı, alt kapak derisinin UV'si */ uv: array<vec4f, 2> }
@bag var<uniform> gzEk: GzEk;
@bag var<storage, read_write> gy: GzVeri;
/** Önceki karenin duruşu (hareket vektörü için); w satırı boşsa ilk kare. */
@bag var<storage, read_write> gzOnce: array<mat4x4f, 1>;
@bag var<uniform> durus: mat4x4f;
@bag var cikan: texture_2d<f32>;
/** geri: kürenin geri çekilmesi, mm (d0.w; önceki kare e0.w). */ fn yuvaM(D: mat4x4f, geri: f32) -> mat4x4f { return mat4x4f(D[0] * 1e-3, D[1] * 1e-3, D[2] * 1e-3, D * vec4f(gzEk.merkez.xyz - vec3f(0.0, 0.0, 1e-3 * geri), 1.0)); }
/** Derinin yaydığı ışıma, geniş süzülmüş (5 × 5, 3 mm). `cikan` = π·L. */
fn deriIsi(uv: vec2f) -> vec3f { var t = vec4f(0.0); for (var j = -2; j <= 2; j++) { for (var i = -2; i <= 2; i++) { t += textureSampleLevel(cikan, orn, uv + vec2f(f32(i), f32(j)) * 0.0035, 0.0); } } return t.rgb / max(t.w, 1e-3) / PI; }
/** 96 koşut iş: her biri gölge ızgarasının bir noktası; ilki kaydın geri kalanını da yazar. */
@compute @workgroup_size(96) fn cs(@builtin(local_invocation_index) j: u32) {
  let D = durus; let M = yuvaM(D, gy.d0.w); golgeNoktasi(j, M); if (j > 0u) { return; }
  var E = gzOnce[0]; if (E[3].w < 0.5) { E = D; } let R = transpose(mat3x3f(D[0].xyz, D[1].xyz, D[2].xyz)); let m = M[3].xyz; gzOnce[0] = D;
  gy.gor = S.vp * M; gy.gorDuz = gy.gor; gy.gorOnceki = S.vpOnce * yuvaM(E, gy.e0.w); gy.kamera = vec4f(R * (S.goz - m) * 1000.0, 2.0 * S.tan / S.ekran.y);
  for (var i = 0; i < 3; i++) { let I = S.isik[i]; gy.isik[i] = GzIsik(vec4f(R * (I.m - m) * 1000.0, 0.0), vec4f(R * I.u * 1000.0, select(DOLGU_YANSI, 1.0, i == 0)), vec4f(R * I.v * 1000.0, 0.0), vec4f(I.L, 0.015)); }
  // Çevre: karanlık oda + yüzün kendi ışığı (kaş altı, yanak, burun yanı).
  let ust = deriIsi(gzEk.uv[0].xy); let yanak = deriIsi(gzEk.uv[0].zw); let burun = deriIsi(gzEk.uv[1].xy); let alt = deriIsi(gzEk.uv[1].zw); let o = oda(vec3f(0.0, 0.0, 1.0)); let k = (S.titre - S.titreOnce) / S.ekran;
  gy.ortUst = vec4f(o * 0.5 + 0.5 * ust, 0.0); gy.ortOn = vec4f(o + 0.03 * (yanak + burun), k.x); gy.ortAlt = vec4f(o * 0.4 + 0.6 * yanak, k.y); gy.deri = vec4f(0.5 * ust + 0.5 * alt, 0.0);
}
/** Başın geri kalanının gölgesi: ışığa doğru 9 mm ilerlemiş noktadan (kapak kenarını göz kendisi çözer, iki kez sayılmaz). */
fn golgeNoktasi(j: u32, M: mat4x4f) {
  let xy = vec2f(-14.0 + 28.0 * f32(j % 12u) / 11.0, -7.0 + 13.0 * f32(j / 12u) / 7.0); let p = vec3f(xy, sqrt(max(4.0, 148.0 - dot(xy, xy)))); let P = (M * vec4f(p, 1.0)).xyz; var a = vec4f(1.0);
  for (var l = 0u; l < 3u; l++) { let I = S.isik[l]; let ilk = u32(I.ilk); let n = u32(I.adet); var t = 0.0; for (var q = ilk; q < ilk + n; q++) { let g = S.g[q]; let z = izle(g, P + normalize(g.s - P) * 0.009); t += textureSampleCompareLevel(atlas, ornK, z.xy, z.z); } a[l] = t / f32(n); } gy.dis[j] = a;
}
