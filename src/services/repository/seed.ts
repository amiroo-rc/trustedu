import { SKILLS, tasksForSkill } from '@/content';
import type { ClassInfo, DistributiveOmit, InteractionEvent, SkillId, StudentProfile, Task } from '@/domain/types';
import { prng } from '@/lib/stats';

/**
 * Synthetic class for the demo. Each student follows a learner persona and
 * produces *raw interaction events*; the teacher view then runs the real
 * learner model on those events. Nothing in the dashboard is hard-coded.
 */

export const DEMO_CLASS: ClassInfo = { id: 'class-7b', name: '7b', subject: { en: 'Mathematics', de: 'Mathematik' } };
const CLASS_7A: ClassInfo = { id: 'class-7a', name: '7a', subject: { en: 'Mathematics', de: 'Mathematik' } };
const CLASS_8C: ClassInfo = { id: 'class-8c', name: '8c', subject: { en: 'Mathematics', de: 'Mathematik' } };
/** All classes of the demo teacher; 7b holds the live student. */
export const DEMO_CLASSES: ClassInfo[] = [CLASS_7A, DEMO_CLASS, CLASS_8C];
export const LIVE_STUDENT_ID = 'student-live';

export type Persona = 'strong' | 'steady' | 'gap' | 'anxious' | 'careless';

export interface PersonaSpec {
  /** Probability of a correct first attempt per difficulty 1/2/3. */
  accuracy: [number, number, number];
  rtSec: [number, number];
  wrongRtSec: [number, number];
  firstInputSec: [number, number];
  hintBeforeTry: number;
  skip: number;
  edits: [number, number];
  affectMessage: number;
  question: number;
  quickFix: number;
  preferSlip: number;
  weakSkill?: SkillId;
}

export const PERSONAS: Record<Persona, PersonaSpec> = {
  strong: { accuracy: [0.97, 0.92, 0.82], rtSec: [12, 30], wrongRtSec: [15, 35], firstInputSec: [3, 8], hintBeforeTry: 0.02, skip: 0, edits: [0, 1], affectMessage: 0, question: 0.05, quickFix: 0.6, preferSlip: 0.7 },
  steady: { accuracy: [0.88, 0.72, 0.55], rtSec: [18, 45], wrongRtSec: [20, 50], firstInputSec: [4, 12], hintBeforeTry: 0.08, skip: 0.02, edits: [0, 2], affectMessage: 0, question: 0.1, quickFix: 0.35, preferSlip: 0.5 },
  gap: { accuracy: [0.6, 0.3, 0.12], rtSec: [35, 70], wrongRtSec: [45, 100], firstInputSec: [6, 18], hintBeforeTry: 0.1, skip: 0.05, edits: [1, 3], affectMessage: 0.03, question: 0.35, quickFix: 0.05, preferSlip: 0.1 },
  anxious: { accuracy: [0.75, 0.55, 0.35], rtSec: [55, 120], wrongRtSec: [60, 130], firstInputSec: [38, 85], hintBeforeTry: 0.5, skip: 0.18, edits: [3, 8], affectMessage: 0.28, question: 0.1, quickFix: 0.1, preferSlip: 0.4 },
  careless: { accuracy: [0.68, 0.6, 0.5], rtSec: [6, 14], wrongRtSec: [2.5, 5.5], firstInputSec: [1, 3], hintBeforeTry: 0, skip: 0, edits: [0, 1], affectMessage: 0, question: 0.02, quickFix: 0.75, preferSlip: 0.9 },
};

type RosterEntry = { name: string; persona: Persona; weakSkill?: SkillId };

const ROSTER: RosterEntry[] = [
  { name: 'Lena', persona: 'strong' },
  { name: 'Jonas', persona: 'steady' },
  { name: 'Mia', persona: 'gap', weakSkill: 'fractions' },
  { name: 'Elias', persona: 'careless' },
  { name: 'Emma', persona: 'strong' },
  { name: 'Leonie', persona: 'anxious' },
  { name: 'Noah', persona: 'steady' },
  { name: 'Hannah', persona: 'steady' },
  { name: 'Yusuf', persona: 'gap', weakSkill: 'equations' },
  { name: 'Finn', persona: 'careless' },
  { name: 'Sofia', persona: 'strong' },
  { name: 'Amira', persona: 'anxious' },
  { name: 'Paul', persona: 'steady' },
  { name: 'Clara', persona: 'steady' },
  { name: 'Luca', persona: 'gap', weakSkill: 'percent' },
  { name: 'Ben', persona: 'careless' },
];

