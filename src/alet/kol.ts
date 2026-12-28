/**
 * ALET KOLU: işaretçi → elde duran aletin yeri, yönü, çalışması. Saf: kart yok, saat yok; süre yalnız `adim(dt)`den gelir, girdiler karede bir işlenir.
 * İmleç aletin değil, değdiği yerin yeridir: alet yana çekik durur, bakılan yeri örtmez. NİŞAN İMLECİN KENDİSİDİR: aynı karede, süzgeçsiz; yalnız aletin gövdesi yaylıdır, peşinden gelir. Bardak basılan yere gider: el savrulurken imleç nereye kaçarsa kaçsın. Giriş ve çıkış (`elde`) ağzın yerine burada katılır, çizen ayrıca kaydırmaz.
 * Klavye: `bas(NaN, NaN, false)` aleti olduğu yerde çalıştırır; basılıyken `kaydir` feneri yüzün çevresinde gezdirir.
 */
import { ekle, ic, kis, RAD, uz, Yay, yum } from '../sayfa/hesap_kucuk.ts';
import type { V3 } from '../sozlesme/kafa.ts';
import { BARDAK, eksenAci, type Poz } from '../su/bardak.ts';
import { cocukPay, type AletAd, type AletHal, type AletKolu, type Atim } from './tur.ts';

/** en yakın, olağan, en uzak, m */ const UZAK: Record<AletAd, [number, number, number]> = { fener: [0.16, 0.35, 0.9], su: [0.2, 0.2, 0.2], fon: [0.12, 0.22, 0.4], tuy: [0.04, 0.05, 0.08] };
/** Savurma eşiği ve doyduğu yer, ekran yüksekliği / sn. */ const SAVUR = [1.6, 5] as const, SU_HIZ = [2.2, 3.8] as const;
/** Bardakta bu kadar kısa basış, imleç kaymış da olsa, basılan yere atar; uzunu döker, sn. */ const ATIS_TIK = 0.35, /** nişan derinliğinin yayı (rad/sn): burnun kenarında sıçramasın; ekrandaki yer bundan etkilenmez */ DERIN_W = 70, /** fener bırakılınca ışığın imlece dönüşü, sn */ DON = 0.15, /** bundan az gezen basış, süresi ne olursa olsun, tıktır (ekran yüksekliği); ağız bu kadar eğilince su dökülür, artık atılmaz */ SABIT = 0.04, DOKER = 0.45, /** yüzü ıskalayan basış bu uzaklıklarda deri arar, ekran yüksekliği */ ARA_R = [0.012, 0.025, 0.045, 0.07, 0.1];
const EMNIYET = 0.055, TIK = 0.2, TIK_PX = 4, PARMAK_PX = 56, /** serpinti: basış arası, sn; ml; 10 sn'de en çok basış */ SERP = { ara: 0.51, ml: 0.3, sn: 10.02, en: 10 }, /** bir geçişten sonra bu sürede en çok bir geçiş daha */ GECIS = 1.12, GOZ = new Set<string>(['goz', 'kapak', 'kapakici', 'gozalti', 'kazayagi']);
type Is = { t: 'bas'; x: number; y: number; dok: boolean } | { t: 'oyna'; x: number; y: number } | { t: 'birak'; iptal: boolean } | { t: 'cik' } | { t: 'teker'; kat: number } | { t: 'kaydir'; dx: number; dy: number } | { t: 'sec'; ad: AletAd | null; hemen: boolean };
type Ornek = { t: number; x: number; y: number };
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t, birim = (v: V3): V3 => ekle([0, 0, 0], v, 1 / (uz(v) || 1)), cikis = (t: number): number => 1 - (1 - t) ** 3;

