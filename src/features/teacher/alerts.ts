import { TASKS } from '@/content';
import type { InteractionEvent, Misconception, SkillId, StudentProfile } from '@/domain/types';
import type { TeacherClass } from '@/services/hooks';
import { isAffectMessage } from '@/services/learner-model/estimate';

/**
 * Things a teacher would want to know while the class is working, most
 * urgent first:
 *  distress       – a student told the tutor they are struggling emotionally
 *  repeated_miss  – two wrong answers on the task that is open right now
 *  miss_streak    – the last three tasks all ended unsolved
 *  stuck          – a long time on one task without finishing it
 *  shared_mistake – several students of one class made the same mistake today
 */
export type AlertKind = 'distress' | 'repeated_miss' | 'miss_streak' | 'stuck' | 'shared_mistake';

export interface LiveAlert {
  /** Stable while the situation lasts, so a dismissed alert stays dismissed. */
  id: string;
  kind: AlertKind;
  at: number;
  classId: string;
  className: string;
  students: StudentProfile[];
  skill: SkillId;
  /** stuck: whole minutes on the task. */
  minutes?: number;
  /** miss_streak: tasks in a row; shared_mistake: number of students. */
  count?: number;
  /** distress: what the student wrote. */
  quote?: string;
  /** shared_mistake: the mistake, as explained to students. */
  misconception?: Misconception;
}

/** A student counts as "working right now" if anything happened this recently. */
export const LIVE_WINDOW_MS = 10 * 60_000;
export const STUCK_AFTER_MS = 2 * 60_000;
export const SHARED_WINDOW_MS = 24 * 3_600_000;
export const SHARED_MIN_STUDENTS = 3;
const MAX_ATTEMPTS = 3;
const PRIORITY: AlertKind[] = ['distress', 'repeated_miss', 'miss_streak', 'stuck', 'shared_mistake'];

const MISCONCEPTIONS = new Map<string, Misconception>(TASKS.flatMap((t) => (t.misconceptions ?? []).map((m) => [m.id, m] as const)));

interface TaskRun {
  shownAt: number;
  taskId: string;
  skill: SkillId;
  wrong: number;
  solved: boolean;
  skipped: boolean;
}

const closed = (r: TaskRun) => r.solved || r.skipped || r.wrong >= MAX_ATTEMPTS;

function taskRuns(events: InteractionEvent[]): TaskRun[] {
  const runs: TaskRun[] = [];
  for (const e of events) {
    if (e.type === 'task_shown') runs.push({ shownAt: e.at, taskId: e.taskId, skill: e.skill, wrong: 0, solved: false, skipped: false });
    const run = runs[runs.length - 1];
    if (!run || run.taskId !== e.taskId) continue;
    if (e.type === 'answer_submitted') {
      if (e.correct) run.solved = true;
      else run.wrong += 1;
    } else if (e.type === 'task_skipped') run.skipped = true;
  }
  return runs;
}

/** The single most urgent thing about one student who is working right now. */
function studentAlert(profile: StudentProfile, events: InteractionEvent[], now: number, cls: { id: string; name: string }): LiveAlert | null {
  if (!events.length) return null;
  const sorted = [...events].sort((a, b) => a.at - b.at);
  const last = sorted[sorted.length - 1];
  if (now - last.at > LIVE_WINDOW_MS) return null;

  const base = { classId: cls.id, className: cls.name, students: [profile] };

  const cry = [...sorted].reverse().find((e) => e.type === 'tutor_message' && e.role === 'student' && now - e.at <= LIVE_WINDOW_MS && isAffectMessage(e.text));
  if (cry && cry.type === 'tutor_message') {
    return { ...base, id: `distress:${cry.id}`, kind: 'distress', at: cry.at, skill: cry.skill, quote: cry.text };
  }

  const runs = taskRuns(sorted);
  const open = runs.length && !closed(runs[runs.length - 1]) ? runs[runs.length - 1] : null;

  if (open && open.wrong >= 2) {
    return { ...base, id: `repeated_miss:${profile.id}:${open.taskId}:${open.shownAt}`, kind: 'repeated_miss', at: last.at, skill: open.skill };
  }

  const finished = runs.filter(closed);
  let streak = 0;
  for (let i = finished.length - 1; i >= 0 && !finished[i].solved; i--) streak += 1;
  if (streak >= 3) {
    const lastRun = finished[finished.length - 1];
    return { ...base, id: `miss_streak:${profile.id}:${lastRun.shownAt}`, kind: 'miss_streak', at: last.at, skill: lastRun.skill, count: streak };
  }

  if (open && now - open.shownAt >= STUCK_AFTER_MS) {
    return {
      ...base,
      id: `stuck:${profile.id}:${open.taskId}:${open.shownAt}`,
      kind: 'stuck',
      at: open.shownAt,
      skill: open.skill,
      minutes: Math.floor((now - open.shownAt) / 60_000),
    };
  }
  return null;
}

function sharedMistakes(cls: TeacherClass, now: number): LiveAlert[] {
  const byMistake = new Map<string, { students: Map<string, StudentProfile>; at: number; skill: SkillId }>();
  for (const row of cls.rows) {
    for (const e of row.events) {
      if (e.type !== 'answer_submitted' || e.correct || !e.misconceptionId || now - e.at > SHARED_WINDOW_MS || e.at > now) continue;
      const entry = byMistake.get(e.misconceptionId) ?? { students: new Map(), at: 0, skill: e.skill };
      entry.students.set(row.profile.id, row.profile);
      if (e.at >= entry.at) {
        entry.at = e.at;
        entry.skill = e.skill;
      }
      byMistake.set(e.misconceptionId, entry);
    }
  }
  return [...byMistake.entries()]
    .filter(([, v]) => v.students.size >= SHARED_MIN_STUDENTS)
    .map(([id, v]) => ({
      id: `shared_mistake:${cls.classInfo.id}:${id}:${v.students.size}`,
      kind: 'shared_mistake' as const,
      at: v.at,
      classId: cls.classInfo.id,
      className: cls.classInfo.name,
      students: [...v.students.values()].sort((a, b) => a.displayName.localeCompare(b.displayName)),
      skill: v.skill,
      count: v.students.size,
      misconception: MISCONCEPTIONS.get(id),
    }));
}

/** All alerts for the given classes, most urgent first, newest first within a kind. */
export function detectAlerts(classes: TeacherClass[], now: number): LiveAlert[] {
  const alerts: LiveAlert[] = [];
  for (const cls of classes) {
    const ref = { id: cls.classInfo.id, name: cls.classInfo.name };
    for (const row of cls.rows) {
      const alert = studentAlert(row.profile, row.events, now, ref);
      if (alert) alerts.push(alert);
    }
    // One shared-mistake alert per class: the one that affects the most students.
    const shared = sharedMistakes(cls, now).sort((a, b) => (b.count ?? 0) - (a.count ?? 0) || b.at - a.at)[0];
    if (shared) alerts.push(shared);
  }
  return alerts.sort((a, b) => PRIORITY.indexOf(a.kind) - PRIORITY.indexOf(b.kind) || b.at - a.at);
}
