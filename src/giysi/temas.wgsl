// TEMAS: yakanın tene değdiği yerdeki dar karanlık. Gölge atlası 1 mm'lik kenarı göremez; burada kenar boyunca deriye yatan bir şerit, duvarın kapattığı gök payı kadar karartır (çarpımla).
struct Ince { p: vec3f, islak: f32, n: vec3f, ara: f32 }
@bag var<storage, read> inceO: array<Ince>;
@bag var<storage, read> beden: array<vec4f>;
@bag var<uniform> durus: mat4x4f; @bag var<uniform> gyY: array<vec4f, 3>; // yaşın bedeni (yuzey.wgsl): deri haritası 58'in ölçüsünde; [2].x çocuğun biçim payı
const PAY8 = 0.7; // 8 yaşta temasın payı. 26.12'ye dek 8–18'de sıfırdı: kenardaki deri gölgesiz, çizgi gibi açık kalıyordu
const SX = array<f32, 11>(-7.0, -3.5, -1.5, -0.5, 0.2, 0.8, 1.5, 2.6, 4.5, 8.0, 14.0);
struct Ara { @builtin(position) y: vec4f, @location(0) xh: vec2f, @location(1) @interpolate(flat) pay: f32 }
fn yokla(q: vec3f) -> vec4f { let p = q - MB; let r = length(p); let x = (atan2(p.x, p.z) / 6.2831853 + 0.5) * f32(NP) - 0.5; let y = clamp(acos(clamp(p.y / r, -1.0, 1.0)) / 3.14159265 * f32(NT) - 0.5, 0.0, f32(NT) - 1.001); let i = i32(floor(x)); let j = i32(floor(y)); let a = x - floor(x); let b = y - floor(y); let i0 = (i + NP) % NP; let i1 = (i + 1) % NP; let h = mix(mix(beden[j * NP + i0], beden[j * NP + i1], a), mix(beden[(j + 1) * NP + i0], beden[(j + 1) * NP + i1], a), b); let n = normalize(h.yzw); return vec4f((r - h.x) * dot(n, p) / r, n); }
/** Satırlar (yuzey.ts satirlar): 4, 5 iç yüz (5 = kenar), 11 dış yüzün kenarı. */
@vertex fn vs(@builtin(vertex_index) vi: u32, @builtin(instance_index) ii: u32) -> Ara {
  var sx = SX; let c = vi / 2u; let x = sx[ii + (vi & 1u)]; let M = mat3x3f(durus[0].xyz, durus[1].xyz, durus[2].xyz); let k = inceO[5u * FS + c]; let p = ((k.p - durus[3].xyz) * M - gyY[1].xyz) / gyY[0].xyz; let yuk = normalize((k.p * M - inceO[4u * FS + c].p * M) / gyY[0].xyz); var q0 = p + 1e-3 * x * yuk; var q = q0; var ara = inceO[11u * FS + c].ara;
  if (gyY[2].x > 0.0) { let y8 = yokla(((inceO[11u * FS + c].p - durus[3].xyz) * M - gyY[1].xyz) / gyY[0].xyz).x; ara = mix(ara, max(y8, 3e-4), saturate(10.0 * gyY[2].x)); } // çocukta kumaşın kendi biçimi var: aralık haritadan (o yaşın bugünkü derisi) yeniden ölçülür
  /* GÖRÜNEN KENAR: şerit yakanın iç kenarından başlıyordu; yaka tenin 2–4 mm önünde durduğu için göz oraya değil ağzın üstünden birkaç mm yukarıya bakar, koyuluk kumaşın arkasında kalıyordu (26.12: kenardan 0,5–3 mm'de ten düz). Göz ışını yaka ağzından geçip tene değdiği yeri bulur, şerit oradan yürür. Işın tene değmeden geçiyorsa (yakanın yanı, arkası) en yakın geçtiği yer alınır: geçiş süreklidir, sütunlar kırılmaz. */
  let g = ((S.goz - durus[3].xyz) * M - gyY[1].xyz) / gyY[0].xyz; var agiz = p; var enU = -1e9; for (var a = 0u; a < 4u; a++) { let r = ((inceO[(6u + 2u * a) * FS + c].p - durus[3].xyz) * M - gyY[1].xyz) / gyY[0].xyz; let ba = normalize(r - g); let u = dot(r - p, normalize(yuk - ba * dot(yuk, ba))); if (u > enU) { enU = u; agiz = r; } }
  let ba = normalize(agiz - g); var de = agiz; var ek = yokla(de); for (var a = 0; a < 9; a++) { let kar = -dot(ba, ek.yzw); de += clamp(ek.x / max(kar, 0.3), -4e-3, 6e-3) * smoothstep(0.0, 0.25, kar) * ba; ek = yokla(de); }
  de -= ek.x * ek.yzw; q = de + 1e-3 * x * normalize(yuk - ek.yzw * dot(yuk, ek.yzw)); q0 = q;
  for (var a = 0; a < 2; a++) { let e = yokla(q); q -= (e.x - 1.5e-4) * e.yzw; } let sapti = !(distance(q, q0) < 1.5 * ara + 6e-3 && abs(yokla(q).x - 1.5e-4) < 1e-3); if (sapti) { q = q0; } /* çenenin altında haritanın süreksiz yerine düşen köşe 2–3 cm fırlıyor, boyunda yarı saydam üçgenler çakıyordu: yerinde kalır, karartmaz */ let P = M * (q * gyY[0].xyz + gyY[1].xyz) + durus[3].xyz; let W = S.vp * vec4f(P, 1.0); let D = S.vp * vec4f(P + 1.5e-3 * normalize(S.goz - P), 1.0);
  return Ara(vec4f(W.xy, D.z / D.w * W.w, W.w), vec2f(select(x, 14.0, sapti), max(0.6, 1e3 * ara)), mix(1.0, PAY8, gyY[2].x));
}
@fragment fn fs(v: Ara) -> @location(0) vec4f { let x = v.xh.x; let h = v.xh.y; let f = 0.5 * (1.0 - x / sqrt(x * x + h * h)) * smoothstep(9.0, 1.0, x) * mix(0.45, 1.0, smoothstep(9.0, 2.2, h)); /* yaka açık duruyorsa gölgenin çoğunu atlas verir */ return vec4f(exp(-GUC * v.pay * f * vec3f(0.85, 1.1, 1.2)), 1.0); }
