'use strict';

var assert = require('assert');
var steps = require('./steps.js');
var logic = require('./logic.js');

var explain = steps.explain;
var explainTrick = steps.explainTrick;
var explainMethods = steps.explainMethods;
var REFUSAL = 'Steps are not available for this problem.';
var passed = 0;
var failed = 0;

function problem(op, left, right) {
  var answer = right;
  if (op === 'add') answer = left + right;
  else if (op === 'mul') answer = left * right;
  return { op: op, left: left, right: right, answer: answer };
}

function truth(item) {
  if (item.op === 'add') return item.left + item.right;
  if (item.op === 'sub') return item.right;
  if (item.op === 'mul') return item.left * item.right;
  return item.right;
}

function same(name, actual, expected) {
  try {
    assert.deepStrictEqual(actual, expected);
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log('FAIL ' + name);
    console.log(actual.join('\n'));
    console.log('--- expected ---');
    console.log(expected.join('\n'));
  }
}

function refusal(name, item) {
  same(name, explain(item), [REFUSAL]);
}

function hintOk(item) {
  var lines = explain(item);
  if (!lines || lines.length === 0) throw new Error('empty hint');
  if (lines.length === 1 && lines[0] === REFUSAL) {
    throw new Error('refused ' + item.op + ' ' + item.left + ' ' + item.right);
  }
  var answer = truth(item);
  if (lines[lines.length - 1] !== 'Answer: ' + answer + '.') {
    throw new Error('answer ' + lines[lines.length - 1] + ' for ' + answer);
  }
  for (var i = 0; i < lines.length; i += 1) {
    if (typeof lines[i] !== 'string' || lines[i].length === 0) throw new Error('blank line');
    if (!/\.$/.test(lines[i])) throw new Error('missing period: ' + lines[i]);
  }
  var body = lines.slice(0, -1).join('\n');
  if (item.op === 'mul') {
    var units = (item.left % 10) * (item.right % 10);
    if (answer % 10 !== units % 10) throw new Error('units');
  }
  return body;
}

same('47+32', explain(problem('add', 47, 32)), [
  'Left to right.',
  'Break 32 into 30 and 2.',
  '47 + 30 = 77.',
  '77 + 2 = 79.',
  'Answer: 79.',
]);

same('68+45', explain(problem('add', 68, 45)), [
  'Left to right.',
  'Break 45 into 40 and 5.',
  '68 + 40 = 108.',
  '108 + 5 = 113.',
  'Answer: 113.',
]);

same('68+45 alternative', explainMethods(problem('add', 68, 45)).alternatives, [
  [
    'Round up.',
    '68 is 2 under 70.',
    '45 + 70 = 115.',
    '115 \u2212 2 = 113.',
    'Answer: 113.',
  ],
]);

same('54-28', explain(problem('sub', 28, 26)), [
  'Round up.',
  '28 is 2 under 30.',
  '54 \u2212 30 = 24.',
  '24 + 2 = 26.',
  'Answer: 26.',
]);

same('11x85', explain(problem('mul', 11, 85)), [
  'Left to right.',
  'Break 11 into 10 and 1.',
  'Append a zero to 85: 850.',
  '85 \u00d7 1 = 85.',
  'Break 85 into 80 and 5.',
  '850 + 80 = 930.',
  '930 + 5 = 935.',
  'Answer: 935.',
]);

same('11x85 trick', explainTrick(problem('mul', 11, 85)), [
  'Multiplication by 11.',
  'Start from the end of the multiplied number.',
  'Write 5.',
  '5 + 8 = 13, so write 3 and hold 1.',
  '8 + 1 = 9.',
  'The digits are 9, 3, 5.',
  'Answer: 935.',
]);

same('12x23', explain(problem('mul', 12, 23)), [
  'Left to right.',
  'Break 12 into 10 and 2.',
  'Append a zero to 23: 230.',
  'Break 23 into 20 and 3.',
  '2 \u00d7 2 = 4.',
  'Append a zero to 4: 40.',
  '2 \u00d7 3 = 6.',
  '40 + 6 = 46.',
  'Break 46 into 40 and 6.',
  '230 + 40 = 270.',
  '270 + 6 = 276.',
  'Answer: 276.',
]);

