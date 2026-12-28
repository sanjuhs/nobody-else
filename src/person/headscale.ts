/** The head under the hair changes with age, and hair and clips go with it. The numbers come from skull.ts; this packs them for the shader, three ages to a word. */
import CODE from './headscale.wgsl?raw'; import { SKULL } from './skull.ts';

const byte = (mm: number): number => Math.round(Math.max(-1, Math.min(1, mm / 25)) * 127) & 255;
const words = SKULL.mm[8].map((v, i) => ((byte(v) | (byte(SKULL.mm[24][i]) << 8) | (byte(SKULL.mm[90][i]) << 16)) >>> 0) + 'u');
export const HEADSCALE = `const SKULL_W = ${SKULL.across}u; const SKULL_H = ${SKULL.down}u; const SKULL_CHILD = ${SKULL.child}; const SKULL = array<u32, ${words.length}>(${words.join()});\n${CODE}`;
