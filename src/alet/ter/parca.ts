/**
 * TER PARÇASI (ad 'ter'; sırada havadan sonra, sudan önce). İlk gerekte bez listesini kartta kurar (≤ 65.536), sonra her kare iki küçük hesap: `birles`, `adim` (ter.wgsl). 21 °C'de ne bellek ne geçiş.
 * Verdiği: `terH` (deri hattı boncuğu bundan çizer), `suEk` (film), `damlaEk` (0,06 mm³'ü aşan boncuk), `kumasEk` (boyundan yakaya). Aldığı: `isiH`.a, `gerinimH`.w, `damlaNo`, `konumH`, `normalH`, hava metni varsa `havaOku`.
 * Akı: bezin gerçek akısı 0,019 mm³/dk; yükselişte ×14, dengede ×3 (yoksa boncuk dakikalar sürer). Gözle seçilen boncuklar öncü bezlerden (liste.ts `oncuAdim`); ötekiler deriyi nemlendirir. Yüzdeki su `SEL`i geçince akı kısılır. Serinleyince ~1 sn'de kesilir, kalan film ve boncuk 20–25 sn'de kurur.
 */
import { Hesap, type Kaynaklar } from '../../cizici/boru.ts';
import type { Bag } from '../../ortak/gpu.ts';
import type { AletKare, Ortam, Parca, ParcaKur } from '../tur.ts';
import { isiHaritaCanli } from '../isi/harita.ts';
import { AKAN_ENCOK, AkanTer, yollariKur } from './akan.ts';
import { AKI, BN, canli, DENGE, ENCOK, HIZLI, KURU_SN, listeAdim, NEM, NEM_ILK, payDokusu, PN, SEL, terHaritaAdim, type TerHarita, TN } from './liste.ts';
import TER from './ter.wgsl?raw';

