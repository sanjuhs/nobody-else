//=== isin
@bag var<storage, read> buguP: array<vec4f>;
@bag var gurO: sampler;
@bag var gurH: texture_3d<f32>;
@bag var alanH: texture_3d<f32>;
@bag var derinlikH: texture_depth_2d;
@bag var buguY: texture_storage_2d<rgba16float, write>;
/** g/m³, soluk payından (bugu.ts `doygunluk`). */
fn sis(p: f32) -> f32 { let x = clamp(p, 0.0, 1.0) * 31.0; let i = u32(x); let j = min(i + 1u, 31u); return mix(buguU.tablo[i / 4u][i % 4u], buguU.tablo[j / 4u][j % 4u], x - f32(i)); }
/** Damlacığın saçması (1/sr): hemen hepsi öne (g 0,8), azı her yana. Işık arkadan gelince parlar, önden gelince sönük. c: ışığın gidişi · göze gidiş. */
fn sacma(c: f32) -> f32 { return PARLAK * (0.85 * 0.36 / pow(1.64 - 1.6 * c, 1.5) + 0.15) / (4.0 * PI); }
struct Yer { k: f32, u: f32 }
/** Parçanın eksenine uzaklığın karesi (yarıçap 1) ve parça boyunca yer; ağızda eksen dudak boyunca bir çizgi. */
fn uzak(P: vec3f, j: u32) -> Yer { let a = buguP[j]; let b = buguP[j + 4u]; let e = b.xyz - a.xyz; let u = clamp(dot(P - a.xyz, e) / max(dot(e, e), 1e-10), 0.0, 1.0); var d = P - a.xyz - e * u; let c = buguP[j + 2u].xyz; let l = dot(c, c); if (l > 0.0) { d -= c * clamp(dot(d, c) / l, -1.0, 1.0); } let r = mix(a.w, b.w, u); return Yer(dot(d, d) / (r * r), u); }
/** Işının bir durağı: söndürme (1/m, ipliksiz), girdapta geri yürütülmüş yer, kaba doku, huninin ucundan taşma, ağız çizgisi boyunca kayma. */
struct Iz { g: f32, uc: f32, ox: f32, p: vec3f, n: vec4f }
/** Dış çizgi en çok bu kadar yarıçap taşar: çıkışta az, kıvrıldıkça çok. */
fn tasma(yas: f32) -> f32 { return 1.35 + 0.35 * smoothstep(0.0, 0.6, yas); }
/** Sıcak öz görünmez: sis ağızdan 2–4 cm sonra başlar. Nokta soluğun kendi koordinatına geçer (enine ölçü yarıçap, boyuna ölçü doğduğu an: soluk deseni taşır, her nefes başkadır), orada girdap alanında adım adım geri yürütülür; hem dış çizgi hem doku o yerden okunur: loblar kendi üstüne kıvrılır, içleri kat kat olur. */
fn izle(P: vec3f, j: u32, y: Yer) -> Iz {
  var o: Iz; let a = buguP[j]; let b = buguP[j + 4u]; let c = buguP[j + 2u]; let g = buguP[j + 3u]; let h = buguP[j + 5u]; let v = buguP[j + 1u]; let u = y.u; let r = mix(a.w, b.w, u); let yas = mix(v.w, h.x, u); let yol = (j - KAYIT) / (BOY * HALKA); let ag = yol == 2u; let q = tasma(yas); if (y.k >= q * q || yas >= OMUR) { return o; }
  let bas = smoothstep(select(0.010, 0.016, ag), select(0.026, 0.13, ag), distance(P, buguP[2u + yol].xyz)); /* ağızda yavaş koyulaşır: yanağın çizgisinde birden başlayınca başın arkasından çıkıyor gibiydi */ o.g = KATI * bas * mix(g.x, h.y, u) * sis(CIKIS * pow(g.y / r, select(0.9, 0.78, ag))) * min(1.0, SOL / r) * (1.0 - smoothstep(0.2, OMUR, yas)) * (1.0 - smoothstep(0.7 * q * q, q * q, y.k)); if (o.g < 0.005) { o.g = 0.0; return o; }
  let X = buguU.m[0].xyz; var d = P - mix(a.xyz, b.xyz, u); let l = dot(c.xyz, c.xyz); if (l > 0.0) { let w = c.xyz * clamp(dot(d, c.xyz) / l, -1.0, 1.0); d -= w; o.ox = OB * dot(w, X) / r; /* desen dudak boyunca da değişir: yoksa düz yatay şerit olur */ } let e = vec2f(dot(d, X), dot(d, normalize(cross(buguP[6u + yol].xyz, X)))) / r; o.uc = max(0.0, y.k - dot(e, e)); /* huninin iki ucu */
  var p = vec3f(OB * e + vec2f(o.ox, 0.0), BOYU * mix(c.w, h.z, u)) + 4.1 * f32(yol); let bu = BUK * (0.3 + 1.0 * smoothstep(0.0, 0.6, yas)); p += 0.7 * bu * (textureSampleLevel(gurH, gurO, p / 8.0, 0.0).xyz - 0.5); for (var i = 0; i < 2; i++) { p += 0.75 * bu * (textureSampleLevel(gurH, gurO, p / 4.0 + 0.37, 0.0).xyz - 0.5); }
  p -= 4.1 * f32(yol); o.p = p; o.n = textureSampleLevel(gurH, gurO, (2.1 * p.yzx + 1.9 + 3.7 * f32(yol)) / 8.0, 0.0); return o;
}
/** İki durak arasının ortalama söndürmesi: ağır iş (en yakın parça, girdap) durakta bir kez, iplik arada iki yerde okunur. İplik okuma aralığından ince olamaz (`ge`, `gn`): tarak çizgisi çıkmaz. */
fn arasi(a: Iz, b: Iz) -> f32 {
  let boy = length(b.p - a.p) / 2.0; let ge = length(vec2f(INCE, 1.7 * boy)); let gn = 0.09 + 0.45 * boy; var t = 0.0;
  for (var i = 0; i < 2; i++) { let f = (f32(i) + 0.5) / 2.0; let p = mix(a.p, b.p, f); let n = mix(a.n, b.n, f); let w = p.xy - vec2f(mix(a.ox, b.ox, f), 0.0); let k = sqrt(dot(w, w) / (OB * OB) + mix(a.uc, b.uc, f)); let kenar = 1.0 - smoothstep(0.62, 1.0, k); if (kenar <= 0.0) { continue; }
    let m = textureSampleLevel(gurH, gurO, (SIK * p.zxy + 1.5 * n.xyz) / 8.0, 0.0).w - 0.5; t += kenar * (0.06 + 0.75 * smoothstep(0.54 - gn, 0.54 + gn, n.w) + 1.6 * (INCE / ge) * exp(-m * m / (ge * ge)) * smoothstep(0.36, 0.56, n.x)); }
  return 0.5 * (a.g + b.g) * t / 2.0;
}
/** Görünen kutunun içinde, yakından geçen parçaların aralığında `adim` örnek; derinlik dört yerden, yumuşak. Çıkış: ışınım × örtme, örtme. */
@compute @workgroup_size(8, 8) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = textureDimensions(buguY); if (any(id.xy >= b)) { return; } let q = (vec2f(id.xy) + 0.5) / vec2f(b) * vec2f(2.0, -2.0) + vec2f(-1.0, 1.0); let d = S.ileri + S.sag * (q.x * S.tan * S.oran) + S.ust * (q.y * S.tan); /* boyu: ileri bileşeni 1 */ let g = 1.0 / d; let boy = length(d); let yon = d / boy;
  let a = (buguP[0].xyz - S.goz) * g; let c = (buguP[1].xyz - S.goz) * g; let m0 = min(a, c); let m1 = max(a, c); let k0 = max(0.05, max(m0.x, max(m0.y, m0.z))); let k1 = min(m1.x, min(m1.y, m1.z)); if (k1 <= k0 || any(buguP[0].xyz >= buguP[1].xyz)) { textureStore(buguY, id.xy, vec4f(0.0)); return; }
  var L: array<u32, 26>; var T: array<vec2f, 26>; var n = 0u; var t0 = 1e3; var t1 = 0.0;
  for (var j = KAYIT; j < KAYIT + 3u * HALKA * BOY; j += BOY) { let p = buguP[j]; if (p.w <= 0.0 || n >= 26u) { continue; } let b2 = buguP[j + 4u]; let q = max(p.w * tasma(buguP[j + 1u].w), b2.w * tasma(buguP[j + 5u].x)) + length(buguP[j + 2u].xyz); /* parçanın silindiri */
    let E = b2.xyz - p.xyz; let l = length(E); let e = E / max(l, 1e-5); let o = S.goz - p.xyz; let de = dot(yon, e); let oe = dot(o, e); let dq = yon - e * de; let oq = o - e * oe; let A = max(dot(dq, dq), 1e-6); let B = dot(oq, dq); let h = B * B - A * (dot(oq, oq) - q * q); if (h <= 0.0) { continue; }
    let w = select(de, 1e-5, abs(de) < 1e-5); let ua = (-q - oe) / w; let ub = (l + q - oe) / w; let x0 = max((-B - sqrt(h)) / A, min(ua, ub)); let x1 = min((-B + sqrt(h)) / A, max(ua, ub)); if (x1 > x0) { L[n] = j; T[n] = vec2f(x0, x1) / boy; n++; t0 = min(t0, x0 / boy); t1 = max(t1, x1 / boy); } }
  let buhar = buguU.ek.x > 0.5; if (buhar) { t0 = k0; t1 = k1; } if (n == 0u && !buhar) { textureStore(buguY, id.xy, vec4f(0.0)); return; }
  let D = vec2f(textureDimensions(derinlikH)); var u = vec4f(0.0); for (var i = 0u; i < 4u; i++) { let o = vec2f(f32(i % 2u), f32(i / 2u)) - 0.5; u[i] = 0.05 / max(textureLoad(derinlikH, vec2i((vec2f(id.xy) + 0.5 + 0.5 * o) / vec2f(b) * D), 0), 1e-4); } { /* açık ağzın içi silinmiştir, derinliği sonsuz okunur: sis orada gri bir delik gibi duruyordu; ten gibi sayılır */ let on = buguU.m[2].xyz; if (dot(yon, on) < -0.5) { let A = buguP[4].xyz - S.goz; let w = d * (dot(A, on) / dot(d, on)) - A; let e = vec2f(dot(w, buguU.m[0].xyz) / 0.034, dot(w, buguU.m[1].xyz) / 0.020); if (dot(e, e) < 1.0) { u = min(u, vec4f(dot(A, S.ileri) + 0.08)); } } } t0 = max(t0, k0); t1 = min(min(t1, k1), max(max(u.x, u.y), max(u.z, u.w))); if (t1 <= t0) { textureStore(buguY, id.xy, vec4f(0.0)); return; }
  let N = select(clamp(ceil((t1 - t0) * boy / 0.007), 7.0, buguU.adim), 6.0, max(max(u.x, u.y), max(u.z, u.w)) - t0 < 0.13); /* ten hemen arkadaysa zaten görünmez */ let ds = (t1 - t0) / N; var o = 0.0; var oag = 0.0; var ob = 0.0; var ort = 0.0; var fe = vec3f(0.0); var es: array<Iz, 3>;
  for (var i = 0.0; i <= N; i += 1.0) {
    var t = t0 + i * ds; let P = S.goz + d * t; var en: array<Yer, 3>; var no = vec3u(0u); for (var l = 0u; l < n; l++) { if (t < T[l].x || t > T[l].y) { continue; } let j = L[l]; let y = uzak(P, j); let v = (j - KAYIT) / (BOY * HALKA); if (y.k < 4.0 && (no[v] == 0u || y.k < en[v].k)) { en[v] = y; no[v] = j; } }
    var s = 0.0; var sa = 0.0; for (var v = 0u; v < 3u; v++) { if (no[v] > 0u) { let y = izle(P, no[v], en[v]); if (y.g > 0.0 && es[v].g > 0.0) { let h = arasi(es[v], y); s += h; if (v == 2u) { sa = h; } } es[v] = y; } else { es[v].g = 0.0; } } var z = 0.0;
    if (buhar) { let w = (P - buguU.kok) / buguU.kutu; let k = min(w, 1.0 - w); let kenar = smoothstep(0.0, 0.10, min(k.x, min(k.y, k.z))); if (kenar > 0.0) { let f = textureSampleLevel(alanH, orn, w, 0.0).x; if (f > 0.002) { let q = 38.0 * P - vec3f(0.0, 38.0 * 0.2 * buguU.t, 0.0); let m = textureSampleLevel(gurH, gurO, q * vec3f(1.0, 0.45, 1.0) / 8.0, 0.0); z = 1.3 * f * kenar * (0.35 + 1.3 * smoothstep(0.35, 0.7, 0.65 * m.x + 0.35 * m.y)); } } }
    if (s + z <= 0.0) { continue; } t -= 0.5 * ds; let yum = dot(smoothstep(vec4f(0.008), vec4f(0.028), u - t), vec4f(0.25)) * ds * boy; s *= yum; sa *= yum; z *= yum; let F = fenerE(P); fe += F * (s + z) * exp(-o) * PI * sacma(dot(normalize(P - fenerYeri()), -yon)); o += s; oag += sa; ob += z; ort += (s + z) * t;
  }
  if (o + ob < 1e-4) { textureStore(buguY, id.xy, vec4f(0.0)); return; }
  // Arkası boşsa tam. Arkada dudak varsa neredeyse görünmez (rengi solmaz, morarmaz); yanakta, çenede seçilen ince tül (aydınlık ten tülü yutar: payı birden büyük), gölgeli boyunda ve burundan çıkanda yarım; kumaşta (yakanın altı, omuz) tam: soluk ağızdan kopup siluetin arkasından çıkıyor gibi durmaz.
  let tm = ort / (o + ob); let ten = mix(ONBOYUN, ONTEN, oag / (o + ob)); let ya = 1.0 - smoothstep(vec4f(0.05), vec4f(0.25), u - tm); var pay = vec4f(0.0); for (var i = 0u; i < 4u; i++) { let w = S.goz + d * min(u[i], 9.0) - buguP[4].xyz; let y = dot(w, buguU.m[1].xyz); let x = dot(w, buguU.m[0].xyz); let e = vec2f(x / 0.034, y / 0.022); let kumas = max(smoothstep(-0.12, -0.19, y), smoothstep(0.062, 0.085, abs(x)) * smoothstep(-0.055, -0.08, y)); pay[i] = mix(mix(0.10, mix(ten, ONBOYUN, smoothstep(-0.028, -0.044, y)), smoothstep(0.85, 1.6, length(e))), ONALT, kumas); }
  let on = dot(mix(vec4f(1.0), pay, ya), vec4f(0.25)); let yak = dot(ya, vec4f(0.25));
  let P = S.goz + d * tm; var J = 0.5 * (oda(vec3f(0.0, 0.0, 1.0)) + oda(vec3f(0.0, 0.0, -1.0))); for (var l = 0u; l < 3u; l++) { let I = S.isik[l]; let y = normalize(I.m - P); J += I.L * aydinlik(I, P, y) * sacma(dot(-y, -yon)); }
  // Optik kalınlık en çok ENKALIN, yüzden kalkan buhar onda bir; göz her zaman okunur. Sönen ışığın üçte biri küçük açıyla öne gider, arkadaki ten rengini korur.
  var A = 1.0 - exp(-ENKALIN * (1.0 - exp(-o / ENKALIN))) + 0.10 * (1.0 - exp(-ob / 0.10)); for (var i = 0u; i < 2u; i++) { let v = buguU.goz[i].xyz - S.goz; let m = v - yon * dot(v, yon); A *= 1.0 - 0.8 * exp(-dot(m, m) / 5.3e-4); }
  A *= on; J = mix(J, vec3f(dot(J, vec3f(0.2126, 0.7152, 0.0722))), 0.8); /* sis renksizdir */ textureStore(buguY, id.xy, vec4f(J * A + fe * A / (o + ob), mix(0.67, ONKES, yak) * A)); /* tenin önünde az söndürür: karartan perde griydi */
}
//=== ciz
@bag var derinlikH: texture_depth_2d;
@bag var buguH: texture_2d<f32>;
@bag var gurO: sampler;
@bag var<storage, read> buguP: array<vec4f>;
/** Yalnız soluğun kutusunun ekrandaki dörtgeni: bütün ekranı büyütme geçişinden geçirmek ışından pahalıydı. */
@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f {
  let a = buguP[0].xyz; let b = buguP[1].xyz; if (any(a >= b)) { return vec4f(0.0, 0.0, 0.0, 1.0); } var lo = vec2f(1.0); var hi = vec2f(-1.0);
  for (var k = 0u; k < 8u; k++) { let d = mix(a, b, vec3f(f32(k & 1u), f32((k >> 1u) & 1u), f32(k >> 2u))) - S.goz; let z = dot(d, S.ileri); if (z < 0.02) { lo = vec2f(-1.0); hi = vec2f(1.0); break; } let q = vec2f(dot(d, S.sag) / S.oran, dot(d, S.ust)) / (S.tan * z); lo = min(lo, q); hi = max(hi, q); }
  lo = clamp(lo - 0.04, vec2f(-1.0), vec2f(1.0)); hi = clamp(hi + 0.04, vec2f(-1.0), vec2f(1.0)); let c = vec2f(f32(i == 1u || i == 4u || i == 5u), f32(i == 2u || i == 3u || i == 5u)); return vec4f(mix(lo, hi, c), 0.0, 1.0);
}
fn uzakta(p: vec2i) -> f32 { return 0.05 / max(textureLoad(derinlikH, p, 0), 1e-4); }
/** Büyütme: ikinci derece B-eğrisi (3×3) × `u` uzaklığındaki yüzeye derinlik yakınlığı (sis kulağın, saçın kenarından taşmaz). */
fn buyut(i: vec2f, wx: vec3f, wy: vec3f, b: vec2f, D: vec2f, u: f32) -> vec4f { var c = vec4f(0.0); var W = 0.0;
  for (var k = 0u; k < 9u; k++) { let q = clamp(i + vec2f(f32(k % 3u), f32(k / 3u)) - 1.0, vec2f(0.0), b - 1.0); let v = textureLoad(buguH, vec2i(q), 0); let s = uzakta(vec2i((q + 0.5) / b * D)); let w = (wx[k % 3u] * wy[k / 3u] + 1e-4) / (1.0 + 2500.0 * min((s - u) * (s - u), 0.04)); c += w * v; W += w; }
  return c / W; }
