import { RibbonLoom } from './ribbon-loom/RibbonLoom';
import { loomCopy } from './ribbon-loom/copy';
import ribbonLoom from './ribbon-loom/invitation.webp';
import { WindPost } from './wind-post/WindPost';
import { windCopy } from './wind-post/copy';
import windPost from './wind-post/invitation.webp';

export const dayStories = [
  { id: 'wind-post', Board: WindPost, copy: windCopy, image: windPost },
  { id: 'ribbon-loom', Board: RibbonLoom, copy: loomCopy, image: ribbonLoom },
] as const;

export type DayStoryId = (typeof dayStories)[number]['id'];
