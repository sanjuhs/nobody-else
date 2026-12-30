/**
 * HUY: yüzün içindeki adam. Saf işlemci, tohumlu, saatten bağımsız, belirlenimli: içeride sabit 1/120 sn adım yürür, dışarıya aradeğer verir (60 ve 144 Hz aynı oyunu oynar).
 *   const h = new Huy(ADAM, tohum);  const c = h.adim(dt, { isaret, kamera, olay: [{ tur: 'tut', no: 0, bolge: 'yanak', yan: 'L', cek: [12, 2, 4] }] });
 * Katmanlar toplanır: gezinti (duran insanın kıpırtısı) + nefes, nabız + duruş ve tavır (sabır makinesi) + tutulma + başın yaylı tepkisi + besteler (`isler.ts`). Göz ve kırpma `canli.ts`te `Bakis`e gider.
 * Kişilik `mizac.ts`, bölge tepkileri `tepki.ts`.
 */
import type { AracGirdi, IsiHal } from '../alet/tur.ts';
import { gauss, kis, rasgele, yum } from '../goz/olcu.ts';
import type { Bolge, V3 } from '../sozlesme/kafa.ts';
import type { Kisi } from '../sozlesme/kisi.ts';
import { AletHuy, type HuyKapi } from './alet.ts';
import { HEPSI, Yaz, type Bakis_, type Beste, type SesAd } from './isler.ts';
import { EN_COK, C, Durus, Gez, KANAL_N, KAS, gecis, izDeger, kasKanal, Suzgec, type KasAd, olcu } from './kanal.ts';
import { IS_AD, KARSILIK_AD, mizacBul, type IsAd, type KarsilikAd, type Mizac } from './mizac.ts';
import { COCUK_DOKUN, COCUK_MIKRO, huyYas, type HuyYas } from './yas.ts';
import { grupBul, TAVIR, TUTULUS, type Durum, type Grup } from './tepki.ts';

/** `tut`, `bas`, `oksa` aynı `no` ile yinelenirse sürüyor demektir (çekme güncellenir); `birak` bitirir. `oksa` 0,6 sn haber gelmezse kendiliğinden biter. */
export interface DokunOlay { tur: 'tut' | 'bas' | 'saplak' | 'oksa' | 'birak'; no?: number; bolge?: Bolge; /** adamın kendi yanı */ yan?: 'L' | 'R'; /** Çekme ya da itme, mm (dünya eksenleri). */ cek?: V3; /** 0–1 */ kuvvet?: number }
export interface HuyGirdi {
  /** İşaretçinin dünya noktası (m); yoksa null. */ isaret: V3 | null; kamera: V3; /** Ekrandaki büyütmenin karşılığı olan uzaklık, m; yoksa kameranınki. */ gorunen?: number; olay?: DokunOlay[];
  /** Bu adımda çarpan su. */ su?: { miktar: number; yan?: 'L' | 'R' } | null; /** Yüzün ıslaklığı 0–1. */ islak?: number;
  /** Fön: esme yönü (dünya), şiddet 0–1. */ fon?: { yon: V3; siddet: number } | null; /** Tüyün değdiği yer. */ tuy?: { bolge: Bolge; yan?: 'L' | 'R' } | null;
  /** Gözün gördüğü akı (`Bakis` ile aynı birim; stüdyo 4·10⁴, el feneri ~10⁶). */ F?: number;
  /** Ziyaretçinin aletleri ve odanın sıcaklığı. İkisi de yokken `alet.ts` hiç kurulmaz, eski sayılar birebir; gelince `su`, `fon`, `F` yerine bunlar okunur. */ arac?: AracGirdi; isi?: IsiHal;
}
export interface HuyCikti {
  t: number; durum: Durum; /** sıkıntı 0–100 */ S: number; /** Süren işlerin adı (deneme, ses). */ is: string[];
  /** 2 × `KAS` sırası + yan (0 sol, 1 sağ): `fizik` kas numarası. 0–1, izlenen noktanın yol payı (1: `kas.ts` hedefi). */ kas: Float32Array;
  /** Çene açma derece, yana mm (+ soluna); ağız içi basınç 0–1 (1: 6000 Pa, `yanaksisir`). */ cene: number; ceneYan: number; basinc: number;
  /** Mimiğin kapak payı [sol üst, sol alt, sağ üst, sağ alt], 0 açık 1 kapalı; kırpma `Bakis`ten. */ kapak: [number, number, number, number];
  /** Derece ve mm; `boyun`: dönmenin boyundan karşılanan payı. */ bas: { sapma: number; egim: number; yatma: number; yer: V3; boyun: number };
  /** Gövde başın ardından gelir (~0,4 sn geç, payı az): yana ve öne mm, sol omza yatma ve sola dönme derece. Göğse ve omza uygulanır; baş `bas`ta tam. */ govde: { x: number; /** Solukla kalkması (omuz, yaka, tişört tek parça). */ y: number; z: number; yatma: number; sapma: number };
  /** v: akciğer doluluğu (olağan solukta 0–1, iç çekişte 2,5); akis 1/sn; omuz [sol, sağ] ve göğüs mm; kanat 0–1; ağızdan mı. */ nefes: { v: number; akis: number; omuz: [number, number]; gogus: number; kanat: number; agizdan: boolean };
  /** Boyunda damar atımı 0–1 (genliği ~0,2 mm); vuru/dk. */ nabiz: number; hiz: number; /** Âdemelması yolu 0–1 (18 mm). */ yutkunma: number;
  /** Dilin ağız tabanına çekilmesi, −1…0 (dışarı hiç çıkmaz: > 0 yok); HER: the tip up behind the upper teeth, 0 to 1 (only the puppet does that); dudak ıslaklığı, gözyaşı 0–1. */ dil: [number, number]; islakDudak: number; gozyasi: number;
  /** `Bakis`e: bakılacak nokta (null: kendi hâline bırak), sıkıntı 0–1, iki gözün yumulması, bu adımdaki olay. */ goz: { hedef: V3 | null; /** Hedef gerçek işaretçi (baş da katılır); değilse kendi kaçamak bakışı. */ isaret: boolean; sikinti: number; yum: number; olay: 'irkil' | 'kirp' | null };
  /** Yüz kızarması, 0–0,6. */ U: number; /** Soğukta boynun gerilmesi 0–1 (yalnız `isi` ile). */ boyunGer: number; ses: { ad: SesAd; guc: number }[];
}
interface Dokunus { tur: 'tut' | 'bas' | 'oksa'; grup: Grup; yan: 0 | 1; cek: V3; kuvvet: number; t0: number; son: number; ara: number; /** Başını kurtarma denemesi: başladığı an, gücü. */ kur: number; kurG: number; ek: number }
interface Suren { b: Beste; t0: number; i: number; /** kesildiği an */ kes: number; kesT: number; /** mimikten mimiğe: kas grupları ayrı ayrı bırakır (`BIRAK`); dokunuşta hepsi birden */ kademe?: boolean; /** oynama hızı: başladığı yaşınki */ hiz?: number }

/** 24 yaş tutulunca ara ara. */ const GENC_ARA = ['kikir', 'mmf', 'kikir', 'gidik', 'tekKas'] as const;
/** Mimikten mimiğe geçerken grubun bırakma gecikmesi (sn) ve süre çarpanı: göz ve kaş önce, dudak ve yanak ardından, çene sonra, baş en son. Hepsi birden sönünce yüz tek parça sıçrıyordu. */
const BIRAK: [number, number][] = Array.from({ length: KANAL_N }, (_, k) => (k < 2 * KAS.length ? (/^goz/.test(KAS[k >> 1]) ? [0, 0.85] : /^(alin|kas_|inen)/.test(KAS[k >> 1]) ? [0.03, 1] : [0.07, 1.2]) : k <= C.basinc || k === C.dil || k === C.dilYan ? [0.1, 1.45] : k < C.sap ? [0, 0.95] : k <= C.z ? [0.05, 2.1] : [0, 1.1]));
const KANAT = kasKanal('kanat_acan', 0), ELMA = kasKanal('elmacik_buyuk', 0), H = 1 / 120, DER = 180 / Math.PI, YON = (y: number): number => (y ? -1 : 1);
/** Boş duruş sayılan işler: kapak bunlarda dinlenme yerinden çok az iner. */ const BOS_AD = new Set<string>([...IS_AD.filter((a) => a !== 'uyukla'), '', 'mikro', 'tani', 'dur']);
/** Tuhaf işler: hepsi birlikte dakikada en çok bir. */ const TUHAF = new Set<IsAd>(['yanakIsir', 'agizYogur', 'uyukla', 'ceneKaydir', 'dudakBuz', 'kasinti', 'mirildan', 'gozDevir', 'esnemeYut', 'burunKiristir', 'boyunGer']);
/** Gülerek biten işler. */ const GULUS = new Set(['hatirlaGul']);
/** Yüze bakanın durakları, derece (`bakis.ts` üçgeni). */ const UCGEN = [[-1, 0.45], [1, 0.45], [0, -1.1]];
/** Aynı işin en kısa yinelenmesi, sn (t); yazılmayan 15. */
const ENAZ: Partial<Record<IsAd, number>> = { icCek: 24, hatirlaGul: 32, esnemeYut: 75, uyukla: 240, yutkun: 13, etrafaBak: 17, boyunGer: 30, omuzDuzelt: 24, gozDevir: 25, tekKas: 18, ofla: 28, mirildan: 20 };
/** Boyunun dönme merkezi (m): kuvvetin kaldıraç kolu buradan. */
const PIVOT: V3 = [0, -0.11, -0.02];

/** Gülme vuruşuyla oynayan kaslar: göz çevresi, üst dudak, yanak. */ const SARSAN = (['goz_dis', 'dudak_kaldiran', 'elmacik_buyuk'] as const).flatMap((k) => [kasKanal(k, 0), kasKanal(k, 1)]);

