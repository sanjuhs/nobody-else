// Zaman süzgeçlerinin ortak işlevleri (taa.wgsl, kiltaa.wgsl).
@bag var gecmis: texture_2d<f32>; @bag var ornC: sampler;
fn yco(c: vec3f) -> vec3f { return vec3f(0.25 * c.r + 0.5 * c.g + 0.25 * c.b, 0.5 * (c.r - c.b), -0.25 * c.r + 0.5 * c.g - 0.25 * c.b); }
fn rgb(c: vec3f) -> vec3f { let t = c.x - c.z; return vec3f(t + c.y, c.x + c.z, t - c.y); }
/** Kübik süzgeç (B 0, C 0,62), 5 okuma (Jimenez 2016). Catmull-Rom (C 0,5) baş oynarken geçmişi her karede biraz bulandırıyordu: pay 0,2 iken 4 piksellik dalgadan geriye 0,81 kalır, 0,62'de 0,87; daha büyüğü 6–8 pikseli şişirir. */
const KES = 0.62;
fn eskiR(uv: vec2f, b: vec2f) -> vec4f {
  let p = uv * b; let c = floor(p - 0.5) + 0.5; let f = p - c; let w0 = -KES * f * (1.0 - f) * (1.0 - f); let w1 = 1.0 + f * f * (KES - 3.0 + (2.0 - KES) * f); let w2 = f * (KES + f * (3.0 - 2.0 * KES - (2.0 - KES) * f)); let w3 = -KES * f * f * (1.0 - f); let w = w1 + w2; let m = (c + w2 / w) / b; let a = (c - 1.0) / b; let d = (c + 2.0) / b;
  let t = textureSampleLevel(gecmis, ornC, vec2f(m.x, a.y), 0.0) * w.x * w0.y + textureSampleLevel(gecmis, ornC, vec2f(a.x, m.y), 0.0) * w0.x * w.y + textureSampleLevel(gecmis, ornC, m, 0.0) * w.x * w.y + textureSampleLevel(gecmis, ornC, vec2f(d.x, m.y), 0.0) * w3.x * w.y + textureSampleLevel(gecmis, ornC, vec2f(m.x, d.y), 0.0) * w.x * w3.y;
  return max(t / (w.x * w0.y + w0.x * w.y + w.x * w.y + w3.x * w.y + w.x * w3.y), vec4f(0.0, 0.0, 0.0, -24.0));
}
/** Yakınlık, 0 (ev, mercek 1,2 m ve ötesi) – 1 (0,8 m ve berisi): zaman süzgeci yaklaştıkça keskinleşir. Odağa bağlı değil: netlik düzlemi oynayınca resim değişmesin. */
fn taaYakin() -> f32 { return smoothstep(0.119, 0.095, S.tan); }
