(function (global) {
  'use strict';

  function parseInteger(value) {
    if (typeof value === 'number') {
      return Number.isSafeInteger(value) ? value : null;
    }
    if (typeof value !== 'string') return null;
    const text = value.trim();
    if (!/^-?\d+$/.test(text)) return null;
    const number = Number(text);
    return Number.isSafeInteger(number) ? number : null;
  }

  function readRange(minA, maxA, minB, maxB, label) {
    const leftMin = parseInteger(minA);
    const leftMax = parseInteger(maxA);
    const rightMin = parseInteger(minB);
    const rightMax = parseInteger(maxB);
    if (leftMin === null || leftMax === null || rightMin === null || rightMax === null) {
      return { ok: false, error: label + ' ranges have to be whole numbers.' };
    }
    if (leftMin > leftMax || rightMin > rightMax) {
      return { ok: false, error: label + ' minimum cannot be above the maximum.' };
    }
    return {
      ok: true,
      range: { leftMin: leftMin, leftMax: leftMax, rightMin: rightMin, rightMax: rightMax },
    };
  }

  function corners(range) {
    return [
      [range.leftMin, range.rightMin],
      [range.leftMin, range.rightMax],
      [range.leftMax, range.rightMin],
      [range.leftMax, range.rightMax],
    ];
  }

  function sumsAreSafe(range) {
    return corners(range).every(function (pair) {
      return Number.isSafeInteger(pair[0] + pair[1]);
    });
  }

  function productsAreSafe(range) {
    return corners(range).every(function (pair) {
      const product = pair[0] * pair[1];
      if (!Number.isSafeInteger(product)) return false;
      if (pair[0] === 0) return product === 0;
      return product / pair[0] === pair[1];
    });
  }

  function readMode(input) {
    if (input.mode === 'timed' || input.mode === 'zen' || input.mode === 'focus') {
      return input.mode;
    }
    if (input.mode !== undefined && input.mode !== null && input.mode !== '') {
      return null;
    }
    const zen = Boolean(input.zen);
    const focus = Boolean(input.focus);
    if (zen && focus) return null;
    if (focus) return 'focus';
    if (zen) return 'zen';
    return 'timed';
  }

  function validateSettings(input) {
    const add = Boolean(input.add);
    const sub = Boolean(input.sub);
    const mul = Boolean(input.mul);
    const div = Boolean(input.div);
    const mode = readMode(input);

    if (!add && !sub && !mul && !div) {
      return { ok: false, error: 'Pick at least one operation.' };
    }

    let addition = null;
    if (add || sub) {
      const parsed = readRange(
        input.addLeftMin,
        input.addLeftMax,
        input.addRightMin,
        input.addRightMax,
        'Addition'
      );
      if (!parsed.ok) return parsed;
      if (!sumsAreSafe(parsed.range)) {
        return { ok: false, error: 'Those numbers are too large to add exactly.' };
      }
      addition = parsed.range;
    }

    let multiplication = null;
    if (mul || div) {
      const parsed = readRange(
        input.mulLeftMin,
        input.mulLeftMax,
        input.mulRightMin,
        input.mulRightMax,
        'Multiplication'
      );
      if (!parsed.ok) return parsed;
      if (!productsAreSafe(parsed.range)) {
        return { ok: false, error: 'Those numbers are too large to multiply exactly.' };
      }
      if (div && parsed.range.leftMin === 0 && parsed.range.leftMax === 0) {
        return { ok: false, error: 'Division needs a divisor other than 0.' };
      }
      multiplication = parsed.range;
    }

    if (mode === null) {
      return { ok: false, error: 'Pick one mode.' };
    }

    const allowed = [30, 60, 120, 300, 600];
    const parsedDuration = parseInteger(input.duration);
    const durationIsKnown = parsedDuration !== null && allowed.indexOf(parsedDuration) !== -1;
    const untimed = mode === 'zen' || mode === 'focus';
    if (!untimed && !durationIsKnown) {
      return { ok: false, error: 'Duration is not one of the choices.' };
    }

    return {
      ok: true,
      settings: {
        add: add,
        sub: sub,
        mul: mul,
        div: div,
        zen: mode === 'zen',
        focus: mode === 'focus',
        duration: durationIsKnown ? parsedDuration : 120,
        addition: addition,
        multiplication: multiplication,
      },
    };
  }

  function randInt(min, max, rng) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function randNonZero(min, max, rng) {
    const span = max - min + 1;
    const includesZero = min <= 0 && max >= 0;
    const choices = includesZero ? span - 1 : span;
    if (choices <= 0) {
      throw new Error('No divisor other than 0.');
    }
    let value = min + Math.floor(rng() * choices);
    if (includesZero && value >= 0) value += 1;
    return value;
  }

  function formatSigned(number) {
    if (number < 0) return '\u2212' + String(Math.abs(number));
    return String(number);
  }

  function formatOperand(number, leading) {
    const text = formatSigned(number);
    if (number < 0 && !leading) return '(' + text + ')';
    return text;
  }

  function spanCount(min, max) {
    return max - min + 1;
  }

  function problemVariety(settings) {
    let count = 0;
    if (settings.add || settings.sub) {
      const range = settings.addition;
      const pairs = spanCount(range.leftMin, range.leftMax) * spanCount(range.rightMin, range.rightMax);
      if (settings.add) count += pairs;
      if (settings.sub) count += pairs;
    }
    if (settings.mul || settings.div) {
      const range = settings.multiplication;
      const left = spanCount(range.leftMin, range.leftMax);
      const right = spanCount(range.rightMin, range.rightMax);
      if (settings.mul) count += left * right;
      if (settings.div) {
        const includesZero = range.leftMin <= 0 && range.leftMax >= 0;
        count += (left - (includesZero ? 1 : 0)) * right;
      }
    }
    return count;
  }

  function drawProblem(settings, random) {
    const ops = [];
    if (settings.add) ops.push('add');
    if (settings.sub) ops.push('sub');
    if (settings.mul) ops.push('mul');
    if (settings.div) ops.push('div');
    if (ops.length === 0) {
      throw new Error('No operations are enabled.');
    }
    const op = ops[Math.floor(random() * ops.length)];

    if (op === 'add' || op === 'sub') {
      const range = settings.addition;
      const left = randInt(range.leftMin, range.leftMax, random);
      const right = randInt(range.rightMin, range.rightMax, random);
      if (op === 'add') {
        return {
          op: op,
          left: left,
          right: right,
          answer: left + right,
          prompt: formatOperand(left, true) + ' + ' + formatOperand(right, false),
        };
      }
      return {
        op: op,
        left: left,
        right: right,
        answer: right,
        prompt: formatOperand(left + right, true) + ' \u2212 ' + formatOperand(left, false),
      };
    }

    const range = settings.multiplication;
    const left = op === 'div'
      ? randNonZero(range.leftMin, range.leftMax, random)
      : randInt(range.leftMin, range.leftMax, random);
    const right = randInt(range.rightMin, range.rightMax, random);
    if (op === 'mul') {
      return {
        op: op,
        left: left,
        right: right,
        answer: left * right,
        prompt: formatOperand(left, true) + ' \u00d7 ' + formatOperand(right, false),
      };
    }
    return {
      op: op,
      left: left,
      right: right,
      answer: right,
      prompt: formatOperand(left * right, true) + ' \u00f7 ' + formatOperand(left, false),
    };
  }

  const REDRAW_LIMIT = 64;

  function generateProblem(settings, rng, previous) {
    const random = rng || Math.random;
    let problem = drawProblem(settings, random);
    if (!previous || problem.prompt !== previous.prompt || problemVariety(settings) <= 1) {
      return problem;
    }
    for (let attempt = 0; attempt < REDRAW_LIMIT; attempt += 1) {
      problem = drawProblem(settings, random);
      if (problem.prompt !== previous.prompt) return problem;
    }
    return problem;
  }

  function classifyAnswer(typed, answer) {
    const target = String(answer);
    const text = String(typed);
    if (text === target) return 'exact';
    if (target.startsWith(text)) return 'prefix';
    return 'wrong';
  }

  const FOCUS_BLOCK = 50;
  const FOCUS_REPLAY = 10;

  function createFocusSession() {
    return { block: [], queue: [], replaying: false };
  }

  function copyProblem(problem) {
    return {
      op: problem.op,
      left: problem.left,
      right: problem.right,
      answer: problem.answer,
      prompt: problem.prompt,
    };
  }

  function slowestProblems(block) {
    const ranked = block.map(function (entry, index) {
      return { problem: entry.problem, timeMs: entry.timeMs, index: index };
    });
    ranked.sort(function (left, right) {
      if (left.timeMs !== right.timeMs) return right.timeMs - left.timeMs;
      return left.index - right.index;
    });
    const picked = [];
    const count = Math.min(FOCUS_REPLAY, ranked.length);
    for (let i = 0; i < count; i += 1) {
      picked.push(copyProblem(ranked[i].problem));
    }
    return picked;
  }

  function recordFocusSolve(session, problem, timeMs) {
    if (session.replaying) {
      if (session.queue.length === 0) session.replaying = false;
      return;
    }
    session.block.push({
      problem: copyProblem(problem),
      timeMs: timeMs,
    });
    if (session.block.length === FOCUS_BLOCK) {
      session.queue = slowestProblems(session.block);
      session.block = [];
      session.replaying = true;
    }
  }

  function nextFocusProblem(session, settings, rng, previous) {
    if (session.replaying) return session.queue.shift();
    return generateProblem(settings, rng, previous);
  }

  const NUMERIC_TIER_MAX = {
    '2': 100,
    '3': 1000,
    '4': 10000,
    '5': 100000,
    '6': 1000000,
  };

  function tierMax(code, operation) {
    if (code === 'B') return operation === 'mul' ? 12 : 20;
    return NUMERIC_TIER_MAX[code];
  }

  function makeLevel(id, label, addLeft, addRight, mulLeft, mulRight) {
    return {
      id: id,
      label: label,
      addLeftMin: 2,
      addLeftMax: tierMax(addLeft, 'add'),
      addRightMin: 2,
      addRightMax: tierMax(addRight, 'add'),
      mulLeftMin: 2,
      mulLeftMax: tierMax(mulLeft, 'mul'),
      mulRightMin: 2,
      mulRightMax: tierMax(mulRight, 'mul'),
    };
  }

  const difficultyLevels = [
    makeLevel('b2-bb', 'Shikome', 'B', '2', 'B', 'B'),
    makeLevel('22-b2', 'Magatsuhi', '2', '2', 'B', '2'),
    makeLevel('23-22', 'Izunome', '2', '3', '2', '2'),
    makeLevel('33-23', 'Naobi', '3', '3', '2', '3'),
    makeLevel('34-33', 'Tsukuyomi', '3', '4', '3', '3'),
    makeLevel('44-34', 'Susanoo', '4', '4', '3', '4'),
    makeLevel('45-44', 'Izanagi', '4', '5', '4', '4'),
    makeLevel('55-45', 'Izanami', '5', '5', '4', '5'),
    makeLevel('56-55', 'Amaterasu', '5', '6', '5', '5'),
  ];

  const RANGE_KEYS = [
    'addLeftMin',
    'addLeftMax',
    'addRightMin',
    'addRightMax',
    'mulLeftMin',
    'mulLeftMax',
    'mulRightMin',
    'mulRightMax',
  ];

  function matchDifficulty(input) {
    if (!input) return 'custom';
    const parsed = {};
    for (let i = 0; i < RANGE_KEYS.length; i += 1) {
      const value = parseInteger(input[RANGE_KEYS[i]]);
      if (value === null) return 'custom';
      parsed[RANGE_KEYS[i]] = value;
    }
    for (let i = 0; i < difficultyLevels.length; i += 1) {
      const level = difficultyLevels[i];
      let same = true;
      for (let k = 0; k < RANGE_KEYS.length; k += 1) {
        if (parsed[RANGE_KEYS[k]] !== level[RANGE_KEYS[k]]) {
          same = false;
          break;
        }
      }
      if (same) return level.id;
    }
    return 'custom';
  }

  const api = {
    validateSettings: validateSettings,
    generateProblem: generateProblem,
    classifyAnswer: classifyAnswer,
    createFocusSession: createFocusSession,
    recordFocusSolve: recordFocusSolve,
    nextFocusProblem: nextFocusProblem,
    difficultyLevels: difficultyLevels,
    matchDifficulty: matchDifficulty,
  };

  if (typeof module === 'object' && module.exports) {
    module.exports = api;
  }
  global.YomimathLogic = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
