/**
 * CPSS IAF – Colour Reaction Test
 * UI Controller & Timer Orchestrator
 */

(() => {
  const { GameSession, INSTRUCTIONS } = window.CPSSLogic || {};
  if (!GameSession) {
    console.error('CPSSLogic module not loaded');
    return;
  }

  // --- DOM REFERENCES ---
  const views = {
    start: document.getElementById('startScreen'),
    game: document.getElementById('gameScreen'),
    results: document.getElementById('resultsScreen')
  };

  const buttons = {
    start: document.getElementById('startBtn'),
    playAgain: document.getElementById('playAgainBtn'),
    resetHome: document.getElementById('resetHomeBtn'),
    color: {
      RED: document.getElementById('btnRed'),
      YELLOW: document.getElementById('btnYellow'),
      ORANGE: document.getElementById('btnOrange'),
      BLUE: document.getElementById('btnBlue')
    }
  };

  const hud = {
    timerDisplay: document.getElementById('timerDisplay'),
    timerProgressFill: document.getElementById('timerProgressFill'),
    liveAttempted: document.getElementById('liveAttempted'),
    liveCorrect: document.getElementById('liveCorrect'),
    liveWrong: document.getElementById('liveWrong')
  };

  const stimulus = {
    box: document.getElementById('stimulusBox'),
    text: document.getElementById('stimulusText')
  };

  const instructions = {
    wordCard: document.getElementById('wordCard'),
    colourCard: document.getElementById('colourCard'),
    wordStatus: document.getElementById('wordStatus'),
    colourStatus: document.getElementById('colourStatus')
  };

  const results = {
    scoreRatio: document.getElementById('resScoreRatio'),
    percentage: document.getElementById('resPercentage'),
    attempted: document.getElementById('resAttempted'),
    correct: document.getElementById('resCorrect'),
    wrong: document.getElementById('resWrong'),
    avgSpeed: document.getElementById('resAvgSpeed')
  };

  // --- STATE ---
  const session = new GameSession({ durationSec: 60 });
  let timerInterval = null;
  let timerStartTime = 0;
  let feedbackTimeout = null;

  // --- SCREEN SWITCHING ---
  function showScreen(screenKey) {
    Object.keys(views).forEach(key => {
      views[key].classList.toggle('active', key === screenKey);
    });
  }

  // --- STIMULUS & INSTRUCTION RENDERING ---
  function renderQuestion(q) {
    if (!q) return;

    // Render middle stimulus
    stimulus.text.textContent = q.word;
    stimulus.text.style.color = q.fontColourHex;

    // Render instruction indicators (exactly one active, other inactive)
    if (q.activeInstruction === INSTRUCTIONS.WORD) {
      instructions.wordCard.className = 'instruction-card state-active';
      instructions.wordStatus.innerHTML = '<span class="status-symbol">✓</span>';

      instructions.colourCard.className = 'instruction-card state-inactive';
      instructions.colourStatus.innerHTML = '<span class="status-symbol">✗</span>';
    } else {
      instructions.wordCard.className = 'instruction-card state-inactive';
      instructions.wordStatus.innerHTML = '<span class="status-symbol">✗</span>';

      instructions.colourCard.className = 'instruction-card state-active';
      instructions.colourStatus.innerHTML = '<span class="status-symbol">✓</span>';
    }
  }

  // --- SUBTLE VISUAL FEEDBACK ---
  function triggerFeedback(isCorrect) {
    if (feedbackTimeout) clearTimeout(feedbackTimeout);
    stimulus.box.classList.remove('feedback-correct', 'feedback-wrong');
    // Force DOM reflow for rapid re-triggering
    void stimulus.box.offsetWidth;
    stimulus.box.classList.add(isCorrect ? 'feedback-correct' : 'feedback-wrong');

    feedbackTimeout = setTimeout(() => {
      stimulus.box.classList.remove('feedback-correct', 'feedback-wrong');
    }, 70);
  }

  // --- USER ANSWER PROCESSING ---
  function handleAnswer(colorId) {
    if (session.status !== 'RUNNING') return;

    const result = session.submitAnswer(colorId, performance.now());
    if (!result.accepted) return;

    // Trigger non-blocking subtle visual feedback
    triggerFeedback(result.isCorrect);

    // Update Live HUD counters immediately
    hud.liveAttempted.textContent = result.attempted;
    hud.liveCorrect.textContent = result.correct;
    hud.liveWrong.textContent = result.wrong;

    // Immediately render next question
    renderQuestion(result.nextQuestion);
  }

  // --- TIMER LIFECYCLE ---
  function clearActiveTimer() {
    if (timerInterval) {
      clearInterval(timerInterval);
      timerInterval = null;
    }
  }

  function startTimer() {
    clearActiveTimer();
    timerStartTime = performance.now();
    const durationMs = session.durationSec * 1000;

    hud.timerDisplay.textContent = `${session.durationSec}s`;
    hud.timerProgressFill.style.width = '100%';

    timerInterval = setInterval(() => {
      const elapsedMs = performance.now() - timerStartTime;
      const remainingMs = Math.max(0, durationMs - elapsedMs);
      const remainingSec = Math.ceil(remainingMs / 1000);

      hud.timerDisplay.textContent = `${remainingSec}s`;
      const progressPercent = (remainingMs / durationMs) * 100;
      hud.timerProgressFill.style.width = `${progressPercent}%`;

      if (remainingMs <= 0) {
        endGame();
      }
    }, 80);
  }

  // --- GAME FLOW ---
  function startGame() {
    clearActiveTimer();
    const firstQuestion = session.start(performance.now());

    // Reset HUD
    hud.liveAttempted.textContent = '0';
    hud.liveCorrect.textContent = '0';
    hud.liveWrong.textContent = '0';

    renderQuestion(firstQuestion);
    showScreen('game');
    startTimer();
  }

  function endGame() {
    clearActiveTimer();
    const res = session.end();

    // Populate Results Screen
    results.scoreRatio.textContent = res.scoreRatio;
    results.percentage.textContent = `Score: ${res.scoreRatio} (${res.percentage}%)`;
    results.attempted.textContent = res.attempted;
    results.correct.textContent = res.correct;
    results.wrong.textContent = res.wrong;
    results.avgSpeed.textContent = `${res.avgReactionTimeMs} ms`;

    showScreen('results');
  }

  function resetToHome() {
    clearActiveTimer();
    session.reset();
    showScreen('start');
  }

  // --- EVENT LISTENERS ---
  buttons.start.addEventListener('click', startGame);
  buttons.playAgain.addEventListener('click', startGame);
  buttons.resetHome.addEventListener('click', resetToHome);

  // Track timestamp of last pointerdown to prevent trailing click events from double-triggering
  let lastPointerDownTime = 0;

  // Touch & Click on Colour Buttons with Synthetic Click Suppression
  Object.keys(buttons.color).forEach(colorId => {
    const btn = buttons.color[colorId];

    // Primary: pointerdown fires on immediate touch or mouse press
    btn.addEventListener('pointerdown', (e) => {
      // Ignore right clicks or secondary buttons
      if (e.button !== undefined && e.button !== 0) return;
      lastPointerDownTime = performance.now();
      e.preventDefault();
      handleAnswer(colorId);
    });

    // Fallback: click is used ONLY for keyboard activation (e.g. Tab + Space/Enter)
    // Suppress if preceded by a pointerdown within 500ms (mouse/touch release)
    btn.addEventListener('click', (e) => {
      e.preventDefault();
      if (performance.now() - lastPointerDownTime < 500) {
        return; // Ignore synthetic click generated upon releasing pointer
      }
      handleAnswer(colorId);
    });
  });

  // Desktop Keyboard Shortcuts
  window.addEventListener('keydown', (e) => {
    if (session.status === 'RUNNING') {
      // Prevent holding a key down from spamming answers
      if (e.repeat) return;

      const key = e.key.toUpperCase();
      if (key === '1' || key === 'R' || e.code === 'ArrowUp' || key === 'W') {
        e.preventDefault();
        handleAnswer('RED');
      } else if (key === '2' || key === 'Y' || e.code === 'ArrowRight' || key === 'D') {
        e.preventDefault();
        handleAnswer('YELLOW');
      } else if (key === '3' || key === 'O' || e.code === 'ArrowLeft' || key === 'A') {
        e.preventDefault();
        handleAnswer('ORANGE');
      } else if (key === '4' || key === 'B' || e.code === 'ArrowDown' || key === 'S') {
        e.preventDefault();
        handleAnswer('BLUE');
      }
    } else {
      if (e.code === 'Space' || e.key === 'Enter') {
        const isStartActive = views.start.classList.contains('active');
        const isResultsActive = views.results.classList.contains('active');
        if (isStartActive || isResultsActive) {
          e.preventDefault();
          startGame();
        }
      }
    }
  });

  // Initialize on Start Screen
  showScreen('start');
})();
