/* ===========================
   TYPING SPEED TEST — script.js
=========================== */

// ── PASSAGES ──────────────────────────────────────────────────────────────────
const passages = {
  easy: [
    "The sun rises in the east and sets in the west. Every morning brings a new chance to start fresh. Birds sing in the trees and children play in the park. Life is full of simple joys if you take the time to notice them.",
    "Cooking at home can be fun and rewarding. You can try new recipes and experiment with different ingredients. Fresh vegetables and herbs make every dish taste better. Share your meals with family and friends for a truly enjoyable experience.",
    "Reading books is a wonderful habit that enriches the mind. Whether you prefer fiction or non-fiction, there is always something new to discover. Libraries offer thousands of titles for free. Make time each day to read and grow your knowledge."
  ],
  medium: [
    "Technology has transformed the way we communicate, work, and entertain ourselves. Smartphones connect billions of people across the globe in an instant. Social media platforms have reshaped how we share information and form communities. However, these advances also bring challenges around privacy and misinformation.",
    "Climate change poses one of the greatest challenges of our time. Rising temperatures are melting polar ice caps, causing sea levels to rise and threatening coastal communities. Renewable energy sources such as solar and wind power offer promising solutions, but a global commitment to reducing carbon emissions is urgently needed.",
    "The history of aviation is a story of human ingenuity and perseverance. From the Wright Brothers' first powered flight in 1903 to the supersonic jets of today, each breakthrough has redefined what is possible. Space exploration has extended that frontier even further, inspiring generations of scientists and engineers."
  ],
  hard: [
    "The archaeological expedition unearthed artifacts that complicated prevailing theories about Bronze Age trade networks. Obsidian from Anatolia, lapis lazuli from Afghanistan, and amber from the Baltic—all discovered in a single Mycenaean tomb—suggested commercial connections far more extensive than previously hypothesized. \"We've underestimated ancient peoples' navigational capabilities and their appetite for luxury goods,\" the lead researcher observed. \"Globalization isn't as modern as we assume.\"",
    "Quantum entanglement—Einstein's \"spooky action at a distance\"—remains one of the most counterintuitive phenomena in modern physics. When two particles become entangled, measuring one instantaneously determines the state of the other, regardless of the distance separating them. This non-locality challenges classical notions of causality, yet has been confirmed experimentally with extraordinary precision, opening pathways to quantum cryptography and computing.",
    "The proliferation of large language models has ignited fierce debate among linguists, cognitive scientists, and philosophers of mind. Critics contend that statistical pattern-matching, however sophisticated, cannot constitute genuine understanding. Proponents counter that human cognition is itself a form of extraordinarily complex pattern recognition. The distinction between simulation and instantiation of intelligence may ultimately prove as philosophically intractable as the hard problem of consciousness."
  ]
};

// ── STATE ──────────────────────────────────────────────────────────────────────
let state = {
  difficulty: 'hard',
  mode: 'timed',
  text: '',
  started: false,
  finished: false,
  timerInterval: null,
  timeLeft: 60,
  totalTime: 60,
  charIndex: 0,
  correctChars: 0,
  incorrectChars: 0,
  totalTyped: 0,
  personalBest: parseInt(localStorage.getItem('typingPB') || '0', 10),
  isFirstTest: localStorage.getItem('typingPB') === null
};

// ── DOM REFS ──────────────────────────────────────────────────────────────────
const $id = id => document.getElementById(id);

const testScreen     = $id('test-screen');
const resultsScreen  = $id('results-screen');
const textDisplay    = $id('text-display');
const startOverlay   = $id('start-overlay');
const startBtn       = $id('start-btn');
const hiddenInput    = $id('hidden-input');
const wpmDisplay     = $id('wpm-display');
const accuracyDisplay= $id('accuracy-display');
const timeDisplay    = $id('time-display');
const pbDisplay      = $id('personal-best-display');
const restartBar     = $id('restart-bar');
const restartBtn     = $id('restart-btn');
const goAgainBtn     = $id('go-again-btn');
const typingArea     = $id('typing-area');
const confettiContainer = $id('confetti-container');

// Difficulty buttons (desktop)
const difficultyBtns = document.querySelectorAll('#difficulty-group .toggle-btn');
const modeBtns       = document.querySelectorAll('#mode-group .toggle-btn');

// Mobile dropdowns
const difficultyDropdownBtn  = $id('difficulty-btn');
const difficultyMenu         = $id('difficulty-menu');
const modeDropdownBtn        = $id('mode-btn');
const modeMenu               = $id('mode-menu');

