import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Edda’s Snowplough',
  ending: 'The village delivery',
  home: 'Back to the map',
  left: 'Snow to the left',
  right: 'Snow to the right',
  push: 'Push the snow',
  reverse: 'Back up',
  send: 'Send the sled',
  next: 'Next bend',
  replay: 'Plough again',
  clinic: 'Village clinic',
  library: 'Clocktower library',
  scene:
    'Turn the plough blade or push the plough along the lane. Arrow keys turn the blade, Enter pushes, Backspace backs up.',
  first: 'Tip the blade. Which side will get the snow?',
  clear: 'Push the snow to the side. Leave the little door clear.',
  moving: 'Edda is moving the snow.',
  backing: 'Edda is backing up. The last pile slides out of the way.',
  fork: 'Where shall the sled deliver its parcel?',
  blocked:
    'Snow is in front of the door! Back up, then tip the blade the other way.',
  ready: 'The lane is clear! Send the sled along your tracks.',
  ride: 'The runners follow the tracks you made.',
  clinicEnd: 'The little clinic has its bag! Your snowbanks line the way.',
  libraryEnd: 'New books at the library! Your snowbanks line the way.',
};
const el: typeof en = {
  title: 'Το εκχιονιστικό της Έντα',
  ending: 'Το έλκηθρο στο χωριό',
  home: 'Πίσω στον χάρτη',
  left: 'Χιόνι αριστερά',
  right: 'Χιόνι δεξιά',
  push: 'Σπρώξε το χιόνι',
  reverse: 'Κάνε όπισθεν',
  send: 'Στείλε το έλκηθρο',
  next: 'Επόμενη στροφή',
  replay: 'Παίξε ξανά',
  clinic: 'Ιατρείο',
  library: 'Βιβλιοθήκη',
  scene:
    'Στρίψε τη λεπίδα ή σπρώξε το όχημα στον δρόμο. Με τα βέλη στρίβεις, με Enter σπρώχνεις, με Backspace πας πίσω.',
  first: 'Στρίψε τη λεπίδα. Σε ποια μεριά θα πάει το χιόνι;',
  clear: 'Σπρώξε το χιόνι στην άκρη. Άφησε ελεύθερη την πορτούλα.',
  moving: 'Η Έντα σπρώχνει το χιόνι.',
  backing: 'Η Έντα κάνει πίσω. Ο τελευταίος σωρός φεύγει από τη μέση.',
  fork: 'Πού θα πάει το δέμα με το έλκηθρο;',
  blocked:
    'Το χιόνι έκλεισε την πόρτα! Πήγαινε πίσω και στρίψε τη λεπίδα από την άλλη.',
  ready: 'Άνοιξε ο δρόμος! Στείλε το έλκηθρο στα ίχνη σου.',
  ride: 'Το έλκηθρο ακολουθεί τα ίχνη που άφησες.',
  clinicEnd:
    'Η τσάντα έφτασε στο ιατρείο! Οι σωροί σου είναι στην άκρη του δρόμου.',
  libraryEnd:
    'Τα βιβλία έφτασαν στη βιβλιοθήκη! Οι σωροί σου είναι στην άκρη του δρόμου.',
};
const de: typeof en = {
  title: 'Eddas Schneepflug',
  ending: 'Schlittenfahrt ins Dorf',
  home: 'Zurück zur Karte',
  left: 'Schnee nach links',
  right: 'Schnee nach rechts',
  push: 'Schnee schieben',
  reverse: 'Zurückfahren',
  send: 'Schlitten losschicken',
  next: 'Nächste Kurve',
  replay: 'Erneut räumen',
  clinic: 'Dorfpraxis',
  library: 'Turmbücherei',
  scene:
    'Dreh das Schild oder schiebe den Pflug auf der Straße. Pfeile drehen das Schild, Enter schiebt, die Rücktaste fährt zurück.',
  first: 'Dreh das Schild. Auf welcher Seite soll der Schnee landen?',
  clear: 'Schieb den Schnee zur Seite. Lass die kleine Tür frei.',
  moving: 'Edda schiebt den Schnee.',
  backing: 'Edda fährt zurück. Der letzte Haufen rutscht aus dem Weg.',
  fork: 'Wohin soll der Schlitten das Päckchen bringen?',
  blocked:
    'Schnee versperrt die Tür! Fahr zurück und dreh das Schild zur anderen Seite.',
  ready: 'Die Straße ist frei! Schick den Schlitten auf deine Spur.',
  ride: 'Der Schlitten fährt in deiner Spur.',
  clinicEnd: 'Die Tasche ist in der Praxis! Deine Schneehaufen säumen den Weg.',
  libraryEnd:
    'Neue Bücher für die Bücherei! Deine Schneehaufen säumen den Weg.',
};
const copies = { 'en-GB': en, 'el-GR': el, 'de-DE': de };
export const snowCopy = (locale: PrototypeLocale) => copies[locale];
