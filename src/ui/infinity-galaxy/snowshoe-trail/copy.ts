import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Lio’s Snowshoe Trail',
  ending: 'Our walk in the snow',
  home: 'Back to the map',
  start:
    'Bring a warm bun to each friend. Touch a footprint, or lead Lio over the snow.',
  sunk: 'Poof! Deep powder. Pull the golden loop outward to spread the snowshoe, then try that step again.',
  trunks: 'A snug gap! Draw the loop inward or walk around the two trunks.',
  loose: 'The willow frame folds close. Try a step between the trees.',
  wide: 'The willow web spreads Lio’s weight across the snow. Try a soft drift.',
  stepped: 'A new footprint! Pick your next step.',
  friend: 'A warm bun for a friend! The other friend is waiting.',
  both: 'Both buns arrived! Open your fireside trail map.',
  fireside:
    'Follow your tracks. Each print keeps the size of your snowshoe and how deeply it sank.',
  together: 'Two friends are waiting. Bring a bun to each one.',
  narrow: 'Fold the shoe',
  widen: 'Spread the shoe',
  mouse: 'Step towards the dormouse',
  bird: 'Step towards the robin',
  show: 'Open my trail map',
  replay: 'Make fresh tracks',
  forward: 'Follow the next print',
  back: 'Visit the previous print',
  scene:
    'Drag the golden loop to change the shoe. Tap the snow or drag Lio to place a step. Arrow keys move Lio.',
};
const el: typeof en = {
  title: 'Στα χιόνια με τον Λίο',
  ending: 'Η βόλτα μας στο χιόνι',
  home: 'Πίσω στον χάρτη',
  start:
    'Πήγαινε ένα ζεστό ψωμάκι σε κάθε φίλο. Άγγιξε ένα πατηματάκι ή οδήγησε τον Λίο στο χιόνι.',
  sunk: 'Πουφ! Βαθύ χιόνι. Τράβηξε τον χρυσό κρίκο προς τα έξω για να πλατύνει η χιονορακέτα. Δοκίμασε πάλι.',
  trunks:
    'Στενό πέρασμα! Τράβηξε τον κρίκο προς τα μέσα ή πέρασε γύρω από τους κορμούς.',
  loose: 'Η χιονορακέτα στένεψε. Δοκίμασε να περάσεις ανάμεσα στα δέντρα.',
  wide: 'Η χιονορακέτα άνοιξε. Δοκίμασε ένα βήμα στο αφράτο χιόνι.',
  stepped: 'Κι άλλο πατηματάκι! Πού θα πας τώρα;',
  friend: 'Ένα ζεστό ψωμάκι για τον φίλο σου! Σε περιμένει κι άλλος ένας.',
  both: 'Έφτασαν και τα δύο ψωμάκια! Άνοιξε τον χάρτη με τα πατήματά σου.',
  fireside:
    'Ακολούθησε τα ίχνη σου. Κάθε πατηματάκι δείχνει πόσο άνοιξες τη χιονορακέτα και πόσο βυθίστηκε.',
  together: 'Σε περιμένουν δύο φίλοι. Πήγαινε ένα ψωμάκι στον καθένα.',
  narrow: 'Στένεψε τη χιονορακέτα',
  widen: 'Άνοιξε τη χιονορακέτα',
  mouse: 'Βήμα προς τον μυωξό',
  bird: 'Βήμα προς τον κοκκινολαίμη',
  show: 'Ο χάρτης μου',
  replay: 'Νέα πατηματάκια',
  forward: 'Επόμενο πατηματάκι',
  back: 'Προηγούμενο πατηματάκι',
  scene:
    'Τράβηξε τον χρυσό κρίκο για να αλλάξεις τη χιονορακέτα. Άγγιξε το χιόνι ή σύρε τον Λίο. Τα βελάκια τον μετακινούν.',
};
const de: typeof en = {
  title: 'Lios Schneeschuhspur',
  ending: 'Unser Weg im Schnee',
  home: 'Zurück zur Karte',
  start:
    'Bring jedem Freund ein warmes Brötchen. Tippe auf eine Spur oder führe Lio durch den Schnee.',
  sunk: 'Puff! Tiefer Schnee. Zieh die goldene Schlaufe nach außen und versuche den Schritt mit dem breiten Schneeschuh noch einmal.',
  trunks:
    'Ganz schön eng! Zieh die Schlaufe nach innen oder laufe um die Stämme herum.',
  loose: 'Der Weidenrahmen wird schmal. Probiere den Weg zwischen den Bäumen.',
  wide: 'Der breite Schneeschuh trägt Lio. Probiere einen Schritt im weichen Schnee.',
  stepped: 'Ein neuer Abdruck! Wohin geht der nächste Schritt?',
  friend: 'Ein warmes Brötchen für deinen Freund! Der andere wartet noch.',
  both: 'Beide Brötchen sind da! Öffne deine Spurenkarte am Kamin.',
  fireside:
    'Folge deinen Spuren. Jeder Abdruck zeigt, wie breit dein Schuh war und wie tief er einsank.',
  together: 'Zwei Freunde warten. Bring jedem ein Brötchen.',
  narrow: 'Schuh zusammenziehen',
  widen: 'Schuh ausbreiten',
  mouse: 'Schritt zum Siebenschläfer',
  bird: 'Schritt zum Rotkehlchen',
  show: 'Meine Spurenkarte',
  replay: 'Neue Spuren machen',
  forward: 'Zur nächsten Spur',
  back: 'Zur vorigen Spur',
  scene:
    'Zieh die goldene Schlaufe, um den Schuh zu ändern. Tippe auf den Schnee oder zieh Lio. Mit den Pfeiltasten gehst du weiter.',
};
export const snowshoeCopy = (locale: PrototypeLocale) =>
  locale === 'el-GR' ? el : locale === 'de-DE' ? de : en;
