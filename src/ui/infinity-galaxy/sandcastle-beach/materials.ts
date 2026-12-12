import type { Mould, Shell } from './sand';
import round from './round.webp';
import fort from './fort.webp';
import shell from './shell.webp';
import star from './star.webp';
export const pails: Record<Mould, string> = { round, fort };
export const shells: Record<Shell, string> = { shell, star };
