import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Bram’s Meadow Roundup',
  ending: 'Supper in the two paddocks',
  home: 'Back to the map',
  scene: 'Bram the sheepdog, lambs and an open meadow gate',
  start:
    'Bring the lambs to supper. Move Bram behind them and walk towards the gate.',
  near: 'They step away from Bram and stay near their friends.',
  quiet: 'They are grazing. Bring Bram a little closer.',
  back: 'Bram is in front. Circle round to guide the lambs the other way.',
  hedge:
    'The hedge blocks the way. Walk beside the lambs to steer them towards the opening.',
  passed: 'A lamb is through! Bring its friends.',
  homeward: 'All the lambs are home. Open the next picture.',
  next: 'Another flock is waiting. This gate is at the top.',
  supper:
    'Your two flocks made it home. Pick a meadow to see the tracks they left.',
  left: 'Bram to the left of the flock',
  right: 'Bram to the right of the flock',
  up: 'Bram above the flock',
  down: 'Bram below the flock',
  walk: 'Walk on',
  visit: 'To the paddock',
  first: 'Clover meadow',
  second: 'Apple meadow',
  replay: 'Play again',
};
const el: typeof en = {
  title: 'Ο Μπραμ και τα αρνάκια',
  ending: 'Δείπνο στα δύο μαντριά',
  home: 'Πίσω στον χάρτη',
  scene: 'Ο Μπραμ, τα αρνάκια και η ανοιχτή πόρτα του λιβαδιού',
  start:
    'Πήγαινε τα αρνάκια για φαγητό. Βάλε τον Μπραμ πίσω τους και περπάτα προς την πόρτα.',
  near: 'Απομακρύνονται από τον Μπραμ και μένουν κοντά στους φίλους τους.',
  quiet: 'Βόσκουν ήρεμα. Φέρε τον Μπραμ πιο κοντά.',
  back: 'Ο Μπραμ μπήκε μπροστά. Κάνε τον γύρο για να στρίψουν τα αρνάκια.',
  hedge:
    'Μπροστά τους είναι ο φράχτης. Πήγαινε στο πλάι για να τα στρέψεις προς το άνοιγμα.',
  passed: 'Ένα αρνάκι πέρασε! Φέρε τους φίλους του.',
  homeward: 'Τα αρνάκια έφτασαν. Άνοιξε την επόμενη εικόνα.',
  next: 'Κι άλλο κοπάδι σε περιμένει. Αυτή η πόρτα είναι ψηλά.',
  supper:
    'Τα δύο κοπάδια έφτασαν. Διάλεξε λιβάδι για να δεις τα πατήματά τους.',
  left: 'Ο Μπραμ αριστερά από το κοπάδι',
  right: 'Ο Μπραμ δεξιά από το κοπάδι',
  up: 'Ο Μπραμ πάνω από το κοπάδι',
  down: 'Ο Μπραμ κάτω από το κοπάδι',
  walk: 'Προχώρα',
  visit: 'Στο μαντρί',
  first: 'Λιβάδι με τριφύλλι',
  second: 'Λιβάδι με μηλιές',
  replay: 'Παίξε ξανά',
};
const de: typeof en = {
  title: 'Bram und die Lämmer',
  ending: 'Abendbrot in zwei Koppeln',
  home: 'Zurück zur Karte',
  scene: 'Bram, die Lämmer und ein offenes Weidetor',
  start:
    'Bring die Lämmer zum Abendbrot. Geh mit Bram hinter sie und dann zum Tor.',
  near: 'Sie gehen von Bram weg und bleiben bei ihren Freunden.',
  quiet: 'Sie grasen. Bring Bram etwas näher.',
  back: 'Bram steht vor ihnen. Laufe um sie herum, damit sie umkehren.',
  hedge:
    'Die Hecke ist im Weg. Geh seitlich neben die Lämmer und lenke sie zur Lücke.',
  passed: 'Ein Lamm ist durch! Hol seine Freunde.',
  homeward: 'Alle Lämmer sind da. Öffne das nächste Bild.',
  next: 'Noch eine Herde wartet. Ihr Tor liegt oben.',
  supper:
    'Deine Herden sind angekommen. Wähle eine Weide und schau dir ihre Spuren an.',
  left: 'Bram links neben die Herde',
  right: 'Bram rechts neben die Herde',
  up: 'Bram oberhalb der Herde',
  down: 'Bram unterhalb der Herde',
  walk: 'Weitergehen',
  visit: 'Zur Koppel',
  first: 'Kleewiese',
  second: 'Apfelwiese',
  replay: 'Noch einmal',
};
export const roundupCopy = (locale: PrototypeLocale) =>
  locale === 'el-GR' ? el : locale === 'de-DE' ? de : en;
