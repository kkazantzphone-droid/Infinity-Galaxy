import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Iris’s Harbour Chimes',
  ending: 'A breeze at sunrise',
  home: 'Back to the map',
  replay: 'Play again',
  left: 'Move the crane left',
  right: 'Move the crane right',
  lower: 'Lower the magnet',
  release: 'Let go',
  breeze: 'Invite the breeze',
  triangle: 'Silver triangle',
  bell: 'Copper bell',
  tube: 'Brass pipe',
  float: 'Wooden float',
  scene:
    'Harbour crane. Tap or drag to move along the rail, or use the arrow keys. Press Space or Enter to lower the magnet or let go.',
  start: 'Lower the magnet to catch the steel loop on a chime.',
  carry:
    'The magnet is holding a chime. Move it over a free hook, then let go.',
  floatMiss: 'The wooden float has no steel loop. Try a chime!',
  empty:
    'The magnet reached the empty deck. Move it over a chime and try again.',
  dropped: 'There it is on the deck. Lower the magnet to pick it up again.',
  occupied:
    'That hook already has a chime. Pick yours up from the deck and try a free hook.',
  hung: 'A chime is hanging! Bring another to a free hook.',
  lowering: 'Down goes the magnet…',
  lifting: 'Up comes the magnet…',
  placing: 'Lower the chime gently…',
  ready: 'All three chimes are hanging. Invite the sea breeze!',
  sunrise:
    'Iris watches the ribbon flutter. All three chimes sway in the sea breeze.',
  over: (what: string) => `Under the magnet: ${what}.`,
  deck: 'Empty deck',
  hook: 'Free hook',
};
const el: typeof en = {
  title: 'Τα κουδουνάκια της Ίριδας',
  ending: 'Αεράκι στο λιμάνι',
  home: 'Πίσω στον χάρτη',
  replay: 'Παίξε ξανά',
  left: 'Πήγαινε τον γερανό αριστερά',
  right: 'Πήγαινε τον γερανό δεξιά',
  lower: 'Κατέβασε τον μαγνήτη',
  release: 'Άφησέ το',
  breeze: 'Κάλεσε το αεράκι',
  triangle: 'Ασημένιο τρίγωνο',
  bell: 'Χάλκινο καμπανάκι',
  tube: 'Χρυσαφί σωληνάκι',
  float: 'Ξύλινο σημαδουράκι',
  scene:
    'Γερανός στο λιμάνι. Άγγιξε ή σύρε για να κινηθεί πάνω στη ράγα. Μπορείς να πατήσεις και τα βελάκια. Με διάστημα ή Enter κατεβάζεις τον μαγνήτη ή αφήνεις το κουδουνάκι.',
  start:
    'Κατέβασε τον μαγνήτη για να πιάσεις τον σιδερένιο κρίκο σε ένα κουδουνάκι.',
  carry:
    'Ο μαγνήτης το κρατάει! Πήγαινέ το πάνω από ένα άδειο γαντζάκι και άφησέ το.',
  floatMiss:
    'Το σημαδουράκι δεν έχει σιδερένιο κρίκο. Δοκίμασε ένα κουδουνάκι!',
  empty: 'Εδώ δεν έχει τίποτα. Φέρε τον μαγνήτη πάνω από ένα κουδουνάκι.',
  dropped:
    'Να το, κάτω στη σανίδα! Κατέβασε τον μαγνήτη για να το ξαναπιάσεις.',
  occupied:
    'Αυτό το γαντζάκι έχει κουδουνάκι. Σήκωσε το δικό σου από τη σανίδα και βρες ένα άδειο γαντζάκι.',
  hung: 'Κρεμάστηκε! Φέρε κι άλλο κουδουνάκι σε ένα άδειο γαντζάκι.',
  lowering: 'Ο μαγνήτης κατεβαίνει…',
  lifting: 'Ο μαγνήτης ανεβαίνει…',
  placing: 'Το κουδουνάκι κατεβαίνει σιγά…',
  ready: 'Κρεμάστηκαν και τα τρία. Κάλεσε το θαλασσινό αεράκι!',
  sunrise:
    'Η Ίριδα βλέπει την κορδέλα να ανεμίζει. Το αεράκι κουνά και τα τρία κουδουνάκια.',
  over: (what) => `Κάτω από τον μαγνήτη: ${what}.`,
  deck: 'Άδεια σανίδα',
  hook: 'Άδειο γαντζάκι',
};
const de: typeof en = {
  title: 'Iris’ Hafenklangspiel',
  ending: 'Morgenwind im Hafen',
  home: 'Zurück zur Karte',
  replay: 'Noch einmal',
  left: 'Kran nach links',
  right: 'Kran nach rechts',
  lower: 'Magnet senken',
  release: 'Loslassen',
  breeze: 'Den Wind rufen',
  triangle: 'Silbernes Dreieck',
  bell: 'Kupferglocke',
  tube: 'Messingrohr',
  float: 'Schwimmer aus Holz',
  scene:
    'Hafenkran. Tippe auf die Schiene, ziehe den Kran oder benutze die Pfeiltasten. Mit Leertaste oder Enter senkst du den Magneten oder lässt los.',
  start: 'Lass den Magneten zum Stahlring an einem Klangstück hinunter.',
  carry: 'Es hängt am Magneten! Fahre zu einem freien Haken und lass los.',
  floatMiss: 'Der Holzschwimmer hat keinen Stahlring. Probiere ein Klangstück!',
  empty: 'Hier ist das Brett leer. Fahre mit dem Magneten über ein Klangstück.',
  dropped:
    'Da liegt es auf dem Brett. Mit dem Magneten kannst du es wieder holen.',
  occupied:
    'An dem Haken hängt schon etwas. Hol dein Klangstück vom Brett und finde einen freien Haken.',
  hung: 'Ein Klangstück hängt! Bring das nächste zu einem freien Haken.',
  lowering: 'Der Magnet fährt hinunter…',
  lifting: 'Der Magnet fährt hinauf…',
  placing: 'Das Klangstück sinkt langsam…',
  ready: 'Alle drei Klangstücke hängen. Jetzt darf der Seewind kommen!',
  sunrise:
    'Iris sieht das Band flattern. Alle drei Klangstücke schaukeln im Seewind.',
  over: (what) => `Unter dem Magneten: ${what}.`,
  deck: 'Leeres Brett',
  hook: 'Freier Haken',
};
const translations = { 'en-GB': en, 'el-GR': el, 'de-DE': de };
export const chimesCopy = (locale: PrototypeLocale) => translations[locale];