/** Kenar pikselinde (yaka, çene, kulak) alttaki renk yumuşatılmıştır; tek derinlik okuması sisi orada testere dişi gibi kesiyordu: yakın ve uzak yüzeyin sisi, 3×3 komşudaki örtü payıyla karışır. */
@fragment fn fs(@builtin(position) p: vec4f) -> @location(0) vec4f {
  let b = vec2f(textureDimensions(buguH)); let D = vec2f(textureDimensions(derinlikH)); let x = p.xy / D * b - 0.5; let i = round(x); if (all(textureGather(3, buguH, gurO, i / b) + textureGather(3, buguH, gurO, (i + 1.0) / b) + textureGather(3, buguH, gurO, (i + vec2f(1.0, 0.0)) / b) + textureGather(3, buguH, gurO, (i + vec2f(0.0, 1.0)) / b) <= vec4f(0.0))) { discard; } let f = x - i; let wx = vec3f(0.5 * (0.5 - f.x) * (0.5 - f.x), 0.75 - f.x * f.x, 0.5 * (0.5 + f.x) * (0.5 + f.x)); let wy = vec3f(0.5 * (0.5 - f.y) * (0.5 - f.y), 0.75 - f.y * f.y, 0.5 * (0.5 + f.y) * (0.5 + f.y));
  let m = vec2i(p.xy); let u = uzakta(m); var yk = u; var uz = u; var K: array<f32, 9>; for (var k = 0u; k < 9u; k++) { let d = uzakta(clamp(m + vec2i(i32(k % 3u), i32(k / 3u)) - 1, vec2i(0), vec2i(D) - 1)); K[k] = d; yk = min(yk, d); uz = max(uz, d); }
  var c: vec4f; if (uz - yk > 0.02) { let ara = 0.5 * (yk + min(uz, yk + 1.0)); var pay = 0.0; for (var k = 0u; k < 9u; k++) { pay += select(0.0, f32((2u - (k % 3u + 1u) % 2u) * (2u - (k / 3u + 1u) % 2u)) / 16.0, K[k] < ara); } c = mix(buyut(i, wx, wy, b, D, uz), buyut(i, wx, wy, b, D, yk), pay); } else { c = buyut(i, wx, wy, b, D, u); }
  if (c.a <= 0.0) { discard; } return c;
}
