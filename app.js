// The engine: screens, rounds, recorded speech, sound, drag-and-drop, Kotten's moods.
// The content (what is asked and said) is in tasks.js.
import { APP, FRIENDS, ACTIVITIES, DELA, restRound, LIKA, LIKA_TEXT, turRound, SCENARIOS, PRAISE, PRAISE_TEXT, pick, shuffle } from './tasks.js';

const $ = (id) => document.getElementById(id);
const el = (tag, cls, attrs = {}) => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'ariaLabel') node.setAttribute('aria-label', v);
    else if (k === 'ariaHidden') node.setAttribute('aria-hidden', v);
    else node[k] = v;
  }
  return node;
};
const screens = ['start', 'play', 'done'];
const show = (name) => {
  screens.forEach((s) => { $(s).hidden = s !== name; });
  $('home').hidden = name !== 'play';
};
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---- the sound setting, on this device only ----
const store = {
  read() { try { return JSON.parse(localStorage.getItem(APP.storageKey)) || {}; } catch { return {}; } },
  write(patch) { try { localStorage.setItem(APP.storageKey, JSON.stringify({ ...this.read(), ...patch })); } catch { /* private mode */ } },
};

// ---- anonymous counts through skolappar's snippet, if it is loaded ----
const report = (name, value) => window.skolappar?.event(name, value);

(() => {
  const meta = (name) => document.querySelector(`meta[name="skolappar:${name}"]`)?.content?.trim();
  if (meta('version')) $('version').textContent = `Version ${meta('version')} · uppdaterad ${meta('updated')}`;
})();

// ---- sounds made in the browser ----
let soundOn = store.read().sound !== false;
let ctx;
function tone(notes) {
  if (!soundOn) return;
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)();
    let at = ctx.currentTime;
    for (const [hz, s] of notes) {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = hz; g.gain.setValueAtTime(0.12, at); g.gain.exponentialRampToValueAtTime(0.001, at + s);
      o.connect(g).connect(ctx.destination); o.start(at); o.stop(at + s); at += s * 0.8;
    }
  } catch { /* no sound: the app works without it */ }
}
const sounds = {
  pop: () => tone([[520, 0.08]]),
  right: () => tone([[660, 0.12], [880, 0.2]]),
  soft: () => tone([[300, 0.2]]),
  done: () => tone([[523, 0.12], [659, 0.12], [784, 0.12], [1047, 0.3]]),
};
function paintSound() {
  $('sound').textContent = soundOn ? '🔊' : '🔇';
  $('sound').setAttribute('aria-pressed', String(soundOn));
  $('sound').setAttribute('aria-label', soundOn ? 'Ljud på' : 'Ljud av');
}

// ---- recorded speech: ljud/<id>.mp3. No browser speech; without sound the text is shown and the
// app waits a moment instead. say() resolves when the line has finished. ----
let playing = null;
let lastLine = null;
function say(id, text) {
  lastLine = { id, text };
  $('say-text').textContent = text || '';
  if (playing) { playing.pause(); playing = null; }
  if (!soundOn || !id) return wait(Math.min(2600, 900 + (text || '').length * 25));
  return new Promise((resolve) => {
    const a = new Audio(`ljud/${id}.mp3`);
    playing = a;
    let doneOnce = false;
    const done = () => { if (doneOnce) return; doneOnce = true; if (playing === a) playing = null; resolve(); };
    a.addEventListener('ended', done);
    a.addEventListener('error', done);
    a.addEventListener('pause', () => setTimeout(done, 50));
    setTimeout(done, 12000);
    a.play().catch(done);
  });
}

// ---- Kotten, beside the play ----
function mood(m) { $('buddy-img').src = `kotten/${m}.svg`; }

// ---- rounds ----
let round = null; // { activity, tasks, i, firstTry, token }
const img = (name, alt = '', cls = '') => el('img', cls, { src: `bilder/${name}.svg`, alt, draggable: false });

function pips(total, done) {
  const p = $('pips');
  p.replaceChildren(...Array.from({ length: total }, (_, i) => el('span', i < done ? 'pip full' : 'pip')));
  p.setAttribute('aria-valuemax', String(total));
  p.setAttribute('aria-valuenow', String(done));
}

