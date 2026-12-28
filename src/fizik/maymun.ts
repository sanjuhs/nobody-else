/**
 * MAYMUN SINAMASI, işlemci katı: tohumlu rastgele dizi (tut, çek, it, bas, bırak, yaşı kaydır ya da atlat, mimik, baş savrulması, su, ara sıra bozuk girdi) yalnız denetim kaydıyla koşar.
 *   node src/fizik/maymun.ts [--adim 20000] [--tohum 1,2,3,4]
 * Geçme: kayıt her adımda sonlu; tutuşun yolu sınırının 1,4 katını geçmez; bozuk girdi verilmeyen dizide emniyet hiç çalışmaz; her şey bırakılınca 2 sn'de kayıtta tutuş, basış, su kalmaz.
 */
import { Denetim, KARE } from './denetim.ts';
import type { YuzAg } from './ag.ts';
import type { V3 } from '../sozlesme/kafa.ts';
import type { Girdi } from '../sayfa/ileti.ts';
import type { Gpu } from '../ortak/gpu.ts';
import type { Fizik } from './kur.ts';

export interface MaymunSonuc { adim: number; bozuk: number; enTut: number; emniyet: number; kalan: number; olay: Record<string, number>; ilk: string }
export function maymunKos(y: { ag: YuzAg; veri: ConstructorParameters<typeof Denetim>[1] }, nokta: V3[], tohum: number, yas0: number, adim: number, /** arada NaN / sonsuz girdi: emniyet sınanır */ zehir = false): MaymunSonuc {
  let z = 48271 * (tohum + 1) + 11; const r = (): number => (z = (z * 48271) % 2147483647) / 2147483647, sec = <T>(l: readonly T[]): T => l[Math.floor(r() * l.length)], h = 1 / 480, d = new Denetim(y.ag, y.veri), o: MaymunSonuc = { adim: 0, bozuk: 0, enTut: 0, emniyet: 0, kalan: 0, olay: {}, ilk: '' }, say = (a: string): void => { o.olay[a] = (o.olay[a] ?? 0) + 1; };
  let yas = yas0, hedef = yas0, hiz = 0; d.yasla(yas); const yon = (): V3 => { const v = [r() - 0.5, r() - 0.5, r() - 0.5], l = Math.hypot(...v) || 1; return v.map((x) => x / l) as V3; }, cek: ({ m: V3; sn: number; t: number } | null)[] = [null, null];
  const git = (n: number): void => { for (let i = 0; i < n; i++) { // sayfa gibi: girdiler karede bir (8 alt adım)
    if (o.adim % 8 === 0) { if (hiz) { yas += Math.sign(hedef - yas) * Math.min(Math.abs(hedef - yas), hiz / 60); d.yasla(yas); if (yas === hedef) hiz = 0; } cek.forEach((c, no) => { if (!c || !d.tut[no] || d.tut[no]!.geri) return; c.t += 1 / 60; const u = Math.min(1, c.t / c.sn); d.tutCek(no, c.m.map((x) => x * u) as V3); }); }
    const k = d.adim(h); o.adim++; let kotu = -1; for (let j = 0; j < k.length; j++) if (!Number.isFinite(k[j])) { kotu = j; break; } for (const t of d.tut) if (t) o.enTut = Math.max(o.enTut, Math.hypot(...t.yer) / t.sinir); if (kotu >= 0) { o.bozuk++; if (!o.ilk) o.ilk = `adım ${o.adim}, kare[${kotu}]`; } } };
  while (o.adim < adim) {
    const a = r(), no = r() < 0.7 ? 0 : 1;
    if (a < 0.24) { say('tut'); d.tutBasla(no, sec(nokta), { kisa: r() < 0.4, R: 0.008 + 0.01 * r() }); cek[no] = { m: yon().map((x) => x * 0.05 * r()) as V3, sn: 0.05 + 0.4 * r(), t: 0 }; }
    else if (a < 0.46) { say('bırak'); d.birak(no); cek[no] = null; }
    else if (a < 0.6) { say('yaş atla'); hiz = 0; yas = hedef = sec([8, 24, 58, 90, 58, 58, 8 + 82 * r()]); d.yasla(yas); }
    else if (a < 0.72) { say('yaş kaydır'); hedef = r() < 0.4 ? 58 : 8 + 82 * r(); hiz = 20 + 400 * r(); }
    else if (a < 0.8) { say('mimik'); d.mimik(sec([{ gulumse: r() }, { kahkaha: r() }, { saskin: r() }, {}, {}]) as Parameters<Denetim['mimik']>[0], 0.5 + 3 * r()); }
    else if (a < 0.87) { say('bas'); const P = sec(nokta); if (r() < 0.6) { d.basBasla(no, P, yon()); d.basGit(no, P, yon(), 0.01 * r()); } else d.basBirak(no); }
    else if (a < 0.92) { say('su'); d.basinc(sec(nokta), yon(), 0.01 + 0.02 * r(), 4500 * r()); }
    else if (a < 0.96) { say('savrulma'); d.ivme = yon().map((x) => 30 * r() * x) as V3; }
    else if (zehir) { say('bozuk girdi'); const q = sec([NaN, Infinity, -Infinity, 1e39]), i = Math.floor(6 * r()); if (i === 0) d.ivme = [q, 0, 0]; else if (i === 1) d.kirp = [q, 0]; else if (i === 2 && d.tut[0]) d.tut[0].yer = [q, 0, 0]; else if (i === 3 && d.tut[0]) d.tut[0].hiz = [0, q, 0]; else if (i === 4) d.ceneEk = q; else d.basinc([q, 0, 0], [0, 0, 1], 0.02, 1000); }
    git(1 + Math.floor((r() < 0.5 ? 12 : 160) * r()));
  }
  d.birak(0); d.birak(1); cek.fill(null); d.basBirak(0); d.basBirak(1); d.ivme = [0, 0, 0]; d.mimik({}); git(960); const k = d.kare; o.kalan = +!!d.tut[0] + +!!d.tut[1] + +(k[KARE.tut + 3] > 0) + +(k[KARE.bas + 3] > 0) + +d.leke.some(Boolean); o.emniyet = d.bozuk; return o;
}

