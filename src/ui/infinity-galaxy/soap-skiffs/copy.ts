import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Sanna’s Soap Skiffs',
  ending: 'Your duckpond journeys',
  home: 'Back to my map',
  duck: 'Duckling Landing',
  bird: 'Kingfisher Landing',
  scene: 'Cork skiff, soap wand, pollen and a tiny landing',
  wand: 'Dab the water with the soap wand',
  start:
    'Touch the wand at the back of the skiff. Watch the pollen and the little boat.',
  steer: 'Touch one rear corner to turn. Try the middle for a straighter trip.',
  weak: 'This patch is still soapy. Blot it or put the wand in fresh water.',
  open: 'This little ripple is far from the boat. Try the open notch in the cork.',
  docked: 'Your skiff is at the landing! Keep the journey you made.',
  look: 'Follow each real bend in the boat’s trail and see where you touched the water.',
  top: 'Dab the upper corner',
  middle: 'Dab the middle notch',
  bottom: 'Dab the lower corner',
  water: 'Dab open water',
  repeat: 'Dab the same spot',
  blot: 'Blot the last patch',
  undo: 'Take back a move',
  keep: 'Tie up the skiff',
  again: 'Launch two new skiffs',
  first: 'See the boat at the start',
  step: 'Follow the next move',
};
const de: typeof en = {
  title: 'Sannas Seifenboote',
  ending: 'Deine Fahrten auf dem Ententeich',
  home: 'Zurück zu meiner Karte',
  duck: 'Entensteg',
  bird: 'Eisvogelsteg',
  scene: 'Korkboot, Seifenstäbchen, Pollen und ein winziger Steg',
  wand: 'Das Wasser mit dem Seifenstäbchen berühren',
  start:
    'Berühre das Stäbchen am Heck. Schau auf die Pollen und das kleine Boot.',
  steer:
    'Tupfe an eine hintere Ecke für eine Kurve. In der Mitte geht es gerader.',
  weak: 'Hier ist noch Seife. Tupfe sie mit dem Schwamm weg oder such frisches Wasser.',
  open: 'Die Welle ist weit vom Boot entfernt. Probiere die offene Kerbe im Kork.',
  docked: 'Dein Boot ist am Steg! Behalte seine Fahrt.',
  look: 'Folge jeder Kurve und schau, wo du das Wasser berührt hast.',
  top: 'Obere Ecke betupfen',
  middle: 'Mittlere Kerbe betupfen',
  bottom: 'Untere Ecke betupfen',
  water: 'Freies Wasser betupfen',
  repeat: 'Dieselbe Stelle betupfen',
  blot: 'Die letzte Stelle abtupfen',
  undo: 'Einen Zug zurück',
  keep: 'Das Boot festmachen',
  again: 'Zwei neue Boote starten',
  first: 'Das Boot am Start ansehen',
  step: 'Dem nächsten Zug folgen',
};
const el: typeof en = {
  title: 'Τα σαπουνοκαραβάκια της Σάνα',
  ending: 'Τα ταξίδια σου στη λιμνούλα',
  home: 'Πίσω στον χάρτη μου',
  duck: 'Η προβλήτα με το παπάκι',
  bird: 'Η προβλήτα με την αλκυόνη',
  scene: 'Καραβάκι από φελλό, σαπουνόξυλο, γύρη και μια μικρή προβλήτα',
  wand: 'Άγγιξε το νερό με το σαπουνόξυλο',
  start:
    'Άγγιξε το ξυλάκι πίσω από το καραβάκι. Κοίτα τη γύρη και το καραβάκι.',
  steer:
    'Άγγιξε μια πίσω γωνία για να στρίψεις. Δοκίμασε τη μεσαία εγκοπή για πιο ίσια πορεία.',
  weak: 'Εδώ έχει ακόμη σαπούνι. Σκούπισέ το ή βρες καθαρό νερό.',
  open: 'Το κυματάκι είναι μακριά από το καραβάκι. Δοκίμασε την εγκοπή στον φελλό.',
  docked: 'Το καραβάκι έφτασε στην προβλήτα! Κράτησε το ταξίδι που έκανες.',
  look: 'Ακολούθησε τις στροφές κάθε σκάφους και δες πού άγγιξες το νερό.',
  top: 'Άγγιξε την πάνω γωνία',
  middle: 'Άγγιξε τη μεσαία εγκοπή',
  bottom: 'Άγγιξε την κάτω γωνία',
  water: 'Άγγιξε το ανοιχτό νερό',
  repeat: 'Άγγιξε το ίδιο σημείο',
  blot: 'Σκούπισε το τελευταίο σημείο',
  undo: 'Μία κίνηση πίσω',
  keep: 'Δέσε το καραβάκι',
  again: 'Ρίξε δύο νέα καραβάκια',
  first: 'Δες το καραβάκι στην αρχή',
  step: 'Ακολούθησε την επόμενη κίνηση',
};
export const skiffCopy = (locale: PrototypeLocale) =>
  locale === 'de-DE'
    ? { ...de, dry: 'Hier ist Kork. Tupfe das Wasser in der offenen Kerbe an.' }
    : locale === 'el-GR'
      ? { ...el, dry: 'Εδώ είναι φελλός. Άγγιξε το νερό μέσα στην εγκοπή.' }
      : { ...en, dry: 'That is cork. Touch the water in the open notch.' };
