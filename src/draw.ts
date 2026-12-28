/**
 * The pencil. Every flag is drawn on a grid of 30 x 20, from the top left corner, and becomes percentages.
 * A flag has a background made of gradients and up to two pseudo-elements, each cut into any number of shapes.
 */
export type Point = readonly [x: number, y: number];
export type Shape = Point[];
/** A color or a gradient. In a list, each one is painted over the one before it. */
export type Paint = string | string[];
export type Styles = { [property: string]: string | Styles };

export const W = 30;
export const H = 20;
const round = (n: number) => Math.round(n * 10) / 10;
const px = (x: number) => `${round((x / W) * 100)}%`;
const py = (y: number) => `${round((y / H) * 100)}%`;
const CLEAR = '#0000';

/* Paint */

function bands(direction: string, items: string[]): string {
  const parsed = items.map((item) => { const [color = '', size = '1'] = item.split(' '); return { color, size: Number(size) }; });
  const total = parsed.reduce((sum, band) => sum + band.size, 0);
  let end = 0;
  const stops = parsed.map(({ color, size }, i) => {
    end += size;
    return [color, i && '0', i < parsed.length - 1 && `${round((end / total) * 100)}%`].filter(Boolean).join(' ');
  });
  return `linear-gradient(${direction}${stops.join(', ')})`;
}
/** Horizontal bands from top to bottom: `h('red', 'white 2')` makes the white twice as tall. */
export const h = (...items: string[]) => bands('', items);
/** Vertical bands from left to right. */
export const v = (...items: string[]) => bands('90deg, ', items);

/** Bands along a diagonal. Each color ends at the percentage after it, with half a pixel of blending against jagged edges. */
export function diagonal(corner: string, ...items: (string | number)[]): string {
  const stops: string[] = [];
  for (let i = 0; i < items.length; i += 2) {
    const [start, end] = [items[i - 1], items[i + 1]];
    stops.push([items[i], start !== undefined && `calc(${start}% + .5px)`, end !== undefined && `calc(${end}% - .5px)`].filter(Boolean).join(' '));
  }
  return `linear-gradient(to ${corner}, ${stops.join(', ')})`;
}
/** A disc, or an ellipse when `ry` is given. */
export const disc = (color: string, x: number, y: number, rx: number, ry = rx) =>
  `radial-gradient(${px(rx)} ${py(ry)} at ${px(x)} ${py(y)}, ${color} calc(100% - .5px), ${CLEAR} calc(100% + .5px))`;
/** A rectangle in the top left corner. */
export const canton = (color: string, x: number, y: number) => `conic-gradient(from 270deg at ${px(x)} ${py(y)}, ${color} 90deg, ${CLEAR} 0)`;
/** Four quarters, clockwise from the top right. */
export const quarters = (a: string, b: string, c: string, d: string) => `conic-gradient(${a} 25%, ${b} 0 50%, ${c} 0 75%, ${d} 0)`;
/** A flag cut by its two diagonals: one color above and below, the other on the sides. */
export const envelope = (vertical: string, sides: string, angle = 56.3) =>
  `conic-gradient(from ${-angle}deg, ${vertical} ${angle * 2}deg, ${sides} 0 180deg, ${vertical} 0 ${180 + angle * 2}deg, ${sides} 0)`;
/** A triangle that grows from its tip towards `direction`, in degrees clockwise from the top, and has no end. */
export const wedge = (color: string, x: number, y: number, half: number, direction = 270) =>
  `conic-gradient(from ${round(direction - half)}deg at ${px(x)} ${py(y)}, ${CLEAR}, ${color} 1deg ${round(half * 2 - 1)}deg, ${CLEAR} ${round(half * 2)}deg)`;

/* Shapes */

const polar = (x: number, y: number, r: number, degrees: number): Point => {
  const a = (degrees * Math.PI) / 180;
  return [x + r * Math.sin(a), y - r * Math.cos(a)];
};
const range = (n: number) => Array.from({ length: n }, (_, i) => i);

/** Any polygon: `poly(0, 0, 15, 10, 0, 20)`. */
export const poly = (...n: number[]): Shape => range(n.length / 2).map((i) => [n[i * 2]!, n[i * 2 + 1]!]);
export const rect = (x: number, y: number, w: number, height: number): Shape => poly(x, y, x + w, y, x + w, y + height, x, y + height);
/** The triangle that starts at the pole and ends in the middle of the height. */
export const hoist = (tip: number): Shape => poly(0, 0, tip, 10, 0, 20);
/** Half of a symmetric shape, from top to bottom on the right side, relative to its center. */
export const mirror = (x: number, y: number, scale: number, ...n: number[]): Shape => {
  const right = poly(...n);
  const left = right.map(([a, b]): Point => [-a, b]).reverse();
  return [...right, ...left].map(([a, b]) => [x + a * scale, y + b * scale]);
};
export const star = (x: number, y: number, r: number, { n = 5, inner = 0.382, turn = 0 }: { n?: number; inner?: number; turn?: number } = {}): Shape =>
  range(n * 2).map((i) => polar(x, y, i % 2 ? r * inner : r, turn + (i * 180) / n));
