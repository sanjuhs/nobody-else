// UV'de gerinim ve basınç haritası; kan.
@group(0) @binding(0) var<storage, read> uvler: array<vec2f>;
@group(0) @binding(1) var<storage, read> ger: array<vec4f>;
struct Ara { @builtin(position) y: vec4f, @location(0) a: vec4f }
@vertex fn vs(@builtin(vertex_index) i: u32) -> Ara { let t = uvler[i]; return Ara(vec4f(2.0 * t.x - 1.0, 1.0 - 2.0 * t.y, 0.0, 1.0), ger[i]); }
@fragment fn fs(v: Ara) -> @location(0) vec4f { return v.a; }
// Kan: r = b/b₀, g = oksijen, b = çukur (mm), a = borç q (sn).
struct Ayar { dt: f32, U: f32, oksijen: f32, dx: f32, /** yaş (58: 1): beyazlamanın payı, kanın dolma süresi */ beyaz: f32, dolma: f32, _a: f32, _b: f32 }
@group(0) @binding(0) var<uniform> K: Ayar;
@group(0) @binding(1) var gerH: texture_2d<f32>;
@group(0) @binding(2) var once: texture_2d<f32>;
@group(0) @binding(3) var yaz: texture_storage_2d<rgba16float, write>;
fn sonlu4(a: vec4f) -> bool { return all((bitcast<vec4u>(a) & vec4u(0x7f800000u)) != vec4u(0x7f800000u)); }
@compute @workgroup_size(8, 8) fn kan(@builtin(global_invocation_id) id: vec3u) {
  let n = vec2i(textureDimensions(once)); let i = vec2i(id.xy); if (any(i >= n)) { return; } let e_ = textureLoad(gerH, i, 0); let o_ = textureLoad(once, i, 0); let e = select(vec4f(0.0), e_, sonlu4(e_)); let o = select(vec4f(1.0, K.oksijen, 0.0, 0.0), o_, sonlu4(o_)); /* EMNİYET: bozuk sayı haritada kalmaz, komşuya yayılmaz */ let p = max(0.0, e.w); let A = sqrt(max(0.05, (1.0 + 2.0 * e.x) * (1.0 + 2.0 * e.y) - 4.0 * e.z * e.z));
  let kap = 0.15 + 0.85 / (1.0 + (p / 4.5) * (p / 4.5)); let H = select(0.0, 0.5 * (1.0 - exp(-o.w / 3.0)), p < 1.0); /* HER: fuller lips press on each other all the time; around the mouth that may not squeeze the blood out */ let agz = (vec2f(i) / vec2f(n) - vec2f(0.5, 0.497)) / vec2f(0.105, 0.055); let solan = mix(kap / sqrt(clamp(A, 0.4, 3.0)), 1.0, 0.88 * exp(-dot(agz * agz, agz * agz))); let hedef = max(0.2, (1.0 + min(0.6, H + K.U)) * select(1.0 + K.beyaz * (solan - 1.0), solan, K.beyaz == 1.0)); // gerilen deride kan azalır ama derin ağ sürer: b ∝ A^−½ (1/A ile çekilen yanak sarardı: a*/b* 0,9; çekilen gerçek yanakta 1,2)
  var b = hedef + (o.x - hedef) * exp(-K.dt / select(0.6 * K.dolma, 0.12, hedef < o.x)); let y = textureLoad(once, clamp(i + vec2i(1, 0), vec2i(0), n - 1), 0).x + textureLoad(once, clamp(i - vec2i(1, 0), vec2i(0), n - 1), 0).x + textureLoad(once, clamp(i + vec2i(0, 1), vec2i(0), n - 1), 0).x + textureLoad(once, clamp(i - vec2i(0, 1), vec2i(0), n - 1), 0).x - 4.0 * o.x; b += min(0.2, 0.5 * K.dt / (K.dx * K.dx)) * y; if (!sonlu4(vec4f(b))) { b = hedef; } // D 0,5 mm²/sn
  let akis = kap > 0.6; let s = mix(select(0.45, select(K.oksijen, 0.85, H > 0.1), akis), o.y, exp(-K.dt / select(20.0, 1.5, akis))); let q = max(0.0, o.w + K.dt * (max(0.0, 1.0 - kap) - o.w / 25.0));
  let ih = 0.5 * p / (p + 8.0); let c = mix(ih, o.z, exp(-K.dt / select(select(2.5, 0.15, o.z > 0.25), 0.3, ih > o.z))); textureStore(yaz, i, vec4f(b, s, c, q));
}
