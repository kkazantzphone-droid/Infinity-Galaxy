import type { Species, Wax } from './field';
import maple from './maple.webp';
import beech from './beech.webp';
import plum from './plum.webp';
import teal from './teal.webp';

export const leaves: Record<Species, string> = { maple, beech };
export const crayons: Record<Wax, string> = { plum, teal };
