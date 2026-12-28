/**
 * How many lines of code is the man?   npm run count   (add --list for every file)
 *
 * Starts at src/sayfa/ana.ts, the page's entry, and follows every import (also `?raw`, `?kod`, import(), import.meta.glob and workers).
 * Counts the .ts, .wgsl and .css files it reaches. Blank lines and lines that hold only a comment are not counted.
 * Files that are only imported as types are not counted either: they leave nothing in the page.
 */
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const walk = (d) => fs.readdirSync(path.join(root, d), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}/${e.name}`) : [`${d}/${e.name}`]));
const all = new Set(walk('src')), KIND = /\.(ts|wgsl|css)$/;
const read = (f) => fs.readFileSync(path.join(root, f), 'utf8').replace(/\r/g, '');
const from = (spec, file) => path.posix.normalize(path.posix.join(path.posix.dirname(file), spec.split('?')[0]));
const glob = (pattern) => { const r = new RegExp(`^${pattern.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '[^/]*')}$`); return [...all].filter((f) => r.test(f)); };

/** The files a file imports. Comments and type-only imports are dropped first. */
function imports(file) {
  if (!file.endsWith('.ts')) return [];
  const text = read(file).replace(/'(?:[^'\\\n]|\\.)*'|"(?:[^"\\\n]|\\.)*"|\/\*[\s\S]*?\*\/|\/\/[^\n]*/g, (x) => (x[0] === '/' ? ' ' : x)).replace(/import\s+type\s[^;]*;/g, ' ');
  const out = [];
  for (const [, a] of text.matchAll(/(?:\bfrom|\bimport)\s*\(?\s*['"](\.[^'"]+)['"]/g)) out.push(from(a, file));
  for (const [, a] of text.matchAll(/new URL\(\s*['"](\.[^'"]+)['"]\s*,\s*import\.meta\.url/g)) out.push(from(a, file));
  for (const [, list, one] of text.matchAll(/import\.meta\.glob(?:<[\s\S]*?>)?\(\s*(?:\[([^\]]*)\]|(['"][^'"]+['"]))/g)) for (const [, p] of (list ?? one).matchAll(/['"]([^'"]+)['"]/g)) out.push(...glob(from(p, file)));
  return out;
}

/** Lines that are not blank and not only a comment. */
function count(file) {
  let inside = false, code = 0;
  for (let line of read(file).split('\n')) {
    if (inside) { const end = line.indexOf('*/'); if (end < 0) continue; line = line.slice(end + 2); inside = false; }
    const rest = line.replace(/\/\*.*?\*\//g, '').trim();
    if (rest.startsWith('/*')) { inside = true; continue; }
    if (rest && !rest.startsWith('//')) code++;
  }
  return code;
}

const seen = new Set(), queue = ['src/sayfa/ana.ts'];
while (queue.length) { const f = queue.pop(); if (seen.has(f) || !all.has(f) || !KIND.test(f)) continue; seen.add(f); queue.push(...imports(f)); }
const kinds = {}; let total = 0;
for (const f of [...seen].sort()) { const n = count(f), k = (kinds[path.extname(f)] ??= { files: 0, lines: 0 }); k.files++; k.lines += n; total += n; if (process.argv.includes('--list')) console.log(String(n).padStart(6), f); }
console.log(`${total.toLocaleString('en-US')} lines of code in ${seen.size} files:`, Object.entries(kinds).map(([k, v]) => `${k} ${v.lines.toLocaleString('en-US')} (${v.files} files)`).join(', '));
