import type { PrototypeLocale } from '../../../presentation/localisation/locales';
const en = {
  title: 'Jutta’s Paper Loop Garlands',
  home: 'Back to my map',
  hooks: 'Two lantern hooks',
  arch: 'One garden arch',
  ending: 'Your paper garlands',
  scene: 'Painted paper loop and ladybird cutting wheel',
  start:
    'Touch the loose paper end to give it a half-turn, or join it just as it is.',
  second:
    'The garden arch needs one long loop. Try turning the loose end over before joining it.',
  marked: 'Your mark is on the paper. Join the ends whenever you are ready.',
  seam: 'The ends are joined. Roll the ladybird around the dotted middle.',
  cutting: 'Follow the dotted line until it meets its start.',
  apart: 'Pull the red tab to open your cut paper.',
  two: 'Two rings! Hang one on each lantern hook.',
  one: 'One long loop! Hang it over the garden arch.',
  retryTwo:
    'These two rings are too short for the arch. Open the seam and try a half-turn.',
  retryOne:
    'One long loop! The lanterns need two rings. Open the seam and try flat ends.',
  choose:
    'Choose your garland. See how the strip was joined, then open its rings again.',
  flip: 'Turn the paper end over',
  seal: 'Join the ends',
  unroll: 'Open the seam and try again',
  wheel: 'Roll the ladybird',
  tug: 'Pull the garland open',
  relax: 'Bring the loops closer',
  colour: 'Choose the other paper',
  flower: 'Stamp a flower',
  star: 'Stamp a star',
  keep: 'Hang this garland',
  again: 'Make two new garlands',
  before: 'See the joined paper',
  after: 'See your cut garland',
};
const de: typeof en = {
  title: 'Juttas Papiergirlanden',
  home: 'Zurück zu meiner Karte',
  hooks: 'Zwei Laternenhaken',
  arch: 'Ein Gartenbogen',
  ending: 'Deine Papiergirlanden',
  scene: 'Bemalte Papierschleife und ein Marienkäfer-Rädchen',
  start:
    'Tippe das lose Ende für eine halbe Drehung an. Du kannst es auch flach ankleben.',
  second:
    'Über den Gartenbogen passt eine lange Schleife. Dreh das lose Ende vor dem Kleben einmal um.',
  marked:
    'Dein Stempel ist auf dem Papier. Klebe die Enden zusammen, wenn du magst.',
  seam: 'Die Enden kleben zusammen. Rolle den Käfer entlang der Mittellinie.',
  cutting: 'Folge den Punkten bis zurück zum Anfang.',
  apart: 'Zieh an der roten Lasche und öffne das geschnittene Papier.',
  two: 'Zwei Ringe! Hänge einen an jeden Laternenhaken.',
  one: 'Eine lange Schleife! Hänge sie über den Gartenbogen.',
  retryTwo:
    'Die zwei Ringe sind zu kurz für den Bogen. Öffne die Naht und drehe ein Ende um.',
  retryOne:
    'Eine lange Schleife! Die Laternen brauchen zwei Ringe. Öffne die Naht und klebe die Enden flach an.',
  choose:
    'Wähle deine Girlande. Schau dir die Klebenaht an und zieh die Ringe wieder auseinander.',
  flip: 'Papierende umdrehen',
  seal: 'Enden ankleben',
  unroll: 'Naht öffnen und neu versuchen',
  wheel: 'Käfer rollen',
  tug: 'Girlande auseinanderziehen',
  relax: 'Ringe zusammenschieben',
  colour: 'Anderes Papier wählen',
  flower: 'Blume stempeln',
  star: 'Stern stempeln',
  keep: 'Girlande aufhängen',
  again: 'Zwei neue Girlanden basteln',
  before: 'Geklebte Schleife ansehen',
  after: 'Geschnittene Girlande ansehen',
};
const el: typeof en = {
  title: 'Οι χάρτινες γιρλάντες της Γιούτα',
  home: 'Πίσω στον χάρτη μου',
  hooks: 'Δύο γαντζάκια για φαναράκια',
  arch: 'Η αψίδα του κήπου',
  ending: 'Οι χάρτινες γιρλάντες σου',
  scene: 'Χάρτινη λωρίδα και ροδάκι πασχαλίτσα',
  start: 'Άγγιξε την άκρη για να τη γυρίσεις ανάποδα ή κόλλησέ τη όπως είναι.',
  second:
    'Για την αψίδα θέλουμε μία μακριά θηλιά. Γύρισε τη μία άκρη ανάποδα πριν την κολλήσεις.',
  marked: 'Η σφραγίδα σου μπήκε στο χαρτί. Κόλλησε τις άκρες όταν θέλεις.',
  seam: 'Οι άκρες ενώθηκαν. Κύλησε την πασχαλίτσα πάνω στις τελίτσες.',
  cutting: 'Ακολούθησε τις τελίτσες ώσπου να γυρίσεις στην αρχή.',
  apart: 'Τράβηξε την κόκκινη λαβή για να ανοίξεις το χαρτί.',
  two: 'Δύο κρίκοι! Κρέμασε έναν σε κάθε φαναράκι.',
  one: 'Μια μακριά θηλιά! Κρέμασέ τη στην αψίδα.',
  retryTwo:
    'Οι δύο κρίκοι είναι μικροί για την αψίδα. Άνοιξε την ένωση και γύρισε τη μία άκρη ανάποδα.',
  retryOne:
    'Μια μακριά θηλιά! Τα φαναράκια θέλουν δύο κρίκους. Άνοιξε την ένωση και κόλλησε τις άκρες ίσια.',
  choose:
    'Διάλεξε τη γιρλάντα σου. Δες πώς κόλλησες το χαρτί και άνοιξε ξανά τους κρίκους.',
  flip: 'Γύρισε την άκρη ανάποδα',
  seal: 'Κόλλησε τις άκρες',
  unroll: 'Άνοιξε την ένωση και ξαναδοκίμασε',
  wheel: 'Κύλησε την πασχαλίτσα',
  tug: 'Τράβηξε τη γιρλάντα',
  relax: 'Φέρε τους κρίκους κοντά',
  colour: 'Άλλαξε χαρτί',
  flower: 'Σφράγισε ένα λουλούδι',
  star: 'Σφράγισε ένα αστέρι',
  keep: 'Κρέμασε τη γιρλάντα',
  again: 'Φτιάξε δύο νέες γιρλάντες',
  before: 'Δες το κολλημένο χαρτί',
  after: 'Δες την κομμένη γιρλάντα',
};
export const garlandCopy = (locale: PrototypeLocale) =>
  ({ 'en-GB': en, 'de-DE': de, 'el-GR': el })[locale];