const ROSTER_7A: RosterEntry[] = [
  { name: 'Ida', persona: 'steady' },
  { name: 'Karim', persona: 'gap', weakSkill: 'integers' },
  { name: 'Lotta', persona: 'strong' },
  { name: 'Mats', persona: 'careless' },
  { name: 'Nele', persona: 'anxious' },
  { name: 'Ole', persona: 'steady' },
  { name: 'Pia', persona: 'strong' },
  { name: 'Rafael', persona: 'gap', weakSkill: 'fractions' },
  { name: 'Selin', persona: 'steady' },
  { name: 'Tim', persona: 'careless' },
  { name: 'Valentina', persona: 'strong' },
  { name: 'Wanda', persona: 'steady' },
];

const ROSTER_8C: RosterEntry[] = [
  { name: 'Aaron', persona: 'strong' },
  { name: 'Bela', persona: 'anxious' },
  { name: 'Charlotte', persona: 'steady' },
  { name: 'David', persona: 'gap', weakSkill: 'equations' },
  { name: 'Ella', persona: 'strong' },
  { name: 'Felix', persona: 'careless' },
  { name: 'Greta', persona: 'steady' },
  { name: 'Henry', persona: 'anxious' },
  { name: 'Ilyas', persona: 'gap', weakSkill: 'percent' },
  { name: 'Jana', persona: 'steady' },
  { name: 'Kian', persona: 'strong' },
  { name: 'Lia', persona: 'careless' },
  { name: 'Moritz', persona: 'steady' },
  { name: 'Nora', persona: 'strong' },
];

export const AFFECT_LINES = [
  'Ich kann das einfach nicht.',
  'I always get these wrong, I hate maths',
  'ich hab Angst vor der Klassenarbeit',
  'Sorry, ich bin zu dumm dafür',
  'I am so nervous, I don’t get it',
];
export const QUESTIONS = [
  'Warum braucht man einen gemeinsamen Nenner?',
  'Why does minus times minus give plus?',
  'Was heißt nochmal Grundwert?',
  'How do I know which side to move x to?',
];

export function wrongAnswer(task: Task, rnd: ReturnType<typeof prng>, preferSlip: number): { answer: string; kind?: 'concept' | 'slip'; id?: string } {
  const ms = task.misconceptions ?? [];
  const wantSlip = rnd.chance(preferSlip);
  const match = ms.find((m) => (wantSlip ? m.kind === 'slip' : m.kind === 'concept')) ?? (rnd.chance(0.6) ? ms[0] : undefined);
  if (match) return { answer: match.answers[0], kind: match.kind, id: match.id };
  const expected = task.answer.kind === 'fraction' ? task.answer.num / task.answer.den : task.answer.value;
  return { answer: String(Math.round((expected + rnd.pick([-3, -2, -1, 1, 2, 5])) * 100) / 100) };
}

