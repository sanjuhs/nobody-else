// KUMAŞ KARTTA: (1) derinin yön haritası (boyun + omuz üçgenleri, r = uzaklık), (2) XPBD benzeri çözüm: denge = açılışta oturmuş hâl, yani hiçbir şey olmazken kıpırdamaz; deri oynayınca, nefeste, rüzgârda oynar.
struct Ay { ruzgar: vec3f, zaman: f32, nefes: f32, sonum: f32, hiz: f32, _b: f32 }
@bag var<uniform> ay: Ay;
//=== ciz
@bag var<storage, read> konumO: array<f32>;
@bag var<storage, read> govdeU: array<u32>;
@bag var<uniform> gyY: array<vec4f, 3>; // yaşın bedeni (yuzey.wgsl): deri 58'in ölçüsüne geri çekilir
struct Ara { @builtin(position) y: vec4f, @location(0) q: vec3f }
fn al(i: u32) -> vec3f { let v = 3u * govdeU[i]; return (vec3f(konumO[v], konumO[v + 1u], konumO[v + 2u]) - gyY[1].xyz) / gyY[0].xyz - MB; }
fn yon(q: vec3f) -> vec2f { return vec2f(atan2(q.x, q.z) / 6.2831853 + 0.5, acos(clamp(q.y / length(q), -1.0, 1.0)) / 3.14159265); }
@vertex fn vs(@builtin(vertex_index) i: u32, @builtin(instance_index) k: u32) -> Ara {
  let t = i - i % 3u; let a = al(t); let b = al(t + 1u); let c = al(t + 2u); let q = al(i); if (dot(cross(b - a, c - a), a) <= 0.0) { return Ara(vec4f(-2.0, -2.0, 0.0, 1.0), q); }
  let x0 = yon(a).x; var u = yon(q); if (u.x - x0 > 0.5) { u.x -= 1.0; } else if (x0 - u.x > 0.5) { u.x += 1.0; } u.x += f32(i32(k) - 1); return Ara(vec4f(2.0 * u.x - 1.0, 1.0 - 2.0 * u.y, length(q) * 2.0, 1.0), q);
}
@fragment fn fs(v: Ara) -> @location(0) vec4f { return vec4f(length(v.q)); }
//=== harita
@bag var deriR: texture_2d<f32>;
@bag var<storage, read> devam: array<vec4f>; // devamın yarıçapı, derinin payı, en yakın deri gözü, onun oynamasından pay (beden.ts birlestir)
@bag var<storage, read> beden0: array<vec4f>;
@bag var<storage, read_write> bedenY: array<vec4f>;
fn yari(x: i32, y: i32) -> f32 {
  let i = (x + NP) % NP; let j = clamp(y, 0, NT - 1); let d = textureLoad(deriR, vec2i(i, j), 0).x; let t = (f32(j) + 0.5) / f32(NT) * 3.14159265; let f = (f32(i) + 0.5) / f32(NP) * 6.2831853 - 3.14159265; let dv = devam[j * NP + i]; var r = dv.x; let e = i32(dv.z); let de = textureLoad(deriR, vec2i(e % NP, e / NP), 0).x; if (de > 0.0) { r += dv.w * (de - beden0[e].x); } if (d > 0.0) { r = mix(r, d, dv.y); } // devam derinin ucuyla birlikte oynar
  let on = max(0.0, cos(f)); return r + ay.nefes * 0.0045 * smoothstep(1.0, 1.6, t) * (0.35 + 0.65 * on * on); // göğüs nefeste öne ve yana açılır (derinin oynamadığı alt bölümde)
}
@compute @workgroup_size(8, 8) fn harita(@builtin(global_invocation_id) id: vec3u) {
  let i = i32(id.x); let j = i32(id.y); if (i >= NP || j >= NT) { return; } let r = yari(i, j); let t = (f32(j) + 0.5) / f32(NT) * 3.14159265; let f = (f32(i) + 0.5) / f32(NP) * 6.2831853 - 3.14159265; let s = max(0.02, sin(t)); let c = cos(t);
  let gf = (yari(i + 1, j) - yari(i - 1, j)) * f32(NP) / 12.5663706 / (r * s); let gt = (yari(i, j + 1) - yari(i, j - 1)) * f32(NT) / 6.2831853 / r; bedenY[j * NP + i] = vec4f(r, normalize(vec3f(s * sin(f) - gf * cos(f) - gt * c * sin(f), c + gt * s, s * cos(f) + gf * sin(f) - gt * c * cos(f))));
}
//=== coz
@bag var<uniform> gy: array<vec4f, 9>;
@bag var<storage, read> beden: array<vec4f>;
@bag var<storage, read> beden0: array<vec4f>;
@bag var<storage, read> dur: array<vec4f>;
@bag var<storage, read> gir: array<vec4f>;
@bag var<storage, read_write> cik: array<vec4f>;
@bag var<storage, read_write> once: array<vec4f>;
@bag var<uniform> gyY: array<vec4f, 3>;
struct Yer { i: vec4i, w: vec4f, p: vec3f, r: f32 }
fn yeri(q: vec3f) -> Yer { let p = q - MB; let r = length(p); let x = (atan2(p.x, p.z) / 6.2831853 + 0.5) * f32(NP) - 0.5; let y = clamp(acos(clamp(p.y / r, -1.0, 1.0)) / 3.14159265 * f32(NT) - 0.5, 0.0, f32(NT) - 1.001); let i = i32(floor(x)); let j = i32(floor(y)) * NP; let a = x - floor(x); let b = y - floor(y); let i0 = (i + NP) % NP; let i1 = (i + 1) % NP; return Yer(vec4i(j + i0, j + i1, j + NP + i0, j + NP + i1), vec4f((1.0 - a) * (1.0 - b), a * (1.0 - b), (1.0 - a) * b, a * b), p, r); }
fn gur(t: f32) -> f32 { return sin(t) + 0.6 * sin(2.31 * t + 1.3) + 0.35 * sin(4.7 * t + 4.1); }
/** Yer (baş uzayı, m) → rüzgâr (m/sn). Bugün her yerde aynı; saç kurutma bunu kendi okumasıyla değiştirir (ek.ts `Secenek.yel`). */
fn yel(p: vec3f) -> vec3f { return ay.ruzgar; }
/** Adım başı: hız, rüzgâr, oturmuş hâle (derinin yeni yerine taşınmış) zayıf yay. */
@compute @workgroup_size(64) fn basla(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= N) { return; } let v = gir[id.x]; let o = once[id.x].xyz; once[id.x] = v; let d0 = dur[id.x].xyz; let y = yeri(d0); let h0 = beden0[y.i.x] * y.w.x + beden0[y.i.y] * y.w.y + beden0[y.i.z] * y.w.z + beden0[y.i.w] * y.w.w; let h1 = beden[y.i.x] * y.w.x + beden[y.i.y] * y.w.y + beden[y.i.z] * y.w.z + beden[y.i.w] * y.w.w; let n = normalize(h0.yzw); let c = dot(n, y.p) / y.r;
  let bosluk = (y.r - h0.x) * c; let yakin = smoothstep(0.014, 0.002, bosluk); let hedef = d0 + n * (h1.x - h0.x) * c * mix(0.6, 1.0, yakin);
  var p = v.xyz + clamp((v.xyz - o) * ay.sonum, vec3f(-0.004), vec3f(0.004)); p += (hedef - p) * mix(0.012, 0.06, yakin);
  let ruz = yel(d0 * gyY[0].xyz + gyY[1].xyz); let es = dot(ruz, n); let W = length(ruz); if (W > 0.0) { let g = gur(ay.zaman * 7.0 + d0.x * 38.0 + d0.y * 23.0) * 0.5 + 0.5; p += (ruz * 0.25 - n * es * 0.9 * step(es, 0.0) * 0.0 + n * W * 0.35 * (g - 0.35)) * g * 2.4e-5 * mix(1.0, 0.15, yakin) * smoothstep(3.0, 9.0, f32(id.x / A)); }
  cik[id.x] = vec4f(p, v.w);
}
@compute @workgroup_size(64) fn coz(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= N) { return; } let v = gir[id.x]; let d0 = dur[id.x].xyz; let i = i32(id.x % A); let j = i32(id.x / A); var D = vec3f(0.0); var W = 0.0;
  for (var k = 0; k < 12; k++) { let a = KOM[k]; let y = j + a.y; if (y < 0 || y >= R) { continue; } let m = ((i + a.x + A) % A) + y * A; let e = v.xyz - gir[m].xyz; let l = max(length(e), 1e-6); let c = l - distance(d0, dur[m].xyz); let yaka = f32(max(j, y) <= YK); var w = select(0.35, select(1.0, 0.6, c < 0.0), k < 4); if (k > 7) { w = mix(0.06, 0.5, yaka); } D -= w * 0.5 * c / l * e; W += w; }
  var p = v.xyz + 1.5 * D / W;
  // Ribana bant eğilmeye direnir: oturmuş hâlden kayması komşularınınkiyle (±6 sütun, ~15 mm) düzdür. Yoksa genç boynun kirişi yaka çizgisine basamak yapıyordu. 58'in duran kumaşında kayma 0: değişmez.
  if (j <= YK + 2) { var u = vec3f(0.0); var q = 0.0; for (var k = 1; k <= 6; k++) { let g = exp(-f32(k * k) / 18.0); let m = (i + k) % A + j * A; let l = (i - k + A) % A + j * A; u += g * (gir[m].xyz - dur[m].xyz + gir[l].xyz - dur[l].xyz); q += 2.0 * g; } p = mix(p, d0 + u / q, 0.5 * (1.0 - smoothstep(f32(YK), f32(YK) + 3.0, f32(j)))); }
  let y = yeri(p); let h = beden[y.i.x] * y.w.x + beden[y.i.y] * y.w.y + beden[y.i.z] * y.w.z + beden[y.i.w] * y.w.w; let n = normalize(h.yzw); let e = select(gy[0].y, gy[0].x, j <= YK) - (y.r - h.x) * dot(n, y.p) / y.r;
  if (e > 0.0) { p += e * n; let t = p - once[id.x].xyz; let tt = t - n * dot(n, t); p -= tt * min(1.0, 0.4 * e / (length(tt) + 1e-7)); } cik[id.x] = vec4f(p, v.w);
}
const KOM = array<vec2i, 12>(vec2i(1, 0), vec2i(-1, 0), vec2i(0, 1), vec2i(0, -1), vec2i(1, 1), vec2i(-1, 1), vec2i(1, -1), vec2i(-1, -1), vec2i(2, 0), vec2i(-2, 0), vec2i(0, 2), vec2i(0, -2));
//=== esinti
@bag var<storage, read_write> ruzK: array<f32>; // köşede süzülmüş hava hızı, m/sn (lekenin kuruması)
//=== esintiYol
  // Fön: `yel` gerçek hava alanını okur, itiş hızın karesiyle (dinamik basınç, 18 m/sn'de 1). Tene iten pay %30; yüzeyi yalayan hava kumaşı dışa emer. Yaka ağzı serbest, göğüs ağır.
  let ruz = yel((d0 + n * 0.008) * gyY[0].xyz + gyY[1].xyz); let W = length(ruz); ruzK[id.x] += 0.05 * (W - ruzK[id.x]);
  if (W > 0.05) { let v = ruz / W; let es = dot(v, n); let j = f32(id.x / A); let ag = mix(mix(0.17, 0.11, gyY[2].x), 0.4, smoothstep(f32(YK), f32(YK) + 6.0, j)); let g0 = W * W / 324.0; let g = mix(1.2 * (1.0 - exp(-2.6 * g0)), min(g0, 2.8), gyY[2].x); /* kenarda kalan omuz da oynasın, göğüs balon gibi şişmesin; çocukta doğrudan basınç */ /* koşan kırışık: boyundan göğse ve omuza, 62 ve 41 mm boyunda, saniyede ~7 ve ~11 tepe; yolu sabit (girdaplı `v`den okununca evresi her karede bozuluyordu) */ let yol = 0.6 * abs(d0.x) - d0.y + 0.012 * sin(31.0 * d0.x + 2.3 * ay.zaman); let dal = sin(101.0 * yol - 44.0 * ay.zaman) + 0.5 * sin(153.0 * yol + 25.0 * d0.x - 69.0 * ay.zaman); p += YG * g * ag * ((v - n * es) * 0.45 + n * (select(0.3, 1.0, es > 0.0) * es + (0.6 + 1.3 * dal) * (1.0 - es * es))); }
