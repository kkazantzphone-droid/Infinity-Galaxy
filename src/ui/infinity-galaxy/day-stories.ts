import { RibbonLoom } from './ribbon-loom/RibbonLoom';
import { loomCopy } from './ribbon-loom/copy';
import ribbonLoom from './ribbon-loom/invitation.webp';
import { WindPost } from './wind-post/WindPost';
import { windCopy } from './wind-post/copy';
import windPost from './wind-post/invitation.webp';
import { LanternCavern } from './lantern-cavern/LanternCavern';
import { cavernCopy } from './lantern-cavern/copy';
import lanternCavern from './lantern-cavern/invitation.webp';
import { FlipbookCinema } from './flipbook-cinema/FlipbookCinema';
import { cinemaCopy } from './flipbook-cinema/copy';
import flipbookCinema from './flipbook-cinema/invitation.webp';

export const dayStories = [
  {
    id: 'flipbook-cinema',
    Board: FlipbookCinema,
    copy: cinemaCopy,
    image: flipbookCinema,
  },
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