function simulateStudent(
  profile: StudentProfile,
  persona: Persona,
  weakSkill: SkillId | undefined,
  seed: number,
  now: number,
): InteractionEvent[] {
  const spec = PERSONAS[persona];
  const rnd = prng(seed);
  const events: InteractionEvent[] = [];
  let counter = 0;
  const push = (e: DistributiveOmit<InteractionEvent, 'id' | 'studentId'>) =>
    events.push({ ...e, id: `${profile.id}-e${counter++}`, studentId: profile.id } as InteractionEvent);

  const sessions = rnd.int(2, 4);
  const skillOrder = [...SKILLS.map((s) => s.id)].sort(() => rnd.next() - 0.5);

  for (let s = 0; s < sessions; s++) {
    const sessionId = `${profile.id}-s${s}`;
    const daysAgo = (sessions - s) * rnd.range(1, 2.2) - rnd.range(0, 0.8);
    let t = now - daysAgo * 86_400_000;
    const skill = s % 2 === 0 && weakSkill ? weakSkill : skillOrder[s % skillOrder.length];
    const tasks = tasksForSkill(skill);
    const count = rnd.int(4, 6);

    for (let i = 0; i < count; i++) {
      const task = tasks[Math.min(tasks.length - 1, Math.floor((i / count) * tasks.length + rnd.range(0, 1.2)))];
      const ctx = { sessionId, taskId: task.id, skill: task.skill };
      push({ ...ctx, type: 'task_shown', at: t });

      const weak = weakSkill === skill ? 0.55 : 1;
      const pCorrect = spec.accuracy[task.difficulty - 1] * weak;
      let clock = t;

      if (rnd.chance(spec.hintBeforeTry)) {
        clock += rnd.range(20, 50) * 1000;
        push({ ...ctx, type: 'hint_requested', level: 1, at: clock });
      }

      if (rnd.chance(spec.affectMessage)) {
        clock += rnd.range(5, 15) * 1000;
        push({ ...ctx, type: 'tutor_message', role: 'student', text: rnd.pick(AFFECT_LINES), at: clock });
        clock += 2500;
        push({ ...ctx, type: 'tutor_message', role: 'tutor', text: 'Das ist okay. Lass uns ganz ruhig einen kleinen Schritt machen.', at: clock });
      } else if (rnd.chance(spec.question)) {
        clock += rnd.range(5, 15) * 1000;
        push({ ...ctx, type: 'tutor_message', role: 'student', text: rnd.pick(QUESTIONS), at: clock });
        clock += 2500;
        push({ ...ctx, type: 'tutor_message', role: 'tutor', text: 'Gute Frage! Schau dir zuerst die Größe der Teile an.', at: clock });
      }

      if (rnd.chance(spec.skip)) {
        clock += rnd.range(40, 90) * 1000;
        push({ ...ctx, type: 'task_skipped', at: clock });
        t = clock + rnd.range(5, 20) * 1000;
        continue;
      }

      const correct = rnd.chance(pCorrect);
      const rt = (correct ? rnd.range(...spec.rtSec) : rnd.range(...spec.wrongRtSec)) * 1000;
      const firstInput = Math.min(rt - 500, rnd.range(...spec.firstInputSec) * 1000);
      clock += rt;
      const w = correct ? null : wrongAnswer(task, rnd, spec.preferSlip);
      push({
        ...ctx,
        type: 'answer_submitted',
        answer: correct ? 'ok' : w!.answer,
        correct,
        responseMs: Math.round(rt),
        firstInputMs: Math.max(300, Math.round(firstInput)),
        attemptNo: 1,
        edits: rnd.int(...spec.edits),
        misconceptionId: w?.id,
        misconceptionKind: w?.kind,
        at: clock,
      });

      if (!correct) {
        let attempt = 2;
        let solved = false;
        if (rnd.chance(spec.quickFix)) {
          clock += rnd.range(6, 16) * 1000;
          push({ ...ctx, type: 'answer_submitted', answer: 'ok', correct: true, responseMs: Math.round(clock - t), firstInputMs: 800, attemptNo: 2, edits: 0, at: clock });
          solved = true;
        }
        let level = 1;
        while (!solved && attempt <= 3) {
          clock += rnd.range(8, 25) * 1000;
          push({ ...ctx, type: 'hint_requested', level, at: clock });
          if (persona === 'gap' && level === 2 && rnd.chance(0.5)) {
            clock += 5000;
            push({ ...ctx, type: 'explanation_viewed', mode: 'video', at: clock });
            clock += 45_000;
          }
          level += 1;
          const ok = rnd.chance(0.35 + 0.25 * attempt);
          clock += rnd.range(...spec.rtSec) * 1000;
          const w2 = ok ? null : wrongAnswer(task, rnd, spec.preferSlip);
          push({
            ...ctx,
            type: 'answer_submitted',
            answer: ok ? 'ok' : w2!.answer,
            correct: ok,
            responseMs: Math.round(clock - t),
            firstInputMs: 2000,
            attemptNo: attempt,
            edits: rnd.int(...spec.edits),
            misconceptionId: w2?.id,
            misconceptionKind: w2?.kind,
            at: clock,
          });
          solved = ok;
          attempt += 1;
        }
      }
      t = clock + rnd.range(4, 15) * 1000;
    }
  }
  return events;
}

export interface SeedData {
  classes: ClassInfo[];
  students: StudentProfile[];
  events: InteractionEvent[];
}

const studentIdOf = (name: string) => `student-${name.toLowerCase()}`;

/** The persona a seeded student follows (also used by the live-lesson simulation). */
export function personaFor(studentId: string): RosterEntry | null {
  return [...ROSTER, ...ROSTER_7A, ...ROSTER_8C].find((r) => studentIdOf(r.name) === studentId) ?? null;
}

export function createSeed(now: number = Date.now()): SeedData {
  const base = Math.floor(now / 3_600_000) * 3_600_000;
  // 7b keeps its original ids and seeds, so stored demo progress stays valid.
  const groups: Array<{ classInfo: ClassInfo; roster: RosterEntry[]; seedBase: number; hueShift: number }> = [
    { classInfo: DEMO_CLASS, roster: ROSTER, seedBase: 1000, hueShift: 0 },
    { classInfo: CLASS_7A, roster: ROSTER_7A, seedBase: 50_000, hueShift: 23 },
    { classInfo: CLASS_8C, roster: ROSTER_8C, seedBase: 90_000, hueShift: 31 },
  ];
  const students: StudentProfile[] = [{ id: LIVE_STUDENT_ID, displayName: 'Alex', classId: DEMO_CLASS.id, avatarHue: 172, isLive: true }];
  const events: InteractionEvent[] = [];
  for (const g of groups) {
    g.roster.forEach((r, i) => {
      const profile: StudentProfile = {
        id: studentIdOf(r.name),
        displayName: r.name,
        classId: g.classInfo.id,
        avatarHue: (i * 47 + 12 + g.hueShift) % 360,
      };
      students.push(profile);
      events.push(...simulateStudent(profile, r.persona, r.weakSkill, g.seedBase + i * 7919, base));
    });
  }
  return { classes: DEMO_CLASSES, students, events };
}