same('100-37', explain(problem('sub', 37, 63)), [
  'Complement.',
  '9 \u2212 3 = 6.',
  '10 \u2212 7 = 3.',
  'The complement is 63.',
  'Answer: 63.',
]);

same('759+496', explain(problem('add', 759, 496)), [
  'Round up.',
  '496 is 4 under 500.',
  '759 + 500 = 1259.',
  '1259 \u2212 4 = 1255.',
  'Answer: 1255.',
]);

same('86-25', explain(problem('sub', 25, 61)), [
  'Left to right.',
  'Break 25 into 20 and 5.',
  '86 \u2212 20 = 66.',
  '66 \u2212 5 = 61.',
  'Answer: 61.',
]);

same('7x69', explain(problem('mul', 7, 69)), [
  'Round up.',
  '69 is 1 under 70.',
  '7 \u00d7 7 = 49.',
  'Append a zero to 49: 490.',
  '7 \u00d7 1 = 7.',
  '490 \u2212 7 = 483.',
  'Answer: 483.',
]);

same('11x7', explain(problem('mul', 11, 7)), [
  'Left to right.',
  'Break 11 into 10 and 1.',
  'Append a zero to 7: 70.',
  '7 \u00d7 1 = 7.',
  '70 + 7 = 77.',
  'Answer: 77.',
]);

same('11x7 trick', explainTrick(problem('mul', 11, 7)), [
  'Multiplication by 11.',
  'Start from the end of the multiplied number.',
  'Repeat 7: 77.',
  'Answer: 77.',
]);

same('35div7', explain(problem('div', 7, 5)), [
  'Left to right.',
  '7 \u00d7 5 = 35, so 35 \u00f7 7 = 5.',
  'Answer: 5.',
]);

same('590div10 halve', explainMethods(problem('div', 10, 59)).alternatives[0], [
  'Halve.',
  '5 is odd, so write 2 and the next digit starts 10 higher.',
  '10 + 9 = 19, and 19 is odd, so write 9 and the next digit starts 10 higher.',
  '10 + 0 = 10, and 10 \u00f7 2 = 5.',
  'The digits are 2, 9, 5.',
  'Divide 295 by 5.',
  '5 into 2 is 0.',
  'Bring down 9: 29.',
  '5 into 29: 5 \u00d7 5 = 25, and 5 \u00d7 6 = 30 is too big, so 5.',
  '29 \u2212 25 = 4.',
  'Bring down 5: 45.',
  '5 into 45: 5 \u00d7 9 = 45, so 9.',
  '45 \u2212 45 = 0.',
  'The first digit is 0, so the digits are 5 and 9.',
  'Answer: 59.',
]);

same('96div4 halve', explainMethods(problem('div', 4, 24)).alternatives[0], [
  'Halve.',
  '9 is odd, so write 4 and the next digit starts 10 higher.',
  '10 + 6 = 16, and 16 \u00f7 2 = 8.',
  'The digits are 4 and 8.',
  'Halve 48.',
  '4 \u00f7 2 = 2.',
  '8 \u00f7 2 = 4.',
  'The digits are 2 and 4.',
  'Answer: 24.',
]);

same('14div14 halve', explainMethods(problem('div', 14, 1)).primary, [
  'Halve.',
  '1 is odd, so write 0 and the next digit starts 10 higher.',
  '10 + 4 = 14, and 14 \u00f7 2 = 7.',
  'The first digit is 0, so the digits are 7.',
  'Divide 7 by 7.',
  '7 \u00d7 1 = 7, so 7 \u00f7 7 = 1.',
  'Answer: 1.',
]);

same('7x40', explain(problem('mul', 7, 40)), [
  'Left to right.',
  '7 \u00d7 4 = 28.',
  'Append a zero to 28: 280.',
  'Answer: 280.',
]);

same('11x10', explain(problem('mul', 11, 10)), [
  'Left to right.',
  'Append a zero to 11: 110.',
  'Answer: 110.',
]);

same('11x100', explain(problem('mul', 11, 100)), [
  'Left to right.',
  'Append two zeros to 11: 1100.',
  'Answer: 1100.',
]);

