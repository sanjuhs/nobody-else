/**
 * HAVA ALANI: 64×80×64 hücre (6,25 mm), baş uzayı. Serbest jet yasası + başın kabuğu; sonuç `havaH` (xyz m/sn, w Pa). Üç iş:
 *   kabuk  deri üçgenleri hücrelere saçılır (alan ağırlıklı normal). Yüz yavaş oynar: dört karede bir.
 *   topla  hücre → `kati` (xyz: ortalama normal × doluluk, w: doluluk); `yarila` kaba katları: yüzeye yakınlık ve düzgün normal oradan.
 *   alan   jet → duvarda içeri bileşen söner, yana yayılır → kulağın, burnun ardı ışın yürüyüşüyle ölü bölge → 0,25 sn'lik süzgeç.
 * İleride eklenecek gerçek bir çözücü yalnız `alan`ın yerine geçer; doku biçimi ve okuma aynı kalır.
 */
struct Jet { agiz: vec3f, /** ağız hızı, motorla */ u0: f32, yon: vec3f, /** süzgeçte eskinin payı */ eski: f32, kok: vec3f, /** hız tavanı (çocuk) */ tavan: f32, boy: vec3f, adet: u32, /** kalıntı: dolma payı, çarpan, kare başına düşüş */ iz: vec3f, /** ağızdan çarptığı yere, m (0: boşa üflüyor) */ vurus: f32 }
@bag var<uniform> J: Jet;
@bag var<storage, read> konum: array<f32>;
@bag var<storage, read> ucgen: array<u32>;
@bag var<storage, read_write> say: array<atomic<i32>>;
@bag var<storage, read_write> onceki: array<vec2u>;
@bag var<storage, read_write> kalan: array<vec2u>;
@bag var kati: texture_3d<f32>;
@bag var orn: sampler;
@bag var yazK: texture_storage_3d<rgba8snorm, write>;
@bag var yazH: texture_storage_3d<rgba16float, write>;
const HB = vec3i(64, 80, 64);
const HD = 0.045;
fn hucre(c: vec3i) -> u32 { return u32(c.x + HB.x * (c.y + HB.y * c.z)); }
//=== kabuk
fn sac(P: vec3f, a: vec3f) { let c = vec3i(floor((P - J.kok) / J.boy * vec3f(HB))); if (any(c < vec3i(0)) || any(c >= HB)) { return; } let i = 4u * hucre(c); let q = vec3i(a * 6.4e7); /* 1/64 mm² */ atomicAdd(&say[i], q.x); atomicAdd(&say[i + 1u], q.y); atomicAdd(&say[i + 2u], q.z); atomicAdd(&say[i + 3u], i32(length(a) * 6.4e7)); }
fn kose(i: u32) -> vec3f { let v = 3u * ucgen[i]; return vec3f(konum[v], konum[v + 1u], konum[v + 2u]); }
@compute @workgroup_size(64) fn kabuk(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= J.adet) { return; } let A = kose(3u * id.x); let B = kose(3u * id.x + 1u); let C = kose(3u * id.x + 2u); let a = 0.5 * cross(B - A, C - A); let O = (A + B + C) / 3.0;
  if (dot(a, a) < 1.5e-10) { sac(O, a); } else { sac(O, 0.25 * a); sac(0.5 * (O + A), 0.25 * a); sac(0.5 * (O + B), 0.25 * a); sac(0.5 * (O + C), 0.25 * a); } // hücreye sığmayan üçgen dört noktadan
}
//=== topla
@compute @workgroup_size(4, 4, 4) fn topla(@builtin(global_invocation_id) id: vec3u) {
  let i = 4u * hucre(vec3i(id)); let n = vec3f(f32(atomicExchange(&say[i], 0)), f32(atomicExchange(&say[i + 1u], 0)), f32(atomicExchange(&say[i + 2u], 0))); let a = f32(atomicExchange(&say[i + 3u], 0));
  let w = min(1.0, a / 64.0 / 20.0); /* hücre yüzü 39 mm²: yarısı dolu sayılır */ textureStore(yazK, id, vec4f(select(vec3f(0.0), n / a, a > 0.0) * w, w));
}
//=== yarila
@compute @workgroup_size(4, 4, 4) fn yarila(@builtin(global_invocation_id) id: vec3u) { let b = vec3f(textureDimensions(yazK)); textureStore(yazK, id, textureSampleLevel(kati, orn, (vec3f(id) + 0.5) / b, 0.0)); }

