/**
 * YARIDA KALAN AÇILIŞIN İZİ: açılış başlarken tek kayıt yazılır, ışık yandıktan sonra silinir. Sonraki ziyaret kaydı bulursa önceki yarıda kalmıştır (bilgisayar kapandı, sekme çöktü, kart durdu): usul açılır (usul.ts); art arda ikiyse önce sorulur.
 * Kendi deposu var (açılış önbelleğine karışmaz) ve kayıt hemen diske iner ('strict'): bildirilen kapanma 2–4. sn'de, olağan yazma ondan sonra inerdi. Sekmeyi kapatan çökmüş sayılmaz: `pagehide`de zamansız depo yetişmez, `localStorage` yetişir.
 * Hiçbir adımı açılışı düşürmez: depo ya da kilit yoksa iz de yoktur.
 */
export interface Kayit { /** açılışın rastgele adı */ no: string; /** `Date.now()` */ an: number; /** ondan önce art arda yarıda kalan açılış */ kez: number; /** soru ekranında "yine de aç" dendi: bir sonraki açılışta harcanır */ izin?: 1 }
export interface Sonuc { kez: number; /** art arda iki açılış yarıda kaldı, izin de yok: ağır iş başlamaz, sorulur */ sor: boolean }
const HAFTA = 7 * 864e5;
/** Saf: eski kayıt ve sayfası kapatılmış son açılışın adı → bu açılışın kaydı. `yeni` yoksa kayıt olduğu gibi kalır (soru yinelenir). */
export function izBak(eski: Kayit | undefined, kapandi: string | null, simdi: number, no: string): Sonuc & { yeni: Kayit | null } {
  const kez = eski && simdi - eski.an < HAFTA && eski.no !== kapandi ? (Number(eski.kez) || 0) + 1 : 0, sor = kez >= 2 && !eski?.izin; return { kez, sor, yeni: sor ? null : { no, an: simdi, kez } };
}

const AD = 'nobody-else-iz', KAPANDI = 'nobody-else-kapandi', soz = <T>(q: IDBRequest<T>): Promise<T> => new Promise((r, h) => { q.onsuccess = () => r(q.result); q.onerror = () => h(q.error); });
const defter = { oku: (): string | null => { try { return localStorage.getItem(KAPANDI); } catch { return null; } }, yaz: (no: string): void => { try { localStorage.setItem(KAPANDI, no); } catch { /* depo kapalı */ } }, sil: (): void => { try { localStorage.removeItem(KAPANDI); } catch { /* depo kapalı */ } } };
export class Iz {
  private readonly no = Math.random().toString(36).slice(2); private readonly kapandi = defter.oku(); /** kayıt bu açılışın ve sayfa sağ */ private sag = false; /** sonuç, depo yanıtlamadan da belli olabilir. 'sil': taşıdı ya da sayılmaz, kayıt kalmaz · 'kalsin': yarıda kaldı */ private son: '' | 'sil' | 'kalsin' = ''; private db: IDBDatabase | null = null; private kilitBirak = (): void => {};
  constructor(/** arkadaki telefon sekmesini sistem öldürebilir: çökme değildir */ private readonly telefon: boolean) {
    if (/Apple/.test(navigator.vendor)) addEventListener('beforeunload', () => this.ayrildi(true)); /* Safari sekme kapanırken `pagehide`ı atlayabiliyor */
    addEventListener('pagehide', () => { this.ayrildi(true); this.kilitBirak(); }); addEventListener('pageshow', (e) => { if (e.persisted) this.ayrildi(false); }); if (telefon) document.addEventListener('visibilitychange', () => this.ayrildi(document.hidden));
  }
  private ayrildi(evet: boolean): void { if (!this.sag) return; if (evet) defter.yaz(this.no); else defter.sil(); }
  /** İki sekme birbirini çökmüş sanmasın: kilit başka sekmedeyse iz okunmaz, yazılmaz. */ private kilit(): Promise<boolean> { return new Promise((r, h) => { navigator.locks.request(AD, { ifAvailable: true }, (k) => { r(!!k); return k ? new Promise<void>((b) => { this.kilitBirak = b; }) : undefined; }).catch(h); }); }
  private oda(): { t: IDBTransaction; o: IDBObjectStore } { const t = this.db!.transaction(AD, 'readwrite', { durability: 'strict' }); return { t, o: t.objectStore(AD) }; }
  /** Açılış başladı: eski kaydı okur, yenisini aynı işlemde yazar (diske inmesi beklenmez). */ async basla(): Promise<Sonuc> {
    try {
      if (!(await this.kilit())) return { kez: 0, sor: false }; const q = indexedDB.open(AD, 1); q.onupgradeneeded = () => { q.result.createObjectStore(AD); }; this.db = await soz(q);
      const { o } = this.oda(), { yeni, kez, sor } = izBak((await soz(o.get(0))) as Kayit | undefined, this.kapandi, Date.now(), this.no); if (this.son === 'sil') o.delete(0); else if (yeni) { o.put(yeni, 0); this.sag = !this.son; if (this.telefon && document.hidden) this.ayrildi(true); /* arkada doğan sekmede `visibilitychange` gelmez */ } return { kez, sor };
    } catch { return { kez: 0, sor: false }; }
  }
  /** Ağır iş bitti. Işık ziyaretçi bakınca yanar; o gelmeden arkada ölen sekme (bellek tasarrufu, kapanan Windows) bilgisayarda da çökmüş sayılmaz. */ hazir(): void { const bak = (): void => this.ayrildi(document.hidden); bak(); document.addEventListener('visibilitychange', bak); }
  /** Işık yandı, bilgisayar taşıdı: iz silinir. */ bitti(): void { if (this.son) return; this.son = 'sil'; this.sag = false; try { if (this.db) this.oda().o.delete(0); } catch { /* depo gitti */ } this.kilitBirak(); }
  /** Sayfa açılamadı. `sayilmaz`: bu tarayıcı onu hiç açamaz, yarıda kalmış değildir. Ötekilerde iz kalır: "Yeniden başlat" usul açılsın. */ olmadi(sayilmaz: boolean): void { if (sayilmaz) this.ayrildi(true); this.son ||= sayilmaz ? 'sil' : 'kalsin'; this.sag = false; this.kilitBirak(); }
  /** Ziyaretçi düğmeye bastı: sonraki açılış sormaz. Yazılması en çok 1 sn beklenir; yazılamadıysa (disk dolu) `false`: kayda güvenen düğme hep soruya dönerdi. */ async izinVer(): Promise<boolean> {
    let oldu = true; try { if (this.db) oldu = await Promise.race([new Promise<boolean>((r) => setTimeout(() => r(false), 1000)), (async () => { const { t, o } = this.oda(), bit = new Promise<boolean>((r) => { t.oncomplete = () => r(true); t.onabort = () => r(false); }), k = (await soz(o.get(0))) as Kayit | undefined; if (k) o.put({ ...k, izin: 1 }, 0); return bit; })()]); } catch { oldu = false; } this.kilitBirak(); return oldu;
  }
}
