import type { PrototypeLocale } from '../../../presentation/localisation/locales';

const en = {
  title: 'Nori’s Kite Meadow',
  ending: 'Kites over the river',
  home: 'Back to the map',
  swap: (left: string, right: string) =>
    `Swap these reels: ${left} and ${right}`,
  undo: 'Undo',
  replay: 'Play again',
  names: ['red diamond', 'gold star', 'blue swallow', 'green fish'] satisfies [
    string,
    string,
    string,
    string,
  ],
  map: (upper: string, lower: string) =>
    `Kites from left to right: ${upper}. Reels from left to right: ${lower}.`,
  intro: 'Nori’s kite strings cross! Trade two reels with the matching arrows.',
  better: 'That string is freer. Follow the next pair of arrows.',
  retry: 'Those strings crossed. Undo the swap to put the reels back.',
  straight: 'Four straight strings! Here comes the river breeze.',
  flying: 'Nori lets out the strings. All four kites soar over the river!',
};
const el: typeof en = {
  title: 'Οι χαρταετοί της Νόρι',
  ending: 'Χαρταετοί πάνω από το ποτάμι',
  home: 'Πίσω στον χάρτη',
  swap: (left, right) => `Άλλαξε θέση στα καρούλια: ${left} και ${right}`,
  undo: 'Αναίρεση',
  replay: 'Παίξε ξανά',
  names: ['κόκκινος ρόμβος', 'χρυσό αστέρι', 'μπλε χελιδόνι', 'πράσινο ψάρι'],
  map: (upper, lower) =>
    `Χαρταετοί από αριστερά προς τα δεξιά: ${upper}. Καρούλια από αριστερά προς τα δεξιά: ${lower}.`,
  intro:
    'Μπλέχτηκαν οι σπάγκοι της Νόρι! Με τα βελάκια αντάλλαξε δύο καρούλια.',
  better: 'Ένας σπάγκος ξεμπερδεύτηκε. Δοκίμασε τα επόμενα βελάκια.',
  retry:
    'Αυτοί οι σπάγκοι μπλέχτηκαν. Με το γυριστό βελάκι βάλε τα καρούλια πάλι στη θέση τους.',
  straight: 'Ίσιωσαν και οι τέσσερις σπάγκοι! Να και το αεράκι.',
  flying:
    'Η Νόρι αφήνει σπάγκο. Και οι τέσσερις χαρταετοί πετούν πάνω από το ποτάμι!',
};
const de: typeof en = {
  title: 'Noris Drachenwiese',
  ending: 'Drachen über dem Fluss',
  home: 'Zurück zur Karte',
  swap: (left, right) => `Diese Spulen tauschen: ${left} und ${right}`,
  undo: 'Zurücktauschen',
  replay: 'Noch einmal',
  names: ['rote Raute', 'goldener Stern', 'blaue Schwalbe', 'grüner Fisch'],
  map: (upper, lower) =>
    `Drachen von links nach rechts: ${upper}. Spulen von links nach rechts: ${lower}.`,
  intro:
    'Noris Drachenschnüre kreuzen sich! Tausche mit den Pfeilen zwei Spulen.',
  better: 'Eine Kreuzung weniger. Probiere das nächste Pfeilpaar.',
  retry:
    'Diese Schnüre kreuzen sich jetzt. Mit dem gebogenen Pfeil tauschst du die Spulen zurück.',
  straight: 'Vier gerade Schnüre! Jetzt kommt Wind vom Fluss.',
  flying:
    'Nori lässt die Schnüre laufen. Alle vier Drachen steigen über den Fluss!',
};
const copy = { 'en-GB': en, 'el-GR': el, 'de-DE': de };
export const kiteCopy = (locale: PrototypeLocale) => copy[locale];
