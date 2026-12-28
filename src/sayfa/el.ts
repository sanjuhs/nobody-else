/**
 * EL: işaretçi → parmak ve tutuş. Basınca parmak değer; beklerse bastırır, deri çöker; oynarsa iki parmak kıstırır, deri fareyi izler; bırakınca kopar. İki el (iki parmak, iki yanak).
 * Saf: kart yok, saat yok. Fiziğe yalnız `Denetim` üstünden dokunur; derinin yerini (`Bulunan`) kart ~2 kare sonra verir, o arada oynayan fare kaybolmaz.
 */
import type { DokunOlay } from '../huy/huy.ts';
import { BOLGELER, type Bolge, type V3 } from '../sozlesme/kafa.ts';
import type { Bulunan } from './gecis.ts';
import { ekle, ic, kis, uz, Yay, yum } from './hesap_kucuk.ts';

/** `src/fizik/denetim.ts` Denetim'in ele açık yüzü. */
export interface Parmaklar {
  tutBasla(no: number, P: V3, o: { u?: ArrayLike<number>; kisa?: boolean; R?: number }): Bolge; tutCek(no: number, m: V3, kaldir?: number): void; birak(no: number): void; readonly tut: ({ yer: V3; sinir: number; /** tutuşun sıkılığı, 0–1 */ acik?: number } | null)[];
  basBasla(no: number, P: V3, n: V3, R?: number): void; basGit(no: number, P: V3, n: V3, derin: number): void; basBirak(no: number): void;
}
/** Bölgenin aldığı en çok basma, mm (denetim.ts `SINIR` dışarı kapalı). */
const DERIN: Partial<Record<Bolge, number>> = { yanak: 12, oluk: 9, elmacik: 4, gozalti: 3, kazayagi: 2.5, cenealti: 12, boyun: 8, cene: 5, burunucu: 5, burunkanadi: 4, burunsirti: 2, ustdudakderisi: 5, dudak: 5, kulak: 6, alin: 1.5, kasarasi: 1.5, sakak: 3, kafaderisi: 1.5, kapak: 2 };
/** Baş elin peşinden gider; eti tutan el de başla birlikte gider, yoksa baş her çekişi boşa çıkarır, yanak hiç uzamaz. Başın yolunun etten düşen payı. */ const BASTAN = 0.3; /** Adam eti tutulurken ağzını açarsa parmaklar çeneyi bu kadar izler; hiç izlemezse dudak dişin önünde asılı kalır, yanında dik bir basamak oluşur. */ const CENEYLE = 0.75;
/** Fare yalnız ekran düzleminde çeker; el ise tuttuğu eti kendine doğru da alır, dudak dışa döner. Yolun kaçta kaçı kameraya doğru: deneme çekişlerinden (dudak 14 mm aşağı, 9 mm öne). */
const ONE: Partial<Record<Bolge, number>> = { yanak: 0.2, oluk: 0.15, elmacik: 0.1, dudak: 0.64, ustdudakderisi: 0.64, kulak: 0.8, cene: 0.5, cenealti: 0.45, boyun: 0.45, alin: 0, kasarasi: 0, burunucu: 0, burunkanadi: 0, burunsirti: 0 }, ONE_ = 0.37;
/** Bırakınca parmaklar bu sürede açılır, sn: bir anda koparsa et tek karede yerine atlar, geri çarptığı görülmez. */ const ACILMA = 0.06;
/** Tutulmaz: kumaş, ağzın ve burnun içi. */ const TUTULMAZ = new Set<string>(['govde', 'agizici', 'burunici', 'kapakici']);
export const tutulur = (b: Bolge | 'goz'): boolean => !TUTULMAZ.has(b);
/** Bir karede gözün gördüğü: işaretçi ışını (ileri bileşeni 1), kamera yönü, baş uzayı ↔ dünya. `g`: noktanın gövdeye bağlılığı. */
export interface Goren { isin(x: number, y: number): { o: V3; d: V3 }; ileri: V3; /** 1 m uzakta bir pikselin boyu, m */ piksel: number; dunya(P: V3, g: number): V3; bas(m: V3, g: number): V3; govdePay(P: V3): number; /** Alt çeneyle tam giden bir noktanın şimdiki yer değiştirmesi, baş uzayı, m. */ cene?(P: V3): V3 }
interface Dokunus { kim: number; no: 0 | 1; x: number; y: number; x0: number; y0: number; evre: 'ara' | 'bas' | 'tut' | 'goz'; /** bulunduğundan beri, sn */ t: number; bolge: Bolge; yan: 'L' | 'R'; yer: Bulunan | null; u: Float32Array | null; P: V3; n: V3; g: number; /** tutuş başlarken noktanın yeri, dünya */ W0: V3; /** tekerlek: + kameraya doğru, m */ z: Yay; zHedef: number; birakti: boolean; /** bırakıldığından beri, sn */ sal: number; derin: number; soyledi: boolean; yeni: boolean; /** süzülmüş işaretçi (`suz`) ve hızı, piksel, piksel/sn */ sx: number; sy: number; hiz: number; /** noktanın çeneye bağlılığı; tutuş başlarken çenenin orada yaptığı yol */ cp: number; C0: V3 }

