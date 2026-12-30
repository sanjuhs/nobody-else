/**
 * YOUR FACE MOVES HERS. A button in the corner opens the webcam; the face finder reads each picture in a worker and `solve.ts` turns it into pulls on her muscles.
 * Nothing is loaded and no camera is touched before the button is pressed, and no picture leaves the computer.
 */
import './webcam.css';
import type { PuppetPose } from '../person/puppet.ts';
import type { Dil } from '../sayfa/dil.ts';
import { type Seen, Solver } from './solve.ts';

const WORDS: Record<Dil, { on: string; off: string; load: string; rest: string; follow: string; lost: string; again: string; denied: string; none: string; failed: string }> = {
  en: { on: 'Move her face with your webcam', off: 'Turn the webcam off', load: 'Getting ready…', rest: 'Look at her and relax your face', follow: 'She follows you. The picture stays on this computer.', lost: 'Your face is out of the picture', again: 'Learn my relaxed face again', denied: 'The camera is blocked for this page. Allow it in the address bar and try again.', none: 'No camera found.', failed: 'The face finder could not start.' },
  tr: { on: 'Yüzünü kameranla oynat', off: 'Kamerayı kapat', load: 'Hazırlanıyor…', rest: 'Ona bak ve yüzünü gevşet', follow: 'Seni izliyor. Görüntü bu bilgisayarda kalır.', lost: 'Yüzün görüntüde değil', again: 'Gevşek yüzümü yeniden öğren', denied: 'Bu sayfada kamera engelli. Adres çubuğundan izin verip yeniden dene.', none: 'Kamera bulunamadı.', failed: 'Yüz bulucu açılamadı.' },
  es: { on: 'Mueve su cara con tu cámara', off: 'Apagar la cámara', load: 'Preparando…', rest: 'Mírala y relaja la cara', follow: 'Ella te sigue. La imagen no sale de este ordenador.', lost: 'Tu cara está fuera de la imagen', again: 'Aprender otra vez mi cara relajada', denied: 'La cámara está bloqueada en esta página. Permítela en la barra de direcciones e inténtalo de nuevo.', none: 'No se encontró ninguna cámara.', failed: 'No se pudo iniciar el detector de caras.' },
  zh: { on: '用摄像头带动她的表情', off: '关闭摄像头', load: '正在准备…', rest: '看着她，放松面部', follow: '她正在跟着你。画面只留在这台电脑上。', lost: '画面里看不到你的脸', again: '重新记录放松的表情', denied: '此页面的摄像头被禁用。请在地址栏允许后重试。', none: '没有找到摄像头。', failed: '人脸识别无法启动。' },
  ja: { on: 'カメラで彼女の表情を動かす', off: 'カメラを切る', load: '準備しています…', rest: '彼女を見て、顔の力を抜いてください', follow: '彼女があなたの表情をまねています。映像はこのパソコンの外に出ません。', lost: '顔が映っていません', again: '力を抜いた顔をもう一度覚える', denied: 'このページではカメラが使えません。アドレスバーで許可してから、もう一度お試しください。', none: 'カメラが見つかりません。', failed: '顔の認識を開始できませんでした。' },
};
/** What `camera.js` leaves behind (vite.config.ts): the worker, and the finder's own files as base64, the program packed. */
interface Kit { worker: string; loader: string; wasm: string; model: string }
const bytes = (b: string): Uint8Array<ArrayBuffer> => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u; };
const unpack = async (u: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
let kit: Promise<Kit> | null = null;
/** A plain script tag, because a page opened from disk may not fetch its neighbours. */
const load = (): Promise<Kit> => (kit ??= new Promise<Kit>((ok, no) => { const s = document.createElement('script'), w = window as unknown as { nobodyCamera?: Kit }; s.src = './camera.js'; s.onload = () => { s.remove(); if (w.nobodyCamera) ok(w.nobodyCamera); else no(new Error('camera.js')); delete w.nobodyCamera; }; s.onerror = () => { kit = null; s.remove(); no(new Error('camera.js')); }; document.head.append(s); }));

export function webcam(root: HTMLElement, lang: Dil, send: (p: PuppetPose | null) => void): { stop(): void } {
  const w = WORDS[lang], add = <K extends keyof HTMLElementTagNameMap>(tag: K, id: string, to: HTMLElement): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.id = id; to.append(e); return e; };
  const button = add('button', 'webcam', root); button.type = 'button'; button.className = 'kose'; button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6.200h9.200v7.600H3zM12.200 9l4.800-2.600v7.200L12.200 11"/></svg>';
  const box = add('div', 'webcam-box', root), again = add('button', 'webcam-you', box), video = add('video', 'webcam-video', again), note = add('p', 'webcam-note', box); again.type = 'button'; again.title = w.again; again.setAttribute('aria-label', w.again); video.muted = video.playsInline = true; note.setAttribute('role', 'status'); box.inert = true;
  const solver = new Solver(); let run = 0, stream: MediaStream | null = null, worker: Worker | null = null, raf = 0, bye = 0, hush = 0;
  const say = (t: string): void => { if (note.textContent === t) return; note.textContent = t; note.classList.remove('quiet'); clearTimeout(hush); if (t === w.follow) hush = window.setTimeout(() => note.classList.add('quiet'), 6000); }, show = (on: boolean): void => { button.setAttribute('aria-pressed', String(on)); button.setAttribute('aria-label', on ? w.off : w.on); button.title = on ? w.off : w.on; };
  const stop = (why = ''): void => { run++; cancelAnimationFrame(raf); worker?.terminate(); worker = null; stream?.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; send(null); show(false); clearTimeout(bye); again.hidden = true; if (why) { say(why); box.classList.add('open'); bye = window.setTimeout(() => box.classList.remove('open'), 7000); } else box.classList.remove('open'); box.inert = true; };
  const start = async (): Promise<void> => {
    const me = ++run; clearTimeout(bye); show(true); say(w.load); box.classList.add('open'); solver.reset();
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError'); const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }); if (me !== run) { got.getTracks().forEach((t) => t.stop()); return; }
      stream = got; got.getVideoTracks()[0]?.addEventListener('ended', () => { if (me === run) stop(); }); video.srcObject = got; await video.play(); again.hidden = false; box.inert = false;
      const k = await load(), wasm = await unpack(bytes(k.wasm)); if (me !== run) return; const url = URL.createObjectURL(new Blob([k.worker], { type: 'text/javascript' })), wk = worker = new Worker(url); let busy = true, last = -1, lost = 0;
      wk.onerror = () => { if (me === run) stop(w.failed); }; wk.onmessage = ({ data }: MessageEvent<{ ready?: true; error?: string; seen?: Seen | null }>) => {
        if (me !== run) return; if (data.error) { console.error('webcam', data.error); stop(w.failed); return; } busy = false; if (data.ready) { URL.revokeObjectURL(url); say(w.rest); return; }
        if (!data.seen) { if (++lost > 20) { say(w.lost); send(null); } return; } lost = 0; const p = solver.solve(data.seen); if (p) { say(w.follow); send(p); } else say(w.rest);
      };
      const model = bytes(k.model); wk.postMessage({ loader: k.loader, wasm, model }, [wasm.buffer, model.buffer]);
      /* one picture on its way at a time; she draws at full speed whatever this does */ const tick = (): void => { if (me !== run) return; raf = requestAnimationFrame(tick); if (busy || video.readyState < 2 || video.currentTime === last) return; busy = true; last = video.currentTime; createImageBitmap(video).then((frame) => { if (me === run) wk.postMessage({ frame, t: performance.now() }, [frame]); else frame.close(); }, () => { busy = false; }); }; tick();
    } catch (x) { if (me !== run) return; const n = (x as Error).name; stop(n === 'NotAllowedError' || n === 'SecurityError' ? w.denied : n === 'NotFoundError' || n === 'OverconstrainedError' ? w.none : w.failed); }
  };
  again.hidden = true; again.onclick = () => { solver.reset(); say(w.rest); }; button.onclick = (e) => { if (stream || button.getAttribute('aria-pressed') === 'true') stop(); else void start(); if (e.detail) button.blur(); }; show(false);
  addEventListener('pagehide', () => stop()); return { stop: () => stop() };
}
