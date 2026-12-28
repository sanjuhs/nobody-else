// GÖZ ÇEVRESİ (cevre.ts): harita.wgsl'in ardına eklenir, onun kümesini ve işlevlerini kullanır. Bölgede kırışık, tümsek ve ölçülmüş atomların yerini hedefin yakınından çözülmüş çizgiler alır.
// İki yere yazılır: ortak kabartı katmanı (0,2 mm; uzak ve öteki okuyanlar) ve bölgenin kendi ince katmanı (iki göz üst üste, 0,03 × 0,05 mm; deri.wgsl `cevreYer`).
@group(0) @binding(20) var KH: texture_2d<f32>; // ortak kabartı katmanı
@group(0) @binding(21) var<storage, read> CI: array<vec4f>; // göz × 16 × 12: hücrenin gücü (mm), yönü × uzaması (cos 2θ, sin 2θ), parıltı (0–1); 2 kutu; göz × 48 × 32: gerçek yer (mm), hücre boyu (mm); 384 (cevreCiz); göz × 48 × 32: kapak payı
fn cevreIzg(uv: vec2f, i: u32) -> vec4f { let k = CI[384u + i]; let p = clamp((uv - k.xy) / k.zw * vec2f(16.0, 12.0) - 0.5, vec2f(0.0), vec2f(14.999, 10.999)); let c = vec2u(p); let f = p - vec2f(c); let o = 192u * i + 16u * c.y + c.x; return mix(mix(CI[o], CI[o + 1u], f.x), mix(CI[o + 16u], CI[o + 17u], f.x), f.y); }
fn cevreYer(uv: vec2f, i: u32) -> vec4f { let k = CI[384u + i]; let p = (uv - k.xy) / k.zw * vec2f(48.0, 32.0) - 0.5; let c = vec2u(clamp(p, vec2f(0.0), vec2f(46.0, 30.0))); let f = p - vec2f(c); /* kutunun dışına doğrusal uzar */ let o = 386u + 1536u * i + 48u * c.y + c.x; return mix(mix(CI[o], CI[o + 1u], f.x), mix(CI[o + 48u], CI[o + 49u], f.x), f.y); }
/// x: çiziğin gücü (0–1,5); yz: zeminin boyası (ln melanin, ln kan): 16 × 12 göz, yer ızgarasının ardında.
fn cevreCiz(uv: vec2f, i: u32) -> vec3f { let k = CI[384u + i]; let p = clamp((uv - k.xy) / k.zw * vec2f(16.0, 12.0) - 0.5, vec2f(0.0), vec2f(14.999, 10.999)); let c = vec2u(p); let f = p - vec2f(c); let o = 3458u + 192u * i + 16u * c.y + c.x; return mix(mix(CI[o].xyz, CI[o + 1u].xyz, f.x), mix(CI[o + 16u].xyz, CI[o + 17u].xyz, f.x), f.y); }
/// PLAKA: düzce tepeli, birbirine değen çokgenler; aralarında V dip. Gerçek yerde (mm) kurulur: UV'nin gerildiği yerde uzamaz, bulanmaz. e: uzama yönü. Kenarda iki komşu aynı yükseklikte (basamak yok). Her plakanın kendi eğimi var (eg): kimi bütünüyle parlar, kimi hiç; ışıltı kırık kırık. p: büyüdükçe tepe düzleşir, dip keskinleşir.
fn cakil(X: vec3f, e: vec3f, uz: f32, s: f32, p: f32, eg: f32, t: u32) -> f32 {
  let x = X / s; let i = vec3i(floor(x)); let f = x - floor(x); let kd = pow(uz, 0.3333); let ku = kd / uz; var d1 = 99.0; var d2 = 99.0; var d3 = 99.0; var h1 = vec2i(0); var r1 = vec3f(0.0);
  for (var n = 0; n < 27; n++) { let c = vec3i(n % 3, n / 3 % 3, n / 9) - 1; let j = i + c; let h = vec2i(j.x + 101 * j.z, j.y - 57 * j.z); let v = vec3f(c) + 0.1 + 0.8 * kar(h, t).xyz - f; let q = kd * v + (ku - kd) * dot(v, e) * e; let l = dot(q, q); if (l < d1) { d3 = d2; d2 = d1; d1 = l; h1 = h; r1 = q; } else if (l < d2) { d3 = d2; d2 = l; } else if (l < d3) { d3 = l; } }
  let b0 = 1.0 - pow(d1 / max(d2, 1e-6), p); let b = b0 * b0 * (1.0 + CE.y) / (b0 + CE.y); /* dibi yuvarlak vadi: V dip, pul pul keskin çizgi gibi duruyordu */ return 1.18 * b * ((0.70 + 0.60 * kar(h1, t ^ 6u).x) * (0.86 + 0.5 * gur3(X / (1.7 * s), t ^ 5u)) + eg * dot(r1, 2.0 * kar(h1, t ^ 8u) - 1.0)) - 0.35 - 0.12 * p - CE.x * exp((d1 - d3) / 0.10) /* üç hücrenin buluştuğu köşe: koyu, kızıl çukur */;
}
/// ÇİZİK: tümseklerin üstünü kesen kıl gibi oluklar (σ ~0,04 mm, ~0,2 mm arayla). Deri ~1 mm'lik yamalara bölünür; her yamanın kendi yönü (kıvrım yönünden ±15–60°) ve aralığı var, komşu yama sönerek biner: baklavalar yer yer çıkar, yön yerden yere döner. Parıltıyı noktalara bölen budur. 0…1, oluk +.
fn cizik(X: vec3f, e: vec3f, b: vec3f, s: f32, ar0: f32, t: u32) -> f32 {
  let i = vec3i(floor(X / s)); var top = 0.0; var pay = 1e-4;
  for (var n = 0; n < 27; n++) {
    let j = i + vec3i(n % 3, n / 3 % 3, n / 9) - 1; let h = vec2i(j.x + 101 * j.z, j.y - 57 * j.z); let d = X - s * (vec3f(j) + 0.1 + 0.8 * kar(h, t).xyz); let q = dot(d, d) / (1.44 * s * s); if (q >= 1.0) { continue; } let w = (1.0 - q) * (1.0 - q);
    let r = kar(h, t ^ 77u); let a = select(-1.0, 1.0, r.x > 0.5) * mix(CA.w, CD.z, r.y); let ar = ar0 * (0.7 + 0.9 * r.z); let u1 = dot(d, cos(a) * b + sin(a) * e) / ar; let k = floor(u1); let c = kar(vec2i(i32(k), h.x + 13 * h.y), t ^ 99u); let m = (u1 - k - 0.5 - 0.8 * (c.x - 0.5)) * ar; let g = CB.z * (0.7 + 0.8 * c.z * c.z); let boyu = dot(d, cos(a) * e - sin(a) * b); let kop = smoothstep(-0.75, 0.35, sin(boyu * (4.5 + 5.0 * c.z) + 6.283 * c.x * 7.0)); /* çizik kopuk kopuk */ top += w * c.y * c.y * 1.5 * kop * exp(-0.5 * m * m / (g * g)); pay += w;
  }
  return top / pay;
}
const CE = vec4f(0.8, 0.45, 0.75, 1.30); /* köşe çukurunun derinliği; vadinin yuvarlaklığı; iki plaka boyu (mm) */
/// Uzun kıvrımların arasını dolduran doku (mm, ortalaması ~0): plaka + çizik; ikisinin gücü göz göz ayrı ölçülü, yönü ve boyu da hedeften.
const CA = vec4f(1.40, 0.42, 1.0, 0.25); /* plakanın boyu (× ölçülen boy), küçük plakanın boyu (mm), plakanın gücü, çiziğin en küçük açısı */ const CB = vec4f(0.35, 0.070, 0.040, 0.22); /* küçük plakanın gücü, çiziğin derinliği (mm), σ'sı (mm), aralığı (mm) */ const CC = vec4f(0.8, 0.60, 1.30, 1.5); /* çizik yamasının boyu (mm); yama yama güç: en az, en çok; tepenin düzlüğü */ const CD = vec4f(1.6, 0.0, 0.85, 0.0); /* plakanın eğimi; çiziğin en büyük açısı (z); y, w > 0: iki güç tablodan değil sabit (ölçü karesi) */
/// KAPAK DERİSİ: göz kapağının kendi dokusu her yerde aynı (önceden: iç üçte bir iri, camsı plakaydı; ortası birden dikey kıvrımdı). Hücre boyu tablodan değil, gerçek mm'den: ~0,3 mm'lik, kapak boyunca yatık hücreler; aralarında kopuk yatay kırışıklar ve onları kesen seyrek dikey çizikler.
const CKA = vec4f(0.33, 1.5, 0.038, 1.3); /* hücrenin boyu (mm), kapak boyunca uzaması, gücü (mm), eğimi */ const CKB = vec4f(0.036, 0.40, 0.024, 0.50); /* yatay kırışık: derinlik, aralık; dikey çizik: derinlik, aralık (mm) */
const CKC = 0.75; /* ölçülmüş çizgilerin kapakta kalkan payı */
fn cevreKapak(uv: vec2f, i: u32) -> f32 { let k = CI[384u + i]; let p = (uv - k.xy) / k.zw * vec2f(48.0, 32.0) - 0.5; let c = vec2u(clamp(p, vec2f(0.0), vec2f(46.0, 30.0))); let f = clamp(p - vec2f(c), vec2f(0.0), vec2f(1.0)); let o = 3842u + 1536u * i + 48u * c.y + c.x; return mix(mix(CI[o].x, CI[o + 1u].x, f.x), mix(CI[o + 48u].x, CI[o + 49u].x, f.x), f.y); }
/// Kapak boyunca süren ince kırışık: yatık oluklar, 2–5 mm'de kopar, aralığı yer yer sıkışır. e: kapak boyu, b: ona dik. 0…1, oluk +.
fn kapakKir(X: vec3f, e: vec3f, b: vec3f, ar: f32, t: u32) -> f32 {
  let x = dot(X, e); let y = dot(X, b) + 0.22 * gur(vec2f(x / 3.1, dot(X, b) / 2.3), t).x + 0.06 * gur(vec2f(x / 0.7, dot(X, b) / 0.6), t ^ 1u).x; let k0 = floor(y / ar); var o = 0.0;
  for (var n = -1; n < 2; n++) { let k = k0 + f32(n); let r = kar(vec2i(i32(k), 7), t ^ 2u); let m = y - (k + 0.5 + 0.6 * (r.x - 0.5)) * ar; let g = 0.045 + 0.030 * r.y; o = max(o, (0.35 + 0.65 * r.z) * smoothstep(-0.28, 0.30, gur(vec2f(x / 1.5 + 31.0 * r.x, k * 0.83), t ^ 3u).x) * exp(-0.5 * m * m / (g * g))); }
  return o;
}
/// X, Y: sapmış gerçek yer (mm). Ortalaması ~0, mm.
fn kapakInce(X: vec3f, Y: vec3f, e: vec3f, b: vec3f, t: u32) -> f32 {
  let ym = 0.45 + 1.0 * smoothstep(-0.35, 0.35, gur3(X / 1.3, t ^ 21u)); let bo = smoothstep(-0.30, 0.30, gur3(X / 2.7, t ^ 31u)); /* hücre yer yer ince, yer yer iri: tek ölçek yılan derisi gibi duruyordu */ return ym * CKA.z * mix(0.85 * cakil(X, e, CKA.y, 0.80 * CKA.x, 0.8, CKA.w, t ^ 201u), 1.10 * cakil(X, e, CKA.y, 1.25 * CKA.x, 0.8, CKA.w, t ^ 207u), bo) + 0.055 * gur3((X + 0.35 * dot(X, b) * b) / 0.95, t ^ 22u) /* ~1 mm'lik yumuşak kabarık: parıltı öbek öbek toplanır */ - CKB.x * (kapakKir(Y, e, b, CKB.y, t ^ 211u) - 0.15) - CKB.z * (kapakKir(Y, b, e, CKB.w, t ^ 223u) - 0.12);
}
/// KAPAK KAROSU (derinin son katmanı): hareketli kapağın derisi gerçek milimetrede, düz. Dört şerit (göz × üst / alt): x −20,48…20,48 mm kapak boyunca, y −1,5…11,3 mm kenardan. Yeri her karede kapaktan ölçülür (cizici/yama.wgsl): kapak açılıp kapanırken hücre uzamaz, katın içine girer.
@fragment fn kapakH(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let p = q.xy * u.c / u.k3 / boy(); let k = floor(p.y * 4.0); let P = vec2f(p.x * 40.96 - 20.48, fract(p.y * 4.0) * 12.8 - 1.5); let t = u.tohum ^ (u32(k) * 977u); let e = vec3f(1.0, 0.0, 0.0); let b = vec3f(0.0, 1.0, 0.0);
  let W = vec3f(P + 0.07 * vec2f(gur(P / 0.8, t ^ 23u).x, gur(P / 0.8, t ^ 24u).x), 5.0 + 0.05 * P.y); let Y = vec3f(P + 0.07 * vec2f(gur(P / 0.55, t ^ 13u).x, gur(P / 0.55, t ^ 14u).x), 5.0); return vec4f(kapakInce(W, Y, e, b, t), 0.0, 0.0, 1.0);
}
fn cevreInce(uv: vec2f) -> f32 {
  let i = u32(uv.x > 0.4965); let kp = cevreKapak(uv, i); let g = cevreIzg(uv, i); let gu = select(vec2f(g.x, cevreCiz(uv, i).x), CD.yw, CD.y + CD.w > 0.0); if (gu.x + gu.y + kp < 1e-4) { return 0.0; } let P = cevreYer(uv, i); let y = 0.003 * yonu(g.yz); let dy = vec2f(-y.y, y.x); let e = normalize(cevreYer(uv + y, i).xyz - cevreYer(uv - y, i).xyz + vec3f(1e-4, 0.0, 0.0)); let e2 = cevreYer(uv + dy, i).xyz - cevreYer(uv - dy, i).xyz; let b = normalize(e2 - dot(e2, e) * e + vec3f(0.0, 1e-4, 0.0)); let uz = clamp(length(g.yz), 1.0, 2.3); let kaba = 1.0 - smoothstep(1.35, 2.1, max(length(cevreYer(uv + y, i).xyz - cevreYer(uv - y, i).xyz), length(e2)) / 2.4); /* UV gerildikçe teksel irileşir: ince çizik basamak basamak, tel tel çıkıyordu */ let s = CA.x * P.w; let t = u.tohum;
  let X = P.xyz + 0.16 * vec3f(gur(P.yz / 1.1, t ^ 3u).x, gur(P.xz / 1.1, t ^ 4u).x, gur(P.xy / 1.1, t ^ 7u).x); let ym = mix(CC.y, CC.z, smoothstep(-0.32, 0.32, gur3(P.xyz / 2.4, t ^ 9u))); /* yama yama: her yerde aynı tane sürüngen derisi gibi duruyordu */
  let Y = P.xyz + 0.07 * vec3f(gur(P.yz / 0.55, t ^ 13u).x, gur(P.xz / 0.55, t ^ 14u).x, gur(P.xy / 0.55, t ^ 17u).x);
  var ka = 0.0; if (kp > 0.004) { let eu = 0.003 * CVE[i]; let ek = normalize(cevreYer(uv + eu, i).xyz - cevreYer(uv - eu, i).xyz + vec3f(1e-4, 0.0, 0.0)); let ev = vec2f(-eu.y, eu.x); let e3 = cevreYer(uv + ev, i).xyz - cevreYer(uv - ev, i).xyz; let bk = normalize(e3 - dot(e3, ek) * ek + vec3f(0.0, 1e-4, 0.0)); let W = P.xyz + 0.07 * vec3f(gur(P.yz / 0.8, t ^ 23u).x, gur(P.xz / 0.8, t ^ 24u).x, gur(P.xy / 0.8, t ^ 27u).x); ka = kaba * kapakInce(W, Y, ek, bk, t); } if (kp > 0.996) { return ka; }
  return kp * ka + (1.0 - kp) * (gu.x * ym * (s / 0.9) * CA.z * (mix(cakil(X, e, uz, CE.z, CC.w, CD.x, t ^ 251u), cakil(X, e, uz, CE.w, CC.w, CD.x, t ^ 250u), smoothstep(CE.z, CE.w, s)) /* iki sabit boy karışır: ızgara yerden yere değişen boya bölününce mutlak konum kayıyor, hücreler dikine sıkışıyordu */ + kaba * CB.x * cakil(X, e, uz, CA.y, CC.w, CD.x, t ^ 252u)) - CB.y * kaba * gu.y * (cizik(Y, e, b, CC.x, CB.w, t ^ 253u) - 0.12));
}
/// Kabaran çizgi yastık gibi yayvan, çukur olduğu gibi: tek tek ip gibi durmasın.
fn cevreYay(h: f32) -> f32 { return h / (1.0 + max(h, 0.0) / 0.08); }
@fragment fn cevreH(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let x = q.xy * u.c / u.k3; let uv = x / boy(); let w = cevrePay(uv); if (w <= 0.0) { discard; } return vec4f(cevreYay(textureLoad(K, vec2i(q.xy), 0).x) * (1.0 - CKC * cevreKapak(uv, u32(uv.x > 0.4965))) + cevreInce(uv), 0.0, 0.0, w);
}
@vertex fn cvdort(@builtin(vertex_index) v: u32, @builtin(instance_index) e: u32) -> Atk {
  let a = at[e]; let k = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0), vec2f(-1.0, 1.0))[v]; let d = a.y.zw; let se = sqrt(a.s.x * a.s.x + 0.00015); let x = cevreKat((a.y.xy + k.x * a.s.y * d + k.y * 6.0 * se * vec2f(-d.y, d.x)) / boy(), u32(a.y.x / boy() > 0.4965)); return Atk(vec4f(x.x * 2.0 - 1.0, 1.0 - 2.0 * x.y, 0.0, 1.0), vec2f(k.x, 6.0 * k.y), a.s.zw * a.s.x / se);
}
@fragment fn cevreT(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let p = q.xy / vec2f(textureDimensions(K)); let i = u32(p.y > 0.5); let uv = CVK[i] + CVB * vec2f(p.x, 2.0 * p.y - f32(i)); return vec4f(mix(textureSampleLevel(KH, orn, uv, 0.0).x, cevreYay(textureLoad(K, vec2i(q.xy), 0).x) * (1.0 - CKC * cevreKapak(uv, i)), cevrePay(uv)) + cevreInce(uv) * cevreDis(uv), 0.0, 0.0, 1.0);
}
/// Renk çarpımla biner (deri.ts 'carp': 2 · kaynak · hedef). Krep dibinin koyuluğu burada değil, okunurken (deri.wgsl): ince katman kadar keskin.
@fragment fn cevreR(@builtin(position) q: vec4f) -> @location(0) vec4f {
  let uv = q.xy * u.c / u.k3 / boy(); let w = cevrePay(uv); if (w <= 0.0) { discard; } return vec4f(0.5 * exp(0.5 * w * (max(textureLoad(K, vec2i(q.xy), 0).xy, vec2f(-0.80)) + cevreCiz(uv, u32(uv.x > 0.4965)).yz)), 0.5 * mix(1.0, 0.45 + 1.55 * mix(cevreIzg(uv, u32(uv.x > 0.4965)).w, 0.30 + 0.28 * smoothstep(-0.35, 0.35, gur3(cevreYer(uv, u32(uv.x > 0.4965)).xyz / 2.1, 77u)), cevreKapak(uv, u32(uv.x > 0.4965))) /* kapak: ince nem, yer yer mat */ * (1.0 - 0.8 * smoothstep(0.15, 0.60, cevreQ(uv).y)) /* burun yanı önden bakınca sönük, yandan sırılsıklam görünüyordu: orada yağ yok */, w), 0.5);
}
