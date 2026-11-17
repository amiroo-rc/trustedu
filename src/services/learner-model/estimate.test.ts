import { describe, expect, it } from 'vitest';
import type { DistributiveOmit, InteractionEvent } from '@/domain/types';
import { createSeed } from '../repository/seed';
import { BKT_PARAMS, bktUpdate, estimateLearnerState } from './estimate';
import { selectNextTask } from './policy';

let n = 0;
function ev(e: DistributiveOmit<InteractionEvent, 'id' | 'studentId' | 'sessionId' | 'skill'> & { skill?: InteractionEvent['skill'] }): InteractionEvent {
  return { studentId: 's', sessionId: 'x', skill: 'fractions', id: `e${n++}`, ...e } as InteractionEvent;
}

function task(taskId: string, at: number, opts: { correct: boolean; ms: number; hintsBefore?: number; kind?: 'concept' | 'slip'; fixAfterMs?: number }) {
  const out: InteractionEvent[] = [ev({ type: 'task_shown', taskId, at })];
  for (let h = 1; h <= (opts.hintsBefore ?? 0); h++) out.push(ev({ type: 'hint_requested', level: h, taskId, at: at + h * 1000 }));
  out.push(
    ev({
      type: 'answer_submitted',
      taskId,
      at: at + opts.ms,
      answer: 'x',
      correct: opts.correct,
      responseMs: opts.ms,
      firstInputMs: Math.min(opts.ms, 2000),
      attemptNo: 1,
      edits: 0,
      misconceptionKind: opts.kind,
    }),
  );
  if (opts.fixAfterMs)
    out.push(
      ev({ type: 'answer_submitted', taskId, at: at + opts.ms + opts.fixAfterMs, answer: 'y', correct: true, responseMs: opts.fixAfterMs, firstInputMs: 500, attemptNo: 2, edits: 0 }),
    );
  return out;
}

describe('bktUpdate', () => {
  it('raises mastery after a correct answer and lowers it after an error', () => {
    expect(bktUpdate(0.3, true)).toBeGreaterThan(0.3);
    expect(bktUpdate(0.7, false)).toBeLessThan(0.7);
  });
});

describe('estimateLearnerState', () => {
  it('returns a neutral estimate without data', () => {
    const snap = estimateLearnerState('s', []);
    expect(snap.primary).toBe('on_track');
    expect(snap.stats.tasks).toBe(0);
    expect(snap.mastery.fractions).toBeUndefined();
  });

  it('detects carelessness from fast, quickly fixed slips after correct work', () => {
    const ids = ['frac-1', 'frac-2', 'frac-3', 'frac-4', 'frac-5', 'frac-1', 'frac-2', 'frac-3'];
    const events = ids.flatMap((id, i) =>
      i < 3 ? task(id, i * 60_000, { correct: true, ms: 15_000 }) : task(id, i * 60_000, { correct: false, ms: 3000, kind: 'slip', fixAfterMs: 8000 }),
    );
    const snap = estimateLearnerState('s', events.map((e, i) => ({ ...e, sessionId: `s${i < 9 ? 0 : 1}` })));
    expect(snap.primary).toBe('carelessness');
    expect(snap.states.carelessness.evidence.map((e) => e.code)).toContain('fast_errors');
  });

  it('detects a knowledge gap from slow conceptual errors with deep hints', () => {
    const events = ['frac-1', 'frac-2', 'frac-3', 'frac-4', 'frac-5'].flatMap((id, i) => [
      ...task(id, i * 120_000, { correct: false, ms: 70_000, kind: 'concept' }),
      ev({ type: 'hint_requested', level: 1, taskId: id, at: i * 120_000 + 80_000 }),
      ev({ type: 'hint_requested', level: 2, taskId: id, at: i * 120_000 + 90_000 }),
    ]);
    const snap = estimateLearnerState('s', events);
    expect(snap.primary).toBe('knowledge_gap');
    expect(snap.recommendation.support).toBe('worked_example');
  });

  it('picks up anxious language in tutor messages', () => {
    const events = [
      ...task('frac-1', 0, { correct: true, ms: 70_000, hintsBefore: 1 }),
      ev({ type: 'tutor_message', role: 'student', text: 'Ich kann das nicht, ich hab Angst', taskId: 'frac-2', at: 100_000 }),
      ...task('frac-2', 90_000, { correct: false, ms: 90_000, hintsBefore: 1 }),
      ...task('frac-3', 200_000, { correct: true, ms: 80_000, hintsBefore: 1 }),
      ev({ type: 'task_shown', taskId: 'frac-4', at: 300_000 }),
      ev({ type: 'task_skipped', taskId: 'frac-4', at: 360_000 }),
    ];
    const snap = estimateLearnerState('s', events);
    expect(snap.primary).toBe('anxiety');
    expect(snap.states.anxiety.evidence[0].code).toBe('affect_language');
  });
});

describe('simulated class', () => {
  it('produces a realistic mix of learner states from raw events', () => {
    const seed = createSeed(Date.UTC(2026, 10, 17));
    const states = seed.students
      .filter((s) => !s.isLive)
      .map((s) => estimateLearnerState(s.id, seed.events.filter((e) => e.studentId === s.id)).primary);
    const distinct = new Set(states);
    expect(distinct.size).toBeGreaterThanOrEqual(3);
  });
});

describe('selectNextTask', () => {
  it('starts beginners at level 1 and avoids repeating tasks', () => {
    const first = selectNextTask('equations', null, new Set());
    expect(first?.task.difficulty).toBe(1);
    const second = selectNextTask('equations', null, new Set([first!.task.id]));
    expect(second?.task.id).not.toBe(first?.task.id);
  });

  it('uses the prior mastery when there is no snapshot', () => {
    expect(selectNextTask('percent', null, new Set())?.mastery).toBe(BKT_PARAMS.pInit);
  });
});
