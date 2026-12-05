// THE CONTENT OF THE APP: four activities for children aged 3–5. app.js is the engine.
// Every line the child hears is a recorded file in ljud/<id>.mp3 (list in ljud/lines.json).

export const APP = {
  title: 'Kotten delar lika',
  storageKey: 'kottendelar',
};

// Inclusive friend figures (bilder/kompis-N.svg). The alt text is for screen readers and adults.
export const FRIENDS = [
  { id: 'kompis-1', alt: 'En flicka med lockigt hår och gul tröja' },
  { id: 'kompis-2', alt: 'En pojke med glasögon och grön tröja' },
  { id: 'kompis-3', alt: 'En flicka med lila sjal och orange klänning' },
  { id: 'kompis-4', alt: 'En pojke i rullstol med röd tröja' },
];

// The four activities on the start screen
export const ACTIVITIES = [
  { id: 'dela', picture: 'apple', label: 'Dela lika', level: 1 },
  { id: 'over', picture: 'halves', label: 'Ett blir över', level: 2 },
  { id: 'tur', picture: 'gunga', label: 'Vems tur?', level: 3 },
  { id: 'snall', picture: 's1-b', label: 'Snälla val', level: 4 },
];

// Dela lika: apples and friends, rising: two friends first, then three
export const DELA = [
  { apples: 2, friends: 2, say: 'd-2-2', text: 'Två äpplen, två kompisar. Dra äpplena så att alla får lika många.' },
  { apples: 4, friends: 2, say: 'd-4-2', text: 'Fyra äpplen, två kompisar. Dela lika!' },
  { apples: 6, friends: 2, say: 'd-6-2', text: 'Sex äpplen, två kompisar. Dela lika!' },
  { apples: 3, friends: 3, say: 'd-3-3', text: 'Tre äpplen, tre kompisar. Dela lika!' },
  { apples: 6, friends: 3, say: 'd-6-3', text: 'Sex äpplen, tre kompisar. Dela lika!' },
];

// Ett blir över: an odd number between two friends – one apple is left over
const REST_BASE = [
  { apples: 3, friends: 2, say: 'r-3-2', text: 'Tre äpplen, två kompisar. Dela lika!' },
  { apples: 5, friends: 2, say: 'r-5-2', text: 'Fem äpplen, två kompisar. Dela lika!' },
  { apples: 7, friends: 2, say: 'r-7-2', text: 'Sju äpplen, två kompisar. Dela lika!' },
];
export const restRound = () => [REST_BASE[0], REST_BASE[1], REST_BASE[2], pick(REST_BASE.slice(0, 2))];

export const LIKA = { 1: 'lika-1', 2: 'lika-2', 3: 'lika-3' };
export const LIKA_TEXT = { 1: 'Ja! Alla har ett äpple var.', 2: 'Ja! Alla har två äpplen var.', 3: 'Ja! Alla har tre äpplen var.' };

// Vems tur? Two kinds: who has not had a turn yet (✓ on those who have), and what comes next in a row
export function turRound() {
  const tasks = [];
  const f = shuffle(FRIENDS);
  // 1: three friends, two have swung
  tasks.push(bock(f.slice(0, 3)));
  // 2: two friends take turns: A B A B ? -> A
  tasks.push(row(f.slice(0, 2), 4));
  // 3: four friends, three have swung
  tasks.push(bock(shuffle(FRIENDS)));
  // 4: three friends: A B C A B ? -> C
  const g = shuffle(FRIENDS).slice(0, 3);
  tasks.push(row(g, 5));
  // 5: three friends: A B C A ? -> B
  tasks.push(row(shuffle(FRIENDS).slice(0, 3), 4));
  return tasks;
}
function bock(friends) {
  const answer = Math.floor(Math.random() * friends.length);
  return { kind: 'bock', friends, answer, say: 't-bock', hint: 't-hint-bock',
    text: 'Alla ska få gunga. Vem har inte gungat än?', hintText: 'Titta noga. Vem har ingen bock?' };
}
function row(friends, shown) {
  const seq = Array.from({ length: shown }, (_, i) => friends[i % friends.length]);
  const next = friends[shown % friends.length];
  return { kind: 'rad', friends, seq, answer: friends.indexOf(next), say: 't-rad', hint: 't-hint-rad',
    text: 'De turas om att gunga, en i taget. Vems tur är det nu?', hintText: 'Titta på raden. Vem brukar komma sen?' };
}

