import { fileURLToPath } from 'node:url';
import { deflateRawSync, gzipSync } from 'node:zlib';
import { readFileSync } from 'node:fs';
import { build, defineConfig, type Plugin } from 'vite';

/** KÖPRÜ: çizicinin iki ağır açılış hesabı (`dikis.ts` ve içindeki `yumusat`) yerine aynı sonucu veren, işçide hazırlanan hâlleri (src/sayfa/dikis.ts, yumusat.ts). Yolda eğik çizgi `/` olmalı: yoksa aynı dosya iki modül olur. */
const cizici = (id: string | undefined): boolean => /\/src\/cizici\/cizici\.ts$/.test((id ?? '').replace(/\\/g, '/'));
const kopru = (): Plugin => ({
  name: 'kopru', enforce: 'pre', resolveId(id, kim) { return id === './dikis.ts' && cizici(kim) ? fileURLToPath(new URL('./src/sayfa/dikis.ts', import.meta.url)).replace(/\\/g, '/') : null; },
  transform(kod, id) {
    if (!cizici(id)) return null; /* aletli hattın çapaları kaynak metindeki satır başı boşluğuyla yazılı; `sade` onu atıyor */ const cap = 'for (const [a, b] of L) { const n = kod.split(a)'; if (kod.includes(cap)) kod = kod.replace(cap, 'for (let [a, b] of L) { if (!kod.includes(a)) a = a.trimStart(); const n = kod.split(a)');
    if (kod.split('function yumusat(').length !== 2) { this.warn('köprü: cizici.ts içinde yumusat yok; açılış ~0,5 sn uzar, src/sayfa/yumusat.ts silinebilir'); return { code: kod, map: null }; } return { code: `${kod.replace('function yumusat(', 'function yumusatOzgun(')}\nimport { yumusat } from '../sayfa/yumusat.ts';\n`, map: null }; },
});
/** Gölgelendirici metninden yorum ve girinti atılır (~55 KB). TS'in metni bölerken aradığı işaretler kalır: `//=== ad`, `//# …`, `// 3) …`, `//ONDE`, `// ZAR_BAS`, `/** Bikübik`, aletli deri hattının çapası (`// Ayva tabakası`). Denetimi: SADE=0 ile ve onsuz aynı kodlar çıkmalı. */
const ISARET = /^\/\/(===|#|ONDE| \d+\)| [A-Z]{3,}_[A-Z]{3,}| Ayva tabakası: saçlı deride yok;)|^\/\*\* Bikübik/;
const sade = (): Plugin => ({
  name: 'sade', enforce: 'pre', load(id) {
    if (!/\.wgsl\?raw$/.test(id) || process.env.SADE === '0') return null; const yol = id.slice(0, -4); this.addWatchFile(yol);
    if (/\/src\/giysi\//.test(yol.replace(/\\/g, '/'))) return null; /* ıslak kumaşın metni (`islakKod`) çapa olarak yorum ve satır başı boşluğu arıyor */
    const t = readFileSync(yol, 'utf8').replace(/\r\n/g, '\n').replace(/\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (y) => (ISARET.test(y) ? y : y.startsWith('/*') ? ' ' : '')).replace(/^[ \t]+(?![ \t]|\/\/)/gm, '').replace(/[ \t]+$/gm, '').replace(/\n{2,}/g, '\n'); return `export default ${JSON.stringify(t)};`;
  },
});
/** `x.ts?kod`: dosya, bağımlılıklarıyla tek betik metni olur; sayfa onu Blob adresinden KLASİK işçi olarak açar (`type: 'module'` diskten açılan sayfada, file://, çalışmaz). Metin sıkıştırılıp gömülür (sayfa ≤ 1 MB), açılışta tarayıcı kendi açar. */
const kod = (): Plugin => ({
  name: 'kod', enforce: 'pre',
  async resolveId(id, kim) { if (!id.endsWith('?kod')) return null; const r = await this.resolve(id.slice(0, -4), kim, { skipSelf: true }); return r && `\0${r.id}?kod`; },
  async load(id) {
    if (!id.startsWith('\0') || !id.endsWith('?kod')) return null; const giris = id.slice(1, -4); this.addWatchFile(giris);
    const c = await build({ configFile: false, logLevel: 'error', plugins: [kopru(), sade()], build: { write: false, target: 'es2022', minify: !process.env.SAYFA_DUZ, lib: { entry: giris, formats: ['iife'], name: 'x', fileName: 'x' } } }), parca = [c].flat().flatMap((o) => 'output' in o ? o.output : []);
    if (parca.length !== 1 || parca[0].type !== 'chunk') throw new Error(`kod: ${giris} tek parça değil`); return `const s = atob('${deflateRawSync(parca[0].code, { level: 9 }).toString('base64')}'), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); export default await (async () => new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text())().catch(() => '');`;
  },
});
/** Tek HTML: betik ve biçem sayfanın içine girer. Betik en sonda: yükleme resmi ondan önce çizilir. */
const tek = (): Plugin => ({
  name: 'tek-dosya', enforce: 'post', apply: 'build',
  generateBundle(_, paket) {
    const sayfa = paket['index.html']; if (sayfa?.type !== 'asset') throw new Error('tek-dosya: index.html yok'); let betik = '', bicem = '';
    for (const [ad, f] of Object.entries(paket)) { if (f === sayfa) continue; if (f.type === 'chunk' && f.isEntry) betik += f.code; else if (f.type === 'asset' && ad.endsWith('.css')) bicem += String(f.source); else throw new Error(`tek-dosya: ${ad} dışarıda kaldı`); delete paket[ad]; }
    const guvenli = betik.replace(/<\/script/gi, '<\\/script').replace(/<!--/g, '<\\!--');
    sayfa.source = String(sayfa.source).replace(/\s*<script type="module"[^>]*src=[^>]*><\/script>/g, '').replace(/\s*<link rel="(stylesheet|modulepreload)"[^>]*>/g, '').replace('</head>', () => `<style>${bicem}</style>\n</head>`).replace('<noscript>', () => `<script type="module">${guvenli}</script>\n<noscript>`); /* 10 saniyelik söz betikten sonra gelir: yavaş bağlantıda sayfa inerken saymaya başlamasın */ if (!String(sayfa.source).includes(guvenli)) throw new Error('tek-dosya: index.html içinde <noscript> yok, betik konamadı');
  },
});
/** HER: `camera.js` beside the page, loaded only when the camera button is pressed: the worker, and the face finder's program and model as text (a page opened from disk may load a script, but not read a file). `hands.js` after it: the hand finder's worker and model. */
const camera = (): Plugin => {
  const at = (n: string): string => fileURLToPath(new URL(`./src/webcam/${n}`, import.meta.url)), one = async (file: string): Promise<string> => {
    const c = await build({ configFile: false, logLevel: 'error', build: { write: false, target: 'es2022', lib: { entry: at(file), formats: ['iife'], name: 'x', fileName: 'x' } } }), one = [c].flat().flatMap((o) => 'output' in o ? o.output : []); if (one.length !== 1 || one[0].type !== 'chunk') throw new Error('camera: the worker is not one piece');
    return one[0].code;
  }, note = (what: string): string => `/* MediaPipe ${what} Landmarker by Google, Apache License 2.0, unmodified. See THIRD_PARTY_NOTICES.md. */\n`, model = (f: string): string => readFileSync(at(`mediapipe/${f}_landmarker.task`)).toString('base64'), hands = async (): Promise<string> => `${note('Hand')}window.nobodyHands=${JSON.stringify({ worker: await one('handfinder.ts'), model: model('hand') })};`, make = async (): Promise<string> => {
    return `${note('Face')}window.nobodyCamera=${JSON.stringify({ worker: await one('finder.ts'), loader: readFileSync(at('mediapipe/vision_wasm_internal.js'), 'utf8'), wasm: gzipSync(readFileSync(at('mediapipe/vision_wasm_internal.wasm')), { level: 9 }).toString('base64'), model: model('face') })};`;
  };
  const made: Record<string, Promise<string>> = {}; return { name: 'camera', enforce: 'post', async generateBundle() { this.emitFile({ type: 'asset', fileName: 'camera.js', source: await make() }); this.emitFile({ type: 'asset', fileName: 'hands.js', source: await hands() }); }, configureServer(s) { for (const [f, m] of [['camera.js', make], ['hands.js', hands]] as const) s.middlewares.use(`/${f}`, (_, r, next) => { (made[f] ??= m()).then((t) => { r.setHeader('Content-Type', 'text/javascript'); r.end(t); }, next); }); } };
};
/** Aletler (fener, su, fön, sıcaklık) kendiliğinden gelir, `?alet=0` kapatır. `ALET=0` ile derlenirse yalnız `?alet=1` ile gelirler. Yalnız sayfanın betiğine girer: işçilerin metni, dolayısıyla açılış deposunun sürümü iki derlemede aynıdır. */ const ALET = process.env.ALET !== '0';
export default defineConfig({ base: './', define: { __ALET__: JSON.stringify(ALET) }, root: fileURLToPath(new URL('.', import.meta.url)), plugins: [kopru(), sade(), kod(), tek(), camera()], server: { host: '127.0.0.1', port: 5510 }, preview: { host: '127.0.0.1', port: 4510 }, build: { target: 'es2022', sourcemap: false } });
