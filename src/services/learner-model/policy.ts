import { SKILLS, TASKS, tasksForSkill } from '@/content';
import type { Difficulty, LearnerSnapshot, SkillId, SupportMode, Task } from '@/domain/types';
import { BKT_PARAMS } from './estimate';

export const SESSION_LENGTH = 6;

export function targetDifficulty(mastery: number, support: SupportMode): Difficulty {
  let d = mastery < 0.45 ? 1 : mastery < 0.75 ? 2 : 3;
  if (support === 'encouragement' || support === 'worked_example') d -= 1;
  if (support === 'challenge') d += 1;
  return Math.min(3, Math.max(1, d)) as Difficulty;
}

/**
 * Why a task is in the session. Shown to the student ("Why this task?").
 *  focus      – the skill that needs the most work right now
 *  review     – a skill practised a while ago, brought back so it sticks
 *  explore    – a skill the model knows nothing about yet
 *  followup   – re-tests the exact mistake the student just made
 *  confidence – an easy win after two tasks in a row went wrong
 */
export type TaskReason = 'focus' | 'review' | 'explore' | 'followup' | 'confidence';

export interface TaskChoice {
  task: Task;
  target: Difficulty;
  mastery: number;
  support: SupportMode;
  reason: TaskReason;
}

export interface SessionSlot {
  skill: SkillId;
  reason: TaskReason;
}

export interface SessionPlan {
  /** "diagnostic" = first session, one look at every skill. */
  kind: 'diagnostic' | 'adaptive' | 'single';
  focus: SkillId;
  slots: SessionSlot[];
}

const fill = (skill: SkillId, reason: TaskReason): SessionSlot[] => Array.from({ length: SESSION_LENGTH }, () => ({ skill, reason }));

/**
 * Plans a session. With `only` the student chose a topic, so every slot uses
 * it. Otherwise the plan mixes skills: mostly the focus skill, interleaved
 * with a review of the skill practised longest ago and one unexplored skill.
 */
export function planSession(snapshot: LearnerSnapshot | null, only?: SkillId): SessionPlan {
  if (only) return { kind: 'single', focus: only, slots: fill(only, 'focus') };

  const ids = SKILLS.map((s) => s.id);
  const practised = ids.filter((id) => snapshot?.mastery[id] !== undefined);

  if (!snapshot || !practised.length) {
    const slots = Array.from({ length: SESSION_LENGTH }, (_, i): SessionSlot => ({ skill: ids[i % ids.length], reason: 'explore' }));
    return { kind: 'diagnostic', focus: ids[0], slots };
  }

  const mastery = (id: SkillId) => snapshot.mastery[id] ?? BKT_PARAMS.pInit;
  const weakest = [...practised].sort((a, b) => mastery(a) - mastery(b))[0];
  const focus = snapshot.recommendation.focusSkill ?? weakest;

  const lastSeen = new Map<SkillId, number>();
  for (const p of snapshot.timeline) lastSeen.set(p.skill, Math.max(lastSeen.get(p.skill) ?? 0, p.at));
  const others = practised.filter((id) => id !== focus);
  const review = [...others].sort((a, b) => (lastSeen.get(a) ?? 0) - (lastSeen.get(b) ?? 0))[0];
  const strongest = [...others].sort((a, b) => mastery(b) - mastery(a))[0];
  const unexplored = ids.find((id) => !practised.includes(id) && id !== focus);

  const slots = fill(focus, 'focus');
  if (review) slots[2] = { skill: review, reason: 'review' };
  if (unexplored) slots[4] = { skill: unexplored, reason: 'explore' };
  else if (review) slots[4] = { skill: review, reason: 'review' };
  // Anxious learners start with something they are good at.
  if (snapshot.recommendation.support === 'encouragement' && strongest) slots[0] = { skill: strongest, reason: 'confidence' };

  return { kind: 'adaptive', focus, slots };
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
  reason: TaskReason = 'focus',
): TaskChoice | null {
  const all = tasksForSkill(skill);
  if (!all.length) return null;
  const mastery = snapshot?.mastery[skill] ?? BKT_PARAMS.pInit;
  const support = snapshot?.recommendation.support ?? 'standard';
  const target = reason === 'confidence' ? 1 : targetDifficulty(mastery, support);

  let pool = all.filter((t) => !seenThisSession.has(t.id));
  if (!pool.length) pool = all;

  const scored = pool
    .map((task, i) => ({ task, score: Math.abs(task.difficulty - target) * 10 + (solvedEver.has(task.id) ? 4 : 0) + i * 0.01 }))
    .sort((a, b) => a.score - b.score);

  return { task: scored[0].task, target, mastery, support, reason };
}

/** A different, unseen task that can reveal the same misconception again. */
export function selectFollowUp(
  failed: Task,
  misconceptionId: string,
  snapshot: LearnerSnapshot | null,
  seenThisSession: ReadonlySet<string>,
): TaskChoice | null {
  const pool = TASKS.filter(
    (t) => t.skill === failed.skill && t.id !== failed.id && !seenThisSession.has(t.id) && t.misconceptions?.some((m) => m.id === misconceptionId),
  ).sort((a, b) => Math.abs(a.difficulty - failed.difficulty) - Math.abs(b.difficulty - failed.difficulty) || a.difficulty - b.difficulty);
  if (!pool.length) return null;
  return {
    task: pool[0],
    target: pool[0].difficulty,
    mastery: snapshot?.mastery[failed.skill] ?? BKT_PARAMS.pInit,
    support: snapshot?.recommendation.support ?? 'standard',
    reason: 'followup',
  };
}

export interface SessionProgress {
  /** Index of the slot to fill (= tasks finished so far). */
  index: number;
  seen: ReadonlySet<string>;
  solvedEver: ReadonlySet<string>;
  /** How many of the most recent tasks in a row were not solved. */
  missStreak: number;
  lastReason: TaskReason | null;
  /** The mistake made on the task just finished, if not followed up yet. */
  pendingFollowUp: { task: Task; misconceptionId: string } | null;
}

/**
 * The live decision for the next task. The plan is the default; what just
 * happened can override it:
 *   1. two misses in a row -> an easy task in the student's strongest skill
 *   2. a recognised mistake -> a task that tests the same mistake again
 */
export function nextTaskInSession(plan: SessionPlan, snapshot: LearnerSnapshot | null, p: SessionProgress): TaskChoice | null {
  const slot = plan.slots[Math.min(p.index, plan.slots.length - 1)];

  if (p.missStreak >= 2 && p.lastReason !== 'confidence') {
    const candidates = plan.kind === 'single' ? [plan.focus] : SKILLS.map((s) => s.id).filter((id) => snapshot?.mastery[id] !== undefined);
    const ranked = [...candidates].sort((a, b) => (snapshot?.mastery[b] ?? 0) - (snapshot?.mastery[a] ?? 0));
    if (!ranked.length) ranked.push(slot.skill);
    // Strongest skill first, but it has to be a genuinely easy task the student has not just seen.
    const options = ranked.map((id) => selectNextTask(id, snapshot, p.seen, p.solvedEver, 'confidence'));
    const easy = options.find((c) => c?.task.difficulty === 1 && !p.seen.has(c.task.id)) ?? options.find((c) => c);
    if (easy) return easy;
  }

  if (p.pendingFollowUp) {
    const again = selectFollowUp(p.pendingFollowUp.task, p.pendingFollowUp.misconceptionId, snapshot, p.seen);
    if (again) return again;
  }

  return selectNextTask(slot.skill, snapshot, p.seen, p.solvedEver, slot.reason);
}
