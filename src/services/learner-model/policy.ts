import { tasksForSkill } from '@/content';
import type { Difficulty, LearnerSnapshot, SkillId, SupportMode, Task } from '@/domain/types';
import { BKT_PARAMS } from './estimate';

export function targetDifficulty(mastery: number, support: SupportMode): Difficulty {
  let d = mastery < 0.45 ? 1 : mastery < 0.75 ? 2 : 3;
  if (support === 'encouragement' || support === 'worked_example') d -= 1;
  if (support === 'challenge') d += 1;
  return Math.min(3, Math.max(1, d)) as Difficulty;
}

export interface TaskChoice {
  task: Task;
  target: Difficulty;
  mastery: number;
  support: SupportMode;
}

/**
 * Picks the next task: nearest to the target difficulty for the student's
 * current mastery and state, preferring tasks not yet seen or solved.
 */
export function selectNextTask(
  skill: SkillId,
  snapshot: LearnerSnapshot | null,
  seenThisSession: ReadonlySet<string>,
  solvedEver: ReadonlySet<string> = new Set(),
): TaskChoice | null {
  const all = tasksForSkill(skill);
  if (!all.length) return null;
  const mastery = snapshot?.mastery[skill] ?? BKT_PARAMS.pInit;
  const support = snapshot?.recommendation.support ?? 'standard';
  const target = targetDifficulty(mastery, support);

  let pool = all.filter((t) => !seenThisSession.has(t.id));
  if (!pool.length) pool = all;

  const scored = pool
    .map((task, i) => ({ task, score: Math.abs(task.difficulty - target) * 10 + (solvedEver.has(task.id) ? 4 : 0) + i * 0.01 }))
    .sort((a, b) => a.score - b.score);

  return { task: scored[0].task, target, mastery, support };
}
