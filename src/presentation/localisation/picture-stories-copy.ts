import type { PrototypeLocale } from './locales';

const copy = {
  'en-GB': { stories: 'Picture stories', map: 'Back to my map' },
  'de-DE': { stories: 'Bildergeschichten', map: 'Zurück zu meiner Karte' },
  'el-GR': { stories: 'Ιστορίες με εικόνες', map: 'Πίσω στον χάρτη μου' },
};

export const pictureStoriesCopy = (locale: PrototypeLocale) => copy[locale];
