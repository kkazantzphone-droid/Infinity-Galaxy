import {
  finishPicnic,
  firstPicnicPair,
  freshPicnic,
  picnicKey,
  wrongPicnic,
} from '../picnic-route.mjs';

export const picnicBaskets = {
  root: '[data-picnic-baskets]',
  home: '[data-picnic-action="home"]',
  keyboardPress: picnicKey,
  start: freshPicnic,
  wrong: wrongPicnic,
  first: firstPicnicPair,
  finish: finishPicnic,
};
