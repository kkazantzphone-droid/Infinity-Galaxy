import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Hedda’s Listening Loops',
  ending: 'Your woodland calls',
  home: 'Back to my map',
  scene: 'Bellows and two glass tubes joining at a feather and brass horn',
  bird: 'Call for the bird',
  mouse: 'Lullaby for the mouse',
  start:
    'Slide the wooden handle. Squeeze the bellows and see if the feather dances for the bird.',
  second:
    'The mouse is sleepy. Slide the pipe until the two little pushes nearly quiet each other.',
  adjust:
    'A longer pipe gives the note a longer journey. Squeeze the red bellows to try it.',
  small: 'A tiny flutter. Slide the handle and try for a bigger dance.',
  big: 'A big flutter! The mouse wants a whisper. Move the handle and try again.',
  call: 'The feather dances. Keep this call for the puppet bird!',
  lull: 'The feather is almost still. Keep this whisper for the mouse!',
  look: 'Choose either friend and squeeze. You kept the real pipes and the note you made.',
  shorter: 'Slide the tube in',
  longer: 'Slide the tube out',
  play: 'Squeeze the bellows',
  keep: 'Keep this call',
  again: 'Make two new calls',
  hear: 'Sound',
  sceneSound: 'Play that note again',
};
const de: typeof en = {
  title: 'Heddas Klangschleifen',
  ending: 'Deine Waldrufe',
  home: 'Zurück zu meiner Karte',
  scene: 'Blasebalg und zwei Glasrohre, die bei Feder und Horn zusammenlaufen',
  bird: 'Ruf für den Vogel',
  mouse: 'Wiegenlied für die Maus',
  start:
    'Schiebe den Holzgriff. Drücke den Blasebalg. Tanzt die Feder für den Vogel?',
  second:
    'Die Maus ist müde. Verschiebe das Rohr, bis sich die beiden kleinen Stöße fast aufheben.',
  adjust:
    'Im längeren Rohr ist der Ton länger unterwegs. Drücke den roten Blasebalg.',
  small: 'Die Feder zittert nur. Verschiebe den Griff für einen größeren Tanz.',
  big: 'Die Feder tanzt! Die Maus will ein Flüstern. Verschiebe den Griff und versuch es noch einmal.',
  call: 'Die Feder tanzt. Behalte den Ruf für den Holzvogel!',
  lull: 'Die Feder ist fast still. Behalte das Flüstern für die Maus!',
  look: 'Wähle einen Freund und drücke. Deine Rohre und ihre Töne sind noch da.',
  shorter: 'Rohr einschieben',
  longer: 'Rohr ausziehen',
  play: 'Blasebalg drücken',
  keep: 'Ruf behalten',
  again: 'Zwei neue Rufe',
  hear: 'Ton',
  sceneSound: 'Den Ton wiederholen',
};
const el: typeof en = {
  title: 'Οι ηχοσωλήνες της Χέντα',
  ending: 'Τα καλέσματά σου στο δάσος',
  home: 'Πίσω στον χάρτη μου',
  scene:
    'Φυσερό και δύο γυάλινοι σωλήνες που ενώνονται κοντά σε ένα φτερό και μια κόρνα',
  bird: 'Κάλεσμα για το πουλί',
  mouse: 'Νανούρισμα για το ποντίκι',
  start:
    'Σύρε την ξύλινη λαβή. Πίεσε το φυσερό και δες αν χορεύει το φτερό για το πουλί.',
  second:
    'Το ποντικάκι νυστάζει. Σύρε τον σωλήνα ώσπου τα δύο κυματάκια να ησυχάσουν το ένα το άλλο.',
  adjust:
    'Ο ήχος ταξιδεύει πιο πολύ στον μακρύ σωλήνα. Πίεσε το κόκκινο φυσερό για δοκιμή.',
  small: 'Το φτερό μόλις κουνήθηκε. Σύρε τη λαβή για να χορέψει περισσότερο.',
  big: 'Το φτερό χόρεψε! Το ποντίκι θέλει έναν ψίθυρο. Σύρε τη λαβή και ξαναδοκίμασε.',
  call: 'Το φτερό χορεύει. Κράτησε το κάλεσμα για το ξύλινο πουλί!',
  lull: 'Το φτερό σχεδόν ησύχασε. Κράτησε τον ψίθυρο για το ποντίκι!',
  look: 'Διάλεξε έναν φίλο και πίεσε το φυσερό. Άκου ξανά το δικό σου κάλεσμα.',
  shorter: 'Μέσα ο σωλήνας',
  longer: 'Έξω ο σωλήνας',
  play: 'Πίεσε το φυσερό',
  keep: 'Κράτησε το κάλεσμα',
  again: 'Δύο νέα καλέσματα',
  hear: 'Ήχος',
  sceneSound: 'Ξανά το κάλεσμα',
};
export const loopSoundCopy = (locale: PrototypeLocale) =>
  locale === 'de-DE' ? de : locale === 'el-GR' ? el : en;
