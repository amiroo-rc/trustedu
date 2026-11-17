import { SKILLS, tasksForSkill } from '@/content';
import type { EventPayload, NewInteractionEvent, SkillId, StudentProfile, Task } from '@/domain/types';
import { prng } from '@/lib/stats';
import { AFFECT_LINES, PERSONAS, QUESTIONS, personaFor, wrongAnswer, type PersonaSpec } from './seed';

/**
 * Live lesson simulation for the demo. The seeded classmates work through
 * tasks in real time, each following their persona, and emit the same raw
 * events a real student would. The dashboard, learner model and alerts run
 * on those events unchanged, so the teacher view comes alive.
 *
 * Events live in this tab's memory only and disappear on reload.
 */

/** Where simulated events go (LocalRepository.ingest). */
export type EventSink = (event: NewInteractionEvent & { at: number }) => void;

export interface LessonState {
  running: boolean;
  classId: string | null;
  skill: SkillId | null;
  startedAt: number | null;
  students: number;
}

/** Thinking times are shortened by this factor so a demo does not need a full lesson. */
export const LESSON_SPEED = 2;
export const LESSON_MAX_MS = 12 * 60_000;
const TICK_MS = 500;

interface Scheduled {
  at: number;
  payload: EventPayload;
  task: Task;
}

interface Actor {
  profile: StudentProfile;
  spec: PersonaSpec;
  weak: boolean;
  sessionId: string;
  queue: Scheduled[];
  nextTaskAt: number;
  seen: Set<string>;
  taskNo: number;
}

const IDLE: LessonState = { running: false, classId: null, skill: null, startedAt: null, students: 0 };
/** Chance that a student gets properly stuck on a task (and triggers a "stuck" alert). */
const STALL: Record<string, number> = { strong: 0, steady: 0.03, gap: 0.14, anxious: 0.16, careless: 0.01 };

export class LiveLesson {
  private state: LessonState = IDLE;
  private actors: Actor[] = [];
  private rnd = prng(1);
  private timer: ReturnType<typeof setInterval> | null = null;
  private readonly listeners = new Set<() => void>();

  constructor(private readonly sink: EventSink) {}

  getState = (): LessonState => this.state;

  subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };

  private setState(next: LessonState) {
    this.state = next;
    for (const l of this.listeners) l();
  }

  /** `auto: false` lets tests drive the clock through tick(). */
  start(classId: string, students: StudentProfile[], opts: { skill?: SkillId; now?: number; seed?: number; auto?: boolean } = {}) {
    this.stop();
    const now = opts.now ?? Date.now();
    this.rnd = prng(opts.seed ?? now);
    const skill = opts.skill ?? this.rnd.pick(SKILLS).id;

    this.actors = students
      .filter((p) => !p.isLive)
      .map((profile) => {
        const who = personaFor(profile.id);
        const persona = who?.persona ?? 'steady';
        return {
          profile,
          spec: { ...PERSONAS[persona], stall: STALL[persona] } as PersonaSpec & { stall: number },
          weak: who?.weakSkill === skill,
          sessionId: `live-${now}-${profile.id}`,
          queue: [],
          // Students do not all start in the same second.
          nextTaskAt: now + this.rnd.range(500, 14_000),
          seen: new Set<string>(),
          taskNo: 0,
        };
      });

    this.setState({ running: true, classId, skill, startedAt: now, students: this.actors.length });
    if (opts.auto !== false) this.timer = setInterval(() => this.tick(Date.now()), TICK_MS);
  }

  stop() {
    if (this.timer) clearInterval(this.timer);
    this.timer = null;
    this.actors = [];
    if (this.state.running) this.setState(IDLE);
  }

  /** Emits everything that is due at `now` and plans each student's next task. */
  tick(now: number) {
    const { running, skill, startedAt } = this.state;
    if (!running || !skill || startedAt === null) return;
    if (now - startedAt > LESSON_MAX_MS) {
      this.stop();
      return;
    }
    for (const actor of this.actors) {
      if (!actor.queue.length && now >= actor.nextTaskAt) this.planTask(actor, skill, actor.nextTaskAt);
      while (actor.queue.length && actor.queue[0].at <= now) {
        const { at, payload, task } = actor.queue.shift()!;
        this.sink({ ...payload, at, studentId: actor.profile.id, sessionId: actor.sessionId, taskId: task.id, skill: task.skill } as NewInteractionEvent & { at: number });
      }
    }
  }

  /** Scripts one task for one student: when they hesitate, ask, answer, retry or skip. */
  private planTask(actor: Actor, skill: SkillId, start: number) {
    const rnd = this.rnd;
    const { spec } = actor;
    const all = tasksForSkill(skill);
    let pool = all.filter((t) => !actor.seen.has(t.id));
    if (!pool.length) {
      actor.seen.clear();
      pool = all;
    }
    // Start easy and get harder as the lesson goes on.
    const wanted = Math.min(3, 1 + Math.floor(actor.taskNo / 2));
    const task = [...pool].sort((a, b) => Math.abs(a.difficulty - wanted) - Math.abs(b.difficulty - wanted))[0];
    actor.seen.add(task.id);
    actor.taskNo += 1;

    let clock = start;
    const wait = (seconds: number) => (clock += (seconds * 1000) / LESSON_SPEED);
    const push = (payload: EventPayload) => actor.queue.push({ at: clock, payload, task });

    push({ type: 'task_shown' });

    if (rnd.chance(spec.hintBeforeTry)) {
      wait(rnd.range(20, 50));
      push({ type: 'hint_requested', level: 1 });
    }
    if (rnd.chance(spec.affectMessage)) {
      wait(rnd.range(5, 15));
      push({ type: 'tutor_message', role: 'student', text: rnd.pick(AFFECT_LINES) });
      wait(7);
      push({ type: 'tutor_message', role: 'tutor', text: 'Das ist okay. Lass uns ganz ruhig einen kleinen Schritt machen.' });
    } else if (rnd.chance(spec.question)) {
      wait(rnd.range(5, 15));
      push({ type: 'tutor_message', role: 'student', text: rnd.pick(QUESTIONS) });
      wait(7);
      push({ type: 'tutor_message', role: 'tutor', text: 'Gute Frage! Schau dir zuerst die Größe der Teile an.' });
    }
    // Properly stuck: real minutes pass, not shortened ones.
    if (rnd.chance((spec as PersonaSpec & { stall: number }).stall)) clock += rnd.range(130, 190) * 1000;

    const done = () => (actor.nextTaskAt = clock + (rnd.range(4, 15) * 1000) / LESSON_SPEED);

    if (rnd.chance(spec.skip)) {
      wait(rnd.range(40, 90));
      push({ type: 'task_skipped' });
      return done();
    }

    const answer = (attemptNo: number, correct: boolean, responseSec: number, firstInputSec: number) => {
      const w = correct ? null : wrongAnswer(task, rnd, spec.preferSlip);
      push({
        type: 'answer_submitted',
        answer: correct ? 'ok' : w!.answer,
        correct,
        // The model sees the unshortened times, so its estimates stay realistic.
        responseMs: Math.round(responseSec * 1000),
        firstInputMs: Math.max(300, Math.round(firstInputSec * 1000)),
        attemptNo,
        edits: rnd.int(...spec.edits),
        misconceptionId: w?.id,
        misconceptionKind: w?.kind,
      });
    };

    const pCorrect = spec.accuracy[task.difficulty - 1] * (actor.weak ? 0.55 : 1);
    const first = rnd.chance(pCorrect);
    const rt = first ? rnd.range(...spec.rtSec) : rnd.range(...spec.wrongRtSec);
    wait(rt);
    answer(1, first, rt, Math.min(rt - 0.5, rnd.range(...spec.firstInputSec)));
    if (first) return done();

    if (rnd.chance(spec.quickFix)) {
      const fix = rnd.range(6, 16);
      wait(fix);
      answer(2, true, fix, 0.8);
      return done();
    }
    for (let attempt = 2, level = 1; attempt <= 3; attempt++, level++) {
      wait(rnd.range(8, 25));
      push({ type: 'hint_requested', level });
      const again = rnd.range(...spec.rtSec);
      wait(again);
      const ok = rnd.chance(0.35 + 0.25 * attempt);
      answer(attempt, ok, again, 2);
      if (ok) break;
    }
    return done();
  }
}