export class Huy {
  /** Yaşa göre karışmış mizaç. */ m: Mizac; private readonly temel: Mizac; /** Yaşın sayıları (`yas.ts`); 58'de hepsi etkisiz. */ Y: HuyYas; readonly kasN = 2 * KAS.length; /** Her sınamada kullanılabilsin: seçilen işlerin tutanağı. */ readonly tutanak: { t: number; ad: string; /** küçük işin türü */ tur?: string }[] = [];
  private readonly r: () => number; private t = 0; private art = 0; private suz = new Suzgec(); private onceki = new Float64Array(KANAL_N); private hedef = new Float64Array(KANAL_N);
  private readonly ton = new Float64Array(KANAL_N); private readonly tonV = new Float64Array(KANAL_N); private readonly tonW: Float64Array; private readonly T = new Float64Array(KANAL_N);
  private readonly gez: { k: number; g: Gez }[]; private readonly mod: Gez; /** Yakın planda baş kıpırtısının payı. */ private yk = 1; private readonly nefMod: Gez; private readonly durus: Durus; /** Tutulurken kas gücünün oynaması: donuk tepe pozu yok. */ private readonly tutMod: Gez[]; /** Tutulan ifade donmaz: her kasın gücü 0,3–1 Hz'de düzensiz dalgalanır ([kas] iki yan ortak, [KN + kas] çene, kapaklar). */ private readonly dalga: Gez[];
  private suren: Suren[] = []; private kuyruk: { t: number; yap: () => void }[] = []; private dokunus = new Map<number, Dokunus>(); private olay: DokunOlay[] = []; private su: HuyGirdi['su'] = null;
  private S = 0; private durum: Durum = 'merak'; private soguma = -9; private karsilikSon = -9; private keyif = 0; private can = 0; private bik = new Map<string, number>();
  private bosT = 1.5; /** Bundan önce yalnız küçük iş (`mikro`). */ private buyukT = 6; private sonMikro: string[] = []; private tuhafT = -40; private kirpNe = 2; /** Tarif oynarken duruş kırpması yok: kapağı tarif oynatır. */ private kirpSus = -9; private dalT = 4; private sonYon = 0;  private sonIs = new Map<string, number>(); private sonAdlar: string[] = [];
  private nef = { faz: 0, t: 0, T: 1.6, a: 0, b: 1, ver: 2.2, tut: 0.1 }; private nv = 0; private nvV = 0; private nvO = 0; private kalp = 0; private uyari = 0;
  private readonly gov = new Float64Array(4); private readonly govV = new Float64Array(4); private readonly govO = new Float64Array(4); private tb = new Float64Array(6); private tv = new Float64Array(6); private bak: { yon: Bakis_; son: number; dal?: boolean } | null = null; /** Dalıp gitmenin sırası: başka bir şey bakışı alınca artar, kalan durakları susar. */ private dalNo = 0; private dokBak = 0; /** Bestenin istediği bakışın bitişi: el bakışı onu ezmez. */ private bakBeste = 0; private birakT = -9; /** Başın süzgeç hızı: boşta 5 (ağır, yumuşak; 1 Hz üstü geçmez), tepkide 20. */ private basW = 5; private birakYan: 0 | 1 = 0; private kirpT = -9; private uTepe: { t: number; A: number }[] = [];
  private islakDudak = 0.2; private yas = 0; private gidik = 0; private isik = 0; private isaretSon = -20; private isaretYer: V3 | null = null; private yakin = -30; private fon = 0;
  private alet: AletHuy | null = null; private readonly tohum: number; private atis: AracGirdi['atis']; private carpti: AracGirdi['carpti']; private sonCarp: AracGirdi = {};
  private ses: HuyCikti['ses'] = []; private gozOlay: 'irkil' | 'kirp' | null = null; private readonly c: HuyCikti;

  constructor(kisi: Pick<Kisi, 'erkek'>, tohum: number, mizac: Mizac = mizacBul(kisi.erkek)) {
    this.tohum = tohum; this.m = this.temel = mizac; this.Y = huyYas(58, mizac); const r = this.r = rasgele(tohum ^ 0x4855_59), k = mizac.hareket; this.tonW = Float64Array.from({ length: KANAL_N }, () => 5.5 * (0.7 + 0.6 * r())); // hiçbir kas aynı anda başlayıp bitmez
    // Gezinti: kas gerginliği binde birkaç; baş iki ölçekte (ağır duruş değişimi + ince salınım). Duran başın salınımı ~0,3–0,5° (t).
    this.gez = KAS.flatMap((ad) => [0, 1].map((y) => ({ k: kasKanal(ad, y), g: new Gez(r, ['agiz_ic', 'cene_ucu', 'goz_kapak', 'gamze', 'inen'].includes(ad) ? 0.034 : 0.02, [0.9, 2.6], [1.5, 7]) })));
    for (const [q, ince] of [[C.sap, 0.16], [C.egi, 0.12], [C.yat, 0.12], [C.x, 0.4], [C.y, 0.1], [C.z, 0.4]]) this.gez.push({ k: q, g: new Gez(r, ince * k, [3, 7], [0.5, 4]) }) /* oturan insanın salınımı ağırdır: 1 Hz üstünde oynayan baş titriyor görünür */; this.durus = new Durus(r, [1.9, 1.2, 1.6, 3.2, 0.9, 4.2].map((q) => q * k)) /* oturan insan: birkaç derece, birkaç mm (t) */;
    for (const y of [0, 1]) this.gez.push({ k: C.ust + y, g: new Gez(r, 0.018, [0.5, 1.5], [0.6, 4]) }, { k: C.omuz + y, g: new Gez(r, 0.8 * k, [1, 2.4], [3, 11]) }); this.gez.push({ k: C.ceneYan, g: new Gez(r, 0.16, [0.9, 2.2], [2, 9]) }, { k: C.cene, g: new Gez(r, 0.12, [0.9, 2.2], [2, 9]) });
    this.mod = new Gez(r, 0.45, [5, 12], [2, 12]); this.nefMod = new Gez(r, 0.12, [3, 11]); { const r2 = rasgele(tohum ^ 0x6461_6c67); this.dalga = Array.from({ length: KAS.length + 2 * KAS.length + 5 }, (_, i) => new Gez(r2, i < KAS.length ? 0.065 : 0.05, [0.5, 1.3], [0, 0.4])); } this.tutMod = Array.from({ length: 8 }, () => new Gez(r, 0.2, [0.8, 1.8], [0.3, 1.6])); const M = mizac.nefes; Object.assign(this.nef, { T: M[0], ver: M[1], tut: 0.1 });
    this.c = { t: 0, durum: 'merak', S: 0, is: [], kas: new Float32Array(2 * KAS.length), cene: 0, ceneYan: 0, basinc: 0, kapak: [0, 0, 0, 0], bas: { sapma: 0, egim: 0, yatma: 0, yer: [0, 0, 0], boyun: 0.4 }, govde: { x: 0, y: 0, z: 0, yatma: 0, sapma: 0 }, nefes: { v: 0, akis: 0, omuz: [0, 0], gogus: 0, kanat: 0, agizdan: false }, nabiz: 0, hiz: mizac.nabiz, yutkunma: 0, dil: [0, 0], islakDudak: 0, gozyasi: 0, goz: { hedef: null, isaret: false, sikinti: 0, yum: 0, olay: null }, U: 0, boyunGer: 0, ses: [] };
  }
  /** Yaş kaydırıcısı: 58'de hiçbir sayı değişmez. */
  yasla(yas: number): void { this.Y = huyYas(yas, this.temel); this.m = this.Y.m; if (this.Y.cocuk > 0.5) { this.bosT = Math.min(this.bosT, this.t + 0.8); this.buyukT = Math.min(this.buyukT, this.t + 4); this.S = Math.min(this.S, 12); this.durum = 'merak'; this.uTepe = []; for (const s of this.suren) if (s.b.tepki) s.kes = s.kes < 0 ? this.t : s.kes; } }
  /** `dt` kadar ilerler; dönen nesne her çağrıda aynıdır (kopyalamadan saklama). */
  adim(dt: number, g: HuyGirdi): HuyCikti {
    if (g.olay) this.olay.push(...g.olay); if (g.su) this.su = g.su; if (g.arac || this.sonCarp.atis || this.sonCarp.carpti) this.arac(g.arac); this.art += dt; while (this.art >= H - 1e-9) { this.art -= H; this.onceki.set(this.suz.x); this.govO.set(this.gov); this.nvO = this.nv; this.ic(g); }
    const { c } = this, u = kis(this.art / H), x = (k: number): number => this.onceki[k] + (this.suz.x[k] - this.onceki[k]) * u, nv = this.nvO + (this.nv - this.nvO) * u, tutulan = [...this.dokunus.values()].some((d) => d.tur === 'tut' && TUTULUS[d.grup].agizdan);
    c.t = this.t - H + this.art; c.durum = this.durum; c.S = this.S; c.is = this.suren.filter((s) => s.kes < 0).map((s) => s.b.ad); for (let k = 0; k < c.kas.length; k++) c.kas[k] = x(k) * olcu[k >> 1] * this.Y.kas[k >> 1];
    c.cene = x(C.cene) * this.Y.cene; c.ceneYan = x(C.ceneYan) * (1 - 0.55 * kis(c.cene / 8)) /* açık ağızda çene az kayar: köşede kara boşluk kalıyordu */; c.basinc = x(C.basinc); { const { kapakAc: q, alt: p, kapakDur: r } = this.Y, k = (y: number): number => { const v = x(C.ust + y); return r * (1 - kis(v)) + (v < 0 ? v * q : v); }; c.kapak = [k(0), x(C.alt) * p, k(1), x(C.alt + 1) * p]; } c.bas.sapma = x(C.sap); c.bas.egim = x(C.egi); c.bas.yatma = x(C.yat); c.bas.yer = [x(C.x), x(C.y), x(C.z)];
    const gl = x(C.gogus) * this.Y.sars; /* gülme sarsıntısı: baş süzgecinden (6,5 rad/sn) geçerse kaybolur, doğrudan eklenir; çene yalnız ağız açıkken seker */ { const cg = this.Y.ceneGul * this.Y.sarsEs, cg0 = this.Y.ceneGul; /* az açılan genç ağızda eşik de iner: vuruş kaybolmasın */ c.cene = Math.max(0, c.cene + 0.85 * (0.4 + 0.6 * cg0) * gl * yum(1.5 * cg, 5 * cg, c.cene)); } c.bas.yer[1] += 0.2 * gl; c.bas.yer[2] -= 0.45 * gl; c.bas.egim += 0.29 * gl; for (const k of SARSAN) c.kas[k] = Math.max(0, c.kas[k] * (1 + 0.05 * gl)); for (const i of [1, 3]) if (c.kapak[i] > 0.05) c.kapak[i] = Math.max(0, c.kapak[i] + 0.035 * gl); // dudak ve yanak da vuruşla oynar
    this.kahP += ((this.kahkahada ? 1 : 0) - this.kahP) * (1 - Math.exp(-dt / 0.18)); /* 58'in eki yalnız kahkahada, yumuşak girer */ if (this.Y.elmaEk) { const e = 1 + this.Y.elmaEk * (this.Y.elmaEk < 0 ? 1 : this.kahP) * yum(2.5, 6, x(C.cene)); for (const y of [0, 1]) c.kas[ELMA + y] *= e; }
    if (this.Y.kasIc) for (const y of [0, 1]) { const ic = kasKanal('alin_ic', y); c.kas[ic] = Math.max(c.kas[ic], this.Y.kasIc * c.kas[kasKanal('alin_dis', y)]); } { const cok = this.Y.ceneCok + (this.Y.ceneEsne - this.Y.ceneCok) * this.esner, u = 0.2 * cok; if (c.cene > 4 * u) c.cene = 4 * u + u * Math.tanh((c.cene - 4 * u) / u); }
    const gv = (q: number): number => this.govO[q] + (this.gov[q] - this.govO[q]) * u; c.govde = { x: gv(0), y: 8 * Math.tanh(2.6 * nv * Math.sqrt(this.Y.nefesGor) / 8) - gl /* gülünce gövde de hoplar (kumaş üçte birini geçirir) */, z: gv(1), yatma: gv(2), sapma: gv(3) };
    c.nefes = { v: nv, akis: this.nvV, omuz: [0, 1].map((y) => 14 * Math.tanh(x(C.omuz + y) / 14) + 0.5 * gl) as [number, number] /* gülünce omuzlar da hoplar */, gogus: 3.5 * nv * this.Y.nefesGor + x(C.gogus), kanat: (c.kas[2 * 16] + c.kas[2 * 16 + 1]) / 2, agizdan: tutulan || c.cene > 5 }; c.nabiz = vuru(this.kalp); c.yutkunma = x(C.girtlak) * this.Y.girtlak; c.dil = [Math.min(0, x(C.dil)), 0]; /* DİL DIŞARI ÇIKMAZ (dudak yalama göze batıyordu): hiçbir iş, tarif ya da yayın taşması onu ileri itemez; yalnız ağzın tabanına çekilir */ c.islakDudak = this.islakDudak; c.gozyasi = this.yas; c.U = this.kizarma();
    c.goz = { hedef: this.hedefNokta(g, x(C.bakX), x(C.bakY)), isaret: g.isaret !== null && !(this.bak && this.bak.son > this.t), sikinti: kis(this.S / 100), yum: kis(this.fon * 0.4), olay: this.gozOlay }; c.ses = this.ses; this.ses = []; this.gozOlay = null; this.alet?.cikis(c); return c;
  }

