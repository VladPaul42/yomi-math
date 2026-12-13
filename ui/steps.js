(function (global) {
  'use strict';

  var MINUS = '\u2212';
  var TIMES = '\u00d7';
  var DIV = '\u00f7';
  var REFUSAL = 'Steps are not available for this problem.';
  var NEST = 0;
  var NEST_LIMIT = 24;

  var COUNT_WORDS = [
    null,
    'a',
    'two',
    'three',
    'four',
    'five',
    'six',
    'seven',
    'eight',
    'nine',
    'ten',
    'eleven',
    'twelve',
    'thirteen',
    'fourteen',
    'fifteen',
    'sixteen',
    'seventeen',
    'eighteen',
    'nineteen',
    'twenty',
  ];

  function isWhole(number) {
    return typeof number === 'number' && Number.isSafeInteger(number) && number >= 0;
  }

  function isOneDigit(number) {
    return number >= 0 && number <= 9;
  }

  function isSinglePlace(number) {
    if (number <= 0) return false;
    var text = String(number);
    var nonzero = 0;
    for (var i = 0; i < text.length; i += 1) {
      if (text.charAt(i) !== '0') nonzero += 1;
    }
    return nonzero === 1;
  }

  function isTrivial(number) {
    return isOneDigit(number) || isSinglePlace(number);
  }

  function isPowerOfTen(number) {
    if (!isWhole(number) || number < 1) return false;
    var text = String(number);
    if (text.charAt(0) !== '1') return false;
    for (var i = 1; i < text.length; i += 1) {
      if (text.charAt(i) !== '0') return false;
    }
    return true;
  }

  function leadingDigit(number) {
    return String(Math.abs(number)).charAt(0);
  }

  function placeParts(number) {
    var text = String(number);
    var parts = [];
    for (var i = 0; i < text.length; i += 1) {
      if (text.charAt(i) === '0') continue;
      var zeros = text.length - 1 - i;
      parts.push(Number(text.charAt(i)) * Math.pow(10, zeros));
    }
    return parts;
  }

  function placeInfo(part) {
    var text = String(part);
    var k = 0;
    while (text.charAt(text.length - 1 - k) === '0') k += 1;
    return { d: Number(text.charAt(text.length - 1 - k)), k: k };
  }

  function listWithAnd(items) {
    var text = items.map(function (item) {
      return String(item);
    });
    if (text.length <= 1) return text[0] || '';
    if (text.length === 2) return text[0] + ' and ' + text[1];
    return text.slice(0, -1).join(', ') + ', and ' + text[text.length - 1];
  }

  function digitList(nums) {
    if (nums.length === 1) return String(nums[0]);
    if (nums.length === 2) return nums[0] + ' and ' + nums[1];
    return nums.join(', ');
  }

  function countWord(k) {
    if (k > 0 && k < COUNT_WORDS.length) return COUNT_WORDS[k];
    return String(k);
  }

  function shiftTen(number, k) {
    if (k === 0) return number;
    return Number(String(number) + new Array(k + 1).join('0'));
  }

  function appendLine(number, k) {
    var result = shiftTen(number, k);
    if (k === 1) return 'Append a zero to ' + number + ': ' + result + '.';
    return 'Append ' + countWord(k) + ' zeros to ' + number + ': ' + result + '.';
  }

  function dropLine(number, k) {
    var text = String(number);
    var result = text.slice(0, text.length - k);
    if (result === '') result = '0';
    if (k === 1) return 'Drop the trailing zero from ' + number + ': ' + result + '.';
    return 'Drop ' + countWord(k) + ' trailing zeros from ' + number + ': ' + result + '.';
  }

  function breakLine(number, parts) {
    return 'Break ' + number + ' into ' + listWithAnd(parts) + '.';
  }

  function eqLine(left, op, right, result) {
    return left + ' ' + op + ' ' + right + ' = ' + result + '.';
  }

  function priorityOf(name) {
    var order = [
      'Multiply by 11',
      'Multiply by 25',
      'Factor',
      'Halfway',
      'Scale',
      'Same first digit',
      'Drop trailing zero',
      'Double, then divide by 10',
      'Halve',
      'Complement',
      'Round up',
      'Left to right',
    ];
    var index = order.indexOf(name);
    return index === -1 ? order.length : index;
  }

  function preferSameName(a, b) {
    if (a.lines.length !== b.lines.length) return a.lines.length < b.lines.length ? a : b;
    if (a.name === 'Left to right') {
      if (a.onRight !== b.onRight) return a.onRight ? a : b;
      if (a.fixedAt !== b.fixedAt) return a.fixedAt < b.fixedAt ? a : b;
      return a;
    }
    if (a.fixedAt !== b.fixedAt) return a.fixedAt < b.fixedAt ? a : b;
    if (a.onRight !== b.onRight) return a.onRight ? a : b;
    return a;
  }

  function preferAny(a, b, op) {
    if (a.lines.length !== b.lines.length) return a.lines.length < b.lines.length ? a : b;
    if (op === 'add') {
      if (a.name === 'Round up' && b.name === 'Left to right') return b;
      if (b.name === 'Round up' && a.name === 'Left to right') return a;
    }
    if (op === 'sub') {
      if (a.name === 'Round up' && b.name === 'Left to right') return a;
      if (b.name === 'Round up' && a.name === 'Left to right') return b;
    }
    var aBeatsPlain = a.name !== 'Left to right' && !(op === 'add' && a.name === 'Round up');
    var bBeatsPlain = b.name !== 'Left to right' && !(op === 'add' && b.name === 'Round up');
    if (aBeatsPlain && b.name === 'Left to right') return a;
    if (bBeatsPlain && a.name === 'Left to right') return b;
    if (a.name !== 'Left to right' && b.name !== 'Left to right' && a.fixedAt !== b.fixedAt) {
      return a.fixedAt < b.fixedAt ? a : b;
    }
    if (a.onRight !== b.onRight) return a.onRight ? a : b;
    var rankA = priorityOf(a.name);
    var rankB = priorityOf(b.name);
    if (rankA !== rankB) return rankA < rankB ? a : b;
    return a;
  }

  function representatives(candidates) {
    var groups = {};
    var order = [];
    for (var i = 0; i < candidates.length; i += 1) {
      var candidate = candidates[i];
      if (!candidate || !candidate.lines || candidate.lines.length === 0) continue;
      if (!groups[candidate.name]) {
        groups[candidate.name] = [];
        order.push(candidate.name);
      }
      groups[candidate.name].push(candidate);
    }
    var reps = [];
    for (var g = 0; g < order.length; g += 1) {
      var items = groups[order[g]];
      var best = items[0];
      for (var j = 1; j < items.length; j += 1) best = preferSameName(best, items[j]);
      reps.push(best);
    }
    return reps;
  }

  function choose(candidates, op) {
    var reps = representatives(candidates);
    if (reps.length === 0) return null;
    var winner = reps[0];
    for (var r = 1; r < reps.length; r += 1) winner = preferAny(winner, reps[r], op);
    var runner = null;
    for (var k = 0; k < reps.length; k += 1) {
      if (reps[k] === winner) continue;
      runner = runner ? preferAny(runner, reps[k], op) : reps[k];
    }
    return { winner: winner, runner: runner };
  }

  function rankMethods(candidates, op) {
    var remaining = representatives(candidates);
    var ordered = [];
    while (remaining.length > 0) {
      var bestIndex = 0;
      for (var i = 1; i < remaining.length; i += 1) {
        if (preferAny(remaining[bestIndex], remaining[i], op) !== remaining[bestIndex]) bestIndex = i;
      }
      ordered.push(remaining[bestIndex]);
      remaining.splice(bestIndex, 1);
    }
    return ordered;
  }

  function finish(choice, answer) {
    if (!choice) return [REFUSAL];
    var lines = choice.winner.lines.slice();
    if (choice.runner) {
      var count = choice.runner.lines.length;
      var phrase = count === choice.winner.lines.length ? ' also takes ' : ' takes ';
      lines.push(choice.runner.name + phrase + count + ' steps.');
    }
    lines.push('Answer: ' + answer + '.');
    return lines;
  }

  function additionVariant(base, addend, onRight) {
    var total = base + addend;
    if (isTrivial(addend)) {
      return {
        name: 'Left to right',
        lines: [eqLine(base, '+', addend, total)],
        onRight: onRight,
        fixedAt: 1,
      };
    }
    var parts = placeParts(addend);
    var lines = [breakLine(addend, parts)];
    var running = base;
    var lead = leadingDigit(total);
    var fixedAt = null;
    for (var i = 0; i < parts.length; i += 1) {
      var next = running + parts[i];
      lines.push(eqLine(running, '+', parts[i], next));
      running = next;
      var rest = 0;
      for (var j = i + 1; j < parts.length; j += 1) rest += parts[j];
      if (fixedAt === null && leadingDigit(running) === lead && leadingDigit(running + rest) === lead) {
        fixedAt = lines.length;
      }
    }
    return {
      name: 'Left to right',
      lines: lines,
      onRight: onRight,
      fixedAt: fixedAt || lines.length,
    };
  }

  function additionRoundTargets(number) {
    var found = [];
    var seen = {};
    function consider(mod, maxGap) {
      if (number % mod === 0) return;
      var gap = mod - (number % mod);
      if (gap < 1 || gap > maxGap) return;
      var target = number + gap;
      if (seen[target]) return;
      if (!Number.isSafeInteger(target)) return;
      seen[target] = true;
      found.push({ target: target, gap: gap });
    }
    consider(10, 2);
    consider(100, 9);
    consider(1000, 9);
    return found;
  }

  function pushAdditionRounds(list, rounded, other, onRight) {
    var targets = additionRoundTargets(rounded);
    for (var i = 0; i < targets.length; i += 1) {
      var item = targets[i];
      var sum = other + item.target;
      if (!Number.isSafeInteger(sum)) continue;
      var lines = [rounded + ' is ' + item.gap + ' under ' + item.target + '.'];
      var added = bestAddition(other, item.target);
      lines = lines.concat(added.lines);
      var paid = bestSubtraction(sum, item.gap);
      lines = lines.concat(paid.lines);
      list.push({
        name: 'Round up',
        lines: lines,
        onRight: onRight,
        fixedAt: lines.length,
      });
    }
  }

  function additionCandidates(left, right) {
    var list = [additionVariant(left, right, true), additionVariant(right, left, false)];
    if (NEST <= NEST_LIMIT) {
      pushAdditionRounds(list, right, left, true);
      pushAdditionRounds(list, left, right, false);
    }
    return list;
  }

  function bestAddition(left, right) {
    NEST += 1;
    var winner;
    if (NEST > NEST_LIMIT) winner = preferSameName(additionVariant(left, right, true), additionVariant(right, left, false));
    else winner = choose(additionCandidates(left, right), 'add').winner;
    NEST -= 1;
    return winner;
  }

  function borrows(top, bottom) {
    return bottom % 10 > top % 10;
  }

  function subtractionLTR(top, bottom) {
    var answer = top - bottom;
    if (isTrivial(bottom)) {
      return {
        name: 'Left to right',
        lines: [eqLine(top, MINUS, bottom, answer)],
        onRight: true,
        fixedAt: 1,
      };
    }
    var parts = placeParts(bottom);
    var lines = [breakLine(bottom, parts)];
    var running = top;
    var lead = leadingDigit(answer);
    var fixedAt = null;
    for (var i = 0; i < parts.length; i += 1) {
      var next = running - parts[i];
      lines.push(eqLine(running, MINUS, parts[i], next));
      running = next;
      var rest = 0;
      for (var j = i + 1; j < parts.length; j += 1) rest += parts[j];
      var low = running - rest;
      if (fixedAt === null && low >= 0 && leadingDigit(running) === lead && leadingDigit(low) === lead) {
        fixedAt = lines.length;
      }
    }
    return {
      name: 'Left to right',
      lines: lines,
      onRight: true,
      fixedAt: fixedAt || lines.length,
    };
  }

  function subtractionRoundUp(top, bottom, target, gap) {
    var lines = [bottom + ' is ' + gap + ' under ' + target + '.'];
    var removed = bestSubtraction(top, target);
    lines = lines.concat(removed.lines);
    var after = top - target;
    var restored = bestAddition(after, gap);
    lines = lines.concat(restored.lines);
    var answer = top - bottom;
    var fixedAt = lines.length;
    if (
      leadingDigit(after) === leadingDigit(answer) &&
      leadingDigit(after + gap) === leadingDigit(answer)
    ) {
      fixedAt = 1 + removed.lines.length;
    }
    return {
      name: 'Round up',
      lines: lines,
      onRight: true,
      fixedAt: fixedAt,
    };
  }

  function complementCandidate(top, bottom) {
    var x = Math.floor(bottom / 10);
    var y = bottom % 10;
    var a = 9 - x;
    var b = 10 - y;
    var complement = a * 10 + b;
    var lines = [
      eqLine(9, MINUS, x, a),
      eqLine(10, MINUS, y, b),
      'The complement is ' + String(a) + String(b) + '.',
    ];
    if (top !== 100) {
      var rest = top - 100;
      lines.push(eqLine(top, MINUS, 100, rest));
      var added = bestAddition(rest, complement);
      lines = lines.concat(added.lines);
    }
    var answer = top - bottom;
    var fixedAt = lines.length;
    if (top === 100 && a > 0 && leadingDigit(answer) === String(a)) fixedAt = 1;
    else if (top === 100 && a === 0) fixedAt = 2;
    return {
      name: 'Complement',
      lines: lines,
      onRight: true,
      fixedAt: fixedAt,
    };
  }

  function subtractionCandidates(top, bottom) {
    var list = [subtractionLTR(top, bottom)];
    if (!borrows(top, bottom) || NEST > NEST_LIMIT) return list;
    var seen = {};
    if (bottom % 10 !== 0) {
      var gap10 = 10 - (bottom % 10);
      var target10 = bottom + gap10;
      if (top >= target10) {
        seen[target10] = true;
        list.push(subtractionRoundUp(top, bottom, target10, gap10));
      }
    }
    if (bottom % 100 !== 0) {
      var gap100 = 100 - (bottom % 100);
      var target100 = bottom + gap100;
      if (top >= target100 && !seen[target100]) {
        if (gap100 >= 1 && gap100 <= 9) {
          list.push(subtractionRoundUp(top, bottom, target100, gap100));
        } else if (gap100 >= 10 && gap100 <= 99 && bottom >= 10 && bottom <= 99 && yDigitOk(bottom)) {
          list.push(complementCandidate(top, bottom));
        }
      }
    }
    return list;
  }

  function yDigitOk(bottom) {
    return bottom % 10 !== 0;
  }

  function bestSubtraction(top, bottom) {
    NEST += 1;
    var winner;
    if (NEST > NEST_LIMIT) winner = subtractionLTR(top, bottom);
    else winner = choose(subtractionCandidates(top, bottom), 'sub').winner;
    NEST -= 1;
    return winner;
  }

  function timesPower(other, power) {
    var k = String(power).length - 1;
    if (k === 0) return { lines: [eqLine(other, TIMES, 1, other)], value: other };
    return { lines: [appendLine(other, k)], value: shiftTen(other, k) };
  }

  function multiplyPlaces(base, factor, parts) {
    var lines = [];
    if (parts.length >= 2) lines.push(breakLine(factor, parts));
    var partials = [];
    for (var i = 0; i < parts.length; i += 1) {
      var info = placeInfo(parts[i]);
      if (info.d === 1 && info.k > 0) {
        lines.push(appendLine(base, info.k));
        partials.push(shiftTen(base, info.k));
        continue;
      }
      if (info.d === 1 && info.k === 0) {
        // Nothing to append, so the identity is its own line.
        lines.push(eqLine(base, TIMES, 1, base));
        partials.push(base);
        continue;
      }
      var sub = decompose(base, info.d);
      for (var s = 0; s < sub.lines.length; s += 1) lines.push(sub.lines[s]);
      var partial = base * info.d;
      if (info.k > 0) {
        lines.push(appendLine(partial, info.k));
        partial = shiftTen(partial, info.k);
      }
      partials.push(partial);
    }
    var running = partials[0];
    for (var p = 1; p < partials.length; p += 1) {
      var added = bestAddition(running, partials[p]);
      for (var a = 0; a < added.lines.length; a += 1) lines.push(added.lines[a]);
      running += partials[p];
    }
    return { lines: lines, value: running };
  }

  function decompose(base, factor) {
    if (isOneDigit(base) && isOneDigit(factor)) {
      return { lines: [eqLine(base, TIMES, factor, base * factor)], value: base * factor };
    }
    if (isPowerOfTen(factor)) return timesPower(base, factor);
    if (isPowerOfTen(base)) return timesPower(factor, base);
    if (!isOneDigit(factor)) return multiplyPlaces(base, factor, placeParts(factor));
    return multiplyPlaces(factor, base, placeParts(base));
  }

  function shorterDecompose(left, right) {
    var breakRight = decompose(left, right);
    var breakLeft = decompose(right, left);
    if (breakRight.lines.length <= breakLeft.lines.length) return breakRight;
    return breakLeft;
  }

  function asLTR(result, onRight) {
    return {
      name: 'Left to right',
      lines: result.lines,
      onRight: onRight,
      fixedAt: result.lines.length,
    };
  }

  function ends89(number) {
    var digit = number % 10;
    return digit === 8 || digit === 9;
  }

  function mulRoundUp(factor, other, onRight) {
    var gap = 10 - (factor % 10);
    var target = factor + gap;
    var scaled = shorterDecompose(other, target);
    var pay = shorterDecompose(other, gap);
    if (!Number.isSafeInteger(scaled.value) || !Number.isSafeInteger(pay.value)) return null;
    if (!Number.isSafeInteger(scaled.value - pay.value)) return null;
    var lines = [factor + ' is ' + gap + ' under ' + target + '.'];
    lines = lines.concat(scaled.lines, pay.lines);
    var paid = bestSubtraction(scaled.value, pay.value);
    lines = lines.concat(paid.lines);
    return {
      name: 'Round up',
      lines: lines,
      onRight: onRight,
      fixedAt: lines.length,
    };
  }

  function eleven(other, onRight) {
    if (isOneDigit(other)) {
      var shown = other === 0 ? '0' : String(other) + String(other);
      return {
        name: 'Multiply by 11',
        lines: [
          'Start from the end of the multiplied number.',
          'Repeat ' + other + ': ' + shown + '.',
        ],
        onRight: onRight,
        fixedAt: 2,
        trick: true,
      };
    }
    var digits = String(other).split('').map(function (ch) {
      return Number(ch);
    });
    var lines = [];
    var fromRight = [digits[digits.length - 1]];
    lines.push('Write ' + digits[digits.length - 1] + '.');
    var carry = 0;
    for (var i = digits.length - 2; i >= 0; i -= 1) {
      var right = digits[i + 1];
      var left = digits[i];
      var value = right + left + carry;
      var digit = value % 10;
      var held = Math.floor(value / 10);
      var expr = right + ' + ' + left;
      if (carry > 0) expr += ' + ' + carry;
      expr += ' = ' + value;
      if (held === 0) lines.push(expr + ', so write ' + digit + '.');
      else lines.push(expr + ', so write ' + digit + ' and hold 1.');
      fromRight.push(digit);
      carry = held;
    }
    var lead = digits[0] + carry;
    if (carry === 0) lines.push('Write ' + digits[0] + '.');
    else lines.push(digits[0] + ' + ' + carry + ' = ' + lead + '.');
    var allDigits = [];
    if (lead >= 10) {
      String(lead).split('').forEach(function (ch) {
        allDigits.push(Number(ch));
      });
    } else {
      allDigits.push(lead);
    }
    for (var r = fromRight.length - 1; r >= 0; r -= 1) allDigits.push(fromRight[r]);
    lines.push('The digits are ' + digitList(allDigits) + '.');
    lines.unshift('Start from the end of the multiplied number.');
    return {
      name: 'Multiply by 11',
      lines: lines,
      onRight: onRight,
      fixedAt: lines.length,
      trick: true,
    };
  }

  function isPowerOfTwo(number) {
    if (!isWhole(number) || number < 1) return false;
    var rest = number;
    while (rest % 2 === 0) rest = rest / 2;
    return rest === 1;
  }

  function primeFactors(number) {
    if (!isWhole(number) || number < 4 || isPowerOfTen(number)) return null;
    if (number === 9 || number === 11 || number === 25) return null;
    if ((number % 10 === 8 || number % 10 === 9) && !isPowerOfTwo(number)) return null;
    var divisors = isPowerOfTwo(number) ? [2] : [7, 5, 3, 2];
    var factors = [];
    var rest = number;
    var index = 0;
    while (rest > 1 && index < divisors.length) {
      var divisor = divisors[index];
      if (rest % divisor === 0) {
        factors.push(divisor);
        rest = rest / divisor;
      } else {
        index += 1;
      }
    }
    if (rest !== 1 || factors.length < 2) return null;
    return factors;
  }

  function multiplyBy25(other, onRight) {
    var widened = shiftTen(other, 2);
    var half = widened / 2;
    var quarter = half / 2;
    if (!Number.isSafeInteger(widened) || !Number.isSafeInteger(half) || !Number.isSafeInteger(quarter)) {
      return null;
    }
    if (quarter !== other * 25) return null;
    var lines = [
      appendLine(other, 2),
      'Half of ' + widened + ' is ' + half + '.',
      'Half of ' + half + ' is ' + quarter + '.',
    ];
    return {
      name: 'Multiply by 25',
      lines: lines,
      onRight: onRight,
      fixedAt: lines.length,
      trick: true,
    };
  }

  function factorCandidate(split, other, onRight) {
    var factors = primeFactors(split);
    if (!factors) return null;
    var lines = [breakLine(split, factors)];
    var value = other;
    for (var i = 0; i < factors.length; i += 1) {
      var step = shorterDecompose(value, factors[i]);
      if (!step || !Number.isSafeInteger(step.value)) return null;
      for (var s = 0; s < step.lines.length; s += 1) lines.push(step.lines[s]);
      value = step.value;
    }
    if (value !== split * other) return null;
    return {
      name: 'Factor',
      lines: lines,
      onRight: onRight,
      fixedAt: lines.length,
      trick: true,
    };
  }

  function halfwayCandidate(left, right) {
    if (left % 2 !== right % 2) return null;
    if (!Number.isSafeInteger(left + right)) return null;
    var distance = Math.abs(left - right) / 2;
    if (distance < 1 || distance > 9) return null;
    var middle = (left + right) / 2;
    if (!Number.isSafeInteger(middle)) return null;
    var midSquare = shorterDecompose(middle, middle);
    var gapSquare = shorterDecompose(distance, distance);
    if (!midSquare || !gapSquare) return null;
    if (!Number.isSafeInteger(midSquare.value) || !Number.isSafeInteger(gapSquare.value)) return null;
    var difference = midSquare.value - gapSquare.value;
    if (!Number.isSafeInteger(difference) || difference !== left * right) return null;
    var removed = bestSubtraction(midSquare.value, gapSquare.value);
    if (!removed) return null;
    var lines = [left + ' and ' + right + ' are both ' + distance + ' from ' + middle + '.'];
    lines = lines.concat(midSquare.lines, gapSquare.lines, removed.lines);
    return {
      name: 'Halfway',
      lines: lines,
      onRight: true,
      fixedAt: lines.length,
      trick: true,
    };
  }

  function scaleCandidate(divided, multiplied, k, onRight) {
    if (isPowerOfTen(divided) || isPowerOfTen(multiplied)) return null;
    if (divided % k !== 0) return null;
    var grown = multiplied * k;
    var shrunk = divided / k;
    if (!Number.isSafeInteger(grown) || grown % 10 !== 0 || !Number.isSafeInteger(shrunk)) return null;
    var product = shorterDecompose(shrunk, grown);
    if (!product || !Number.isSafeInteger(product.value) || product.value !== shrunk * grown) return null;
    var lines = [
      'Divide ' +
        divided +
        ' by ' +
        k +
        ' and multiply ' +
        multiplied +
        ' by ' +
        k +
        ': ' +
        shrunk +
        ' ' +
        TIMES +
        ' ' +
        grown +
        '.',
    ];
    lines = lines.concat(product.lines);
    return {
      name: 'Scale',
      title: k === 2
        ? 'Divide one factor by 2 and double the other.'
        : 'Divide one factor by 3 and triple the other.',
      lines: lines,
      onRight: onRight,
      fixedAt: lines.length,
      trick: true,
    };
  }

  function sameFirst(left, right) {
    if (left < 10 || left > 99 || right < 10 || right > 99) return null;
    var tens = Math.floor(left / 10);
    if (tens !== Math.floor(right / 10)) return null;
    var leftUnit = left % 10;
    var rightUnit = right % 10;
    if (leftUnit + rightUnit !== 10) return null;
    var lines = ['Both start with ' + tens + ', and ' + leftUnit + ' + ' + rightUnit + ' = 10.'];
    var front;
    if (tens + 1 === 10) {
      lines.push(appendLine(tens, 1));
      front = tens * 10;
    } else {
      front = tens * (tens + 1);
      lines.push(eqLine(tens, TIMES, tens + 1, front));
    }
    var unitsProduct = leftUnit * rightUnit;
    lines.push(eqLine(leftUnit, TIMES, rightUnit, unitsProduct));
    var answer = left * right;
    if (unitsProduct < 10) {
      var chars = String(front) + '0' + String(unitsProduct);
      var nums = chars.split('').map(function (ch) {
        return Number(ch);
      });
      lines.push(unitsProduct + ' is one digit, so the digits are ' + digitList(nums) + '.');
    } else {
      lines.push('The digits are ' + front + ' followed by ' + unitsProduct + ', so ' + answer + '.');
    }
    return {
      name: 'Same first digit',
      lines: lines,
      onRight: true,
      fixedAt: lines.length,
    };
  }

  function multiplicationCandidates(left, right) {
    var list = [asLTR(decompose(right, left), false), asLTR(decompose(left, right), true)];
    if (ends89(left)) {
      var leftRound = mulRoundUp(left, right, false);
      if (leftRound) list.push(leftRound);
    }
    if (ends89(right)) {
      var rightRound = mulRoundUp(right, left, true);
      if (rightRound) list.push(rightRound);
    }
    if (left === 11 && !isPowerOfTen(right)) list.push(eleven(right, true));
    if (right === 11 && left !== 11 && !isPowerOfTen(left)) list.push(eleven(left, false));
    if (left === 25 && !isPowerOfTen(right)) list.push(multiplyBy25(right, true));
    if (right === 25 && left !== 25 && !isPowerOfTen(left)) list.push(multiplyBy25(left, false));
    var factorLeft = factorCandidate(left, right, false);
    if (factorLeft) list.push(factorLeft);
    if (right !== left) {
      var factorRight = factorCandidate(right, left, true);
      if (factorRight) list.push(factorRight);
    }
    var halfway = halfwayCandidate(left, right);
    if (halfway) list.push(halfway);
    var scaleLeft2 = scaleCandidate(left, right, 2, false);
    if (scaleLeft2) list.push(scaleLeft2);
    var scaleLeft3 = scaleCandidate(left, right, 3, false);
    if (scaleLeft3) list.push(scaleLeft3);
    if (right !== left) {
      var scaleRight2 = scaleCandidate(right, left, 2, true);
      if (scaleRight2) list.push(scaleRight2);
      var scaleRight3 = scaleCandidate(right, left, 3, true);
      if (scaleRight3) list.push(scaleRight3);
    }
    var same = sameFirst(left, right);
    if (same) list.push(same);
    return list;
  }

  function digitsSummary(digits, asFinal) {
    if (digits.length < 2) return null;
    var index = 0;
    while (index < digits.length - 1 && digits[index] === 0) index += 1;
    var significant = digits.slice(index);
    var list = digitList(significant);
    if (index === 0) return 'The digits are ' + list + '.';
    var zeroWord = index === 1 ? 'The first digit is 0' : 'The first digits are 0';
    if (asFinal && significant.length === 1) return zeroWord + ', so the answer is ' + significant[0] + '.';
    return zeroWord + ', so the digits are ' + list + '.';
  }

  function halveOnce(number) {
    var digits = String(number).split('').map(function (ch) {
      return Number(ch);
    });
    var lines = [];
    var out = [];
    var incoming = false;
    for (var i = 0; i < digits.length; i += 1) {
      var digit = digits[i];
      if (!incoming) {
        if (digit % 2 === 0) {
          lines.push(digit + ' ' + DIV + ' 2 = ' + digit / 2 + '.');
          out.push(digit / 2);
        } else {
          var oddHalf = Math.floor(digit / 2);
          lines.push(digit + ' is odd, so write ' + oddHalf + ' and the next digit starts 10 higher.');
          out.push(oddHalf);
          incoming = true;
        }
      } else {
        var total = 10 + digit;
        if (total % 2 === 0) {
          lines.push('10 + ' + digit + ' = ' + total + ', and ' + total + ' ' + DIV + ' 2 = ' + total / 2 + '.');
          out.push(total / 2);
          incoming = false;
        } else {
          var mixedHalf = Math.floor(total / 2);
          lines.push(
            '10 + ' + digit + ' = ' + total + ', and ' + total + ' is odd, so write ' + mixedHalf + ' and the next digit starts 10 higher.'
          );
          out.push(mixedHalf);
          incoming = true;
        }
      }
    }
    return { lines: lines, digits: out };
  }

  function halveTimes(number, times, finishes) {
    var lines = [];
    var value = number;
    for (var t = 0; t < times; t += 1) {
      if (t > 0) lines.push('Halve ' + value + '.');
      var pass = halveOnce(value);
      for (var i = 0; i < pass.lines.length; i += 1) lines.push(pass.lines[i]);
      var summary = digitsSummary(pass.digits, finishes && t === times - 1);
      if (summary) lines.push(summary);
      value = value / 2;
    }
    return { lines: lines, value: value };
  }

  function halveCandidate(dividend, divisor) {
    var reduced = divisor;
    var times = 0;
    while (reduced % 2 === 0) {
      reduced = reduced / 2;
      times += 1;
    }
    if (times < 1) return null;
    var halved = halveTimes(dividend, times, reduced === 1);
    var lines = halved.lines.slice();
    if (reduced !== 1) {
      var innerChoice = choose(divisionCandidates(halved.value, reduced), 'div');
      if (!innerChoice) return null;
      lines.push('Divide ' + halved.value + ' by ' + reduced + '.');
      lines = lines.concat(innerChoice.winner.lines);
    }
    return {
      name: 'Halve',
      lines: lines,
      onRight: false,
      fixedAt: lines.length,
    };
  }

  function doubleCandidate(dividend) {
    var doubled = dividend * 2;
    if (!Number.isSafeInteger(doubled) || doubled % 10 !== 0) return null;
    var prod = shorterDecompose(dividend, 2);
    var lines = prod.lines.slice();
    lines.push('Drop the trailing zero: ' + doubled / 10 + '.');
    return {
      name: 'Double, then divide by 10',
      lines: lines,
      onRight: false,
      fixedAt: lines.length,
    };
  }

  function shortDivision(dividend, divisor) {
    if (dividend === 0) {
      return [divisor + ' into 0 is 0.', 'The digits are 0.'];
    }
    var digits = String(dividend).split('').map(function (ch) {
      return Number(ch);
    });
    var lines = [];
    var current = 0;
    var quotientDigits = [];
    for (var i = 0; i < digits.length; i += 1) {
      if (i === 0) current = digits[0];
      else {
        current = current * 10 + digits[i];
        lines.push('Bring down ' + digits[i] + ': ' + current + '.');
      }
      var q = Math.floor(current / divisor);
      if (q > 9) q = 9;
      if (q === 0) {
        lines.push(divisor + ' into ' + current + ' is 0.');
        quotientDigits.push(0);
        continue;
      }
      var prod = q * divisor;
      if (prod === current) {
        lines.push(
          divisor + ' into ' + current + ': ' + divisor + ' ' + TIMES + ' ' + q + ' = ' + prod + ', so ' + q + '.'
        );
      } else if (q < 9) {
        var next = (q + 1) * divisor;
        lines.push(
          divisor +
            ' into ' +
            current +
            ': ' +
            divisor +
            ' ' +
            TIMES +
            ' ' +
            q +
            ' = ' +
            prod +
            ', and ' +
            divisor +
            ' ' +
            TIMES +
            ' ' +
            (q + 1) +
            ' = ' +
            next +
            ' is too big, so ' +
            q +
            '.'
        );
      } else {
        var tooBig = 10 * divisor;
        lines.push(
          divisor +
            ' into ' +
            current +
            ': ' +
            divisor +
            ' ' +
            TIMES +
            ' 9 = ' +
            prod +
            ', and ' +
            divisor +
            ' ' +
            TIMES +
            ' 10 = ' +
            tooBig +
            ' is too big, so 9.'
        );
      }
      var remainder = current - prod;
      lines.push(eqLine(current, MINUS, prod, remainder));
      current = remainder;
      quotientDigits.push(q);
    }
    var zeros = 0;
    while (zeros < quotientDigits.length - 1 && quotientDigits[zeros] === 0) zeros += 1;
    var significant = quotientDigits.slice(zeros);
    if (zeros > 0) {
      var zeroWord = zeros === 1 ? 'The first digit is 0' : 'The first digits are 0';
      if (significant.length === 1) lines.push(zeroWord + ', so the answer is ' + significant[0] + '.');
      else lines.push(zeroWord + ', so the digits are ' + digitList(significant) + '.');
    } else if (quotientDigits.length > 1) {
      lines.push('The digits are ' + digitList(quotientDigits) + '.');
    }
    return lines;
  }

  function divisionLtrOptions(dividend, divisor, quotient) {
    var options = [];
    if (divisor >= 2 && divisor <= 9 && quotient >= 0 && quotient <= 9) {
      options.push([
        divisor +
          ' ' +
          TIMES +
          ' ' +
          quotient +
          ' = ' +
          dividend +
          ', so ' +
          dividend +
          ' ' +
          DIV +
          ' ' +
          divisor +
          ' = ' +
          quotient +
          '.',
      ]);
    }
    if (divisor >= 2 && divisor <= 9 && isPowerOfTen(quotient) && quotient >= 10) {
      var k = String(quotient).length - 1;
      var appended = appendLine(divisor, k);
      options.push([appended.slice(0, -1) + ', so ' + dividend + ' ' + DIV + ' ' + divisor + ' = ' + quotient + '.']);
    }
    if (isPowerOfTen(divisor) && divisor >= 10) {
      options.push([dropLine(dividend, String(divisor).length - 1)]);
    }
    if (divisor === 1) options.push([dividend + ' ' + DIV + ' 1 = ' + dividend + '.']);
    options.push(shortDivision(dividend, divisor));
    var best = options[0];
    for (var i = 1; i < options.length; i += 1) {
      if (options[i].length < best.length) best = options[i];
    }
    return best;
  }

  function divisionCandidates(dividend, divisor) {
    var quotient = dividend / divisor;
    var lines = divisionLtrOptions(dividend, divisor, quotient);
    var list = [
      {
        name: 'Left to right',
        lines: lines,
        onRight: false,
        fixedAt: lines.length,
      },
    ];
    var halved = halveCandidate(dividend, divisor);
    if (halved) list.push(halved);
    if (divisor === 5) {
      var doubled = doubleCandidate(dividend);
      if (doubled) list.push(doubled);
    }
    return list;
  }

  function splitTricks(candidates) {
    var regular = [];
    var tricks = [];
    for (var i = 0; i < candidates.length; i += 1) {
      var candidate = candidates[i];
      if (candidate && candidate.trick) tricks.push(candidate);
      else regular.push(candidate);
    }
    return { regular: regular, tricks: tricks };
  }

  function refusedMethods() {
    return { primary: [REFUSAL], alternatives: [] };
  }

  function present(candidate, answer) {
    var lines = candidate.lines.slice();
    lines.unshift(trickTitle(candidate));
    lines.push('Answer: ' + answer + '.');
    return lines;
  }

  function methodsFrom(candidates, op, answer) {
    var parts = splitTricks(candidates);
    var regular = rankMethods(parts.regular, op);
    if (regular.length === 0) return refusedMethods();
    var alternatives = rankMethods(regular.slice(1).concat(parts.tricks), op);
    var lists = [];
    for (var i = 0; i < alternatives.length; i += 1) lists.push(present(alternatives[i], answer));
    return { primary: present(regular[0], answer), alternatives: lists };
  }

  function explainMethods(problem) {
    if (!problem || typeof problem !== 'object') return refusedMethods();
    var op = problem.op;
    var left = problem.left;
    var right = problem.right;
    if (op !== 'add' && op !== 'sub' && op !== 'mul' && op !== 'div') return refusedMethods();
    if (!isWhole(left) || !isWhole(right)) return refusedMethods();
    if (op === 'add') {
      var sum = left + right;
      if (!Number.isSafeInteger(sum)) return refusedMethods();
      return methodsFrom(additionCandidates(left, right), 'add', sum);
    }
    if (op === 'sub') {
      var top = left + right;
      if (!Number.isSafeInteger(top) || left > top) return refusedMethods();
      return methodsFrom(subtractionCandidates(top, left), 'sub', top - left);
    }
    if (op === 'mul') {
      var product = left * right;
      if (!Number.isSafeInteger(product) || (left !== 0 && product / left !== right)) return refusedMethods();
      return methodsFrom(multiplicationCandidates(left, right), 'mul', product);
    }
    if (left === 0) return refusedMethods();
    var dividend = left * right;
    if (!Number.isSafeInteger(dividend) || dividend / left !== right || dividend % left !== 0) {
      return refusedMethods();
    }
    return methodsFrom(divisionCandidates(dividend, left), 'div', right);
  }

  function explain(problem) {
    return explainMethods(problem).primary;
  }

  function explainTrick(problem) {
    if (!problem || typeof problem !== 'object' || problem.op !== 'mul') return null;
    var left = problem.left;
    var right = problem.right;
    if (!isWhole(left) || !isWhole(right)) return null;
    var product = left * right;
    if (!Number.isSafeInteger(product) || (left !== 0 && product / left !== right)) return null;
    var parts = splitTricks(multiplicationCandidates(left, right));
    if (parts.tricks.length === 0) return null;
    var choice = choose(parts.tricks, 'mul');
    if (!choice) return null;
    var lines = finish({ winner: choice.winner, runner: null }, product);
    lines.unshift(trickTitle(choice.winner));
    return lines;
  }

  function trickTitle(candidate) {
    if (candidate.title) return candidate.title;
    if (candidate.name === 'Multiply by 11') return 'Multiplication by 11.';
    if (candidate.name === 'Multiply by 25') return 'Multiplication by 25.';
    if (candidate.name === 'Factor') return 'Split into one-digit factors.';
    if (candidate.name === 'Halfway') return 'Same distance from the middle.';
    return candidate.name + '.';
  }

  var api = { explain: explain, explainTrick: explainTrick, explainMethods: explainMethods };

  if (typeof module === 'object' && module.exports) module.exports = api;
  global.YomimathSteps = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