/** `boyPx`: tuvalin yüksekliği, CSS pikseli (parmak payı ve kısa tık bununla ölçülür). */
/** `yalnizBasinca`: atılan bardağın yerine yenisi yalnız basınca gelir (`?kayit=1`), fare kıpırdayınca değil. */
export function aletKoluKur(boyPx: () => number = () => 844, yalnizBasinca = false): AletKolu {
  const sira: Is[] = []; let T = 0, ad: AletAd | null = null, istenen: AletAd | null = null, elde = 0, eldeHiz = 1 / 0.18, taze = true;
  // İşaretçi (−1…1), ona eklenen kayma, süzülmüş nişan. Hızlar ekran yüksekliği / sn.
  let c: [number, number] | null = null, kay: [number, number] = [0, 0], suz: [number, number] = [0, 0], once: [number, number] = [0, 0], hizS = 0, tepeS = 0, yumusak = 0, parmak = false;
  // Basış
  let basili = false, /** düğme gerçekten basılı (alet değişirken `basili` düşer) */ tutulu = false, basT = 0, yol = 0, kis0: [number, number] = [0, 0], son0: [number, number] = [0, 0], dur = 0; let iz: Ornek[] = [];
  let D = 0.35; const dy = new Yay(0.35), derin = new Yay(1.4), /** nişanınki */ derinN = new Yay(1.4), yan = new Yay(65), dik = new Yay(-12), arka = new Yay(0), kaldir = new Yay(0); let taraf = 1, /** çocukta fönün duruşu; ikisi arasında gidip gelmesin */ fonNo = -1;
  /** basılan yer (dünya), savrulan su oraya gider */ let basYer: V3 | null = null, /** o andaki göz: kamera yürüdüyse ekran noktası artık o deri değildir */ basO: V3 | null = null, /** basılan ekran noktası */ basN: [number, number] | null = null, /** fener bırakıldı: kaymanın imlece dönüşü, kalan sn */ donT = 0;
  let gez: [number, number] = [0, 0], kilitli = false, P0: V3 | null = null, hiz: V3 = [0, 0, 0], guc = 0;
  let yanik = false, yakIste = false, /** elden bırakılınca söndü: yeniden yanması için son geçişler eskimeli */ indi = false; const gecisler: number[] = [], serpler: number[] = [];
  let kip: 'bardak' | 'serpinti' = 'bardak', evre: 'hazir' | 'savur' | 'bos' = 'hazir', evreT = 0, dok = 0, dolu = 1, sayi = 0, /** atıştan sonra el aşağıda: yeni bardak istendi mi; o arada gezilen yol; dokunup kaldırdı, gelince atılsın */ bardakIste = false, gezdi = 0, gelinceAt = false, sonYuz: V3 | null = null;

  const gecisSay = (): number => { while (gecisler.length && T - gecisler[0] >= GECIS) gecisler.shift(); return gecisler.length; };
  const yeni = (a: AletAd | null, yas: number): void => { ad = a; taze = true; basili = false; guc = 0; gez = [0, 0]; kilitli = false; kay = [0, 0]; iz = []; hizS = tepeS = 0; dok = 0; dolu = 1; evre = 'hazir'; evreT = 0; gelinceAt = false; P0 = null; sonYuz = basYer = null; donT = 0; yakIste = a === 'fener'; if (a) { D = UZAK[a][1]; dy.x = D; dy.v = 0; } kip = cocukPay(yas) > 0 ? 'serpinti' : 'bardak'; };

  return {
    sec: (a, hemen) => void sira.push({ t: 'sec', ad: a, hemen }), bas: (x, y, dok) => void sira.push({ t: 'bas', x, y, dok }), oyna: (x, y) => void sira.push({ t: 'oyna', x, y }), birak: (iptal = false) => void sira.push({ t: 'birak', iptal }),
    cik: () => void sira.push({ t: 'cik' }), teker: (kat) => void sira.push({ t: 'teker', kat }), kaydir: (dx, dy) => void sira.push({ t: 'kaydir', dx, dy }),
    adim(dt, g): AletHal | null {
      T += dt; const cp = cocukPay(g.yas), { o, d: ort } = g.isin(0, 0), ex = ekle(g.isin(1, 0).d, ort, -1), ey = ekle(g.isin(0, 1).d, ort, -1), tx = uz(ex) || 1, ty = uz(ey) || 1, oran = tx / ty, boy = Math.max(200, boyPx());
      const ekranda = (Q: V3): [number, number] => { const r = ekle(Q, o, -1), z = ic(r, g.ileri); return [(ic(r, g.sag) - z * ic(ort, g.sag)) / (z * tx), (ic(r, g.ust) - z * ic(ort, g.ust)) / (z * ty)]; }, isinAt = (x: number, y: number): V3 => { const q = g.isin(x, y).d; return ekle([0, 0, 0], q, 1 / (ic(q, g.ileri) || 1)); };
      /** iki ekran yeri arası, ekran yüksekliği */ const boyu = (dx: number, dY: number): number => Math.hypot(dx * oran, dY) / 2;
      let tik = false, bitti = false, basti = false; const gor = (x: number, y: number): [number, number] => [x, y + (parmak ? (2 * PARMAK_PX) / boy : 0)];
      const oynat = (x: number, y: number): void => {
        const n = gor(x, y); if (!c) { const e = ekranda(ekle(ekle(g.bas, g.sag, 0.05), g.ust, -0.025)); c = [e[0] + kay[0], e[1] + kay[1]]; kay = [0, 0]; suz = taze ? [...c] : suz; yumusak = 0.3; }
        const m = boyu(n[0] - c[0], n[1] - c[1]); if (evre === 'bos' && evreT > 0.62) gezdi += m; if (basili) yol += m; else if (m) { const s = Math.exp(-m / 0.08); kay = [kay[0] * s, kay[1] * s]; gez = [gez[0] * s, gez[1] * s]; }
        if (basili) donT = 0; if (basili && ad === 'fener') { const X = (n[0] - c[0]) * oran, Y = n[1] - c[1]; if (kilitli || boyu(n[0] - kis0[0], n[1] - kis0[1]) * boy >= TIK_PX) { kilitli = true; gez = [gez[0] + 100 * X, gez[1] + 70 * Y]; } kay = [kay[0] - (n[0] - c[0]), kay[1] - (n[1] - c[1])]; }
        c = n;
      };
      for (const q of sira.splice(0)) {
        if (q.t === 'sec') { if (q.ad === istenen && q.ad === ad) continue; tutulu = false; istenen = q.ad; eldeHiz = q.hemen ? 1e6 : 1 / 0.18; }
        else if (!ad && q.t !== 'oyna' && q.t !== 'cik') continue;
        else if (q.t === 'oyna') oynat(q.x, q.y);
        else if (q.t === 'bas') { if (basili) continue; tutulu = true; parmak = q.dok; if (Number.isFinite(q.x)) { if (q.dok) yumusak = 0.3; oynat(q.x, q.y); } basili = basti = true; basT = yol = dur = 0; kis0 = son0 = c ? [...c] : [0, 0]; iz = []; kilitli = false; }
        else if (q.t === 'birak') { tutulu = false; if (!basili) continue; basili = false; bitti = !q.iptal; tik = bitti && basT < TIK && boyu((c?.[0] ?? 0) - kis0[0], (c?.[1] ?? 0) - kis0[1]) * boy < TIK_PX && yol * boy < 3 * TIK_PX; if (ad === 'fener' && kilitli && (kay[0] || kay[1])) donT = DON; }
        else if (q.t === 'cik') { basili = tutulu = false; }
        else if (q.t === 'teker') { if (basili && ad) D = kis(D * q.kat, UZAK[ad][0], UZAK[ad][2]); }
        else if (basili && ad === 'fener') { gez = [gez[0] + 750 * q.dx, gez[1] + 750 * q.dy]; kilitli = true; }
        else { const z = Math.max(0.2, derin.x); kay = [kay[0] + q.dx / (z * tx), kay[1] + q.dy / (z * ty)]; }
      }
      if (basili) basT += dt;
      if (donT > 0) { const k = Math.max(0, donT - dt) / donT, e = k * k * k; kay = [kay[0] * e, kay[1] * e]; donT = Math.max(0, donT - dt); } // ışık imlece döner: hızlı başlar, yumuşak biter

      // Giriş, çıkış, değişme. Yanan fener, ışık bir saniyede ikiden çok değişmesin diye gerekirse biraz bekleyip çıkar.
      if (ad !== istenen) { if (!ad || elde <= 0) { yeni(istenen, g.yas); elde = 0; } else if (!(ad === 'fener' && yanik && gecisSay() >= 2)) { if (yanik) { yanik = false; indi = true; gecisler.push(T); } elde = Math.max(0, elde - dt * eldeHiz); basili = false; if (!elde) { yeni(istenen, g.yas); if (istenen && tutulu) { basili = basti = true; basT = yol = dur = 0; kis0 = son0 = c ? [...c] : [0, 0]; } } } }
      if (!ad) return null;
      const suda = ad === 'su', cocukKip = cp > 0 ? 'serpinti' : 'bardak', degisir = suda && kip !== cocukKip; if (degisir && elde <= 0) { kip = cocukKip; evre = 'hazir'; dolu = 1; dok = 0; }
      if (ad === istenen) { const insin = suda && (kip !== cocukKip || (evre === 'bos' && !bardakIste)); elde = kis(elde + (insin ? -dt / 0.16 : dt * (evre === 'bos' ? 2 : eldeHiz))); }
      const calisir = ad === istenen && !(suda && kip !== cocukKip);

      // Nişan imlecin kendisi; gövde süzülmüş imleci izler (yavaşta titremez, hızda geri kalmaz).
      const bas0 = c ?? ekranda(ekle(ekle(g.bas, g.sag, 0.05), g.ust, -0.025)), sinir = (v: number): number => kis(v, -1.2, 1.2), nx = sinir(bas0[0] + kay[0]), ny = sinir(bas0[1] + kay[1]); kay = [nx - bas0[0], ny - bas0[1]];
      if (taze) { suz = [nx, ny]; hizS = tepeS = 0; } else { const h = boyu(nx - once[0], ny - once[1]) / Math.max(dt, 1e-3); hizS += (Math.min(h, 6) - hizS) * (1 - Math.exp(-dt / 0.03)); yumusak = Math.max(0, yumusak - dt); const fc = yumusak > 0 ? 3.5 : 2 + 12 * hizS, a = 1 - Math.exp(-2 * Math.PI * fc * dt); suz = [suz[0] + a * (nx - suz[0]), suz[1] + a * (ny - suz[1])]; } tepeS = Math.max(hizS, tepeS * Math.exp(-dt / 0.35)); once = [nx, ny];
      const orta = ic(ekle(g.bas, o, -1), g.ileri); let yon0 = isinAt(nx, ny), vur = g.vur(o, yon0); const v0 = vur;
      // Çocukta suyun nişanı göze düşmez: en yakın güvenli deriye kayar, gözün altına basıldıysa yanağa, yoksa alna (göz bölgesinin 1 cm ötesi). Alet yumuşak gelir, nişan hemen.
      let kalk = 0; if (suda && cp > 0 && vur && GOZ.has(vur.bolge)) { let az = 99; for (const yn of [1, -1]) for (let k = 1; k <= 16; k++) { const v = g.vur(o, ekle(yon0, g.ust, (0.005 * yn * k) / orta)); if (v && GOZ.has(v.bolge)) continue; const s = g.vur(o, ekle(yon0, g.ust, (0.005 * yn * (k + 2)) / orta)), h = s && !GOZ.has(s.bolge) ? s : yn > 0 ? v : null; /* aşağıya ancak pay da güvenliyse */ if (k < az && (yn > 0 || (h && h.bolge !== 'govde'))) { az = k; kalk = yn * (k + 2); vur = h; } break; } }
      const altta = isinAt(...suz); if (kalk) yon0 = ekle(yon0, g.ust, (0.005 * kalk) / orta); if (taze) kaldir.x = 0.005 * kalk; else kaldir.git(0.005 * kalk, 12, dt);
      const z0 = vur ? ic(ekle(vur.yer, o, -1), g.ileri) : orta; if (taze) { derin.x = z0; derin.v = 0; } else derin.git(z0, 12, dt); if (taze) { derinN.x = z0; derinN.v = 0; } else derinN.git(z0, DERIN_W, dt); /** Basılan ekran noktasının altındaki deri; ıskaladıysa ona en yakın deri. */ const basilan = (): V3 | null => { if (!basN) return v0 && v0.yer; const [X, Y] = basN, q = g.vur(o, isinAt(X, Y)); if (q) return q.yer; for (const R of ARA_R) for (let k = 0; k < 12; k++) { const h = g.vur(o, isinAt(X + (2 * R * Math.cos((k * Math.PI) / 6)) / oran, Y + 2 * R * Math.sin((k * Math.PI) / 6))); if (h) return h.yer; } return null; }; if (basti) { basN = c && [sinir(kis0[0] + kay[0]), sinir(kis0[1] + kay[1])]; basYer = basilan(); basO = o; }
      const H = ekle(o, yon0, derinN.x), Hel = ekle(ekle(o, altta, derin.x), g.ust, kaldir.x), r = ekle(Hel, g.bas, -1), x = ic(r, g.sag), y = ic(r, g.ust);
      if (vur && vur.bolge !== 'govde') sonYuz = vur.yer;

      // Duruş: imleç yüzde gezdikçe yana açılır; fener baştan çıkınca arkaya geçer.
      if (Math.abs(x) > ((ad === 'fon' || (suda && cp <= 0)) && !taze ? 0.055 : 0.02)) taraf = Math.sign(x); const bosta = ad === 'fener' && !vur ? yum(0.07, 0.19, Math.hypot(x, y)) : 0; if (taze) { arka.x = bosta; arka.v = 0; } else arka.git(bosta, 9, dt);
      const w = kis(arka.x), g0 = ad === 'fener' ? gez : [0, 0]; let hy = ad === 'fon' ? taraf * (62 + 14 * kis(Math.abs(x) / 0.08)) /* fön yandan tutulur: 20°'de gövdesi yüzün yarısını kapatıyordu */ : kis(lerp(20 + 45 * kis(x / 0.08, -1, 1), taraf * 138, w) + g0[0], -145, 145), hd = kis(lerp(-12 + 20 * kis(y / 0.1, -1, 1), 30 * kis(y / 0.14, -1, 1), w) + g0[1], -45, 45);
      if (suda && cp <= 0) { const s = (0.9 * derin.x * tx - taraf * x - BARDAK.dis) / dy.x; hy = taraf * kis(Math.asin(kis(s, 0, 1)) / RAD, 18, 46 + 10 * kis(Math.abs(x) / 0.08)); hd = kis(hd, -12, 0); } /* bardak yüzle aynı derinliğe yakın, yana çekik; dar ekranda kadrajın içinde kalır */
      if (ad === 'fon' && cp > 0) { /* Çocukta fön 25 cm'de durur; 62°'de geniş pencerede kıyıda, dikeyde kadrajın dışında kalıyordu. Duruş aranır: lüle kadrajda, yüzün önünde değil. Genişte yandan, dikeyde yukarıdan gelir */
        const R = Math.max(dy.x, 0.25), h0 = kis(hd + 16, 6, 26); let enAz = 1e9, sec: [number, number] = [45, h0], no = 0;
        for (let i = 0; i < 7; i++) for (let k = 0; k < 7; k++) { const q = (45 - 5 * i) * RAD, h = (h0 + 7 * k) * RAD, Q = ekle(Hel, ekle(ekle(ekle([0, 0, 0], g.sag, Math.cos(h) * Math.sin(taraf * q)), g.ust, Math.sin(h)), g.ileri, -Math.cos(h) * Math.cos(q)), R), e = ekranda(Q), b = ekle(Q, g.bas, -1), ort = 1 - Math.hypot(ic(b, g.sag) / 0.115, ic(b, g.ust) / 0.155);
          const m = 10 * Math.max(0, Math.abs(e[0]) - 0.78, Math.abs(e[1]) - 0.86) + 10 * Math.max(0, ort) + 0.02 * (i + k) - (7 * i + k === fonNo ? 0.05 : 0); if (m < enAz) { enAz = m; sec = [q / RAD, h / RAD]; no = 7 * i + k; } }
        fonNo = no; hy = lerp(hy, taraf * sec[0], cp); hd = lerp(hd, sec[1], cp); }
      if (ad === 'fener') { gez = [kis(gez[0], -210, 210), kis(gez[1], -70, 70)]; if (cp > 0) hd = Math.max(hd, -10); } else if (suda && cp > 0) hd = Math.max(hd, 8); // serpinti yukarıdan: alna giden damla gözün önünden geçmez
      if (taze) { yan.x = hy; yan.v = 0; dik.x = hd; dik.v = 0; } else { const e = (55 + 80 * tepeS + (kilitli ? 150 : 0)) * Math.min(1, 0.35 / dy.x) * dt; for (const [q, h] of [[yan, hy], [dik, hd]] as const) { const x0 = q.x; q.git(h, 14, dt); if (Math.abs(q.x - x0) > e) { q.x = x0 + Math.sign(q.x - x0) * e; q.v = kis(q.v, -e / dt, e / dt); } } }
      const cy = Math.cos(yan.x * RAD), sy = Math.sin(yan.x * RAD), cd = Math.cos(dik.x * RAD), sd = Math.sin(dik.x * RAD); let u = birim(ekle(ekle(ekle([0, 0, 0], g.sag, cd * sy), g.ust, sd), g.ileri, -cd * cy));
      if (ad === 'fener' && cp > 0) { const s = Math.sin(-10 * RAD); if (u[1] < s) { const k = Math.sqrt(1 - s * s) / (Math.hypot(u[0], u[2]) || 1); u = [u[0] * k, s, u[2] * k]; } } // yüzü alttan aydınlatmaz (dünyada ölçülür: kamera alçalınca da)
      if (cp > 0 && ad === 'fon') D = Math.max(D, lerp(UZAK.fon[0], 0.25, cp)); if (suda) D = cp > 0 ? 0.3 : UZAK.su[1]; /* çocukta serpinti eskisi gibi 30 cm'den */ dy.git(D, 12, dt); if (cp > 0 && ad === 'fon') dy.x = Math.max(dy.x, lerp(UZAK.fon[0], 0.25, cp));
      let P = ekle(Hel, u, dy.x);

      // Çalışma
      let atis: Atim | null = null, serp = 0; const nis = suda && kip === 'bardak' && evre === 'hazir' && basili && dok < 0.05 && basYer ? basYer : H;
      if (ad === 'fener') {
        if (tik) yakIste = !yakIste; const n = gecisSay(), son = gecisler[gecisler.length - 1] ?? -9; if (calisir && yakIste !== yanik && elde > 0.95 && n < (indi ? 1 : 2) && T - son >= 0.51) { yanik = yakIste; indi = false; gecisler.push(T); }
        guc = kis(guc + ((yanik ? 1 : -1) * dt) / 0.15);
      } else if (ad === 'fon') guc = basili && calisir ? Math.min(1, guc + dt / 0.4) : guc * Math.exp(-dt / 0.25) < 0.01 ? 0 : guc * Math.exp(-dt / 0.25);
      else if (ad === 'tuy') guc = kis(guc + ((basili ? 1 : -1) * dt) / 0.12);
      let poz: Poz | null = null;
      if (suda) {
        evreT += dt; if (kip === 'serpinti') { /* parmakta: ikinci parmak gelebilir (girdi.ts BIRLIKTE) */ const serpAn = parmak ? (bitti && basT < 0.18) || (basili && basT >= 0.18 && basT - dt < 0.18) : basti; while (serpler.length && T - serpler[0] >= SERP.sn) serpler.shift(); if (serpAn && calisir && elde > 0.95 && serpler.length < SERP.en && T - (serpler[serpler.length - 1] ?? -9) >= SERP.ara) { const v = g.vur(P, birim(ekle(nis, P, -1))); if (!v || !GOZ.has(v.bolge)) { serpler.push(T); serp = SERP.ml; guc = 1; } } else guc *= Math.exp(-dt / 0.09); if (guc < 0.004) guc = 0; }
        else {
          const at = (v: number, burgu: number): void => { // Su basılan yere, imlecin altına gider: baş basıştan beri kıpırdadıysa ışın yeniden atılır. Boşa basıldıysa en yakın deri, uzaksa imlecin yüzde son durduğu yer, o da yoksa başın ortası
            const h = (basO && uz(ekle(o, basO, -1)) < 1e-3 ? basilan() : null) ?? basYer ?? sonYuz ?? g.vur(o, ekle([0, 0, 0], ekle(g.bas, o, -1), 1 / orta))?.yer ?? g.bas; atis = { hedef: h, hiz: v, burgu, varis: uz(ekle(h, P, -1)) / v, tohum: ++sayi }; evre = 'savur'; evreT = 0; dok = 0; iz = []; bardakIste = gelinceAt = false; gezdi = 0; };
          if (basili || bitti) iz.push({ t: T, x: (c?.[0] ?? 0) * oran * 0.5, y: (c?.[1] ?? 0) * 0.5 }); while (iz.length > 2 && T - iz[0].t > 0.14) iz.shift();
          if (evre === 'hazir' && calisir && elde > 0.95 && cp === 0) {
            let tepe = 0, simdi = 0, vx = 0; for (let i = 1; i < iz.length; i++) { const a = iz[i - 1], b = iz[i], h = Math.max(b.t - a.t, 1e-3), v = Math.hypot(b.x - a.x, b.y - a.y) / h; if (T - b.t <= 0.09 && v > tepe) { tepe = v; vx = (b.x - a.x) / h; } simdi = v; }
            const oynadi = boyu((c?.[0] ?? 0) - son0[0], (c?.[1] ?? 0) - son0[1]) > 0.012; if (oynadi) { son0 = c ? [...c] : son0; if (dok < 0.05) dur = 0; } if (basili) dur += dt;
            const savrulur = tepe > SAVUR[0] && (bitti || simdi < 0.5 * tepe); if (bitti && !savrulur && dolu === 1 && dok < DOKER && basT >= ATIS_TIK && boyu((c?.[0] ?? 0) - kis0[0], (c?.[1] ?? 0) - kis0[1]) < SABIT) gelinceAt = true; /* dökmeye yetmeyen uzun basış da tıktır (0,35–0,8 sn arası hiçbir şey yapmıyordu): bardak doğrulunca atar */ if ((gelinceAt && dok < 0.05) || (bitti && dok < 0.05 && basT < ATIS_TIK && !savrulur)) { gelinceAt = false; const q = Math.sin(12.9898 * (sayi + 1)); at(3.2 + 0.2 * q, 0.15 * q); }
            else if (dok < 0.05 && savrulur) { const k = kis((tepe - SAVUR[0]) / (SAVUR[1] - SAVUR[0])), s = kis(vx / tepe, -1, 1); at(lerp(SU_HIZ[0], SU_HIZ[1], k), 0.35 * s); }
            else { dok = basili && dur >= 0.35 ? Math.min(1, dok + dt / 1.0) : Math.max(0, dok - dt / 0.5); if (dok > DOKER) { dolu -= (dt / 1.7) * yum(0.45, 0.9, dok); if (dolu <= 0) { evre = 'bos'; evreT = 0; bardakIste = false; gezdi = 0; } } }
          } else if (evre === 'hazir') { if (bitti && calisir && cp === 0 && boyu((c?.[0] ?? 0) - kis0[0], (c?.[1] ?? 0) - kis0[1]) < SABIT) gelinceAt = true; } // bardak daha geliyor: tık kaybolmaz
          else if (evre === 'savur' && evreT > 0.34) { evre = 'bos'; evreT = 0; dolu = 0; }
          else if (evre === 'bos') { // el aşağıda bekler: kendiliğinden dolu bardak gelmez
            if (evreT > 0.62 && !bardakIste) bardakIste = basti || gelinceAt || (!yalnizBasinca && gezdi > 0.02); if (bitti && !yalnizBasinca && boyu((c?.[0] ?? 0) - kis0[0], (c?.[1] ?? 0) - kis0[1]) < SABIT) gelinceAt = true;
            if (bardakIste && elde >= 1) { evre = 'hazir'; dolu = 1; dok = 0; basT = 1; dur = 0; iz = []; } else if (elde <= 0) dok = 0; }
          guc = yum(0, 1, dok);
        }
        // Bardak: dik durur, ağzı yüze biraz yatık. Dökerken nişanın üstüne gelir, savururken ileri atılıp geri döner.
        const yat = birim([-u[0], 0, -u[2]]), /* DÖKÜŞ YANDAN: ağız karşıya eğilince izleyici bardağın dibini görüyor, su başın arkasına iniyordu. Eğme yana döner: bardak yandan görünür, su alına düşüp yüzden akar. */ dkY = yum(0, 0.4, dok) * 0.86, yanK = kis(yan.x / 16, -1, 1), sagY = birim([g.sag[0], 0, g.sag[2]]), yatD = birim(ekle(ekle([0, 0, 0], yat, 1 - dkY), sagY, -dkY * yanK)), s = evre === 'savur' ? Math.sin(Math.PI * kis(evreT / 0.34)) : 0, ust = yum(0, 0.5, dok); if (kip === 'bardak') { const ice = birim([g.bas[0] - Hel[0], 0, g.bas[2] - Hel[2]]), U = ekle(ekle(ekle(ekle(Hel, [0, 1, 0], 0.092), yat, -0.012 * (1 - dkY)), ice, 0.022), yatD, -0.034 * dkY); /* saç çizgisinin üstü: 4,5 cm önde durunca su alna değmeden iniyordu; yandan dökerken su ağızdan 3–4 cm ileri düşer, bardak o kadar geride durur */ P = [0, 1, 2].map((i) => lerp(P[i], U[i], ust)) as V3; P = ekle(P, u, -0.09 * s); }
        const aci = kip === 'bardak' ? (8 + 110 * guc + 80 * s) * RAD : 0, /* sonunda ağız aşağı bakar: yatay kalan bardak boşalmıyor, geri çekilirken suyu havaya savuruyordu */ q = kip === 'bardak' ? eksenAci([yatD[2], 0, -yatD[0]], aci) : ([0, 0, 0, 1] as Poz['q']), e: V3 = [yatD[0] * Math.sin(aci), Math.cos(aci), yatD[2] * Math.sin(aci)]; poz = { p: P, q }; if (kip === 'bardak') poz.p = ekle(P, e, -BARDAK.boy);
      }

      // Emniyet: ağız deriye değmez. Başın ortasına, boynun eksenine ve nişana bakan ışınlar; geri itiş yalnız dışarı doğru.
      if (ad !== 'tuy') {
        const P1 = P, it = (q: V3, L: number): void => { const m = birim(q), v = g.vur(ekle(P, m, -0.3), m); if (!v) return; const a = ic(ekle(v.yer, P, -1), m); if (a < EMNIYET && a > -0.3) P = ekle(P, m, Math.max(a - EMNIYET, -L)); };
        for (let k = 0; k < 2; k++) { const m = birim(ekle(P, g.bas, -1)), h = g.vur(ekle(g.bas, m, 0.9), ekle([0, 0, 0], m, -1)); if (h) { const en = ic(ekle(h.yer, g.bas, -1), m) + EMNIYET; if (uz(ekle(P, g.bas, -1)) < en) P = ekle(g.bas, m, en); } it([g.bas[0] - P[0], 0, g.bas[2] - P[2]], 0.2); it(ekle(nis, P, -1), 0.2); }
        if (poz) poz.p = ekle(poz.p, ekle(P, P1, -1));
      }

      // Giriş: öbürleri alttan, fener yandan (alttan gelen ışık yüzü bozar).
      const gelen = 1 - cikis(elde), kayan = ad === 'fener' ? ekle([0, 0, 0], g.sag, 0.3 * gelen * (yan.x < 0 ? -1 : 1)) : ekle([0, 0, 0], g.ust, -0.42 * gelen); P = ekle(P, kayan); if (poz) poz.p = ekle(poz.p, kayan);
      const hedefHiz: V3 = P0 ? ekle([0, 0, 0], ekle(P, P0, -1), 1 / Math.max(dt, 1e-3)) : [0, 0, 0], k = 1 - Math.exp(-dt / 0.03); hiz = P0 ? ekle(hiz, ekle(hedefHiz, hiz, -1), k) : hedefHiz; P0 = P; taze = false;
      const bolge = vur ? vur.bolge : null; if (elde <= 0) guc = ad === 'fener' ? 0 : guc;
      return { ad, agiz: P, yon: birim(ekle(nis, P, -1)), nisan: nis, normal: vur ? g.normal(vur.yer) : null, bolge, yan: vur ? vur.yan : x >= 0 ? 'L' : 'R', uzak: uz(ekle(nis, P, -1)), hiz, guc, elde, ...(poz ? { su: { kip, poz, atis, serp } } : {}) };
    },
  };
}
