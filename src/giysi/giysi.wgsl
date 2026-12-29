// KUMAŞIN GÖRÜNÜŞÜ. Koordinat düz kumaşta mm: ilmek, dikiş, solma, boncuk hep oradan; pikselin ayak izinden küçük olan ortalamaya ve pürüze döner.
/** Ev bakışının ayarı (27.12): dikişin payı, kıvrım eğimi, tane, ince tane, tüy, ilmek sütunu ve ton farkı; arkadan yalayan ışığın gücü, tüyün kalınlığı. */ const DIKIS = 0.8; const KIV = 0.3; const TANE = 0.9; const TANE2 = 0.8; const TUY = 3.0; const SUTUN = 0.3; const SUTUN2 = 0.45; const YALA = 0.10; const TUYK = 0.3; const SARMA = 0.2;
struct Ince { p: vec3f, islak: f32, n: vec3f, ara: f32 }
@bag var<storage, read> inceO: array<Ince>;
@bag var<storage, read> inceOnce: array<vec4f>;
@bag var<storage, read> gorV: array<vec4f>;
@bag var<storage, read> sek: array<vec4f>;
@bag var<storage, read> satir: array<vec4f>;
/** gövdede parça köşesi (x, y mm), dikiş boyunca yol, dikişten dışa uzaklık (yakada kenardan) */
@bag var<storage, read> duz: array<vec4f>;
@bag var<uniform> gy: array<vec4f, 9>;
/** eteğin uzamasının doku koordinatındaki karşılığı, mm (yuzey.ts uzamaKay); payı gyY[1].w */ @bag var<storage, read> uzama: array<vec2f>;
/** yaşın bedeni (yuzey.wgsl): iplik ve dikiş gerçek boyunda kalsın, küçülen tişörtle küçülmesin */ @bag var<uniform> gyY: array<vec4f, 3>;
/** çocuğun kalıbı − ölçeklenmiş 58 kalıbı, mm (tane ve ilmek kendi kumaşında gerçek boyda) */ @bag var<storage, read> cocK: array<vec4f>; /* zw: sarkan kolun uzaması (yuzey.ts kolKay), payı gyY[2].y */
@bag var orguA: texture_2d_array<f32>;
@bag var orguB: texture_2d_array<f32>;
@bag var ornT: sampler;
@bag var zarT: texture_2d<f32>; // 256² düzgün gürültü: kafes değerleri tek okumada
@bag var ornG: sampler;
struct Ara { @builtin(position) y: vec4f, @location(0) p: vec3f, @location(1) n: vec3f, @location(2) d: vec4f, @location(3) u: vec4f, @location(4) V: vec4f, @location(5) E: vec3f, @location(6) o: vec4f, @location(7) s: vec4f, @location(8) k: vec2f }
fn sekO(u: f32, v: f32) -> vec3f { let i = u32(floor(u)); let j = min(u32(floor(v)), R - 2u); let a = u - floor(u); let b = v - f32(j); let c = i % A; let e = (i + 1u) % A; return mix(mix(sek[c + j * A].rgb, sek[e + j * A].rgb, a), mix(sek[c + (j + 1u) * A].rgb, sek[e + (j + 1u) * A].rgb, a), b); }
fn uzaO(u: f32, v: f32) -> vec2f { let kw = gyY[2].y; if (kw == 0.0) { return uzaE(u, v); } let j = min(u32(floor(v)), R - 2u); let a = u - floor(u); let c = u32(floor(u)) % A; let e = (c + 1u) % A; return uzaE(u, v) + kw * mix(mix(cocK[c + j * A].zw, cocK[e + j * A].zw, a), mix(cocK[c + (j + 1u) * A].zw, cocK[e + (j + 1u) * A].zw, a), v - f32(j)); }
fn uzaE(u: f32, v: f32) -> vec2f { let cw = gyY[2].x; if (gyY[1].w == 0.0 && cw == 0.0) { return vec2f(0.0); } let j = min(u32(floor(v)), R - 2u); let a = u - floor(u); let c = u32(floor(u)) % A; let e = (c + 1u) % A; let q = gyY[1].w * mix(mix(uzama[c + j * A], uzama[e + j * A], a), mix(uzama[c + (j + 1u) * A], uzama[e + (j + 1u) * A], a), v - f32(j)); if (cw == 0.0) { return q; } return (1.0 - cw) * q + cw * mix(mix(cocK[c + j * A].xy, cocK[e + j * A].xy, a), mix(cocK[c + (j + 1u) * A].xy, cocK[e + (j + 1u) * A].xy, a), v - f32(j)); }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Ara {
  let v = inceO[i]; let c = i % FS; let r = i / FS; let u = f32(select(c, c - 1u, c > 4u * NF)) / 4.0; let s = satir[r]; let q = S.vp * vec4f(v.p, 1.0);
  return Ara(q, v.p, v.n, duz[i], vec4f(u, s.x, select(select(0.0, 1.0, s.w > 2.0), 2.0, s.w > 9.0), v.islak), gorV[i], sekO(u, s.x), S.vpOnce * vec4f(inceOnce[i].xyz, 1.0), q, uzaO(u, s.x));
}
fn hs(p: vec2i, t: u32) -> vec2f { let h = karma(bitcast<u32>(p.x), bitcast<u32>(p.y), t); return vec2f(f32(h & 0xffffu), f32(h >> 16u)) / 65536.0; }
/** Değer gürültüsü (−0,5…0,5) ve türevi. */
fn gur(p: vec2f, t: u32) -> vec3f { let i = floor(p); let f = p - i; let u = f * f * (3.0 - 2.0 * f); let du = 6.0 * f * (1.0 - f); let q = textureGather(0, zarT, ornG, (i + 1.0 + vec2f(f32((t * 37u) & 255u), f32((t * 101u) & 255u))) / 256.0); let a = q.w; let b = q.z; let c = q.x; let d = q.y; return vec3f(a + u.x * (b - a) + u.y * (c - a) + u.x * u.y * (a - b - c + d) - 0.5, du * vec2f(b - a + u.y * (a - b - c + d), c - a + u.x * (a - b - c + d))); }
/** İplik rengi: sıra boyunca uzun, sırada bir değişen lekeler. Uzakta komşu sıralar ortalanır (düzey düzey). */
fn benek(t: vec2f, boy: f32, fp: f32) -> f32 {
  let L = log2(max(1.0, 1.6 * fp / boy)); var o = 0.0; for (var k = 0; k < 2; k++) { let l = floor(L) + f32(k); let s = exp2(l) * boy; let w = select(fract(L), 1.0 - fract(L), k == 0); let g = exp2(-0.5 * l); o += w * g * (gur(vec2f(t.x / max(1.1, 1.2 * s), t.y / s), 21u).x + 0.7 * gur(vec2f(t.x / max(3.4, 1.5 * s) + 3.7, t.y / s), 22u).x + 0.3 * gur(vec2f(t.x / max(14.0, 1.5 * s) + 1.7, t.y / s), 24u).x); } return 1.5 * o;
}
fn kadife(nh: f32, a: f32) -> f32 { let i = 1.0 / a; return (2.0 + i) * pow(max(1.0 - nh * nh, 1e-4), 0.5 * i) / (2.0 * PI); }
/** Bir boydaki tanenin payı: pikselin ayak izi taneye yaklaşınca söner. */
fn pay(boy: f32, f: f32) -> f32 { return 1.0 - smoothstep(0.45 * boy, 1.5 * boy, f); }
/** Katlar (mm; yükseklik, dikiş boyunca ve dışa eğim): yaka dikişinde toplanan kumaş, dışa doğru genişleyip söner. */
fn katlar(s: f32, d: f32) -> vec3f {
  var o = vec3f(0.0); let k0 = floor(s / 14.0); for (var k = -1; k <= 1; k++) { let r = hs(vec2i(i32(k0) + k, 9), 87u); let q = hs(vec2i(i32(k0) + k, 9), 88u); let w = mix(1.5, 3.3, r.y) * (0.8 + d / 50.0); let L = mix(20.0, 80.0, q.x * q.x); let eg = 0.7 * (q.y - 0.5); let x = (s - (f32(k0) + f32(k) + 0.2 + 0.6 * r.x) * 14.0 - eg * d - 0.004 * (r.x - 0.5) * d * d) / w; let z = fract(7.3 * r.x + q.y); let A0 = select(-mix(0.35, 0.8, 2.0 * z), mix(0.4, 1.2, 2.0 * z - 1.0), z > 0.5); let h = A0 * exp(-x * x - d / L); o += h * vec3f(1.0, -2.0 * x / w, 2.0 * x * (eg + 0.008 * (r.x - 0.5) * d) / w - 1.0 / L); }
  return o;
}
/** Göğsün yumuşak dikey kıvrımları (mm; yükseklik, enine ve boyuna eğim): birkaç tane, 8–16 mm eninde, dikişten sonra başlar. Yalnız ışık eğimi; kumaşın biçimi değişmez. */
fn kivrim(t: vec2f, d: f32, ton: u32) -> vec3f {
  var o = vec3f(0.0); let y = d / 90.0; let H = 38.0; let k0 = floor(t.x / H); for (var k = -1; k <= 1; k++) { let r = hs(vec2i(i32(k0) + k, 3), ton); let q = hs(vec2i(i32(k0) + k, 4), ton); let w = mix(3.6, 6.4, r.y); let eg = 0.5 * (q.x - 0.5); let x = (t.x - (f32(k0) + f32(k) + 0.2 + 0.6 * r.x) * H - eg * d - 5.0 * (q.y - 0.5) * sin(2.2 * y + 6.0 * r.x)) / w;
    let bas = mix(0.0, 18.0, fract(5.3 * r.x + q.x)); let A = w * mix(0.45, 1.0, fract(3.1 * q.y + r.y)) * select(1.0, -0.6, fract(7.7 * q.x) > 0.72) * smoothstep(bas, bas + 18.0, d); let h = A * exp(-x * x); o += vec3f(h, -2.0 * x / w * h, 2.0 * x * eg / w * h); }
  return o;
}
struct Cik { @location(0) renk: vec4f, @location(1) har: vec2f }
/** İğne dikişi: ilmek 2,9 mm, kapsül. Dönüş: yükseklik mm, eğim (boyuna, enine), örtme. */
fn dikis(s: f32, d: f32, t: u32) -> vec4f { let k = floor(s / 2.9); let r = hs(vec2i(i32(k), 5), t); let x = (s - (k + 0.5) * 2.9); let y = d - 0.12 * (r.x - 0.5) - x * 0.05 * (r.y - 0.5); let a = max(0.0, abs(x) - 0.95); let R0 = 0.2; let u = length(vec2f(a, y)) / R0; let h = sqrt(max(0.0, 1.0 - u * u)); if (u >= 1.0) { return vec4f(0.0); } let e = min(1.0 / max(h, 0.35), 2.5); return vec4f(h * R0, -sign(x) * a / R0 * e, -y / R0 * e, smoothstep(1.0, 0.8, u)); }
@fragment fn fs(v: Ara) -> Cik {
  let cx = dpdx(v.d); let cy = dpdy(v.d); let px = dpdx(v.p); let py = dpdy(v.p); let V = normalize(S.goz - v.p); var N = normalize(v.n); let nx = dpdx(N); let ny = dpdy(N);
  let yaka = v.u.y < f32(YK) + 0.02; let ic_ = v.u.z > 0.5; let K = select(0, 1, yaka);
  // Koordinat: yakada (bant boyunca, kenardan), gövdede parça köşesi.
  let oy = dot(gyY[0].xyz, vec3f(1.0 / 3.0)); let bs = gy[5].x; var t0 = oy * select(v.d.xy, vec2f(v.d.z * bs, v.d.w), yaka); var tx = oy * select(cx.xy, vec2f(cx.z * bs, cx.w), yaka); var ty = oy * select(cy.xy, vec2f(cy.z * bs, cy.w), yaka); let ux = dpdx(v.k); let uy = dpdy(v.k); if ((gyY[1].w != 0.0 || gyY[2].x > 0.0 || gyY[2].y > 0.0) && !yaka) { t0 += v.k; tx += ux; ty += uy; } let det = tx.x * ty.y - tx.y * ty.x; let id = select(1.0 / det, 0.0, abs(det) < 1e-12);
  var X = (px * ty.y - py * tx.y) * id; var Y = (py * tx.x - px * ty.x) * id; X = normalize(X - N * dot(N, X) + vec3f(1e-9, 0.0, 0.0)); Y = normalize(Y - N * dot(N, Y) + vec3f(0.0, -1e-9, 0.0)); let fp = max(length(tx), length(ty)); let fk = min(length(tx), length(ty)); let fm = sqrt(fp * fk);
  let yn = 1.0 - smoothstep(0.06, 0.16, fm); /* 1: yakından; 0: ev bakışı ve uzağı. Uzakta kumaşı ince dikey örgü kurar, tane değil. */ let fx = length(vec2f(tx.x, ty.x)); /* yalnız enine ayak izi: omuzda kumaş boyuna kısalır, örgü sönmez */ let dk = mix(DIKIS, 1.0, yn);
  let O = select(gy[3], gy[4], yaka); let per = vec2f(O.x * select(1.0, 2.0, yaka), O.y);
  // Sütunlar cetvelle çizilmiş değil: iki ölçekte kayma.
  let w1 = gur(t0 / 7.0, 31u).x; let w2 = gur(t0 / 2.3 + 9.0, 32u).x; let w3 = gur(t0 / vec2f(3.0, 5.0) + 17.0, 33u).x; let t = t0 + O.x * vec2f(0.7 * w1 + 0.35 * mix(0.3, 1.0, yn) * w2, 0.8 * w3 + 0.3 * w1); let c = t / per; let g = textureSampleGrad(orguA, ornT, c, K, 0.85 * tx / per, 0.85 * ty / per); let b = textureSampleGrad(orguB, ornT, c, K, 0.85 * tx / per, 0.85 * ty / per);
  let ilmek = floor(c); let h0 = hs(vec2i(ilmek), 41u); let yak = 1.0 - smoothstep(0.15, 0.5, fp / O.y); var e = g.xy * 0.85 * (1.0 + 0.5 * yak * (h0.x - 0.5)); var ac = g.w; var pur = max(b.x - g.x * g.x, 0.0) + max(b.y - g.y * g.y, 0.0);
  // Lif: ipliğin üstünde ince çizgiler (yalnız çok yakında), büküm yönünde.
  var lif = 0.0; let cok = 1.0 - smoothstep(0.012, 0.05, fp); if (cok > 0.0) { let a2 = 0.5 * atan2(b.w, select(b.z, 1e-4, abs(b.z) + abs(b.w) < 1e-5)) + 0.35; let L = vec2f(cos(a2), sin(a2)); let M2 = vec2f(-L.y, L.x); let q = t + 3.0 * h0; let f1 = gur(vec2f(dot(q, L) / 0.16, dot(q, M2) / 0.018), 51u); let f2 = gur(vec2f(dot(q, L) / 0.3 + 5.0, dot(q, M2) / 0.035), 52u); let f3 = gur(vec2f(dot(q, vec2f(cos(a2 + 0.5), sin(a2 + 0.5))) / 0.22, dot(q, vec2f(-sin(a2 + 0.5), cos(a2 + 0.5))) / 0.024) + 11.0, 53u); let s = cok * (0.75 * f1.z + 0.65 * f2.z); e += s * M2 + cok * 0.45 * f3.z * vec2f(-sin(a2 + 0.5), cos(a2 + 0.5)); ac *= max(0.25, 1.0 + cok * (1.1 * f1.x + 0.9 * f2.x + 0.6 * f3.x)); lif = cok * (f1.x + 0.8 * f3.x); }
  // Buruşuk: giyilmiş kumaşın yumuşak dalgası (3–20 mm); kalıptan çıkan kıvrımın altındaki ayrıntı.
  let k1 = gur(t0 / 17.0 + 3.0, 61u); let k2 = gur(t0 / vec2f(7.0, 9.0), 62u); let k3 = gur(t0 / 3.4, 63u); let bur = select(gy[6].x, 0.35 * gy[6].x, yaka); e += bur * (0.075 * k1.yz + 0.05 * k2.yz + 0.03 * k3.yz);
  // Dikişler. d: yaka dikişinden uzaklık; omuz ve kol dikişi parçanın kendi çizgisinde.
  var ort = 0.0; var ipk = 1.0; var rk = gy[2].rgb; let d = oy * (v.d.w - gy[5].y); let sz = oy * v.d.z; let on = v.u.x <= f32(NF); let ys = select(1.0, -1.0, on); var kb = 0.0; let kes = smoothstep(0.9, 0.25, fp); // ayak izi büyükse dikiş ortalamaya
  var sol = 0.0; var S2 = vec2f(0.0); var omz = 1.0; /* omuz dikişinden aşağı arkadan gelen ışık söner */
  if (!yaka) {
    S2 += vec2f(0.0, 1.0) * (-0.55 * dk * exp(-d * d / 0.5) + 0.10 * sin(6.2832 * sz / 2.9) * exp(-d / 6.0)); ac *= 1.0 - 0.6 * dk * exp(-d * d / 0.35); // çukur ve büzgü
    if (gy[1].z > 0.0) { let D = gy[1].z * (1.0 - 0.6 * gyY[2].x) /* çocukta büzgü gevşek */; let yv = mix(0.4, 1.0, smoothstep(15.0, 70.0, abs(v.d.x))); let k = katlar(sz, d) * D * yv; kb = k.x; let bz = gur(vec2f(sz / 4.2, d / 9.0) + 5.0, 65u); let bs2 = D * exp(-d / 8.0); kb += 0.8 * bs2 * bz.x; S2 += vec2f(ys * (k.y + bs2 * 0.8 * bz.y / 4.2), k.z);
      /* dikişin sıktığı basamaklar: yaka dikişiyle ilk sıra arası */ let ba = kes * smoothstep(0.1, 0.7, d) * smoothstep(3.4, 2.5, d); let f = 6.2832 * sz / 1.9 + 5.0 * bz.x; S2.x += ys * 0.7 * dk * ba * cos(f); kb += ba * dk * (0.5 * sin(f) - 0.05); }
    for (var i = 0; i < 2; i++) { let di = gy[6][i + 1]; if (di <= 0.0) { continue; } let y = d - di; let q = dikis(sz, y, u32(71 + i)); let o = q.w * kes; e = mix(e, vec2f(0.0), o); let bk = 6.2832 * (sz + 1.5 * y) / 0.46; let ba = smoothstep(0.14, 0.05, fp); /* iğne ipliği: iki kat bükülü */ S2 += o * (vec2f(q.y, q.z) * 0.8 - 0.42 * ba * sin(bk) * vec2f(0.55, 0.83)); let il = select(0.0, gur(vec2f((0.83 * sz - 0.55 * y) / 0.3, (0.55 * sz + 0.83 * y) / 0.022), u32(55 + i)).x, cok > 0.0); ipk = mix(ipk, (1.0 + 0.9 * cok * il) * (1.0 - ba * (0.34 - 0.34 * cos(bk) + 0.25 * saturate(length(q.yz) - 0.8))), o); ort = max(ort, o); let cu = exp(-y * y / 0.55); S2 += vec2f(0.0, 1.0) * 1.15 * y * cu * (0.8 + 0.5 * cos(6.2832 * sz / 2.9)); { let xk = sz - 2.9 * round(sz / 2.9); let de = kes * exp(-(xk * xk + y * y) / 0.13); S2 += 1.6 * de * vec2f(ys * xk, y); ac *= 1.0 - 0.45 * de; } /* iğne deliği */ ac = mix(ac * (1.0 - 0.45 * exp(-y * y / 0.2)), 0.95, o); }
    // dikişe dik yön: satırların gittiği yön ≈ d'nin artışı
    let ey = normalize(vec2f(dot(vec2f(cx.w, cy.w), vec2f(ty.y, -tx.y)), dot(vec2f(cx.w, cy.w), vec2f(-ty.x, tx.x))) * sign(det) + vec2f(0.0, 1e-9)); S2 = S2.x * vec2f(ey.y, -ey.x) + S2.y * ey;
    let ce = gy[7].x; let se = gy[7].y; let ax = abs(v.d.x) - gy[7].z; let od = oy * (v.d.y * ce - ax * se); let ob = oy * (ax * ce + v.d.y * se - 132.0); let oyn = vec2f(-sign(v.d.x) * se, ce); omz = 1.0 - 0.8 * smoothstep(12.0, 34.0, od);
    if (gy[1].z > 0.0 && gyY[2].z < 0.5) { /* HER: not at her ages, the shirt has real folds there */ /* koltuk altından yukarı açılan katlar */ let q = v.d.xy - vec2f(sign(v.d.x) * 158.0, 250.0); let r = max(length(q), 20.0); let kf = 6.5; let N1 = gur(vec2f(kf * atan2(q.x, -q.y) + 9.0 * sign(v.d.x), r / 95.0 + select(3.0, 0.0, on)), 66u); let en = 3.2 * gy[1].z * (1.0 - gyY[2].x) /* çocukta kat merkezi öne kayar: yıldız biçimli büzgü oluşuyordu */ * smoothstep(175.0, 70.0, r); kb += en * (N1.x - 0.4 * max(N1.x, 0.0)); e += en / oy * (N1.y * kf * vec2f(-q.y, q.x) / (r * r) + N1.z / 95.0 * q / r); }
    { let x = max(od, 0.0); let cu = exp(-x * x / 0.6); S2 += oyn * (-0.5 * dk * cu + select(0.16 * exp(-(x - 6.0) * (x - 6.0) / 1.2), 0.0, on)); ac *= 1.0 - 0.5 * dk * cu; sol += 0.35 * exp(-(x - 1.2) * (x - 1.2) / 1.5); }
    { let x = ob; let cu = exp(-x * x / 0.6) * smoothstep(175.0, 140.0, od) /* the armhole ends under the arm */; S2 += vec2f(sign(v.d.x) * ce, se) * (0.9 * dk * x * cu + 0.14 * exp(-(x + 5.0) * (x + 5.0) / 1.2)); ac *= 1.0 - 0.45 * dk * cu; sol += 0.3 * exp(-(x + 1.2) * (x + 1.2) / 1.5); }
    if (gy[1].z > 0.0 && d > 0.0 && ob < 0.0 && od > 4.0) { let q = kivrim(t0, d, select(93u, 94u, on)) * smoothstep(0.0, -25.0, ob) * smoothstep(4.0, 30.0, od) * KIV; e += q.yz; kb += 0.1 * q.x; }
    sol += 0.35 * exp(-(d - 1.0) * (d - 1.0) / 1.2);
  } else { let ke = oy * v.d.w; let kk = smoothstep(0.0, 1.3, ke); e *= mix(0.65, 1.0, kk); ac = mix(max(ac, 0.55), ac, kk); /* katlanan kenarda oluk kapanır */ sol += 0.85 * exp(-ke * ke / 2.2) + 0.12; let x = oy * gy[5].y - ke; ac *= 1.0 - 0.55 * dk * exp(-x * x / 0.3); if (ic_) { ac *= mix(1.0, 0.75, kk); } }
  e = e + S2; sol += 0.25 * saturate(kb);
  // Kırçıl: boyayı eşit almamış lif, yatay iplik kayması, yüzeye yatmış kısa tüy. Gerçek boyunda (0,4–2,4 mm); piksel büyüyünce söner.
  var kir = exp(clamp(kb * select(0.85, 1.3, kb < 0.0), -1.1, 0.42)); /* katın kendi gölgesi, sırtında aşınma */ let kk0 = gy[3 + K].w; if (kk0 > 0.0) { let q1 = gur(t0 / vec2f(1.15, 0.8) + 2.0 * w1, 34u); let q2 = gur(vec2f(0.8 * t0.x + 0.6 * t0.y, 0.8 * t0.y - 0.6 * t0.x) / 0.46, 35u); let q3 = gur(t0 / vec2f(5.5, 0.62) + vec2f(0.0, 1.5 * w1), 36u); let q4 = gur(t0 / 2.4, 37u);
    let l1 = gur(vec2f(0.94 * t0.x + 0.34 * t0.y, 0.94 * t0.y - 0.34 * t0.x) / vec2f(1.9, 0.27), 38u).x; let l2 = gur(vec2f(0.5 * t0.x - 0.87 * t0.y, 0.5 * t0.y + 0.87 * t0.x) / vec2f(1.5, 0.27), 39u).x; let yd = gyY[2].z; let f = mix(mix(fm, fp, 0.6), fm, 0.7 * yd); let p2 = 1.0 - smoothstep(0.25, 0.58, f); let p1 = pay(0.95, f); let pf = 1.0 - smoothstep(0.3, 0.75, fx); let p3 = 1.0 - smoothstep(0.36, 0.95, mix(fx, fm, yn)); /* tane her eğimde aynı söner: omuzda düz, 1,5 cm aşağıda kum oluyordu */
    let su2 = vec2f(1.0) - smoothstep(vec2f(0.3), vec2f(0.65), vec2f(length(vec2f(tx.x, ty.x)), length(vec2f(tx.y, ty.y))) / O.xy); /* ilmek sütunu ve sırası */
    let sut = gur(vec2f(t.x / O.x, t0.y / 1.7), 40u).x; /* bir ilmek sütunu eninde, birkaç sıra boyunda ton farkı */ let kes2 = gur(vec2f(t.x / (2.0 * O.x), t0.y / 2.6), 42u).x; /* sütun yer yer silinir: kesintisizken fitilli kadife gibi */
    kir *= select(1.0, 1.18, yaka) * exp(kk0 * (0.24 * mix(TANE, 1.0, yn) * p3 * q1.x + mix(TANE2 * pf, 1.65 * p2, yn) * q2.x + 0.26 * mix(0.6, 1.0, yn) * p3 * q3.x + 0.08 * p3 * q4.x + mix(TUY * pay(0.4, fx), 3.8 * pay(0.4, f), yn) * (max(l1 - 0.26, 0.0) + max(l2 - 0.26, 0.0)) + (mix(SUTUN * (1.0 + 2.2 * kes2), 0.24, yn) + 0.5 * yn * w1) * su2.x * cos(6.2832 * t.x / O.x) + (1.0 - yn) * SUTUN2 * su2.x * sut + yn * select(0.1, 0.0, yaka) * su2.y * cos(6.2832 * t.y / O.y))); e += kk0 * (0.1 * mix(0.5, 1.0, yn) * p1 * q1.yz + 0.1 * yn * p2 * q2.yz); }
  // Boncuk: aşınan yerde birkaç küçük top.
  if (fp < 1.2) { let hk = 14.0; let g0 = floor(t0 / hk); let r = hs(vec2i(g0), 81u); let r2 = hs(vec2i(g0), 82u); if (r2.x < gy[6].w * 1.96) { let q = t0 - (g0 + 0.2 + 0.6 * r) * hk; let rb = 0.28 + 0.3 * r2.y; let u = length(q) / rb; let m = smoothstep(1.0, 0.7, u) * smoothstep(1.2, 0.5, fp); e = mix(e, clamp(-q / rb / sqrt(max(1.0 - u * u, 0.12)), vec2f(-2.0), vec2f(2.0)) * 0.7 + 0.5 * e, m); ac = mix(ac, 0.9, m) * (1.0 - 0.35 * exp(-(u - 1.1) * (u - 1.1) * 12.0) * step(1.0, u)); sol += 0.25 * m; } }
  let su = saturate(v.u.w); let n0 = normalize(N - e.x * mix(1.0, 0.55, su) * X - e.y * mix(1.0, 0.55, su) * Y); let nv = max(dot(n0, V), 0.04);
  // Renk: iplik lekesi, sıra çizgisi, solma (tüylenen tepe açılır), ilmek arası koyu.
  let asin = gur(t0 / 11.0, 91u).x + 0.6 * gur(t0 / 4.0, 92u).x; let bn = benek(t, O.y, fp); var A0 = rk * max(0.25, 1.0 + gy[2].w * bn + 0.05 * gur(vec2f(t.x / 60.0, t.y / max(1.1, 2.0 * fp)), 23u).x * smoothstep(3.0, 0.8, fp)) * (1.0 + 0.22 * yak * (h0.y - 0.5)) * max(0.4, 1.0 + 0.9 * lif); A0 *= 1.0 + (gy[5].z - 1.0) * saturate(sol * (0.75 + 1.1 * asin)); A0 = mix(A0, 1.3 * rk * ipk, ort); A0 *= mix(1.0, 0.45, su);
  let olu = mix(1.0, ac, 0.9); let ap = 2.0 * ac * ac;
  // Işık
  let kg = min(0.2, 0.5 * (dot(nx, nx) + dot(ny, ny))); let al = sqrt(0.42 * 0.42 + 0.25 * pur + kg); let kr = mix(vec3f(0.055), 0.9 * sqrt(A0) * 0.25, 0.45) * mix(1.0, 0.25, su); var dag = vec3f(0.0); var par = vec3f(0.0); let tum = S.portre > 0.5;
  for (var l = 0u; l < 3u; l++) { let I = S.isik[l]; let nL = normalize(cross(I.v, I.u)); let Lm = normalize(I.m - v.p); let mik = mix(1.0, saturate((dot(n0, Lm) + ap - 0.35) * 1.25), 0.85); let E = 0.86 * aydinlik(I, v.p, n0) + 0.14 * I.alan * saturate(dot(normalize(N + 0.35 * Lm), Lm)) * max(dot(-Lm, nL), 0.0) / dot(I.m - v.p, I.m - v.p); dag += I.L * v.V[l] * E * mik;
    var f = 0.0; let ns = select(select(2u, 4u, l == 0u), u32(I.adet), tum); for (var j = 0u; j < ns; j++) { var P1 = S.g[u32(I.ilk) + j].s; var ag = S.g[u32(I.ilk) + j].w; if (!tum) { P1 = I.m + select(-0.55, 0.55, (j & 1u) == 1u) * I.u + select(-0.55, 0.55, select(j > 1u, (j & 1u) == 0u, l > 0u)) * I.v; ag = 0.76; } let q = P1 - v.p; let r2 = dot(q, q); let L = q / sqrt(r2); let nl = dot(n0, L); if (nl <= 0.0) { continue; } let h = normalize(L + V); let nh = saturate(dot(n0, h)); let k = ag * max(dot(-L, nL), 0.0) / r2;
      var lob = nl * kadife(nh, 0.5) / (4.0 * (nl + nv - nl * nv)) + 0.5 * yansi(0.045, dot(V, h)) * ggx(nl, nv, nh, al) / 0.075; if (su > 0.004) { lob = mix(lob, 0.75 * yansi(0.022, dot(V, h)) * ggx(nl, nv, nh, 0.34) / 0.019, su); } f += k * lob; } par += I.L * v.V[l] * f * I.alan / f32(ns) * mik; }
  var r = A0 / PI * (dag + v.E * olu) * mix(olu, 1.0, 0.45) + kr * par * mix(olu, 1.0, 0.3) + kr * 0.5 * v.E / PI * pow(1.0 - nv, 3.0);
  /* Arkadan yalayan ışık: yüzeydeki kısa tüy, kenar lambasını (studyo.ts) öne doğru saçar. Yatık bakışta tüy kalınlaşır, ışığa dönük kıvrım parlar, yüzey öne dönünce söner. Yakanın içi almaz. */
  if (v.u.z < 0.5 && N.y > 0.3) { let I = S.isik[2]; let u = I.m - v.p; let Lm = normalize(u); let E = I.alan * max(dot(-Lm, normalize(cross(I.v, I.u))), 0.0) / dot(u, u); let nl = saturate((dot(normalize(mix(N, n0, 0.6)), Lm) + SARMA) / (1.0 + SARMA)); /* tüy yüzeyin üstünde durur, ışığı biraz arkadan da alır */ let ne = max(dot(normalize(mix(N, n0, 0.5)), V), 0.12); let us = smoothstep(0.3, 0.8, N.y); r += YALA * omz * I.L * E * v.V[2] * nl * nl * (1.0 - ne) * (1.0 - exp(-TUYK / ne)) * smoothstep(0.1, -0.4, dot(Lm, V)) * us * select(1.0, 0.5, yaka) * mix(1.0, 0.3, su) * mix(0.6, 1.0, olu) * mix(vec3f(1.0), rk / max(rk.g, 1e-4), 0.4); }
  r *= kir;
  /* astar: yakanın içini boynun kendisi aydınlatır: ışığın o yandaki boyun derisine düşeni, ten renginde bir kez seker, derine indikçe söner. Yoksa boyunla kumaş arası delik gibi simsiyah kalıyordu. */
  if (v.u.z > 0.5) { let nb = normalize(0.5 * normalize(vec3f(v.p.x, 0.0, v.p.z + 0.02)) + vec3f(0.0, 0.2, 0.8)); /* boynun önü ağır basar */ var Eb = vec3f(0.0); var E0 = vec3f(0.0); for (var l = 0u; l < 3u; l++) { let I = S.isik[l]; Eb += I.L * 0.86 * aydinlik(I, v.p, nb); let u = I.m - v.p; E0 += I.L * I.alan * max(dot(normalize(cross(I.v, I.u)), -normalize(u)), 0.0) / dot(u, u); }
    /* E0: ışığa bakan yüzeye düşen; boyunla yaka arasında birkaç kez seken ışık her yandan gelir. Yalnız tek sekme varken iç yüz L* 0,3–0,9 kalıyordu (dışı 5,6): delik gibi. */ let ast = saturate(v.u.z - 1.0); r = mix(r, 0.25 * r, ast) + A0 / PI * vec3f(1.0, 0.76, 0.66) * (Eb * mix(0.35, mix(1.8, 0.6, smoothstep(0.7, 2.6, v.u.y)), ast) + 0.28 * E0); }
  if (S.goster.x > 0.5 && S.goster.x < 8.5) { let gk = u32(S.goster.x); if (gk == 3u) { r = A0; } else if (gk == 4u) { r = n0 * 0.5 + 0.5; } else if (gk == 5u) { r = v.V.xyz; } else if (gk == 6u) { r = v.E; } else if (gk == 8u) { let q = vec2i(floor(t0 / 10.0)); r = vec3f(0.15 + 0.4 * f32((q.x + q.y) & 1)) * select(vec3f(1.0, 0.8, 0.6), vec3f(0.6, 0.8, 1.0), yaka); } else if (gk == 9u) { r = vec3f(ac); } }
  if (any((bitcast<vec3u>(r) & vec3u(0x7f800000u)) == vec3u(0x7f800000u))) { r = 0.3 * rk; } // emniyet: tek bir tanımsız piksel parlama süzgecinde bütün bloğu karartır
  let son = smoothstep(-0.53, -0.45, v.p.y); r = mix(fonu(S.goz, normalize(v.p - S.goz)), r, son); // alt uç stüdyonun karanlığına karışır
  return Cik(vec4f(r, 1.0), (v.s.xy / v.s.w - v.o.xy / v.o.w) * vec2f(0.5, -0.5) + (S.titre - S.titreOnce) / S.ekran);
}
