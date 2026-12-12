export type Page = 0 | 1;
export type Toy = 'star' | 'moon';
export type P = { x: number; y: number };
export type Treasure = { toy: Toy; at: number; inset: number };
export type Packed = Treasure & { page: Page; tucked: 'up' | 'down' };
export type Bag = {
  page: Page;
  phase: 'pack' | 'zip' | 'lookout';
  chosen: Toy;
  spot: number;
  item: Treasure | null;
  slider: number;
  tucked: 'up' | 'down' | null;
  caught: boolean;
  kept: Packed[];
  view: Page | null;
  open: [number, number];
  note:
    | 'pack'
    | 'choose'
    | 'miss'
    | 'zip'
    | 'catch'
    | 'slack'
    | 'freed'
    | 'closed'
    | 'next'
    | 'lookout'
    | 'open'
    | 'back';
};
const clamp = (n: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, n));
export const snag = (page: Page) => (page === 0 ? 0.53 : 0.66);
export const teeth = 32;
export const tray = (toy: Toy): P => ({
  x: toy === 'star' ? 216 : 384,
  y: 321,
});
export function display(s: Bag) {
  return s.phase === 'lookout' && s.view !== null ? s.view : s.page;
}
export function position(s: Bag) {
  return s.phase === 'lookout' && s.view !== null ? s.open[s.view] : s.slider;
}
export function seam(page: Page, t: number) {
  const sign = page === 0 ? -1 : 1,
    tilt = page === 0 ? 15 : -23,
    bow = page === 0 ? 44 : 49;
  const x = 103 + 394 * t,
    y = 176 + tilt * (t - 0.5) + sign * bow * Math.sin(Math.PI * t);
  const dy = tilt + sign * bow * Math.PI * Math.cos(Math.PI * t),
    l = Math.hypot(394, dy);
  return {
    x,
    y,
    nx: -dy / l,
    ny: 394 / l,
    angle: (Math.atan2(dy, 394) * 180) / Math.PI,
  };
}
export function line(page: Page, t: number, offset = 0): P {
  const a = seam(page, t);
  return { x: a.x + a.nx * offset, y: a.y + a.ny * offset };
}
export function gap(slider: number, t: number) {
  if (t <= slider || slider >= 1) return 0;
  return (
    36 *
    Math.sqrt(1 - slider) *
    Math.sin((Math.PI * (t - slider)) / (1 - slider))
  );
}
export function nearest(page: Page, p: P, offset = 0) {
  const sq = (t: number) => {
    const a = line(page, t, offset);
    return (p.x - a.x) ** 2 + (p.y - a.y) ** 2;
  };
  let k = 0,
    least = Infinity;
  for (let i = 0; i <= 30; i++) {
    const d = sq(i / 30);
    if (d < least) {
      least = d;
      k = i;
    }
  }
  let lo = Math.max(0, (k - 1) / 30),
    hi = Math.min(1, (k + 1) / 30);
  for (let i = 0; i < 22; i++) {
    const a = (2 * lo + hi) / 3,
      b = (lo + 2 * hi) / 3;
    if (sq(a) < sq(b)) hi = b;
    else lo = a;
  }
  const t = (lo + hi) / 2,
    at = t < 0.0002 ? 0 : t > 0.9998 ? 1 : t;
  const mid = seam(page, at);
  return {
    at,
    away: Math.sqrt(sq(at)),
    inset: (p.x - mid.x) * mid.nx + (p.y - mid.y) * mid.ny,
  };
}
export function start(page: Page = 0): Bag {
  return {
    page,
    phase: 'pack',
    chosen: 'star',
    spot: 0.36,
    item: null,
    slider: 0,
    tucked: null,
    caught: false,
    kept: [],
    view: null,
    open: [1, 1],
    note: page === 0 ? 'pack' : 'next',
  };
}
export const available = (s: Bag, toy: Toy) =>
  !s.kept.some((p) => p.toy === toy);
export function choose(s: Bag, toy: Toy): Bag {
  return s.phase === 'pack' && available(s, toy)
    ? { ...s, chosen: toy, note: 'choose' }
    : s;
}
export function put(s: Bag, toy: Toy, p: P): Bag {
  if (s.phase !== 'pack' || !available(s, toy)) return s;
  const hit = nearest(s.page, p);
  if (hit.at < 0.15 || hit.at > 0.85 || hit.away > gap(0, hit.at) + 5)
    return { ...s, chosen: toy, note: 'miss' };
  const at = clamp(hit.at, 0.18, 0.82);
  return {
    ...s,
    chosen: toy,
    phase: 'zip',
    item: { toy, at, inset: clamp(hit.inset, -9, 9) },
    note: 'zip',
  };
}
export function pack(s: Bag) {
  return put(s, s.chosen, line(s.page, s.spot));
}
export function pull(s: Bag, raw: number): Bag {
  if (!Number.isFinite(raw)) return s;
  const amount = clamp(raw);
  if (s.phase === 'lookout' && s.view !== null) {
    const open: [number, number] = [...s.open];
    open[s.view] = amount;
    return { ...s, open, note: amount < 0.2 ? 'open' : 'lookout' };
  }
  if (s.phase !== 'zip') return s;
  const fold = snag(s.page);
  if (!s.tucked && amount >= fold)
    return { ...s, slider: fold, caught: true, note: 'catch' };
  return {
    ...s,
    slider: amount,
    note:
      amount >= 0.999
        ? 'closed'
        : s.caught && !s.tucked && amount <= fold - 0.12
          ? 'slack'
          : 'zip',
  };
}
export function tuck(s: Bag, side: 'up' | 'down'): Bag {
  if (s.phase !== 'zip' || s.tucked) return s;
  if (s.slider > snag(s.page) - 0.12)
    return { ...s, caught: true, note: 'catch' };
  return { ...s, tucked: side, note: 'freed' };
}
export function finish(s: Bag): Bag {
  if (s.phase !== 'zip' || !s.item || s.slider < 0.99999 || !s.tucked) return s;
  const kept = [...s.kept, { ...s.item, page: s.page, tucked: s.tucked }];
  if (s.page === 0)
    return {
      ...start(1),
      kept,
      chosen: s.item.toy === 'star' ? 'moon' : 'star',
      spot: 0.64,
    };
  return {
    ...s,
    kept,
    phase: 'lookout',
    view: null,
    open: [1, 1],
    note: 'lookout',
  };
}
export function inspect(s: Bag, view: Page | null): Bag {
  return s.phase === 'lookout'
    ? { ...s, view, note: view === null ? 'lookout' : 'back' }
    : s;
}