// ── INIT ───────────────────────────────────────────────────────────────────────
function init() {
  updatePBDisplay();
  loadNewText();
  renderText();
  showStartOverlay();
  updateStatBar();
}

// ── TEXT LOADING ───────────────────────────────────────────────────────────────
function loadNewText() {
  const pool = passages[state.difficulty];
  state.text = pool[Math.floor(Math.random() * pool.length)];
  state.charIndex = 0;
  state.correctChars = 0;
  state.incorrectChars = 0;
  state.totalTyped = 0;
  state.timeLeft = 60;
  state.totalTime = 60;
  state.started = false;
  state.finished = false;
}

// ── RENDER TEXT ────────────────────────────────────────────────────────────────
function renderText() {
  textDisplay.innerHTML = '';
  [...state.text].forEach((ch, i) => {
    const span = document.createElement('span');
    span.classList.add('char');
    span.textContent = ch;
    span.dataset.index = i;
    if (i === state.charIndex && state.started) span.classList.add('cursor');
    textDisplay.appendChild(span);
  });
}

function updateCharDisplay() {
  const chars = textDisplay.querySelectorAll('.char');
  chars.forEach((span, i) => {
    span.className = 'char';
    if (i < state.charIndex) {
      // Determine correct/incorrect by stored history
      if (state.charResults && state.charResults[i] === 'correct') {
        span.classList.add('correct');
      } else if (state.charResults && state.charResults[i] === 'incorrect') {
        span.classList.add('incorrect');
      } else {
        span.classList.add('correct');
      }
    } else if (i === state.charIndex) {
      span.classList.add('cursor');
    }
  });
}

// ── START OVERLAY ──────────────────────────────────────────────────────────────
function showStartOverlay() {
  startOverlay.style.display = 'flex';
  typingArea.classList.add('blurred');
  restartBar.style.display = 'none';
}

function hideStartOverlay() {
  startOverlay.style.display = 'none';
  typingArea.classList.remove('blurred');
}

// ── START TEST ─────────────────────────────────────────────────────────────────
function startTest() {
  if (state.started) return;
  state.started = true;
  state.charResults = [];
  hideStartOverlay();
  restartBar.style.display = 'flex';
  hiddenInput.focus();
  renderText();

  if (state.mode === 'timed') {
    startTimer();
  }
}

// ── TIMER ──────────────────────────────────────────────────────────────────────
function startTimer() {
  clearInterval(state.timerInterval);
  state.timerInterval = setInterval(() => {
    state.timeLeft--;
    updateTimerDisplay();
    if (state.timeLeft <= 0) {
      clearInterval(state.timerInterval);
      endTest();
    }
  }, 1000);
}

function updateTimerDisplay() {
  const m = Math.floor(state.timeLeft / 60);
  const s = state.timeLeft % 60;
  timeDisplay.textContent = `${m}:${s.toString().padStart(2, '0')}`;

  if (state.timeLeft <= 10) {
    timeDisplay.style.color = '#e53935';
  } else {
    timeDisplay.style.color = '#f5c842';
  }
}

// ── KEYPRESS HANDLING ──────────────────────────────────────────────────────────
hiddenInput.addEventListener('input', handleInput);
hiddenInput.addEventListener('keydown', handleKeydown);

function handleInput(e) {
  if (!state.started || state.finished) return;

  const typed = hiddenInput.value;
  if (!typed.length) return;

  const ch = typed[typed.length - 1];
  hiddenInput.value = '';

  const expected = state.text[state.charIndex];
  if (expected === undefined) return;

  state.totalTyped++;
  if (ch === expected) {
    if (!state.charResults) state.charResults = [];
    state.charResults[state.charIndex] = 'correct';
    state.correctChars++;
  } else {
    if (!state.charResults) state.charResults = [];
    state.charResults[state.charIndex] = 'incorrect';
    state.incorrectChars++;
  }

  state.charIndex++;
  updateCharDisplay();
  updateStatBar();

  // Passage mode: end when all chars typed
  if (state.mode === 'passage' && state.charIndex >= state.text.length) {
    clearInterval(state.timerInterval);
    endTest();
  }
}

function handleKeydown(e) {
  // Backspace handling (optional – allow correction)
  if (e.key === 'Backspace' && state.charIndex > 0 && state.started && !state.finished) {
    e.preventDefault();
    state.charIndex--;
    if (state.charResults && state.charResults[state.charIndex] === 'incorrect') {
      state.incorrectChars = Math.max(0, state.incorrectChars - 1);
    } else {
      state.correctChars = Math.max(0, state.correctChars - 1);
    }
    state.totalTyped = Math.max(0, state.totalTyped - 1);
    if (state.charResults) delete state.charResults[state.charIndex];
    updateCharDisplay();
    updateStatBar();
  }
}