  /** Bir işi elle oynat (deneme levhası, tanıtım filmi): adlar `isler.ts` HEPSI. */
  oyna(ad: string, yan?: 0 | 1): number { this.kes(0.3, true); const b = this.yap(ad, yan); this.bosT = Math.max(this.bosT, this.t + b.sure + 1); return b.sure; }
  /** Araç (mimik filmi): ifadeyi tarifle oynatır, [`Yaz` yöntemi, değerler…] listesi; rastgelesiz. `sus` sn boş iş başlamaz. */
  tarif(ad: string, l: [string, ...unknown[]][], sus = 0, cevik = false): void { this.kes(0.4, true); this.uyan(); const y = Object.assign(new Yaz(ad, this.r, this.m), { g: 1, h: 1, cevik }) as unknown as Record<string, (...a: unknown[]) => void> & Yaz; for (const [k, ...a] of l) y[k](...a); y.b.tepki = cevik; /* irkilen baş çevik */ y.b.etki.sort((a, b) => a.t - b.t); this.suren.push({ b: y.b, t0: this.t, i: 0, kes: -1, kesT: 0.28 }); this.bosT = Math.max(this.bosT, this.t + sus); if (sus) { this.kirpNe = Math.max(this.kirpNe, this.t + Math.min(sus, 5)); this.kirpSus = this.t + sus; } }