const BOL = Object.fromEntries(TER.split(/^\/\/# /m).slice(1).map((p) => { const i = p.indexOf('\n'); return [p.slice(0, i).trim(), p.slice(i + 1)]; })) as Record<'ortak' | 'topla' | 'birles' | 'adim' | 'iz', string>;
const LISTE = 16 + 4095 * 16, yum = (a: number, b: number, x: number): number => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }, gercek = (b: Bag | undefined): b is GPUBuffer => b instanceof GPUBuffer && b.size > 4096;

export class Ter implements Parca {
  readonly ad = 'ter' as const; readonly tepeMs = 0.5; readonly ekler: Parca['ekler'] = []; private kalan = 0; private tTer = 0; private tNem = 0; private onceki = 0; private onNem = 0; private soguk = 0; private guc = 0; private borc = 0; /** boynun ıslaklığı: 16.–23. terleme saniyesinde dolar, serinleyince ~14 sn'de söner */ private boy = 0; /** ter görünümünün payı (TerU.giris) */ private giris = 0; /** yüzdeki su, gecikmeli ortalaması; çarpan suyun yıkaması 1 → 0 */ private suOrt = 0; private yika = 0; private kareNo = 0; private atla = false; /** akan damlalar ve izleri */ readonly akan: AkanTer;
  /** açıkken kart kaynakları; `n` bez sayısı */ b: { n: number; k: Kaynaklar; bayt: number } | null = null; private readonly U: GPUBuffer; /** ölçü: defterli hat, sayaçlar */ readonly say: GPUBuffer | null;
  private constructor(private readonly o: Ortam, private readonly h: Record<'sayim' | 'topla' | 'birles' | 'adim' | 'iz', Hesap>, readonly H: TerHarita, olcu: boolean) { this.akan = new AkanTer(yollariKur(o.kafa, H)); this.U = o.g.duzgun(64); this.say = olcu ? o.g.tampon(64) : null; }
  static async kur(o: Ortam, olcu = false): Promise<Ter> {
    const { g } = o, hava = o.metin.hava, yel = hava ? `${hava}\nfn yel(P: vec3f) -> f32 { return min(length(havaOku(P).xyz), 6.0); }\n` : 'fn yel(P: vec3f) -> f32 { return 0.0; }\n', olc = (s: string): string => (olcu ? s.replaceAll('//SAY ', '') : s), sz = ['konumH', 'normalH'], y = isiHaritaCanli(o.kafa).then((h) => canli(terHaritaAdim(o.kafa, h.yer)));
    const [sayim, topla, birles, adim, iz] = await Promise.all([Hesap.kur(g, 'ter_sayim', BOL.ortak + BOL.topla, { SAY: 'true' }), Hesap.kur(g, 'ter_topla', BOL.ortak + BOL.topla, { SAY: 'false' }), Hesap.kur(g, 'ter_birles', BOL.ortak + olc(BOL.birles), {}, 'cs', sz), Hesap.kur(g, 'ter_adim', BOL.ortak + yel + olc(BOL.adim), {}, 'cs', sz), Hesap.kur(g, 'ter_iz', BOL.iz)]);
    return new Ter(o, { sayim, topla, birles, adim, iz }, await y, olcu);
  }
  get etkin(): boolean { return !!this.b && this.kalan > 0; }
  async ac(): Promise<void> {
    if (this.b) return; const { g, k } = this.o, { h, H } = this, T = GPUTextureUsage, payT = g.doku([PN, PN], 'rgba8unorm', { usage: T.TEXTURE_BINDING | T.COPY_DST }), dug = k.dDug instanceof GPUBuffer && k.dA instanceof GPUBuffer, bos: GPUBuffer[] = [], gec = (n: number): GPUBuffer => { const b = g.tampon(n); bos.push(b); return b; };
    const dA = dug ? k.dA : (() => { const b = g.duzgun(new Float32Array([400, 2048, 400 / 2048, 1])); bos.push(b); return b; })(), dDug = dug ? k.dDug : gec(16), is = (ad: 'sayim' | 'topla', q: Kaynaklar): void => { const e = g.d.createCommandEncoder(); h[ad].is(e, { payT, dDug, dA, ...q }, BN / 8, BN / 8); g.d.queue.submit([e.finish()]); };
    // Say → kutu başlarını topla → doldur → kimlikleri işlemcide ver.
    const blok = g.tampon(4 * (BN * BN + 1)), bir = gec(16); let kat = 1, n = 0, B = new Uint32Array(0); for (let t = 0; t < 3; t++) { g.d.queue.writeTexture({ texture: payT }, payDokusu(H, kat), { bytesPerRow: 4 * PN }, [PN, PN]); is('sayim', { blok, ham: bir }); B = new Uint32Array(await g.oku(blok)); n = 0; for (let i = 0; i < BN * BN; i++) { const m = B[i]; B[i] = n; n += m; } B[BN * BN] = n; if (n <= ENCOK) break; kat *= (0.97 * ENCOK) / n; }
    g.d.queue.writeBuffer(blok, 0, B); const ham = gec(4 * Math.max(4, n)); is('topla', { blok, ham }); const L = await canli(listeAdim(H, new Uint32Array(await g.oku(ham), 0, n))), liste = g.tampon(L);
    const q: Kaynaklar = { liste, blok, hal: g.tampon(8 * n), gelen: g.tampon(4 * n), terH: g.doku([TN, TN + PN], 'r32uint', { usage: T.TEXTURE_BINDING | T.STORAGE_BINDING | T.COPY_SRC | T.COPY_DST, label: 'terH' }), suEk: g.tampon(4 * TN * TN), damlaEk: g.tampon(LISTE), kumasEk: g.tampon(LISTE), izB: g.tampon(8 * AKAN_ENCOK) };
    this.akan.sifirla(); payT.destroy(); for (const b of bos) b.destroy(); this.b = { n, k: q, bayt: 20 * n + 4 * BN * BN + 4 * TN * (2 * TN + PN) + 2 * LISTE + 8 * AKAN_ENCOK }; this.tTer = this.onceki = this.guc = this.borc = this.boy = this.giris = this.yika = 0; this.kalan = KURU_SN; this.ver();
  }
  /** Haritaları ortağa koyar. Kar da aynı kuyrukları kullanır: onunki takılıysa ona yazılır, o bırakınca bizimki geri gelir. */
  private ver(): void { const { o, b } = this; if (!b) return; if (o.k.terH !== b.k.terH) o.paylas('terH', b.k.terH); for (const ad of ['suEk', 'damlaEk', 'kumasEk'] as const) if (!gercek(o.k[ad])) o.paylas(ad, b.k[ad]); }
  adim(q: AletKare): void {
    const { b, o, h } = this; if (!b) return; const { ter, nem } = q.isi, ist = ter > 0 || nem > 0; if (ist) this.kalan = KURU_SN; else if (this.kalan <= 0) return; else this.kalan -= q.dt; this.ver();
    this.borc += Math.min(q.dt, 0.1); this.atla = !!q.kol?.su?.atis && !this.atla; if (this.atla) return; const dt = this.borc; this.borc = 0; // atış anında iki karede bir
    // Yükselirken hızlı, 13–22 sn arasında dengeye iner; ısı düşerken yarım saniyede kesilir.
    const inis = ter < this.onceki - 0.02 * dt; this.onceki = ter; /* serinliyor: nem işareti 30 sn daha söner; beklenmez, akı kesilir ve yüz kurumaya başlar */ const iner = ter < 0.2 && nem < this.onNem - 0.002 * dt; this.onNem = nem; this.soguk = Math.max(0, Math.min(1, this.soguk + (iner || !ist ? dt / 0.8 : -dt / 0.4))); this.guc = Math.max(0, Math.min(1, this.guc + (inis ? -dt / 0.6 : dt / 0.8))); this.tTer = ter > 0.3 ? this.tTer + dt : Math.max(0, this.tTer - 2 * dt); this.tNem = nem > 0.02 ? this.tNem + dt : Math.max(0, this.tNem - 0.2 * dt);
    /* su özeti 1–3 kare geriden gelir: karede kalan yerin dörtte biri verilir, tavan aşılmaz */ const acik = gercek(o.k.damlaNo), su = o.parca('su') as unknown as { su?: { kuru: number; son?: { adet: number; film: number; damla: number } | null } } | undefined, dolu = su?.su?.son ? 1 - 0.9 * yum(SEL[0], SEL[1], su.su.son.film + su.su.son.damla) : 1, kat = dolu * (HIZLI + (DENGE - HIZLI) * yum(9, 20, this.tTer)), nemKat = dolu * (NEM_ILK + (1 - NEM_ILK) * yum(1.8, 4.5, this.tNem));
    if (su?.su) su.su.kuru = 1 + 13 * this.soguk ** 2; /* serinleyince film ve boncuk 20–25 sn'de kurur */
    { /* bardak çarptı: yüzdeki su bir anda artar (ter saniyede en çok ~100 mm³ verir) */ const s = su?.su?.son ? su.su.son.film + su.su.son.damla : 0; if (s > this.suOrt + 400) this.yika = 1; else this.yika = Math.max(0, this.yika - dt / 1.2); this.suOrt += (s - this.suOrt) * (1 - Math.exp(-dt / 0.8)); }
    /* akan terin eşiği yaşla iner: 90'da ter payı 0,45 */ const esik = 0.55 * (1 - 0.5 * yum(58, 85, q.yas));
    { const h = q.cocuk > 0 || ter < esik ? 0 : yum(16, 23, this.tTer) * (1 - 0.6 * yum(65, 85, q.yas)) * (0.5 + 0.5 * yum(28, 50, q.yas)); this.boy += Math.max(-dt / 14, Math.min(dt / 2, h - this.boy)); if (q.cocuk > 0) this.boy = 0; }
    // Akan ter: ilki ~5. sn'de alnın yanından, sonra 2,5–4 sn'de bir başka yerden; çocukta yok.
    const izN = q.cocuk > 0 ? 0 : this.akan.adim(dt, this.guc > 0.3 && ter > esik, 1 + 0.25 * this.soguk, q.yas > 75, this.yika > 0.4);
    this.giris = Math.min(1, this.giris + dt / 1.2); const f = new Float32Array(16), u = new Uint32Array(f.buffer); f[0] = dt; u[1] = ++this.kareNo; u[2] = b.n; f[3] = this.yika; f.set([AKI * kat * this.guc * (q.cocuk > 0 ? 2 * Math.max(ter, 0.25) * (ter > 0 ? 1 : 0) /* 14. sn'de ~0,65, 25'te ~0,9 mm */ : ter), NEM * nemKat * nem * (1 - this.soguk) * (q.cocuk > 0 ? 0.25 : 1), this.guc > 0 ? ter : 0, Math.min(1, 1.03 * ter ** 1.05), 1 + 1.8 * this.soguk, q.cocuk, q.cocuk > 0 ? 6 : 0, this.boy, this.giris], 4); o.g.d.queue.writeBuffer(this.U, 0, f);
    const K: Kaynaklar = { ...o.k, ...b.k, suEk: o.k.suEk, damlaEk: o.k.damlaEk, kumasEk: o.k.kumasEk, U: this.U, terY: b.k.terH, ...(this.say ? { say: this.say } : {}) }; h.birles.is(q.e, K, b.n / 64); h.adim.is(q.e, K, b.n / 64); if (izN > 0) { o.g.d.queue.writeBuffer(b.k.izB as GPUBuffer, 0, this.akan.liste, 0, 2 * (izN + 1)); h.iz.is(q.e, K, izN / 64); }
    if (!acik) { q.e.clearBuffer(o.k.suEk as GPUBuffer); q.e.clearBuffer(o.k.damlaEk as GPUBuffer, 0, 16); } // su kapalı: birikip açılınca boşalmasın
  }
  birak(): void { const { b, o } = this; if (!b) return; { const su = o.parca('su') as unknown as { su?: { kuru: number } } | undefined; if (su?.su) su.su.kuru = 1; } this.b = null; this.kalan = 0; for (const ad of ['terH', 'suEk', 'damlaEk', 'kumasEk'] as const) if (o.k[ad] === b.k[ad]) o.paylas(ad, null); void o.g.bitti().then(() => { for (const x of Object.values(b.k)) (x as GPUBuffer | GPUTexture).destroy(); }); }
  mb(): number { return (this.b?.bayt ?? 0) / 1048576; }
}
const kur: ParcaKur = (o) => Ter.kur(o);
export default kur;