function startActivity(id) {
  const activity = ACTIVITIES.find((a) => a.id === id);
  const tasks = id === 'dela' ? DELA : id === 'over' ? restRound() : id === 'tur' ? turRound() : shuffle(SCENARIOS);
  round = { activity, tasks, i: 0, firstTry: 0, token: {} };
  report('round_start');
  report('level', activity.level);
  show('play');
  runTask();
}

function runTask() {
  const { activity, tasks, i } = round;
  pips(tasks.length, i);
  $('next').hidden = true;
  $('buddy').classList.remove('ask');
  $('buddy').disabled = true;
  mood('vantar');
  const stage = $('stage');
  stage.replaceChildren();
  stage.className = `stage stage-${activity.id}`;
  const task = tasks[i];
  round.token = {}; // a new task: older timers see that they are stale
  round.tries = 0;
  if (activity.id === 'dela' || activity.id === 'over') shareTask(task, activity.id === 'over');
  else if (activity.id === 'tur') turnTask(task);
  else kindTask(task);
}

async function taskDone(firstTry) {
  const token = round.token;
  if (firstTry) round.firstTry += 1;
  round.i += 1;
  pips(round.tasks.length, round.i);
  await wait(500);
  if (token !== round.token) return;
  if (round.i >= round.tasks.length) finish();
  else runTask();
}

function finish() {
  report('round_done', Math.round((round.firstTry / round.tasks.length) * 100));
  const reward = $('reward');
  reward.replaceChildren();
  ['⭐', '🍎', '✨', '🌟', '🎈', '⭐', '🍎', '✨'].forEach((s, i, all) => {
    const span = el('span', '', { textContent: s });
    const angle = (i / all.length) * Math.PI * 2;
    span.style.setProperty('--dx', `${Math.cos(angle) * 4}em`);
    span.style.setProperty('--dy', `${Math.sin(angle) * 3.2}em`);
    reward.append(span);
  });
  show('done');
  sounds.done();
  setTimeout(() => say('hurra', 'Hurra! Du klarade allt. Vill du spela en gång till?'), 500);
}

function wiggle(node) { node.classList.remove('wiggle'); void node.offsetWidth; node.classList.add('wiggle'); }

