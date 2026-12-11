import { circuit } from './circuit';
import { strip, type Card, type Strip, type Pad, type Point } from './foil';
export type Print = { strips: Strip[]; glow: number };
type Hint =
  | 'start'
  | 'choose'
  | 'taped'
  | 'long'
  | 'gap'
  | 'backwards'
  | 'lit'
  | 'ready'
  | 'storefront';
export type Desk = {
  card: Card;
  stage: 'craft' | 'shop';
  strips: Strip[];
  selected: Pad | null;
  forward: boolean;
  closed: boolean;
  earned: boolean;
  note: Hint;
  prints: Partial<Record<Card, Print>>;
  windows: Record<Card, boolean>;
};
export const initial = (card: Card = 'fireflies'): Desk => ({
  card,
  stage: 'craft',
  strips: [],
  selected: null,
  forward: card === 'fireflies',
  closed: false,
  earned: false,
  note: 'start',
  prints: {},
  windows: { fireflies: false, den: false },
});
type Action =
  | { type: 'pad'; pad: Pad }
  | { type: 'lay'; from: Pad; to: Pad; bends: Point[] }
  | { type: 'flap'; closed: boolean }
  | { type: 'window'; card: Card; closed: boolean }
  | { type: 'undo' | 'flip' | 'keep' | 'replay' | 'miss' };
function lay(s: Desk, from: Pad, to: Pad, bends: Point[]): Desk {
  const run = strip(s.card, from, to, bends);
  if (!run) return { ...s, closed: false, selected: from, note: 'long' };
  return {
    ...s,
    strips: [...s.strips, run],
    selected: to === 'lamp' ? null : to,
    earned: false,
    closed: false,
    note: 'taped',
  };
}
export function desk(s: Desk, a: Action): Desk {
  if (a.type === 'replay') return initial();
  if (s.stage === 'shop')
    return a.type === 'window'
      ? { ...s, windows: { ...s.windows, [a.card]: a.closed } }
      : s;
  switch (a.type) {
    case 'miss':
      return { ...s, note: 'choose', closed: false };
    case 'pad':
      if (s.selected === null)
        return { ...s, selected: a.pad, closed: false, note: 'choose' };
      if (s.selected === a.pad)
        return {
          ...s,
          selected: null,
          closed: false,
          note: s.strips.length ? 'taped' : 'start',
        };
      return lay(s, s.selected, a.pad, []);
    case 'lay':
      return lay(s, a.from, a.to, a.bends);
    case 'undo':
      return {
        ...s,
        strips: s.strips.slice(0, -1),
        closed: false,
        selected: null,
        earned: false,
        note: 'start',
      };
    case 'flip':
      return {
        ...s,
        forward: !s.forward,
        closed: false,
        earned: false,
        note: 'taped',
      };
    case 'flap': {
      if (!a.closed)
        return { ...s, closed: false, note: s.earned ? 'ready' : s.note };
      const net = circuit(s.card, s.strips);
      const lit = net.connected && s.forward;
      return {
        ...s,
        closed: true,
        selected: null,
        earned: lit,
        note: !net.connected ? 'gap' : !s.forward ? 'backwards' : 'lit',
      };
    }
    case 'keep': {
      if (!s.earned) return s;
      const prints = {
        ...s.prints,
        [s.card]: { strips: s.strips, glow: circuit(s.card, s.strips).glow },
      };
      return s.card === 'fireflies'
        ? { ...initial('den'), prints }
        : { ...s, stage: 'shop', closed: false, prints, note: 'storefront' };
    }
    default:
      return s;
  }
}
