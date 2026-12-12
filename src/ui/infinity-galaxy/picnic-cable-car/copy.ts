import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Dagny’s Picnic Cable Car',
  ending: 'Everyone at your picnics',
  home: 'Back to my map',
  scene: 'Cable car, two garden banks and waiting picnic friends',
  puppy: 'Puppy',
  rabbit: 'Rabbit',
  carrots: 'Carrots',
  kitten: 'Kitten',
  yarn: 'Ball of yarn',
  bone: 'Toy bone',
  firstDay: 'Rabbit picnic',
  secondDay: 'Playtime picnic',
  start: 'Touch the rabbit to climb in. Pull the red handle across the valley.',
  more: 'This car has two guest seats. Who can wait together while you cross?',
  choose:
    'Touch a friend to pick them up or put them down. You can travel back empty.',
  full: 'The guest seats are full. Touch a passenger to let them hop out.',
  unsafe:
    'Look at the two pictures. These friends need Dagny with them. Try a different passenger.',
  short:
    'A little further! Pull the handle to the other garden or touch it to cross.',
  arrived: 'Everyone is here! Open the picnic blanket.',
  look: 'Follow your passengers on each crossing. See who reached each picnic last.',
  go: 'Take the cable car across',
  back: 'Take back a crossing',
  keep: 'Open the picnic blanket',
  again: 'Plan two new picnics',
  startTrip: 'Go to the first bank',
  step: 'Take the next trip',
};
const de: typeof en = {
  title: 'Dagnys Picknick-Seilbahn',
  ending: 'Alle sind beim Picknick',
  home: 'Zurück zu meiner Karte',
  scene: 'Seilbahn, zwei Gärten und wartende Picknickfreunde',
  puppy: 'Hündchen',
  rabbit: 'Kaninchen',
  carrots: 'Möhren',
  kitten: 'Kätzchen',
  yarn: 'Wollknäuel',
  bone: 'Spielknochen',
  firstDay: 'Kaninchenpicknick',
  secondDay: 'Spielpicknick',
  start:
    'Berühre das Kaninchen zum Einsteigen. Zieh den roten Griff über das Tal.',
  more: 'Hier gibt es zwei Gästeplätze. Wer kann zusammen warten, während du fährst?',
  choose:
    'Tippe einen Freund an, um ihn mitzunehmen oder abzusetzen. Du kannst leer zurückfahren.',
  full: 'Alle Gästeplätze sind besetzt. Tippe einen Fahrgast zum Aussteigen an.',
  unsafe:
    'Schau auf die zwei Bilder. Diese Freunde brauchen Dagny bei sich. Versuche andere Fahrgäste.',
  short:
    'Noch etwas weiter! Zieh den Griff zum anderen Garten oder tippe ihn an.',
  arrived: 'Alle sind da! Breite die Picknickdecke aus.',
  look: 'Schau dir deine Fahrten an. Wer kam bei jedem Picknick zuletzt an?',
  go: 'Mit der Seilbahn fahren',
  back: 'Eine Fahrt zurück',
  keep: 'Picknickdecke ausbreiten',
  again: 'Zwei neue Picknicks',
  startTrip: 'Zum ersten Garten',
  step: 'Nächste Fahrt',
};
const el: typeof en = {
  title: 'Το τελεφερίκ της Ντάγκνι',
  ending: 'Όλοι στο πικνίκ σου',
  home: 'Πίσω στον χάρτη μου',
  scene: 'Τελεφερίκ, δύο κήποι και φίλοι που περιμένουν το πικνίκ',
  puppy: 'Κουταβάκι',
  rabbit: 'Κουνελάκι',
  carrots: 'Καρότα',
  kitten: 'Γατάκι',
  yarn: 'Κουβάρι',
  bone: 'Κοκαλάκι',
  firstDay: 'Πικνίκ με το κουνέλι',
  secondDay: 'Πικνίκ με παιχνίδια',
  start:
    'Άγγιξε το κουνελάκι για να μπει. Τράβηξε την κόκκινη λαβή στην άλλη μεριά.',
  more: 'Εδώ χωρούν δύο φίλοι. Ποιοι μπορούν να περιμένουν μαζί όσο περνάς απέναντι;',
  choose:
    'Άγγιξε έναν φίλο για να μπει ή να κατέβει. Μπορείς να γυρίσεις και χωρίς επιβάτη.',
  full: 'Οι θέσεις γέμισαν. Άγγιξε έναν επιβάτη για να κατέβει.',
  unsafe:
    'Κοίτα τις δύο εικόνες. Αυτοί οι φίλοι θέλουν τη Ντάγκνι κοντά τους. Δοκίμασε άλλον επιβάτη.',
  short: 'Λίγο ακόμη! Τράβηξε τη λαβή ως απέναντι ή άγγιξέ τη για να περάσεις.',
  arrived: 'Ήρθαν όλοι! Άπλωσε το τραπεζομάντιλο.',
  look: 'Ξαναδές ποιοι ταξίδεψαν παρέα και ποιος έφτασε τελευταίος σε κάθε πικνίκ.',
  go: 'Πέρασε απέναντι',
  back: 'Πίσω μία διαδρομή',
  keep: 'Άπλωσε το τραπεζομάντιλο',
  again: 'Δύο καινούρια πικνίκ',
  startTrip: 'Στον πρώτο κήπο',
  step: 'Επόμενη διαδρομή',
};
export const cableCopy = (locale: PrototypeLocale) =>
  locale === 'de-DE' ? de : locale === 'el-GR' ? el : en;
