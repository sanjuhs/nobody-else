/**
 * YAŞ KAYDIRICISI (arayüz). Topuz elin tam altında gider; yalnız çizgiye basınca ve bırakınca yayla yürür (0,2 sn), tuşla anında. Yüzün kendisi sahnede hedefe yürür (`canli.ts`).
 * Açılışta aynı çizgi yükleme çizgisidir (`yukle`): soldan sağa dolar, topuzun küçüğü ucunda gider, üstünde yaş yerine yüzde yazar; her şey hazır olunca (`ac`) çizgi dolar, topuz oradan yaşına kayar. Yolda sayı görünmez: geriye sayan sayı yok.
 * Anahtar yaşlarda belli belirsiz çentik: bırakınca 1 yıldan yakınsa oraya oturur. Uçta sertleşir. Tek parmak: ikincisi sayılmaz.
 */
import './kaydirici.css';
import { ADAM_YAS, ANAHTAR, EN_AZ, EN_COK, icYas } from './yas.ts';

const YAY = 26, BOY = EN_COK - EN_AZ, kis = (x: number, a: number, b: number): number => Math.min(b, Math.max(a, x));
export class Kaydirici {
  private readonly e: HTMLDivElement; private readonly topuz: HTMLSpanElement; private readonly sayi: HTMLElement; private gor: number; private hiz = 0; private yas: number; private en = 1; private tutan: number | null = null; private kay = 0; private tasan = 0; private raf = 0; private once = 0; private yazili = -1; private hazir = false; private yay = YAY; private readonly dolan: HTMLElement; private readonly ad: string;
  /** `degisti`: gösterilen yaşın iç karşılığı (`icYas`, kesirli), her değişimde. */
  constructor(ana: HTMLElement, sozler: { ad: string; deger(yas: number): string }, private readonly degisti: (yas: number) => void, ilk: number = ADAM_YAS) {
    this.yas = this.gor = kis(ilk, EN_AZ, EN_COK); const e = this.e = document.createElement('div'); e.id = 'yas'; for (const [k, v] of Object.entries({ role: 'slider', tabindex: '-1', 'aria-label': sozler.ad, 'aria-valuemin': String(EN_AZ), 'aria-valuemax': String(EN_COK), 'aria-orientation': 'horizontal' })) e.setAttribute(k, v);
    e.innerHTML = `<span class="yol"></span><span class="dolan"></span>${ANAHTAR.map((y) => `<span class="cent" style="left:${(100 * (y - EN_AZ)) / BOY}%"></span>`).join('')}<span class="topuz"><i></i><b aria-hidden="true"></b></span>`; this.ad = sozler.ad; this.dolan = e.querySelector('.dolan')!; this.topuz = e.querySelector('.topuz')!; this.sayi = e.querySelector('b')!; this.soz = sozler.deger; e.style.setProperty('--yer', `${(100 * (this.yas - EN_AZ)) / BOY}%`); ana.append(e);
    new ResizeObserver(() => { this.en = e.clientWidth || 1; this.ciz(); }).observe(e);
    e.addEventListener('pointerdown', (o) => { if (o.button || this.tutan !== null) return; o.preventDefault(); if (!this.hazir) return; if (this.yuk !== null) this.oturt(); this.vardi(); this.yay = YAY; e.focus({ preventScroll: true }); this.tutan = o.pointerId; e.setPointerCapture(o.pointerId); e.classList.add('tut'); const x = this.yer(o), t = ((this.gor - EN_AZ) / BOY) * this.en; this.kay = Math.abs(x - t) < 16 ? x - t : 0; this.surukle(x, this.kay !== 0 || Math.abs(x - t) < 1); });
    e.addEventListener('pointermove', (o) => { if (o.pointerId !== this.tutan) return; if (o.pointerType !== 'touch' && !o.buttons) birak(o); /* düğme pencerenin dışında bırakıldı */ else this.surukle(this.yer(o), Math.abs(this.yas - this.gor) < 1.5); });
    const birak = (o: PointerEvent): void => { if (o.pointerId !== this.tutan) return; this.tutan = null; e.classList.remove('tut'); this.tasan = 0; const y = Math.round(this.yas), a = ANAHTAR.find((k) => Math.abs(k - this.yas) <= 1); this.ayarla(a ?? y, false); if (o.pointerType === 'mouse') e.blur(); }; e.addEventListener('pointerup', birak); e.addEventListener('pointercancel', birak); e.addEventListener('lostpointercapture', birak); e.addEventListener('contextmenu', (o) => o.preventDefault());
    e.addEventListener('keydown', (o) => { if (o.ctrlKey || o.metaKey || o.altKey) return; const y = Math.round(this.yas), k: Record<string, number> = { ArrowLeft: y - 1, ArrowDown: y - 1, ArrowRight: y + 1, ArrowUp: y + 1, PageDown: y - 10, PageUp: y + 10, Home: EN_AZ, End: EN_COK }; if (!(o.key in k) || !this.hazir) return; o.preventDefault(); if (this.yuk !== null) this.oturt(); this.vardi(); this.ayarla(kis(k[o.key], EN_AZ, EN_COK), true); });
    this.ciz();
  }
  private readonly soz: (yas: number) => string;
  /** Yüklenen pay, 0–1; yüklenmiyorsa null. */ private yuk: number | null = null; private yukYazi = ''; private yukMetin = '';
  private oz(o: Record<string, string>): void { for (const [k, v] of Object.entries(o)) this.e.setAttribute(k, v); }
  /** Yükleme başlar: çizgi boş, topuz küçük, tutulmaz. */ yukle(ad: string): void { if (this.hazir) return; this.yuk = 0; this.e.classList.add('yukle'); for (const k of ['aria-orientation', 'aria-valuetext']) this.e.removeAttribute(k); this.oz({ role: 'progressbar', 'aria-label': ad, 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': '0' /* yaşı değil */ }); this.ciz(); }
  /** `yazi`: ucun üstündeki yüzde; `metin`: ekran okuyucunun duyduğu. */ ilerle(pay: number, yazi: string, metin: string): void { if (this.yuk === null || this.hazir) return; this.yuk = pay; this.yukYazi = yazi; if (metin !== this.yukMetin) { this.yukMetin = metin; this.oz({ 'aria-valuenow': String(Math.floor(100 * pay)), 'aria-valuetext': metin }); } this.ciz(); }
  /** Hazır: hemen tutulur, klavyeyle gezilir. Yükleniyorduysa sayı %100 der (`tam`), çizgi 0,16 sn'de dolar, 0,24'te topuz yaşına kayar; daha önce basan beklemez. */
  ac(tam = ''): void {
    if (this.hazir) return; this.hazir = true; const { e } = this; e.tabIndex = 0; if (this.yuk === null) { e.classList.add('acik'); return; } this.oz({ role: 'slider', 'aria-label': this.ad, 'aria-valuemin': String(EN_AZ), 'aria-valuemax': String(EN_COK), 'aria-orientation': 'horizontal' }); this.yasOku(); e.classList.add('doldu'); if (matchMedia('(prefers-reduced-motion: reduce)').matches) { this.oturt(); return; }
    if (tam) this.yukYazi = tam; const b = this.yuk, t0 = performance.now(), dol = (): void => { if (this.yuk === null) return; const ms = performance.now() - t0; this.yuk = b + (1 - b) * (1 - (1 - kis(ms / 160, 0, 1)) ** 3); this.ciz(); if (ms < 240) requestAnimationFrame(dol); else this.oturt(EN_COK); }; dol();
  }
  /** Yüklemeden kaydırıcıya geçiş; `nereden`: topuzun kayacağı uç. */ private oturt(nereden?: number): void { this.yuk = null; this.yazili = -1; this.e.classList.remove('yukle', 'doldu'); this.e.classList.add('acik'); this.hiz = 0; this.gor = nereden ?? this.yas; if (nereden === undefined) { this.ciz(); return; } this.e.classList.add('yolda'); this.yay = 14; this.once = performance.now(); if (!this.raf) this.raf = requestAnimationFrame(this.yuru); }
  /** Topuz yaşına vardı ya da el değdi: sayı görünür. */ private vardi(): void { if (!this.e.classList.contains('yolda')) return; this.e.classList.remove('yolda'); this.ciz(); }
  kaldir(): void { cancelAnimationFrame(this.raf); this.hazir = false; if (this.yuk === null) { this.e.remove(); return; } /* yaşlar açılamadı: çizgi söner */ this.yuk = null; this.e.style.opacity = '0'; setTimeout(() => this.e.remove(), 700); }
  private yer(o: PointerEvent): number { return o.clientX - this.e.getBoundingClientRect().left; }
  private surukle(x: number, elde: boolean): void { const h = x - this.kay, f = h - kis(h, 0, this.en); this.tasan = Math.sign(f) * 7 * (1 - 1 / (1 + Math.abs(f) / 40)); this.ayarla(EN_AZ + (kis(h, 0, this.en) / this.en) * BOY, elde); }
  private ayarla(y: number, hemen: boolean): void { if (hemen) { this.gor = y; this.hiz = 0; } if (y !== this.yas) { this.yas = y; this.degisti(icYas(y)); } if (this.gor === y) { this.ciz(); return; } if (!this.raf) { this.once = performance.now(); this.raf = requestAnimationFrame(this.yuru); } }
  private readonly yuru = (t: number): void => {
    const dt = kis((t - this.once) / 1000, 0, 0.05); this.once = t; const Y = this.yay, d = this.gor - this.yas, j = this.hiz + Y * d, e = Math.exp(-Y * dt); this.gor = this.yas + (d + j * dt) * e; this.hiz = (this.hiz - Y * j * dt) * e; const bitti = Math.abs(this.gor - this.yas) < 0.03 && Math.abs(this.hiz) < 1; if (bitti) { this.gor = this.yas; this.hiz = 0; this.yay = YAY; } this.raf = bitti ? 0 : requestAnimationFrame(this.yuru); this.ciz(); if (Math.abs(this.gor - this.yas) < 0.5) this.vardi();
  };
  private yasOku(): void { const s = Math.round(this.yas); this.oz({ 'aria-valuenow': String(s), 'aria-valuetext': this.soz(s) }); }
  private ciz(): void {
    if (this.yuk !== null) { this.topuz.style.transform = `translateX(${(this.yuk * this.en).toFixed(2)}px)`; this.dolan.style.transform = `scaleX(${this.yuk.toFixed(4)})`; if (this.sayi.textContent !== this.yukYazi) this.sayi.textContent = this.yukYazi; return; }
    this.topuz.style.transform = `translateX(${(((this.gor - EN_AZ) / BOY) * this.en + this.tasan).toFixed(2)}px)`; const y = Math.round(this.gor); if (y !== this.yazili && !this.e.classList.contains('yolda') /* sönen yüzde yaşa dönmesin */) { this.yazili = y; this.sayi.textContent = String(y); }
    this.yasOku();
  }
}