// =========================================================================================
// Dela lika / Ett blir över: drag (or tap) apples from the basket to the friends' plates
// =========================================================================================
function shareTask(task, rest) {
  const stage = $('stage');
  const friends = shuffle(FRIENDS).slice(0, task.friends);
  const state = { basket: task.apples, plates: friends.map(() => 0), checking: false, selected: false, over: false };
  const basket = el('div', 'basket', { role: 'group', ariaLabel: 'Korgen med äpplen' });
  const basketApples = el('div', 'basket-apples');
  basket.append(basketApples);
  const row = el('div', `friends friends-${friends.length}`);
  const plates = friends.map((f, i) => {
    const card = el('button', 'friend', { type: 'button', ariaLabel: `${f.alt}. Ge ett äpple.` });
    card.dataset.i = i;
    const plate = el('div', 'plate');
    card.append(img(f.id, '', 'friend-img'), plate);
    card.addEventListener('click', (e) => {
      if (e.target.closest('.apple')) return;
      if (state.basket > 0 && !state.over && !state.locked) move('basket', i);
    });
    row.append(card);
    return { card, plate };
  });
  stage.append(basket, row);
  $('task-text').textContent = task.text;

  function render() {
    if (state.dragging) { state.needRender = true; return; } // never pull an apple from under a finger
    state.needRender = false;
    basketApples.replaceChildren();
    for (let k = 0; k < state.basket; k++) basketApples.append(apple('basket', k === 0 && state.selected));
    plates.forEach(({ plate, card }, i) => {
      plate.replaceChildren();
      for (let k = 0; k < state.plates[i]; k++) plate.append(apple(i));
      card.setAttribute('aria-label', `${friends[i].alt}. Har ${state.plates[i]} äpplen.`);
    });
    $('buddy').disabled = !ready() || state.over;
    $('buddy').classList.toggle('ask', ready() && !state.over && round.tries > 0);
  }

  function apple(from, selected = false) {
    const a = img('apple', 'Äpple', `apple${selected ? ' selected' : ''}`);
    a.dataset.from = from;
    dragApple(a, from);
    return a;
  }

  function move(from, to) {
    if (from === to || state.locked || state.over) { render(); return; }
    if (from === 'basket') { if (!state.basket) return; state.basket -= 1; } else { if (!state.plates[from]) return; state.plates[from] -= 1; }
    if (to === 'basket') state.basket += 1; else state.plates[to] += 1;
    state.selected = false;
    sounds.pop();
    render();
    const target = to === 'basket' ? basketApples.lastElementChild : plates[to].plate.lastElementChild;
    target?.classList.add('pop');
    afterMove();
  }

  // Ready to check: the basket is empty – or, with one apple left over, everyone has the same.
  // The first time Kotten checks by itself; after that the child asks Kotten (the button) – and an
  // equal share is always seen at once.
  const equalNow = () => state.plates.every((n) => n === state.plates[0]);
  const ready = () => state.basket === 0 || (rest && state.basket === 1 && equalNow());
  function afterMove() {
    if (!ready() || state.over) return;
    if (equalNow() || round.tries === 0) check();
  }

  async function check() {
    if (state.checking) return;
    state.checking = true;
    const token = round.token;
    mood('granskar');
    await wait(400);
    if (token !== round.token) return;
    const equal = state.plates.every((n) => n === state.plates[0]);
    if (equal && state.basket === 0) {
      state.locked = true;
      mood('godkand'); sounds.right();
      plates.forEach(({ card }) => card.classList.add('ok'));
      await say(LIKA[state.plates[0]], `Har alla lika många? ${LIKA_TEXT[state.plates[0]]}`);
      if (token !== round.token) return;
      return taskDone(round.tries === 0);
    }
    if (equal && rest && state.basket === 1) {
      state.over = true; mood('godkand'); sounds.right();
      plates.forEach(({ card }) => card.classList.add('ok'));
      render();
      const choices = leftoverChoices();
      await say('over', 'Har alla lika många? Ja! Men ett äpple blev över. Vad gör vi med det?');
      choices.classList.add('ready');
      state.checking = false;
      return;
    }
    // not equal yet
    round.tries += 1;
    report('hint');
    mood('forsok'); sounds.soft();
    const most = Math.max(...state.plates);
    plates.forEach(({ card }, i) => { if (state.plates[i] === most) wiggle(card); });
    await say('inte-lika', 'Har alla lika många? Nej, inte än. Flytta ett äpple.');
    if (token !== round.token) return;
    if (round.tries >= 2 && !equalNow()) {
      // Kotten shows the answer: an even share
      state.locked = true;
      const each = Math.floor(task.apples / friends.length);
      state.plates = friends.map(() => each);
      state.basket = task.apples - each * friends.length;
      render();
      plates.forEach(({ plate, card }) => { card.classList.add('ok'); [...plate.children].forEach((x) => x.classList.add('pop')); });
      mood('gillar');
      await say('visar', 'Titta, jag hjälper dig. Nu har alla lika många.');
      if (token !== round.token) return;
      state.checking = false;
      if (rest) return check();
      return taskDone(false);
    }
    mood('vantar');
    state.checking = false;
    render();
    // the child may have shared them out while Kotten was talking
    if (ready() && equalNow()) check();
  }
  round.check = check;

  function leftoverChoices() {
    const wrap = el('div', 'leftover');
    const half = el('button', 'choice', { type: 'button', ariaLabel: 'Dela äpplet på mitten' });
    half.append(img('halves', ''));
    const save = el('button', 'choice', { type: 'button', ariaLabel: 'Spara äpplet till sen' });
    save.append(img('jar', ''));
    wrap.append(half, save);
    basket.after(wrap);
    const choose = async (how) => {
      half.disabled = save.disabled = true;
      const token = round.token;
      sounds.right(); mood('gillar');
      state.basket = 0; render();
      if (how === 'half') {
        half.classList.add('chosen');
        plates.forEach(({ plate }) => plate.append(img('half', 'Ett halvt äpple', 'apple half pop')));
        await say('mitten', 'Bra idé! Vi delar äpplet på mitten. Nu får båda en halva.');
      } else {
        save.classList.add('chosen');
        await say('spara', 'Bra idé! Vi sparar äpplet till sen.');
      }
      if (token !== round.token) return;
      taskDone(round.tries === 0);
    };
    half.addEventListener('click', () => choose('half'));
    save.addEventListener('click', () => choose('save'));
    return wrap;
  }

  // drag with a finger or a mouse (pointer events); a tap works too
  function dragApple(a, from) {
    a.addEventListener('pointerdown', (e) => {
      if (state.over || state.locked) return;
      e.preventDefault();
      e.stopPropagation();
      const start = { x: e.clientX, y: e.clientY };
      let moved = false;
      try { a.setPointerCapture(e.pointerId); } catch { /* old browser */ }
      const onMove = (ev) => {
        const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
        if (!moved && Math.hypot(dx, dy) > 8) { moved = true; state.dragging = true; a.classList.add('dragging'); }
        if (moved) a.style.transform = `translate(${dx}px, ${dy}px) scale(1.15)`;
        if (moved) highlight(ev.clientX, ev.clientY);
      };
      const onUp = (ev) => {
        a.removeEventListener('pointermove', onMove);
        a.removeEventListener('pointerup', onUp);
        a.removeEventListener('pointercancel', onUp);
        highlight(-1, -1);
        state.dragging = false;
        if (!moved) {
          // a tap: an apple on a plate goes back to the basket; an apple in the basket is marked, and the
          // friend the child taps next gets it (a tap on a friend always gives one from the basket)
          if (from === 'basket') { state.selected = !state.selected; render(); }
          else move(from, 'basket');
          return;
        }
        const to = dropAt(ev.clientX, ev.clientY);
        a.style.transform = '';
        a.classList.remove('dragging');
        if (to === null || to === from) { render(); return; }
        move(from, to);
      };
      a.addEventListener('pointermove', onMove);
      a.addEventListener('pointerup', onUp);
      a.addEventListener('pointercancel', onUp);
    });
  }
  const inside = (r, x, y, pad = 12) => x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad;
  function dropAt(x, y) {
    for (const { card } of plates) if (inside(card.getBoundingClientRect(), x, y)) return Number(card.dataset.i);
    if (inside(basket.getBoundingClientRect(), x, y)) return 'basket';
    return null;
  }
  function highlight(x, y) {
    plates.forEach(({ card }) => card.classList.toggle('over', inside(card.getBoundingClientRect(), x, y)));
  }

  render();
  // with a chosen basket apple, a tap on a friend gives it (the card's click does that)
  say(task.say, task.text);
}

