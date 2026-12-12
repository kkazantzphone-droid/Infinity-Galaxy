import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Vigga’s Ribbon Reels',
  ending: 'Your picnic bunting',
  home: 'Back to my map',
  scene:
    'Two sizes of wooden reel with a real ribbon handle and a picnic basket',
  cherry: 'Cherry picnic',
  bird: 'Kingfisher picnic',
  start:
    'Hold the wooden handle low. Pull the pink ribbon and watch which way the cherries roll.',
  second:
    'The blue reel needs to go the other way! Lift your hand high, then pull.',
  aim: 'Raise or lower the wooden handle. Pull it away from the reel to make it roll.',
  toward:
    'The reel rolled towards your hand. Try a higher hand to roll it back.',
  away: 'The reel rolled away! Try a lower hand to bring it back.',
  still:
    'The pull points straight through the spot touching the board. Move your hand higher or lower.',
  at: 'The matching basket is here! Tie up your ribbon.',
  look: 'Follow your real pulls again and see how the two printed reels turned.',
  low: 'Hold it low',
  high: 'Lift it high',
  through: 'Aim through the foot',
  short: 'A little pull',
  long: 'A longer pull',
  undo: 'Take back a pull',
  tie: 'Tie the picnic ribbon',
  again: 'Roll two new reels',
  first: 'See the start',
  step: 'See the next pull',
};
const de: typeof en = {
  title: 'Viggas Bandrollen',
  ending: 'Deine Picknickbänder',
  home: 'Zurück zu meiner Karte',
  scene: 'Zwei Holzrollen, ein echter Bandgriff und ein Picknickkorb',
  cherry: 'Kirschpicknick',
  bird: 'Eisvogelpicknick',
  start:
    'Halte den Holzgriff tief. Zieh am rosa Band und schau, wohin die Kirschen rollen.',
  second:
    'Die blaue Rolle soll andersherum rollen! Hebe deine Hand hoch und zieh.',
  aim: 'Hebe oder senke den Holzgriff. Zieh ihn von der Rolle weg.',
  toward:
    'Die Rolle kam auf deine Hand zu. Halte die Hand höher, dann rollt sie zurück.',
  away: 'Die Rolle rollte weg! Halte deine Hand tiefer, dann kommt sie zurück.',
  still:
    'Das Band zeigt genau auf den Punkt, wo die Rolle aufliegt. Hebe oder senke deine Hand.',
  at: 'Hier ist der passende Korb! Binde dein Band fest.',
  look: 'Schau dir deine Züge noch einmal an und beobachte die gemusterten Rollen.',
  low: 'Tief halten',
  high: 'Hoch halten',
  through: 'Zum Auflagepunkt',
  short: 'Ein kleiner Zug',
  long: 'Ein langer Zug',
  undo: 'Zug zurücknehmen',
  tie: 'Picknickband festbinden',
  again: 'Zwei neue Rollen',
  first: 'Zum Anfang',
  step: 'Zum nächsten Zug',
};
const el: typeof en = {
  title: 'Τα καρούλια της Βίγκα',
  ending: 'Οι κορδέλες του πικνίκ σου',
  home: 'Πίσω στον χάρτη μου',
  scene: 'Δύο ξύλινα καρούλια, μια ξύλινη λαβή και ένα καλάθι για πικνίκ',
  cherry: 'Πικνίκ με κεράσια',
  bird: 'Πικνίκ με αλκυόνη',
  start:
    'Κράτα τη λαβή χαμηλά. Τράβηξε τη ροζ κορδέλα και κοίτα πού κυλούν τα κερασάκια.',
  second:
    'Το μπλε καρούλι πρέπει να πάει από την άλλη! Σήκωσε τη λαβή ψηλά και τράβηξε.',
  aim: 'Σήκωσε ή κατέβασε την ξύλινη λαβή. Τράβηξέ τη μακριά από το καρούλι.',
  toward:
    'Το καρούλι κύλησε προς το χέρι σου. Δοκίμασε πιο ψηλά για να γυρίσει πίσω.',
  away: 'Το καρούλι απομακρύνθηκε! Κράτα τη λαβή πιο χαμηλά για να το φέρεις πίσω.',
  still:
    'Η κορδέλα δείχνει ακριβώς εκεί που το καρούλι ακουμπά στο ξύλο. Σήκωσε ή κατέβασε το χέρι σου.',
  at: 'Να το καλάθι! Δέσε την κορδέλα σου.',
  look: 'Ξαναδές τις δικές σου κινήσεις και πώς γύρισαν τα δύο καρούλια.',
  low: 'Κράτα χαμηλά',
  high: 'Σήκωσε ψηλά',
  through: 'Σημάδεψε τη βάση',
  short: 'Μικρό τράβηγμα',
  long: 'Μεγάλο τράβηγμα',
  undo: 'Πίσω μία κίνηση',
  tie: 'Δέσε την κορδέλα',
  again: 'Δύο νέα καρούλια',
  first: 'Δες την αρχή',
  step: 'Επόμενο τράβηγμα',
};
export const reelCopy = (locale: PrototypeLocale) =>
  locale === 'de-DE' ? de : locale === 'el-GR' ? el : en;
