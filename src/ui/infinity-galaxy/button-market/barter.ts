export const goods = [
  'feather',
  'flower',
  'spool',
  'cone',
  'tassel',
  'shell',
  'leaf',
  'blue',
  'coral',
] as const;
export type Good = (typeof goods)[number];
export const offers = [
  'shell',
  'leaf',
  'blue',
  'coral',
  'cone',
  'tassel',
] as const;
export type Offer = (typeof offers)[number];
export const recipes: Record<Offer, readonly Good[]> = {
  shell: ['feather', 'flower'],
  leaf: ['feather', 'cone'],
  blue: ['spool'],
  coral: ['tassel'],
  cone: ['flower'],
  tassel: ['spool'],
};
export const buttonGood = (k: Good) => k === 'shell' || k === 'leaf';
export const ribbonGood = (k: Good) => k === 'blue' || k === 'coral';
export type Market = {
  phase: 'trade' | 'dress' | 'show';
  offer: Offer;
  reverse: boolean;
  bag: readonly Good[];
  cloth: readonly Good[];
  history: readonly (readonly Good[])[];
  selected: Good | null;
  pinned: readonly Good[];
  result:
    | 'start'
    | 'offered'
    | 'removed'
    | 'missing'
    | 'swapped'
    | 'withdrawn'
    | 'reversed'
    | 'undone'
    | 'changed'
    | 'pin'
    | 'pinned'
    | 'finished';
};
export const opening: Market = {
  phase: 'trade',
  offer: 'shell',
  reverse: false,
  bag: ['feather', 'flower', 'spool'],
  cloth: [],
  history: [],
  selected: null,
  pinned: [],
  result: 'start',
};
export const sorted = (items: readonly Good[]) =>
  goods.filter((k) => items.includes(k));
export function proposal(s: Market) {
  const product: readonly Good[] = [s.offer],
    inputs = recipes[s.offer];
  return s.reverse
    ? { want: product, give: inputs }
    : { want: inputs, give: product };
}
export function matches(s: Market) {
  const { want } = proposal(s);
  return (
    s.cloth.length === want.length && want.every((k) => s.cloth.includes(k))
  );
}
export function nextPiece(s: Market) {
  if (s.result !== 'start' && s.result !== 'missing') return null;
  const { want } = proposal(s);
  const extra = s.cloth.find((id) => !want.includes(id));
  if (extra) return { id: extra, remove: true };
  const missing = want.find((id) => s.bag.includes(id));
  return missing ? { id: missing, remove: false } : null;
}
export function canDress(s: Market) {
  const held = [...s.bag, ...s.cloth];
  return held.some(buttonGood) && held.some(ribbonGood);
}
export type Action =
  | { type: 'offer'; id: Offer }
  | { type: 'put' | 'take' | 'choose' | 'pin'; id: Good }
  | {
      type:
        | 'accept'
        | 'withdraw'
        | 'reverse'
        | 'undo'
        | 'dress'
        | 'back'
        | 'replay';
    };
export function trade(s: Market, a: Action): Market {
  if (a.type === 'replay') return opening;
  if (s.phase === 'show') return s;
  if (s.phase === 'dress') {
    if (a.type === 'back')
      return {
        ...s,
        phase: 'trade',
        bag: sorted([...s.bag, ...s.pinned]),
        pinned: [],
        selected: null,
        result: 'changed',
      };
    if (a.type !== 'pin' && a.type !== 'choose') return s;
    if (!s.bag.includes(a.id) || (!ribbonGood(a.id) && !buttonGood(a.id)))
      return s;
    if (a.type === 'choose') return { ...s, selected: a.id, result: 'pin' };
    const pinned = [...s.pinned, a.id],
      remaining = s.bag.filter((k) => k !== a.id),
      done = pinned.some(buttonGood) && pinned.some(ribbonGood);
    return {
      ...s,
      bag: remaining,
      pinned,
      selected: remaining.find((k) => ribbonGood(k) || buttonGood(k)) ?? null,
      phase: done ? 'show' : 'dress',
      result: done ? 'finished' : 'pinned',
    };
  }
  const held = sorted([...s.bag, ...s.cloth]);
  switch (a.type) {
    case 'offer':
      return {
        ...s,
        offer: a.id,
        reverse: false,
        bag: held,
        cloth: [],
        result: s.cloth.length ? 'withdrawn' : 'changed',
      };
    case 'reverse':
      return {
        ...s,
        reverse: !s.reverse,
        bag: held,
        cloth: [],
        result: 'reversed',
      };
    case 'put':
      return s.bag.includes(a.id)
        ? {
            ...s,
            bag: s.bag.filter((k) => k !== a.id),
            cloth: [...s.cloth, a.id],
            result: 'offered',
          }
        : s;
    case 'take':
      return s.cloth.includes(a.id)
        ? {
            ...s,
            bag: sorted([...s.bag, a.id]),
            cloth: s.cloth.filter((k) => k !== a.id),
            result: 'removed',
          }
        : s;
    case 'withdraw':
      return s.cloth.length
        ? { ...s, bag: held, cloth: [], result: 'withdrawn' }
        : s;
    case 'accept': {
      if (!matches(s)) return { ...s, result: 'missing' };
      return {
        ...s,
        bag: sorted([...s.bag, ...proposal(s).give]),
        cloth: [],
        history: [...s.history, held],
        result: 'swapped',
      };
    }
    case 'undo': {
      const before = s.history.at(-1);
      return before
        ? {
            ...s,
            bag: before,
            cloth: [],
            history: s.history.slice(0, -1),
            result: 'undone',
          }
        : s;
    }
    case 'dress':
      return canDress(s)
        ? {
            ...s,
            phase: 'dress',
            bag: held,
            cloth: [],
            selected: held.find(ribbonGood) ?? null,
            result: 'pin',
          }
        : s;
    default:
      return s;
  }
}
