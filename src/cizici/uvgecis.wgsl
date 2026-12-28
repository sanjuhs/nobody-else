// ŞABLON KARESİNDE HESAP: görünürlük + geçirgenlik (gorus), sekme ışını (sek), sekme toplama (topla), ışınım (isinim), saçılma basamağı (yay).
// pay: rg32float; x ≥ 0: bu texel ada dışında, değer verilen UV'den alınır (dikişin karşısı); x = -1: ada içi; x = -2: boş.
@bag var konumH: texture_2d<f32>;
@bag var normalH: texture_2d<f32>;
@bag var pay: texture_2d<f32>;
/** Texelin değerinin alınacağı UV; x < -1.5: boş. */
fn asilUv(p: vec2u, n: f32) -> vec2f { let q = textureLoad(pay, p, 0).xy; return select(q, (vec2f(p) + 0.5) / n, q.x > -1.5 && q.x < -0.5); }
fn yuzeyde(uv: vec2f) -> array<vec4f, 2> { let b = vec2f(textureDimensions(konumH)); let p = vec2i(clamp(uv * b, vec2f(0.0), b - 1.0)); return array<vec4f, 2>(textureLoad(konumH, p, 0), textureLoad(normalH, p, 0)); }
/** Gerçek zamanda ekranda görünmeyen (kadraj dışı ya da arkaya bakan) deri dört karede bir yenilenir; sırası gelmediyse doğru. */
fn beklesin(P: vec3f, N: vec3f, id: vec2u, k: u32) -> bool { if (S.portre > 0.5 || S.ayar.x > 0.15 || !gizli(P, N)) { return false; } return ((k + (k >> 4u) + (id.x >> 3u) + 2u * (id.y >> 3u)) & 3u) != 0u; }
/** Sonlu mu: derleyici NaN yokmuş gibi sadeleştirebildiğinden bitlere bakılır (fizik/harita.wgsl). Geçmiş kendini besler: bir kez yazılan NaN hiç silinmez, yayılır; o yüzden yazılan değer süzülür. */ fn sonlu4(a: vec4f) -> bool { return all((bitcast<vec4u>(a) & vec4u(0x7f800000u)) != vec4u(0x7f800000u)); }
/** Dönüşümlü çalışan geçişin kendi kare sayacı. */
fn kareY() -> u32 { return u32(S.kare) >> select(0u, 1u, fract(S.kam) > 0.25); }
fn gizli(P: vec3f, N: vec3f) -> bool { let c = S.vp * vec4f(P, 1.0); return any(abs(c.xy) > vec2f(1.15 * c.w)) || dot(N, normalize(S.goz - P)) < -0.35; }