same('11x10 no trick', explainTrick(problem('mul', 11, 10)), null);
same('11x100 no trick', explainTrick(problem('mul', 11, 100)), null);

same('12x25', explain(problem('mul', 12, 25)), [
  'Left to right.',
  'Break 12 into 10 and 2.',
  'Append a zero to 25: 250.',
  'Break 25 into 20 and 5.',
  '2 \u00d7 2 = 4.',
  'Append a zero to 4: 40.',
  '2 \u00d7 5 = 10.',
  '40 + 10 = 50.',
  '250 + 50 = 300.',
  'Answer: 300.',
]);

same('12x25 trick', explainTrick(problem('mul', 12, 25)), [
  'Multiplication by 25.',
  'Append two zeros to 12: 1200.',
  'Half of 1200 is 600.',
  'Half of 600 is 300.',
  'Answer: 300.',
]);

same('25x10 no trick', explainTrick(problem('mul', 25, 10)), null);

same('8x75', explain(problem('mul', 8, 75)), [
  'Left to right.',
  'Break 75 into 70 and 5.',
  '8 \u00d7 7 = 56.',
  'Append a zero to 56: 560.',
  '8 \u00d7 5 = 40.',
  '560 + 40 = 600.',
  'Answer: 600.',
]);

same('8x75 alternatives', explainMethods(problem('mul', 8, 75)).alternatives, [
  [
    'Split into one-digit factors.',
    'Break 75 into 5, 5, and 3.',
    '8 \u00d7 5 = 40.',
    '5 \u00d7 4 = 20.',
    'Append a zero to 20: 200.',
    '3 \u00d7 2 = 6.',
    'Append two zeros to 6: 600.',
    'Answer: 600.',
  ],
  [
    'Divide one factor by 2 and double the other.',
    'Divide 8 by 2 and multiply 75 by 2: 4 \u00d7 150.',
    'Break 150 into 100 and 50.',
    'Append two zeros to 4: 400.',
    '4 \u00d7 5 = 20.',
    'Append a zero to 20: 200.',
    '400 + 200 = 600.',
    'Answer: 600.',
  ],
  [
    'Round up.',
    '8 is 2 under 10.',
    'Append a zero to 75: 750.',
    'Break 75 into 70 and 5.',
    '2 \u00d7 7 = 14.',
    'Append a zero to 14: 140.',
    '2 \u00d7 5 = 10.',
    '140 + 10 = 150.',
    'Break 150 into 100 and 50.',
    '750 \u2212 100 = 650.',
    '650 \u2212 50 = 600.',
    'Answer: 600.',
  ],
]);

same('8x75 trick', explainTrick(problem('mul', 8, 75)), [
  'Split into one-digit factors.',
  'Break 75 into 5, 5, and 3.',
  '8 \u00d7 5 = 40.',
  '5 \u00d7 4 = 20.',
  'Append a zero to 20: 200.',
  '3 \u00d7 2 = 6.',
  'Append two zeros to 6: 600.',
  'Answer: 600.',
]);

same('8x7 trick', explainTrick(problem('mul', 8, 7)), [
  'Split into one-digit factors.',
  'Break 8 into 2, 2, and 2.',
  '7 \u00d7 2 = 14.',
  'Break 14 into 10 and 4.',
  'Append a zero to 2: 20.',
  '2 \u00d7 4 = 8.',
  '20 + 8 = 28.',
  'Break 28 into 20 and 8.',
  '2 \u00d7 2 = 4.',
  'Append a zero to 4: 40.',
  '2 \u00d7 8 = 16.',
  '16 + 40 = 56.',
  'Answer: 56.',
]);

same('12x8 trick', explainTrick(problem('mul', 12, 8)), [
  'Same distance from the middle.',
  '12 and 8 are both 2 from 10.',
  'Append a zero to 10: 100.',
  '2 \u00d7 2 = 4.',
  '100 \u2212 4 = 96.',
  'Answer: 96.',
]);

same('12x35', explain(problem('mul', 12, 35)), [
  'Left to right.',
  'Break 12 into 10 and 2.',
  'Append a zero to 35: 350.',
  'Break 35 into 30 and 5.',
  '2 \u00d7 3 = 6.',
  'Append a zero to 6: 60.',
  '2 \u00d7 5 = 10.',
  '60 + 10 = 70.',
  '350 + 70 = 420.',
  'Answer: 420.',
]);

