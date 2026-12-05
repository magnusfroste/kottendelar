# Kotten delar lika – kompisar och turordning

A Skolappar app for förskolan (children aged 3–5): sharing equally and taking turns, with Kotten.
Plain HTML, CSS and JavaScript, no build step, no packages, no server. Built from Skolappar's
"grund" starter (`app.js` is the engine, `tasks.js` the content).

## The four activities
- **Dela lika** – drag (or tap) apples from the basket to two or three friends until everyone has
  the same: 2, 4, 6 apples between two, then 3 and 6 between three. When no one can get one more,
  Kotten checks "Har alla lika många?"; after that the child can ask Kotten again. After two checks
  that are not equal, Kotten shares them out.
- **Ett blir över** – 3, 5 and 7 apples between two friends: one is left over. Two picture choices,
  both right: cut it in the middle (each friend gets a half) or save it for later.
- **Vems tur?** – a swing: who has not swung yet (the others have a ✓), and who comes next in a row
  of friends taking turns (A B A B ?, A B C A B ?).
- **Snälla val** – four situations (a friend has no toy, has fallen, wants to join in, two want the
  same swing) with three pictures each: two kind ways and one that is not. A not-kind choice gets
  "Hur känns det för kompisen då?"; after a kind one the adult text shows a question to talk about,
  and the arrow goes on.

Rounds of 4–5 tasks, then Kotten cheers and the child can play again. No timer, no score, no
losing. Everything the child needs is spoken (recorded lines in `ljud/`, voice OmniVoice through
Shipholm's `speak`) and shown with pictures; the text on screen is for the adult.

## Lpfö 18 (förskolan's curriculum, no centralt innehåll – `curriculum.json` is `[]`)
- Matematik: utvecklar sin förmåga att använda matematiska begrepp och resonera om antal – dela
  lika, jämföra antal ("lika många"), vad man gör med det som blir över.
- Normer och värden: utvecklar sin förmåga att ta hänsyn till och leva sig in i andra människors
  situation och vilja hjälpa andra – rättvisa, turtagning, empati.
- Samspel: utvecklar sin förmåga att fungera i grupp, hantera konflikter och förstå rättigheter och
  skyldigheter – turas om, låta andra vara med.

## Files
- `index.html`, `style.css`, `app.js` (engine: screens, drag-and-drop, speech, Kotten's moods),
  `tasks.js` (the content)
- `ljud/*.mp3` + `ljud/lines.json` – the recorded lines (Shipholm `speak`, voice `omni`;
  attribution shown in "För vuxna")
- `bilder/*.svg` – pictures drawn with Shipholm's `draw` (friends, apples, scenes)
- `kotten/*.svg` – the official Kotten pictures from skolappar.org/kotten/
- `card.png` – the catalogue card

## Privacy
No account, no tracking beyond Skolappar's anonymous snippet (`kotten.js`); only the sound setting is
kept, in `localStorage` on the device.
