import { describe, expect, it } from 'vitest';
import type { DistributiveOmit, InteractionEvent, LearnerSnapshot, SkillId, StudentProfile } from '@/domain/types';
import type { TeacherClass } from '@/services/hooks';
import { detectAlerts } from './alerts';

const NOW = 1_000_000_000;
const MIN = 60_000;
let n = 0;

type Partial = DistributiveOmit<InteractionEvent, 'id' | 'studentId' | 'sessionId' | 'taskId' | 'skill'> & { taskId?: string; skill?: SkillId };

function student(name: string, events: Partial[]): TeacherClass['rows'][number] {
  const profile: StudentProfile = { id: `s-${name}`, displayName: name, classId: 'c1', avatarHue: 0 };
  return {
    profile,
    snapshot: {} as LearnerSnapshot,
    events: events.map((e) => ({ taskId: 'frac-1', skill: 'fractions', ...e, id: `e${n++}`, studentId: profile.id, sessionId: 'ses' }) as InteractionEvent),
  };
}

const cls = (...rows: TeacherClass['rows']): TeacherClass[] => [{ classInfo: { id: 'c1', name: '7b', subject: { en: 'Maths', de: 'Mathe' } }, rows }];

const wrong = (at: number, misconceptionId?: string): Partial => ({
  type: 'answer_submitted',
  at,
  answer: '3/8',
  correct: false,
  responseMs: 9000,
  firstInputMs: 2000,
  attemptNo: 1,
  edits: 0,
  misconceptionId,
});
const right = (at: number): Partial => ({ ...wrong(at), correct: true } as Partial);

describe('detectAlerts', () => {
  it('stays quiet for a student who is working normally', () => {
    const rows = student('Mia', [{ type: 'task_shown', at: NOW - 40_000 }]);
    expect(detectAlerts(cls(rows), NOW)).toEqual([]);
  });

  it('flags a long time on one open task', () => {
    const rows = student('Mia', [{ type: 'task_shown', at: NOW - 3 * MIN }, { type: 'hint_requested', level: 1, at: NOW - MIN }]);
    const [alert] = detectAlerts(cls(rows), NOW);
    expect(alert.kind).toBe('stuck');
    expect(alert.minutes).toBe(3);
  });

  it('ignores students who left a task open long ago', () => {
    const rows = student('Mia', [{ type: 'task_shown', at: NOW - 30 * MIN }]);
    expect(detectAlerts(cls(rows), NOW)).toEqual([]);
  });

  it('flags two wrong answers on the open task, but not once it is solved', () => {
    const open = [{ type: 'task_shown', at: NOW - 60_000 } as Partial, wrong(NOW - 40_000), wrong(NOW - 20_000)];
    expect(detectAlerts(cls(student('Mia', open)), NOW)[0].kind).toBe('repeated_miss');
    expect(detectAlerts(cls(student('Mia', [...open, right(NOW - 5000)])), NOW)).toEqual([]);
  });

  it('puts a distress message above everything else', () => {
    const rows = student('Mia', [
      { type: 'task_shown', at: NOW - 60_000 },
      wrong(NOW - 40_000),
      wrong(NOW - 30_000),
      { type: 'tutor_message', role: 'student', text: 'Ich kann das nicht, ich hab Angst', at: NOW - 10_000 },
    ]);
    const alerts = detectAlerts(cls(rows), NOW);
    expect(alerts).toHaveLength(1);
    expect(alerts[0].kind).toBe('distress');
  });

  it('flags three unsolved tasks in a row', () => {
    const rows = student('Mia', [
      { type: 'task_shown', at: NOW - 5 * MIN, taskId: 'frac-1' },
      { type: 'task_skipped', at: NOW - 4 * MIN, taskId: 'frac-1' },
      { type: 'task_shown', at: NOW - 4 * MIN + 1, taskId: 'frac-2' },
      { type: 'task_skipped', at: NOW - 3 * MIN, taskId: 'frac-2' },
      { type: 'task_shown', at: NOW - 3 * MIN + 1, taskId: 'frac-3' },
      { type: 'task_skipped', at: NOW - 30_000, taskId: 'frac-3' },
    ]);
    const [alert] = detectAlerts(cls(rows), NOW);
    expect(alert.kind).toBe('miss_streak');
    expect(alert.count).toBe(3);
  });

  it('groups students who made the same mistake today', () => {
    const one = (name: string) =>
      student(name, [{ type: 'task_shown', at: NOW - 3 * 3_600_000 }, wrong(NOW - 3 * 3_600_000 + 9000, 'add-denominators'), right(NOW - 3 * 3_600_000 + 20_000)]);
    expect(detectAlerts(cls(one('Mia'), one('Ben')), NOW)).toEqual([]);
    const [alert] = detectAlerts(cls(one('Mia'), one('Ben'), one('Luca')), NOW);
    expect(alert.kind).toBe('shared_mistake');
    expect(alert.students.map((s) => s.displayName)).toEqual(['Ben', 'Luca', 'Mia']);
    expect(alert.misconception?.id).toBe('add-denominators');
  });
});