// =========================================================================================
// Vems tur? – who has not swung yet / who comes next in the row
// =========================================================================================
function turnTask(task) {
  const stage = $('stage');
  $('task-text').textContent = task.text;
  const swing = el('div', 'swing');
  swing.append(img('gunga', 'En gunga', 'swing-img'));
  const seat = el('div', 'swing-seat');
  swing.append(seat);
  stage.append(swing);
  let buttons;
  if (task.kind === 'bock') {
    const row = el('div', `friends friends-${task.friends.length}`);
    buttons = task.friends.map((f, i) => {
      const b = el('button', 'friend turn', { type: 'button' });
      const had = i !== task.answer;
      b.append(img(f.id, '', 'friend-img'));
      if (had) { b.classList.add('had'); b.append(el('span', 'check', { textContent: '✓', ariaHidden: 'true' })); }
      b.setAttribute('aria-label', `${f.alt}${had ? ', har gungat' : ''}`);
      row.append(b);
      return b;
    });
    stage.append(row);
  } else {
    const seq = el('div', 'seq', { ariaLabel: 'Raden: så här har de turats om' });
    task.seq.forEach((f, k) => {
      if (k) seq.append(el('span', 'arrow', { textContent: '→', ariaHidden: 'true' }));
      const box = el('div', 'seq-box');
      box.append(img(f.id, f.alt));
      seq.append(box);
    });
    seq.append(el('span', 'arrow', { textContent: '→', ariaHidden: 'true' }));
    seq.append(el('div', 'seq-box seq-q', { textContent: '?', ariaLabel: 'Vem nu?' }));
    stage.append(seq);
    const row = el('div', `friends friends-${task.friends.length} pick`);
    buttons = task.friends.map((f) => {
      const b = el('button', 'friend turn', { type: 'button', ariaLabel: f.alt });
      b.append(img(f.id, '', 'friend-img'));
      row.append(b);
      return b;
    });
    stage.append(row);
  }
  let tries = 0;
  let busy = false;
  buttons.forEach((b, i) => b.addEventListener('click', async () => {
    if (busy || b.disabled) return;
    const token = round.token;
    if (i === task.answer) {
      busy = true;
      b.classList.add('right'); b.append(el('span', 'mark', { textContent: '★', ariaHidden: 'true' }));
      buttons.forEach((x) => { x.disabled = true; });
      seat.replaceChildren(img(task.friends[i].id, '', 'on-swing'));
      const q = stage.querySelector('.seq-q');
      if (q) { q.textContent = ''; q.classList.remove('seq-q'); q.append(img(task.friends[i].id, task.friends[i].alt)); }
      mood('godkand'); sounds.right();
      const p = pick(PRAISE);
      await say(p, PRAISE_TEXT[p]);
      if (token === round.token) taskDone(tries === 0);
      return;
    }
    tries += 1;
    report('hint');
    wiggle(b); sounds.soft(); mood('forsok');
    if (tries < 2) { busy = true; await say(task.hint, task.hintText); busy = false; mood('vantar'); return; }
    // Kotten shows whose turn it is
    busy = true;
    buttons[task.answer].classList.add('show');
    await say('t-visar', 'Titta, det är den här kompisens tur nu.');
    busy = false;
    if (token !== round.token) return;
    buttons[task.answer].click();
  }));
  say(task.say, task.text);
}

