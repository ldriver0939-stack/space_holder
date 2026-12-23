export interface Rect {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface TreemapInput {
  id: string;
  label: string;
  value: number;
}

export interface TreemapRect extends Rect {
  id: string;
  label: string;
  value: number;
  /** Share of the laid out total, 0..1. */
  share: number;
}

interface Area {
  input: TreemapInput;
  area: number;
}

/**
 * Squarified treemap layout (Bruls, Huizing & van Wijk).
 * Input values are laid out proportionally inside `bounds`; zero and negative
 * values are dropped. Rects are returned in input order of decreasing value.
 */
export function squarify(items: TreemapInput[], bounds: Rect): TreemapRect[] {
  const visible = items.filter((item) => item.value > 0);
  if (visible.length === 0 || bounds.w <= 0 || bounds.h <= 0) return [];

  const sorted = [...visible].sort((a, b) => b.value - a.value);
  const total = sorted.reduce((sum, item) => sum + item.value, 0);
  const scale = (bounds.w * bounds.h) / total;
  const areas: Area[] = sorted.map((input) => ({ input, area: input.value * scale }));

  const result: TreemapRect[] = [];
  let rect: Rect = { ...bounds };
  let row: Area[] = [];
  let index = 0;

  const emitRow = () => {
    if (row.length === 0) return;
    const { rects, rest } = layoutRow(row, rect);
    rects.forEach((placed, i) => {
      result.push({
        id: row[i].input.id,
        label: row[i].input.label,
        value: row[i].input.value,
        share: row[i].input.value / total,
        ...placed,
      });
    });
    rect = rest;
    row = [];
  };

  while (index < areas.length) {
    const side = Math.min(rect.w, rect.h);
    const candidate = [...row, areas[index]];
    if (row.length === 0 || worst(candidate, side) <= worst(row, side)) {
      row = candidate;
      index += 1;
    } else {
      emitRow();
    }
  }
  emitRow();

  return result;
}

function layoutRow(row: Area[], rect: Rect): { rects: Rect[]; rest: Rect } {
  const rowArea = row.reduce((sum, item) => sum + item.area, 0);
  const rects: Rect[] = [];

  if (rect.w >= rect.h) {
    const columnWidth = rowArea / rect.h;
    let y = rect.y;
    for (const item of row) {
      const height = columnWidth === 0 ? 0 : item.area / columnWidth;
      rects.push({ x: rect.x, y, w: columnWidth, h: height });
      y += height;
    }
    return {
      rects,
      rest: { x: rect.x + columnWidth, y: rect.y, w: Math.max(0, rect.w - columnWidth), h: rect.h },
    };
  }

  const rowHeight = rowArea / rect.w;
  let x = rect.x;
  for (const item of row) {
    const width = rowHeight === 0 ? 0 : item.area / rowHeight;
    rects.push({ x, y: rect.y, w: width, h: rowHeight });
    x += width;
  }
  return {
    rects,
    rest: { x: rect.x, y: rect.y + rowHeight, w: rect.w, h: Math.max(0, rect.h - rowHeight) },
  };
}

function worst(row: Area[], side: number): number {
  if (row.length === 0 || side <= 0) return Number.POSITIVE_INFINITY;
  let sum = 0;
  let max = 0;
  let min = Number.POSITIVE_INFINITY;
  for (const item of row) {
    sum += item.area;
    max = Math.max(max, item.area);
    min = Math.min(min, item.area);
  }
  if (sum <= 0 || min <= 0) return Number.POSITIVE_INFINITY;
  const sideSquared = side * side;
  const sumSquared = sum * sum;
  return Math.max((sideSquared * max) / sumSquared, sumSquared / (sideSquared * min));
}

/** Trims a rect by `gap` pixels on every side, keeping it non-negative. */
export function insetRect(rect: Rect, gap: number): Rect {
  const gapX = Math.min(gap, rect.w / 2);
  const gapY = Math.min(gap, rect.h / 2);
  return {
    x: rect.x + gapX,
    y: rect.y + gapY,
    w: Math.max(0, rect.w - gapX * 2),
    h: Math.max(0, rect.h - gapY * 2),
  };
}
