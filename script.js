
/* ==========================================================
   NUMBER MIND — script.js
   1. Config   2. Storage   3. State   4. DOM refs   5. Helpers
   6. Progress & stats   7. Rendering   8. Game engine
   9. Navigation & dialogs   10. Events   11. Init
   ========================================================== */
(function () {
  'use strict';

  /* ---------- 1. CENTRALIZED LEVEL CONFIGURATION ---------- */

  const LEVELS = Object.freeze([
    { level: 1,  max: 10,     attempts: 5,  clues: 1 },
    { level: 2,  max: 25,     attempts: 7,  clues: 1 },
    { level: 3,  max: 50,     attempts: 7,  clues: 2 },
    { level: 4,  max: 75,     attempts: 8,  clues: 2 },
    { level: 5,  max: 100,    attempts: 8,  clues: 2 },
    { level: 6,  max: 150,    attempts: 9,  clues: 3 },
    { level: 7,  max: 200,    attempts: 9,  clues: 3 },
    { level: 8,  max: 300,    attempts: 10, clues: 3 },
    { level: 9,  max: 500,    attempts: 10, clues: 4 },
    { level: 10, max: 750,    attempts: 11, clues: 4 },
    { level: 11, max: 1000,   attempts: 11, clues: 4 },
    { level: 12, max: 1500,   attempts: 12, clues: 5 },
    { level: 13, max: 2000,   attempts: 12, clues: 5 },
    { level: 14, max: 3000,   attempts: 13, clues: 5 },
    { level: 15, max: 5000,   attempts: 13, clues: 6 },
    { level: 16, max: 7500,   attempts: 14, clues: 6 },
    { level: 17, max: 10000,  attempts: 14, clues: 6 },
    { level: 18, max: 25000,  attempts: 15, clues: 7 },
    { level: 19, max: 50000,  attempts: 15, clues: 7 },
    { level: 20, max: 100000, attempts: 15, clues: 7 }
  ].map(Object.freeze));

  const MIN_NUMBER = 1;
  const SCORE_PER_LEVEL = 100;

  const KEYS = Object.freeze({
    progress: 'numbermind.progress.v1',
    stats: 'numbermind.stats.v1'
  });

  /* ---------- 2. SAFE STORAGE WRAPPER ---------- */

  const storage = (function () {
    let ok = true;
    const memory = {};

    try {
      const probe = '__numbermind_probe__';
      window.localStorage.setItem(probe, probe);
      window.localStorage.removeItem(probe);
    } catch (e) {
      ok = false;
    }

    return {
      isAvailable: function () {
        return ok;
      },

      get: function (key) {
        if (ok) {
          try {
            return window.localStorage.getItem(key);
          } catch (e) {
            ok = false;
          }
        }

        return Object.prototype.hasOwnProperty.call(memory, key)
          ? memory[key]
          : null;
      },

      set: function (key, value) {
        if (ok) {
          try {
            window.localStorage.setItem(key, value);
            return true;
          } catch (e) {
            ok = false;
          }
        }

        memory[key] = value;
        return false;
      }
    };
  })();

  /* ---------- 3. STATE ---------- */

  let progress = { completed: new Set() };
  let stats = {
    wins: 0,
    losses: 0,
    bestScore: 0,
    levelBests: {}
  };

  let game = null;
  let pendingAction = null;
  let toastTimer = null;
  let toastHideTimer = null;

  /* ---------- 4. DOM REFERENCES ---------- */

  const $ = function (id) {
    return document.getElementById(id);
  };

  const ui = {
    views: {
      levels: $('view-levels'),
      game: $('view-game'),
      settings: $('view-settings')
    },

    navButtons: Array.prototype.slice.call(
      document.querySelectorAll('.nav-btn[data-view]')
    ),

    brandLink: $('brand-link'),
    headerScore: $('header-score'),
    continueBtn: $('continue-btn'),
    levelGrid: $('level-grid'),

    progressCompleted: $('progress-completed'),
    progressTotal: $('progress-total'),
    progressBar: $('progress-bar'),
    progressFill: $('progress-fill'),
    progressNote: $('progress-note'),

    statTotalScore: $('stat-total-score'),
    statBestScore: $('stat-best-score'),
    statGames: $('stat-games-played'),
    statLevels: $('stat-levels-completed'),
    statWins: $('stat-wins'),
    statLosses: $('stat-losses'),
    statWinRate: $('stat-win-rate'),
    statHighest: $('stat-highest-unlocked'),

    backBtn: $('back-to-levels'),
    levelNumber: $('game-level-number'),
    range: $('game-range'),

    attemptsLeft: $('attempts-left'),
    attemptsMax: $('attempts-max'),
    pips: $('attempt-pips'),

    feedback: $('feedback'),
    feedbackIcon: $('feedback-icon'),
    feedbackText: $('feedback-text'),

    clueSection: $('clue-section'),
    clueButton: $('clue-btn'),
    clueCounter: $('clues-left'),
    clueResult: $('clue-result'),

    form: $('guess-form'),
    input: $('guess-input'),
    submit: $('guess-submit'),
    hintMin: $('hint-min'),
    hintMax: $('hint-max'),
    error: $('guess-error'),

    historyEmpty: $('history-empty'),
    historyList: $('history-list'),

    resultWin: $('result-win'),
    winNumber: $('win-number'),
    winAttempts: $('win-attempts'),
    winScore: $('win-score'),
    winTotal: $('win-total'),
    winNote: $('win-unlock-note'),

    nextBtn: $('next-level-btn'),
    replayBtn: $('replay-win-btn'),
    winLevelsBtn: $('win-levels-btn'),

    resultLose: $('result-lose'),
    loseNumber: $('lose-number'),
    retryBtn: $('retry-btn'),
    loseLevelsBtn: $('lose-levels-btn'),

    resetProgressBtn: $('reset-progress-btn'),
    resetStatsBtn: $('reset-stats-btn'),
    storageWarning: $('storage-warning'),

    dialog: $('confirm-dialog'),
    confirmTitle: $('confirm-title'),
    confirmText: $('confirm-text'),
    confirmCancel: $('confirm-cancel'),
    confirmAccept: $('confirm-accept'),

    toast: $('toast'),
    footerYear: $('footer-year')
  };

  /* ---------- 5. HELPERS ---------- */

  function fmt(n) {
    return Number(n).toLocaleString('en-US');
  }

  function getLevel(n) {
    return LEVELS[n - 1];
  }

  function toCount(value) {
    const n = Number(value);
    return Number.isSafeInteger(n) && n > 0 ? n : 0;
  }

  function randomSecret(max) {
    return Math.floor(
      Math.random() * (max - MIN_NUMBER + 1)
    ) + MIN_NUMBER;
  }

  function calculateScore(level, attemptsLeft) {
    const cfg = getLevel(level);

    return Math.round(
      level * SCORE_PER_LEVEL *
      (1 + attemptsLeft / cfg.attempts)
    );
  }

  function showToast(message) {
    window.clearTimeout(toastTimer);
    window.clearTimeout(toastHideTimer);

    ui.toast.textContent = message;
    ui.toast.hidden = false;

    window.requestAnimationFrame(function () {
      ui.toast.classList.add('is-visible');
    });

    toastTimer = window.setTimeout(function () {
      ui.toast.classList.remove('is-visible');

      toastHideTimer = window.setTimeout(function () {
        ui.toast.hidden = true;
      }, 300);
    }, 2800);
  }

  function updateStorageWarning() {
    ui.storageWarning.hidden = storage.isAvailable();
  }

  /* ---------- 6. PROGRESS AND STATISTICS ---------- */

  function highestUnlocked() {
    let n = 1;

    while (n < LEVELS.length && progress.completed.has(n)) {
      n += 1;
    }

    return n;
  }

  function isUnlocked(n) {
    return (
      Number.isInteger(n) &&
      n >= 1 &&
      n <= LEVELS.length &&
      n <= highestUnlocked()
    );
  }

  function playableLevel() {
    return highestUnlocked();
  }

  function totalScore() {
    return Object.keys(stats.levelBests).reduce(function (sum, key) {
      return sum + stats.levelBests[key];
    }, 0);
  }

  function loadProgress() {
    const result = { completed: new Set() };

    try {
      const data = JSON.parse(storage.get(KEYS.progress));

      if (data && Array.isArray(data.completed)) {
        const valid = new Set();

        data.completed.forEach(function (v) {
          const n = Number(v);

          if (
            Number.isInteger(n) &&
            n >= 1 &&
            n <= LEVELS.length
          ) {
            valid.add(n);
          }
        });

        let n = 1;

        while (valid.has(n)) {
          result.completed.add(n);
          n += 1;
        }
      }
    } catch (e) {
      // Corrupted or missing data: start fresh.
    }

    return result;
  }

  function loadStats() {
    const result = {
      wins: 0,
      losses: 0,
      bestScore: 0,
      levelBests: {}
    };

    try {
      const data = JSON.parse(storage.get(KEYS.stats));

      if (data && typeof data === 'object') {
        result.wins = toCount(data.wins);
        result.losses = toCount(data.losses);
        result.bestScore = toCount(data.bestScore);

        if (data.levelBests && typeof data.levelBests === 'object') {
          Object.keys(data.levelBests).forEach(function (key) {
            const level = Number(key);
            const score = toCount(data.levelBests[key]);

            if (
              Number.isInteger(level) &&
              level >= 1 &&
              level <= LEVELS.length &&
              score > 0
            ) {
              result.levelBests[level] = score;
            }
          });
        }
      }
    } catch (e) {
      // Corrupted or missing data: start fresh.
    }

    return result;
  }

  function saveProgress() {
    storage.set(
      KEYS.progress,
      JSON.stringify({
        completed: Array.from(progress.completed)
      })
    );

    updateStorageWarning();
  }

  function saveStats() {
    storage.set(KEYS.stats, JSON.stringify(stats));
    updateStorageWarning();
  }

  /* ---------- 7. RENDERING ---------- */

  function createLevelCard(cfg) {
    const completed = progress.completed.has(cfg.level);
    const unlocked = isUnlocked(cfg.level);

    const state = completed
      ? 'is-completed'
      : (unlocked ? 'is-active' : 'is-locked');

    const statusText = completed
      ? 'Done'
      : (unlocked ? 'Play' : '\uD83D\uDD12');

    const statusWord = completed
      ? 'Completed'
      : (unlocked ? 'Active' : 'Locked');

    const item = document.createElement('li');
    const btn = document.createElement('button');

    btn.type = 'button';
    btn.className = 'level-card ' + state;
    btn.dataset.level = String(cfg.level);
    btn.disabled = !unlocked;

    btn.setAttribute(
      'aria-label',
      'Level ' + cfg.level +
      '. Range 1 to ' + fmt(cfg.max) +
      '. ' + cfg.attempts + ' attempts. ' +
      cfg.clues + ' clues. ' + statusWord + '.'
    );

    const parts = [
      ['level-status', statusText],
      ['level-num', String(cfg.level)],
      ['level-range', '1 \u2013 ' + fmt(cfg.max)],
      ['level-attempts', cfg.attempts + ' attempts'],
      [
        'level-clues',
        cfg.clues + (cfg.clues === 1 ? ' clue' : ' clues')
      ]
    ];

    if (stats.levelBests[cfg.level]) {
      parts.push([
        'level-best',
        'Best ' + fmt(stats.levelBests[cfg.level])
      ]);
    }

    parts.forEach(function (p) {
      const span = document.createElement('span');
      span.className = p[0];
      span.textContent = p[1];
      btn.appendChild(span);
    });

    item.appendChild(btn);

    return item;
  }

  function renderLevels() {
    const fragment = document.createDocumentFragment();

    LEVELS.forEach(function (cfg) {
      fragment.appendChild(createLevelCard(cfg));
    });

    ui.levelGrid.replaceChildren(fragment);
  }

  function renderProgress() {
    const done = progress.completed.size;
    const total = LEVELS.length;

    ui.progressCompleted.textContent = String(done);
    ui.progressTotal.textContent = String(total);

    ui.progressBar.setAttribute('aria-valuenow', String(done));
    ui.progressBar.setAttribute('aria-valuemax', String(total));

    ui.progressFill.style.width =
      Math.round((done / total) * 100) + '%';

    ui.progressNote.textContent = done === total
      ? 'All 20 levels complete. Replay any level to beat your best score.'
      : 'Level ' + playableLevel() + ' is ready. ' +
        (total - done) + ' to go.';
  }

  function renderStats() {
    const played = stats.wins + stats.losses;
    const score = totalScore();

    ui.statTotalScore.textContent = fmt(score);
    ui.headerScore.textContent = fmt(score);
    ui.statBestScore.textContent = fmt(stats.bestScore);
    ui.statGames.textContent = fmt(played);
    ui.statLevels.textContent = fmt(progress.completed.size);
    ui.statWins.textContent = fmt(stats.wins);
    ui.statLosses.textContent = fmt(stats.losses);

    ui.statWinRate.textContent =
      (played ? Math.round((stats.wins / played) * 100) : 0) + '%';

    ui.statHighest.textContent = String(highestUnlocked());
  }

  function renderAll() {
    renderLevels();
    renderProgress();
    renderStats();
  }

  function setFeedback(kind, icon, text) {
    ui.feedback.className = 'feedback feedback-' + kind;
    ui.feedbackIcon.textContent = icon;
    ui.feedbackText.textContent = text;
  }

  function renderAttempts() {
    const max = getLevel(game.level).attempts;

    ui.attemptsLeft.textContent = String(game.attemptsLeft);
    ui.attemptsMax.textContent = String(max);

    ui.pips.setAttribute(
      'aria-label',
      game.attemptsLeft + ' of ' + max + ' attempts remaining'
    );

    const fragment = document.createDocumentFragment();

    for (let i = 0; i < max; i += 1) {
      const pip = document.createElement('span');

      pip.className =
        'attempt-pip' +
        (i >= game.attemptsLeft ? ' is-used' : '');

      fragment.appendChild(pip);
    }

    ui.pips.replaceChildren(fragment);
  }

  function renderHistory() {
    const fragment = document.createDocumentFragment();

    game.guesses.forEach(function (g) {
      const item = document.createElement('li');
      item.className = 'history-item is-' + g.result;

      const num = document.createElement('span');
      num.className = 'history-guess';
      num.textContent = fmt(g.value);

      const hint = document.createElement('span');
      hint.className = 'history-hint';

      hint.textContent = g.result === 'correct'
        ? 'Correct'
        : (g.result === 'higher' ? 'Too low' : 'Too high');

      item.appendChild(num);
      item.appendChild(hint);

      fragment.appendChild(item);
    });

    ui.historyList.replaceChildren(fragment);
    ui.historyEmpty.hidden = game.guesses.length > 0;
  }

  function setFormEnabled(enabled) {
    ui.input.disabled = !enabled;
    ui.submit.disabled = !enabled;
    ui.form.classList.toggle('is-disabled', !enabled);
  }

  function showError(message) {
    ui.error.textContent = message;
    ui.error.hidden = false;

    ui.input.classList.add('is-invalid');
    ui.input.setAttribute('aria-invalid', 'true');
  }

  function clearError() {
    ui.error.hidden = true;
    ui.error.textContent = '';

    ui.input.classList.remove('is-invalid');
    ui.input.removeAttribute('aria-invalid');
  }

  /* ---------- CLUE SYSTEM ---------- */

  function updateClueUI() {
    if (!game) return;

    const totalClues = getLevel(game.level).clues || 0;

    const cluesLeft = Math.max(
      0,
      totalClues - game.cluesUsed
    );

    ui.clueSection.hidden = totalClues === 0;
    ui.clueCounter.textContent = String(cluesLeft);

    ui.clueButton.disabled =
      cluesLeft <= 0 || game.status !== 'playing';
  }

  function revealClue() {
    if (!game || game.status !== 'playing') return;

    const totalClues = getLevel(game.level).clues || 0;

    if (game.cluesUsed >= totalClues) return;

    const clueNumber = game.cluesUsed + 1;
    let message = '';

    // CLUE 1: Even or Odd
    if (clueNumber === 1) {
      message = game.secret % 2 === 0
        ? 'The secret number is EVEN.'
        : 'The secret number is ODD.';
    } else {
      // Calculate the remaining possible range.
      let minPossible = MIN_NUMBER;
      let maxPossible = getLevel(game.level).max;

      game.guesses.forEach(function (guess) {
        if (guess.result === 'higher') {
          minPossible = Math.max(
            minPossible,
            guess.value + 1
          );
        } else if (guess.result === 'lower') {
          maxPossible = Math.min(
            maxPossible,
            guess.value - 1
          );
        }
      });

      // Split the remaining range into two parts.
      const midpoint = Math.floor(
        (minPossible + maxPossible) / 2
      );

      if (game.secret <= midpoint) {
        message =
          'The secret number is between ' +
          fmt(minPossible) + ' and ' + fmt(midpoint) + '.';
      } else {
        message =
          'The secret number is between ' +
          fmt(midpoint + 1) + ' and ' + fmt(maxPossible) + '.';
      }
    }

    game.cluesUsed += 1;

    ui.clueResult.textContent =
      'Clue ' + clueNumber + ': ' + message;

    ui.clueResult.hidden = false;

    updateClueUI();
  }

  /* ---------- 8. GAME ENGINE ---------- */

  function startLevel(n) {
    if (!isUnlocked(n)) {
      showToast(
        'That level is locked. Complete the previous level first.'
      );
      return;
    }

    const cfg = getLevel(n);

    game = {
      level: n,
      secret: randomSecret(cfg.max),
      attemptsLeft: cfg.attempts,
      guesses: [],
      cluesUsed: 0,
      status: 'playing',
      locked: false
    };

    ui.levelNumber.textContent = String(n);
    ui.range.textContent = '1 \u2013 ' + fmt(cfg.max);

    ui.hintMin.textContent = String(MIN_NUMBER);
    ui.hintMax.textContent = fmt(cfg.max);

    ui.input.min = String(MIN_NUMBER);
    ui.input.max = String(cfg.max);
    ui.input.value = '';

    ui.resultWin.hidden = true;
    ui.resultLose.hidden = true;

    clearError();
    setFormEnabled(true);

    setFeedback(
      'neutral',
      '?',
      'I\u2019m thinking of a number between 1 and ' +
      fmt(cfg.max) + '. Make your first guess.'
    );

    renderAttempts();
    renderHistory();

    ui.clueResult.textContent = '';
    ui.clueResult.hidden = true;

    updateClueUI();

    showView('game');
    ui.input.focus();
  }

  function validateGuess(max) {
    if (ui.input.validity && ui.input.validity.badInput) {
      return {
        ok: false,
        message: 'Use whole numbers only, with no decimals or symbols.'
      };
    }

    const text = ui.input.value.trim();

    if (text === '') {
      return {
        ok: false,
        message: 'Enter a number to submit your guess.'
      };
    }

    if (!/^-?\d+$/.test(text)) {
      return {
        ok: false,
        message: 'Use whole numbers only, with no decimals or symbols.'
      };
    }

    const value = Number(text);

    if (
      !Number.isSafeInteger(value) ||
      value < MIN_NUMBER ||
      value > max
    ) {
      return {
        ok: false,
        message:
          'Enter a number between ' +
          MIN_NUMBER + ' and ' + fmt(max) + '.'
      };
    }

    return {
      ok: true,
      value: value
    };
  }

  function submitGuess() {
    if (!game || game.status !== 'playing' || game.locked) {
      return;
    }

    game.locked = true;

    const current = game;

    window.setTimeout(function () {
      current.locked = false;
    }, 250);

    const cfg = getLevel(current.level);
    const check = validateGuess(cfg.max);

    if (!check.ok) {
      showError(check.message);
      ui.input.focus();
      return;
    }

    const value = check.value;

    if (
      current.guesses.some(function (g) {
        return g.value === value;
      })
    ) {
      showError(
        'You already guessed ' +
        fmt(value) + '. Try a different number.'
      );

      ui.input.focus();
      return;
    }

    clearError();

    current.attemptsLeft -= 1;

    const result = value === current.secret
      ? 'correct'
      : (value < current.secret ? 'higher' : 'lower');

    current.guesses.push({
      value: value,
      result: result
    });

    renderAttempts();
    renderHistory();

    ui.input.value = '';

    if (result === 'correct') {
      handleWin();
    } else if (current.attemptsLeft <= 0) {
      handleLoss();
    } else {
      const final = current.attemptsLeft === 1
        ? ' Final attempt.'
        : '';

      if (result === 'higher') {
        setFeedback(
          'higher',
          '\u2191',
          fmt(value) + ' is too low. Go higher.' + final
        );
      } else {
        setFeedback(
          'lower',
          '\u2193',
          fmt(value) + ' is too high. Go lower.' + final
        );
      }

      ui.input.focus();
    }
  }

  function handleWin() {
    const g = game;

    g.status = 'won';

    const score = calculateScore(
      g.level,
      g.attemptsLeft
    );

    const previousBest = stats.levelBests[g.level] || 0;
    const gained = Math.max(0, score - previousBest);

    const wasCompleted = progress.completed.has(g.level);
    const unlockedBefore = highestUnlocked();

    stats.wins += 1;

    if (score > stats.bestScore) {
      stats.bestScore = score;
    }

    if (score > previousBest) {
      stats.levelBests[g.level] = score;
    }

    progress.completed.add(g.level);

    const unlockedAfter = highestUnlocked();

    saveProgress();
    saveStats();

    let note = '';

    if (unlockedAfter > unlockedBefore) {
      note = 'Level ' + unlockedAfter + ' unlocked.';
    } else if (
      g.level === LEVELS.length &&
      !wasCompleted
    ) {
      note = 'You completed all 20 levels. Outstanding.';
    } else if (wasCompleted) {
      note = gained > 0
        ? 'New best for this level: +' +
          fmt(gained) + ' added to your total.'
        : 'Replay complete. Your best on this level is ' +
          fmt(previousBest) + '.';
    }

    setFormEnabled(false);
    updateClueUI();

    setFeedback(
      'win',
      '\u2713',
      'Correct! You found it.'
    );

    ui.winNumber.textContent = fmt(g.secret);
    ui.winAttempts.textContent = String(g.guesses.length);
    ui.winScore.textContent = fmt(score);
    ui.winTotal.textContent = fmt(totalScore());

    ui.winNote.textContent = note;
    ui.winNote.hidden = note === '';

    ui.nextBtn.hidden = g.level >= LEVELS.length;

    ui.resultLose.hidden = true;
    ui.resultWin.hidden = false;

    renderAll();

    (
      ui.nextBtn.hidden
        ? ui.replayBtn
        : ui.nextBtn
    ).focus();

    ui.resultWin.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });
  }

  function handleLoss() {
    const g = game;

    g.status = 'lost';

    stats.losses += 1;

    saveStats();

    setFormEnabled(false);
    updateClueUI();

    setFeedback(
      'lose',
      '\u00D7',
      'Out of attempts.'
    );

    ui.loseNumber.textContent = fmt(g.secret);

    ui.resultWin.hidden = true;
    ui.resultLose.hidden = false;

    renderAll();

    ui.retryBtn.focus();

    ui.resultLose.scrollIntoView({
      behavior: 'smooth',
      block: 'nearest'
    });
  }

  function resumeOrStart() {
    if (
      game &&
      game.status === 'playing' &&
      isUnlocked(game.level)
    ) {
      showView('game');
    } else {
      startLevel(playableLevel());
    }
  }

  /* ---------- 9. NAVIGATION AND DIALOGS ---------- */

  function showView(name) {
    Object.keys(ui.views).forEach(function (key) {
      ui.views[key].hidden = key !== name;
    });

    ui.navButtons.forEach(function (btn) {
      const active = btn.dataset.view === name;

      btn.classList.toggle('is-active', active);

      if (active) {
        btn.setAttribute('aria-current', 'page');
      } else {
        btn.removeAttribute('aria-current');
      }
    });

    if (name === 'levels') {
      renderAll();
    }

    window.scrollTo(0, 0);
  }

  function askConfirm(title, text, acceptLabel, action) {
    ui.confirmTitle.textContent = title;
    ui.confirmText.textContent = text;
    ui.confirmAccept.textContent = acceptLabel;

    pendingAction = action;

    if (typeof ui.dialog.showModal === 'function') {
      ui.dialog.showModal();
      ui.confirmCancel.focus();
    } else if (window.confirm(title + '\n\n' + text)) {
      acceptConfirm();
    } else {
      pendingAction = null;
    }
  }

  function acceptConfirm() {
    const action = pendingAction;

    pendingAction = null;

    if (ui.dialog.open) {
      ui.dialog.close();
    }

    if (typeof action === 'function') {
      action();
    }
  }

  function resetProgress() {
    progress = {
      completed: new Set()
    };

    saveProgress();

    game = null;

    renderAll();
    showView('levels');

    showToast(
      'Level progress reset. Statistics were kept.'
    );
  }

  function resetStats() {
    stats = {
      wins: 0,
      losses: 0,
      bestScore: 0,
      levelBests: {}
    };

    saveStats();

    renderAll();

    showToast(
      'Statistics reset. Level progress was kept.'
    );
  }

  /* ---------- 10. EVENTS ---------- */

  function bindEvents() {
    ui.navButtons.forEach(function (btn) {
      btn.addEventListener('click', function () {
        const view = btn.dataset.view;

        if (view === 'game') {
          resumeOrStart();
        } else {
          showView(view);
        }
      });
    });

    ui.brandLink.addEventListener('click', function (e) {
      e.preventDefault();
      showView('levels');
    });

    ui.continueBtn.addEventListener(
      'click',
      resumeOrStart
    );

    ui.backBtn.addEventListener('click', function () {
      showView('levels');
    });

    ui.winLevelsBtn.addEventListener('click', function () {
      showView('levels');
    });

    ui.loseLevelsBtn.addEventListener('click', function () {
      showView('levels');
    });

    ui.levelGrid.addEventListener('click', function (e) {
      const card = e.target.closest('.level-card');

      if (!card || !ui.levelGrid.contains(card)) {
        return;
      }

      startLevel(Number(card.dataset.level));
    });

    ui.form.addEventListener('submit', function (e) {
      e.preventDefault();
      submitGuess();
    });

    ui.clueButton.addEventListener(
      'click',
      revealClue
    );

    ui.input.addEventListener('input', clearError);

    ui.input.addEventListener('keydown', function (e) {
      if (
        ['e', 'E', '+', '-', '.', ','].indexOf(e.key) !== -1
      ) {
        e.preventDefault();
      }
    });

    ui.nextBtn.addEventListener('click', function () {
      if (game && game.status === 'won') {
        startLevel(game.level + 1);
      }
    });

    ui.replayBtn.addEventListener('click', function () {
      if (game) {
        startLevel(game.level);
      }
    });

    ui.retryBtn.addEventListener('click', function () {
      if (game) {
        startLevel(game.level);
      }
    });

    ui.resetProgressBtn.addEventListener('click', function () {
      askConfirm(
        'Reset level progress?',
        'All levels except Level 1 will be locked again. Your statistics will not change.',
        'Reset progress',
        resetProgress
      );
    });

    ui.resetStatsBtn.addEventListener('click', function () {
      askConfirm(
        'Reset statistics?',
        'Your scores, wins and losses will be cleared. Your unlocked levels will not change.',
        'Reset statistics',
        resetStats
      );
    });

    ui.confirmCancel.addEventListener('click', function () {
      pendingAction = null;

      if (ui.dialog.open) {
        ui.dialog.close();
      }
    });

    ui.confirmAccept.addEventListener(
      'click',
      acceptConfirm
    );

    ui.dialog.addEventListener('close', function () {
      pendingAction = null;
    });

    ui.dialog.addEventListener('click', function (e) {
      if (e.target === ui.dialog) {
        ui.confirmCancel.click();
      }
    });
  }

  /* ---------- 11. INIT ---------- */

  function init() {
    progress = loadProgress();
    stats = loadStats();

    ui.footerYear.textContent =
      String(new Date().getFullYear());

    updateStorageWarning();

    bindEvents();

    showView('levels');
  }

  init();

})();
