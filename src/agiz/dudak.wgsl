// DUDAĞIN KENARI, kartta (işlemcideki eşi `dudak.ts` dudakUygula): fiziğin konumu → iki dudağın kıyısı tek, akıcı halka; köşe yuvarlanır. `yerles`ten hemen önce, konum yerinde değişir.
// `//#ad` ile ayrılan her parça ortak bölümün arkasına eklenir ve ayrı geçiş olur. Uzunluk mm.
/** 2 × vec4: köşe no (bit), kenar yeri (altta + 256), kenarı izleme payı, 0 | 0, 0, 0, dışarı mm */ @bag var<storage, read> dkT: array<vec4f>;
const KN = 129u;

//#al — başkasının yazdığı yer mi, bizim geçen kare yazdığımız mı? (konum yenilenmeden iki kez eklenmesin)
/** 2 × vec4: girdi, yazılan */ @bag var<storage, read_write> dkG: array<vec4f>;
@bag var<storage, read> dkP: array<f32>;
/** yaşın açtığı aralığı kapatan kayma, m (satır başına; 58'de 0): dinlenen ağız her yaşta kapalı dursun */ @bag var<storage, read> dkE: array<vec4f>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) { let i = id.x; if (2u * i >= arrayLength(&dkT)) { return; } let a = dkT[2u * i]; let v = 3u * bitcast<u32>(a.x); let p = vec3f(dkP[v], dkP[v + 1u], dkP[v + 2u]); if (any(p != dkG[2u * i + 1u].xyz)) { dkG[2u * i] = vec4f(p + dkE[i].xyz, 0.0); } }

//#halka — kıyının 256 noktasında yumuşak yerine fark (mm): yaya göre ağırlıklı 2. derece eğri. Köşenin yanındaki kabarcığı, boğazı ve basamağı siler, bombeyi korur
@bag var<storage, read> dkG: array<vec4f>;
/** [yan][k]: kenar, dış çapa, iç çapa (satır) */ @bag var<storage, read> dkK: array<u32>;
/** xyz: halkanın farkı (0–128 üst, 129–255 alt, geri); w (0–128): üst dudağın fazlası (`ust`) */ @bag var<storage, read_write> dkS: array<vec4f>;
fn lp(j: i32) -> vec3f { let q = u32((j + 256) % 256); return 1000.0 * dkG[2u * dkK[3u * select(KN + 256u - q, q, q < KN)]].xyz; }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let j = i32(id.x); if (j > 255) { return; } var gm = -9.0; for (var i = -14; i <= 14; i += 2) { let k = clamp(select(j, 256 - j, j > 128) + i, 0, 128); gm = max(gm, lp(k).y - lp(256 - k).y); } let pay = smoothstep(0.6, 2.5, gm); /* dudağın kapalı duran yarısı oynamaz */ if (pay == 0.0) { dkS[j] = vec4f(vec3f(0.0), dkS[j].w); return; }
  let p = lp(j); let ke = f32(min(j % 128, 128 - j % 128)); let sg = mix(1.2, 5.5, smoothstep(34.0, 14.0, ke)); var s0 = 1.0; var S = vec4f(0.0); var A = p; var B = vec3f(0.0); var C = vec3f(0.0);
  for (var y = -1; y <= 1; y += 2) { var l = 0.0; var o = p; for (var i = 1; i <= 48; i++) { let x = lp(j + y * i); l += distance(x, o); o = x; if (l > 2.6 * sg) { break; } let t = f32(y) * l / sg; let w = exp(-0.5 * t * t); let t2 = t * t; s0 += w; S += w * vec4f(t, t2, t * t2, t2 * t2); A += w * x; B += w * t * x; C += w * t2 * x; } }
  let a = S.y * S.w - S.z * S.z; let b = S.y * S.z - S.x * S.w; let c = S.x * S.z - S.y * S.y; dkS[j] = vec4f(pay * ((a * A + b * B + c * C) / (s0 * a + S.x * b + S.y * c) - p), dkS[j].w);
}

//#yer — deri kıyının farkını izler
@bag var<storage, read_write> dkG: array<vec4f>;
@bag var<storage, read> dkS: array<vec4f>;
@bag var<storage, read_write> dkP: array<f32>;
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (2u * i >= arrayLength(&dkT)) { return; } let a = dkT[2u * i]; let j = select(a.y, 512.0 - a.y, a.y >= 256.0); let k = u32(j); let x = dkG[2u * i].xyz + 1e-3 * a.z * mix(dkS[k % 256u].xyz, dkS[(k + 1u) % 256u].xyz, fract(j)); let v = 3u * bitcast<u32>(a.x); dkG[2u * i + 1u] = vec4f(x, 0.0); dkP[v] = x.x; dkP[v + 1u] = x.y; dkP[v + 2u] = x.z;
}

