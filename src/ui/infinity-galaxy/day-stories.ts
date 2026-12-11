import { RibbonLoom } from './ribbon-loom/RibbonLoom';
import { loomCopy } from './ribbon-loom/copy';
import ribbonLoom from './ribbon-loom/invitation.webp';
import { WindPost } from './wind-post/WindPost';
import { windCopy } from './wind-post/copy';
import windPost from './wind-post/invitation.webp';
import { LanternCavern } from './lantern-cavern/LanternCavern';
import { cavernCopy } from './lantern-cavern/copy';
import lanternCavern from './lantern-cavern/invitation.webp';

export const dayStories = [
  {
    id: 'lantern-cavern',
    Board: LanternCavern,
    copy: cavernCopy,
    image: lanternCavern,
  },
  { id: 'wind-post', Board: WindPost, copy: windCopy, image: windPost },
  { id: 'ribbon-loom', Board: RibbonLoom, copy: loomCopy, image: ribbonLoom },
] as const;

export type DayStoryId = (typeof dayStories)[number]['id'];
