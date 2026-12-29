/** Writes her skin numbers (person.ts) into the skin shaders. Every constant must be found, or the build of the shader stops here instead of quietly drawing someone else. */
import { HER } from './person.ts';
import SKIN from './skin.wgsl?raw';

const { skin, lips } = HER, f = (...v: number[]): string => v.map((x) => x.toFixed(4)).join(', ');
/** Goes in front of deri.wgsl. */
export const HER_WGSL = `const HER_SKIN = vec4f(${f(skin.folds, skin.grain, skin.matt, skin.glow)}); const HER_LIP = vec4f(${f(Math.log(lips.tan), Math.log(lips.flush), lips.oxygen, lips.glow)});\n${SKIN}`;

const VALUES: Record<string, number> = { HER_MEL: skin.melanin, HER_KAN: skin.blood };
export const herSkin = (wgsl: string): string => Object.entries(VALUES).reduce((code, [name, value]) => {
  const line = new RegExp(`const ${name} = [0-9.]+;`);
  if (!line.test(code)) throw new Error(`skin: ${name} is missing from ten.wgsl`);
  return code.replace(line, `const ${name} = ${value.toFixed(4)};`);
}, wgsl);
