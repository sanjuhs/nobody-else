//=== ortak
/** m → dünya; kok, kokO: buhar kutusunun bu ve önceki karedeki köşesi. akis: burun, ağız gücü 0–1, çıkış hızı m/sn, yeni parçanın yuvası (−1 yok). sap: bu nefesin yana ve yukarı sapması (rad), boy payı, yüzden kalkan buhar. ayar: 1 hepsini sil, kaldırma m/sn², en yeni parçanın yuvası, rüzgâr var. ek: buhar çizilsin, hava sıcaklığından gelen sis payı. goz: iki göz, dünya, yarıçap. */
struct BuguU { m: mat4x4f, kok: vec3f, dt: f32, kokO: vec3f, t: f32, akis: vec4f, sap: vec4f, ayar: vec4f, kutu: vec3f, adim: f32, ek: vec4f, goz: array<vec4f, 2>, tablo: array<vec4f, 8> }
@bag var<uniform> buguU: BuguU;
/** Kayıt: 0–1 görünen soluğun kutusu; 2–3 burun delikleri (yer, yarıçap); 4 dudak arası (yer, yarım aralık); 5 ağız ekseni (yön, yarım en); 6–8 yönler (burun iki, ağız). Sonra 3 yol × HALKA parça, her biri 6 kayıt: 0 (yer, yarıçap) 1 (hız, yaş sn) 2 (ağız ekseni × yarım en, doğduğu an) 3 (güç, ilk yarıçap, huni, ·) 4 (arkasındaki yer, yarıçap) 5 (arkanın yaşı, gücü, doğduğu an, ·). */
const KAYIT = 9u; const HALKA = 20u; const BOY = 6u;
/** Birbirine dik üç eksende kayan sinüsler: ıraksamasız girdap. */
fn girdap(p: vec3f, t: f32) -> vec3f { let a = p * 46.0 + vec3f(0.3 * t, 1.7, -0.4 * t); let b = p.zxy * 97.0 + vec3f(2.1, 0.9 * t, 0.6 * t); return 0.6 * vec3f(sin(a.z) + cos(a.y), sin(a.x) + cos(a.z), sin(a.y) + cos(a.x)) + 0.4 * vec3f(sin(b.z) + cos(b.y), sin(b.x) + cos(b.z), sin(b.y) + cos(b.x)); }
//=== parca
@bag var<storage, read_write> buguP: array<vec4f>;
@bag var<storage, read> konumO: array<f32>;
@bag var<storage, read> buguNo: array<u32>;
fn kose(i: u32) -> vec3f { let j = 3u * buguNo[i]; return (buguU.m * vec4f(konumO[j], konumO[j + 1u], konumO[j + 2u], 1.0)).xyz; }
/** Kaynakların yeri derinin köşelerinden (yaş, açılan ağız kendiliğinden). Parça doğduğu yönü taşır: baş sonra dönse de havadaki soluk dönmez. Huni açılır, hız yarıçapla ters düşer. */
@compute @workgroup_size(1) fn cs() {
  let sag = buguU.m[0].xyz; let ust = buguU.m[1].xyz; let on = buguU.m[2].xyz; let sy = sin(buguU.sap.x); let sp = sin(buguU.sap.y); let boy = buguU.sap.z; let dt = buguU.dt;
  for (var y = 0u; y < 2u; y++) { let k = 4u * y; let yan = select(-1.0, 1.0, y == 0u); buguP[2u + y] = vec4f(0.25 * (kose(k) + kose(k + 1u) + kose(k + 2u) + kose(k + 3u)) - 0.001 * ust, 0.0045 * boy); buguP[6u + y] = vec4f(normalize((0.15 * yan + 0.5 * sy) * sag + (sp - 0.80) * ust + 0.60 * on), 0.0); }
  let u = kose(9u); let a = kose(12u); let eks = 0.5 * (kose(8u) + kose(11u)) - 0.5 * (kose(10u) + kose(13u)); let en = length(eks); let ara = dot(u - a, ust); buguP[4] = vec4f(0.5 * (u + a) + 0.001 * on, clamp(0.6 * ara, 0.0045, 0.010) * boy);
  // Soluk nereden: huy ağızdan derse ve dudak gerçekten aralıksa ağızdan, değilse burundan.
  let ag = select(0.0, smoothstep(0.0025, 0.0055, ara), buguU.akis.y > 0.0); let top = max(buguU.akis.x, buguU.akis.y); buguP[5] = vec4f(eks / max(en, 1e-4), 0.42 * en); buguP[8] = vec4f(normalize(sy * sag + (sp - 0.38) * ust + on), 0.0);
  var lo = vec3f(1e3); var hi = vec3f(-1e3);
  for (var y = 0u; y < 3u; y++) {
    let guc = top * select(1.0 - ag, ag, y == 2u);
    for (var i = 0u; i < HALKA; i++) {
      let j = KAYIT + BOY * (HALKA * y + i); if (buguU.ayar.x > 0.5) { buguP[j] = vec4f(0.0); continue; } var p = buguP[j]; if (p.w <= 0.0) { continue; } var v = buguP[j + 1u]; let d = buguP[j + 3u]; var h = v.xyz; var yas = select(1.5, 1.0, guc > 0.03) * select(1.5, 1.0, y == 2u) * dt; /* burundan çıkan kısa ömürlü */
      if (buguU.ayar.w > 0.5) { let w = havaOku(p.xyz).xyz; let l = length(w); h = mix(h, w, 1.0 - exp(-dt * 5.0 * l)); yas *= 1.0 + 0.6 * l; }
      let r = p.w + d.z * length(h) * dt; h *= p.w / r; h.y += buguU.ayar.y * dt; p = vec4f(p.xyz + h * dt, r); v = vec4f(h, v.w + yas); if (v.w > OMUR || r > 0.12) { p.w = 0.0; } buguP[j] = p; buguP[j + 1u] = v;
    }
    if (buguU.akis.w >= 0.0) { // sıra her yolda birlikte yürür; o yoldan soluk yoksa boş yuva
      let j = KAYIT + BOY * (HALKA * y + u32(buguU.akis.w)); let k = buguP[2u + y]; if (guc > 0.03) { buguP[j] = k; buguP[j + 1u] = vec4f(buguP[6u + y].xyz * buguU.akis.z * (0.45 + 0.55 * guc), 0.0); buguP[j + 2u] = vec4f(select(vec3f(0.0), buguP[5].xyz * buguP[5].w, y == 2u), buguU.t); buguP[j + 3u] = vec4f(smoothstep(0.02, 0.5, guc), k.w, select(0.12, 0.16, y == 2u), 0.0); } else { buguP[j] = vec4f(0.0); }
    }
    for (var i = 0u; i < HALKA; i++) { // her parçanın arkası: aynı yolda sonra doğan, en yenininki deliğin kendisi
      let j = KAYIT + BOY * (HALKA * y + i); let p = buguP[j]; if (p.w <= 0.0) { continue; } let v = buguP[j + 1u]; let d = buguP[j + 3u]; let n = KAYIT + BOY * (HALKA * y + (i + 1u) % HALKA); var a = vec4f(p.xyz - normalize(v.xyz + vec3f(1e-6)) * min(3.0 * p.w, 0.035), 0.7 * p.w); var b = vec4f(v.w, 0.0, buguP[j + 2u].w, 0.0); // nefesin kuyruğu incelerek biter
      if (i == u32(buguU.ayar.z)) { if (guc > 0.03) { a = buguP[2u + y]; b = vec4f(0.0, smoothstep(0.02, 0.5, guc), buguU.t, 0.0); } } else if (buguP[n].w > 0.0 && buguP[n + 1u].w < v.w) { a = buguP[n]; b = vec4f(buguP[n + 1u].w, buguP[n + 3u].x, buguP[n + 2u].w, 0.0); }
      buguP[j + 4u] = a; buguP[j + 5u] = b; let c = length(buguP[j + 2u].xyz); lo = min(lo, min(p.xyz - 1.7 * p.w, a.xyz - 1.7 * a.w) - c); hi = max(hi, max(p.xyz + 1.7 * p.w, a.xyz + 1.7 * a.w) + c);
    }
  }
  if (buguU.ek.x > 0.5) { lo = min(lo, buguU.kok); hi = max(hi, buguU.kok + buguU.kutu); } buguP[0] = vec4f(lo, 0.0); buguP[1] = vec4f(hi, 0.0);
}
//=== buhar
@bag var orn: sampler;
@bag var alanE: texture_3d<f32>;
@bag var alanY: texture_storage_3d<rgba16float, write>;
@bag var<storage, read> konumO: array<f32>;
@bag var<storage, read> buguNo: array<u32>;
fn kose(i: u32) -> vec3f { let j = 3u * buguNo[i]; return (buguU.m * vec4f(konumO[j], konumO[j + 1u], konumO[j + 2u], 1.0)).xyz; }
/** Yüzden kalkan buhar (ılık su, kalan ter): 12 mm'lik alan, 0,2 m/sn yükselir, sönerek biter. */
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let b = vec3f(textureDimensions(alanY)); let P = buguU.kok + (vec3f(id) + 0.5) / b * buguU.kutu; let dt = buguU.dt; var v = vec3f(0.0, 0.2, 0.0) + 0.05 * girdap(P, buguU.t); var s = 1.6;
  if (buguU.ayar.w > 0.5) { let w = havaOku(P).xyz; let l = length(w); v = mix(v, w, 1.0 - exp(-3.0 * l)); s += 2.0 * l; }
  let e = (P - dt * v - buguU.kokO) / buguU.kutu; var a = select(textureSampleLevel(alanE, orn, e, 0.0).x, 0.0, any(e < vec3f(0.0)) || any(e > vec3f(1.0)) || buguU.ayar.x > 0.5) * exp(-dt * s);
  if (buguU.sap.w > 0.0) { let n = arrayLength(&buguNo); for (var i = 14u; i < n; i++) { let q = P - kose(i) - 0.012 * buguU.m[2].xyz; let d = dot(q, q); if (d < 1.6e-3) { let c = 0.5 + 0.5 * sin(2.7 * f32(i) + 1.9 * buguU.t); a += dt * 2.6 * buguU.sap.w * c * c * exp(-d / 2.4e-4); } } a = min(a, 1.0); }
  textureStore(alanY, id, vec4f(a, 0.0, 0.0, 0.0));
}
//=== gurultu
@bag var gurY: texture_storage_3d<rgba8unorm, write>;
fn gk(p: vec3i, k: u32) -> vec3f { let q = vec3u((p % 8 + 8) % 8); var h = (q.x * 0x9E3779B1u) ^ (q.y * 0x85EBCA77u) ^ (q.z * 0xC2B2AE3Du) ^ (k * 0x27D4EB2Fu + 0x165667B1u); h = (h ^ (h >> 15u)) * 0x2C1B3C6Du; h = (h ^ (h >> 12u)) * 0x297A2D39u; h ^= h >> 15u; let z = f32(h & 0xffffu) / 32767.5 - 1.0; let f = f32(h >> 16u) / 65536.0 * 6.2831853; let s = sqrt(max(0.0, 1.0 - z * z)); return vec3f(s * cos(f), s * sin(f), z); }
fn perlin(x: vec3f, k: u32) -> f32 { let i = vec3i(floor(x)); let f = x - floor(x); let w = f * f * f * (f * (f * 6.0 - 15.0) + 10.0); var t = 0.0; for (var j = 0u; j < 8u; j++) { let o = vec3f(f32(j & 1u), f32((j >> 1u) & 1u), f32(j >> 2u)); let q = mix(1.0 - w, w, o); t += q.x * q.y * q.z * dot(gk(i + vec3i(o), k), f - o); } return t; }
fn egim(x: vec3f, k: u32) -> vec3f { let h = vec2f(0.2, 0.0); return (vec3f(perlin(x + h.xyy, k), perlin(x + h.yxy, k), perlin(x + h.yyx, k)) - vec3f(perlin(x - h.xyy, k), perlin(x - h.yxy, k), perlin(x - h.yyx, k))) / 0.4; }
/** xyz: ıraksamasız girdap (üç Perlin'in dönüsü), w: Perlin; 8 gözde başa sarar. */
@compute @workgroup_size(4, 4, 4) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let x = (vec3f(id) + 0.5) / vec3f(textureDimensions(gurY)) * 8.0; let a = egim(x, 0u); let b = egim(x, 1u); let e = egim(x, 2u); let c = clamp(0.5 + vec4f(0.28 * vec3f(e.y - b.z, a.z - e.x, b.x - a.y), 0.62 * perlin(x, 3u)), vec4f(0.0), vec4f(1.0));
  textureStore(gurY, id, c);
}