// =========================================================================================
// Snälla val – a situation and three pictures; two are kind ways
// =========================================================================================
function kindTask(sc) {
  const stage = $('stage');
  $('task-text').textContent = sc.text;
  stage.append(img(`${sc.id}-scen`, sc.scene, 'scene'));
  const row = el('div', 'options');
  let tries = 0;
  let busy = false;
  const buttons = shuffle(sc.options).map((o) => {
    const b = el('button', 'option', { type: 'button', ariaLabel: o.alt });
    b.dataset.kind = o.kind ? 'yes' : 'no';
    b.append(img(o.pic, ''));
    b.addEventListener('click', async () => {
      if (busy || b.disabled) return;
      const token = round.token;
      if (o.kind) {
        busy = true;
        b.classList.add('right'); b.append(el('span', 'mark', { textContent: '♥', ariaHidden: 'true' }));
        buttons.forEach((x) => { x.disabled = true; });
        mood('gillar'); sounds.right();
        await say(o.say, `${o.text}`);
        if (token !== round.token) return;
        $('task-text').textContent = `Prata om det: ${sc.talk}`;
        $('next').hidden = false;
        $('next').classList.add('ready');
        $('next').onclick = () => { $('next').onclick = null; taskDone(tries === 0); };
        return;
      }
      tries += 1;
      report('hint');
      b.disabled = true; b.classList.add('not');
      b.append(el('span', 'mark', { textContent: '?', ariaHidden: 'true' }));
      wiggle(b); sounds.soft(); mood('forsok');
      busy = true;
      await say('inte-snall', 'Hmm. Hur känns det för kompisen då? Prova en annan bild.');
      busy = false;
      if (token === round.token) mood('vantar');
    });
    row.append(b);
    return b;
  });
  stage.append(row);
  say(sc.say, sc.text);
}

// ---- the start screen ----
for (const a of ACTIVITIES) {
  const b = el('button', 'tile', { type: 'button', ariaLabel: a.label });
  b.dataset.activity = a.id;
  b.append(img(a.picture, ''), el('span', 'tile-label adult-text', { textContent: a.label }));
  b.addEventListener('click', () => { sounds.pop(); startActivity(a.id); });
  $('tiles').append(b);
}

// ---- wiring ----
paintSound();
$('hello').addEventListener('click', () => say('hej', 'Hej! Jag är Kotten. Vad vill du göra? Tryck på en bild.'));
$('again').addEventListener('click', () => startActivity(round.activity.id));
const home = () => {
  if (playing) { playing.pause(); playing = null; }
  if (round) round.token = {};
  show('start');
};
$('back').addEventListener('click', home);
$('home').addEventListener('click', home);
$('speak').addEventListener('click', () => { if (lastLine) say(lastLine.id, lastLine.text); });
$('buddy').addEventListener('click', () => { round?.check?.(); });
$('sound').addEventListener('click', () => {
  soundOn = !soundOn;
  store.write({ sound: soundOn });
  if (!soundOn && playing) { playing.pause(); playing = null; }
  if (!soundOn) report('sound_off');
  paintSound();
});