export class El {
  /** Ağzın içi daha çizilmiyor: dudak ve üstündeki deri tutulmaz. */ dudakYok = false;
  /** Tutulan yama: parmaklar görünmediği için yuvarlak ve geniş; dar kıstırma boynuz gibi durur. */ tutus: { kisa: boolean; R: number } = { kisa: false, R: 0.014 }; /** Araç: `ONE`nin çarpanı. */ one = 1;
  private d: (Dokunus | null)[] = [null, null]; private say = 0; /** Bulunamayan basışlar: sahne kamerayı çevirmeye geçer. */ readonly kacan: number[] = []; private olay: DokunOlay[] = [];
  /** Deriye değen el var mı. */ get dolu(): boolean { return this.d.some(Boolean); }
  tutan(no: number): boolean { return !!this.d[no] && !this.d[no]!.birakti; }
  bas(no: 0 | 1, x: number, y: number, bolge: Bolge | 'goz', yan: 'L' | 'R', f: Parmaklar): void {
    if (this.d[no]) this.kopar(no, f); this.d[no] = { kim: ++this.say, no, x, y, x0: x, y0: y, evre: bolge === 'goz' ? 'goz' : 'ara', t: 0, bolge: bolge === 'goz' ? 'kapak' : bolge, yan, yer: null, u: null, P: [0, 0, 0], n: [0, 0, 1], g: 0, W0: [0, 0, 0], z: new Yay(0), zHedef: 0, birakti: false, sal: 0, derin: 0, soyledi: false, yeni: false, sx: x, sy: y, hiz: 0, cp: 0, C0: [0, 0, 0] };
  }
  oyna(no: number, x: number, y: number): void { const d = this.d[no]; if (d && !d.birakti) { d.x = x; d.y = y; } }
  /** Tekerlek: tutulanı kameraya çeker (kat > 1) ya da iter. */ teker(kat: number): void { for (const d of this.d) if (d) d.zHedef = kis(d.zHedef + 0.018 * Math.log(kat), -0.03, 0.05); }
  birak(no: number): void { const d = this.d[no]; if (d) d.birakti = true; }
  /** Basış geri alındı (iki parmak kameraymış). */ iptal(no: 0 | 1, f: Parmaklar): void { if (this.d[no]) this.kopar(no, f); }
  private kopar(no: 0 | 1, f: Parmaklar): void { const d = this.d[no]; if (!d) return; if (d.evre === 'tut') f.birak(no); else if (d.evre === 'bas') f.basBirak(no); if (d.soyledi) this.olay.push({ tur: 'birak', no }); this.d[no] = null; }

  /** Karttan istenen: aranan nokta ya da izlenen üçgen, el başına. */
  iste(no: number): { kim: number; tur: 'isin'; x: number; y: number } | { kim: number; tur: 'izle'; ucgen: number; pay: V3 } | null { const d = this.d[no]; return !d || d.evre === 'goz' ? null : d.yer ? { kim: d.kim, tur: 'izle', ucgen: d.yer.ucgen, pay: d.yer.pay } : { kim: d.kim, tur: 'isin', x: d.x0, y: d.y0 }; }
  /** Fiziğin yer değiştirmeleri de gerekli mi: tutuş başlarken et olduğu yerden tutulsun. */ get dugumIster(): boolean { return this.d.some((d) => d && (d.evre === 'ara' || d.evre === 'bas')); }
  geldi(no: number, kim: number, yer: Bulunan | null, u: Float32Array | null, bolgeler: Uint8Array, cene?: Float32Array): void {
    const d = this.d[no]; if (!d || d.kim !== kim || d.evre === 'goz') return; if (!yer) { if (d.evre === 'ara') { this.d[no] = null; this.kacan.push(no); } return; }
    if (d.evre === 'ara') { const b = BOLGELER[bolgeler[yer.kose]]; if (!tutulur(b) || (this.dudakYok && /dudak/.test(b))) { this.d[no] = null; this.kacan.push(no); return; } d.bolge = b; d.yan = yer.ham[0] >= 0 ? 'L' : 'R'; d.evre = 'bas'; d.P = yer.ham; d.t = 0; d.yeni = true; d.cp = cene?.[yer.kose] ?? 0; }
    d.yer = yer; if (u) d.u = u;
  }

