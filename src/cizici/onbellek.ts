/** AÇILIŞ ÖNBELLEĞİ. Açılışın işlemci işleri (baş ağı, deri, göz, saç…) sayfanın kendi kodundan hesaplanır; sonuç tarayıcının deposuna (IndexedDB) konur, aynı sürüm ikinci açılışta hesaplamaz, okur.
 *   işçide:  const c = await onbellekli(surum, ad, girdi, () => isiYap(ad, girdi));
 * Anahtar: sürüm (kodun özeti: `ozetle(kod)`) + iş adı + girdinin özeti. Kod ya da girdi değişirse yeniden hesaplanır, eski sürümün kayıtları silinir. Depo yoksa (gizli pencere, dolu disk) sessizce hesaplar. */
const DEPO = 'nobody-else-acilis', ODA = 'is';
/** 32 bitlik iki FNV-1a: dizilerin 4 baytlık sözcükleri, metnin harfleri, nesnenin alanları. */
export function ozetle(x: unknown): string {
  let a = 0x811c9dc5, b = 0x1000193; const kat = (v: number): void => { a = Math.imul(a ^ v, 0x01000193); b = Math.imul(b ^ (v + 0x9e3779b9), 0x85ebca6b); b ^= b >>> 13; };
  const gez = (v: unknown): void => {
    if (ArrayBuffer.isView(v)) { const n = v.byteLength >> 2, u = v.byteOffset % 4 ? new Uint32Array(v.buffer.slice(v.byteOffset, v.byteOffset + 4 * n)) : new Uint32Array(v.buffer, v.byteOffset, n), s = new Uint8Array(v.buffer, v.byteOffset + 4 * n, v.byteLength - 4 * n); kat(v.byteLength); for (let i = 0; i < n; i++) kat(u[i]); for (const q of s) kat(q); }
    else if (typeof v === 'string') { kat(v.length); for (let i = 0; i < v.length; i++) kat(v.charCodeAt(i)); }
    else if (typeof v === 'number') { const f = new Uint32Array(new Float64Array([v]).buffer); kat(f[0]); kat(f[1]); }
    else if (v && typeof v === 'object') for (const [k, q] of Object.entries(v)) { gez(k); gez(q); } else gez(String(v));
  };
  gez(x); return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}
/** Depo takılırsa (başka sekme tutuyor, disk meşgul) beklenmez. */ const enCok = <T>(p: Promise<T>, ms: number, yoksa: T): Promise<T> => Promise.race([p.catch(() => yoksa), new Promise<T>((r) => setTimeout(() => r(yoksa), ms))]);
const soz = <T>(q: IDBRequest<T>): Promise<T> => new Promise((r, h) => { q.onsuccess = () => r(q.result); q.onerror = () => h(q.error); });
let acik: Promise<IDBDatabase | null> | undefined;
/** Yazan ve silen bekleyebilir (iş bitmiştir); okuyan `anahtarlar`da en çok 2 sn bekler, gelmezse hesaplanır. */
const ac = (): Promise<IDBDatabase | null> => (acik ??= new Promise<IDBDatabase | null>((r) => { try { const q = indexedDB.open(DEPO, 1); q.onupgradeneeded = () => { q.result.createObjectStore(ODA); }; q.onsuccess = () => r(q.result); q.onerror = q.onblocked = () => r(null); } catch { r(null); } }));
/** Açılıştaki anahtarlar, işçi doğar doğmaz bir kez okunur: yazma süren odada okuma sıra bekler (soğuk açılışta 4 sn). Yeni bir kayıt bu açılışta zaten okunmaz. */
const anahtarlar = enCok(ac().then(async (d) => new Set((d ? await soz(d.transaction(ODA).objectStore(ODA).getAllKeys()) : []) as string[])), 2000, new Set<string>());
const oku = async <T>(k: string): Promise<T | undefined> => { if (!(await anahtarlar).has(k)) return undefined; const d = await ac(); try { return d ? ((await enCok(soz(d.transaction(ODA).objectStore(ODA).get(k)), 5000, undefined)) as T | undefined) : undefined; } catch { return undefined; } };
/** Yazıldı mı; yer yoksa, depo kapalıysa sessizce hayır. */ const koy = async (k: string, v: unknown): Promise<boolean> => { const d = await ac(); return !!d && new Promise((r) => { try { const t = d.transaction(ODA, 'readwrite', { durability: 'relaxed' }); t.oncomplete = () => r(true); t.onabort = t.onerror = () => r(false); t.objectStore(ODA).put(v, k); } catch { r(false); } }); };
/** Sonuç depodaysa oradan, değilse `hesap()`; hesaplanan, çağıran tamponları devretmeden önce depoya kopyalanır. `sonra` verilirse hemen yazılmaz: kopyası alınır, yazma işi ona verilir (dönüşü: yazıldı mı). */
export async function onbellekli<T>(surum: string, ad: string, girdi: unknown, hesap: () => T, sonra?: (yaz: () => Promise<boolean>) => void): Promise<{ v: T; okundu: boolean }> {
  const k = `${surum}/${ad}/${ozetle(girdi)}`, e = await oku<T>(k); if (e !== undefined) return { v: e, okundu: true };
  const v = hesap(); if ((await enCok(ac(), 0, undefined as IDBDatabase | null | undefined)) === null) return { v, okundu: false }; /* depo kapalı: kopya alma */ if (!sonra) { void koy(k, v); return { v, okundu: false }; }
  try { let kopya: T | null = structuredClone(v); sonra(() => { const q = kopya; kopya = null; return koy(k, q); }); } catch { /* bellek yok: bu iş saklanmaz */ } return { v, okundu: false };
}
/** İşi başka yerde yapılan sonuç (kartta çözülen alanlar): okur ya da yazar. */
export const depodan = <T>(surum: string, ad: string): Promise<T | undefined> => oku<T>(`${surum}/${ad}`), depoya = (surum: string, ad: string, v: unknown): Promise<boolean> => koy(`${surum}/${ad}`, v);
/** Başka sürümlerin kayıtlarını siler; açılış bitince bir kez. */
export async function onbellekTemizle(surum: string): Promise<void> { const d = await ac(); if (!d) return; const o = d.transaction(ODA, 'readwrite').objectStore(ODA); for (const k of await soz(o.getAllKeys())) if (!String(k).startsWith(`${surum}/`)) o.delete(k); }