// ── STAT BAR ───────────────────────────────────────────────────────────────────
function updateStatBar() {
  const elapsed = state.totalTime - state.timeLeft;
  const minutes = elapsed > 0 ? elapsed / 60 : 0;
  const wpm = minutes > 0 ? Math.round((state.correctChars / 5) / minutes) : 0;
  const accuracy = state.totalTyped > 0
    ? Math.round((state.correctChars / state.totalTyped) * 100)
    : 100;

  wpmDisplay.textContent = wpm;
  accuracyDisplay.textContent = accuracy + '%';

  // Accuracy color
  if (accuracy >= 95) {
    accuracyDisplay.parentElement.querySelector('strong') && 
      (accuracyDisplay.parentElement.querySelector('strong').style.color = '');
  }

  // Time display
  if (!state.started) {
    const m = Math.floor(state.timeLeft / 60);
    const s = state.timeLeft % 60;
    timeDisplay.textContent = `${m}:${s.toString().padStart(2, '0')}`;
  }
}

// ── END TEST ───────────────────────────────────────────────────────────────────
function endTest() {
  state.finished = true;
  hiddenInput.blur();

  const elapsed = state.totalTime - state.timeLeft;
  const minutes = elapsed > 0 ? elapsed / 60 : (state.totalTime / 60);
  const wpm = Math.round((state.correctChars / 5) / (minutes || 1));
  const accuracy = state.totalTyped > 0
    ? Math.round((state.correctChars / state.totalTyped) * 100)
    : 100;

  // Personal best logic
  const isFirstTest = state.isFirstTest || parseInt(localStorage.getItem('typingPB') || '0', 10) === 0;
  const prevBest = parseInt(localStorage.getItem('typingPB') || '0', 10);
  const newBest = wpm > prevBest;

  if (newBest) {
    localStorage.setItem('typingPB', wpm);
    state.personalBest = wpm;
    state.isFirstTest = false;
  }

  updatePBDisplay();
  showResults(wpm, accuracy, isFirstTest, newBest);
}

// ── RESULTS SCREEN ─────────────────────────────────────────────────────────────
function showResults(wpm, accuracy, isFirstTest, newBest) {
  testScreen.style.display = 'none';
  resultsScreen.style.display = 'flex';

  const titleEl    = $id('results-title');
  const subtitleEl = $id('results-subtitle');
  const iconEl     = $id('results-icon');
  const goAgainBtnEl = $id('go-again-btn');

  // Chars display
  const charsHtml = `<span class="green">${state.correctChars}</span>/<span class="red">${state.incorrectChars}</span>`;
  const accClass  = accuracy === 100 ? 'accuracy-perfect' : '';

  // Desktop
  $id('result-wpm').textContent = wpm;
  $id('result-accuracy').textContent = accuracy + '%';
  $id('result-accuracy').className = 'card-value accuracy-value ' + accClass;
  $id('result-chars').innerHTML = charsHtml;

  // Mobile
  $id('result-wpm-m').textContent = wpm;
  $id('result-accuracy-m').textContent = accuracy + '%';
  $id('result-accuracy-m').className = 'card-value accuracy-value ' + accClass;
  $id('result-chars-m').innerHTML = charsHtml;

  if (isFirstTest) {
    // Baseline established
    iconEl.innerHTML = `<div class="check-circle"><div class="check-inner">✓</div></div>`;
    titleEl.textContent = 'Baseline Established!';
    subtitleEl.textContent = "You've set the bar. Now the real challenge begins—time to beat it.";
    goAgainBtnEl.textContent = 'Beat This Score ↺';
    confettiContainer.innerHTML = '';
  } else if (newBest) {
    // New personal best – party
    iconEl.innerHTML = `<div class="party-icon">🎉</div>`;
    titleEl.textContent = 'High Score Smashed!';
    subtitleEl.textContent = "You're getting faster. That was incredible typing.";
    goAgainBtnEl.textContent = 'Beat This Score ↺';
    spawnConfetti();
  } else {
    // Regular complete
    iconEl.innerHTML = `<div class="check-circle"><div class="check-inner">✓</div></div>`;
    titleEl.textContent = 'Test Complete!';
    subtitleEl.textContent = 'Solid run. Keep pushing to beat your high score.';
    goAgainBtnEl.textContent = 'Go Again ↺';
    confettiContainer.innerHTML = '';
  }
}

