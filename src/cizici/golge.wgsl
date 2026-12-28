// Işık görünümlerinden okuma: görünürlük ve deri içi kalınlık.
@bag var atlas: texture_depth_2d;
@bag var ornK: sampler_comparison;
fn izle(g: Gorunum, P: vec3f) -> vec3f { let q = P - g.s; let w = dot(q, g.f); let n = vec2f(dot(q, g.x), dot(q, g.y)) / w; return vec3f(g.karo.xy + g.karo.zw * (vec2f(n.x, -n.y) * 0.5 + 0.5), (w - g.yakin) / g.boy); }
/** Alıcı normal boyunca kayar: 0,3 mm + harita texeli × eğim (yalayan ışıkta kendi üçgenini gölgelemesin). c = N·L. */
fn gorunur(i: u32, P0: vec3f, N: vec3f, c: f32) -> f32 { let g = S.g[i]; let tx = g.boy / (g.karo.z * f32(textureDimensions(atlas).x)); let P = P0 + N * (3e-4 + 1.5 * tx * sqrt(max(0.0, 1.0 - c * c))); let t = izle(g, P); return textureSampleCompareLevel(atlas, ornK, t.xy, t.z) * siper(g.siper, P0); }
/** Kenar lambasının siperi (stüdyodaki siyah levha): lambadan bakınca HEDEF'ten öne doğru k metreden ötesi (burun, yanağın önü) ışık almaz; kenar 2 cm'de yumuşar. Levha eğik: gözün üstünde SIPEREG kadar geriye yatar, kaş kuyruğundan elmacığa inen kıvrım ışıkta kalır. Lambayla birlikte durur, kafa dönünce gölge yüzde kayar. */
const SIPEREG = 0.6; fn siper(k: f32, P: vec3f) -> f32 { if (k == 0.0) { return 1.0; } let u = S.isik[2].u; let one = dot(u, vec3f(0.0, -0.01, 0.05) - P) / length(u); let e = k - 1.0 + SIPEREG * max(0.0, P.y - 0.02); return 1.0 - smoothstep(e - 0.01, e + 0.01, one); }
/** Işığın deriye girdiği yerden P'ye yol, mm. */
fn yolu(i: u32, P: vec3f) -> f32 { let g = S.g[i]; let t = izle(g, P); let b = vec2f(textureDimensions(atlas)); let z = textureLoad(atlas, vec2i(t.xy * b), 0); return max(0.0, (t.z - z) * g.boy * 1000.0); }
/** Kulak ve burun kanadı geçirgenliği. Uydurma ≥ 1 mm için: daha incesi 1 mm sayılır (yoksa kenar yeşile kaçar; ince yeri zaten yüzey saçılması taşır). */
fn gecirgen(s0: f32) -> vec3f { let s = max(s0, 1.0); return vec3f(0.47, 0.74, 0.40) * exp(-vec3f(0.89, 2.27, 3.0) * s) * smoothstep(9.0, 7.0, s); }
/** Kulak kepçesi: deri + kıkırdak + deri. Kırmızı 3 mm'de bir e'ye iner, yeşil ve mavi 1 mm'de: 2 mm'lik kenar turuncu-pembe, 4–5 mm'lik kepçe koyu kızıl, 7 mm'den kalını (konka: taban başa yapışık) hiç geçirmez. */
fn kulakKizil(s0: f32) -> vec3f { let s = max(s0, 1.5); return vec3f(0.22, 0.085, 0.060) * exp(-vec3f(0.32, 0.95, 1.05) * s) * smoothstep(7.0, 5.0, s); }
/** Burnun ve ağzın içi: ışıklı yüzeye en yakın yol s mm; ette yayılan (yönünü yitirmiş) derin kırmızı 1–2 cm'ye ulaşır, delik zifiri kalmaz. Dört portrenin en koyu %2'sine oturur (L* 2,4–7,8, a* 6–18: kızıl-kahve); 0,10 / mm'lik sönüm deliğin dibini siyah bırakıyordu (L* 0,6). 4 mm'den sığda yok: kanadın kenarında ince kırmızı çizgi çiziyordu. */
fn kulakIci(s: f32) -> vec3f { return vec3f(0.055, 0.013, 0.009) * exp(-0.10 * s) * smoothstep(2.0, 5.0, s); } /* kulağın çukurunda duvarlar birbirini aydınlatır: aynı sızma, daha az kızıl */
fn derinKizil(s: f32) -> vec3f { return vec3f(0.072, 0.0149, 0.0086) * exp(-0.045 * s) * smoothstep(4.0, 10.0, s); }
/** Dudak yarığı: iki dudak 1–2 mm arayla karşı karşıya, ışık birinden girip ötekinin yüzünden çıkar; dudakta melanin yok, kan bol. Hedef portrelerde çizgi siyah değil koyu kızıl (L* 4–12, a* 11–24). Işık doğrultusundaki yol yanaktan geçip uzasa da çizginin aydınlık yüze uzaklığı birkaç mm'dir: yol 8 mm'de doyar, 15 mm'den derini (ağzın içi) söner. */
fn dudakKizil(s: f32) -> vec3f { return vec3f(0.085, 0.017, 0.015) * exp(-0.96 * (1.0 - exp(-s / 8.0))) * smoothstep(0.3, 2.0, s) * smoothstep(40.0, 15.0, s); }
