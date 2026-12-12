import { describe, it, expect } from 'vitest';
import {
  centres,
  cols,
  keep,
  move,
  peek,
  press,
  printable,
  project,
  release,
  reliefAt,
  rotate,
  size,
  smoothTool,
  start,
  turnFrame,
  undo,
  wipe,
} from '../../src/ui/infinity-galaxy/pin-pictures/pegs';
import { carvingRows } from '../../src/ui/infinity-galaxy/pin-pictures/carvings';
describe('Myra’s original carvings and peg frame', () => {
  it.each(['shell', 'leaf'] as const)(
    'samples the actual %s carving in its turned, translated coordinates',
    (shape) => {
      const pose = { x: 24, y: -8, angle: 90 },
        grid = carvingRows[shape],
        ix = 18,
        iy = 25;
      const x = (ix / (grid[0].length - 1) - 0.5) * size[shape].w,
        y = (iy / (grid.length - 1) - 0.5) * size[shape].h;
      const code = grid[iy]?.[ix] ?? '0';
      expect(parseInt(code, 36)).toBeGreaterThan(0);
      expect(
        reliefAt(shape, pose, { x: pose.x - y, y: pose.y + x }),
      ).toBeCloseTo((parseInt(code, 36) / 35) * 31, 9);
      expect(reliefAt(shape, pose, { x: pose.x + 200, y: pose.y })).toBe(0);
    },
  );
  it('raises only the pegs above the remaining clearance and holds each height after release', () => {
    const work = rotate(move(start(), { x: 12, y: -13 }), -31);
    const half = press(work, 0.5),
      full = press(half, 1, work.heights);
    expect(half.heights).toHaveLength(405);
    centres.forEach((p, i) => {
      const a = reliefAt(work.shape, work.pose, p);
      expect(half.heights[i]).toBe(Math.round(10 * Math.max(0, a - 15.5)) / 10);
      expect(full.heights[i]).toBe(Math.round(10 * a) / 10);
    });
    expect(
      half.heights.some((a, i) => a > 0 && a !== (full.heights[i] ?? 0)),
    ).toBe(true);
    expect(release(full).heights).toBe(full.heights);
    expect(release(full).pressure).toBe(0);
    expect(undo(full).heights).toEqual(work.heights);
  });
  it('can make a partial or overlapping print; previously raised heights persist', () => {
    const a = press(move(start(), { x: -90, y: -30 }), 1),
      right = move(release(a), { x: 100, y: 30 }),
      b = press(right, 0.9);
    expect(b.heights.every((z, i) => z >= (a.heights[i] ?? 0))).toBe(true);
    expect(b.heights.some((z, i) => z > 0 && a.heights[i] === 0)).toBe(true);
    expect(undo(b).heights).toEqual(a.heights);
    expect(printable(press(start(), 0.02))).toBe(false);
    expect(keep(peek(press(start(), 0.02))).note).toBe('more');
  });
  it('only wipes the circular footprint and continuous path between two sampled points', () => {
    const full = smoothTool(peek(press(start(), 1))),
      from = { x: -62, y: 5 },
      via = { x: -20, y: 5 },
      to = { x: 21, y: 5 };
    const s = wipe(wipe(full, from, via, full.heights), via, to, full.heights);
    centres.forEach((p, i) => {
      const dx = Math.max(from.x - p.x, 0, p.x - to.x);
      expect(s.heights[i]).toBe(
        Math.hypot(dx, p.y - 5) <= 22 ? 0 : full.heights[i],
      );
    });
    expect(s.heights.some((z, i) => !z && (full.heights[i] ?? 0) > 0)).toBe(
      true,
    );
    expect(s.heights.some((z) => z > 0)).toBe(true);
    expect(undo(s).heights).toBe(full.heights);
  });
  it('projects both ends of each independent side-view shaft onto the tilted board', () => {
    const p = centres[cols + 2];
    expect(p).toBeDefined();
    if (!p) return;
    const front = project(p, 18, false),
      foot = project(p, 0, true),
      side = project(p, 18, true);
    expect(front.x).toBe(p.x);
    expect(front.y).toBeCloseTo(p.y - 3.06);
    expect(side.x).toBeCloseTo(p.x + 0.19 * p.y);
    expect(side.y).toBeCloseTo(foot.y - 17.28);
  });
  it('keeps the original posed, locally edited reliefs as two separate pictures', () => {
    const shell = peek(
        press(rotate(move(start(), { x: -38, y: 12 }), 24), 0.94),
      ),
      second = keep(shell);
    expect(second.shape).toBe('leaf');
    expect(second.heights.every((z) => z === 0)).toBe(true);
    const cut = smoothTool(
        peek(press(rotate(move(second, { x: 19, y: -10 }), -36), 1)),
      ),
      leaf = wipe(cut, { x: 30, y: -20 }, { x: 59, y: -26 });
    const end = keep(leaf);
    expect(end.phase).toBe('gallery');
    expect(end.kept.map((r) => r.heights)).toEqual([
      shell.heights,
      leaf.heights,
    ]);
    expect(turnFrame(end).kept.map((r) => r.pose)).toEqual([
      shell.pose,
      leaf.pose,
    ]);
  });
});