  // ————— bir iç adım
  private ic(g: HuyGirdi): void {
    const { m, T, hedef, Y } = this, t = (this.t += H); const olaylar = this.olay.splice(0); if (this.su) { this.suVur(this.su); this.su = null; } for (const o of olaylar) this.dokun(o);
    for (let i = 0; i < this.kuyruk.length; i++) if (this.kuyruk[i].t <= t) { this.kuyruk.splice(i--, 1)[0].yap(); }
    this.izle(g); this.sabret(g);
    // Tavır: dinlenme yüzü + sabır durumu + keyif + tutulma + araçlar; hepsi yavaş süzgeçten.
    T.fill(0); for (const q of this.tutMod) q.adim(H); const kas = (o: Partial<Record<KasAd, number>>, e: number, yan = 2): void => { const L = liste(o); for (let i = 0; i < L.length; i += 2) for (let y = 0; y < 2; y++) if (yan === 2 || yan === y) T[L[i] + y] += L[i + 1] * e * (yan === 2 && y !== m.yan ? 0.88 : 1); }, karsi = t < this.karsilikSon ? 0.25 : 1, tv = TAVIR[this.durum];
    kas(m.durus, 1 - 0.7 * this.keyif); this.oynak(tv.kas, karsi * m.mimik * (this.durum === 'merak' ? m.merak : 1), 0); this.oynak(tv.kas, 0.88 * karsi * m.mimik * (this.durum === 'merak' ? m.merak : 1), 1); for (const y of [0, 1]) { T[C.ust + y] += tv.ust * karsi + 0.03 * this.can * (1 - this.uyari); T[kasKanal('inen', y as 0 | 1)] += 0.08 * this.can * (1 - this.uyari); /* bezginlik kaşta, kapakta değil */ T[C.alt + y] += tv.alt * karsi; } T[C.egi] += tv.egi - 1.5 * this.can - Y.basDus; T[C.z] += tv.z + Y.basOn;
    kas(KEYIF, this.keyif * (0.4 + 0.6 * m.guler)); this.tutulma(karsi); if (g.arac || g.isi || this.alet) this.aletle(g, kas); else this.araclar(g, kas); if (!this.dokunus.size && t - this.birakT < 15 * Math.max(1, Y.toparla / 3.5)) { const e = -YON(this.birakYan) * Math.exp((this.birakT - t) / Y.toparla); T[C.sap] += 4 * e; T[C.yat] += 1.6 * e; T[C.x] += 6 * e; } // bırakılınca ortaya dönmez: çekilen yanını birkaç saniye sakınır
    
    const { ton, tonV, tonW } = this; for (let k = 0; k < KANAL_N; k++) { const w = tonW[k]; tonV[k] += H * (w * w * (T[k] - ton[k]) - 2 * w * tonV[k]); ton[k] += H * tonV[k]; hedef[k] = ton[k]; }
    this.bosDur(g); this.nefesAl(); // boş duruş, nefes
    const yk = this.yk += (0.35 + 0.65 * yum(0.25, 1, g.gorunen ?? Math.hypot(g.kamera[0], g.kamera[1], g.kamera[2] - 0.08)) - this.yk) * H / 0.8; /* yakın planda 1° bile ekranda büyük: baş durgunlaşır */ for (const { k, g: q } of this.gez) hedef[k] += q.adim(H * Y.gez) * (k >= C.sap && k <= C.z ? yk * Y.hareket : 1); this.mod.adim(H); const D = this.durus.adim(H * Y.gez); for (let q = 0; q < 6; q++) hedef[C.sap + q] += yk * Y.hareket * D[q]; if (Y.salin) { const a = Y.salin * yk, w = 6.2832 * t; hedef[C.yat] += a * 0.5 * Math.sin(0.19 * w) * (0.7 + 0.3 * Math.sin(0.043 * w)); hedef[C.egi] += a * 0.42 * Math.sin(0.27 * w + 1.1) * (0.7 + 0.3 * Math.sin(0.061 * w)); hedef[C.x] += a * 0.9 * Math.sin(0.17 * w + 0.4); } if (this.durus.yeni && this.r() < 0.3 && t > this.kirpSus) this.kirp(); // duruş değiştirirken çoğu kez kırpar
    if (this.alet) for (let k = 0, e = this.alet.ek; k < KANAL_N; k++) hedef[k] += e[k];
    // Besteler: toplanır; kesilen 0,28 sn'de söner.
    for (let i = 0; i < this.suren.length; i++) { const s = this.suren[i], q = (t - s.t0) * (s.hiz ??= Y.hiz), e = s.kes < 0 ? 1 : 1 - gecis((t - s.kes) / s.kesT); while (s.i < s.b.etki.length && s.b.etki[s.i].t <= q && s.kes < 0) this.etki(s.b.etki[s.i++], s.b.tepki); if ((s.kademe ? t - s.kes > 2.1 * s.kesT + 0.1 && s.kes >= 0 : e <= 0) || q > s.b.sure + 0.05) { this.suren.splice(i--, 1); continue; } for (const z of s.b.iz) { const [g0, c0] = BIRAK[z.k]; hedef[z.k] += (s.kademe && s.kes >= 0 ? 1 - gecis((t - s.kes - g0) / (s.kesT * c0)) : e) * izDeger(z, q); } }
    this.esner += ((this.suren.some((s) => s.b.esner && s.kes < 0) ? 1 : 0) - this.esner) * H / 0.25;
    // Tutulan ifade: kas dalgası (%5–10); dinlenme tonusuna dokunmaz.
    { const D2 = this.dalga, n = KAS.length; for (const q of D2) q.adim(H); for (let k = 0; k < 2 * n; k++) if (hedef[k] > 0.08) hedef[k] += (hedef[k] - 0.08) * (D2[k >> 1].x + D2[n + k].x); [C.cene, C.ust, C.ust + 1, C.alt, C.alt + 1].forEach((k, i) => { const v = hedef[k]; if (k === C.cene ? v > 1 : v > 0.05 && v < 0.8) hedef[k] = v * (1 + 1.4 * D2[3 * n + i].x); }); }
    // Başın yaylı tepkisi (sap, egi, yat, x, y, z).
    const F = this.cekis(); for (let q = 0; q < 6; q++) { const w = 9.5, z = t - this.birakT < 0.9 ? 0.6 : 0.8; /* bırakılınca baş öbür yana biraz kaçar, geri gelir */ this.tv[q] += H * (w * w * (F[q] - this.tb[q]) - 2 * z * w * this.tv[q]); this.tb[q] += H * this.tv[q]; hedef[C.sap + q] += this.tb[q]; }
    // Nefes ve nabız bedende: omuz, göğüs, baş, kanat (baş 0,5 mm, kanat 0,3 mm). Nabız başta ~0,1 mm.
    const v = this.nv, derin = Math.max(0, v - 1), vur = vuru(this.kalp); this.kalp = (this.kalp + H / 60 * (m.nabiz + 26 * this.uyari + 4 * (v - 0.5))) % 1; this.c.hiz = m.nabiz + 26 * this.uyari;
    for (const y of [0, 1]) { hedef[C.omuz + y] += (4.4 * v + 3 * derin) * Y.nefesGor + 1.1 * this.suz.x[C.gogus]; hedef[KANAT + y] += kis(this.nvV * 0.18, 0, 0.6); } hedef[C.y] += (0.6 * v + 0.8 * derin) * Y.nefesGor + 0.05 * vur; hedef[C.egi] += (0.18 * v + 0.6 * derin) * Y.nefesGor; // soluk omuzda, göğüstedir; baş ancak ucundan
    const cevik = this.dokunus.size > 0 || t < this.karsilikSon || t - this.birakT < 2.5 || this.suren.some((s) => s.b.tepki) || this.alet?.cevik === true; this.basW += ((cevik ? 20 : Y.basW) - this.basW) * H / (cevik ? 0.08 : 0.9); if (Y.yumTavan > 0) for (let k = 0; k < 2 * KAS.length; k++) { const v = hedef[k], e = EN_COK[k]; if (v > 0.75 * e) hedef[k] = v + Y.yumTavan * (e * (1 - 0.25 * Math.exp(3 - 4 * v / e)) - v); } this.suz.adim(H, hedef, this.basW);
    const s = this.suz.x, G = this.gov, V = this.govV; for (let q = 0; q < 4; q++) { const a = q === 0 ? 0.4 * s[C.x] + 0.6 * s[C.yat] : q === 1 ? 0.35 * s[C.z] - 0.35 * s[C.egi] : q === 2 ? 0.15 * s[C.yat] : 0.18 * s[C.sap]; V[q] += H * (14 * (a - G[q]) - 7.5 * V[q]); G[q] += H * V[q]; } // ω 3,7/sn
  }
  // ————— yardımcılar
  /** Şu an eli yüzünde olan var mı. */ get tutuluyor(): boolean { return this.dokunus.size > 0; }
  /** Boşta mı (kapağı kısılıp uykulu durmaz, `canli.ts` dinc): dokunulmuyor, tepki vermiyor, uyuklamıyor, araç yok. */ get bosta(): boolean { return !this.dokunus.size && this.t > this.karsilikSon && this.fon < 0.02 && !this.alet?.mesgul && this.suren.every((s) => BOS_AD.has(s.b.ad)); }
  /** Kapağını bilerek kapatan iş oynuyor. */ get kapatir(): boolean { return this.suren.some((s) => s.b.kapatir && s.kes < 0); }
  /** İLK İZLENİM (sayfa açılınca, yaş kaydırıcısı durunca): 3,3 sn doğrudan bakana bakar, boş iş başlamaz; 1,25 sn'de tanır: kaş ~1 mm, baş 1–2°. Tek kırpması `Bakis.karsila`da. Dokunulunca bırakır. */
  karsila(yas = false): void {
    if (this.dokunus.size) return; const t = this.t, no = ++this.dalNo, son = t + 3.3; if (!yas) { this.kes(0.25); this.kuyruk.length = 0; } /* kaydırıcı bırakılınca süren gülüş, soluk kesilmez */ this.karT = son; this.bak = { yon: 'kamera', son }; this.bakBeste = son; this.can = 0; this.bosT = Math.max(this.bosT, son); this.buyukT = Math.max(this.buyukT, t + 6); this.dalT = Math.max(this.dalT, t + 14); this.kirpNe = Math.max(this.kirpNe, t + 5);
    this.sonra(1.25, () => { if (no !== this.dalNo || this.dokunus.size) return; const y = new Yaz('tani', this.r, this.m), s = y.sans(0.5) ? 1 : -1, k = this.Y.taniKas; y.k('alin_ic', 2, 0.9 * k, 0, 0.3, 0.5, 0.8).k('alin_dis', 2, 1.1 * k, 0.02, 0.3, 0.5, 0.8).k('elmacik_buyuk', 2, 0.12 * this.m.guler, 0.1, 0.45, 0.6, 1.2).bas({ egi: -1.6, yat: 1 * s }, 0, 0.4, 0.35, 0.8); this.suren.push({ b: y.b, t0: this.t, i: 0, kes: -1, kesT: 0.28 }); });
  }
  /** Kahkahanın tepesi: `canli.ts` bu sürede başlayan kırpmayı göstermez. */ private kirpYok = -9; get kirpmasin(): boolean { return this.t < this.kirpYok; } private kahP = 0; /** Kahkahalı beste sürüyor (`kirpma` etkisini yalnız Yaz.kahkaha yazar). */ get kahkahada(): boolean { return this.suren.some((s) => s.b.etki.some((e) => 'kirpma' in e)); }
  private karT = -9;
  /** Dalgınlığı biter: gülen, tepki veren adam boşluğa bakmaz, bakana döner. */ private uyan(): void { this.dalNo++; if (this.bak && this.bak.son > this.t && (this.bak.dal || Array.isArray(this.bak.yon) && !this.dokunus.size)) this.bak = this.farede ? null : { yon: 'kamera', son: this.t + this.u(1.2, 2) }; }
  /** İmleç oynuyor: boş işler bakışı ondan koparmaz (selam bakışı 2 sn bakanda tutuyordu, imleç izlenmiyor görünüyordu). */ private get farede(): boolean { return this.isaretYer !== null && !this.dokunus.size && this.t - this.isaretSon < 0.7; }
  /** Yaş kaydırıcısı sürükleniyor: bakan yüzde kalır; süren iş kesilmez, boş işin yana bakışı yok sayılır. */ yasOyna(): void { if (this.t < 0.1 || this.dokunus.size) return; const son = this.t + 0.6; if (this.t > this.yasSon) this.dalNo++; this.yasSon = son; if (!this.bak || this.bak.yon !== 'kamera' || this.bak.son < son) this.bak = { yon: 'kamera', son }; this.dalT = Math.max(this.dalT, son + 8); } private yasSon = -9;
  /** Besteyi başlat. */
  private yap(ad: string, yan: 0 | 1 = this.r() < 0.5 ? 0 : 1, g = 1): Beste { if (GULUS.has(ad) || !(IS_AD as readonly string[]).includes(ad)) this.uyan(); const y = new Yaz(ad, this.r, this.m, g); HEPSI[ad](y, { yan, can: this.can }); y.b.etki.sort((a, b) => a.t - b.t); this.suren.push({ b: y.b, t0: this.t, i: 0, kes: -1, kesT: 0.28 }); y.b.asil = y.b.sure / this.Y.hiz; y.b.tepki = !(IS_AD as readonly string[]).includes(ad) && ad !== 'selam' && ad !== 'oh'; if ((IS_AD as readonly string[]).includes(ad)) this.eslik(y); this.tutanak.push({ t: this.t, ad }); this.sonIs.set(ad, this.t); this.sonAdlar.push(ad); if (this.sonAdlar.length > 3) this.sonAdlar.shift(); return y.b; }
  /** Hiçbir parça tek başına oynamaz: işin kendi yazmadığı yere eşlik (kaş, baş, bakış, kırpma); ağzı oynarken başı duran adam kukladır. */
  private eslik(y: Yaz): void {
    const K = new Set(y.b.iz.map((z) => z.k)), s = Math.max(0.7, y.b.sure), t = y.u(0.02, 0.18), yan = y.sans(0.5) ? 1 : -1; if (![kasKanal('alin_ic', 0), kasKanal('alin_dis', 0), kasKanal('alin_dis', 1), kasKanal('inen', 0)].some((k) => K.has(k))) y.k(y.sans(0.6) ? 'alin_dis' : 'inen', y.sans(0.5) ? 2 : y.yanSec(0.7), y.u(0.28, 0.5), t, 0.3, s * 0.35, 0.6);
    if (!K.has(C.sap) && !K.has(C.yat)) y.bas({ sap: yan * y.u(0.2, 0.8), yat: -yan * y.u(0.1, 0.7), egi: K.has(C.egi) ? 0 : -y.u(0.2, 0.8) }, t, 0.9, s * 0.4, 1.4); if (!y.b.etki.some((e) => 'bak' in e) && y.sans(0.3)) y.bak(t, [yan * y.u(3, 9), -y.u(1, 7)], Math.min(1.8, s * y.u(0.5, 0.9))); if (!y.b.etki.some((e) => 'kirp' in e) && y.sans(0.6)) y.kirp(y.u(0.1, 0.6) * s);
  }
  /** Esniyor mu, 0–1 yumuşak. */ private esner = 0;
  private kes(sure = 0.28, kademe = false): void { this.kirpYok = -9; for (const s of this.suren) if (s.kes < 0) { s.kes = this.t; s.kesT = sure; s.kademe = kademe; } }
  /** İstenen kırpmalar 1 sn'den sık gelmez (irkilme ayrı). */
  private kirp(): void { if (this.t - this.kirpT > 1) { this.kirpT = this.t; this.kirpNe = Math.max(this.kirpNe, this.t + this.u(2.5, 5)); this.gozOlay ??= 'kirp'; } }
  private sonra(sn: number, yap: () => void): void { this.kuyruk.push({ t: this.t + sn, yap }); }
  private u(a: number, b: number): number { return a + (b - a) * this.r(); }
  private etki(e: Beste['etki'][number], tepki = false): void {
    if ('bak' in e && !tepki) { if (Array.isArray(e.bak) && (this.farede || this.t < Math.max(this.karT, this.yasSon))) return; if (this.farede) e = { ...e, sure: Math.min(e.sure, 0.45) }; }
    if ('ses' in e) this.ses.push({ ad: e.ses, guc: e.guc }); else if ('kirp' in e) this.kirp(); else if ('kirpma' in e) this.kirpYok = this.t + e.kirpma; else if ('bak' in e) { this.dalNo++; this.bak = { yon: e.bak, son: this.t + e.sure }; this.bakBeste = this.t + e.sure; } else if ('nefes' in e) { const n = e.nefes; this.nef = { faz: 0, t: 0, T: n.al, a: this.nv, b: n.A, ver: n.ver, tut: n.tut }; }
    else if ('islat' in e) this.islakDudak = e.islat; else if ('keyif' in e) this.keyif = Math.min(1, this.keyif + e.keyif); else if ('yas' in e) this.yas = Math.max(this.yas, e.yas); else if ('S' in e) this.S = Math.min(this.S, e.S);
  }
  /** Göz nereye? Bestenin istediği yön, dokunulunca o yan / kamera, yoksa işaretçi. */
  private hedefNokta(g: HuyGirdi, bx: number, by: number): V3 | null {
    const b = this.bak && this.bak.son > this.t ? this.bak.yon : null, dev = Math.abs(bx) + Math.abs(by) > 0.6; const o: V3 = [0, 0.017, 0.0746]; if (!b && !dev) { const p = this.alet?.leke ?? g.isaret; if (!p) return null; const q = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], L0 = Math.hypot(...q); q[2] += (1 - yum(0.16, 0.28, L0)) * (Math.max(q[2], 2.2 * Math.abs(q[0]), 1.5 * Math.abs(q[1]), 0.02) - q[2]); /* kulağındaki el göz düzleminin arkasında: göz ucuyla (≤ 24°) bakar */ const L = Math.hypot(...q) || 1, enAz = 0.12 + 0.2 * yum(0.02, 0.06, Math.abs(q[0])); return L0 >= 0.28 && L >= enAz ? p : [o[0] + q[0] / L * Math.max(L, enAz), o[1] + q[1] / L * Math.max(L, enAz), o[2] + q[2] / L * Math.max(L, enAz)]; } // yüzünün yanındaki ele şaşı bakmaz (burnunun ucundakine biraz)
    // Bakılan yerde de durak durak gezer (0,3–0,7 sn): yüzde göz–göz–ağız, başka yerde ±1,5°. Yer değişince bir kare null: `Bakis` sıçramayı düzgün izleme sanıp kaymasın.
    const d = [g.kamera[0] - o[0], g.kamera[1] - o[1], g.kamera[2] - o[2]], uz = Math.max(0.5, Math.hypot(d[0], d[1], d[2])), q = b && b !== 'kamera' ? [...b] : [0, 0], du = b === 'kamera' && !this.dokunus.size && this.t > this.karsilikSon ? 0.8 * this.Y.gozDur : 0.45 /* bakanın yüzünde durağı uzun: arada `Bakis` 0,2–0,6°'lik küçük sıçramalar yapar; hep 2°'lik atlayış kukla gibiydi */, n = b ? Math.floor(this.t / du + 0.45 * Math.sin(1.7 * this.t)) : 0, r1 = Math.abs(Math.sin(12.9898 * n) * 43758.5453) % 1, r2 = Math.abs(Math.sin(78.233 * n) * 24634.6345) % 1;
    if (b === 'kamera') { const u = UCGEN[Math.floor(3 * r1)]; q[0] += u[0]; q[1] += u[1]; } else if (b) { q[0] += 3 * r1 - 1.5; q[1] += 2 * r2 - 1; } if (q[0] !== this.sonYon) { this.sonYon = q[0]; if (b) return null; }
    const f = 8.2 * this.t, w = 0.21 / uz; // hedef sabit hızla (30 mm/sn) küçük daire çizer: `Bakis` 20 mm/sn'den yavaşı durmuş sayar, üç duruşta bıkar ve bakılacak yeri bırakır
    const x = Math.atan2(d[0], d[2]) + (q[0] + bx + w * Math.sin(f)) / DER, y = Math.atan2(d[1], Math.hypot(d[0], d[2])) + (q[1] + by + w * Math.cos(f)) / DER; return [o[0] + uz * Math.sin(x) * Math.cos(y), o[1] + uz * Math.sin(y), o[2] + uz * Math.cos(x) * Math.cos(y)];
  }
  /** Utanma / öfke: 5 sn'de başlar, 12'de doruk, 45'te söner. */
  private kizar(A: number): void { this.uTepe = this.uTepe.filter((q) => this.t - q.t < 90); this.uTepe.push({ t: this.t, A: A * this.m.kizar }); }
  private kizarma(): number { let U = 0; for (const q of this.uTepe) { const s = this.t - q.t; U += q.A * gecis((s - 4) / 8) * Math.exp(-Math.max(0, s - 12) / 16); } return 0.6 * (1 - Math.exp(-U / 0.6)); }

  // ————— nefes
  private nefesAl(): void {
    const n = this.nef, [al, ver, ara] = this.m.nefes; n.t += H; if (n.t >= n.T) { n.t = 0; n.faz = (n.faz + 1) % 4; const q = Math.exp(this.nefMod.adim(H) + 0.08 * gauss(this.r)) / (1 + 0.42 * this.uyari) / (this.alet?.nefK ?? 1); if (n.faz === 0) Object.assign(n, { T: al * q, a: n.b, b: (0.85 + 0.35 * this.r()) * (1 + 0.35 * this.uyari) * (this.alet?.nefD ?? 1), ver: ver * q, tut: 0.04 + 0.1 * this.r() }); else if (n.faz === 1) Object.assign(n, { T: Math.max(0.03, n.tut), a: n.b }); else if (n.faz === 2) Object.assign(n, { T: n.ver, a: n.b, b: 0.03 + 0.08 * this.r() }); else Object.assign(n, { T: Math.max(0.05, ara * q * (0.5 + this.r())), a: n.b }); }
    const u = n.t / n.T, v = n.a + (n.b - n.a) * gecis(n.faz === 2 ? u ** 0.72 : u), w = 16; this.nvV += H * (w * w * (v - this.nv) - 2 * w * this.nvV); this.nv += H * this.nvV; // verirken önce hızlı, sonu uzar
  }

  // ————— ilgi, can sıkıntısı, kıpırtı
  private izle(g: HuyGirdi): void {
    const { t, r } = this, p = g.isaret, e = this.isaretYer; if (p && (!e || Math.hypot(p[0] - e[0], p[1] - e[1], p[2] - e[2]) > 0.004)) { const uzun = t - this.isaretSon; this.isaretYer = [...p]; this.isaretSon = t; if (uzun > 0.7 && this.bak && !this.dokunus.size && t > this.karsilikSon && t > this.karT && !this.suren.some((s) => s.b.tepki)) this.bak.son = Math.min(this.bak.son, t + this.u(0.05, 0.2)); if (uzun > 10 && !this.dokunus.size && t > 1 && t > this.karT && t > this.karsilikSon && r() < 0.8) { if (this.suren.some((s) => s.b.ad === 'uyukla' && t - s.t0 < s.b.sure * 0.7)) { this.kes(0.2); this.gozOlay = 'irkil'; this.sonra(0.1, () => this.yap('selam', undefined, 1.3)); } else if (this.S < 25) this.sonra(this.u(0.25, 0.5), () => this.yap('selam')); else this.sonra(0.3, () => this.yap('gozKis')); this.bosT = Math.max(this.bosT, t + 2); } }
    const ilgi = this.dokunus.size > 0 || t - this.isaretSon < 4 || t < this.karsilikSon; this.can = kis(this.can + H * (ilgi ? -this.can / 3 : (1 - this.can) / 70)); this.keyif *= 1 - H / this.Y.keyifSon; this.yas *= 1 - H / 9; this.islakDudak += (0.15 - this.islakDudak) * H / 12;
    const gerilim = kis((this.S - 20) / 60) * 0.8 + (this.dokunus.size ? 0.25 : 0); this.uyari += (kis(gerilim) - this.uyari) * H / (gerilim > this.uyari ? 1.2 : 7); for (const [k, n] of this.bik) this.bik.set(k, n * (1 - H / 25));
    // Kamera burnunun dibine girince bir kez kaşını kaldırır.
    const uz = Math.hypot(g.kamera[0], g.kamera[1], g.kamera[2] - 0.08); if (uz < 0.4 && t - this.yakin > 25 && !this.dokunus.size && t > 2) { this.yakin = t; this.sonra(0.5, () => this.yap(this.S > 20 ? 'gozKis' : 'tekKas')); } else if (uz < 0.4) this.yakin = Math.max(this.yakin, t - 20);
  }
  private bosDur(g: HuyGirdi): void {
    const { t, r, m } = this; if (t > this.kirpNe) { this.kirp(); this.kirpNe = t + kis(6.6 * Math.exp(0.42 * gauss(r)), 1.8, 13) * this.Y.kirpAra * (this.alet?.kirpK ?? 1); } if (t > this.dalT) this.dal(); if (this.dokunus.size || t < this.karsilikSon || t < this.bosT) return;
    if (t < this.buyukT || r() < 0.2) { this.mikro(); return; }
    const islak = g.islak ?? 0, ilgili = t - this.isaretSon < 2.5, agir = this.suren.some((s) => s.b.agir && s.kes < 0), A: [IsAd, number][] = IS_AD.map((ad) => {
      const gecen = t - (this.sonIs.get(ad) ?? -this.u(5, 60)), enaz = ENAZ[ad] ?? 30; let w = m.isler[ad] * yum(enaz, 2.2 * enaz, gecen); if (gecen < enaz || this.sonAdlar.includes(ad) || (TUHAF.has(ad) && t - this.tuhafT < 60)) return [ad, 0];
      if (ad === 'esnemeYut') w *= this.can > 0.3 && !ilgili ? 1 + 3 * this.can : 0.08; if (ad === 'uyukla') w *= this.can > 0.85 && !ilgili ? 2.5 : 0; if (ad === 'etrafaBak') w *= ilgili ? 0.25 : 0.7 + this.can; if (ad === 'icCek' || ad === 'ofla') w *= 0.7 + this.can + (this.S > 20 ? 0.8 : 0);
      if (ilgili && (ad === 'gozKis' || ad === 'basEgip' || ad === 'kasKaldir' || ad === 'tekKas')) w *= 1.7; if (this.S > 20) { if (ad === 'hatirlaGul') w *= 0.15; if (ad === 'mirildan' || ad === 'gozDevir' || ad === 'burunKiristir') w *= 2; } if (this.keyif > 0.3) { if (ad === 'hatirlaGul') w *= 2; if (ad === 'mirildan' || ad === 'icCek') w *= 0.4; } if (islak > 0.2 && (ad === 'burunCek' || ad === 'burunKiristir')) w *= 1 + 2 * islak; return [ad, w];
    }), top = A.reduce((s, a) => s + a[1], 0); let q = r() * top; const ad = top > 0 ? A.find((a) => (q -= a[1]) <= 0)?.[0] : undefined; if (!ad) { this.bosT = t + 0.8; return; }
    if (agir && r() < 0.7) { this.bosT = t + this.u(0.3, 1); return; } if (TUHAF.has(ad)) this.tuhafT = t; const b = this.yap(ad, undefined, 0.8 + 0.2 * r()), ara = kis(m.aralik[0] * Math.exp(m.aralik[1] * gauss(r) + 0.4 * this.mod.x), 7, 12.5) * this.Y.ara; this.buyukT = t + Math.max(b.asil! + 2, ara); this.bosT = t + b.asil! + this.u(1.2, 2.6) * this.Y.ara; // büyük işten büyük işe 7–12 sn; arada küçük mimik
  }
  /** Dalıp gitme: `Bakis`in kaçışı hep ~0,7 sn; insan arada bir yere 2–4 sn dalar (iki üç duraklı), can sıkıntısıyla sıklaşır. İmleç oynarken, dokunulurken olmaz. */
  private dal(): void {
    if (this.suren.some((s) => s.kes < 0 && (!BOS_AD.has(s.b.ad) || GULUS.has(s.b.ad)))) { this.dalT = this.t + this.u(2, 5); return; } /* gülerken, tepki verirken dalmaz: kahkahanın ortasında bakışı yana kaçıyordu */ this.dalT = this.t + this.u(30, 55) * (1 - 0.4 * this.can); if (this.dokunus.size || this.t < this.karsilikSon || this.t - this.isaretSon < 5 ) return; if (this.bak && this.bak.son > this.t) { this.dalT = this.t + 0.5; return; }
    const no = ++this.dalNo, s = this.r() < 0.5 ? -1 : 1, x = s * this.u(8, 16), y = this.r() < 0.7 ? -this.u(3, 13) : this.u(3, 9), n = this.r() < 0.5 ? 2 : 3; let q = 0; for (let i = 0; i < n; i++) { const sure = this.u(0.7, 1.7), yon: [number, number] = [x + (i ? this.u(-5, 5) : 0), y + (i ? this.u(-3, 3) : 0)]; this.sonra(q, () => { if (no === this.dalNo && !this.dokunus.size && this.t > this.karsilikSon && (!i || this.isaretSon < this.t - 3)) this.bak = { yon, son: this.t + sure + 0.05, dal: true }; }); q += sure; }
    const y2 = new Yaz('', this.r, this.m); y2.kapak(0.25 * this.u(0.1, 0.22), 0, 0.3, 0.6, q - 0.8, 0.5).k('inen', 2, 0.14, 0.3, 0.6, q - 0.8, 0.6).k(this.r() < 0.5 ? 'cene_ucu' : 'agiz_ic', 2, 0.25, 0.4, 0.5, q * 0.5, 0.7); this.suren.push({ b: y2.b, t0: this.t, i: 0, kes: -1, kesT: 0.28 }); this.sonra(q, () => { if (this.r() < 0.7) this.kirp(); });
  }
  /** Adı olmayan küçük iş: hafif gülümseme, kaş, bakış kayması, dudak bastırma, göz kısma. Son iki tür yinelenmez. Yavaş açılır, daha yavaş söner. */
  private mikro(): void {
    const y = new Yaz('mikro', this.r, this.m), s = y.sans(0.5) ? 1 : -1, tur = (['gulumse', 'kas', 'bak', 'bastir', 'kis'] as const).filter((q) => !this.sonMikro.includes(q)).map((q): [string, number] => [q, { gulumse: 0.7 + this.m.guler, kas: 1 - 0.5 * this.Y.cocuk, bak: 1, bastir: 0.6 * (1 - this.Y.cocuk), kis: 0.5 * (1 - this.Y.cocuk) }[q]]); if (this.Y.cocuk > 0.5) for (const q of Object.keys(COCUK_MIKRO) as (keyof typeof COCUK_MIKRO)[]) if (!this.sonMikro.includes(q)) tur.push([q, COCUK_MIKRO[q]]); let p = this.r() * tur.reduce((a, q) => a + q[1], 0); const ad = tur.find((q) => (p -= q[1]) <= 0)?.[0] ?? 'kas'; this.sonMikro = [ad, ...this.sonMikro].slice(0, 2);
    if (ad in COCUK_MIKRO) HEPSI[ad](y, { yan: s > 0 ? 0 : 1, can: this.can });
    else if (ad === 'gulumse') { y.yuz('gulumse', y.u(0.6, 0.95) * (0.7 + 0.6 * this.m.guler), 0, y.u(0.6, 0.8), y.u(0.8, 1.6), y.u(1.2, 1.8), 2, y.u(0.6, 0.9)); if (y.sans(0.4)) y.kirp(y.u(1.2, 2)); }
    else if (ad === 'kas') { const iki = y.sans(0.45), e = y.u(0.42, 0.75); y.k('alin_dis', iki ? 2 : y.yanSec(0.7), e, 0, y.u(0.35, 0.55), y.u(0.3, 1), y.u(0.7, 1.2)); if (iki || y.sans(0.5)) y.k('alin_ic', 2, 0.6 * e, 0.06, 0.45, y.u(0.2, 0.7), 0.9); }
    else if (ad === 'bak') { const d = y.u(1.1, 2.2), x = s * y.u(8, 15); y.bak(0, [x, y.u(-7, 5)], d).bas({ sap: 0.16 * x }, 0.12, 0.8, d * 0.6, 1.1).k('alin_dis', 2, 0.2, 0.1, 0.4, d * 0.4, 0.7); if (y.sans(0.6)) y.kirp(0.04); }
    else if (ad === 'bastir') y.k('agiz_ic', 2, y.u(0.4, 0.65), 0, 0.42, y.u(0.4, 1), 0.9).k('gamze', y.yanSec(), y.u(0.25, 0.5), 0.06, 0.45, y.u(0.4, 0.9), 0.9).k('cene_ucu', 2, y.u(0.1, 0.3), 0.05, 0.45, y.u(0.3, 0.7), 0.8);
    else y.k('goz_dis', 2, y.u(0.3, 0.45), 0, 0.4, y.u(0.5, 1.1), 0.8).kapak(0.1, 0.22, 0, 0.4, y.u(0.5, 1.1), 0.8).k('inen', 2, y.u(0.15, 0.3), 0.04, 0.45, y.u(0.4, 0.9), 0.8);
    this.suren.push({ b: y.b, t0: this.t, i: 0, kes: -1, kesT: 0.28 }); this.tutanak.push({ t: this.t, ad: 'mikro', tur: ad }); this.bosT = this.t + y.b.sure * 0.75 / this.Y.hiz + this.u(1.4, 3.6) * this.Y.ara;
  }

  // ————— dokunma
  private dokun(o: DokunOlay): void {
    if (this.Y.cocuk > 0.5 && o.tur !== 'birak') o = { ...o, tur: 'oksa' }; // çocukta dokunma tepkileri hep neşeli: gıdıklanır, güler
    const { t, m, r } = this, no = o.no ?? 0, d = this.dokunus.get(no); if (o.tur === 'birak') { if (d) { this.dokunus.delete(no); this.birakti(d); } return; }
    const grup = grupBul(o.bolge ?? 'yanak'), yan: 0 | 1 = o.yan === 'R' ? 1 : 0, U = TUTULUS[grup], anahtar = grup + yan;
    if (d && d.tur === o.tur && d.grup === grup && d.yan === yan) { if (o.cek) d.cek = o.cek; d.kuvvet = o.kuvvet ?? d.kuvvet; d.son = t; return; }
    const n = this.bik.get(anahtar) ?? 0, alis = Math.exp(-0.4 * n), kat = m.sabir * (n > 0.5 ? 1.5 : 1); this.bik.set(anahtar, n + 1); this.kes(o.tur === 'oksa' ? 0.5 : 0.22); if (d) this.dokunus.delete(no); // aynı yere yineleme ×1,5
    if (o.tur === 'saplak') { this.S += 15 * kat; this.saplak(U.yer, yan, o.kuvvet ?? 0.7, alis); this.kizar(0.16); return; }
    const yeni: Dokunus = { tur: o.tur, grup, yan, cek: o.cek ?? [0, 0, 0], kuvvet: o.kuvvet ?? 0.5, t0: t, son: t, ara: t + this.u(0.75, 1.2), kur: t + this.u(0.75, 1.15), kurG: 0.8, ek: 0 }; this.dokunus.set(no, yeni); this.S += o.tur === 'oksa' ? -3 : (o.tur === 'bas' ? 3 : 5) * kat;
    // 1. refleks: kırpma (50 ms), omuz; alıştıkça azalır.
    if (o.tur !== 'oksa') { if (r() < U.kirp * (0.45 + 0.55 * alis)) this.sonra(grup === 'goz' ? 0.05 : this.u(0.26, 0.34), () => { if (grup === 'goz' || (alis > 0.8 && r() < 0.5)) { this.gozOlay = 'irkil'; this.kirpT = this.t; } else this.kirp(); }); const y = new Yaz('', r, m, alis); y.omuz(yan ? 3 : 6, yan ? 6 : 3, 0.06, 0.18, 0.1, 0.6); if (alis > 0.6) y.k('alin_dis', 2, 0.4, 0.1, 0.16, 0.12, 0.4).k('alin_ic', 2, 0.32, 0.12, 0.17, 0.1, 0.4); this.suren.push({ b: y.b, t0: t, i: 0, kes: -1, kesT: 0.28 }); if (U.agizdan && o.tur === 'tut') this.nef = { faz: 1, t: 0, T: 0.7, a: this.nv, b: this.nv, ver: 1.6, tut: 0.7 }; }
    if (grup !== 'goz') { /* ilk 150 ms: göz açılır, kaş kalkar; kırpma ondan sonra */ const y = new Yaz('', r, m, 1), e = (this.Y.cocuk > 0.5 ? 0.8 : 1) * (0.7 + 0.3 * alis); Object.assign(y, { cevik: true, g: 1, h: this.Y.hiz }); y.kapak((this.Y.cocuk > 0.5 ? -0.24 : -0.2) * e, 0, 0.035, 0.15, 0.1, 0.38).k('alin_ic', 2, 0.55 * e, 0.06, 0.17, 0.1, 0.48).k('alin_dis', 2, 0.6 * e, 0.06, 0.17, 0.1, 0.48); if (grup === 'dudak' || grup === 'burun') y.bas({ egi: 3.2 * e, z: -4 * e }, 0.14, 0.32, 0.5, 0.8); /* ağzından, burnundan tutulan başını hafif geri atar */ this.suren.push({ b: y.b, t0: t, i: 0, kes: -1, kesT: 0.28 }); }
    // 2. bakış: önce dokunulan yana, sonra dokunana.
    this.dokBak = 0; this.bakBeste = 0; this.sonra(0.14, () => this.elBak(yeni, no));
  }
  /** Tutulurken bakış: el yanı ↔ kamera. */
  private elBak(d: Dokunus, no: number): void { if (this.dokunus.get(no) !== d) return; const q = TUTULUS[d.grup].yer, s = YON(d.yan), ele = this.dokBak++ % 2 === 0, sure = ele ? this.u(0.3, 0.7) : this.u(0.7, 1.9); if (this.t > this.karsilikSon) if (!this.bakBeste || this.bakBeste < this.t) this.bak = { yon: ele ? [d.grup === 'burun' ? s * 2 : s * kis(9 + 170 * q[0], 9, 21), kis(130 * q[1], -13, 12)] : 'kamera', son: this.t + sure }; this.sonra(sure, () => this.elBak(d, no)); }
  private birakti(d: Dokunus): void {
    if (d.tur === 'tut') { this.birakT = this.t; this.birakYan = d.yan; this.sonra(this.u(0.5, 0.9), () => this.durus.yenile()); } const sure = this.t - d.t0, U = TUTULUS[d.grup]; this.bak = { yon: 'kamera', son: this.t + this.u(1.4, 2.4) }; if (d.tur === 'oksa') { if (this.Y.cocuk > 0.5) this.cocukToparla(d, sure); this.bosT = Math.max(this.bosT, this.t + 1.5); return; } if (this.t < this.karsilikSon) return;
    const guc = kis(0.55 + 0.25 * sure + 0.03 * Math.hypot(...d.cek), 0.55, 1.15), z = U.toparla[Math.floor(this.r() * U.toparla.length)]; let t = this.u(0.16, 0.34); if (d.tur === 'bas' && sure < 0.5 && this.r() < 0.5) { this.sonra(t, () => this.bosken(() => this.yap(this.r() < 0.5 ? 'kasKaldir' : 'agizYogur', d.yan, 0.8))); this.bosT = this.t + 2.5; return; }
    for (const [i, ad] of z.entries()) { if (i && this.r() < 0.4) break; this.sonra(t, () => this.bosken(() => this.yap(ad, d.yan, guc))); t += this.u(1.5, 2.4); } if (this.S > 30 && this.r() < 0.25) { this.sonra(t, () => this.bosken(() => this.yap('mirildan', d.yan))); t += 1.6; } this.bosT = Math.max(this.bosT, this.t + t + this.u(0.4, 1.4));
  }
  /** Çocuk bırakılınca: gülüş ~0,6 sn'de iner (yüzünde takılı kalmaz), kaşını kaldırıp bakana bakar; sonra çoğu kez merak, ara sıra kısa bir gülümseme ya da bir kıkır. */
  private cocukToparla(d: Dokunus, sure: number): void {
    this.kes(0.6); this.keyif *= 0.35; const y = new Yaz('', this.r, this.m); y.k('alin_dis', 2, 0.4, 0.15, 0.3, 0.3, 0.6).k('alin_ic', 2, 0.35, 0.18, 0.3, 0.3, 0.6).kirp(0.35); this.suren.push({ b: y.b, t0: this.t, i: 0, kes: -1, kesT: 0.28 });
    const q = this.r(), son = this.u(0.9, 1.5); if (sure < 0.4 || q < 0.15) return; if (q < 0.6) this.sonra(son, () => this.bosken(() => this.yap('merakEt', d.yan, 0.85))); else if (q < 0.85) this.sonra(son, () => this.bosken(() => { const z = new Yaz('', this.r, this.m); z.yuz('gulumse', z.u(0.7, 1), 0, 0.4, z.u(0.3, 0.6), 0.7).bas({ yat: YON(d.yan) * 2 }, 0, 0.5, 0.4, 0.8); this.suren.push({ b: z.b, t0: this.t, i: 0, kes: -1, kesT: 0.28 }); })); else this.sonra(son, () => this.bosken(() => this.yap('kikir', d.yan, 0.75)));
  }
  private bosken(f: () => void): void { if (!this.dokunus.size && this.t > this.karsilikSon) f(); }
  private saplak(yer: V3, yan: 0 | 1, k: number, alis: number): void {
    const s = YON(yan) * (yer[0] > 0.01 ? 1 : 0.2), y = new Yaz('saplak', this.r, this.m, 0.6 + 0.4 * alis); this.tv[0] -= s * 130 * k; this.tv[2] -= s * 85 * k; this.tv[3] -= s * 90 * k; this.tv[1] -= 25 * k; this.sonra(0.03, () => { this.gozOlay = 'irkil'; });
    y.kapak(0.8, 0.7, 0.02, 0.09, 0.12, 0.3, yan).kapak(0.5, 0.4, 0.03, 0.1, 0.08, 0.3, (1 - yan) as 0 | 1).k('goz_dis', yan, 0.8, 0.03, 0.12, 0.3, 0.5).k('gulme', (1 - yan) as 0 | 1, 0.4, 0.06, 0.15, 0.1, 0.4).z(C.cene, 0.02, 0, 0.14, 4, 0.5, 2, 0.9, 0).yuz('saskin', 0.62, 0.34, 0.24, 0.45, 0.7).omuz(8, 8, 0.05, 0.16, 0.1, 0.7).ses(0.12, 'of', 0.6).bak(0.35, 'kamera', 2.2); this.suren.push({ b: y.b, t0: this.t, i: 0, kes: -1, kesT: 0.28 }); this.tutanak.push({ t: this.t, ad: 'saplak' });
    this.sonra(this.u(1.1, 1.5), () => this.bosken(() => this.yap(this.S > 45 ? 'homurdan' : 'ceneAcKapa', yan))); this.bosT = Math.max(this.bosT, this.t + 3.5);
  }
  private suVur(su: NonNullable<HuyGirdi['su']>): void { if (this.Y.cocuk > 0.5) { /* çocuk: gözünü yumar, güler */ if (this.t - (this.sonIs.get('gozSik') ?? -9) > 1.6) { this.kes(0.2); this.yap('gozSik'); this.sonra(0.7, () => this.bosken(() => this.yap('kikir'))); this.bosT = this.t + 3; } return; } const once = this.sonIs.get('su') ?? -9; this.S += 20 * kis(su.miktar, 0.2, 1) * this.m.sabir; this.gozOlay = 'irkil'; if (this.t - once < 1.6) return; this.kes(0.1); this.karsilikSon = this.t + 2.1; if (this.durum === 'karsilik') this.durum = 'sinir'; this.yap('su', undefined, 0.75 + 0.3 * kis(su.miktar)); this.sonra(2.15, () => this.bosken(() => this.yap(this.S > 60 ? 'silkin' : 'basSilk', undefined, 1.2))); /* karsilikSon'dan sonra; yoksa bosken yutar */ for (const [q, ad] of [[3.3, 'gozSik'], [5.2, this.r() < 0.5 ? 'burunCek' : 'burunKiristir'], [7, 'dudakBuz']] as const) this.sonra(q + this.u(0, 0.5), () => this.bosken(() => this.yap(ad))); this.kizar(0.08); this.bosT = this.t + 9; /* su akarken saniyelerce uğraşır */ }

  /** Tutulan yerin yüzü: 0,3 sn sonra başlar, çekişle büyür. Okşamada yumuşar. */
  private tutulma(karsi: number): void {
    const { t, T } = this; for (const [no, d] of this.dokunus) {
      const U = TUTULUS[d.grup], yas = (t - d.t0) * this.Y.hiz, bik = this.bik.get(d.grup + d.yan) ?? 0, q = Math.tanh(1.2 * Math.hypot(...d.cek) / U.enCok);
      if (t - d.son > 0.6) { this.dokunus.delete(no); this.birakti(d); continue; } // haber kesildi (`birak` kaçtı, pencere odağı gitti): bırakılmış say
      if (this.Y.cocuk > 0.5) { // çocuk: hemen gülümser, omzunu kaldırır, başını o yana eğer, ara ara kıkırdar
        const e = yum(0.1, 0.6, yas); this.keyif = Math.min(0.8, this.keyif + 1.2 * H); T[kasKanal('elmacik_buyuk', 0)] += 0.42 * e; T[kasKanal('elmacik_buyuk', 1)] += 0.42 * e; T[kasKanal('goz_dis', 0)] += 0.3 * e; T[kasKanal('goz_dis', 1)] += 0.3 * e; T[C.omuz + d.yan] += 7 * e; T[C.yat] += YON(d.yan) * 3.4 * e; T[C.sap] += YON(d.yan) * 3.2 * e * (d.grup === 'burun' ? 0.3 : 1); T[C.egi] -= 1.2 * e; if (d.grup === 'goz') T[C.ust + d.yan] += 0.5 * e; if (t > d.ara) { d.ara = t + this.u(1.7, 3.2); this.yap(COCUK_DOKUN[Math.floor(this.r() * COCUK_DOKUN.length)], d.yan, 0.95); } continue;
      }
      if (d.tur === 'oksa') { this.S = Math.max(0, this.S - 3 * H); const hos = (d.grup === 'cenealti' || d.grup === 'yanak' ? 1 : 0.6) * (this.S < 50 ? 1 : 0.2); this.keyif = Math.min(1, this.keyif + H * 0.16 * hos * (0.6 + this.m.guler)); const e = yum(0.5, 1.6, yas) * hos; for (const y of [0, 1]) T[C.ust + y] += 0.28 * e; T[C.yat] += YON(d.yan) * 3.2 * e * (d.grup === 'cenealti' ? 0.4 : 1); if (d.grup === 'cenealti') T[C.egi] += 3.4 * e; if (t > d.ara) { d.ara = t + this.u(3, 5.5); if (yas < 2 && this.m.guler < 0.6 && bik < 1.5) this.yap('tekKas', d.yan, 0.8); else if (this.S < 50 && yas < 14) this.yap('oh', d.yan, hos); else this.yap('ofla', d.yan); } continue; }
      const M = this.tutMod, e = yum(0.12, 0.46, yas) * (d.tur === 'bas' ? 0.4 + 0.5 * d.kuvvet : 0.5 + 0.55 * q) * karsi * this.m.mimik * (1 - 0.35 * kis((bik - 2.5) / 3)) * (1 + 0.4 * this.kurtul(d)) * this.Y.tutBurus, y2 = (1 - d.yan) as 0 | 1; this.oynak(U.ayni, e, d.yan); this.oynak(U.oteki, e, y2); T[C.ust + d.yan] += U.kapakA[0] * e * (1 + M[4].x); T[C.alt + d.yan] += U.kapakA[1] * e * (1 + M[5].x); T[C.ust + y2] += U.kapakO[0] * e; T[C.alt + y2] += U.kapakO[1] * e; T[C.cene] += U.cene * e * (1 + 1.6 * M[6].x) * (d.tur === 'tut' ? 1 : 0.3); T[C.ceneYan] += YON(d.yan) * (1.2 + 5 * M[7].x) * e; T[C.sap] += 7 * M[0].x * e; T[C.egi] += 5 * M[1].x * e; T[C.yat] += 6 * M[2].x * e;
      { const { tutGul: gu, tutGeri: ge } = this.Y; if (gu > 0.02) { const w = gu * yum(0.22, 0.75, yas) * karsi * (1 - 0.5 * yum(5, 12, yas)); this.keyif = Math.min(0.7, this.keyif + gu * 0.5 * H); this.oynak({ elmacik_buyuk: 0.62, goz_dis: 0.4, dudak_kaldiran: 0.22 }, w, 0); this.oynak({ elmacik_buyuk: 0.58, goz_dis: 0.4, dudak_kaldiran: 0.2 }, w, 1); T[C.cene] += 2 * w; } /* 24 güler */ if (ge > 0.02) { const w = ge * yum(0.25, 1.9, yas) * karsi; T[C.z] -= 9 * w; T[C.egi] += 2.2 * w; T[C.sap] -= YON(d.yan) * 2.2 * yum(1, 2.6, yas) * w; } /* 90 yavaşça geri çekilir */ }
      if (bik > 3) for (const y of [0, 1]) T[C.ust + y] += 0.16; // bıkkın bakış
      // Tutma sürdükçe ara ara: konuşmaya çalışır, çeker, içini çeker. Bıkınca gözünü devirir.
      if (t > d.ara && t > this.karsilikSon) { d.ara = t + this.u(1.1, 2.3); const L = bik > 3 && this.r() < 0.5 ? (['gozDevir', 'ofla', 'icCek'] as const) : this.r() < 0.75 * this.Y.tutGul ? GENC_ARA : U.ara, ad = L[Math.floor(this.r() * L.length)]; if (ad === 'cekis' && this.S < 25) this.yap('mmf', d.yan, 0.8); else if (this.sonAdlar[this.sonAdlar.length - 1] !== ad || ad === 'mmf') this.yap(ad, d.yan, 0.9); }
    }
  }
  /** Tutma tablosunu kas kas ayrı, ağır ağır oynayan güçle yazar. */
  private oynak(o: Partial<Record<KasAd, number>>, e: number, yan: number): void { const L = liste(o), M = this.tutMod; for (let i = 0; i < L.length; i += 2) { const k = L[i] + yan; this.T[k] += L[i + 1] * e * Math.max(0.3, 1 + M[k % 8].x + 0.45 * M[(k >> 1) % 7].x); } }
  /** Kurtulma denemesi: 0,3 sn'de asılır, ağır bırakır, 1,2–3 sn sonra yine dener; sıkıldıkça güçlü ve sık. 0–1. */
  private kurtul(d: Dokunus): number { const q = this.t - d.kur; if (q > 1.3) { d.kur = this.t + this.u(0.7, 2.2) * (1 - 0.4 * kis(this.S / 80)); d.kurG = this.u(0.55, 1) * (0.75 + 0.35 * kis(this.S / 60)); } return q < 0 || q > 1.3 ? 0 : d.kurG * gecis(q / 0.32) * (1 - gecis((q - 0.5) / 0.75)); }
  /** Çekişin başa etkisi: kuvvet × kaldıraç kolu (boyun merkezinden). Önce uyar (80 ms sonra), sonra direnir; sinirliyse daha çok. */
  private cekis(): number[] {
    if (!this.dokunus.size) return SIFIR; const F = [0, 0, 0, 0, 0, 0]; for (const d of this.dokunus.values()) {
      if (d.tur === 'oksa') continue; const U = TUTULUS[d.grup], s = YON(d.yan), c = [s * U.yer[0], U.yer[1], U.yer[2]], q = [c[0] - PIVOT[0], c[1] - PIVOT[1], c[2] - PIVOT[2]], yas = this.t - d.t0; let f = d.cek.map((x) => { const L = Math.hypot(...d.cek) || 1; return x / L * U.enCok * Math.tanh(L / U.enCok); }); if (d.tur === 'bas') { const L = Math.hypot(...c); f = c.map((x) => -x / L * 11 * d.kuvvet * 2); }
      const e = yum(0.06, 0.24, yas) * (1 - (0.25 + 0.4 * kis(this.S / 80)) * yum(0.7, 1.9, yas)) * U.uy * (1 - (d.tur === 'tut' ? 0.9 : 0.5) * this.kurtul(d)); F[0] += e * (q[2] * f[0] - q[0] * f[2]); F[1] -= e * (q[1] * f[2] - q[2] * f[1]); F[2] -= e * (q[0] * f[1] - q[1] * f[0]); for (let a = 0; a < 3; a++) F[3 + a] += 0.35 * e / 5 * f[a];
    } const sn = [16, 11, 14, 12, 8, 12]; return F.map((x, i) => sn[i] * Math.tanh(x / sn[i]));
  }

  // ————— araçlar
  /** Atış ve çarpma bir kez sayılır: adım düşmeyen karede saklanır; sayfa aynı nesneyi art arda verirse (kare içi alt adımlar) yinelenmez. */
  private arac(a: AracGirdi | undefined): void { if (a?.atis && a.atis !== this.sonCarp.atis) this.atis = a.atis; if (a?.carpti && a.carpti !== this.sonCarp.carpti) this.carpti = a.carpti; this.sonCarp = { atis: a?.atis, carpti: a?.carpti }; }
  /** Alet ve sıcaklık (`alet.ts`): ilk girdide kurulur. Eski yolun yalnız tüyü kalır, o da erişkinde. */
  private aletle(g: HuyGirdi, kas: Parameters<Huy['araclar']>[1]): void {
    const a = this.alet ??= new AletHuy(this.kapi(), this.tohum), v = g.arac || this.atis || this.carpti ? { ...g.arac, atis: this.atis, carpti: this.carpti } : undefined; this.atis = this.carpti = undefined;
    a.adim(v, g.isi, g.isaret, g.kamera); this.araclar({ ...g, fon: null, F: undefined, tuy: a.cocukluk > 0.5 ? null : g.arac?.tuy ?? g.tuy }, kas); this.fon = a.fonGoz;
  }
  /** Alet sürerken çocuk payı (`canli.ts`: çocukta kaş hiç inmez). */ get aletCocuk(): number { return this.alet?.cocukluk ?? 0; } /** İrkilirken başın bakışa eşliği azalır. */ get aletEs(): number { return this.alet?.esPay ?? 1; } /** Sıcakta ağır kapağın payı, mm. */ get aletKapak(): number { return this.alet?.kapakPay ?? 0; }
  private kapi(): HuyKapi {
    const h = this; return { get t() { return h.t; }, get m() { return h.m; }, get Y() { return h.Y; }, get S() { return h.S; }, set S(v) { h.S = v; }, get keyif() { return h.keyif; }, set keyif(v) { h.keyif = v; }, get solukFaz() { return h.nef.faz; }, get tutuluyor() { return h.dokunus.size > 0; },
      yaz: (ad, q = 1) => new Yaz(ad, h.r, h.m, q), ekle: (y, tepki = false) => { y.b.etki.sort((a, b) => a.t - b.t); y.b.tepki = tepki; h.suren.push({ b: y.b, t0: h.t, i: 0, kes: -1, kesT: 0.28 }); h.tutanak.push({ t: h.t, ad: y.b.ad }); return y.b; }, yap: (ad, yan, q) => h.yap(ad, yan, q), kes: (sn) => h.kes(sn), sonra: (sn, f) => h.sonra(sn, f), bosken: (f) => h.bosken(f),
      irkil: () => { h.gozOlay = 'irkil'; h.kirpT = h.t; }, kirp: () => h.kirp(), bak: (yon, sn) => { h.dalNo++; h.bak = { yon, son: h.t + sn }; h.bakBeste = h.t + sn; }, mesgul: (sn) => { h.bosT = Math.max(h.bosT, h.t + sn); h.dalT = Math.max(h.dalT, h.t + sn + 1); }, tepkide: (sn) => { h.karsilikSon = Math.max(h.karsilikSon, h.t + sn); if (h.durum === 'karsilik') h.durum = 'sinir'; }, ses: (ad, guc) => { h.ses.push({ ad, guc }); }, kizar: (A) => h.kizar(A) };
  }
  private araclar(g: HuyGirdi, kas: (o: Partial<Record<KasAd, number>>, e: number, yan?: number) => void): void {
    const { T, t, r } = this, f = g.fon, sid = f ? kis(f.siddet) : 0; this.fon += (sid - this.fon) * H / 0.12;
    if (f && this.fon > 0.02) { const q = this.fon, L = Math.hypot(...f.yon) || 1; for (const y of [0, 1]) { T[C.ust + y] += 0.45 * q; T[C.alt + y] += 0.55 * q; } kas({ goz_dis: 0.55, goz_kapak: 0.7, inen: 0.4, agiz_ic: 0.4, cene_ucu: 0.2 }, q); T[C.sap] += 9 * q * f.yon[0] / L; T[C.egi] += 4 * q * f.yon[1] / L - 2.5 * q; T[C.z] -= 8 * q; if (r() < H * 0.9 * q) this.gozOlay ??= 'kirp'; }
    // Işık: ani parlaklıkta kısar, 15 sn'de alışır.
    const F = kis(Math.log10((g.F ?? 4e4) / 1.2e5) / 1.1); this.isik += (F - this.isik) * H / (F > this.isik ? 15 : 4); const kam = Math.max(0, F - 0.55 * this.isik); if (kam > 0.01) { for (const y of [0, 1]) { T[C.ust + y] += 0.42 * kam; T[C.alt + y] += 0.55 * kam; } kas({ goz_dis: 0.55, goz_kapak: 0.75, inen: 0.6, kas_catan: 0.35, dudak_kaldiran: 0.2 }, kam); T[C.egi] -= 4 * kam; T[C.sap] += 5 * kam; this.S += 1.5 * kam * H; }
    // Tüy: burunda hapşırık birikir, boyunda / kulakta gıdıklanır, yüzde seğirir.
    const y = g.tuy; this.gidik = kis(this.gidik + H * (y ? 0.27 : -0.35), 0, 1.4); if (!y || t < this.karsilikSon || (this.dokunus.size && this.S > 50)) return; const G = grupBul(y.bolge), yan: 0 | 1 = y.yan === 'R' ? 1 : 0, q = yum(0.05, 0.8, this.gidik); this.S = Math.max(0, this.S - 1.5 * H);
    if (G === 'burun') { kas({ kanat_kaldiran: 0.6, inen: 0.3, dudak_kaldiran: 0.25, alin_ic: 0.3 }, q); for (const e of [0, 1]) T[C.ust + e] += 0.25 * q; if (this.gidik > 1) { this.gidik = -0.6; this.kes(0.4); this.yap('hapsir'); this.karsilikSon = t + 3.4; this.bosT = t + 5; } }
    else if (G === 'cenealti' || G === 'kulak') { kas({ elmacik_buyuk: 0.5, goz_dis: 0.4, agiz_ic: 0.35, gulme: 0.25 }, q); T[C.omuz + yan] += 9 * q; T[C.yat] += YON(yan) * 5 * q; if (this.gidik > 1) { this.gidik = 0.35; this.yap('gidik', yan); } }
    else { kas({ goz_dis: 0.4, dudak_kaldiran: 0.35, elmacik_buyuk: 0.25 }, q, yan); kas({ gulme: 0.35 }, q, 1 - yan); T[C.sap] -= YON(yan) * 4 * q; if (this.gidik > 0.9) { this.gidik = 0.2; this.yap('kasinti', yan, 1.2); } }
  }

  // ————— sabır makinesi
  private sabret(g: HuyGirdi): void {
    const { t, m } = this; let dokunan = false; for (const d of this.dokunus.values()) if (d.tur !== 'oksa') { dokunan = true; const q = kis(Math.hypot(...d.cek) / TUTULUS[d.grup].enCok); if (d.tur === 'tut') { this.S += m.sabir * (4 + 3 * q) * H; if (q > 0.3 && d.ek === 0) { d.ek = 1; this.S += 3 * m.sabir; } } else this.S += 1.5 * m.sabir * H; }
    if (!dokunan) this.S -= m.sogu * H; this.S = kis(this.S, 0, this.Y.cocuk > 0.5 ? 12 : t < this.soguma ? 79 : 100); if (t < this.karsilikSon) return; const S = this.S;
    if (S >= 80 && t > this.soguma) { this.karsilikVer(); return; } const d = this.durum; // eşikte 5 puanlık pay
    this.durum = d === 'merak' ? (S > 50 ? 'sinir' : S > 20 ? 'sabir' : 'merak') : d === 'sabir' ? (S > 50 ? 'sinir' : S < 15 ? 'merak' : 'sabir') : d === 'sinir' ? (S < 15 ? 'merak' : S < 40 ? 'sabir' : 'sinir') : S > 50 ? 'sinir' : S > 20 ? 'sabir' : 'merak'; if (this.durum === 'sinir' && this.r() < H / 3) this.kizar(0.06);
    // Sıkılmışken el yüzüne yaklaşırsa kendini kollar.
    if (S > 28 && !this.dokunus.size && g.isaret && Math.hypot(g.isaret[0], g.isaret[1] + 0.01, g.isaret[2] - 0.05) < 0.13) { const s = Math.sign(g.isaret[0]) || 1, k = kis((S - 28) / 30); this.tv[0] -= s * 26 * k * H * 3; this.tv[5] -= 60 * k * H * 3; }
  }
  private karsilikVer(): void {
    const { r, m, t } = this, A = KARSILIK_AD.map((ad): [KarsilikAd, number] => [ad, m.karsilik[ad] * (this.sonIs.has(ad) ? yum(15, 80, t - (this.sonIs.get(ad) ?? 0)) + 0.02 : 1)]); let q = r() * A.reduce((s, a) => s + a[1], 0); const ad = A.find((a) => (q -= a[1]) <= 0)?.[0] ?? 'homurdan', d = [...this.dokunus.values()][0];
    this.durum = 'karsilik'; this.kes(0.25); const b = this.yap(ad, d?.yan); this.karsilikSon = t + b.sure * 0.92; this.soguma = t + b.sure + 8; this.bosT = this.karsilikSon + this.u(0.6, 1.8); this.kizar(0.2); this.sonra(b.sure * 0.9, () => { this.S = Math.min(this.S, 45); }); // karşılıktan sonra S = 45, 8 sn bekleme
  }
}
/** Kas tablosu → [kanal, pay, …] (bir kez). */
const LISTE = new WeakMap<object, number[]>(); const liste = (o: Partial<Record<KasAd, number>>): number[] => { let L = LISTE.get(o); if (!L) LISTE.set(o, L = (Object.keys(o) as KasAd[]).flatMap((ad) => [kasKanal(ad, 0), o[ad] ?? 0])); return L; };
const SIFIR = [0, 0, 0, 0, 0, 0], KEYIF = { elmacik_buyuk: 0.34, goz_dis: 0.24, gulme: 0.1, goz_kapak: 0.12 };
/** Damar atımı: hızlı çıkış, yavaş iniş; dönem başında ve sonunda 0. */
const vuru = (f: number): number => { const x = f / 0.14; return x * Math.exp(1 - x) * (1 - gecis((f - 0.75) / 0.25)); };
