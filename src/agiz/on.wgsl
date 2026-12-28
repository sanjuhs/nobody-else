// Derinlik ön geçişi (yalnız ağız ekranda büyükken; hazir.wgsl karar verir): örtülen diş, et, dil boyanmaz. Yer hesabı agiz.wgsl `vs` ile aynı olmalı (@invariant).
@bag var<storage, read> agV: AgizVeri;
@bag var<storage, read> agK: array<vec4f>;
@bag var<uniform> agS: AgizSabit;
/** Dil ağının i. halkasının ortası, dünya. */ fn dilOrta(i: u32) -> vec3f { var t = vec3f(0.0); for (var k = 0u; k < 2u; k++) { let j = 42u * i + 21u * k; let w = agK[4u * j].w; let e = agK[4u * j + 2u]; let p = agK[4u * j].xyz; let q = dilYer(yasYer(p, 3.0, w, e, agK[4u * j + 3u]), e.xyz, dilPay()); t += 0.5 * mix(agV.ust * q, agV.alt * q, w).xyz; } return t; }
struct Yer { @invariant @builtin(position) y: vec4f }
@vertex fn onVs(@builtin(vertex_index) i: u32) -> Yer { let a = agK[4u * i]; let tur = agK[4u * i + 1u].w; var q = vec4f(yasYer(a.xyz, tur, a.w, agK[4u * i + 2u], agK[4u * i + 3u]), 1.0); if (tur == 3.0) { q = dilYer(q.xyz, agK[4u * i + 2u].xyz, dilPay()); } var P = mix(agV.ust * q, agV.alt * q, a.w).xyz; let f0 = agK[4u * i + 3u]; if (tur == 3.0 && f0.w > 0.0) { let s = arrayLength(&agK) / 4u - 1u; P = dilYala(P, vec3f(0.0, 0.0, 1.0), agK[4u * i + 2u], f0.w, acikta(dilOrta(20u)), acikta(dilOrta(58u)), (agK[4u * s].x - 0.5) / 15.0).p; } return Yer(geride(S.vp * vec4f(P, 1.0), P)); }
