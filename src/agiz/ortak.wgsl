// AĞIZ KAYDI: ekran kartında her karede `hazir.wgsl` doldurur, `agiz.wgsl` okur. Yerler dünya (m); ağ mm, baş uzayı.
struct AgizVeri {
  /** ağ (mm) → dünya (m): kafatası, çene; önceki kare */ ust: mat4x4f, alt: mat4x4f, ustO: mat4x4f, altO: mat4x4f,
  /** açıklık: orta + alan (m²) */ C: vec4f, /** sağ–sol ekseni + yarım en (m) */ X: vec4f, /** + aralıkta üst dizinin kayması, mm (alt dizininki `cev.w`) */ Y: vec4f, /** dışa yön + en büyük aralık (m) */ Z: vec4f,
  /** açıklığa düşen ışık (W/m², gölgeli) + çene açısı (rad), dışarının dağınık ışığı */ gir: vec4f, cev: vec4f,
  /** 32 dilim: üst dudağın alt kenarı y, z; alt dudağın üst kenarı y, z (açıklık uzayı, m) */ kes: array<vec4f, 32>,
}
/** Çene açıldıkça (s: açının sinüsü × serbestlik) dil yayılır, öne ve yukarı dolar. e: [yanda −1…1, kökten uca, sırt 1 / alt 0] → en çarpanı, yukarı mm, öne mm. */
fn dilDolu(e: vec3f, s: f32) -> vec3f { let t = e.y; let k = smoothstep(0.01, 0.08, s) * smoothstep(0.28, 0.60, t) * (1.0 - 0.25 * smoothstep(0.90, 1.0, t)); let p = smoothstep(0.25, 0.62, t) * (1.0 - 0.82 * smoothstep(0.66, 0.98, t)); let x = abs(e.x); return vec3f(1.0 + 0.36 * k, smoothstep(0.0, 0.10, s) * p * 9.5 * mix(0.30, 1.0 - 0.52 * x * x * x, e.z), smoothstep(0.0, 0.22, s) * 3.0 * smoothstep(0.35, 0.75, t) * (1.0 - 0.8 * x * x)); }
fn dilYer(q: vec3f, e: vec3f, s: f32) -> vec4f { let d = dilDolu(e, s); return vec4f(q.x * mix(1.0, d.x, smoothstep(-56.0, -51.0, q.y + d.y)) /* yalnız azıların üstünde yayılır */, q.y + d.y, q.z + d.z, 1.0); }
fn dilKes(x: f32) -> vec4f { let k = clamp((x / agV.X.w * 0.5 + 0.5) * 32.0 - 0.5, 0.0, 31.0); let i = u32(k); return mix(agV.kes[i], agV.kes[min(i + 1u, 31u)], fract(k)); }
struct AgizSabit { /** tohum, sarılık, taş, dentin çizgisi mm */ a: vec4f, /** pas, kızarıklık, çatlak, yaş 0–1 */ b: vec4f, /** eşik m, dolgu var mı, ıslak 0–1, dilin dolma payı (çıkarken, esnerken 0) */ c: vec4f }
/** Ağzın içi yalnız dudak aralığından görünür: gözden bakınca aralığın 7–11 mm dışına düşen köşe derinlikte geriye itilir, inceltilmiş bir çene ya da boyun derisinin önüne geçemez (8 yaşta çene altındaki kara üçgenler). Kayma ışının yerine bağlı: aynı pikseldeki iç yüzeylerin sırası bozulmaz. */
fn geride(c: vec4f, P: vec3f) -> vec4f {
  let g = S.goz - agV.C.xyz; let d = P - S.goz; let dz = dot(d, agV.Z.xyz); if (dz > -0.15 * length(d)) { return c; } /* tam yandan: açıklığın düzlemi kenarından görünür */
  let q = g - d * (dot(g, agV.Z.xyz) / dz); let x = dot(q, agV.X.xyz); let y = dot(q, agV.Y.xyz); let dy = dot(d, agV.Y.xyz) / dz; let k = agV.kes[u32(clamp((x / agV.X.w * 0.5 + 0.5) * 32.0, 0.0, 31.0))];
  let m = max(abs(x) - agV.X.w, max(y + dy * k.y - k.x, k.z - y - dy * k.w)); /* her dudak kendi derinliğinde: geniş açıkta alt dudak 15 mm geride */ return vec4f(c.xy, c.z * (1.0 - 0.30 * smoothstep(0.007, 0.011, m)), c.w);
}
