// Sırt, 2: maskeli pikselin derinliği sıfırlanır (sonsuz), rengi ağız karanlığı olur; gerçek ağız bunun üstüne çizilir.
struct Kose { p: vec3f, _a: f32, n: vec3f, _b: f32, tu: vec3f, _c: f32, tv: vec3f, _d: f32 }
@bag var<storage, read> kose: array<Kose>;
struct SilV { @builtin(position) y: vec4f, @location(0) p: vec3f }
@vertex fn sirtVs(@builtin(vertex_index) i: u32) -> SilV { return SilV(S.vp * vec4f(kose[i].p, 1.0), kose[i].p); }
@bag var<storage, read> agV: AgizVeri; @bag var<uniform> agS: AgizSabit;
@bag var agMas: texture_2d<f32>;
struct Sil { @builtin(frag_depth) z: f32, @location(0) renk: vec4f, @location(1) har: vec2f }
@fragment fn silFs(v: SilV) -> Sil { if (textureLoad(agMas, vec2i(v.y.xy), 0).r < 0.5) { discard; } var P = v.p; var k = 1.0; if (agY.b.x + agY.b.y > 0.0) { /* sırt çok geride: bakış iç yüzün bittiği derinliğe (16 mm) taşınır, orada boya hangi rengi veriyorsa aynısı */ let V = normalize(S.goz - P); P += V * ((-0.016 - dot(P - agV.C.xyz, agV.Z.xyz)) / max(dot(V, agV.Z.xyz), 0.25)); k = koseKis(abs(dot(P - agV.C.xyz, agV.X.xyz)) / agV.X.w, false, false); P = mix(v.p, P - 0.02 * agV.Z.xyz, agY.b.x + agY.b.y); } return Sil(0.0, vec4f(derinP(P) * k, 1.0), vec2f(0.0)); }