same('12x35 trick', explainTrick(problem('mul', 12, 35)), [
  'Divide one factor by 2 and double the other.',
  'Divide 12 by 2 and multiply 35 by 2: 6 \u00d7 70.',
  '6 \u00d7 7 = 42.',
  'Append a zero to 42: 420.',
  'Answer: 420.',
]);

refusal('negative add', { op: 'add', left: -1, right: 4, answer: 3 });
refusal('negative sub', { op: 'sub', left: 8, right: -3, answer: -3 });
refusal('division by zero', { op: 'div', left: 0, right: 4, answer: 4 });
refusal('non-integer', { op: 'add', left: 1.5, right: 2, answer: 3.5 });
refusal('non-exact division', { op: 'div', left: 7, right: 22 / 7, answer: 22 / 7 });
refusal('unsafe product', { op: 'mul', left: 99999999, right: 99999999, answer: 0 });

function checkProperty(name, item, predicate) {
  try {
    var lines = explain(item);
    assert.ok(predicate(lines), name + '\n' + lines.join('\n'));
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log('FAIL ' + name);
    console.log(error.message);
  }
}

checkProperty('gap 3 skips round-up', problem('mul', 7, 67), function (lines) {
  return lines.join('\n').indexOf('under') === -1 && lines[lines.length - 1] === 'Answer: 469.';
});

checkProperty('gap 2 uses round-up', problem('mul', 7, 68), function (lines) {
  return lines[0] === 'Round up.' &&
    lines[1] === '68 is 2 under 70.' &&
    lines[lines.length - 1] === 'Answer: 476.';
});

checkProperty('11x19 priority', problem('mul', 11, 19), function (lines) {
  var trick = explainTrick(problem('mul', 11, 19));
  return lines[0] === 'Same first digit.' &&
    lines[1] === 'Both start with 1, and 1 + 9 = 10.' &&
    trick[0] === 'Multiplication by 11.' &&
    trick[1] === 'Start from the end of the multiplied number.' &&
    trick[2] === 'Write 9.' &&
    lines[lines.length - 1] === 'Answer: 209.';
});

checkProperty('11x314', problem('mul', 11, 314), function (lines) {
  var trick = explainTrick(problem('mul', 11, 314));
  var text = trick.join('\n');
  return text.indexOf('Write 4.') !== -1 &&
    text.indexOf('4 + 1 = 5, so write 5.') !== -1 &&
    text.indexOf('1 + 3 = 4, so write 4.') !== -1 &&
    text.indexOf('Write 3.') !== -1 &&
    text.indexOf('The digits are 3, 4, 5, 4.') !== -1 &&
    trick[trick.length - 1] === 'Answer: 3454.' &&
    lines[lines.length - 1] === 'Answer: 3454.';
});

checkProperty('11x99 extra digit', problem('mul', 11, 99), function (lines) {
  var trick = explainTrick(problem('mul', 11, 99));
  return trick.join('\n').indexOf('The digits are 1, 0, 8, 9.') !== -1 &&
    trick[trick.length - 1] === 'Answer: 1089.' &&
    lines[lines.length - 1] === 'Answer: 1089.';
});

checkProperty('11x34 no carry', problem('mul', 11, 34), function (lines) {
  var trick = explainTrick(problem('mul', 11, 34));
  var text = trick.join('\n');
  return text.indexOf('Write 4.') !== -1 &&
    text.indexOf('4 + 3 = 7, so write 7.') !== -1 &&
    text.indexOf('Write 3.') !== -1 &&
    text.indexOf('The digits are 3, 7, 4.') !== -1 &&
    trick[trick.length - 1] === 'Answer: 374.' &&
    lines[lines.length - 1] === 'Answer: 374.';
});

checkProperty('35x35 same first', problem('mul', 35, 35), function (lines) {
  return lines[0] === 'Same first digit.' &&
    lines[1] === 'Both start with 3, and 5 + 5 = 10.' &&
    lines[lines.length - 1] === 'Answer: 1225.';
});

