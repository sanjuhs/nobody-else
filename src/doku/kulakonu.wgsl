/** KULAĞIN ÖNÜ. Kulakla yanağın dikişi (KOU) ağın kesitinden okundu; uzaklık s dikişten yanağa doğru, YÜZEY boyunca (mm). Eskiden kıvrımlar z'ye göre aralıklıydı, dik yüzde üçü aynı 3 mm'ye yığılıp kül rengi bir şerit oluyordu (kirisik.ts `bos`).
 * 8 ve 24: kıvrım yok, pişmiş kabartının loşluğu da burada söner (koDuz). 58: tırmığın dibinden memenin önüne inen, aşağı açılan dört ince çizgi, araları soluk krem (aG60). 90: üç uzun, derin kat. */
fn koDikis(v: f32) -> f32 { return 334.0 - 11.8 * smoothstep(221.0, 247.0, v); }
fn koS(p: vec2f) -> f32 { return (koDikis(p.y) - p.x) * mix(0.95, 1.2, smoothstep(222.0, 248.0, p.y)); }
fn koVar(p: vec2f) -> bool { return p.x > 306.0 && p.x < 342.0 && p.y > 190.0 && p.y < 268.0; }
/** 8 ve 24'te pişmiş kabartının kalan payı */
fn koDuz(uv: vec2f) -> f32 { let g = dA.agr.x + dA.agr.y; let p = kiYer(uv); if (g <= 0.0 || !koVar(p)) { return 1.0; } let s = koS(p); return 1.0 - g * smoothstep(-7.0, -3.5, s) * smoothstep(12.0, 7.0, s) * smoothstep(196.0, 206.0, p.y) * smoothstep(266.0, 258.0, p.y); }
/** çizgi: s (v 250'de, 205'te), v'nin üst ve alt ucu */ const KO58 = array<vec4f, 4>(vec4f(0.2, 0.4, 246.0, 204.0), vec4f(1.9, 3.1, 250.0, 200.0), vec4f(3.7, 6.0, 255.0, 197.0), vec4f(5.4, 8.6, 252.0, 210.0)); const KO90 = array<vec4f, 3>(vec4f(0.0, 0.5, 248.0, 202.0), vec4f(3.4, 2.7, 259.0, 198.0), vec4f(6.2, 5.2, 260.0, 206.0));
/** [58, 90]: kesitin yarı eni (mm), karartma (ln), krem (ln), derinlik (mm) */ const KOK58 = vec4f(0.20, 0.42, 0.13, 0.040); const KOK90 = vec4f(0.30, 0.62, 0.14, 0.110);
/** x: oluk, y: krem kabartı, z: oluğun türevi d/ds. g: çizginin gürültüsü (çizgi başına TEK gur: işlev açılınca derleme süresini gürültü sayısı belirliyor) */
fn koCiz(c: vec4f, s: f32, v: f32, w: f32, n: f32, g: vec3f) -> vec3f {
  let f = (250.0 - v) / 45.0; let x = s - mix(c.x, c.y, clamp(f, -0.2, 1.1)) - 0.45 * g.x - 0.055 * (sin(1.9 * v + 2.7 * n) + sin(3.1 * v + 4.1 * n + 3.0 * g.x));
  let uc = smoothstep(c.z, c.z - 9.0, v) * smoothstep(c.w, c.w + 14.0, v) * (0.8 + 0.22 * sin(0.72 * v + 5.3 * n + 4.0 * g.x)); let e = uc * exp(-0.5 * x * x / (w * w)); let y = (x - 3.6 * w) / (2.4 * w); return vec3f(e, uc * exp(-0.5 * y * y), -e * x / (w * w));
}
fn koDeri(d: Deri, uv: vec2f, fp: f32) -> Deri {
  let k58 = dA.agr.z; let k90 = dA.agr.w; if (k58 + k90 <= 0.0) { return d; } let p = kiYer(uv); if (!koVar(p)) { return d; } let s = koS(p); if (s < -3.0 || s > 13.0) { return d; }
  let sag = uv.x > 0.5; let t = dA.tohum ^ select(613u, 677u, sag); let en = max(fp * 0.5, 0.0); var o = d; var a = vec3f(0.0); var b = vec3f(0.0); var L58 = KO58; var L90 = KO90;
  let w5 = sqrt(KOK58.x * KOK58.x + 0.25 * en * en); let w9 = sqrt(KOK90.x * KOK90.x + 0.25 * en * en);
  for (var i = 0; i < 4; i++) { let n = f32(i); let g = gur(vec2f(p.y / 9.0, n * 7.3), t); if (k58 > 0.0) { a += koCiz(L58[i], s, p.y, w5, n, g); } if (k90 > 0.0 && i < 3) { b += koCiz(L90[i], s, p.y, w9, n + 5.0, g); } }
  a *= k58 * vec3f(KOK58.x / w5, 1.0, KOK58.x / w5); b *= k90 * vec3f(KOK90.x / w9, 1.0, KOK90.x / w9);
  let ko = KOK58.y * a.x + KOK90.y * b.x; let kr = KOK58.z * a.y + KOK90.z * b.y; o.oyuk *= exp(0.6 * kr - ko); o.kan *= exp(0.35 * ko - 1.3 * kr); o.melanin *= exp(-0.5 * kr); o.parlak *= exp(-0.8 * ko);
  let e = (KOK58.w * a.z + KOK90.w * b.z); /* yükseklik −D·e; s, u' ile ters */ o.egim.x += select(-1.0, 1.0, sag) * e; return o;
}
