/** DIŞ YANAK (24; 58'de yalnız kulağa yakını, küçük payla): elmacıktan kulağa ve çene kenarına uzanan deri portre uzaklığında yumuşaktı (0,35–0,7 mm bandı hedefin yarısı, parlak tane hiç yok).
 * Doku yüzeyin milimetresinde kurulur (UV burada 0,85–1,25 kat; DYO ile düzelir): koyu gözenek, iri gözenek, öbekli soluk tane. Tane ışığın yansıması gibi NÖTRDÜR: melanin ve kanı da kısar (yalnız açıklık artınca "altın sim" gibi duruyordu).
 * 90'da hiç çalışmaz; 8'in dokusu ayrı (dyCocuk). Ölçü: bant, çarpıklık, basıklık, tanenin rengi. */
const DYO = vec2f(1.10, 0.92); const DYACI = 1.082 /* gerilme çizgisi: kulak önünden çeneye */; /** hücre boyu, yarıçap, uzama, güç: gözenek · iri gözenek · tane */ const DYG = vec4f(0.74, 0.41, 0.50, 0.50); const DYI = vec4f(1.55, 0.80, 0.35, 0.24); const DYT = vec4f(0.70, 0.42, 0.25, 0.62); const DYORT = vec3f(0.075, 0.030, 0.076) /* üçünün ortalaması (güçle çarpılmış): çıkarılır, yanağın tonu değişmez */; const DY58 = 0.8; const DYSAK = 0.5;
/** x: lekenin gücü, yz: eğimi (1/mm) */
fn dyHucre(p: vec2f, H: vec4f, t: u32) -> vec3f {
  let y = f32(t & 7u) * 0.37 + 0.45; let R = mat2x2f(cos(y), sin(y), -sin(y), cos(y)); /* kafes her katmanda başka yöne döner: düzeni seçilmez */ let q = (p * R) / H.x - 0.5; let i = vec2i(floor(q)); var o = vec3f(0.0);
  for (var n = 0; n < 4; n++) { let h = i + vec2i(n & 1, n >> 1u); let k = kar(h, t); let m = kar(h, t + 7u); let d = R * (q - vec2f(h) - 0.46 * (k.xy - 0.5)) * H.x; let a = DYACI + (m.x - 0.5) * 1.4; let c = cos(a); let s = sin(a);
    let r = vec2f(H.y * (1.0 + H.z * m.y * m.y), H.y); let e = vec2f(d.x * c + d.y * s, d.y * c - d.x * s) / r; let g = max(0.0, 1.0 - dot(e, e)); let w = k.z * sqrt(k.z); let b = e / r; o += w * vec3f(g * g, -4.0 * g * vec2f(b.x * c - b.y * s, b.x * s + b.y * c)); }
  return o * H.w;
}
fn dyDeri(d: Deri, uv: vec2f, fp: f32, fpu: f32, /** 1: dudak değil */ dud: f32) -> Deri {
  let k = dA.agr.y + DY58 * dA.agr.z; if (k <= 0.0) { return d; } let q = kiYer(uv); if (q.x < select(250.0, 200.0, dA.agr.y > 0.0) || q.x > 326.0 || q.y < 150.0 || q.y > 276.0) { return d; }
  let u0 = (250.0 * dA.agr.y + 264.0 * dA.agr.z) / (dA.agr.y + dA.agr.z); let dis = k * smoothstep(u0, u0 + 22.0 + 20.0 * dA.agr.y, q.x) * smoothstep(326.0, 316.0, q.x) * smoothstep(150.0, 166.0, q.y) * smoothstep(276.0, 262.0, q.y) * mix(1.0, mix(0.4, 1.0, smoothstep(178.0, 208.0, q.y)), dA.agr.y) /* 24'ün çene kenarında gücü sık kıl taşıyor */;
  /* 24'ün sakallı alt yanağı ve çenesi: kılların ARASINDAKİ deri dümdüzdü (0,81; hedef 1,21–1,34), sakal deriye basılmış nokta gibi duruyordu. Dudak ve bıyık dışarıda. */ let alt = DYSAK * dA.agr.y * smoothstep(150.0, 158.0, q.y) * smoothstep(218.0, 205.0, q.y) * max(smoothstep(230.0, 242.0, q.x), smoothstep(196.0, 188.0, q.y) /* bıyık dışarıda; dudağı dud ayırır */) * smoothstep(326.0, 316.0, q.x) * dud;
  let w = max(dis, alt) * mix(0.35, 1.0, smoothstep(0.10, 0.24, fp)) /* yakında kubbe hücreleri var */ * smoothstep(1.1, 0.6, fp) * smoothstep(3.0, 1.6, fpu); if (w < 0.004) { return d; }
  let sag = uv.x > 0.5; let t = dA.tohum ^ select(907u, 971u, sag); let p = q * DYO; let g = dyHucre(p, DYG, t) + dyHucre(p + 31.7, DYI, t + 2u); let a = dyHucre(p, DYT, t + 4u) * clamp(0.75 + 1.1 * gur(p / 3.1, t + 11u).x, 0.15, 1.6);
  let ko = w * (g.x - DYORT.x - DYORT.y); let ak = w * (a.x - DYORT.z); var o = d; o.oyuk *= exp(0.48 * ak - 0.66 * ko); o.melanin *= exp(0.40 * ko - 0.84 * ak); o.kan *= exp(0.45 * ko - 0.28 * ak); o.parlak *= exp(0.8 * (ak - ko)); let e = w * (0.006 * a.yz - 0.010 * g.yz); o.egim += select(vec2f(-e.x, e.y), e, sag); return o;
}
/** 8'İN İNCE DOKUSU: düz ama bulanık değil. Hedefte yalnız en ince bant (0,5 mm: 0,51–0,78) ve yanağın arkasında 1 mm eksikti (ölçek 0,324 mm / piksel): iki yöne yatan yumuşak örgü (kumaş gibi, 0,5 × 1,2 mm) ve yanağın arkasında kısa, soluk ayva tüyü telleri.
 * Yaşlandırma yok: koyu gözenek, çizgi, leke eklenmez; dağılımı simetrik. mm ölçeği 8'in kendi ağından: yanakta v 0,72, alında ve çenede 1,0. */