//=== alan
fn katiAl(P: vec3f, kat: f32) -> vec4f { return textureSampleLevel(kati, orn, (P - J.kok) / J.boy, kat); }
/** Havanın geldiği yöne yürü: arada et varsa o kadarı kesilir. Engelin ardı, engelin kalınlığıyla uzayan bir mesafede yeniden dolar (kulakta ~5, burunda ~12 cm; başın ardında kutu boyunca dolmaz). */
fn golgede(P: vec3f, kaynak: vec3f) -> f32 {
  let q = kaynak - P; let L = length(q); let d = q / max(L, 1e-4); var s = 0.004; var kes = 1.0; var ilk = 0.0; var kalin = 0.0; var ic = false;
  for (var i = 0; i < 24; i++) {
    let adim = 0.005 + 0.00025 * f32(i); s += adim; if (s > L) { break; } let k = katiAl(P + s * d, 0.0); if (ic) { kalin += adim; } if (k.w < 0.15) { continue; }
    let yan = dot(k.xyz, d) / k.w; let ince = 1.0 - smoothstep(0.25, 0.65, length(k.xyz) / k.w); /* iki yüzü aynı hücrede: kulak kepçesi, kanat */
    let g = saturate(1.6 * k.w) * max(smoothstep(0.05, -0.35, yan), ince); if (g > 0.05) { if (ilk == 0.0) { ilk = s; } kes *= 1.0 - g; } /* giriş yüzü; kendi yüzeyinden çıkış sayılmaz */
    if (yan < -0.35 && ince < 0.5) { ic = true; } if (yan > 0.35) { ic = false; }
  }
  let u = 0.05 + 3.0 * kalin; let r = ilk / u; return (1.0 - kes) * exp(-r * r);
}
/** Çarpınca aşağı dökülen akış: boyundan yakaya, omuza (jet.ts `inenHiz` ile aynı sayılar). Bu olmadan tişörte hiç hava gelmiyordu: jet yanağa bakar, çene boynu keser. Çocukta (tavan ≤ 5) 0. */
fn inen(P: vec3f) -> vec3f {
  let guc = saturate((J.tavan - 5.0) / 24.0); if (guc <= 0.0 || J.vurus <= 0.0) { return vec3f(0.0); } let q = P - J.agiz - J.vurus * J.yon; let s = -q.y; if (s < 0.03) { return vec3f(0.0); }
  let w = 0.055 + 0.42 * s; let r = q.xz - 0.3 * s * J.yon.xz; let a = 0.75 * guc * J.u0 * min(1.0, 6.0 * HD / J.vurus) * smoothstep(0.03, 0.09, s) * exp(-dot(r, r) / (w * w)) / (1.0 + s * s / 0.09); let y = 0.5 * r / w + 0.35 * J.yon.xz; return a * normalize(vec3f(y.x, -1.0, y.y));
}
@compute @workgroup_size(4, 4, 4) fn alan(@builtin(global_invocation_id) id: vec3u) {
  let P = J.kok + (vec3f(id) + 0.5) / vec3f(HB) * J.boy; let i = hucre(vec3i(id)); let q = P - J.agiz; let x = dot(q, J.yon); let R = q - x * J.yon; let r = length(R);
  let b = max(0.5 * HD, 0.17 * x); let ro = r / b; let uc = min(J.u0 * min(1.0, 6.0 * HD / max(x, 1e-3)), J.tavan) * smoothstep(-0.012, 0.0, x); var v = vec3f(0.0); var p = 0.0; let duvar = 1.7 * ro / (1.0 + ro * ro);
  if (uc * max(exp2(-ro * ro), duvar) > 0.05) {
    let k1 = katiAl(P, 1.0); let k2 = katiAl(P, 2.0); let yak = smoothstep(0.08, 0.38, k1.w); var u = uc * exp2(-ro * ro); var y = 0.0;
    if (u > 0.05 || yak > 0.0) { let kal = 1.0 - 0.97 * golgede(P, J.agiz + R * (0.5 * HD / b)); u *= kal; y = 0.8 * uc * duvar * yak * mix(kal, max(kal, 0.7), smoothstep(0.045, 0.08, P.y)); /* kafatasının üstünde engel yok: yüzey akışı başı izleyip tepeden aşar (gölgede sayılınca tepenin saçı kıpırdamıyordu) */ /* duvara yayılan akış: vuruşun kıyısında ağız hızının ~0,7'si (26.12'ye dek 0,43: etki avuç içi kadar kalıyordu) */ }
    v = u * J.yon; let nn = k1.xyz + 0.5 * k2.xyz; let l = length(nn);
    if (yak > 0.0 && l > 0.02) {
      let n = nn / l; let ic = dot(v, n); v -= n * min(ic, 0.0) * yak; let t = R / max(r, 1e-4) + 0.6 * J.yon; let tt = t - n * dot(t, n); let tl = length(tt); /* durma noktasından dışa; yanlara gelince geriye sarılır */
      let c = max(0.0, -dot(J.yon, n)); let duv = y * tt / max(tl, 0.05); v += duv * (1.0 - 0.6 * saturate(length(v) / max(uc, 0.01)));
      p = smoothstep(0.02, 0.16, k1.w) * 0.6 * (u * u * c * c - 0.3 * (u * u + y * y) * (1.0 - c * c)); // ½ρU² (ρ 1,2); yandan emme −0,3
    }
    let s = length(v); if (s > uc) { v *= uc / s; }
  }
  let d = inen(P); let dl = length(d); if (dl > 0.05) { v += d * (1.0 - saturate(length(v) / dl)) * (1.0 - 0.8 * smoothstep(0.3, 0.9, katiAl(P, 1.0).w)); }
  let o = onceki[i]; let e = vec4f(unpack2x16float(o.x), unpack2x16float(o.y)); var h = mix(vec4f(v, p), e, J.eski); if (all(abs(h) < vec4f(1e-3))) { h = vec4f(0.0); }
  onceki[i] = vec2u(pack2x16float(h.xy), pack2x16float(h.zw)); textureStore(yazH, id, h);
}

