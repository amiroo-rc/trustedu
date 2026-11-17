import { describe, expect, it } from 'vitest';
import { TASKS_BY_ID } from '@/content';
import { checkAnswer, parseAnswer } from './answers';

describe('parseAnswer', () => {
  it.each([
    ['3/4', 0.75],
    ['  3 / 4 ', 0.75],
    ['1 7/8', 1.875],
    ['-4', -4],
    ['−4', -4],
    ['0,75', 0.75],
    ['75 %', 75],
    ['34 €', 34],
    ['x = 6', 6],
  ])('parses %s', (input, expected) => {
    expect(parseAnswer(input)).toBeCloseTo(expected);
  });

  it.each(['', 'abc', '3/0', '1/'])('rejects %s', (input) => {
    expect(parseAnswer(input)).toBeNull();
  });
});

describe('checkAnswer', () => {
  it('accepts equivalent fractions', () => {
    expect(checkAnswer(TASKS_BY_ID['frac-2'], '3/6').status).toBe('correct');
    expect(checkAnswer(TASKS_BY_ID['frac-2'], '0,5').status).toBe('correct');
  });

  it('recognises misconceptions and their kind', () => {
    const r = checkAnswer(TASKS_BY_ID['frac-1'], '3/8');
    expect(r.status).toBe('incorrect');
    expect(r.misconception?.kind).toBe('concept');
    expect(checkAnswer(TASKS_BY_ID['int-2'], '4').misconception?.kind).toBe('slip');
  });

  it('flags unreadable input instead of marking it wrong', () => {
    expect(checkAnswer(TASKS_BY_ID['eq-1'], 'five').status).toBe('unparseable');
  });
});
