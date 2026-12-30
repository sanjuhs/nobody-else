/**
 * DO YOUR TEETH MEET? The face finder knows where lips are and nothing of what is between them, so EE through closed teeth and EH through open ones look the same to it.
 * But the picture shows it: down a few lines from the upper lip to the lower one, teeth are bright and hardly red, and between two rows of them it is dark or tongue-red. How many millimetres of that there are is how far the jaw is open.
 */
type Marks = ArrayLike<number>;
/** side of the little square of picture around your mouth, in dots */ export const PATCH = 96;
/** the same five lines from the inner edge of the upper lip to that of the lower */ const LINES = [[81, 178], [82, 87], [13, 14], [312, 317], [311, 402]] as const, N = 32;
/** and across the red of each lip, to know how red yours are here and now */ const RED = [[0, 13], [37, 82], [267, 312], [14, 17], [87, 84], [317, 314]] as const;
const eyes = (m: Marks): number => Math.hypot(m[99] - m[789], m[100] - m[790], m[101] - m[791]) || 1;
/** Which square of the picture to look at: its corner and its side. */
export const square = (m: Marks): [x: number, y: number, side: number] => { const s = 0.6 * eyes(m); return [(m[39] + m[42]) / 2 - s / 2, (m[40] + m[43]) / 2 - s / 2, s]; };
const median = (a: number[]): number => { const b = [...a].sort((x, y) => x - y), h = b.length >> 1; return b.length % 2 ? b[h] : (b[h - 1] + b[h]) / 2; };

/** Millimetres between the two rows, on a face whose eyes are 88 mm apart; null when they cannot both be seen. `px`: that square, PATCH x PATCH dots of red, green, blue and one more. */
export function between(px: ArrayLike<number>, m: Marks): number | null {
  const [x0, y0, side] = square(m), k = PATCH / side, mm = 88 / eyes(m), at = (x: number, y: number): [number, number] => {
    const u = Math.min(PATCH - 1.001, Math.max(0, (x - x0) * k - 0.5)), v = Math.min(PATCH - 1.001, Math.max(0, (y - y0) * k - 0.5)), i = u | 0, j = v | 0, a = u - i, b = v - j, c = (n: number): number => { const q = 4 * (j * PATCH + i) + n; return (1 - b) * ((1 - a) * px[q] + a * px[q + 4]) + b * ((1 - a) * px[q + 4 * PATCH] + a * px[q + 4 * PATCH + 4]); };
    const r = c(0), g = c(1), l = c(2); return [(r + g + l) / 3, (2 * r) / Math.max(2, g + l)];
  }, line = (a: number, b: number, from = 0, to = 1): [number, number][] => Array.from({ length: N }, (_, i) => { const t = from + ((to - from) * (i + 0.5)) / N; return at(m[3 * a] + t * (m[3 * b] - m[3 * a]), m[3 * a + 1] + t * (m[3 * b + 1] - m[3 * a + 1])); });
  const L = LINES.map(([a, b]) => mm * Math.hypot(m[3 * b] - m[3 * a], m[3 * b + 1] - m[3 * a + 1])), seen = LINES.map(([a, b], i) => (L[i] < 5 ? [] : line(a, b))), all = seen.flat(); if (all.length < 3 * N) return null;
  const light = all.map((q) => q[0]).sort((a, b) => a - b)[(0.92 * all.length) | 0], red = all.filter((q) => q[0] > 0.8 * light).map((q) => q[1]).sort((a, b) => a - b), white = red[(0.3 * red.length) | 0], lips = median(RED.flatMap(([a, b]) => line(a, b, 0.25, 0.75).map((q) => q[1]))); if (light < 28 || !(white < 0.86 * lips)) return null;
  const holes: number[] = []; seen.forEach((s, i) => {
    if (!s.length) return; const one = L[i] / N, runs: [number, number][] = []; let from = -1; for (let n = 0; n <= N; n++) { const tooth = n < N && s[n][0] > 0.62 * light && s[n][1] < Math.min(1.28 * white, 0.93 * lips); if (tooth && from < 0) from = n; else if (!tooth && from >= 0) { if ((n - from) * one > 1) runs.push([from, n]); from = -1; } }
    if (runs.length > 1) holes.push(Math.max(...runs.slice(1).map((r, j) => r[0] - runs[j][1])) * one); /* one row alone is never this high: these are two that meet */ else if (runs.length && (runs[0][1] - runs[0][0]) * one > 10.8) holes.push(0);
  });
  if (holes.length < 2) return null; /* toward the corners the rows part even when the front teeth meet: the smaller ones count */ const hole = holes.sort((a, b) => a - b)[Math.floor((holes.length - 1) / 3)]; /* two rows and what is seen of the gums are 21 mm at most: the rest is a tongue, put out and as bright as teeth */ return Math.max(...L) - hole < 21 ? hole : null;
}
