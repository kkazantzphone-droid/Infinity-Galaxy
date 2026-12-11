import { describe, it, expect } from 'vitest';
import {
  prime,
  setInlet,
  flow,
  type Pools,
} from '../../src/ui/infinity-galaxy/siphon-pools/siphon';
const start: Pools = {
  source: 8,
  receiver: 0,
  inlet: 1,
  outlet: 4,
  primed: false,
};
describe('Nessa’s Siphon Pools', () => {
  it('the dry tube cannot start; a filled tube flows down to a lower outlet', () => {
    expect(flow(start, 1)).toBe(start);
    const p = flow(prime(start), 1);
    expect(p.source).toBe(6);
    expect(p.receiver).toBe(2);
    expect(p.source + p.receiver).toBe(8);
  });
  it('raising the outlet pauses flow and a submerged outlet cannot drain beyond equal levels', () => {
    const p = prime({ ...start, outlet: 9 });
    expect(flow(p, 1)).toBe(p);
    const q = flow({ ...p, outlet: 1 }, 100);
    expect(q.source).toBe(4);
    expect(q.receiver).toBe(4);
    expect(flow(q, 1)).toBe(q);
  });
  it('air breaks the siphon until the child submerges and primes it again', () => {
    const p = setInlet(prime(start), 8);
    const q = setInlet(p, 2);
    expect(flow(q, 1)).toBe(q);
    expect(flow(prime(q), 1).receiver).toBe(2);
    const exposed = flow(prime({ ...start, inlet: 6 }), 10);
    expect(exposed.primed).toBe(false);
    expect(exposed.source).toBe(6);
  });
});