/** Many stars: `stars(1, 5, 5, 8, 3)` has two, with a radius of 1. */
export const stars = (r: number, ...n: number[]): Shape[] => poly(...n).map(([x, y]) => star(x, y, r));
/** Stars around a point. */
export const wreath = (x: number, y: number, radius: number, r: number, n: number): Shape[] =>
  range(n).map((i) => star(...polar(x, y, radius, (i * 360) / n), r));
export const oval = (x: number, y: number, rx: number, ry = rx, turn = 0): Shape => {
  const a = (turn * Math.PI) / 180;
  return range(24).map((i): Point => {
    const [ex, ey] = [rx * Math.sin((i * Math.PI) / 12), -ry * Math.cos((i * Math.PI) / 12)];
    return [x + ex * Math.cos(a) - ey * Math.sin(a), y + ex * Math.sin(a) + ey * Math.cos(a)];
  });
};
/** A thick arc, clockwise. */
export const arc = (x: number, y: number, outer: number, inner: number, from: number, to: number): Shape => {
  const steps = range(Math.max(4, Math.round(Math.abs(to - from) / 20)) + 1);
  const at = (r: number) => steps.map((i) => polar(x, y, r, from + ((to - from) * i) / (steps.length - 1)));
  return [...at(outer), ...at(inner).reverse()];
};
export const ring = (x: number, y: number, outer: number, inner: number): Shape => arc(x, y, outer, inner, 0, 360);
/** A disc of radius `r` bitten by another, of radius `bite`, whose center is `away` from it in `direction`. */
export const crescent = (x: number, y: number, r: number, bite: number, away: number, direction = 90): Shape => {
  const [bx, by] = polar(x, y, away, direction);
  // Where the two circles meet, as an angle from each center.
  const from = (near: number, far: number) => (Math.acos((near * near + away * away - far * far) / (2 * near * away)) * 180) / Math.PI;
  const [a, b] = [from(r, bite), 180 - from(bite, r)];
  const n = 14;
  return [
    ...range(n + 1).map((i) => polar(x, y, r, direction + a + ((360 - 2 * a) * i) / n)),
    ...range(n - 1).map((i) => polar(bx, by, bite, direction + 360 - b - ((360 - 2 * b) * (i + 1)) / n)),
  ];
};
export const line = (x1: number, y1: number, x2: number, y2: number, width: number): Shape => {
  const k = width / 2 / Math.hypot(x2 - x1, y2 - y1);
  const [dx, dy] = [(y2 - y1) * k, (x1 - x2) * k];
  return [[x1 + dx, y1 + dy], [x2 + dx, y2 + dy], [x2 - dx, y2 - dy], [x1 - dx, y1 - dy]];
};
/** Two crossed bars. Without a length, they go from edge to edge. */
export const cross = (x: number, y: number, width: number, length?: number): Shape[] => (length
  ? [rect(x - width / 2, y - length / 2, width, length), rect(x - length / 2, y - width / 2, length, width)]
  : [rect(x - width / 2, 0, width, H), rect(0, y - width / 2, W, width)]);
export const shield = (x: number, y: number, w: number, height: number): Shape =>
  mirror(x, y, 1, w / 2, -height / 2, w / 2, height * 0.1, w * 0.4, height * 0.28, 0, height / 2);
/** Shapes that go the same way around add up, and one that goes the other way is a hole. */
const isClockwise = (shape: Shape) => shape.reduce((sum, [x, y], i) => { const [nx, ny] = shape[(i + 1) % shape.length]!; return sum + x * ny - nx * y; }, 0) >= 0;
const holes = new WeakSet<Shape>();
/** Cuts a hole in the shapes around it. */
export const hole = (shape: Shape): Shape => {
  const cut = isClockwise(shape) ? [...shape].reverse() : shape;
  holes.add(cut);
  return cut;
};
/** Keeps only what is above a line, such as a sun that rises from the horizon. */
export const above = (y: number, shape: Shape): Shape => shape.map(([a, b]) => [a, Math.min(b, y)]);

/* CSS */

export interface Layer { paint: Paint; shapes: Shape[] }
export const cut = (paint: Paint, ...shapes: (Shape | Shape[])[]): Layer => ({
  paint, shapes: shapes.flatMap((s) => (Array.isArray(s[0]?.[0]) || !s.length ? s as Shape[] : [s as Shape]))
    .map((s) => (holes.has(s) || isClockwise(s) ? s : [...s].reverse())),
});

const background = (paint: Paint) => [paint].flat().reverse().join(', ');
/** One polygon for all the shapes. It goes back to the first point after each one, along a line with no width. */
function polygon(shapes: Shape[]): string {
  const start = shapes[0]![0]!;
  const points = shapes.flatMap((s, i) => (i ? [...s, s[0]!, start] : [...s, start]));
  return `polygon(${points.map(([x, y]) => `${px(x)} ${py(y)}`).filter((p, i, all) => p !== all[i - 1]).join(', ')})`;
}
const pseudo = ({ paint, shapes }: Layer): Styles => ({
  content: '""', position: 'absolute', inset: '0', background: background(paint), 'clip-path': polygon(shapes),
});

export function flag(base: Paint, before?: Layer, after?: Layer): Styles {
  return { background: background(base), ...(before && { '&::before': pseudo(before) }), ...(after && { '&::after': pseudo(after) }) };
}
