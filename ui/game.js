(function () {
  'use strict';

  const logic = globalThis.YomimathLogic;
  const stepsApi = globalThis.YomimathSteps;
  if (!logic || !stepsApi) {
    throw new Error('Yomi Math logic did not load.');
  }

  const welcome = document.querySelector('#welcome');
  const form = document.querySelector('#options');
  const formError = document.querySelector('#form-error');
  const durationInput = document.querySelector('#duration');
  const difficultySelect = document.querySelector('#difficulty');
  const modeInputs = document.querySelectorAll('input[name="mode"]');
  const rangeKeys = [
    'addLeftMin',
    'addLeftMax',
    'addRightMin',
    'addRightMax',
    'mulLeftMin',
    'mulLeftMax',
    'mulRightMin',
    'mulRightMax',
  ];
  const rangeInputs = [
    'add_left_min',
    'add_left_max',
    'add_right_min',
    'add_right_max',
    'mul_left_min',
    'mul_left_max',
    'mul_right_min',
    'mul_right_max',
  ].map(function (id) {
    return document.querySelector('#' + id);
  });
  const game = document.querySelector('#game');
  const timeLeft = document.querySelector('#time-left');
  const focusStatus = document.querySelector('#focus-status');
  const stopButton = document.querySelector('#stop');
  const scoreOutput = document.querySelector('#score');
  const playRow = document.querySelector('#play-row');
  const problemOutput = document.querySelector('#problem');
  const answerInput = document.querySelector('#answer');
  const resultRow = document.querySelector('#result-row');
  const finalScore = document.querySelector('#final-score');
  const finalDetail = document.querySelector('#final-detail');
  const againButton = document.querySelector('#again');
  const countdownOutput = document.querySelector('#countdown');
  const startButton = document.querySelector('#start');
  const showStepsButton = document.querySelector('#show-steps');
  const stepsList = document.querySelector('#steps');
  const alternatives = document.querySelector('#alternatives');

  let phase = 'welcome';
  let activeSettings = null;
  let focusSession = null;
  let current = null;
  let score = 0;
  let timerId = null;
  let countdownTimer = null;
  let problemStartedAt = null;
  let pausedMs = 0;
  let hiddenAt = null;

  function field(id) {
    return document.querySelector('#' + id).value;
  }

  function selectedMode() {
    const checked = document.querySelector('input[name="mode"]:checked');
    return checked ? checked.value : 'timed';
  }

  function isUntimed(settings) {
    return Boolean(settings && (settings.zen || settings.focus));
  }

  function readForm() {
    const mode = selectedMode();
    return {
      add: document.querySelector('#add').checked,
      sub: document.querySelector('#sub').checked,
      mul: document.querySelector('#mul').checked,
      div: document.querySelector('#div').checked,
      mode: mode,
      addLeftMin: field('add_left_min'),
      addLeftMax: field('add_left_max'),
      addRightMin: field('add_right_min'),
      addRightMax: field('add_right_max'),
      mulLeftMin: field('mul_left_min'),
      mulLeftMax: field('mul_left_max'),
      mulRightMin: field('mul_right_min'),
      mulRightMax: field('mul_right_max'),
      duration: durationInput.value,
    };
  }

  const modeDescriptions = {
    timed: 'Answer as many problems as you can before time runs out.',
    zen: 'Practice with no clock, and stop whenever you want.',
    focus: 'Every 50 problems, the 10 you took longest are repeated. Those repeats do not count toward the score.',
  };

  function syncMode() {
    const mode = selectedMode();
    durationInput.disabled = mode !== 'timed';
    document.querySelector('#mode-description').textContent =
      modeDescriptions[mode] || modeDescriptions.timed;
  }

  function levelById(id) {
    for (let i = 0; i < logic.difficultyLevels.length; i += 1) {
      if (logic.difficultyLevels[i].id === id) return logic.difficultyLevels[i];
    }
    return null;
  }

  function readRanges() {
    const values = {};
    rangeInputs.forEach(function (input, index) {
      values[rangeKeys[index]] = input.value;
    });
    return values;
  }

  function applyLevel(level) {
    rangeKeys.forEach(function (key, index) {
      rangeInputs[index].value = String(level[key]);
    });
  }

  function onDifficultyChange() {
    const level = levelById(difficultySelect.value);
    if (!level) return;
    applyLevel(level);
  }

  function onRangeInput() {
    const level = levelById(logic.matchDifficulty(readRanges()));
    difficultySelect.value = level ? level.id : 'custom';
  }

  logic.difficultyLevels.forEach(function (level) {
    const option = document.createElement('option');
    option.value = level.id;
    option.textContent = level.label;
    difficultySelect.appendChild(option);
  });

  difficultySelect.addEventListener('change', onDifficultyChange);
  rangeInputs.forEach(function (input) {
    input.addEventListener('input', onRangeInput);
  });

  function stopClock() {
    if (timerId !== null) {
      clearInterval(timerId);
      timerId = null;
    }
  }

  function fillList(list, lines) {
    list.replaceChildren();
    lines.forEach(function (line) {
      const item = document.createElement('li');
      item.textContent = line;
      list.appendChild(item);
    });
  }

  function clearAlternatives() {
    alternatives.replaceChildren();
  }

  function showAlternatives(lists) {
    clearAlternatives();
    lists.forEach(function (lines, index) {
      const number = index + 1;
      const showLabel = 'Show alternative method ' + number;
      const hideLabel = 'Hide alternative method ' + number;
      const list = document.createElement('ol');
      list.className = 'alternative-steps';
      list.id = 'alternative-' + number;
      list.hidden = true;
      fillList(list, lines);
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'alternative-toggle';
      button.textContent = showLabel;
      button.setAttribute('aria-controls', list.id);
      button.setAttribute('aria-expanded', 'false');
      button.addEventListener('mousedown', function (event) {
        event.preventDefault();
      });
      button.addEventListener('focus', keepAnswerFocused);
      button.addEventListener('click', function () {
        if (phase !== 'play' || !current || !isUntimed(activeSettings)) return;
        const open = list.hidden;
        list.hidden = !open;
        button.textContent = open ? hideLabel : showLabel;
        button.setAttribute('aria-expanded', open ? 'true' : 'false');
        keepAnswerFocused();
      });
      alternatives.appendChild(button);
      alternatives.appendChild(list);
    });
  }

  function clearSteps() {
    stepsList.hidden = true;
    stepsList.replaceChildren();
    showStepsButton.textContent = 'Show solution';
    showStepsButton.setAttribute('aria-expanded', 'false');
    clearAlternatives();
  }

  function resetProblemClock() {
    problemStartedAt = null;
    pausedMs = 0;
    hiddenAt = null;
  }

  function startProblemClock() {
    problemStartedAt = performance.now();
    pausedMs = 0;
    hiddenAt = document.hidden ? performance.now() : null;
  }

  function visibleElapsed() {
    const now = performance.now();
    let paused = pausedMs;
    if (hiddenAt !== null) paused += now - hiddenAt;
    return Math.max(0, now - problemStartedAt - paused);
  }

  function syncFocusStatus() {
    focusStatus.hidden = !(focusSession && focusSession.replaying);
  }

  function nextProblem() {
    current = activeSettings.focus
      ? logic.nextFocusProblem(focusSession, activeSettings, undefined, current)
      : logic.generateProblem(activeSettings, undefined, current);
    problemOutput.textContent = current.prompt;
    answerInput.value = '';
    answerInput.classList.remove('wrong');
    answerInput.setAttribute('aria-invalid', 'false');
    clearSteps();
    if (activeSettings.focus) startProblemClock();
    else resetProblemClock();
    syncFocusStatus();
    answerInput.focus();
  }

  function finish(stoppedEarly) {
    if (phase !== 'play') return;
    let detail = 'correct';
    if (!isUntimed(activeSettings)) {
      let seconds = activeSettings.duration;
      if (stoppedEarly) {
        const left = Math.max(0, Number(timeLeft.textContent) || 0);
        seconds = Math.max(0, activeSettings.duration - left);
      }
      detail = 'correct in ' + seconds + ' seconds';
    }
    phase = 'results';
    stopClock();
    playRow.hidden = true;
    resultRow.hidden = false;
    timeLeft.hidden = true;
    stopButton.hidden = true;
    showStepsButton.hidden = true;
    clearSteps();
    finalScore.textContent = String(score);
    finalDetail.textContent = detail;
    focusStatus.hidden = true;
    resetProblemClock();
    answerInput.blur();
  }

  function startClock(seconds) {
    // Deadline is wall-clock time, so a background tab does not pause the game.
    const endsAt = Date.now() + seconds * 1000;
    timeLeft.textContent = String(seconds);
    timerId = setInterval(function () {
      const left = Math.ceil((endsAt - Date.now()) / 1000);
      if (left <= 0) {
        timeLeft.textContent = '0';
        finish();
        return;
      }
      timeLeft.textContent = String(left);
    }, 200);
  }

  function clearCountdown() {
    if (countdownTimer !== null) {
      clearTimeout(countdownTimer);
      countdownTimer = null;
    }
    countdownOutput.hidden = true;
    countdownOutput.textContent = '';
  }

  function startPlay() {
    phase = 'play';
    clearCountdown();
    playRow.hidden = false;
    if (isUntimed(activeSettings)) {
      timeLeft.hidden = true;
      timeLeft.textContent = '';
      showStepsButton.hidden = false;
    } else {
      showStepsButton.hidden = true;
      timeLeft.hidden = false;
      startClock(activeSettings.duration);
    }
    clearSteps();
    nextProblem();
  }

  function begin(settings) {
    activeSettings = settings;
    focusSession = settings.focus ? logic.createFocusSession() : null;
    score = 0;
    scoreOutput.textContent = '0';
    welcome.hidden = true;
    game.hidden = false;
    playRow.hidden = true;
    resultRow.hidden = true;
    formError.hidden = true;
    stopClock();
    clearCountdown();
    resetProblemClock();
    stopButton.hidden = false;
    showStepsButton.hidden = true;
    clearSteps();
    if (isUntimed(settings)) {
      startPlay();
      return;
    }
    phase = 'countdown';
    timeLeft.hidden = false;
    timeLeft.textContent = String(settings.duration);
    let remaining = 3;
    countdownOutput.hidden = false;
    countdownOutput.textContent = '3';
    function step() {
      if (phase !== 'countdown') return;
      remaining -= 1;
      if (remaining <= 0) {
        startPlay();
        return;
      }
      countdownOutput.textContent = String(remaining);
      countdownTimer = setTimeout(step, 1000);
    }
    countdownTimer = setTimeout(step, 1000);
  }

  function refreshAnswer() {
    if (phase !== 'play' || !current) return;
    const kind = logic.classifyAnswer(answerInput.value, current.answer);
    const wrong = kind === 'wrong' && isUntimed(activeSettings);
    answerInput.classList.toggle('wrong', wrong);
    answerInput.setAttribute('aria-invalid', wrong ? 'true' : 'false');
    if (kind === 'exact') {
      const replay = Boolean(activeSettings.focus && focusSession && focusSession.replaying);
      if (activeSettings.focus && problemStartedAt !== null) {
        logic.recordFocusSolve(focusSession, current, visibleElapsed());
      }
      if (!replay) {
        score += 1;
        scoreOutput.textContent = String(score);
      }
      nextProblem();
    }
  }

  function backToWelcome() {
    phase = 'welcome';
    clearCountdown();
    current = null;
    focusSession = null;
    focusStatus.hidden = true;
    resetProblemClock();
    stopClock();
    showStepsButton.hidden = true;
    clearSteps();
    game.hidden = true;
    welcome.hidden = false;
    startButton.focus();
  }

  modeInputs.forEach(function (input) {
    input.addEventListener('change', syncMode);
  });
  syncMode();

  document.addEventListener('visibilitychange', function () {
    if (phase !== 'play' || !activeSettings || !activeSettings.focus || problemStartedAt === null) return;
    if (document.hidden) {
      if (hiddenAt === null) hiddenAt = performance.now();
      return;
    }
    if (hiddenAt !== null) {
      pausedMs += performance.now() - hiddenAt;
      hiddenAt = null;
    }
  });

  form.addEventListener('submit', function (event) {
    event.preventDefault();
    const result = logic.validateSettings(readForm());
    if (!result.ok) {
      formError.hidden = false;
      formError.textContent = result.error;
      return;
    }
    formError.hidden = true;
    begin(result.settings);
  });

  answerInput.addEventListener('keydown', function (event) {
    if (event.key === 'Enter') {
      event.preventDefault();
      return;
    }
    if (event.key === 'Backspace' && (event.ctrlKey || event.metaKey)) {
      event.preventDefault();
      answerInput.value = '';
      refreshAnswer();
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    if (
      event.key === 'Backspace' ||
      event.key === 'Delete' ||
      event.key === 'Tab' ||
      event.key === 'Home' ||
      event.key === 'End' ||
      event.key === 'Escape' ||
      event.key.startsWith('Arrow')
    ) {
      return;
    }
    if (!/^[0-9-]$/.test(event.key)) {
      event.preventDefault();
    }
  });

  answerInput.addEventListener('input', refreshAnswer);

  answerInput.addEventListener('blur', function () {
    if (phase !== 'play') return;
    setTimeout(function () {
      if (phase === 'play') answerInput.focus();
    }, 0);
  });

  function keepAnswerFocused() {
    if (phase === 'play') answerInput.focus();
  }

  showStepsButton.addEventListener('mousedown', function (event) {
    event.preventDefault();
  });

  showStepsButton.addEventListener('focus', keepAnswerFocused);

  showStepsButton.addEventListener('click', function () {
    if (phase !== 'play' || !current || !isUntimed(activeSettings)) return;
    if (!stepsList.hidden) {
      stepsList.hidden = true;
      showStepsButton.textContent = 'Show solution';
      showStepsButton.setAttribute('aria-expanded', 'false');
      clearAlternatives();
    } else {
      const methods = stepsApi.explainMethods(current);
      fillList(stepsList, methods.primary);
      stepsList.hidden = false;
      showStepsButton.textContent = 'Hide solution';
      showStepsButton.setAttribute('aria-expanded', 'true');
      showAlternatives(methods.alternatives);
    }
    keepAnswerFocused();
  });

  stopButton.addEventListener('mousedown', function (event) {
    event.preventDefault();
  });

  stopButton.addEventListener('click', function () {
    if (phase === 'countdown') {
      backToWelcome();
      return;
    }
    if (phase === 'play') finish(true);
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (phase === 'countdown') {
      event.preventDefault();
      backToWelcome();
      return;
    }
    if (phase === 'play') {
      event.preventDefault();
      finish(true);
    }
  });

  againButton.addEventListener('click', backToWelcome);
})();
