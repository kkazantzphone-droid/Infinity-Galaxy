export type Fossil = 'ammonite' | 'fern';
export type Direction = 'left' | 'up' | 'down' | 'right';
// Positions are percentages of the uncropped painting. The brush is round in its 600 × 400 artboard.
export type Point = { x: number; y: number };
type Pair = readonly [number, number];
type Section = readonly [number, number, number, number];
export const fossils = ['ammonite', 'fern'] as const;
export const brushRadius = 30;
const grain = 5;
const columns = 120;
const rows = 80;

function roundedShoreline(vertices: readonly Pair[]): Point[] {
  const points: Point[] = [];
  vertices.forEach(([x, y], i) => {
    const [nextX, nextY] = vertices[(i + 1) % vertices.length] ?? [x, y];
    points.push(
      { x: x * 0.75 + nextX * 0.25, y: y * 0.75 + nextY * 0.25 },
      { x: x * 0.25 + nextX * 0.75, y: y * 0.25 + nextY * 0.75 },
    );
  });
  return points;
}
export const banks: Record<Fossil, Point[]> = {
  ammonite: roundedShoreline([
    [28, 16],
    [36, 18],
    [42, 23],
    [46, 33],
    [46, 46],
    [49, 56],
    [47, 65],
    [41, 70],
    [34, 75],
    [24, 76],
    [15, 70],
    [9, 61],
    [7, 49],
    [8, 37],
    [11, 29],
    [17, 21],
    [22, 19],
  ]),
  fern: roundedShoreline([
    [60, 83],
    [55, 79],
    [53, 69],
    [50.5, 59],
    [51.8, 49],
    [53, 38],
    [58, 30],
    [63, 25],
    [69, 20],
    [76, 17],
    [83, 12],
    [90, 11],
    [93, 13],
    [93.5, 22],
    [90, 33],
    [91, 41],
    [90, 52],
    [86, 62],
    [80, 73],
    [71, 79],
    [65, 82],
  ]),
};
// Sample several parts of the painted fossil, including the whorl and the fern's branching stem.
const sections: Record<Fossil, readonly Section[]> = {
  ammonite: [
    [27.7, 30.5, 8, 7.5],
    [29.2, 43.2, 6, 9],
    [19.4, 49, 6.2, 9],
    [32.5, 59.5, 8, 8],
  ],
  fern: [
    [65, 63.5, 6.8, 8.5],
    [66.5, 49.5, 7, 8],
    [77.4, 45, 6.7, 8],
    [79, 30.7, 6.5, 8.5],
  ],
};
function inside(point: Point, polygon: readonly Point[]) {
  let enclosed = false;
  let b = polygon.at(-1);
  if (!b) return false;
  for (const a of polygon) {
    if (
      a.y > point.y !== b.y > point.y &&
      point.x < ((b.x - a.x) * (point.y - a.y)) / (b.y - a.y) + a.x
    )
      enclosed = !enclosed;
    b = a;
  }
  return enclosed;
}
function grainCenter(col: number, row: number): Point {
  return { x: ((col + 0.5) * 100) / columns, y: ((row + 0.5) * 100) / rows };
}
function measureSand() {
  const owners = new Array<Fossil | undefined>(columns * rows);
  const samples = {
    ammonite: sections.ammonite.map((): number[] => []),
    fern: sections.fern.map((): number[] => []),
  };
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < columns; col++) {
      const point = grainCenter(col, row);
      const fossil = fossils.find((name) => inside(point, banks[name]));
      if (!fossil) continue;
      const index = row * columns + col;
      owners[index] = fossil;
      sections[fossil].forEach(([x, y, rx, ry], part) => {
        if (((point.x - x) / rx) ** 2 + ((point.y - y) / ry) ** 2 <= 1)
          samples[fossil][part]?.push(index);
      });
    }
  }
  return { owners, samples };
}
let sand: ReturnType<typeof measureSand> | undefined;
function sandMap() {
  return (sand ??= measureSand());
}

export interface BeachState {
  brush: Point;
  cleared: ReadonlySet<number>;
  found: readonly Fossil[];
  progress: Readonly<Record<Fossil, number>>;
  phase: 'brushing' | 'miss' | 'found' | 'ready' | 'shore';
}
export const opening: BeachState = {
  brush: { x: 23, y: 38 },
  cleared: new Set(),
  found: [],
  progress: { ammonite: 0, fern: 0 },
  phase: 'brushing',
};
export type BeachAction =
  | { type: 'stroke'; from: Point; to: Point; continuing?: boolean }
  | { type: 'move'; direction: Direction; brushing?: boolean }
  | { type: 'dab' }
  | { type: 'shore' }
  | { type: 'replay' };
