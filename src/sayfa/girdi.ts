/**
 * GİRDİ: fare, parmak, tekerlek, tuş → `Girdi` iletileri. Sol düğme ve ilk parmak "el"dir: yüze basarsa tutar, boşa basarsa kamerayı çevirir (kararı sahne verir). Sağ ve orta düğme hep kamera: uzakta çevresinde döner, yakında yüzü kaydırır (kararı kamera kolu verir); ok tuşları da öyle.
 * İki parmak: birlikte inerse (150 ms içinde, ilki oynamadan) kamera, sonradan inen ikinci parmak ikinci eldir (iki yanak). Ctrl'lü tekerlek ve değiştirici tuşlu kısayollar tarayıcınındır; sağ tık menüsü yalnız tuvalde kapalı.
 */
import type { AletGiden } from '../alet/tur.ts';
import type { Girdi } from './ileti.ts';
/** Tekerleğin bir pikseli ln(uzaklık)ta: 100 piksellik diş %20 yaklaştırır. İz tablasında iki parmağın bir birimi daha büyüktür. */
const TEKER = 0.0022, IZ = 0.011, BIRLIKTE = 150, OYNADI = 10, /** Shift+ok, m */ NISAN = 0.008;
interface Parmak { x: number; y: number; x0: number; y0: number; an: number; rol: 'el' | 'kamera' | 'ikili'; no: 0 | 1 }
export function dinle(t: HTMLCanvasElement, yolla: (g: Girdi) => void, oynadi: (basti: boolean) => void, /** alet kipi: boşluk basılı tutmanın, Shift+ok nişanın yerine */ alet?: { elde(): boolean; yolla(m: AletGiden): void }): void {
  const p = new Map<number, Parmak>(), nx = (x: number) => (2 * x) / innerWidth - 1, ny = (y: number) => 1 - (2 * y) / innerHeight; let arali = 0, orta: [number, number] = [0, 0];
  const iki = (): [number, number, number] => { const [a, b] = [...p.values()].filter((q) => q.rol === 'ikili'); return [(a.x + b.x) / 2, (a.y + b.y) / 2, Math.hypot(a.x - b.x, a.y - b.y)]; };
  t.addEventListener('contextmenu', (e) => e.preventDefault()); t.addEventListener('mousedown', (e) => { if (e.button === 1) e.preventDefault(); }); // orta düğme tarayıcının kendi kaydırmasını açmasın
  t.addEventListener('pointerdown', (e) => {
    if (e.button > 2 || p.size > 1) return; const parmak = e.pointerType === 'touch', kamera = e.button > 0, ilk = [...p.values()][0], q: Parmak = { x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, an: e.timeStamp, rol: kamera ? 'kamera' : 'el', no: ilk?.no === 0 ? 1 : 0 }; if (ilk && !parmak) return;
    t.setPointerCapture(e.pointerId); p.set(e.pointerId, q);
    if (ilk && e.timeStamp - ilk.an < BIRLIKTE && Math.hypot(ilk.x - ilk.x0, ilk.y - ilk.y0) < OYNADI) { yolla({ tur: 'birak', no: ilk.no, iptal: true }); ilk.rol = q.rol = 'ikili'; const [x, y, d] = iki(); arali = d; orta = [x, y]; yolla({ tur: 'bas', no: 0, x: nx(x), y: ny(y), dokunmatik: true, kamera: true }); oynadi(true); return; }
    yolla({ tur: 'bas', no: q.no, x: nx(e.clientX), y: ny(e.clientY), dokunmatik: parmak, kamera }); oynadi(true);
  });
  // `pointermove` sayfanın kare hizasını bekler; ham olay beklemez (yalnız Chromium, güvenli adres). Kameranın karesi zaten işçide.
  t.addEventListener(('onpointerrawupdate' in t ? 'pointerrawupdate' : 'pointermove') as 'pointermove', (e) => {
    const q = p.get(e.pointerId), bosta = !!q && e.pointerType !== 'touch' && !e.buttons; if (bosta) kalk(e, true); /* düğme başka pencerede bırakılmış */ if (!q || bosta) { if (e.pointerType !== 'touch') yolla({ tur: 'oyna', no: 0, x: nx(e.clientX), y: ny(e.clientY) }); return; } if (e.pointerType !== 'touch' && !e.buttons) { kalk(e); return; } /* düğme başka pencerede bırakıldı (Alt+Tab, ekran alıntısı): tarayıcı `pointerup` yollamaz */ const dx = e.clientX - q.x, dy = e.clientY - q.y; q.x = e.clientX; q.y = e.clientY;
    if (q.rol === 'ikili') { if ([...p.values()].filter((r) => r.rol === 'ikili').length < 2) return; const [x, y, d] = iki(); if (arali > 0 && d > 0) yolla({ tur: 'yaklas', kat: arali / d, x: nx(x), y: ny(y), parmak: true }); yolla({ tur: 'surukle', dx: (2 * (x - orta[0])) / innerHeight, dy: (-2 * (y - orta[1])) / innerHeight }); arali = d; orta = [x, y]; return; }
    yolla({ tur: 'oyna', no: q.no, x: nx(e.clientX), y: ny(e.clientY) }); if (dx || dy) yolla({ tur: 'surukle', no: q.rol === 'el' ? q.no : 0, dx: (2 * dx) / innerHeight, dy: (-2 * dy) / innerHeight });
  });
  /** `iptal`: dokunuşu sistem geri aldı, tık sayılmaz. */ const kalk = (e: PointerEvent, iptal = e.type === 'pointercancel') => {
    const q = p.get(e.pointerId); if (!q) return; p.delete(e.pointerId); const r = q.rol === 'ikili' ? [...p.values()].find((x) => x.rol === 'ikili') : null; if (r) { r.rol = 'kamera'; r.no = 0; } else yolla({ tur: 'birak', no: q.rol === 'el' ? q.no : 0, iptal }); // iki parmaktan kalan, kamerayı çevirmeyi sürdürür
    if (e.pointerType === 'touch' && !p.size) yolla({ tur: 'cik' }); if (!p.size) oynadi(false);
  }; t.addEventListener('pointerup', (e) => kalk(e)); t.addEventListener('pointercancel', (e) => kalk(e)); t.addEventListener('lostpointercapture', kalk); // olağan bırakışta parmak listeden çıkmıştır, bir şey yapmaz
  // İmleç kaydırıcının ya da düğmenin üstüne geçince: adam ekranın dibine değil izleyene bakar; yaşlar açık gözle karşılaştırılır.
  t.addEventListener('pointerleave', (e) => { if (e.pointerType !== 'touch' && !p.size) yolla({ tur: 'cik' }); });
  document.documentElement.addEventListener('pointerleave', () => { if (!p.size) yolla({ tur: 'cik' }); });
  // Ctrl basılıysa tarayıcının yakınlaştırması; tuş basılı değilken ctrlKey gelirse iz tablasında iki parmaktır.
  { const k = document.documentElement.classList; addEventListener('keydown', (e) => { if (e.key === 'Tab') k.add('sekme'); }, true); addEventListener('pointerdown', () => k.remove('sekme'), true); } /* tuvalin odak çizgisi: index.html */
  let ctrl = false; addEventListener('keydown', (e) => { if (e.key === 'Control' || e.key === 'Meta') ctrl = true; }); addEventListener('keyup', (e) => { if (e.key === 'Control' || e.key === 'Meta') ctrl = false; }); addEventListener('blur', () => { ctrl = false; });
  t.addEventListener('wheel', (e) => { if (ctrl || e.shiftKey || e.altKey) return; e.preventDefault(); const d = e.deltaY * (e.deltaMode === 1 ? 33 : e.deltaMode === 2 ? 400 : 1); if (d) yolla({ tur: 'yaklas', kat: Math.exp(Math.max(-0.5, Math.min(0.5, d * (e.ctrlKey ? IZ : TEKER)))), x: nx(e.clientX), y: ny(e.clientY) }); }, { passive: false });
  // Safari (Mac): iz tablasında kıstırma tekerlek değil `gesture…` olayıdır; sahiplenilmezse sayfanın kendisi büyür (kaydırıcının üstünde de). iPhone ve iPad'de aynı iki parmak yukarıdaki yoldan zaten gelir: orada yalnız sayfanın büyümesi önlenir.
  let kistirma = 1; for (const ad of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(ad, (e) => { e.preventDefault(); const o = e as MouseEvent & { scale: number }; if (ad === 'gesturestart') kistirma = 1; if (ad !== 'gesturechange' || e.target !== t || navigator.maxTouchPoints || !(o.scale > 0)) return; yolla({ tur: 'yaklas', kat: kistirma / o.scale, x: nx(o.clientX), y: ny(o.clientY) }); kistirma = o.scale; }, { passive: false });
  if (alet) { // boşluk sayfada her yerde tutar (düğme ve kaydırıcı kendi boşluğunu alır), aynı yerde bırakır; odak giderse bırakılır
    let tut = false; const birak = (): void => { if (tut) { tut = false; alet.yolla({ t: 'aletBas', basili: false }); } }, dugme = (e: Event): boolean => e.target instanceof HTMLElement && !!e.target.closest('button,input,a,[role=slider]');
    addEventListener('keydown', (e) => { if (e.key !== ' ' || e.ctrlKey || e.metaKey || e.altKey || !alet.elde() || dugme(e)) return; e.preventDefault(); if (!tut) { tut = true; alet.yolla({ t: 'aletBas', basili: true }); } }); addEventListener('keyup', (e) => { if (e.key === ' ') birak(); }); addEventListener('blur', birak);
  }
  // Basılı ok tuşları: yakında yüz akar (tekrar hızına bağlı kalmaz). Uzakta her basış bugünkü gibi bir adım çevirir.
  const oklar = new Set<string>(), OK: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }, gez = (): void => { let x = 0, y = 0; for (const k of oklar) { x += OK[k][0]; y += OK[k][1]; } yolla({ tur: 'gez', x, y }); }, okBirak = (): void => { if (oklar.size) { oklar.clear(); gez(); } };
  addEventListener('keyup', (e) => { if (oklar.delete(e.key)) gez(); }); addEventListener('blur', okBirak); t.addEventListener('blur', okBirak);
  t.addEventListener('keydown', (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey) return; if (e.shiftKey && alet?.elde()) { const k = ({ ArrowLeft: [-NISAN, 0], ArrowRight: [NISAN, 0], ArrowUp: [0, NISAN], ArrowDown: [0, -NISAN] } as Record<string, [number, number]>)[e.key]; if (k) { alet.yolla({ t: 'aletKaydir', dx: k[0], dy: k[1] }); e.preventDefault(); return; } } const yon: Record<string, [number, number]> = { ArrowLeft: [0.09, 0], ArrowRight: [-0.09, 0], ArrowUp: [0, -0.06], ArrowDown: [0, 0.06] }, y = yon[e.key];
    if (y) { if (p.size) return; if (!oklar.has(e.key)) { oklar.add(e.key); gez(); } yolla({ tur: 'bas', x: 0, y: 0, dokunmatik: false, kamera: true, tus: true }); yolla({ tur: 'surukle', dx: y[0], dy: y[1] }); setTimeout(() => yolla({ tur: 'birak' }), 40); } else if (e.key === '+' || e.key === '=') yolla({ tur: 'yaklas', kat: 0.8, x: 0, y: 0 }); else if (e.key === '-') yolla({ tur: 'yaklas', kat: 1.25, x: 0, y: 0 }); else if (e.key === 'Home' || e.key === '0') yolla({ tur: 'ev' }); else return; e.preventDefault();
  });
}
