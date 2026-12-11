import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const words = {
  'en-GB': {
    title: 'Una’s Sundial Picnic',
    morning:
      'Rabbit comes in the morning. Mark the tip of the long morning shadow.',
    late: 'Robin comes in the afternoon. Mark the long afternoon shadow.',
    miss: 'The shadow missed the stone. Move the sun or the stone and try again.',
    welcome: 'Welcome the visitor',
    ring: 'The picnic bell rang!',
    sky: 'Move the sun through the day',
    peg: 'Change the peg height',
    stone: 'Place the stone at the shadow tip',
    run: 'Run the day again',
    end: 'Rabbit and Robin have found the picnic.',
    home: 'Back to the map',
    again: 'Make another dial',
  },
  'el-GR': {
    title: 'Το ηλιακό ρολόι της Ούνα',
    morning:
      'Το κουνέλι έρχεται το πρωί. Σημάδεψε την άκρη της μακριάς πρωινής σκιάς.',
    late: 'Ο κοκκινολαίμης έρχεται το απόγευμα. Σημάδεψε την άκρη της μακριάς απογευματινής σκιάς.',
    miss: 'Η σκιά δεν βρήκε την πέτρα. Κούνησε τον ήλιο ή την πέτρα και ξαναδοκίμασε.',
    welcome: 'Καλωσόρισε τον επισκέπτη',
    ring: 'Χτύπησε το καμπανάκι!',
    sky: 'Μετακίνησε τον ήλιο στον ουρανό',
    peg: 'Άλλαξε το ύψος του πασσάλου',
    stone: 'Βάλε την πέτρα στην άκρη της σκιάς',
    run: 'Παίξε ξανά τη μέρα',
    end: 'Το κουνέλι και ο κοκκινολαίμης βρήκαν το πικνίκ.',
    home: 'Πίσω στον χάρτη',
    again: 'Φτιάξε άλλο ένα ρολόι',
  },
  'de-DE': {
    title: 'Unas Sonnenuhr-Picknick',
    morning:
      'Hase kommt am Vormittag. Markiere die Spitze des langen Morgenschattens.',
    late: 'Rotkehlchen kommt am Nachmittag. Markiere die Spitze des langen Nachmittagsschattens.',
    miss: 'Der Schatten hat den Stein verfehlt. Versetze die Sonne oder den Stein.',
    welcome: 'Den Gast begrüßen',
    ring: 'Die Picknickglocke läutet!',
    sky: 'Sonne über den Himmel bewegen',
    peg: 'Stabhöhe ändern',
    stone: 'Stein auf die Schattenspitze legen',
    run: 'Den Tag noch einmal abspielen',
    end: 'Hase und Rotkehlchen haben das Picknick gefunden.',
    home: 'Zur Karte',
    again: 'Neue Sonnenuhr bauen',
  },
};
export const picnicCopy = (locale: PrototypeLocale) => words[locale];