checkProperty('12x18 same first', problem('mul', 12, 18), function (lines) {
  return lines[0] === 'Same first digit.' &&
    lines[1] === 'Both start with 1, and 2 + 8 = 10.' &&
    lines[lines.length - 1] === 'Answer: 216.';
});

var showcase = [
  ['47+32', problem('add', 47, 32)],
  ['68+45', problem('add', 68, 45)],
  ['8+47', problem('add', 8, 47)],
  ['50+37', problem('add', 50, 37)],
  ['759+496', problem('add', 759, 496)],
  ['95+8', problem('add', 95, 8)],
  ['54-28', problem('sub', 28, 26)],
  ['86-25', problem('sub', 25, 61)],
  ['100-37', problem('sub', 37, 63)],
  ['152-87', problem('sub', 87, 65)],
  ['152-98', problem('sub', 98, 54)],
  ['15-8', problem('sub', 8, 7)],
  ['200-100', problem('sub', 100, 100)],
  ['11x85', problem('mul', 11, 85)],
  ['12x23', problem('mul', 12, 23)],
  ['7x69', problem('mul', 7, 69)],
  ['7x68', problem('mul', 7, 68)],
  ['7x67', problem('mul', 7, 67)],
  ['11x7', problem('mul', 11, 7)],
  ['11x0', problem('mul', 11, 0)],
  ['11x19', problem('mul', 11, 19)],
  ['19x11', problem('mul', 19, 11)],
  ['12x18', problem('mul', 12, 18)],
  ['11x314', problem('mul', 11, 314)],
  ['11x99', problem('mul', 99, 11)],
  ['35x35', problem('mul', 35, 35)],
  ['95x95', problem('mul', 95, 95)],
  ['91x99', problem('mul', 91, 99)],
  ['7x40', problem('mul', 7, 40)],
  ['11x10', problem('mul', 11, 10)],
  ['12x12', problem('mul', 12, 12)],
  ['35/7', problem('div', 7, 5)],
  ['85/5', problem('div', 5, 17)],
  ['35/5', problem('div', 5, 7)],
  ['96/2', problem('div', 2, 48)],
  ['96/4', problem('div', 4, 24)],
  ['96/8', problem('div', 8, 12)],
  ['77/7', problem('div', 7, 11)],
  ['121/11', problem('div', 11, 11)],
  ['84/7', problem('div', 7, 12)],
  ['470/10', problem('div', 10, 47)],
  ['1200/100', problem('div', 100, 12)],
  ['36/6', problem('div', 6, 6)],
  ['72/12', problem('div', 12, 6)],
  ['48/12', problem('div', 12, 4)],
  ['100/4', problem('div', 4, 25)],
  ['134/2', problem('div', 2, 67)],
];

for (var s = 0; s < showcase.length; s += 1) {
  try {
    hintOk(showcase[s][1]);
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log('FAIL showcase ' + showcase[s][0] + ': ' + error.message);
    console.log(explain(showcase[s][1]).join('\n'));
  }
}

