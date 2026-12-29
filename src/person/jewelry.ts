/**
 * HER THINGS: two gold hoops, two butterfly clips and a hair tie. Like everything else here they are not models from a file but a few curves:
 * the hoop is a circle swept along a circle, a wing is an outline in polar coordinates, and its veins and dots are drawn by the shader.
 * Millimetres, in the head's own space (+x her left, +y up, +z towards you); the clips ride on the head, the hoops hang from the ear lobes.
 */
import { Cizim, type Kaynaklar } from '../cizici/boru.ts';
import type { Ek } from '../cizici/cizici.ts';
import type { Gpu } from '../ortak/gpu.ts';
import { BOLGELER, type Kafa } from '../sozlesme/kafa.ts';
import { BUNCH, TIE } from './hair/groom.ts'; import JEWEL from './jewelry.wgsl?raw'; import { HEADSCALE as SCALE } from './headscale.ts';

const CODE = `\n${SCALE}\n${JEWEL}`, SHAPE = CODE.slice(0, CODE.indexOf('fn jewelLit(')).replace('@bag var atlas: texture_depth_2d;', '');

type P3 = [number, number, number];
const add = (a: P3, b: P3, k = 1): P3 => [a[0] + k * b[0], a[1] + k * b[1], a[2] + k * b[2]];
const cross = (a: P3, b: P3): P3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: P3): P3 => { const l = Math.hypot(...a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

export const JEWELRY = {
  /** ring: middle of the tube to the centre; tube: its radius; turn: degrees away from facing you */ hoop: { ring: 5.9, tube: 2.25, turn: 44 },
  /** where each clip sits, the way it faces, how it is turned, wingspan */ clips: [{ at: [48.5, 151, -29] as P3, faces: [0.46, 0.46, 0.76] as P3, roll: -40, span: 32 }, { at: [87, 102.5, -24.5] as P3, faces: [0.66, 0.24, 0.71] as P3, roll: -24, span: 24 }],
};
/** What a point is made of; jewelry.wgsl knows the same numbers. */ const GOLD = 0, FOREWING = 1, HINDWING = 2, BODY = 3, CLOTH = 8;
/** Outlines, wingspan 1: angle in degrees from straight out to the side, distance from the body. */
const FORE = [[-16, 0.24], [-4, 0.36], [6, 0.4], [18, 0.43], [30, 0.5], [40, 0.56], [48, 0.575], [56, 0.53], [64, 0.41], [72, 0.23], [79, 0.05]], HIND = [[-86, 0.12], [-78, 0.3], [-68, 0.41], [-56, 0.455], [-44, 0.445], [-30, 0.43], [-16, 0.4], [0, 0.36], [12, 0.26], [22, 0.12]];
const along = (T: number[][], x: number): number => { let i = 0; while (i < T.length - 2 && T[i + 1][0] < x) i++; const t = (x - T[i][0]) / (T[i + 1][0] - T[i][0]), s = t * t * (3 - 2 * t); return T[i][1] + (0.5 * t + 0.5 * s) * (T[i + 1][1] - T[i][1]); };

/** 12 numbers a corner: place, material, normal, ear (0 none, 1 left, 2 right), u, v, spare. */
export function jewelryMesh(kafa: Pick<Kafa, 'konum' | 'bolge'>): { corners: Float32Array<ArrayBuffer>; anchors: [number, number] } {
  const out: number[] = [], put = (p: P3, n: P3, mat: number, ear: number, u: number, v: number): void => { out.push(p[0] / 1e3, p[1] / 1e3, p[2] / 1e3, mat, ...n, ear, u, v, 0, 0); };
  const sheet = (nu: number, nv: number, at: (u: number, v: number) => P3, mat: number, ear: number): void => {
    const e = 1e-3, nor = (u: number, v: number): P3 => unit(cross(add(at(Math.min(u + e, 1), v), at(Math.max(u - e, 0), v), -1), add(at(u, Math.min(v + e, 1)), at(u, Math.max(v - e, 0)), -1)));
    const P: P3[] = [], N: P3[] = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { P.push(at(i / nu, j / nv)); N.push(nor(Math.min(Math.max(i / nu, 0.004), 0.996), Math.min(Math.max(j / nv, 0.004), 0.996))); }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) for (const [a, b] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const k = (j + b) * (nu + 1) + i + a; put(P[k], N[k], mat, ear, (i + a) / nu, (j + b) / nv); }
  };
  // --- hoops: through the lobe, a little above its lower edge
  const E = BOLGELER.indexOf('kulak'), K = kafa.konum, anchors: [number, number] = [0, 0], H = JEWELRY.hoop, turn = (H.turn * Math.PI) / 180;
  [1, -1].forEach((side, s) => {
    let low = 1e9, best = 1e9, hole: P3 = [0, 0, 0]; for (let i = 0; i < K.length; i += 3) if (kafa.bolge[i / 3] === E && K[i] * side > 0.06) low = Math.min(low, 1e3 * K[i + 1]);
    let sx = 0, sz = 0, n = 0; for (let i = 0; i < K.length; i += 3) if (kafa.bolge[i / 3] === E && K[i] * side > 0.06 && Math.abs(1e3 * K[i + 1] - low - 3) < 1.2) { sx += 1e3 * K[i]; sz += 1e3 * K[i + 2]; n++; } hole = [sx / n, low + 3.2, sz / n + 0.6];
    for (let i = 0; i < K.length; i += 3) if (kafa.bolge[i / 3] === E) { const d = Math.hypot(1e3 * K[i] - hole[0], 1e3 * K[i + 1] - hole[1], 1e3 * K[i + 2] - hole[2]); if (d < best) { best = d; anchors[s] = i / 3; } }
    const c = add(hole, [0, -H.ring, 0]), out1: P3 = [side * Math.cos(turn), 0, Math.sin(turn)], axis = cross(out1, [0, 1, 0]);
    sheet(56, 14, (u, v) => { const a = 2 * Math.PI * u, b = -2 * Math.PI * v * side, r = add([0, Math.cos(a), 0], out1, Math.sin(a)), t = H.tube * (1 + 0.12 * Math.cos(a + Math.PI)); return add(add(c, r, H.ring + t * Math.cos(b)), axis, t * Math.sin(b)); }, GOLD, s + 1);
  });
  // --- the hair tie: a band of cloth around the bundle, gathered in small pleats
  { const up = unit([0.10, 0.92, -0.38]), e1 = unit(cross(up, [0, 0, 1])), e2 = cross(up, e1), at0 = add(TIE, up, 1.5);
    sheet(150, 12, (u, v) => { const a = 2 * Math.PI * u, b = -2 * Math.PI * v, pleat = 1 + 0.10 * Math.sin(23 * a + 1.5 * Math.sin(3 * a)) + 0.05 * Math.sin(41 * a), r: P3 = add([e1[0] * Math.cos(a), e1[1] * Math.cos(a), e1[2] * Math.cos(a)], e2, Math.sin(a)); return add(add(at0, r, BUNCH + 0.9 + 1.9 * pleat * Math.cos(b)), up, 3.6 * pleat * Math.sin(b) + 0.5 * Math.sin(2 * a)); }, CLOTH, 0); }
  // --- butterflies
  for (const C of JEWELRY.clips) {
    const n = unit(C.faces), q = (C.roll * Math.PI) / 180, x0 = unit(cross([0, 1, 0], n)), y0 = cross(n, x0), X = add([x0[0] * Math.cos(q), x0[1] * Math.cos(q), x0[2] * Math.cos(q)], y0, Math.sin(q)), Y = cross(n, X), W = C.span, put3 = (x: number, y: number, z: number): P3 => add(add(add(C.at, X, W * x), Y, W * y), n, W * z);
    for (const side of [1, -1]) for (const [T, mat, bx, by, lift, up] of [[HIND, HINDWING, 0.015, 0.0, 0.2, 0.0], [FORE, FOREWING, 0.02, 0.05, 0.3, 0.016]] as [number[][], number, number, number, number, number][]) {
      const lo = T[0][0], hi = T[T.length - 1][0];
      sheet(22, 40, (u, v) => { const w = side > 0 ? v : 1 - v, d = lo + w * (hi - lo), a = (d * Math.PI) / 180, edge = 1 - 0.035 * Math.abs(Math.sin(Math.PI * w * 6)), r = u * along(T, d) * edge, x = r * Math.cos(a); return put3(side * (bx + x), by + r * Math.sin(a), up + lift * x - 0.42 * x * x + 0.012 * Math.sin(9 * w + 2) * u * u); }, mat + (side > 0 ? 0 : 4), 0);
    }
    sheet(18, 10, (u, v) => { const y = -0.2 + 0.46 * u, bead = 0.78 + 0.22 * Math.abs(Math.sin(Math.PI * u * 5)), r = 0.027 * Math.sqrt(Math.max(1 - (2 * u - 1) ** 4, 0)) * bead, a = -2 * Math.PI * v; return put3(r * Math.cos(a), y, 0.03 + r * Math.sin(a)); }, BODY, 0);
    for (const side of [1, -1]) sheet(14, 6, (u, v) => { const a = -2 * Math.PI * v, r = 0.0075 + 0.012 * Math.max(0, 1 - Math.abs(u - 0.95) / 0.06), bend = side * (0.012 + 0.15 * u * u); return put3(bend + r * Math.cos(a), 0.24 + 0.2 * u, 0.04 + 0.05 * u + r * Math.sin(a)); }, BODY, 0);
  }
  return { corners: new Float32Array(out), anchors };
}

/** Two passes: `solid` with the skin, before the picture is smoothed over time; `depth` right before the hair, so strands know what is in front of them. */
export async function jewelry(g: Gpu, SCENE: string, kafa: Kafa): Promise<{ solid: Ek; depth: Ek; age(y: number): void }> {
  const M = jewelryMesh(kafa), n = M.corners.length / 12, K = kafa.konum, rest = M.anchors.flatMap((v) => [K[3 * v], K[3 * v + 1], K[3 * v + 2], v]), info = new Float32Array([...rest, 1, 0, 0, 0]), z: GPUDepthStencilState = { format: 'depth32float', depthCompare: 'greater', depthWriteEnabled: true };
  const [solid, depth, lamp] = await Promise.all([Cizim.kur(g, 'jewelry', SCENE + CODE, { hedef: ['rgba16float', 'rg16float'], derinlik: z }), Cizim.kur(g, 'jewelryDepth', SCENE + CODE, { hedef: [], fs: null, derinlik: z }), Cizim.kur(g, 'jewelryLamp', SCENE + SHAPE /* draws into the shadow map, so it must not mention it */, { hedef: [], fs: null, vs: 'lampVs', derinlik: { format: 'depth16unorm', depthCompare: 'less', depthWriteEnabled: true } })]);
  const mine: Kaynaklar = { jewel: g.tampon(M.corners), jewelU: g.duzgun(info) }; let k: Kaynaklar | null = null;
  return {
    age(y) { info[8] = y; g.d.queue.writeBuffer(mine.jewelU as GPUBuffer, 0, info); },
    solid: { sirasi: 'opak', ad: 'jewelry', lampsBefore(_, kay) { k = kay; }, lampsDraw(p, view, S) { if (!k) return; if (view === 0) lamp.kullan(p, { ...k, ...mine, S }); p.draw(n, 1, 0, view); },
      ciz(e, h, S, kay) { const p = e.beginRenderPass({ label: 'jewelry', colorAttachments: [h.renk, h.hareket].map((view) => ({ view, loadOp: 'load', storeOp: 'store' })), depthStencilAttachment: { view: h.derinlik, depthLoadOp: 'load', depthStoreOp: 'store' } }); solid.kullan(p, { ...kay, ...mine, S }); p.draw(n); p.end(); } },
    depth: { sirasi: 'ust', ad: 'jewelryDepth', ciz(e, h, S, kay) { const p = e.beginRenderPass({ label: 'jewelryDepth', colorAttachments: [], depthStencilAttachment: { view: h.derinlik, depthLoadOp: 'load', depthStoreOp: 'store' } }); depth.kullan(p, { ...kay, ...mine, S }); p.draw(n); p.end(); } },
  };
}
