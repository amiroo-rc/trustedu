import { describe, expect, it } from 'vitest';
import { TASKS_BY_ID } from '@/content';
import type { InteractionEvent, SkillId } from '@/domain/types';
import { idleThresholdMs } from '@/services/tutor';
import { estimateLearnerState } from './estimate';
import { SESSION_LENGTH, nextTaskInSession, planSession, type SessionProgress } from './policy';

let n = 0;
function solved(taskId: string, skill: SkillId, at: number, correct = true): InteractionEvent[] {
  const ctx = { studentId: 's1', sessionId: 'ses', taskId, skill };
  return [
    { ...ctx, id: `e${n++}`, at, type: 'task_shown' },
    { ...ctx, id: `e${n++}`, at: at + 9000, type: 'answer_submitted', answer: '1', correct, responseMs: 9000, firstInputMs: 3000, attemptNo: 1, edits: 0 },
  ];
}

const progress = (over: Partial<SessionProgress> = {}): SessionProgress => ({
  index: 0,
  seen: new Set(),
  solvedEver: new Set(),
  missStreak: 0,
  lastReason: null,
  pendingFollowUp: null,
  ...over,
});

describe('planSession', () => {
  it('gives a new student one look at every skill', () => {
    const plan = planSession(null);
    expect(plan.kind).toBe('diagnostic');
    expect(plan.slots).toHaveLength(SESSION_LENGTH);
    expect(new Set(plan.slots.map((s) => s.skill)).size).toBe(4);
  });

  it('keeps a chosen topic to that topic', () => {
    const plan = planSession(null, 'percent');
    expect(plan.slots.every((s) => s.skill === 'percent')).toBe(true);
  });

  it('mixes focus, review and an unexplored skill', () => {
    const events = [
      ...solved('int-1', 'integers', 1000),
      ...solved('int-2', 'integers', 20_000),
      ...solved('frac-1', 'fractions', 40_000, false),
      ...solved('frac-2', 'fractions', 60_000, false),
    ];
    const snapshot = estimateLearnerState('s1', events);
    const plan = planSession(snapshot);
    expect(plan.kind).toBe('adaptive');
    expect(plan.focus).toBe('fractions');
    expect(plan.slots.filter((s) => s.skill === 'fractions').length).toBeGreaterThanOrEqual(3);
    expect(plan.slots.some((s) => s.reason === 'review' && s.skill === 'integers')).toBe(true);
    expect(plan.slots.some((s) => s.reason === 'explore')).toBe(true);
  });
});

describe('nextTaskInSession', () => {
  const plan = planSession(null, 'fractions');

  it('re-tests a recognised mistake with a different task', () => {
    const failed = TASKS_BY_ID['frac-1'];
    const choice = nextTaskInSession(plan, null, progress({ index: 1, seen: new Set(['frac-1']), pendingFollowUp: { task: failed, misconceptionId: 'add-denominators' } }));
    expect(choice?.reason).toBe('followup');
    expect(choice?.task.id).not.toBe('frac-1');
    expect(choice?.task.misconceptions?.some((m) => m.id === 'add-denominators')).toBe(true);
  });

  it('offers an easy task after two misses in a row', () => {
    const choice = nextTaskInSession(plan, null, progress({ index: 2, missStreak: 2, lastReason: 'focus' }));
    expect(choice?.reason).toBe('confidence');
    expect(choice?.task.difficulty).toBe(1);
  });

  it('does not chain easy tasks', () => {
    const choice = nextTaskInSession(plan, null, progress({ index: 3, missStreak: 3, lastReason: 'confidence' }));
    expect(choice?.reason).toBe('focus');
  });
});

describe('idleThresholdMs', () => {
  it('waits longer for slow workers and less in calm mode', () => {
    expect(idleThresholdMs(null, 'standard')).toBe(35_000);
    expect(idleThresholdMs(10_000, 'standard')).toBe(25_000);
    expect(idleThresholdMs(30_000, 'standard')).toBe(48_000);
    expect(idleThresholdMs(null, 'encouragement')).toBeLessThan(35_000);
  });
});