function mulberry32(seed) {
  var state = seed;
  return function () {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    var t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

var settings = logic.validateSettings({
  add: true,
  sub: true,
  mul: true,
  div: true,
  addLeftMin: 2,
  addLeftMax: 100,
  addRightMin: 2,
  addRightMax: 100,
  mulLeftMin: 2,
  mulLeftMax: 12,
  mulRightMin: 2,
  mulRightMax: 100,
  duration: 120,
  mode: 'timed',
}).settings;

var rng = mulberry32(20261204);
var seen = { add: 0, sub: 0, mul: 0, div: 0 };
var guard = 0;
while ((seen.add < 80 || seen.sub < 80 || seen.mul < 80 || seen.div < 80) && guard < 2000) {
  guard += 1;
  var sample = logic.generateProblem(settings, rng);
  if (seen[sample.op] >= 80) continue;
  try {
    hintOk(sample);
    seen[sample.op] += 1;
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log('FAIL sample ' + sample.op + ' ' + sample.left + ' ' + sample.right);
    console.log(error.message);
    console.log(explain(sample).join('\n'));
    if (failed > 8) break;
  }
}

var wide = [
  problem('add', 0, 0),
  problem('add', 100, 47),
  problem('add', 37, 50),
  problem('mul', 23, 100),
  problem('mul', 12, 1000),
  problem('sub', 100, 100),
  problem('div', 2, 5),
  problem('div', 8, 3),
  problem('div', 5, 1),
  problem('div', 4, 100),
  problem('mul', 9, 9),
  problem('mul', 8, 7),
  problem('add', 496, 759),
  problem('sub', 496, 4),
];
for (var w = 0; w < wide.length; w += 1) {
  try {
    hintOk(wide[w]);
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log('FAIL wide ' + JSON.stringify(wide[w]));
    console.log(error.message);
    console.log(explain(wide[w]).join('\n'));
  }
}

function check(name, actual, expected) {
  try {
    assert.deepStrictEqual(actual, expected);
    passed += 1;
  } catch (error) {
    failed += 1;
    console.log('FAIL ' + name);
    console.log(actual);
    console.log('--- expected ---');
    console.log(expected);
  }
}

function levelBounds(level) {
  return {
    addLeftMin: level.addLeftMin,
    addLeftMax: level.addLeftMax,
    addRightMin: level.addRightMin,
    addRightMax: level.addRightMax,
    mulLeftMin: level.mulLeftMin,
    mulLeftMax: level.mulLeftMax,
    mulRightMin: level.mulRightMin,
    mulRightMax: level.mulRightMax,
  };
}

var expectedLevels = [
  ['b2-bb', 'Shikome', 2, 20, 2, 100, 2, 12, 2, 12],
  ['22-b2', 'Magatsuhi', 2, 100, 2, 100, 2, 12, 2, 100],
  ['23-22', 'Izunome', 2, 100, 2, 1000, 2, 100, 2, 100],
  ['33-23', 'Naobi', 2, 1000, 2, 1000, 2, 100, 2, 1000],
  ['34-33', 'Tsukuyomi', 2, 1000, 2, 10000, 2, 1000, 2, 1000],
  ['44-34', 'Susanoo', 2, 10000, 2, 10000, 2, 1000, 2, 10000],
  ['45-44', 'Izanagi', 2, 10000, 2, 100000, 2, 10000, 2, 10000],
  ['55-45', 'Izanami', 2, 100000, 2, 100000, 2, 10000, 2, 100000],
  ['56-55', 'Amaterasu', 2, 100000, 2, 1000000, 2, 100000, 2, 100000],
];

check('difficulty level count', logic.difficultyLevels.length, expectedLevels.length);
for (var d = 0; d < expectedLevels.length; d += 1) {
  var spec = expectedLevels[d];
  var level = logic.difficultyLevels[d];
  var bounds = {
    addLeftMin: spec[2],
    addLeftMax: spec[3],
    addRightMin: spec[4],
    addRightMax: spec[5],
    mulLeftMin: spec[6],
    mulLeftMax: spec[7],
    mulRightMin: spec[8],
    mulRightMax: spec[9],
  };
  check('level ' + spec[1], {
    id: level.id,
    label: level.label,
    bounds: levelBounds(level),
  }, {
    id: spec[0],
    label: spec[1],
    bounds: bounds,
  });
  check('match ' + spec[1], logic.matchDifficulty(bounds), spec[0]);
  var near = {
    addLeftMin: bounds.addLeftMin,
    addLeftMax: bounds.addLeftMax,
    addRightMin: bounds.addRightMin,
    addRightMax: bounds.addRightMax,
    mulLeftMin: bounds.mulLeftMin,
    mulLeftMax: bounds.mulLeftMax,
    mulRightMin: bounds.mulRightMin,
    mulRightMax: bounds.mulRightMax + 1,
  };
  check('near miss ' + spec[1], logic.matchDifficulty(near), 'custom');
}
check('partial number stays custom', logic.matchDifficulty({
  addLeftMin: '2',
  addLeftMax: '10',
  addRightMin: '2',
  addRightMax: '100',
  mulLeftMin: '2',
  mulLeftMax: '12',
  mulRightMin: '2',
  mulRightMax: '100',
}), 'custom');

console.log('passed ' + passed);
console.log('failed ' + failed);
console.log('samples ' + seen.add + ' ' + seen.sub + ' ' + seen.mul + ' ' + seen.div);
if (failed > 0) process.exit(1);