const steps: Record<Direction, Pair> = {
  left: [-6, 0],
  right: [6, 0],
  up: [0, -8],
  down: [0, 8],
};
export function beachPoint(x: number, y: number): Point {
  return { x: Math.max(0, Math.min(100, x)), y: Math.max(0, Math.min(100, y)) };
}
function sweep(state: BeachState, from: Point, to: Point) {
  const { owners } = sandMap();
  const dx = (to.x - from.x) * 6,
    dy = (to.y - from.y) * 4;
  const squaredLength = dx * dx + dy * dy;
  const left = Math.max(
    0,
    Math.floor((Math.min(from.x, to.x) * 6 - brushRadius) / grain),
  );
  const top = Math.max(
    0,
    Math.floor((Math.min(from.y, to.y) * 4 - brushRadius) / grain),
  );
  const right = Math.min(
    columns - 1,
    Math.floor((Math.max(from.x, to.x) * 6 + brushRadius) / grain),
  );
  const bottom = Math.min(
    rows - 1,
    Math.floor((Math.max(from.y, to.y) * 4 + brushRadius) / grain),
  );
  let changed: Set<number> | undefined;
  for (let row = top; row <= bottom; row++) {
    for (let col = left; col <= right; col++) {
      const id = row * columns + col;
      const owner = owners[id];
      if (!owner || state.found.includes(owner) || state.cleared.has(id))
        continue;
      const px = (col + 0.5) * grain - from.x * 6,
        py = (row + 0.5) * grain - from.y * 4;
      const at = squaredLength
        ? Math.max(0, Math.min(1, (px * dx + py * dy) / squaredLength))
        : 0;
      if ((px - at * dx) ** 2 + (py - at * dy) ** 2 <= brushRadius ** 2) {
        changed ??= new Set(state.cleared);
        changed.add(id);
      }
    }
  }
  return changed;
}
export function brushBeach(state: BeachState, action: BeachAction): BeachState {
  if (action.type === 'replay')
    return state.phase === 'shore' ? opening : state;
  if (action.type === 'shore')
    return state.phase === 'ready' ? { ...state, phase: 'shore' } : state;
  if (state.phase === 'ready' || state.phase === 'shore') return state;
  const from = action.type === 'stroke' ? action.from : state.brush;
  let to = action.type === 'stroke' ? action.to : state.brush;
  if (action.type === 'move') {
    const [dx, dy] = steps[action.direction];
    to = beachPoint(state.brush.x + dx, state.brush.y + dy);
    if (!action.brushing) return { ...state, brush: to, phase: 'brushing' };
  }
  const cleared = sweep(state, from, to);
  if (!cleared) {
    const continuing =
      action.type === 'move'
        ? action.brushing
        : action.type === 'stroke' && action.continuing;
    const phase = continuing && state.phase === 'found' ? 'found' : 'miss';
    return { ...state, brush: to, phase };
  }
  const found = [...state.found];
  const progress = { ...state.progress };
  const { samples } = sandMap();
  for (const fossil of fossils) {
    if (found.includes(fossil)) continue;
    const parts = samples[fossil].map(
      (region) => region.filter((id) => cleared.has(id)).length / region.length,
    );
    const average =
      parts.reduce((total, part) => total + part, 0) / parts.length;
    if (average >= 0.52 && parts.filter((part) => part >= 0.35).length >= 3) {
      found.push(fossil);
      progress[fossil] = 100;
    } else progress[fossil] = Math.round(average * 100);
  }
  return {
    brush: to,
    cleared,
    found,
    progress,
    phase:
      found.length === 2
        ? 'ready'
        : found.length > state.found.length
          ? 'found'
          : 'brushing',
  };
}

// Join adjacent removed grains into strips to keep the mask compact during long drags.
export function footprint(cleared: ReadonlySet<number>): string {
  if (!cleared.size) return '';
  const strip: string[] = [];
  for (let row = 0; row < rows; row++) {
    let col = 0;
    while (col < columns) {
      if (!cleared.has(row * columns + col)) {
        col++;
        continue;
      }
      const start = col++;
      while (col < columns && cleared.has(row * columns + col)) col++;
      strip.push(
        `M${start * grain} ${row * grain}h${(col - start) * grain}v${grain}H${start * grain}Z`,
      );
    }
  }
  return strip.join('');
}