//#sira — kesitin sırası (dudak.ts SIRA): açık ağızda alt dudağın kenarı ve iç yüzü aynı yükseklikteki dış yüzün arkasında kalır. Konumu okur, yerinde değiştirir; dkG[2i].w: en son yazdığı z, konum yenilenmeden iki kez itmesin
@bag var<storage, read_write> dkG: array<vec4f>;
@bag var<storage, read_write> dkP: array<f32>;
@bag var<storage, read> dkK: array<u32>;
/** z: 8 ve 90 yaşın payı; w: üst dudağın sınırı, mm (0: yok; `ust`) */ @bag var<uniform> dkA: vec4f;
@bag var<storage, read> dkS: array<vec4f>;
fn yz(j: u32) -> vec2f { let v = 3u * bitcast<u32>(dkT[2u * dkK[j]].x); return 1000.0 * vec2f(dkP[v + 1u], dkP[v + 2u]); }
fn dis(k: u32, y: f32) -> f32 { let j = 3u * (3u * KN + k); let a = yz(j); let b = yz(j + 1u); let c = yz(j + 2u); if (y > a.x) { return a.y; } if (y > b.x) { return a.y + (b.y - a.y) * (a.x - y) / max(0.3, a.x - b.x); } return max(b.y + (c.y - b.y) * (b.x - y) / max(0.3, b.x - c.x), c.y - 2.0); }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (2u * i >= arrayLength(&dkT)) { return; } let a = dkT[2u * i]; let o = dkT[2u * i + 1u].w; let ke = min(a.y - 256.0, 384.0 - a.y); let v = 3u * bitcast<u32>(a.x);
  if (a.y < 256.0) { if (dkA.w == 0.0 || dkP[v + 1u] == dkG[2u * i].w) { return; } let q = u32(min(a.y, 127.99)); let t = mix(dkS[q].w, dkS[q + 1u].w, a.y - f32(q)) * smoothstep(9.8, 3.0, o) * smoothstep(-11.0, -8.0, o); let yn = dkP[v + 1u] - 1e-3 * t; dkP[v + 1u] = yn; dkP[v + 2u] += 2e-4 * t; /* aşağı inerken dişin üstüne biner */ dkG[2u * i].w = yn; dkG[2u * i + 1u].y = yn; dkG[2u * i + 1u].z = dkP[v + 2u]; return; }
  if (dkA.z == 0.0 || o > 2.2 || ke > 56.0) { return; } if (dkP[v + 2u] == dkG[2u * i].w) { return; }
  let k = u32(a.y - 256.0); var gm = 0.0; for (var j = -12; j <= 12; j += 4) { let q = u32(clamp(i32(k) + j, 0, 128)); gm = max(gm, yz(3u * q).x - yz(3u * (KN + q)).x); } let y = 1000.0 * dkP[v + 1u]; let z = 1000.0 * dkP[v + 2u];
  var en = 0.0; for (var j = -2; j <= 3; j++) { en += dis(u32(clamp(i32(k) + j, 0, 128)), y) / 6.0; } /* tek sütunun pürüzü nokta bırakıyordu */ en -= 1.3 * smoothstep(2.2, 0.0, o) + 1.2 * smoothstep(0.0, 3.0, -o); let s = 1e-3 * (z - max(0.0, z - en) * dkA.z * smoothstep(0.6, 3.0, gm) * smoothstep(2.2, 1.2, o) * smoothstep(-11.0, -8.0, o) * smoothstep(56.0, 44.0, ke) /* ağzın ortası oynamaz */); dkP[v + 2u] = s; dkG[2u * i].w = s; dkG[2u * i + 1u].z = s;
}

//#ust — üst dudağın sınırı (8 ve 24): kahkahada dudak diş etini gösterecek kadar kalkarsa sütun sütun fazlası (mm). Konumu yalnız okur; `sira` uygular. Sınır yanlara iner (hedefte 24 mm'de 2 mm)
@bag var<storage, read> dkP: array<f32>;
@bag var<storage, read> dkK: array<u32>;
@bag var<storage, read_write> dkS: array<vec4f>;
@bag var<uniform> dkA: vec4f;
@compute @workgroup_size(43) fn cs(@builtin(global_invocation_id) id: vec3u) {
  if (id.x >= KN) { return; } var t = 0.0; var m = 0.0; for (var j = -36; j <= 36; j += 6) { let v = 3u * bitcast<u32>(dkT[2u * dkK[3u * u32(clamp(i32(id.x) + j, 0, 128))]].x); let w = f32(42 - abs(j)); /* over a wide stretch of the lip: the limit brings it down as a whole and leaves it its own curve, or it would be cut along a ruler */ let x = 1000.0 * dkP[v]; let f = 1000.0 * dkP[v + 1u] - dkA.w + 0.0036 * x * x; t += w * 0.5 * (f + sqrt(f * f + 0.16)); m += w; } dkS[id.x].w = min(max(t / m - 0.06, 0.0), 4.0) * smoothstep(8.0, 30.0, f32(min(id.x, 128u - id.x))) /* köşede yok: kalkan köşenin derisi ağzın son 5 mm'sinin üstüne kapak gibi iniyordu */;
}