//=== kalinti
/** Saçın hatırladığı yel (hava.wgsl `havaKalinti`): xyz hız × pay, w pay. O anki akış eskisinden belirgin zayıfsa yalnız söner; yön ve hız kalır, pay düşer. */
@compute @workgroup_size(4, 4, 4) fn kalinti(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x + 32u * (id.y + 32u * id.z); var v = vec3f(0.0); var s = 1e-4; let c0 = vec3f(id) / vec3f(32.0, 32.0, 24.0) * vec3f(HB); let ad = vec3f(HB) / vec3f(32.0, 32.0, 24.0);
  for (var j = 0u; j < 8u; j++) { let o = onceki[hucre(vec3i(c0 + (0.25 + 0.5 * vec3f(f32(j & 1u), f32((j >> 1u) & 1u), f32(j >> 2u))) * ad))]; let u = vec3f(unpack2x16float(o.x), unpack2x16float(o.y).x); let l = length(u); v += u * l; s += l; } v /= s; /* hıza göre ağırlıklı: derinin içindeki durgun hücre sayılmaz */
  let e = kalan[i]; let E = vec4f(unpack2x16float(e.x), unpack2x16float(e.y)); let don = max(0.0, E.w * J.iz.y - J.iz.z) / max(E.w, 1e-4);
  let k = J.iz.x * smoothstep(0.25, 0.7, length(v) / max(length(E.xyz), 1.5)); let h = mix(E * don, vec4f(v, 1.0), k);
  kalan[i] = vec2u(pack2x16float(h.xy), pack2x16float(h.zw)); let d = id.z % 4u; textureStore(yazH, vec3u(id.x + 32u * (d & 1u), id.y + 32u * (d >> 1u), 65u + id.z / 4u), h);
}
