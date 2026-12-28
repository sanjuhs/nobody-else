// YERLEŞTİRME (karede bir): dinlenme ya da fizik konumu + kapak kayması − ödem çukuru, sonra baş duruşu. Fiziğin tamponu olduğu gibi bağlanır, kopyalanmaz.
@bag var<uniform> durus: mat4x4f;
@bag var<storage, read> konum: array<f32>; // yalnız deri köşeleri (kafa.konum sırası)
@bag var<storage, read> konumG: array<f32>; // göz küreleri (oynamaz)
@bag var<storage, read> normal0: array<vec2u>; // dinlenme normali (sekizyüzlü, snorm16×2) | asıl köşe
@bag var<storage, read> kaymaNo: array<u32>; // 0: kapak dışı; yoksa kaymaD sırası + 1
@bag var<storage, read> kaymaD: array<vec4f>;
@bag var<storage, read> uvler: array<vec2f>;
@bag var kanH: texture_2d<f32>;
@bag var<storage, read> asil: array<u32>; // üst 10 bit: ağın açık ucuna yakınlık
@bag var<storage, read_write> yerT: array<vec4f>;
/** Gövdenin son 5 cm'i dışa ve aşağı uzatılır (uçta 9 cm): omuz ve göğüs kadrajın dışına taşar, kesik uç görünmez. Kafa verisi, uv, fizik değişmez; kumaş varken pay 1'dir. */
fn uzat(p: vec3f, u: f32) -> vec3f { let k = 1.0 - u; let x = p.x / 0.17; return 0.09 * k * k * normalize(vec3f(1.1 * x * x * x, -0.55, 0.0)); }
fn ac(q: u32) -> vec3f { let e = unpack2x16snorm(q); var n = vec3f(e, 1.0 - abs(e.x) - abs(e.y)); let t = max(-n.z, 0.0); n.x += select(t, -t, n.x >= 0.0); n.y += select(t, -t, n.y >= 0.0); return normalize(n); }
@compute @workgroup_size(64) fn cs(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; if (i >= arrayLength(&yerT)) { return; } var p = vec3f(0.0);
  if (i < ND) {
    p = vec3f(konum[3u * i], konum[3u * i + 1u], konum[3u * i + 2u]); let k = kaymaNo[i]; if (k > 0u) { p += kaymaD[k - 1u].xyz; }
    let q = normal0[i]; let b = vec2f(textureDimensions(kanH)); let c = textureLoad(kanH, vec2i(clamp(uvler[q.y] * b, vec2f(0.0), b - 1.0)), 0).b; p -= 1e-3 * c * ac(q.x); p += uzat(p, f32(asil[i] >> 22u) / 1023.0);
  } else { let j = 3u * (i - ND); p = vec3f(konumG[j], konumG[j + 1u], konumG[j + 2u]); }
  yerT[i] = durus * vec4f(p, 1.0);
}
