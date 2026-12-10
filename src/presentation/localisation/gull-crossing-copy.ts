import type { PrototypeLocale } from './locales';

const en = {
  title: 'Follow the gulls',
  landingTitle: 'At the island light',
  launch: 'Follow the gulls',
  departure:
    'Mara lays the brass compass on the chart. “Look! One gull on the first buoy, two on the next. My sister marked the way to her island.”',
  arrival:
    'Mara’s sister catches your mooring line. “You found my compass!” She hangs the little lantern beside her own. Two lights shine back across the water to Mara.',
  northUp: 'North is up',
  directions: { north: 'North', south: 'South', east: 'East', west: 'West' },
  chart: 'Island sea chart',
  start: 'Jetty',
  buoy1: 'Buoy 1',
  buoy2: 'Buoy 2',
  island: 'Island light',
  scout: 'Your scout',
  sea: 'Open water',
  pilot: 'Steer one square',
  keyboard: 'Choose a direction or use the arrow keys.',
  dock: 'Dock at the island',
  map: 'Map',
  home: 'Back to the four-world map',
  welcome: 'Mara’s sister lights a second lantern to welcome you ashore.',
  follow: (direction: string) => `Follow the gull: ${direction}.`,
  clues: [
    'Find the buoy with one gull in row 2, column 1.',
    'Now pass the buoy with two gulls in row 2, column 2.',
    'The island light is in row 1, column 3. Sail there and dock.',
  ],
  position: (row: number, column: number) =>
    `Scout at row ${row}, column ${column}.`,
  credit: (buoys: number) => `Buoys passed: ${buoys} of 2.`,
  drift:
    'You sailed farther from your next mark. You can turn back one square.',
  edge: 'That course leads off the chart. Choose another direction.',
  early: 'Pass both buoys before you dock. Follow the gulls in order.',
  away: 'Sail to the square with the island light before you dock.',
};

const el: typeof en = {
  title: 'Ακολούθησε τους γλάρους',
  landingTitle: 'Στο φως του νησιού',
  launch: 'Ακολούθησε τους γλάρους',
  departure:
    'Η Μάρα ακουμπά την μπρούτζινη πυξίδα στον χάρτη. «Κοίτα! Ένας γλάρος στην πρώτη σημαδούρα, δύο στην επόμενη. Η αδερφή μου σημάδεψε τον δρόμο για το νησί της!»',
  arrival:
    'Η αδερφή της Μάρας πιάνει το σχοινί σου. «Βρήκες την πυξίδα μου!» Κρεμάει το φαναράκι δίπλα στο δικό της. Απέναντι, η Μάρα βλέπει πια δύο φώτα.',
  northUp: 'Ο βορράς είναι πάνω',
  directions: {
    north: 'Βόρεια',
    south: 'Νότια',
    east: 'Ανατολικά',
    west: 'Δυτικά',
  },
  chart: 'Ναυτικός χάρτης του νησιού',
  start: 'Μόλος',
  buoy1: 'Σημαδούρα 1',
  buoy2: 'Σημαδούρα 2',
  island: 'Φως του νησιού',
  scout: 'Το σκάφος σου',
  sea: 'Ανοιχτή θάλασσα',
  pilot: 'Προχώρησε ένα τετράγωνο',
  keyboard: 'Διάλεξε κατεύθυνση ή χρησιμοποίησε τα βελάκια.',
  dock: 'Δέσε στο νησί',
  map: 'Χάρτης',
  home: 'Πίσω στον χάρτη των τεσσάρων κόσμων',
  welcome:
    'Η αδερφή της Μάρας ανάβει ένα δεύτερο φαναράκι και σε καλωσορίζει στο νησί.',
  follow: (direction) => `Ακολούθησε τον γλάρο: ${direction}.`,
  clues: [
    'Βρες τη σημαδούρα με τον έναν γλάρο στη σειρά 2, στήλη 1.',
    'Τώρα πέρασε από τη σημαδούρα με τους δύο γλάρους στη σειρά 2, στήλη 2.',
    'Το φως του νησιού είναι στη σειρά 1, στήλη 3. Πήγαινε εκεί και δέσε.',
  ],
  position: (row, column) =>
    `Το σκάφος είναι στη σειρά ${row}, στήλη ${column}.`,
  credit: (buoys) => `Πέρασες ${buoys} από τις 2 σημαδούρες.`,
  drift:
    'Απομακρύνθηκες από τον επόμενο στόχο. Μπορείς να γυρίσεις ένα τετράγωνο πίσω.',
  edge: 'Προς τα εκεί βγαίνεις από τον χάρτη. Διάλεξε άλλη κατεύθυνση.',
  early:
    'Πριν δέσεις στο νησί, πέρασε και από τις δύο σημαδούρες. Ακολούθησε τους γλάρους με τη σειρά.',
  away: 'Πήγαινε στο τετράγωνο με το φως του νησιού για να δέσεις.',
};

const de: typeof en = {
  title: 'Folge den Möwen',
  landingTitle: 'Am Licht der Insel',
  launch: 'Den Möwen folgen',
  departure:
    'Mara legt den Messingkompass auf die Karte. „Schau! Eine Möwe auf der ersten Boje, zwei auf der nächsten. Meine Schwester hat den Weg zu ihrer Insel markiert.“',
  arrival:
    'Maras Schwester fängt deine Leine auf. „Du hast meinen Kompass gefunden!“ Sie hängt die kleine Laterne neben ihre eigene. Zwei Lichter leuchten über das Wasser zu Mara hinüber.',
  northUp: 'Norden ist oben',
  directions: {
    north: 'Norden',
    south: 'Süden',
    east: 'Osten',
    west: 'Westen',
  },
  chart: 'Seekarte der Insel',
  start: 'Steg',
  buoy1: 'Boje 1',
  buoy2: 'Boje 2',
  island: 'Insellicht',
  scout: 'Dein Schiff',
  sea: 'Offenes Wasser',
  pilot: 'Ein Feld fahren',
  keyboard: 'Wähle eine Richtung oder benutze die Pfeiltasten.',
  dock: 'An der Insel anlegen',
  map: 'Karte',
  home: 'Zurück zur Karte der vier Welten',
  welcome:
    'Maras Schwester zündet eine zweite Laterne an und winkt dir vom Steg.',
  follow: (direction) => `Folge der Möwe nach ${direction}.`,
  clues: [
    'Finde die Boje mit einer Möwe in Zeile 2, Spalte 1.',
    'Fahre jetzt zur Boje mit zwei Möwen in Zeile 2, Spalte 2.',
    'Das Insellicht ist in Zeile 1, Spalte 3. Fahre dorthin und lege an.',
  ],
  position: (row, column) =>
    `Dein Schiff liegt in Zeile ${row}, Spalte ${column}.`,
  credit: (buoys) => `Passierte Bojen: ${buoys} von 2.`,
  drift:
    'Jetzt bist du weiter vom nächsten Ziel entfernt. Du kannst ein Feld zurückfahren.',
  edge: 'Dieser Kurs führt von der Karte. Wähle eine andere Richtung.',
  early: 'Fahre erst an beiden Bojen vorbei. Folge den Möwen der Reihe nach.',
  away: 'Fahre zum Feld mit dem Insellicht, um anzulegen.',
};

const copy = { 'en-GB': en, 'el-GR': el, 'de-DE': de };
export const gullCrossingCopy = (locale: PrototypeLocale) => copy[locale];