// ── CONFETTI ───────────────────────────────────────────────────────────────────
function spawnConfetti() {
  confettiContainer.innerHTML = '';
  const colors = ['#e53935','#f5c842','#4caf50','#3b8df1','#ff7043'];
  for (let i = 0; i < 80; i++) {
    const piece = document.createElement('div');
    piece.classList.add('confetti-piece');
    piece.style.left = Math.random() * 100 + '%';
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    piece.style.width = (6 + Math.random() * 8) + 'px';
    piece.style.height = (10 + Math.random() * 10) + 'px';
    piece.style.animationDelay = (Math.random() * 1.5) + 's';
    piece.style.animationDuration = (1.5 + Math.random() * 1.5) + 's';
    confettiContainer.appendChild(piece);
  }
}

// ── RESET / GO AGAIN ───────────────────────────────────────────────────────────
function reset() {
  clearInterval(state.timerInterval);
  state.charResults = [];
  loadNewText();
  renderText();
  updateStatBar();
  updateTimerDisplay();

  resultsScreen.style.display = 'none';
  testScreen.style.display = 'block';
  confettiContainer.innerHTML = '';
  showStartOverlay();
  timeDisplay.style.color = '#f5c842';
  wpmDisplay.textContent = '0';
  accuracyDisplay.textContent = '100%';
}

// ── PB DISPLAY ─────────────────────────────────────────────────────────────────
function updatePBDisplay() {
  pbDisplay.textContent = state.personalBest + ' WPM';
}

// ── CONTROLS (Desktop) ────────────────────────────────────────────────────────
difficultyBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    difficultyBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.difficulty = btn.dataset.value;
    reset();
  });
});

modeBtns.forEach(btn => {
  btn.addEventListener('click', () => {
    modeBtns.forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    state.mode = btn.dataset.value;
    reset();
  });
});

// ── MOBILE DROPDOWNS ──────────────────────────────────────────────────────────
function setupDropdown(triggerBtn, menu, radios, onChange) {
  triggerBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    // close other menus
    document.querySelectorAll('.dropdown-menu.open').forEach(m => {
      if (m !== menu) m.classList.remove('open');
    });
    menu.classList.toggle('open');
  });

  radios.forEach(radio => {
    radio.addEventListener('change', () => {
      if (radio.checked) {
        onChange(radio.value);
        menu.classList.remove('open');
      }
    });
  });
}

document.addEventListener('click', () => {
  document.querySelectorAll('.dropdown-menu.open').forEach(m => m.classList.remove('open'));
});

const difficultyRadios = document.querySelectorAll('input[name="difficulty"]');
setupDropdown(difficultyDropdownBtn, difficultyMenu, difficultyRadios, (val) => {
  state.difficulty = val;
  difficultyDropdownBtn.innerHTML = capitalize(val === 'timed' ? 'Timed (60s)' : val) + ' <span class="arrow">▾</span>';
  difficultyDropdownBtn.childNodes[0].textContent = capitalize(val) + ' ';
  reset();
  // sync desktop buttons
  difficultyBtns.forEach(b => {
    b.classList.toggle('active', b.dataset.value === val);
  });
});

const modeRadios = document.querySelectorAll('input[name="mode"]');
setupDropdown(modeDropdownBtn, modeMenu, modeRadios, (val) => {
  state.mode = val;
  const label = val === 'timed' ? 'Timed (60s)' : 'Passage';
  modeDropdownBtn.innerHTML = label + ' <span class="arrow">▾</span>';
  reset();
  modeBtns.forEach(b => {
    b.classList.toggle('active', b.dataset.value === val);
  });
});

function capitalize(str) {
  return str.charAt(0).toUpperCase() + str.slice(1);
}

// ── CLICK/START INTERACTIONS ──────────────────────────────────────────────────
startBtn.addEventListener('click', () => startTest());

typingArea.addEventListener('click', (e) => {
  if (!state.started && !state.finished) {
    startTest();
  } else if (state.started && !state.finished) {
    hiddenInput.focus();
  }
});

restartBtn.addEventListener('click', () => reset());
goAgainBtn.addEventListener('click', () => reset());

// ── KEYBOARD SHORTCUT: click anywhere to focus ────────────────────────────────
document.addEventListener('keydown', (e) => {
  if (state.started && !state.finished) {
    hiddenInput.focus();
  }
});

// ── INIT ───────────────────────────────────────────────────────────────────────
init();
