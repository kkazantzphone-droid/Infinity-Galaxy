import type { PrototypeLocale } from './locales';

const copy = {
  'el-GR': {
    play: 'Παίξε με τους γλάρους',
    continueHere: 'Συνέχισε εδώ',
  },
  'en-GB': {
    play: 'Play with the gulls',
    continueHere: 'Continue here',
  },
  'de-DE': {
    play: 'Spiel mit den Möwen',
    continueHere: 'Hier weiterspielen',
  },
};

export const gullInvitationCopy = (locale: PrototypeLocale) => copy[locale];
