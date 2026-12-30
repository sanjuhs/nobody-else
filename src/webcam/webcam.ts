/**
 * YOUR FACE MOVES HERS, AND YOUR HANDS HER HANDS. A button in the corner opens the webcam; the face finder reads each picture in a worker and `solve.ts` turns it
 * into pulls on her muscles. A second worker looks for your hands (`handfinder.ts`); it comes after the first, so she follows your face as early as she can.
 * Nothing is loaded and no camera is touched before the button is pressed, and no picture leaves the computer.
 */
import './webcam.css';
import type { PuppetPose } from '../person/puppet.ts';
import type { Dil } from '../sayfa/dil.ts';
import type { HandSeen } from '../person/hands/arm.ts';
import type { HandMesh } from '../person/hands/shape.ts';
import type { FaceAt } from './handsolve.ts';

const WORDS: Record<Dil, { on: string; off: string; load: string; rest: string; follow: string; lost: string; again: string; denied: string; none: string; failed: string }> = {
  en: { on: 'Move her face and hands with your webcam', off: 'Turn the webcam off', load: 'Getting ready…', rest: 'Look at her and relax your face', follow: 'She follows you. The picture stays on this computer.', lost: 'Your face is out of the picture', again: 'Learn my relaxed face again', denied: 'The camera is blocked for this page. Allow it in the address bar and try again.', none: 'No camera found.', failed: 'The face finder could not start.' },
  tr: { on: 'Yüzünü ve ellerini kameranla oynat', off: 'Kamerayı kapat', load: 'Hazırlanıyor…', rest: 'Ona bak ve yüzünü gevşet', follow: 'Seni izliyor. Görüntü bu bilgisayarda kalır.', lost: 'Yüzün görüntüde değil', again: 'Gevşek yüzümü yeniden öğren', denied: 'Bu sayfada kamera engelli. Adres çubuğundan izin verip yeniden dene.', none: 'Kamera bulunamadı.', failed: 'Yüz bulucu açılamadı.' },
  es: { on: 'Mueve su cara y sus manos con tu cámara', off: 'Apagar la cámara', load: 'Preparando…', rest: 'Mírala y relaja la cara', follow: 'Ella te sigue. La imagen no sale de este ordenador.', lost: 'Tu cara está fuera de la imagen', again: 'Aprender otra vez mi cara relajada', denied: 'La cámara está bloqueada en esta página. Permítela en la barra de direcciones e inténtalo de nuevo.', none: 'No se encontró ninguna cámara.', failed: 'No se pudo iniciar el detector de caras.' },
  zh: { on: '用摄像头带动她的表情和双手', off: '关闭摄像头', load: '正在准备…', rest: '看着她，放松面部', follow: '她正在跟着你。画面只留在这台电脑上。', lost: '画面里看不到你的脸', again: '重新记录放松的表情', denied: '此页面的摄像头被禁用。请在地址栏允许后重试。', none: '没有找到摄像头。', failed: '人脸识别无法启动。' },
  ja: { on: 'カメラで彼女の表情と手を動かす', off: 'カメラを切る', load: '準備しています…', rest: '彼女を見て、顔の力を抜いてください', follow: '彼女があなたの表情をまねています。映像はこのパソコンの外に出ません。', lost: '顔が映っていません', again: '力を抜いた顔をもう一度覚える', denied: 'このページではカメラが使えません。アドレスバーで許可してから、もう一度お試しください。', none: 'カメラが見つかりません。', failed: '顔の認識を開始できませんでした。' },
};
/** What `camera.js` leaves behind (vite.config.ts): the worker, and the finder's own files as base64, the program packed. */
interface Kit { worker: string; loader: string; wasm: string; model: string }
const bytes = (b: string): Uint8Array<ArrayBuffer> => { const s = atob(b), u = new Uint8Array(s.length); for (let i = 0; i < u.length; i++) u[i] = s.charCodeAt(i); return u; };
const unpack = async (u: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> => new Uint8Array(await new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer());
/** A plain script tag, because a page opened from disk may not fetch its neighbours. */
const script = <T>(file: string, name: string): (() => Promise<T>) => { let kept: Promise<T> | null = null; return () => (kept ??= new Promise<T>((ok, no) => { const s = document.createElement('script'), w = window as unknown as Record<string, T | undefined>; s.src = `./${file}`; s.onload = () => { s.remove(); const v = w[name]; delete w[name]; if (v) ok(v); else no(new Error(file)); }; s.onerror = () => { kept = null; s.remove(); no(new Error(file)); }; document.head.append(s); })); };
const load = script<Kit>('camera.js', 'nobodyCamera'), /** the same for the hands: only their worker and their model */ loadHands = script<Pick<Kit, 'worker' | 'model'>>('hands.js', 'nobodyHands');
/** What goes to her hands: their shape once, then where they are; null lets them down. */ export type ToHands = { mesh: HandMesh } | { see: [HandSeen | null, HandSeen | null] } | null;

export function webcam(root: HTMLElement, lang: Dil, send: (p: PuppetPose | null) => void, hands: (h: ToHands) => void): { stop(): void } {
  const w = WORDS[lang], add = <K extends keyof HTMLElementTagNameMap>(tag: K, id: string, to: HTMLElement): HTMLElementTagNameMap[K] => { const e = document.createElement(tag); e.id = id; to.append(e); return e; };
  const button = add('button', 'webcam', root); button.type = 'button'; button.className = 'kose'; button.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><path d="M3 6.200h9.200v7.600H3zM12.200 9l4.800-2.600v7.200L12.200 11"/></svg>';
  const box = add('div', 'webcam-box', root), again = add('button', 'webcam-you', box), video = add('video', 'webcam-video', again), note = add('p', 'webcam-note', box); again.type = 'button'; again.title = w.again; again.setAttribute('aria-label', w.again); video.muted = video.playsInline = true; note.setAttribute('role', 'status'); box.inert = true;
  let run = 0, stream: MediaStream | null = null, worker: Worker | null = null, second: Worker | null = null, raf = 0, vid = 0, bye = 0, hush = 0;
  const say = (t: string): void => { if (note.textContent === t) return; note.textContent = t; note.classList.remove('quiet'); clearTimeout(hush); if (t === w.follow) hush = window.setTimeout(() => note.classList.add('quiet'), 6000); }, show = (on: boolean): void => { button.setAttribute('aria-pressed', String(on)); button.setAttribute('aria-label', on ? w.off : w.on); button.title = on ? w.off : w.on; };
  const stop = (why = ''): void => { run++; cancelAnimationFrame(raf); if (vid) video.cancelVideoFrameCallback(vid); vid = 0; worker?.terminate(); second?.terminate(); worker = second = null; hands(null); stream?.getTracks().forEach((t) => t.stop()); stream = null; video.srcObject = null; send(null); show(false); clearTimeout(bye); again.hidden = true; if (why) { say(why); box.classList.add('open'); bye = window.setTimeout(() => box.classList.remove('open'), 7000); } else box.classList.remove('open'); box.inert = true; };
  const start = async (): Promise<void> => {
    const me = ++run; clearTimeout(bye); show(true); say(w.load); box.classList.add('open');
    try {
      if (!navigator.mediaDevices?.getUserMedia) throw new DOMException('', 'NotFoundError'); const got = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: 'user', width: { ideal: 640 }, height: { ideal: 480 }, frameRate: { ideal: 30 } } }); if (me !== run) { got.getTracks().forEach((t) => t.stop()); return; }
      stream = got; got.getVideoTracks()[0]?.addEventListener('ended', () => { if (me === run) stop(); }); video.srcObject = got; await video.play(); again.hidden = false; box.inert = false;
      const k = await load(), wasm = await unpack(bytes(k.wasm)); if (me !== run) return; const url = URL.createObjectURL(new Blob([k.worker], { type: 'text/javascript' })), wk = worker = new Worker(url); let busy = true, last = -1, lost = 0, busyH = true, lastH = -1, face: FaceAt | null = null, cover: [number, number] = [0, 0], coverAt = 0 /* what your hands hide of your mouth and eyes, and when that was seen */, free = (): void => {}, handsAt = -9999, puzzled = false, lookedAt = 0;
      wk.onerror = () => { if (me === run) stop(w.failed); }; wk.onmessage = ({ data }: MessageEvent<{ ready?: true; error?: string; seen?: boolean; pose?: PuppetPose | null; face?: FaceAt | null; puzzled?: boolean }>) => {
        if (me !== run) return; if (data.error) { console.error('webcam', data.error); stop(w.failed); return; } busy = false; free(); if (data.ready) { URL.revokeObjectURL(url); say(w.rest); void more(); return; }
        if (!data.seen) { if (++lost > 20) { say(w.lost); send(null); } return; } lost = 0; face = data.face ?? face; puzzled = !!data.puzzled; const p = data.pose; if (p) { say(w.follow); send(p); } else say(w.rest);
      };
      /* her hands: if anything goes wrong here, her face goes on */ const more = async (): Promise<void> => { try { const q = await loadHands(); if (me !== run) return; const at = URL.createObjectURL(new Blob([q.worker], { type: 'text/javascript' })), h = second = new Worker(at), m = bytes(q.model), prog = await unpack(bytes(k.wasm)); if (me !== run) return;
        h.onmessage = ({ data }: MessageEvent<{ ready?: true; error?: string; mesh?: HandMesh; hands?: [HandSeen | null, HandSeen | null] | null; cover?: [number, number] }>) => { if (me !== run) return; if (data.error) { console.error('hands', data.error); h.terminate(); return; } if (data.mesh) { hands({ mesh: data.mesh }); return; } busyH = false; free(); if (data.ready) { URL.revokeObjectURL(at); return; } cover = data.cover ?? [0, 0]; coverAt = performance.now(); if (data.hands?.[0] || data.hands?.[1]) handsAt = coverAt; if (data.hands) hands({ see: data.hands }); };
        h.postMessage({ loader: k.loader, wasm: prog, model: m }, [prog.buffer, m.buffer]); } catch (x) { console.error('hands', x); } };
      const model = bytes(k.model); wk.postMessage({ loader: k.loader, wasm, model }, [wasm.buffer, model.buffer]);
      /* One picture on its way at a time; she draws at full speed whatever this does. Looking for hands costs as much as the whole face, and mostly there are none: six times a second is enough until one shows up, or until your mouth makes no sense, for then a hand may be in front of it */
      let shown = 0; const now: boolean = typeof (video as Partial<HTMLVideoElement>).requestVideoFrameCallback === 'function', look = (): void => {
        if (me !== run || video.readyState < 2) return; const t = performance.now(), W = video.videoWidth, H = video.videoHeight, at = now ? shown : video.currentTime /* its clock runs on between two pictures */;
        if (!busy && at !== last) { busy = true; last = at; createImageBitmap(video).then((frame) => { if (me === run) wk.postMessage({ frame, t, cover: t - coverAt < 400 ? cover : [0, 0] }, [frame]); else frame.close(); }, () => { busy = false; }); }
        if (!busyH && second && at !== lastH && (t - handsAt < 1000 || puzzled || t - lookedAt > 160)) { busyH = true; lastH = at; lookedAt = t; const h = second, wide = Math.min(W, t - handsAt < 1000 ? 480 : 320); createImageBitmap(video, { resizeWidth: wide, resizeHeight: Math.round((wide * H) / W), resizeQuality: 'low' }).then((frame) => { if (me === run) h.postMessage({ frame, t, face, size: [W, H] }, [frame]); else frame.close(); }, () => { busyH = false; }); }
      }, tick = (): void => { if (me !== run) return; if (now) { shown++; vid = video.requestVideoFrameCallback(tick); } else raf = requestAnimationFrame(tick); look(); };
      /* a picture that came while the finder was at work is not lost: it is taken the moment the finder is free */ free = look; tick();
    } catch (x) { if (me !== run) return; const n = (x as Error).name; stop(n === 'NotAllowedError' || n === 'SecurityError' ? w.denied : n === 'NotFoundError' || n === 'OverconstrainedError' ? w.none : w.failed); }
  };
  again.hidden = true; again.onclick = () => { worker?.postMessage({ again: true }); say(w.rest); }; button.onclick = (e) => { if (stream || button.getAttribute('aria-pressed') === 'true') stop(); else void start(); if (e.detail) button.blur(); }; show(false);
  addEventListener('pagehide', () => stop()); return { stop: () => stop() };
}
