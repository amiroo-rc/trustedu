import type { LearnerSnapshot, PrimaryState } from '@/domain/types';
import { mean } from '@/lib/stats';
import type { ClassRow } from '@/services/hooks';

/** Display order of learner states, most urgent first. */
export const STATE_ORDER: PrimaryState[] = ['knowledge_gap', 'anxiety', 'carelessness', 'on_track'];

export function severity(snap: LearnerSnapshot): number {
  return snap.primary === 'on_track' ? 0 : snap.states[snap.primary].level;
}

export function avgMastery(snap: LearnerSnapshot): number | null {
  const values = Object.values(snap.mastery).filter((v): v is number => typeof v === 'number');
  return values.length ? mean(values) : null;
}

export function stateCounts(rows: ClassRow[]): Record<PrimaryState, number> {
  const c: Record<PrimaryState, number> = { knowledge_gap: 0, anxiety: 0, carelessness: 0, on_track: 0 };
  rows.forEach((r) => (c[r.snapshot.primary] += 1));
  return c;
}

/** Mean of all students' average mastery; null when nobody has practised yet. */
export function classMastery(rows: ClassRow[]): number | null {
  const values = rows.map((r) => avgMastery(r.snapshot)).filter((v): v is number => v !== null);
  return values.length ? mean(values) : null;
}

export function tasksSince(rows: ClassRow[], since: number): number {
  return rows.reduce((n, r) => n + r.snapshot.timeline.filter((p) => p.at > since).length, 0);
}

/** Students who are not on track, most urgent first. */
export function needingAttention(rows: ClassRow[]): ClassRow[] {
  return rows.filter((r) => r.snapshot.primary !== 'on_track').sort((a, b) => severity(b.snapshot) - severity(a.snapshot));
}
