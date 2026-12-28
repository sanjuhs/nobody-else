// GÖZDE FENER: gözün ışık listesinin dördüncü yeri. `hazir.wgsl`den hemen sonra, göz başına bir gönderim. Önüne: GzIsik / GzVeri türleri (goz.wgsl) + fener.wgsl.
// Fener kapalıyken ışık sayısını 3'e geri yazar; başka hiçbir alana dokunmaz (dis.w'yi hazir.wgsl her karede 1 yapar).
struct FenerGoz { merkez: vec3f, /** çocukta göze gelen ışığın payı */ pay: f32 }
@bag var<uniform> fenerGz: FenerGoz;
@bag var<storage, read_write> gy: GzVeri;
@bag var<uniform> durus: mat4x4f;
/** Kapağın aralığı (mm, ortada) ve kısılma payı: 7 mm ve üstünde 0, 3 mm ve altında 1. Kısık gözde üst kapak ve kirpik fenerin ışığını keser; ak tam güçle yanıp düz sarımsı beyaz leke gibi duruyordu. */
fn kisik() -> f32 { let a = 0.5 * (gy.egri[23].x - gy.egri[23].z + gy.egri[24].x - gy.egri[24].z); return 1.0 - smoothstep(3.0, 7.0, a); }
/** boyu, ışıması */ const FENER_PENCERE = vec2f(0.60, 0.55);
@compute @workgroup_size(96) fn cs(@builtin(local_invocation_index) j: u32) {
  if (fenerU.acik <= 0.0) { if (j == 0u) { gy.c.x = 3.0; } return; }
  let D = durus; let m = (D * vec4f(fenerGz.merkez - vec3f(0.0, 0.0, 1e-3 * gy.d0.w), 1.0)).xyz; let R = transpose(mat3x3f(D[0].xyz, D[1].xyz, D[2].xyz));
  // Başın geri kalanının gölgesi: hazir.wgsl `golgeNoktasi` ile aynı noktalar, ışığa doğru 9 mm (kapağı ve kirpiği göz kendisi çözer). Tohum sabit: gözde titreme olmasın.
  let xy = vec2f(-14.0 + 28.0 * f32(j % 12u) / 11.0, -7.0 + 13.0 * f32(j / 12u) / 7.0); let p = vec3f(xy, sqrt(max(4.0, 148.0 - dot(xy, xy)))) * 1e-3; let P = m + p.x * D[0].xyz + p.y * D[1].xyz + p.z * D[2].xyz;
  let kis_ = kisik(); let eu = clamp((xy.x + 16.0) / 32.0, 0.0, 1.0) * 46.999; let ei = u32(eu); let ust = mix(gy.egri[ei].x, gy.egri[ei + 1u].x, eu - f32(ei)); /* üst kapağın altına doğru koyulur */ let l = normalize(fenerU.yer - P); gy.dis[j].w = 0.5 * (fenerGolge(P + 0.009 * l, l, j).x + fenerGolge(P + 0.009 * l, l, j + 977u).x) * (1.0 - 0.55 * kis_ * (1.0 - smoothstep(0.0, 2.6, ust - xy.y))); if (j > 0u) { return; }
  // Cam yuvarlak görünsün: gzKutu'nun köşe yayı yumuşaklıkla büyür (renk.w = 6'da köşegen / en 1,05; keskin kutuda 1,25). Kutu o ölçüde küçülür ki dış kenar 11 mm'de kalsın;
  // ışınım aynı aydınlığı verecek kadar artar, yansıma payı (a.w) toplam parıltıyı eskisiyle eşitler. Işınım: E·d² / alan.
  // Loş stüdyoda pencerenin yansıması küçülür ve söner: bakış yana kayınca bebeğin tam üstüne oturuyor, göz kör gibi duruyordu. Yüzeye verdiği aydınlık aynı kalır (kenar küçülür, ışınım o kadar artar).
  { let s = mix(1.0, FENER_PENCERE.x, fenerU.acik); let I = gy.isik[0]; gy.isik[0] = GzIsik(I.merkez, vec4f(I.a.xyz * s, I.a.w * s * s * mix(1.0, FENER_PENCERE.y, fenerU.acik)), vec4f(I.b.xyz * s, I.b.w), vec4f(I.renk.rgb / (s * s), I.renk.w)); }
  let v = fenerU.yer - m; let d2 = dot(v, v); let n = v / sqrt(d2); let u = normalize(cross(select(vec3f(0.0, 1.0, 0.0), vec3f(1.0, 0.0, 0.0), abs(n.y) > 0.95), n)); let h = FENER_CAM / 4.648; /* yarım kenar, m */
  gy.isik[3] = GzIsik(vec4f(R * v * 1000.0, 1.0), vec4f(R * u * h * 1000.0, 0.6), vec4f(R * cross(n, u) * h * 1000.0, 0.0), vec4f(fenerE(m + 0.012 * n) * fenerGz.pay * (1.0 - 0.6 * kis_) * 3.14159265 * d2 / (4.0 * h * h), 6.0)); gy.c.x = 4.0;
}