  /** El titremesi (1–2 piksel, 8–12 Hz) ete geçmez, hızlı çekiş gecikmez: kesim sıklığı işaretçinin hızıyla açılır (1,5 piksellik 10 Hz titreme 0,44'e iner; gecikme 50 piksel/sn'de 20, 300'de 1 ms). */
  private suz(d: Dokunus, dt: number, g: Goren): void { const v = uz(ekle(g.isin(d.x, d.y).d, g.isin(d.sx, d.sy).d, -1)) / g.piksel / Math.max(dt, 1e-3); d.hiz += (v - d.hiz) * (1 - Math.exp(-dt * 2 * Math.PI * 6)); const a = 1 - Math.exp(-dt * 2 * Math.PI * (3 + 0.1 * Math.max(0, d.hiz - 80))); d.sx += (d.x - d.sx) * a; d.sy += (d.y - d.sy) * a; }
  /** Bir kare: hedefleri fiziğe yazar. Dönen olaylar `huy`a gider. */
  adim(dt: number, g: Goren, f: Parmaklar): DokunOlay[] {
    for (const no of [0, 1] as const) {
      const d = this.d[no]; if (!d) continue; this.suz(d, dt, g); d.t += dt; d.z.git(d.zHedef, 22, dt);
      if (d.evre === 'goz') { this.olay.push({ tur: 'bas', no, bolge: 'kapak', yan: d.yan, kuvvet: 0.5 }); d.soyledi = true; if (d.birakti && d.t > 0.08) this.kopar(no, f); continue; } if (d.evre === 'ara') { if (d.t > 1) this.d[no] = null; continue; }
      /** İşaretçinin basıldığı yerden beri yolu, derinin uzaklığında, dünya. */ const W = g.dunya(d.P, d.g), a = g.isin(d.sx, d.sy), a0 = g.isin(d.x0, d.y0), uzak = ic(ekle(W, a.o, -1), g.ileri), yol = ekle(a.d, a0.d, -1).map((v) => v * uzak) as V3;
      if (d.evre === 'bas') {
        const y = d.yer!; if (d.yeni) { d.yeni = false; d.g = g.govdePay(d.P); d.n = birim(g.bas(y.n, d.g)); f.basBasla(no, d.P, d.n, /burun|dudak|kapak|goz|kulak/.test(d.bolge) ? 0.006 : 0.008); }
        const L = (DERIN[d.bolge] ?? 3) / 1000;
        if ((uz(yol) > Math.min(0.0012, 5 * g.piksel * uzak) || d.z.x > 0.001) && d.u && !d.birakti) { // kıstırır: et olduğu yerden, fare basıldığı yerden sayılır
          const n = d.u.length / 4, u = new Float32Array(3 * n); for (let i = 0; i < n; i++) { u[3 * i] = d.u[4 * i]; u[3 * i + 1] = d.u[4 * i + 1]; u[3 * i + 2] = d.u[4 * i + 2]; } f.basBirak(no); d.P = y.ham; d.W0 = g.dunya(d.P, d.g); d.C0 = g.cene?.(d.P) ?? [0, 0, 0]; f.tutBasla(no, d.P, { u, ...this.tutus }); d.u = null; d.evre = 'tut'; d.t = 0;
        } else {
          const hedef = d.birakti ? Math.min(0.0025, 0.6 * L) : 0.0008 + (0.8 * L - 0.0008) * yum(0.1, 0.8, d.t) - Math.min(0, d.z.x) * 0.5; d.derin += (Math.min(hedef, 1.1 * L) - d.derin) * (1 - Math.exp(-dt / 0.045)); f.basGit(no, d.P, d.n, d.derin);
          if (d.t > 0.12 || d.birakti) { this.olay.push({ tur: 'bas', no, bolge: d.bolge, yan: d.yan, kuvvet: kis(d.derin / L) }); d.soyledi = true; } if (d.birakti && d.t > 0.11) this.kopar(no, f); continue;
        }
      }
      const m = ekle(ekle(yol, ekle(W, d.W0, -1), -BASTAN), g.ileri, -d.z.x - this.one * (ONE[d.bolge] ?? ONE_) * uz(yol)); const iz = d.cp > 0.02 && g.cene ? (ekle(g.cene(d.P), d.C0, -1).map((v) => CENEYLE * d.cp * v) as V3) : null, h = g.bas(m, d.g); f.tutCek(no, iz ? ekle(h, iz) : h); const t = f.tut[no], cek = t ? (iz ? ekle(t.yer, iz, -1) : t.yer) : ([0, 0, 0] as V3); /* çenenin kendi yolu çekiş sayılmaz: yoksa ağız açıldıkça canı yanar, yandıkça açılır */ this.olay.push({ tur: 'tut', no, bolge: d.bolge, yan: d.yan, cek: cek.map((v) => 1000 * v) as V3, kuvvet: t ? kis(uz(cek) / t.sinir) : 0 }); d.soyledi = true;
      if (d.birakti) { d.sal += dt; const a = 1 - d.sal / ACILMA; if (a > 0.02 && t) t.acik = a ** 3; else this.kopar(no, f); }
    }
    return this.olay.splice(0);
  }
  /** İmleç halkası: el başına basma (0–1) ya da tutma. */
  hal(no: number): { evre: Dokunus['evre']; kuvvet: number } | null { const d = this.d[no]; return d && { evre: d.evre, kuvvet: d.evre === 'bas' ? kis(d.derin / ((DERIN[d.bolge] ?? 3) / 1000)) : 1 }; }
}
const birim = (v: V3): V3 => { const l = uz(v) || 1; return [v[0] / l, v[1] / l, v[2] / l]; };
