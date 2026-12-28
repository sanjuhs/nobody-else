/** Writes her skin numbers (person.ts) into the skin shader. Every constant must be found, or the build of the shader stops here instead of quietly drawing someone else. */
import { HER } from './person.ts';

const VALUES: Record<string, number> = { HER_MEL: HER.skin.melanin, HER_KAN: HER.skin.blood, CIL_GUC: HER.freckles.strength, CIL_PAY: HER.freckles.amount };

export const herSkin = (wgsl: string): string => Object.entries(VALUES).reduce((code, [name, value]) => {
  const line = new RegExp(`const ${name} = [0-9.]+;`);
  if (!line.test(code)) throw new Error(`skin: ${name} is missing from ten.wgsl`);
  return code.replace(line, `const ${name} = ${value.toFixed(4)};`);
}, wgsl);
