// Baş üstünde yeri belli gölge düzeltmesi (yalnız deri: gorus.wgsl, yuzey.wgsl). Baş duruşu `durus`tan; kafa dönünce birlikte döner.
@bag var<uniform> durus: mat4x4f;
/** Kulakta lambanın payı (I: lamba, yan: kulak): lamba yüzün öbür yanındayken (aS30) ışık kulağa ancak şakak saçını ve favoriyi yalayarak gelir. ÖLÇÜLDÜ, türetilmedi: fotoğraf o duruşta bizimkinin ~0,75 katı; lamba kulağın yanına geçince (aS60 ve ötesi) 1. */
fn kulakPay(l: Isik, P: vec3f) -> f32 { let x = durus[0].xyz; let q = normalize(l.m - P); return mix(0.75, 1.0, smoothstep(-0.2, 0.02, dot(q, x) * sign(dot(P, x)))); }
/** Burun altı ve bıyık: burnun gölgesi fotoğraftakinden 4–5 mm aşağı iniyordu; üst dudağın derisi ışığı o kadar aşağıdan ve önden sorar (burnun dibinde 0, gölgenin içi olduğu gibi kalır). m, dünya. */
const BIYIK = vec3f(0.0, -0.006, 0.005);
fn biyikKay(P: vec3f) -> vec3f { let R = mat3x3f(durus[0].xyz, durus[1].xyz, durus[2].xyz); let q = (P - durus[3].xyz) * R; return R * BIYIK * smoothstep(-0.031, -0.039, q.y) * smoothstep(-0.056, -0.050, q.y) * smoothstep(0.030, 0.020, abs(q.x)) * mix(1.0, 0.25, smoothstep(0.002, 0.012, q.x)) * smoothstep(0.080, 0.090, q.z); }
