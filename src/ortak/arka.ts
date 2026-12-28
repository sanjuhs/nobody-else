/**
 * ARKA PLAN SIRASI: yüz göründükten sonra kartta pişen işler (mimik alanları `fizik/kur.ts` alanKur, yaş katmanları `doku/deri.ts` yuru) tek sıradan, kare aralarına dizilir.
 * Neden: ikisi kendi saatiyle parça yolluyordu; parçanın süresi kareninkine yazılıyor, nitelik kademesi ilk dakikada iniyor, ilk kez gelen herkes yüzü bulanık görüyordu.
 * Kural: karenin aralığında yer varsa dört karenin üçünde bir iki parça, yer yoksa iki karede bir. Aradan parça geçmemiş kare "temiz"dir; iş sürerken kademe yalnız temiz kareyi görür (`sahne_isci.ts` dongu).
 */
export type ArkaIs = 'alan' | 'yas';
export class ArkaSira {
  /** acele: ekranda yalnız siluet var, iş kartın aldığı kadar hızlı akar · serbest: herkes kendi saatiyle (araçlar, gizli sekme) · dur: açılış, yüz gelene dek beklenir · kare: canlı döngü dağıtır */ kip: 'acele' | 'serbest' | 'dur' | 'kare' = 'serbest'; /** Parçalar arasında uyunmaz: sıra kendisi ayarlar. */ get akar(): boolean { return this.kip === 'kare' || this.kip === 'acele'; }
  /** Kartta bitmemiş parça. */ yolda = 0; /** Son parçanın kartta bittiği an. */ bitis = 0; /** Bir parçanın kart süresi, ms. */ readonly parca: Record<ArkaIs, number> = { alan: 3, yas: 3 }; /** Biten parça sayısı, son bitiş (ölçüm). */ readonly say: Record<ArkaIs, [number, number]> = { alan: [0, 0], yas: [0, 0] };
  private bekleyen: { is: ArkaIs; oncelik: () => number; ver: () => void }[] = []; private hak = 0; private kasa = 0; private no = 0; private sonVer = 0; private ara = 0; private readonly enYolda = 3; private readonly saat: () => number;
  constructor(saat: () => number = () => performance.now()) { this.saat = saat; }
  /** Sırası gelince döner. `oncelik` büyük olan önce; her dağıtımda yeniden sorulur. */
  sira(is: ArkaIs, oncelik: () => number): Promise<void> { return new Promise((ver) => { this.bekleyen.push({ is, oncelik, ver }); this.dagit(); this.kur(); }); }
  /** Parça gönderildi. Dönen söz: kart bitirdi (`serbest` kipte beklenir). */
  gonder(is: ArkaIs, d: { queue: { onSubmittedWorkDone(): Promise<unknown> } }): Promise<void> {
    const t = this.saat(); this.yolda++; this.ara++; return d.queue.onSubmittedWorkDone().catch(() => {}).then(() => { const s = this.saat(), ms = s - Math.max(t, this.bitis, this.kareBitis); this.yolda--; this.bitis = s; this.parca[is] += 0.05 * (Math.min(60, Math.max(0.5, ms)) - this.parca[is]); this.say[is][0]++; this.say[is][1] = s; this.dagit(); });
  }
  /** Arka plan işinin işlemci dilimi şimdi bitti: kartın haberi o sürede okunamadı. */ js(): void { this.jsSon = this.saat(); } private jsSon = 0;
  /** Bitmemiş işler. */ readonly kalan = new Set<ArkaIs>(); /** Sırası daha açılmamış işler (`ac` bekler): yaş katmanının ağır hatları 58'in tam hatlarının önüne geçmesin. */ readonly kapali = new Set<ArkaIs>(); ac(is: ArkaIs): void { if (this.kapali.delete(is)) this.dagit(); }
  /** İş sürüyor (son parçadan sonraki yarım saniye dahil). */ get surer(): boolean { return this.kalan.size > 0 || this.bekleyen.length > 0 || this.yolda > 0 || (this.bitis > 0 && this.saat() - this.bitis < 500); }
  /** Süren hat derlemesi, sonuncusunun bittiği an (`Gpu` cihazın iki derleme işlevini buraya bağlar). */ private derlenen = 0; private derBitis = -1e9; derle<T>(p: Promise<T>): Promise<T> { this.derlenen++; const b = (): void => { this.derlenen--; this.derBitis = this.saat(); }; p.then(b, b); return p; }
  /** Sayfanın hatları derleniyor (son hattan sonraki yarım saniye dahil): kart süreci kareye gecikme ekler, karenin gerçek süresi ölçülerin alt ucundadır (`Kademe.derler`). */ get derler(): boolean { return this.derlenen > 0 || this.saat() - this.derBitis < 500; }
  /** Son karenin kartta bittiği an, işlemci işinin bittiği an. */ private kareBitis = 0; private kareBas = 0; private kareJs = 0; /** Son dokuz temiz karenin kart süresi. */ private temizler: number[] = [];
  /** Kare başlıyor (işlemci işinden önce çağrılır): önünde arka plan parçası yoksa `true` (temiz). */ temiz(): boolean { const n = this.ara; this.ara = 0; this.basi = this.saat(); return !n; } private basi = 0;
  /** Karenin kart süresi; kart onu bitirince çağrılır. `t1`: gönderildiği an. `ms`: haberin geldiği ana dek. `net`: haber sonraki karenin JS'i ardında beklediyse o JS'in başına dek (alt sınır): JS uzun sürünce kare olduğundan ağır görünüyor, aralığına sığan kare çözünürlük kaybediyordu; sığmayan kare zaten JS bittikten sonra biter, tam ölçülür. `olur`: kademeye verilir; önünde parça ya da işlemci dilimi olan ölçü verilmez. */
  olc(t1: number, temiz: boolean): { ms: number; net: number; olur: boolean } {
    const s = this.saat(), bas = Math.max(t1, this.kareBitis, this.bitis), ms = s - bas, net = this.kareJs > t1 && s - this.kareJs < 1 ? Math.max(0, Math.min(ms, this.kareBas - bas)) : ms; this.kareBitis = s; const olur = temiz && !(this.surer && s - this.jsSon < 1); if (olur) { this.temizler.push(net); if (this.temizler.length > 9) this.temizler.shift(); } return { ms, net, olur };
  }
  /** Son temiz karelerin ortancası, ms; ölçü yoksa çok büyük. */ get orta(): number { const n = this.temizler.length; return n ? [...this.temizler].sort((a, b) => a - b)[n >> 1] : 1e9; }
  /** Kare gönderildi (`t1`), sıradaki parçalara yer açılır. `aralik`: kare aralığı, ms. */
  kare(t1: number, aralik: number): void {
    this.kareBas = this.basi; this.kareJs = t1; if (this.kip !== 'kare') return; const ms = this.orta; this.sonKare = this.saat(); this.no++; this.hak = 0; const b = this.ilk(); if (!b) return; const p = Math.max(1, this.parca[b.is]), acele = b.oncelik() >= 3; this.kasa = Math.min(3 * p, this.kasa + Math.max(0, 0.95 * aralik - ms)); /* artan kart süresi birikir */
    if (this.no % (acele ? 8 : 4) === 0) return; /* temiz kare */ this.hak = this.kasa >= p ? (this.kasa >= 2 * p ? 2 : 1) : this.no - this.sonVer >= (acele || aralik > 40 ? 1 : 2) ? 1 : 0; if (this.hak) { this.sonVer = this.no; this.kasa = Math.max(0, this.kasa - this.hak * p); } this.dagit();
  }
  gec(kip: ArkaSira['kip']): void { this.kip = kip; this.hak = 0; this.sonKare = this.saat(); this.dagit(); this.kur(); }
  /** Döngü 0,4 sn kare vermezse (pencere örtülü, kare çok uzun) iş yine de yürür. */ private bekci: ReturnType<typeof setInterval> | null = null; private sonKare = 0;
  private kur(): void { const gerek = this.kip === 'kare' && this.bekleyen.length > 0; if (gerek && !this.bekci) this.bekci = setInterval(() => { if (!this.bekleyen.length || this.kip !== 'kare') { clearInterval(this.bekci!); this.bekci = null; } else if (this.saat() - this.sonKare > 400) { this.hak = 1; this.dagit(); } }, 200); }
  private ilk(): (typeof this.bekleyen)[number] | undefined { let en: (typeof this.bekleyen)[number] | undefined, o = -1e9; for (const b of this.bekleyen) { if (this.kapali.has(b.is)) continue; const q = b.oncelik(); if (q > o) { o = q; en = b; } } return en; }
  /** Perde arkasında kartta aynı anda kaç parça: kart hiç boş kalmasın, ama yavaş kartta siluetin karesi altı ağır parçanın ardında beklemesin. İki parçada ölçü yine kartın hızıdır; tek parçada haberin gecikmesi de sayılır, o yüzden ancak çok ağırda. */
  get aceleYolda(): number { const p = Math.max(this.parca.alan, this.parca.yas); return Math.min(this.enAcele, p > 30 ? 1 : p > 12 ? 2 : 6); } /** Usul açılışın sınırı (src/sayfa/usul.ts). */ enAcele = Infinity;
  private dagit(): void {
    while (this.bekleyen.length && this.yolda < (this.kip === 'acele' ? this.aceleYolda : this.enYolda) && (this.kip === 'serbest' || this.kip === 'acele' || (this.kip === 'kare' && this.hak > 0))) { const b = this.ilk(); if (!b) break; this.bekleyen.splice(this.bekleyen.indexOf(b), 1); this.hak--; b.ver(); }
  }
}
/** Sahne işçisinin tek sırası. */
export const ARKA = new ArkaSira();
