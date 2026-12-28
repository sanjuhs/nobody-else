/** ARAYÜZ: iki köşe düğmesi, bir kez görünen iki ipucu (tutma; yaklaşınca gezme), açılamayınca kısa söz. */
import './arayuz.css';
import './kayit.css';
import { DIL_KODU, SOZ, type Dil } from './dil.ts';
import type { Neden } from './ileti.ts';
import { Kaydirici } from '../yas/kaydirici.ts';
import { AD_SN, BekleSira, type BekleSoz, type Is, ISLER, izKati, sonaDek, type Sureler, Yukleme } from './yukleme.ts';
import { ADAM_YAS, EN_AZ, EN_COK } from '../yas/yas.ts';

const el = <K extends keyof HTMLElementTagNameMap>(ad: K, oz: Record<string, string>, ana: HTMLElement, metin = ''): HTMLElementTagNameMap[K] => { const e = document.createElement(ad); for (const [k, v] of Object.entries(oz)) e.setAttribute(k, v); e.textContent = metin; ana.append(e); return e; };
const SVG = (d: string): string => `<svg viewBox="0 0 20 20" aria-hidden="true">${d}</svg>`, GORDU = 'nobody-else-ipucu', GEZDI = 'nobody-else-gez', YAVAS = 'nobody-else-yavas', SURE = 'nobody-sure-2', /** 40 sn'lik açılışların ölçüsü: okunmaz, yalnız "daha önce geldi" der */ SURE_ESKI = 'nobody-else-sure', /** depoda yoksa yazar; önceden varsa doğru */ gordu = (ad: string): boolean => { try { if (localStorage.getItem(ad)) return true; localStorage.setItem(ad, '1'); } catch { /* depo kapalı: her açılışta */ } return false; };
export class Arayuz {
  private readonly kok = document.getElementById('ui')!; private readonly tuval = document.getElementById('sahne') as HTMLCanvasElement; private ipucuEl: HTMLElement | null = null; private zaman = 0;
  constructor(private readonly d: Dil, private readonly telefon: boolean, ses: (acik: boolean) => void, /** `?kayit=1` */ private readonly kayit = false) {
    this.kok.classList.toggle('kayit', kayit); /* telefonda okunur boy: kayit.css */ if (kayit) addEventListener('keydown', (e) => { if (e.key.toLowerCase() === 'h' && !e.ctrlKey && !e.metaKey && !e.altKey && !e.repeat) this.kok.classList.toggle('gizli'); }); // çekimde ekranda yalnız yüz: her şey sönük ama çalışır
    const s = SOZ[d]; document.documentElement.lang = DIL_KODU[d]; document.title = s.baslik; this.tuval.setAttribute('role', 'img'); this.tuval.setAttribute('aria-label', s.sahne); this.tuval.setAttribute('aria-description', s.yapim); document.querySelector('meta[name=description]')?.setAttribute('content', s.yapim);
    if (/\/play\//.test(location.pathname) && window.self === window.top) { const c = el('a', { id: 'cik', class: 'kose', href: '/', 'aria-label': s.cik }, this.kok); c.innerHTML = SVG('<path d="M5 5l10 10M15 5L5 15"/>'); c.onclick = (e) => { if (e.button || e.ctrlKey || e.metaKey || e.shiftKey) return; try { if (history.length > 1 && new URL(document.referrer).origin === location.origin) { e.preventDefault(); history.back(); } } catch { /* dışarıdan gelindi: ana sayfa */ } }; }
    const b = el('button', { id: 'ses', class: 'kose', type: 'button', 'aria-label': s.ses, 'aria-pressed': 'false' }, this.kok); b.innerHTML = SVG('<path d="M3 8v4h2.600L9.500 15.500V4.500L5.600 8z"/><path class="dalga" d="M12.300 7.300a4 4 0 0 1 0 5.400M14.700 5a7.200 7.200 0 0 1 0 10"/><path class="cizik" d="M12.800 8l4 4m0-4l-4 4"/>');
    b.onclick = (e) => { const a = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(a)); ses(a); if (e.detail) b.blur(); };
  }
  private kaydirici: Kaydirici | null = null; private kaydiriciKur(ilk?: number): Kaydirici { const s = SOZ[this.d]; return (this.kaydirici ??= new Kaydirici(this.kok, { ad: s.yas, deger: (n) => s.yasDeger.replace('{n}', String(n)) }, (y) => { this.secilen = y; this.yasSoz(); this.yasDegisti?.(y); }, ilk)); }
  /** YÜKLEME: karanlıktaki adamın altında, kaydırıcının yerinde. Sayılar `yukleme.ts`ten; önceki ziyaretin süreleri tarayıcıda durur.
   * Boş çizgiyi ve adı sayfanın kendisi çizer (index.html `#on`, `#soz`); betik gelince aynı yere gerçeği konur, görüntü değişmez. Kareler akana dek (`yukAkiyor`) hiçbir şey kıpırdamaz: kart metinleri okurken kıpırdayan her şey takılıyordu. */
  private yuk: Yukleme | null = null; private yukSon = 0; private kareSon = 0; private yukRaf = 0; /** ekrandaki pay, 0–1: gerçeğe koşar, geri gitmez */ private gor = 0; private akar = false; private sira: BekleSira | null = null; private sozAd: BekleSoz | null = null; private geldi = false;
  private get sozEl(): HTMLElement | null { return document.getElementById('soz'); }
  /** İlerleme (0–1), saniyede en çok dört kez: sahnedeki lamba onunla yürür. */ payHaber: ((pay: number) => void) | null = null; private payT = 0;
  /** Betik başladı. `gecen`: çizelgenin saati, sn. */ yukBasla(gecen: number, ilk?: number): void {
    if (this.yuk || document.getElementById('yok')) return; try { this.geldi = !!(localStorage.getItem(SURE) ?? localStorage.getItem(SURE_ESKI)); } catch { /* depo kapalı */ } this.yuk = new Yukleme(this.sureler(false), false, izKati(navigator.hardwareConcurrency || 8)); this.yuk.adim(gecen); this.yukSon = this.kareSon = performance.now();
    this.kaydiriciKur(ilk).yukle(SOZ[this.d].yukleniyor); document.getElementById('yas')!.classList.add('bekler'); document.getElementById('on')?.remove(); this.yukRaf = requestAnimationFrame(this.yukKare);
  }
  private sureler(sicak: boolean): Sureler { try { return (JSON.parse(localStorage.getItem(SURE) ?? '{}') as Record<string, Sureler>)[sicak ? 'sicak' : 'soguk'] ?? {}; } catch { return {}; } }
  /** Hesaplar depodan geliyor: sonraki ziyaretin çizelgesi. */ yukSicak(): void { this.geldi = true; const o = this.yuk; if (!o) return; /* bu ziyaretin ölçüsü yoksa çizelge ilk ziyaretin yavaşlığıyla uzar; tavan: orada uyuyan sekme ölçüyü şişirmiş olabilir */ const s = this.sureler(true), k = Math.min(3, Math.max(1, (this.sureler(false).alet ?? 0) / ISLER.alet[0])), y = this.yuk = new Yukleme(Object.keys(s).length ? s : (Object.fromEntries((Object.keys(ISLER) as Is[]).map((i) => [i, k * ISLER[i][1]])) as Sureler), true); y.adim(o.t); y.pay = Math.max(o.pay, Math.min(y.pay, o.pay + 0.05)); for (const k of Object.keys(o.biten) as Is[]) y.biten[k] = o.biten[k]; }
  /** Usul açılış (usul.ts): zayıf kart, pil, az bellek. Çizelge uzar ki sayı ışıktan önce %95'te beklemesin. */ yukUzat(seviye: number, hafif: boolean): void { this.yuk?.uzat(hafif || seviye === 2 ? 2.2 : seviye ? 1.8 : 1); }
  yuklendi(k: Is): void { this.yukYuru(); this.yuk?.bitti(k); }
  /** Kareler akıyor: sayı belirir, topuz gerçek yerine koşar, sözler başlar. */ yukAkiyor(): void {
    const y = this.yuk; if (!y || this.akar) return; this.yukYuru(); this.akar = true; document.getElementById('yas')?.classList.remove('bekler');
    const az = matchMedia('(prefers-reduced-motion: reduce)').matches /* adam durağan */, L: BekleSoz[] = [this.telefon ? 'resimDokun' : 'resim', 'cizgi']; if (!this.geldi && !az) L.unshift(this.telefon ? 'izleDokun' : 'izle'); if (!this.geldi && /Chrome\//.test(navigator.userAgent) /* hatları saklayan ve ölçülen o; ötekilerde söz verilmez */ && sonaDek(y) >= 26) L.push('sonra'); this.sira = new BekleSira(L, Math.max(0, AD_SN - y.t));
  }
  /** Bütün işler bitti, yalnız perde arkasındaki deneme kareleri kaldı. */ yukTopla(): void { this.yukYuru(); if (this.yuk) this.yuk.pay = 0.99; this.sira?.topla(); }
  /** Sekme arkadayken kare gelmez: süre yine sayılır. */ private yukYuru(): void { const t = performance.now(); this.yuk?.adim((t - this.yukSon) / 1000); this.yukSon = t; }
  private bicim: Intl.NumberFormat | null = null; private yuzde(p: number): string { return (this.bicim ??= new Intl.NumberFormat(this.d, { style: 'percent', maximumFractionDigits: 0 })).format(Math.floor(100 * p) / 100); }
  private readonly yukKare = (): void => {
    const y = this.yuk; if (!y) return; this.yukRaf = requestAnimationFrame(this.yukKare); this.yukYuru(); const dt = (this.yukSon - this.kareSon) / 1000; this.kareSon = this.yukSon; if (this.payHaber && this.yukSon - this.payT >= 250) { this.payT = this.yukSon; this.payHaber(y.pay); } if (this.akar) this.gor += (y.pay - this.gor) * (1 - Math.exp(-6 * dt)); const yazi = this.yuzde(this.gor), s = SOZ[this.d]; this.kaydirici!.ilerle(this.gor, yazi, `${yazi}, ${s.yuk[y.soz]}`);
    const soz = this.sira?.adim(dt, y) ?? null; if (soz === this.sozAd) return; this.sozAd = soz; const e = this.sozEl; if (!e || !soz) return; e.classList.remove('var'); setTimeout(() => { if (this.yuk && this.sozAd === soz) { e.classList.remove('ad'); /* çizgi yazı gider */ e.textContent = s[soz]; e.classList.add('var'); } }, 170);
  };
  /** Her şey hazır: çizgi dolar, kaydırıcı olur (`yasVar`; yoksa yaşlar beklenir ya da çizgi kalkar). `sicak`: süreler o çizelgeye yazılır. */
  yukBitti(sicak: boolean): void {
    const y = this.yuk; if (!y) return; this.yukYuru(); this.yuk = null; cancelAnimationFrame(this.yukRaf); document.getElementById('yas')?.classList.remove('bekler'); const e = this.sozEl; e?.classList.remove('var'); setTimeout(() => e?.remove(), 300);
    try { const o = JSON.parse(localStorage.getItem(SURE) ?? '{}') as Record<string, Sureler>; o[sicak ? 'sicak' : 'soguk'] = y.biten; localStorage.setItem(SURE, JSON.stringify(o)); localStorage.removeItem(SURE_ESKI); } catch { /* depo kapalı */ }
  }
  private yasDegisti: ((yas: number) => void) | null = null;
  /** Yalnız açılış süreyi aştıysa: yüz öbür yaşlardan önce açıldı. Kaydırıcı hemen gelir, onlar hazırlanırken soluktur (`hazirlanir`: src/sayfa/arayuz.css). Bozuk durmasın diye el hemen tutar: topuz gelir, sayı yazar, söz nedenini söyler; seçilen yaşa yüz hazır olunca kendiliğinden yürür. */
  yasBekle(ilk: number | undefined): void {
    if (this.yasEl || document.getElementById('yok')) return; const s = SOZ[this.d], k = this.kaydiriciKur(ilk);
    const e = this.yasEl = document.getElementById('yas')!; e.classList.add('hazirlanir'); e.setAttribute('aria-busy', 'true'); e.setAttribute('aria-describedby', 'yas-haber'); e.querySelector('.yol')!.after(el('span', { class: 'hazirlik' }, e)); el('span', { id: 'yas-haber' }, e, s.yasHazirlanir); this.yasAdim(this.pay); requestAnimationFrame(() => requestAnimationFrame(() => k.ac(this.yuzde(1))));
  }
  private yasEl: HTMLElement | null = null; private secilen: number | null = null; private pay = 0; private aralik: [number, number] = [58, 58];
  /** Aydınlık çizgi: [soldan, sağdan] kesilen pay. */ private cizgi(sol: number, sag: number): void { const c = this.yasEl?.querySelector<HTMLElement>('.hazirlik'); if (c) c.style.clipPath = `inset(-1px ${(100 * sag).toFixed(2)}% -1px ${(100 * sol).toFixed(2)}%)`; }
  /** Seçilen yaş daha hazır değilse söz durur. */ private yasSoz(): void { const y = this.secilen ?? 58; this.yasEl?.classList.toggle('secildi', y < this.aralik[0] || y > this.aralik[1]); }
  /** Biten hazırlık adımlarının payı (0–1): çizgi 58'den iki yana o kadar aydınlanır. */ yasAdim(pay: number): void { this.pay = pay; const o = (ADAM_YAS - EN_AZ) / (EN_COK - EN_AZ); if (this.aralik[0] === 58) this.cizgi(o * (1 - pay), (1 - o) * (1 - pay)); }
  /** Yüzün yürüyebildiği yaşlar: aydınlık çizgi o aralıktır. */ yasAralik(alt: number, ust: number): void { this.aralik = [alt, ust]; this.cizgi((alt - EN_AZ) / (EN_COK - EN_AZ), (EN_COK - ust) / (EN_COK - EN_AZ)); this.yasEl?.classList.toggle('kismi', alt > EN_AZ || ust < EN_COK); if (alt <= EN_AZ && ust >= EN_COK) this.yasEl?.removeAttribute('aria-describedby'); /* bütün yaşlar geldi: "hazırlanıyor" okunmaz */ this.yasSoz(); }
  /** İlk yaşlar hazır: kaydırıcı açılır, beklerken seçilen yaş yola çıkar. */ yas(ilk: number | undefined, degisti: (yas: number) => void): void { this.yasDegisti = degisti; if (!this.yasEl && this.aralik[0] > EN_AZ) this.yasBekle(ilk); /* çocuk yaşları açılamadı: kaydırıcı eksik aralığını göstersin */ if (!this.yasEl) { /* açılışta hepsi hazır */ if (document.getElementById('yok')) return; const k = this.kaydiriciKur(ilk); this.aralik = [EN_AZ, EN_COK]; this.yasEl = document.getElementById('yas'); if (this.yasEl!.classList.contains('yukle')) k.ac(this.yuzde(1)); else requestAnimationFrame(() => requestAnimationFrame(() => k.ac())); return; } const e = this.yasEl; if (!e) return; this.yasAralik(...this.aralik); e.classList.remove('hazirlanir'); e.removeAttribute('aria-busy'); if (this.secilen !== null) degisti(this.secilen); }
  /** Yaşlar açılamadı: bekleyen kaydırıcı kalkar, yüz 58 kalır. */ yasOlmadi(): void { this.kaydirici?.kaldir(); }
  siluet(): void { this.tuval.classList.add('acik'); }
  /** İlk sözü daha önce okudu. */ get okudu(): boolean { try { return !!localStorage.getItem(GORDU); } catch { return false; } }
  /** Ana ışık yandı. Daha önce okuyana bir daha gösterilmez. `bitince`: söz çekildi (okuyanda hemen); tepsi onu bekler. */
  ipucu(bitince: () => void): void {
    if (gordu(GORDU)) { bitince(); return; } this.bitince = bitince; this.soyle(SOZ[this.d][this.telefon ? 'ipucuDokun' : 'ipucu'], 5000);
  }
  private bitince: (() => void) | null = null;
  private soyle(soz: string, ms: number): void { const p = this.ipucuEl = el('p', { id: 'ipucu', role: 'status' }, this.kok); void p.offsetWidth; p.textContent = soz; /* ekran okuyucu sonradan değişen metni okur */ p.classList.add('acik'); /* süre, söz gerçekten çizilince başlar: açılışta takılan makinede yarısı görünmeden bitiyordu */ requestAnimationFrame(() => requestAnimationFrame(() => { if (this.ipucuEl === p) this.zaman = setTimeout(() => this.ipucuKapat(), ms); })); }
  /** Yüzde gezme: 'bekler' ilk yaklaşmada (öbür ipucu ekrandaysa o gidince), 'acik' ekranda, 'bitti' söylendi ya da zaten gezildi. */ private gez: 'yok' | 'bekler' | 'acik' | 'bitti' = 'yok';
  yakinda(): void { if (this.gez === 'bitti' || this.gez === 'acik' || document.getElementById('yok')) return; if (this.ipucuEl || this.aletin) { this.gez = 'bekler'; return; } this.gez = 'bitti'; if (gordu(GEZDI) && !this.gezYarim) return; this.gezYarim = false; this.gez = 'acik'; this.soyle(SOZ[this.d][this.telefon ? 'gezDokun' : 'gez'], 4500); }
  /** Ziyaretçi yolunu buldu: ipucu gereksiz. */ gezdi(): void { const a = this.gez === 'acik'; this.gez = 'bitti'; gordu(GEZDI); if (a) this.ipucuKapat(); }
  /** Süre doldu ya da ziyaretçi zaten yaptı. */
  ipucuKapat(): void { const p = this.ipucuEl; if (!p) return; this.ipucuEl = null; clearTimeout(this.zaman); p.classList.remove('acik'); if (this.gez === 'acik') this.gez = 'bitti'; const b = this.bitince; this.bitince = null; setTimeout(() => { p.remove(); b?.(); if (this.gez === 'bekler') this.yakinda(); }, 300); }
  /** Altta tek söz yeri var. Aletin sözü (ziyaretçi az önce ona bastı) öne geçer: buradaki çekilir, yarıda kalan gezme sözü ve yavaş kart sözü onun ardından gelir. Dönen: eskisi silinene dek süre, ms. */ private aletin = false; private gezYarim = false; private yavasBekler = false;
  aletSozu(acik: boolean): number {
    this.aletin = acik; const y = document.getElementById('yavas'); if (y && !y.inert) y.classList.toggle('acik', !acik); if (!acik) { if (this.yavasBekler) this.yavas(); else if (this.gez === 'bekler') this.yakinda(); return 0; }
    if (!this.ipucuEl) return y ? 150 : 0; const yarim = this.gez === 'acik'; this.ipucuKapat(); if (yarim) { this.gez = 'bekler'; this.gezYarim = true; } return 180;
  }
  /** Yavaş kart ipucu: ömründe bir kez, çarpıyla kapanır (kendiliğinden gitmez: okuyan ayarlara bakarken kaybolmasın). */
  yavas(): void {
    this.yavasBekler = this.aletin; if (this.aletin || document.getElementById('yavas') || document.getElementById('yok') || gordu(YAVAS)) return; this.ipucuKapat(); this.gez = 'bitti'; /* altta tek söz durur */
    const s = SOZ[this.d], p = el('div', { id: 'yavas', role: 'status' }, this.kok); el('span', {}, p, s.yavas); const b = el('button', { class: 'kose', type: 'button', 'aria-label': s.cik }, p); b.innerHTML = SVG('<path d="M5.500 5.500l9 9M14.500 5.500l-9 9"/>'); b.onclick = () => { p.classList.remove('acik'); p.inert = true; setTimeout(() => p.remove(), 200); }; void p.offsetWidth; p.classList.add('acik');
  }
  /** Tutarken imleç gizlenir: derinin üstündeki halka onun yerine geçer. */
  imlec(d: 'bos' | 'yuz' | 'cevir' | 'el'): void { this.tuval.style.cursor = { bos: 'grab', yuz: 'default', cevir: 'grabbing', el: this.kayit ? 'grabbing' : 'none' }[d]; }
  /** `dugme`: verilmezse yalnız söz (ve film). */ acilmadi(neden: Neden, dugme?: { soz: 'yeniden' | 'hafifDene'; bas(): void }): void {
    if (document.getElementById('yok')) return; cancelAnimationFrame(this.yukRaf); this.yuk = null; /* yükleme çizgisi hatanın altında yürümesin */ this.sozEl?.remove(); document.getElementById('on')?.remove(); this.ipucuKapat(); this.tuval.classList.remove('acik'); this.tuval.style.pointerEvents = 'none'; document.getElementById('ses')?.remove(); document.getElementById('yavas')?.remove(); this.kaydirici?.kaldir(); this.kok.classList.remove('gizli'); const s = SOZ[this.d], y = el('div', { id: 'yok', role: 'alert' }, this.kok); const film = document.querySelector<HTMLMetaElement>('meta[name="nobody-film"]')?.content; /* yayın sayfası verir: kart yoksa kuru yazı yerine filmi */ if (film) { y.classList.add('filmli'); const v = document.createElement('video'); Object.assign(v, { src: film, muted: true, autoplay: true, loop: true, playsInline: true, controls: true }); v.setAttribute('aria-label', s.sahne); y.append(v); } const n = (neden === 'yok' || neden === 'kapali') && this.telefon ? 'yokDokun' : neden; el('p', {}, y, film ? `${s[n]} ${s.filmi}` : s[n]); if (dugme) { const b = el('button', { type: 'button' }, y, s[dugme.soz]); b.onclick = () => { b.disabled = true; dugme.bas(); }; }
  }
}
