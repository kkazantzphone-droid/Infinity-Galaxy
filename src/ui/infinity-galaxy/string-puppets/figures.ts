import type { Joint, Scene } from './cords';
import frog from './frog.webp';
import frogArm from './frog-arm.webp';
import frogLeg from './frog-leg.webp';
import crane from './crane.webp';
import craneWing from './crane-wing.webp';
import craneLeg from './crane-leg.webp';

export const bodies = [frog, crane] as const;
export const shape = [
  [
    { art: frogArm, w: 51, h: 67, px: 0.1735, py: 0.1101 },
    { art: frogLeg, w: 48, h: 69, px: 0.244, py: 0.0996 },
  ],
  [
    { art: craneWing, w: 68, h: 71, px: 0.2585, py: 0.1155 },
    { art: craneLeg, w: 44, h: 69, px: 0.1993, py: 0.0979 },
  ],
] as const;
export const limbArt = (scene: Scene, j: Joint) =>
  shape[scene][j < 2 ? 0 : 1].art;