const DYK = vec4f(0.070 /* örgü */, 0.105 /* ince tane */, 0.78 /* tel */, 0.145 /* telin ortalaması */); const DYKEN = vec4f(0.42, 1.05, 0.38, 0.95);
fn dyMm8(q: vec2f) -> vec2f { return vec2f(1.08 * q.x, q.y - 0.28 * (clamp(q.y, 197.0, 282.0) - 197.0)); }
fn dyDon(p: vec2f, a: f32) -> vec2f { let c = cos(a); let s = sin(a); return vec2f(c * p.x + s * p.y, c * p.y - s * p.x); }
/** ayva tüyü: 2–3 mm uzun, 0,3 mm ince, hafif dalgalı soluk teller; öne ve aşağı yatar. Kafes değil uzatılmış gürültü: satır satır dizilmez. */
fn dyTel(p: vec2f, t: u32) -> f32 {
  let g = gur(p / 4.3, t); let y = p + 0.9 * vec2f(g.x, 0.45 * g.y); let a = gur(dyDon(y, -0.66) / vec2f(2.2, 0.28), t + 2u).x; let b = gur(dyDon(y, -0.86) / vec2f(1.6, 0.24) + 5.7, t + 3u).x; let c = max(a, b); return max(c, 0.0) * (0.95 + 0.35 * g.z * 0.45);
}
fn dyCocuk(d: Deri, uv: vec2f, fp: f32, fpu: f32, dud: f32, goz: f32) -> Deri {
  if (dA.agr.x <= 0.0) { return d; } let q = kiYer(uv); if (q.x > 326.0 || q.y < 146.0 || q.y > 342.0) { return d; }
  let w = dA.agr.x * dud * goz * smoothstep(326.0, 314.0, q.x) * smoothstep(146.0, 160.0, q.y) * smoothstep(342.0, 330.0, q.y) * smoothstep(1.1, 0.6, fp) * smoothstep(3.0, 1.6, fpu) * mix(0.45, 1.0, smoothstep(0.10, 0.24, fp)) /* yakında kubbe hücreleri var */; if (w < 0.004) { return d; }
  let t = dA.tohum ^ select(1201u, 1277u, uv.x > 0.5); let p = dyMm8(q); let a = gur(dyDon(p, 0.62) / DYKEN.yx, t).x + gur(dyDon(p, -0.75) / DYKEN.wz, t + 1u).x; let n = gur(p / 0.40, t + 2u).x;
  let ark = smoothstep(252.0, 276.0, q.x); let alt = smoothstep(205.0, 190.0, q.y); let tel = ark * smoothstep(182.0, 200.0, q.y) * (dyTel(p, t + 3u) - DYK.w);
  let x = w * ((1.0 + 0.25 * alt) * (1.0 + 0.6 * ark) * (DYK.x * a + DYK.y * n) + DYK.z * tel); var o = d; o.oyuk *= exp(0.55 * x); o.melanin *= exp(-0.60 * x); o.kan *= exp(-0.35 * x); o.parlak *= exp(0.9 * x); return o;
}
