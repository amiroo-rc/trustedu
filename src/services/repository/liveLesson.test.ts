import { describe, expect, it } from 'vitest';
import type { NewInteractionEvent, StudentProfile } from '@/domain/types';
import { LESSON_MAX_MS, LiveLesson } from './liveLesson';

const students: StudentProfile[] = ['Lena', 'Jonas', 'Mia', 'Elias', 'Leonie'].map((name, i) => ({
  id: `student-${name.toLowerCase()}`,
  displayName: name,
  classId: 'class-7b',
  avatarHue: i * 40,
}));
const alex: StudentProfile = { id: 'student-live', displayName: 'Alex', classId: 'class-7b', avatarHue: 0, isLive: true };

function run(minutes: number) {
  const events: Array<NewInteractionEvent & { at: number }> = [];
  const lesson = new LiveLesson((e) => events.push(e));
  lesson.start('class-7b', [...students, alex], { skill: 'fractions', now: 0, seed: 42, auto: false });
  for (let now = 0; now <= minutes * 60_000; now += 500) lesson.tick(now);
  return { events, lesson };
}

describe('LiveLesson', () => {
  it('makes every classmate work on the lesson topic, but never the real student', () => {
    const { events, lesson } = run(4);
    const active = new Set(events.map((e) => e.studentId));
    expect(active.size).toBe(students.length);
    expect(active.has('student-live')).toBe(false);
    expect(events.every((e) => e.skill === 'fractions')).toBe(true);
    expect(lesson.getState()).toMatchObject({ running: true, classId: 'class-7b', skill: 'fractions', students: 5 });
  });

  it('emits well-formed task runs in time order', () => {
    const { events } = run(4);
    for (const s of students) {
      const mine = events.filter((e) => e.studentId === s.id);
      expect(mine[0].type).toBe('task_shown');
      expect(mine.every((e, i) => i === 0 || e.at >= mine[i - 1].at)).toBe(true);
      // An answer always belongs to the task shown most recently.
      let open: string | null = null;
      for (const e of mine) {
        if (e.type === 'task_shown') open = e.taskId;
        else expect(e.taskId).toBe(open);
      }
    }
    expect(events.some((e) => e.type === 'answer_submitted' && e.correct)).toBe(true);
    expect(events.some((e) => e.type === 'answer_submitted' && !e.correct)).toBe(true);
  });

  it('stops on request and by itself after the maximum duration', () => {
    const { events, lesson } = run(1);
    lesson.stop();
    const count = events.length;
    lesson.tick(10 * 60_000);
    expect(events).toHaveLength(count);
    expect(lesson.getState().running).toBe(false);

    const again = new LiveLesson(() => {});
    again.start('class-7b', students, { now: 0, seed: 1, auto: false });
    again.tick(LESSON_MAX_MS + 1000);
    expect(again.getState().running).toBe(false);
  });
});