// Snälla val: a situation and three pictures – two kind ways and one that is not
export const SCENARIOS = [
  {
    id: 's1', say: 's1-fraga', text: 'Din kompis har ingen leksak. Vad kan du göra?',
    scene: 'Ett barn har tre bilar, ett annat barn har ingen och är ledset.',
    talk: 'Har du varit med om att någon inte hade något att leka med? Vad gjorde ni?',
    options: [
      { pic: 's1-a', kind: true, say: 's1-a', text: 'Du ger kompisen en bil.', alt: 'Ett barn ger en leksaksbil till ett annat barn' },
      { pic: 's1-b', kind: true, say: 's1-b', text: 'Ni leker tillsammans.', alt: 'Två barn leker med bilar tillsammans' },
      { pic: 's1-c', kind: false, alt: 'Ett barn håller alla bilar och vänder ryggen till' },
    ],
  },
  {
    id: 's2', say: 's2-fraga', text: 'Din kompis har ramlat och är ledsen. Vad kan du göra?',
    scene: 'Ett barn har ramlat i gräset och gråter.',
    talk: 'Hur kan man se att någon är ledsen? Vad brukar hjälpa dig när du är ledsen?',
    options: [
      { pic: 's2-a', kind: true, say: 's2-a', text: 'Du hjälper och tröstar.', alt: 'Ett barn hjälper upp ett barn som gråter och kramar' },
      { pic: 's2-b', kind: true, say: 's2-b', text: 'Du hämtar en vuxen.', alt: 'Ett barn hämtar en vuxen' },
      { pic: 's2-c', kind: false, alt: 'Ett barn springer iväg för att leka' },
    ],
  },
  {
    id: 's3', say: 's3-fraga', text: 'En kompis vill vara med och leka. Vad kan du göra?',
    scene: 'Två barn spelar boll, ett tredje barn tittar och vill vara med.',
    talk: 'Hur känns det att få vara med? Hur känns det att inte få det?',
    options: [
      { pic: 's3-a', kind: true, say: 's3-a', text: 'Du vinkar: kom och var med!', alt: 'Ett barn vinkar till en kompis att komma och vara med' },
      { pic: 's3-b', kind: true, say: 's3-b', text: 'Du rullar bollen till kompisen.', alt: 'Ett barn rullar en boll till ett annat barn' },
      { pic: 's3-c', kind: false, alt: 'Ett barn håller bollen och vänder sig bort' },
    ],
  },
  {
    id: 's4', say: 's4-fraga', text: 'Det finns bara en gunga, och båda vill gunga. Vad kan ni göra?',
    scene: 'En gunga och två barn som båda vill gunga.',
    talk: 'Hur gör ni när två vill ha samma sak? Hur vet man vems tur det är?',
    options: [
      { pic: 's4-a', kind: true, say: 's4-a', text: 'Ni turas om.', alt: 'Ett barn gungar och ett annat väntar på sin tur' },
      { pic: 's4-b', kind: true, say: 's4-b', text: 'Du puttar på kompisen.', alt: 'Ett barn puttar en kompis på gungan' },
      { pic: 's4-c', kind: false, alt: 'Ett barn håller gungan och låter inte kompisen gunga' },
    ],
  },
];

export const PRAISE = ['bra-1', 'bra-2', 'bra-3'];
export const PRAISE_TEXT = { 'bra-1': 'Ja, bra!', 'bra-2': 'Precis! Bra tänkt.', 'bra-3': 'Ja! Så får alla en tur.' };

export function pick(list) { return list[Math.floor(Math.random() * list.length)]; }
export function shuffle(list) { return list.map((v) => [Math.random(), v]).sort((a, b) => a[0] - b[0]).map(([, v]) => v); }
