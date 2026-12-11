import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Poppy’s Tumbling Tiles',
  end: 'Poppy’s little village',
  home: 'Back to the map',
  begin:
    'Poppy wants to raise the flag! Slide the tile with the two arrows, then tip the first tile.',
  moonBegin:
    'This line falls the other way! Slide the two loose tiles until each can reach its neighbour.',
  falling: 'Here they go! Each tile tips the next one it touches.',
  gap: 'A gap! Stand the tiles up and move one a little closer.',
  repair: 'Look for the chalk feet. Can the falling tile reach its friend?',
  sunWin: 'Up goes the sunshine flag!',
  moonWin: 'Up goes the moon flag!',
  ready: 'Both flags are up. Open the toy village!',
  village: 'Pick a flag to watch your own tiles tumble again.',
  sun: 'Sunshine gate',
  moon: 'Moon gate',
  left: 'Slide left',
  right: 'Slide right',
  tip: 'Tip the first tile',
  step: 'Watch a little',
  stand: 'Stand them up',
  next: 'Next gate',
  show: 'Open the village',
  replay: 'Build new lines',
  hint: 'Help me close a gap',
  watchSun: 'Play the sunshine line',
  watchMoon: 'Play the moon line',
  scene:
    'Slide a loose tile along the shelf, or use the arrow keys. Press Enter to tip the first tile.',
  daisy: 'Daisy tile',
  star: 'Star tile',
  leaf: 'Leaf tile',
};
const el: typeof en = {
  title: 'Τα ντόμινο της Πόπης',
  end: 'Το μικρό χωριό της Πόπης',
  home: 'Πίσω στον χάρτη',
  begin:
    'Η Πόπη θέλει να σηκώσει τη σημαία! Σύρε το ντόμινο με τα δυο βελάκια και σπρώξε το πρώτο.',
  moonBegin:
    'Αυτή η σειρά πέφτει ανάποδα! Σύρε τα δύο ελεύθερα ντόμινο για να φτάνει το ένα το άλλο.',
  falling: 'Ξεκίνησαν! Κάθε ντόμινο ρίχνει το επόμενο που αγγίζει.',
  gap: 'Έμεινε κενό! Σήκωσε τα ντόμινο και φέρε ένα λίγο πιο κοντά.',
  repair:
    'Βλέπεις τα σημάδια της κιμωλίας; Θα φτάσει το ντόμινο τον γείτονά του;',
  sunWin: 'Σηκώθηκε η σημαία του ήλιου!',
  moonWin: 'Σηκώθηκε η σημαία του φεγγαριού!',
  ready: 'Και οι δυο σημαίες ψηλά! Άνοιξε το χωριό.',
  village: 'Πάτησε μια σημαία να δεις ξανά τη δική σου σειρά.',
  sun: 'Πύλη του ήλιου',
  moon: 'Πύλη του φεγγαριού',
  left: 'Σύρε αριστερά',
  right: 'Σύρε δεξιά',
  tip: 'Σπρώξε το πρώτο',
  step: 'Λίγο ακόμα',
  stand: 'Σήκωσέ τα',
  next: 'Επόμενη πύλη',
  show: 'Άνοιξε το χωριό',
  replay: 'Φτιάξε νέες σειρές',
  hint: 'Βοήθησέ με με το κενό',
  watchSun: 'Δες τη σειρά του ήλιου',
  watchMoon: 'Δες τη σειρά του φεγγαριού',
  scene:
    'Σύρε ένα ελεύθερο ντόμινο στο ράφι ή χρησιμοποίησε τα βελάκια. Με Enter σπρώχνεις το πρώτο.',
  daisy: 'Ντόμινο με μαργαρίτα',
  star: 'Ντόμινο με αστέρι',
  leaf: 'Ντόμινο με φύλλο',
};
const de: typeof en = {
  title: 'Poppys Kippsteine',
  end: 'Poppys kleines Dorf',
  home: 'Zurück zur Karte',
  begin:
    'Poppy möchte die Fahne hissen! Verschiebe den Stein mit den zwei Pfeilen und stupse den ersten an.',
  moonBegin:
    'Hier fallen die Steine andersherum! Schiebe die zwei losen Steine so, dass sie ihre Nachbarn erreichen.',
  falling:
    'Jetzt geht’s los! Jeder Stein kippt den nächsten an, den er berührt.',
  gap: 'Eine Lücke! Stell die Steine auf und schieb einen etwas näher heran.',
  repair:
    'Schau auf die Kreidestriche. Kann der Stein seinen Nachbarn erreichen?',
  sunWin: 'Hoch geht die Sonnenfahne!',
  moonWin: 'Hoch geht die Mondfahne!',
  ready: 'Beide Fahnen wehen. Öffne das Spielzeugdorf!',
  village: 'Tippe auf eine Fahne und schau, wie deine Steine wieder kippen.',
  sun: 'Sonnentor',
  moon: 'Mondtor',
  left: 'Nach links schieben',
  right: 'Nach rechts schieben',
  tip: 'Ersten Stein anstupsen',
  step: 'Ein Stück weiter',
  stand: 'Wieder aufstellen',
  next: 'Nächstes Tor',
  show: 'Dorf öffnen',
  replay: 'Neue Reihen bauen',
  hint: 'Hilf mir mit der Lücke',
  watchSun: 'Sonnenreihe ansehen',
  watchMoon: 'Mondreihe ansehen',
  scene:
    'Verschiebe einen losen Stein, oder benutze die Pfeiltasten. Mit Enter stupst du den ersten Stein an.',
  daisy: 'Blumenstein',
  star: 'Sternstein',
  leaf: 'Blattstein',
};
export const tilesCopy = (locale: PrototypeLocale) =>
  locale === 'el-GR' ? el : locale === 'de-DE' ? de : en;
