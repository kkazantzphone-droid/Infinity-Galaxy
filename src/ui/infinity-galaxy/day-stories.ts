import { RibbonLoom } from './ribbon-loom/RibbonLoom';
import { loomCopy } from './ribbon-loom/copy';
import ribbonLoom from './ribbon-loom/invitation.webp';

export const dayStories = [
  { id: 'ribbon-loom', Board: RibbonLoom, copy: loomCopy, image: ribbonLoom },
] as const;

export type DayStoryId = (typeof dayStories)[number]['id'];
