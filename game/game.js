// game.js — Vowel Thief: game state and rules.
//
// A run is 8 sayings: 3 short, 3 medium, 2 long. In each saying every vowel is a
// hidden glowing slot; consonants are shown for free. One slot glows at a time.
// A correct letter fills it and builds the combo streak (multiplier x1..x5);
// a wrong letter costs a lantern (3 per saying) and resets the streak.
// Sayings 4 and 7 are ransom sayings: one consonant is hidden too, as a "?" slot
// that can be any letter. Solve a saying for letter points + combo bonus + time
// bonus + a clean-solve bonus; lose all 3 lanterns and the thief slips away.

import { TIERS } from './phrases.js';
import { sound } from './sound.js';

const VOWELS = new Set(['A', 'E', 'I', 'O', 'U']);
const RUN_LENGTH = 8;
const RANSOM_SAYINGS = new Set([3, 6]); // 0-based: sayings 4 and 7

// Small seeded RNG (mulberry32) so a run can be reproduced with ?seed=N.
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
const rng = mulberry32(Number.isFinite(seedParam) && seedParam > 0 ? seedParam : (Date.now() % 2147483646) + 1);

function shuffled(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Debug handle for tooling/screenshots: always mirrors the live state.
const VT = {
  screen: 'start', phrase: '', expected: null, score: 0,
  saying: 0, lanterns: 3, streak: 0, mult: 1, solved: 0,
};
window.VOWEL_THIEF = VT;

// ---------- DOM scaffolding (round/end screens and chrome built here) ----------

const startEl = document.getElementById('start');
const bestEl = document.createElement('p');
bestEl.id = 'best';
startEl.appendChild(bestEl);

const roundEl = document.createElement('section');
roundEl.id = 'round';
roundEl.hidden = true;
roundEl.innerHTML = `
  <div class="hud">
    <span><span class="lab">CASE FILE</span><span class="val" id="counter">Saying 1 of 8</span></span>
    <span><span class="lab">SCORE</span><span class="val" id="scoreVal">0</span></span>
    <span><span class="lab">COMBO</span><span class="val" id="comboVal">x1</span></span>
    <span><span class="lab">LANTERNS</span><span class="lanterns" id="lanterns"></span></span>
    <span><span class="lab">TIME</span><span class="val" id="timerVal">0:00</span></span>
  </div>
  <div class="card">
    <div class="filetab">Case file &middot; restore the saying</div>
    <div id="hint"></div>
    <div id="ransomChip" class="chip" hidden>RANSOM! One consonant is held hostage &mdash; the ? slot can be ANY letter.</div>
    <div id="tiles"></div>
  </div>
  <div id="banner" hidden></div>
  <div id="keys"></div>`;
document.body.appendChild(roundEl);

const endEl = document.createElement('section');
endEl.id = 'end';
endEl.hidden = true;
document.body.appendChild(endEl);

const muteBtn = document.createElement('button');
muteBtn.id = 'mute';
muteBtn.textContent = '\u266A';
muteBtn.title = 'Toggle sound';
muteBtn.addEventListener('click', () => {
  muteBtn.classList.toggle('off', sound.toggleMute());
});
document.body.appendChild(muteBtn);

const LANTERN_SVG = `<svg class="lantern" viewBox="0 0 26 32" aria-hidden="true"><path d="M13 1v4" stroke="#f6b73c" stroke-width="2.2"/><rect x="5" y="5" width="16" height="20" rx="7" fill="#f6b73c"/><rect x="8.5" y="8.5" width="9" height="13" rx="4.5" fill="#ffe9a8"/><path d="M9 28h8" stroke="#f6b73c" stroke-width="2.4"/></svg>`;

// ---------- best score (localStorage, guarded) ----------

function loadBest() {
  try {
    return Number(localStorage.getItem('vowelThiefBest')) || 0;
  } catch {
    return 0;
  }
}
function saveBest(v) {
  try {
    localStorage.setItem('vowelThiefBest', String(v));
  } catch {
    /* private mode: best score lives in memory only */
  }
}
let best = loadBest();
function showBest() {
  bestEl.textContent = best > 0 ? `Best score so far: ${best}` : '';
}
showBest();

// ---------- run state ----------

let order = [];       // the 8 phrases of this run
let sayingIdx = 0;    // 0-based
let slots = [];       // per-letter slots of the current saying
let current = -1;     // index into slots of the glowing slot
let lanterns = 3;
let streak = 0;       // run-wide combo streak (reset by a wrong letter)
let maxStreak = 0;
let score = 0;
let solvedCount = 0;
let letterPoints = 0; // points earned inside the current saying
let sayingStreak = 0; // correct-in-a-row inside the current saying
let bestSayingStreak = 0;
let sayingStart = 0;
let timerId = null;

const mult = () => Math.min(5, 1 + Math.floor(streak / 3));

function buildOrder() {
  return [
    ...shuffled(TIERS[0]).slice(0, 3),
    ...shuffled(TIERS[1]).slice(0, 3),
    ...shuffled(TIERS[2]).slice(0, 2),
  ].slice(0, RUN_LENGTH);
}

function buildSlots(phrase, ransom) {
  const out = [];
  for (const ch of phrase.text) {
    if (ch === ' ') { out.push({ ch, kind: 'space' }); continue; }
    if (VOWELS.has(ch)) out.push({ ch, kind: 'vowel', filled: false });
    else out.push({ ch, kind: 'shown', filled: true });
  }
  if (ransom) {
    const consonants = out.map((s, i) => (s.kind === 'shown' ? i : -1)).filter((i) => i >= 0);
    if (consonants.length > 0) {
      const pick = consonants[Math.floor(rng() * consonants.length)];
      out[pick].kind = 'ransom';
      out[pick].filled = false;
    }
  }
  return out;
}

// ---------- rendering ----------

const $ = (id) => roundEl.querySelector('#' + id);

function renderLanterns() {
  $('lanterns').innerHTML = [0, 1, 2]
    .map((i) => `<span class="lantern ${i < lanterns ? '' : 'out'}">${LANTERN_SVG}</span>`)
    .join('');
}

function renderTiles() {
  const wrap = $('tiles');
  wrap.innerHTML = '';
  let word = null;
  for (const s of slots) {
    if (s.kind === 'space') { word = null; continue; }
    if (!word) {
      word = document.createElement('span');
      word.className = 'word';
      wrap.appendChild(word);
    }
    const t = document.createElement('span');
    t.className = 'tile';
    if (s.kind === 'shown') t.textContent = s.ch;
    else if (s.filled) { t.classList.add('filled'); t.textContent = s.ch; }
    else {
      t.classList.add('slot');
      if (s.kind === 'ransom') { t.classList.add('ransom'); t.textContent = '?'; }
    }
    s.el = t;
    word.appendChild(t);
  }
  markCurrent();
}

function markCurrent() {
  for (const s of slots) if (s.el) s.el.classList.remove('now');
  if (current >= 0 && slots[current] && slots[current].el) slots[current].el.classList.add('now');
  VT.expected = current >= 0 ? slots[current].ch : null;
}

function renderHud() {
  $('counter').textContent = `Saying ${sayingIdx + 1} of ${RUN_LENGTH}`;
  $('scoreVal').textContent = String(score);
  $('comboVal').textContent = `x${mult()}${streak > 1 ? ` (${streak} streak)` : ''}`;
  renderLanterns();
  VT.score = score; VT.saying = sayingIdx + 1; VT.lanterns = lanterns;
  VT.streak = streak; VT.mult = mult(); VT.solved = solvedCount;
}

function fmtTime(ms) {
  const s = Math.floor(ms / 1000);
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function startTimer() {
  stopTimer();
  sayingStart = performance.now();
  $('timerVal').textContent = '0:00';
  timerId = setInterval(() => { $('timerVal').textContent = fmtTime(performance.now() - sayingStart); }, 200);
}
function stopTimer() {
  if (timerId !== null) { clearInterval(timerId); timerId = null; }
}

// ---------- round flow ----------

function setupSaying() {
  const phrase = order[sayingIdx];
  const ransom = RANSOM_SAYINGS.has(sayingIdx);
  slots = buildSlots(phrase, ransom);
  current = slots.findIndex((s) => !s.filled && s.kind !== 'space');
  lanterns = 3;
  letterPoints = 0;
  sayingStreak = 0;
  bestSayingStreak = 0;
  VT.phrase = phrase.text;
  VT.screen = 'round';
  $('hint').textContent = phrase.hint;
  $('ransomChip').hidden = !ransom;
  $('banner').hidden = true;
  renderTiles();
  renderHud();
  startTimer();
}

function startRun() {
  order = buildOrder();
  sayingIdx = 0;
  streak = 0;
  maxStreak = 0;
  score = 0;
  solvedCount = 0;
  startEl.hidden = true;
  endEl.hidden = true;
  roundEl.hidden = false;
  setupSaying();
}

function hiddenCount() {
  return slots.filter((s) => s.kind === 'vowel' || s.kind === 'ransom').length;
}

function solveSaying() {
  stopTimer();
  const elapsed = (performance.now() - sayingStart) / 1000;
  const comboBonus = bestSayingStreak * 5;
  const par = hiddenCount() * 6;
  const timeBonus = Math.max(0, Math.round(par - elapsed)) * 2;
  const cleanBonus = lanterns === 3 ? 50 : 0;
  const total = letterPoints + comboBonus + timeBonus + cleanBonus;
  score += total;
  solvedCount++;
  sound.solved();
  VT.screen = 'banner';
  const b = $('banner');
  b.className = '';
  b.innerHTML = `
    <h2>SAYING RESTORED!</h2>
    <p class="restored">&ldquo;${order[sayingIdx].text}&rdquo;</p>
    <table>
      <tr><td>Letters</td><td class="n">+${letterPoints}</td></tr>
      <tr><td>Combo bonus</td><td class="n">+${comboBonus}</td></tr>
      <tr><td>Time bonus</td><td class="n">+${timeBonus}</td></tr>
      <tr><td>Clean case (no lantern lost)</td><td class="n">+${cleanBonus}</td></tr>
      <tr class="total"><td>Saying total</td><td class="n">+${total}</td></tr>
    </table>
    <button class="bigbtn" id="nextBtn">${sayingIdx + 1 >= RUN_LENGTH ? 'SEE THE VERDICT' : 'NEXT SAYING'}</button>`;
  b.hidden = false;
  b.querySelector('#nextBtn').addEventListener('click', nextSaying);
  renderHud();
}

function failSaying() {
  stopTimer();
  for (const s of slots) {
    if (!s.filled && s.kind !== 'space') {
      s.filled = true;
      if (s.el) { s.el.textContent = s.ch; s.el.classList.add('revealed'); s.el.classList.remove('slot', 'now'); }
    }
  }
  current = -1;
  VT.expected = null;
  score += letterPoints;
  sound.escaped();
  VT.screen = 'banner';
  const b = $('banner');
  b.className = 'fail';
  b.innerHTML = `
    <h2>The thief slips away&hellip;</h2>
    <p class="restored">The saying was: &ldquo;${order[sayingIdx].text}&rdquo;</p>
    <table>
      <tr><td>Letters recovered before the escape</td><td class="n">+${letterPoints}</td></tr>
    </table>
    <button class="bigbtn" id="nextBtn">${sayingIdx + 1 >= RUN_LENGTH ? 'SEE THE VERDICT' : 'NEXT SAYING'}</button>`;
  b.hidden = false;
  b.querySelector('#nextBtn').addEventListener('click', nextSaying);
  renderHud();
}

function nextSaying() {
  sayingIdx++;
  if (sayingIdx >= RUN_LENGTH) endRun();
  else setupSaying();
}

function rankFor(s) {
  if (s >= 1800) return 'Master Detective';
  if (s >= 1100) return 'Vowel Vigilante';
  if (s >= 500) return 'Sharp-Eyed Sleuth';
  return 'Rookie Sleuth';
}

function endRun() {
  stopTimer();
  roundEl.hidden = true;
  if (score > best) { best = score; saveBest(best); }
  showBest();
  VT.screen = 'end';
  VT.expected = null;
  sound.fanfare();
  endEl.innerHTML = `
    <h1>CASE CLOSED</h1>
    <p class="rank">${rankFor(score)}</p>
    <p class="stats">
      Final score: <b>${score}</b><br>
      Sayings restored: <b>${solvedCount} / ${RUN_LENGTH}</b><br>
      Best combo streak: <b>${maxStreak}</b><br>
      Best score ever: <b>${best}</b>
    </p>
    <button class="bigbtn" id="againBtn">PLAY AGAIN</button>`;
  endEl.hidden = false;
  endEl.querySelector('#againBtn').addEventListener('click', startRun);
}

// ---------- input ----------

function guess(letter) {
  if (VT.screen !== 'round' || current < 0) return;
  const slot = slots[current];
  if (!slot || slot.filled) return;
  if (letter === slot.ch) {
    slot.filled = true;
    streak++;
    sayingStreak++;
    bestSayingStreak = Math.max(bestSayingStreak, sayingStreak);
    maxStreak = Math.max(maxStreak, streak);
    letterPoints += 10 * mult();
    if (slot.el) {
      slot.el.textContent = slot.ch;
      slot.el.classList.remove('slot', 'ransom', 'now');
      slot.el.classList.add('filled');
    }
    sound.correct(streak);
    current = slots.findIndex((s) => !s.filled && s.kind !== 'space');
    if (current === -1) { renderHud(); solveSaying(); return; }
    markCurrent();
  } else {
    sound.wrong();
    if (slot.el) {
      slot.el.classList.add('shake');
      setTimeout(() => slot.el && slot.el.classList.remove('shake'), 380);
    }
    lanterns--;
    streak = 0;
    sayingStreak = 0;
    if (lanterns <= 0) { renderHud(); failSaying(); return; }
  }
  renderHud();
}

function buildKeyboard() {
  const keys = $('keys');
  keys.innerHTML = '';
  for (const rowStr of ['QWERTYUIOP', 'ASDFGHJKL', 'ZXCVBNM']) {
    const row = document.createElement('div');
    row.className = 'krow';
    for (const ch of rowStr) {
      const b = document.createElement('button');
      b.className = 'key' + (VOWELS.has(ch) ? ' vowel' : '');
      b.textContent = ch;
      b.addEventListener('click', () => { sound.tap(); guess(ch); });
      row.appendChild(b);
    }
    keys.appendChild(row);
  }
}
buildKeyboard();

document.addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  if (VT.screen === 'round' && /^[a-zA-Z]$/.test(e.key)) guess(e.key.toUpperCase());
  else if (e.key === 'Enter') {
    if (VT.screen === 'start') startRun();
    else if (VT.screen === 'banner') nextSaying();
    else if (VT.screen === 'end') startRun();
  }
});

document.getElementById('go').addEventListener('click', startRun);
