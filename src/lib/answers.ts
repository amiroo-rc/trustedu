import type { Misconception, Task } from '@/domain/types';

/**
 * Parses what a student typed into a number. Accepts the formats students
 * actually use in Germany and elsewhere:
 *   "3/4", "1 7/8", "-4", "−4", "0,75", "0.75", "75 %", "34 €", "x = 6"
 */
export function parseAnswer(raw: string): number | null {
  let s = raw
    .trim()
    .toLowerCase()
    .replace(/^x\s*=\s*/, '')
    .replace(/[−–—]/g, '-')
    .replace(/[€%\s]+$/g, '')
    .replace(/eur(o)?$/, '')
    .trim();

  if (!s) return null;

  // German decimal comma, but keep "1 7/8" mixed numbers intact.
  s = s.replace(/(\d),(\d)/g, '$1.$2');

  const mixed = s.match(/^(-)?(\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const [, neg, whole, n, d] = mixed;
    if (Number(d) === 0) return null;
    const value = Number(whole) + Number(n) / Number(d);
    return neg ? -value : value;
  }

  const frac = s.match(/^(-?\d+(?:\.\d+)?)\s*\/\s*(-?\d+(?:\.\d+)?)$/);
  if (frac) {
    const d = Number(frac[2]);
    if (d === 0) return null;
    return Number(frac[1]) / d;
  }

  const n = s.replace(/\s+/g, '');
  if (/^[-+]?\d*\.?\d+$/.test(n)) return Number(n);
  return null;
}

function almostEqual(a: number, b: number, tol = 1e-6): boolean {
  return Math.abs(a - b) <= tol;
}

export interface AnswerCheck {
  status: 'correct' | 'incorrect' | 'unparseable';
  misconception?: Misconception;
}

export function checkAnswer(task: Task, raw: string): AnswerCheck {
  const value = parseAnswer(raw);
  if (value === null) return { status: 'unparseable' };

  const expected = task.answer.kind === 'fraction' ? task.answer.num / task.answer.den : task.answer.value;
  const tol = task.answer.kind === 'number' ? task.answer.tolerance ?? 1e-6 : 1e-6;
  if (almostEqual(value, expected, tol)) return { status: 'correct' };

  const misconception = task.misconceptions?.find((m) =>
    m.answers.some((a) => {
      const v = parseAnswer(a);
      return v !== null && almostEqual(v, value, 0.006);
    }),
  );
  return { status: 'incorrect', misconception };
}

export function formatExpected(task: Task): string {
  const a = task.answer;
  if (a.kind === 'fraction') return `${a.num}/${a.den}`;
  return `${a.value}${a.unit ? ` ${a.unit}` : ''}`;
}