// --- kart katı: gerçek sayfa
/** Sahnenin burada kullanılan yüzü (`src/sayfa/sahne_isci.ts` Sahne). */
interface Sahnem { g: Gpu; fizik: Fizik | null; yas: { yas: number; git(yas: number, hemen?: boolean): void } | null; okuma: Promise<void>; girdi(g: Girdi): void; kare(dt: number): void; boyut(en: number, boy: number): void }
export interface MaymunKart { kare: number; adim: number; /** bekçinin bakışı */ bakis: number; bozuk: number; deri: number; /** en uzak düğüm, mm */ enUzak: number; konan: number; toparlanan: number; denetim: number; sonUzak: number; ters: number; kopuk: number; yer: string; olay: Record<string, number>; /** ilk bozulmadan önceki olaylar */ iz: string[]; /** zehirden sonra kaç kare bozuk kaldı */ onarim: number[]; sn: number }
export async function maymunKolu(s: Sahnem, kol: { nokta(ad: string): { x: number; y: number; mm: number }; tarif(ad: string, l: unknown): void; takili(): Promise<{ ters: number; kopuk: number; yer: string }> }, v: { tohum: number; kare: number; yas: number; noktalar: string[]; levha: Record<string, unknown>; boylar: [number, number][]; zehir?: boolean }): Promise<MaymunKart> {
  let z = 48271 * (v.tohum + 1) + 11; const r = (): number => (z = (z * 48271) % 2147483647) / 2147483647, sec = <T>(l: readonly T[]): T => l[Math.floor(r() * l.length)], f = s.fizik!, d = f.denetim, T0 = performance.now(), ks = 1.8, bas0 = { ...f.saglik }, db0 = d.bozuk;
  const o: MaymunKart = { kare: 0, adim: 0, bakis: 0, bozuk: 0, deri: 0, enUzak: 0, konan: 0, toparlanan: 0, denetim: 0, sonUzak: 0, ters: 0, kopuk: 0, yer: '', olay: {}, iz: [], onarim: [], sn: 0 }, iz: string[] = []; f.bekciAra = 0; const uyar = d.uyar; if (v.zehir) d.uyar = () => {}; let elde = false, kamera = false, x = 0, y = 0, hx = 0, hy = 0, hiz = 0.1, yas = v.yas, hedef = v.yas, yh = 0, zehirli = -1, son = f.saglik.bakis;
  const say = (a: string, ek = ''): void => { o.olay[a] = (o.olay[a] ?? 0) + 1; iz.push(`${o.kare} ${a}${ek ? ` ${ek}` : ''}`); if (iz.length > 24) iz.shift(); };
  const git = async (n: number): Promise<void> => { for (let i = 0; i < n; i++) {
    if (elde) { const ox = x, oy = y; x += Math.sign(hx - x) * Math.min(Math.abs(hx - x), hiz / ks); y += Math.sign(hy - y) * Math.min(Math.abs(hy - y), hiz); if (kamera) s.girdi({ tur: 'surukle', no: 0, dx: x - ox, dy: y - oy }); else s.girdi({ tur: 'oyna', x, y }); } if (yh) { yas += Math.sign(hedef - yas) * Math.min(Math.abs(hedef - yas), yh / 60); s.yas!.git(yas); if (yas === hedef) yh = 0; }
    const dt = sec([1 / 60, 1 / 60, 1 / 60, 1 / 60, 1 / 60, 1 / 120, 1 / 144, 1 / 30, 1 / 20, 0.1]); s.kare(dt); o.kare++; o.adim += Math.min(16, Math.round(480 * dt)); if (o.kare % 3 === 0) { await s.g.d.queue.onSubmittedWorkDone(); await s.okuma; }
    const q = f.saglik; if (q.bakis !== son) { son = q.bakis; o.bakis++; o.bozuk = Math.max(o.bozuk, q.bozuk); o.deri = Math.max(o.deri, q.deri); o.enUzak = Math.max(o.enUzak, q.enUzak); if ((q.bozuk || q.deri || q.konan > bas0.konan) && !o.iz.length) o.iz = [...iz, `${o.kare}: bozuk ${q.bozuk}, deri ${q.deri}, konan ${q.konan - bas0.konan}`]; if (zehirli >= 0 && !q.bozuk && !q.deri) { o.onarim.push(o.kare - zehirli); zehirli = -1; } } } };
  const birak = (): void => { if (elde) { s.girdi({ tur: 'birak' }); elde = false; kamera = false; } }; if (s.yas) s.yas.git(yas, true); await git(20); const t0 = await kol.takili();
  while (o.kare < v.kare) {
    const a = v.zehir && r() < 0.2 ? 0.99 : r(); if (a < 0.4) { birak(); const ad = sec(v.noktalar), n = kol.nokta(ad); x = n.x; y = n.y; s.girdi({ tur: 'oyna', x, y }); await git(2); s.girdi({ tur: 'bas', x, y, dokunmatik: r() < 0.3 }); elde = true; const yon = 2 * Math.PI * r(), L = r() < 0.2 ? 0 : 55 * r(); hx = x + (Math.cos(yon) * L * n.mm) / ks; hy = y + Math.sin(yon) * L * n.mm; hiz = (0.5 + 12 * r() * r()) * n.mm; say('tut', `${ad} ${L.toFixed(0)} mm ${((yon * 180) / Math.PI).toFixed(0)}°`); await git(1 + Math.floor(50 * r())); if (r() < 0.75) { birak(); say('bırak'); } }
    else if (a < 0.52) { yh = 0; yas = hedef = sec([8, 24, 58, 90, 58, 58, 8 + 82 * r()]); s.yas!.git(yas, true); say('yaş atla', yas.toFixed(1)); }
    else if (a < 0.68) { hedef = r() < 0.35 ? 58 : 8 + 82 * r(); yh = 20 + 500 * r(); say('yaş kaydır', `${yas.toFixed(0)} → ${hedef.toFixed(0)}`); }
    else if (a < 0.78) { const m = sec(Object.keys(v.levha)); kol.tarif(m, v.levha[m]); say('mimik', m); }
    else if (a < 0.86 && !elde) { x = y = -0.9; s.girdi({ tur: 'bas', x, y, dokunmatik: false, kamera: true }); elde = kamera = true; hx = x + 1.2 * (r() - 0.5); hy = y + 0.4 * (r() - 0.5); hiz = 0.02 + 0.1 * r(); say('kamera'); }
    else if (a < 0.9) { if (r() < 0.6) s.girdi({ tur: 'yaklas', kat: 0.6 + 0.9 * r(), x: 0, y: 0 }); else s.girdi({ tur: 'ev' }); say('yaklaş'); }
    else if (a < 0.92) { const [e, b] = sec(v.boylar); s.boyut(e, b); say('pencere', `${e}×${b}`); }
    else if (a < 0.95) { if (elde) { s.girdi({ tur: 'birak', iptal: true }); elde = false; kamera = false; } s.girdi({ tur: 'cik' }); say('çık'); }
    else if (v.zehir) { const q = sec([NaN, Infinity, 1e39]), i = Math.floor(5 * r()), n = f.k.ag.n; say('zehir', `${i} ${q}`); zehirli = o.kare; if (i === 0) { const b = new Float32Array(400).fill(q); s.g.d.queue.writeBuffer(f.U, 16 * Math.floor(r() * (n - 100)), b); } else if (i === 1) s.g.d.queue.writeBuffer(f.U, 0, new Float32Array(4 * n).fill(q)); else if (i === 2) { const t = d.tut.find(Boolean); if (t) t.yer = [q, 0, 0]; } else if (i === 3) { const b = new Float32Array(400).fill(1.5); s.g.d.queue.writeBuffer(f.U, 16 * Math.floor(r() * (n - 100)), b); } else d.tut.forEach((t) => { if (t) t.u0.fill(q); }); }
    await git(1 + Math.floor((r() < 0.6 ? 8 : 40) * r()));
  }
  birak(); s.girdi({ tur: 'cik' }); yh = 0; s.yas!.git(v.yas, true); kol.tarif('dur', [['bak', 0, 'kamera', 60]]); const ara = o.enUzak; await git(150); o.enUzak = 0; await git(20); o.sonUzak = o.enUzak; o.enUzak = Math.max(ara, o.sonUzak); const t1 = await kol.takili(); o.ters = t1.ters - t0.ters; o.kopuk = t1.kopuk - t0.kopuk; o.yer = t1.yer; f.bekciAra = 0.2; d.uyar = uyar; const q = f.saglik; o.konan = q.konan - bas0.konan; o.toparlanan = q.toparlanan - bas0.toparlanan; o.denetim = d.bozuk - db0; o.sn = (performance.now() - T0) / 1000; return o;
}
