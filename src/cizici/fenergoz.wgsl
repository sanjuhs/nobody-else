/** FENER GÖZ ÇEVRESİNDE. Kapağın ve göz çukurunun koyuluğu stüdyo portrelerinden ölçülmüştür (yaş tablolarının ışık payı, kapalı kapağın `kpTablo`su): içinde o lambaların gölgesi de var. Fener oraya doğrudan vurunca aynı koyuluk onu da kısıyor, kapak bembeyaz derinin ortasında gri-mor bir plaka gibi duruyordu (90: L* 56, çevresi 92).
 * Fenerin gerçekten ulaştığı kadar geri alınır; kapağın boyası da çevresinin tenine yaklaşır (ince deri: kanı daha az geri gider, sıcak kalır). Deri dokusunun metnini ister (y9Tablo, ccTablo, gnTablo, kpTablo). Fener sönükken hiçbir sayı değişmez. */
const FGK = vec4f(0.90, 0.80, 0.55, 0.50); /* geri alınan pay: ışık, melanin, kan; tablonun açtığı yerden geri alınan */
const FGE = vec4f(0.05, -0.10, 0.10, 0.45); /* kapalı kapağa ek ln ışık, 8 / 24 / 58 / 90: ışığın haritadaki payında kalan koyuluk. Kart karelerinden film eğrisi ters çevrilerek: gereken toplam ~0,35 / 0,0–0,1 / 0,5 / 1,1 */
const FGA = vec4f(0.08, 0.90, 0.90, 0.0); /* fenerin aydınlığı (E/π): bu payın başladığı, bittiği yer; 90'ın alt kapağındaki kızıl bandın sönüşü */
/** Katın hemen üstündeki tenin ln kanı ve ln melanini, 8 / 24 / 58 / 90 (`kpTablo`, V = 2'nin ortalaması; sabit: tablo ikinci kez okunmaz). */ const FGKAN = vec4f(-3.98, -3.71, -3.42, -3.92); const FGMEL = vec4f(-4.69, -3.38, -3.52, -4.00);
fn fenerGozAc(d: ptr<function, Deri>, uv: vec2f, P: vec3f, N: vec3f, tohum: u32) {
  fenGoz = vec3f(1.0); if (fenerU.acik <= 0.0) { return; } let ag = dA.agr; let kp = max(kpPay, 0.0); let ac = 1.0 - smoothstep(0.30, 0.80, kpKap) * kp; var l = 0.0; var b = 0.0; var w = 0.0; var ton = vec2f(0.0);
  if (ag.w > 0.0) { let p = ag.w * y9Pay(uv) * ac; if (p > 0.004) { l += p * (1.6 * y9Tablo(uv).w - 1.2); b += p; } }
  if (ag.x > 0.0) { let p = ag.x * ccPay(uv) * ac; if (p > 0.004) { l += p * (1.6 * ccTablo(uv).w - 1.2); b += p; } }
  if (ag.y > 0.0) { let p = ag.y * gnPay(uv) * ac; if (p > 0.004) { l += p * (1.6 * gnTablo(uv).w - 1.2); b += p; } }
  if (kp * kpKap > 0.004) { let V = kpYer.y / kat58(kpYer.x); w = kp * kpKap * (1.0 - smoothstep(1.65, 2.2, V)); if (w > 0.004) { let r = kpTablo(kpYer.x, V); l = mix(l, r.x, w); ton = w * min(vec2f(dot(ag, FGKAN), dot(ag, FGMEL)) - r.yz, vec2f(0.0)); } }
  if (b + w < 0.004) { return; }
  let e = dot(fenerE(P), vec3f(0.2126, 0.7152, 0.0722)) * max(dot(N, normalize(fenerU.yer - P)), 0.0); if (e <= FGA.x) { return; } let pay = smoothstep(FGA.x, FGA.y, e * fenerGolge(P, N, tohum).x); if (pay <= 0.0) { return; }
  let y = (*d).oyuk * exp(pay * (w * dot(ag, FGE) - FGK.x * clamp(l, -0.6, 0.0) /* en derin kat çizgisi kalır */ - FGK.w * max(l, 0.0))); (*d).oyuk = min(y, 1.0); fenGoz = max(y, 1.0) * exp(pay * kp * vec3f(0.03, 0.0, -0.10)); /* kapağın yüzü leylak değil, sıcak */
  (*d).melanin *= exp(pay * FGK.y * ton.y); (*d).kan *= exp(pay * (FGK.z * ton.x - FGA.z * ag.w * max(-kpPay, 0.0) * smoothstep(3.6, 1.8, kpYer.y)));
}
