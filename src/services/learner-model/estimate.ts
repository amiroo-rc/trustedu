import { TASKS_BY_ID } from '@/content';
import type {
  Evidence,
  InteractionEvent,
  LearnerSnapshot,
  LearnerStateKey,
  PrimaryState,
  Recommendation,
  SkillId,
  TimelinePoint,
} from '@/domain/types';
import { clamp, median } from '@/lib/stats';

/**
 * Transparent baseline learner model.
 *
 * - Mastery per skill: Bayesian Knowledge Tracing (Corbett & Anderson, 1995)
 *   on first attempts (a hint or video before answering counts as "not yet").
 * - Hidden states (knowledge gap, anxiety, carelessness): interpretable
 *   indicators from response times, hint use, edits, skips, misconception
 *   type and what the student writes to the tutor.
 *
 * Every estimate carries its evidence, so the teacher view can say *why*.
 * The research team's model can replace this behind the LearnerModel
 * interface without touching the UI.
 */

export const BKT_PARAMS = { pInit: 0.3, pLearn: 0.15, pGuess: 0.12, pSlip: 0.1 } as const;

export const MIN_TASKS_FOR_STATE = 3;
export const STATE_THRESHOLD = 0.4;

const AFFECT_PATTERNS: RegExp[] = [
  /\b(scared|anxious|nervous|stupid|dumb|panic|worried|afraid|give up|hopeless)\b/i,
  /\b(i can'?t do|i'?m bad at|too hard|i hate (math|maths)|i don'?t get (it|anything))\b/i,
  /(angst|nervös|dumm|blöd|panik|aufgeben|überfordert|zu schwer|keine ahnung|kann (das|ich) nicht|ich hasse mathe|versteh(e)? (gar )?nichts)/i,
];

export function isAffectMessage(text: string): boolean {
  return AFFECT_PATTERNS.some((p) => p.test(text));
}

export function bktUpdate(p: number, correct: boolean, params = BKT_PARAMS): number {
  const { pGuess: g, pSlip: s, pLearn: t } = params;
  const posterior = correct ? (p * (1 - s)) / (p * (1 - s) + (1 - p) * g) : (p * s) / (p * s + (1 - p) * (1 - g));
  return posterior + (1 - posterior) * t;
}

interface Attempt {
  at: number;
  correct: boolean;
  responseMs: number;
  firstInputMs: number | null;
  edits: number;
  hintsBefore: number;
  misconceptionKind?: 'concept' | 'slip';
}

export interface TaskRecord {
  key: string;
  taskId: string;
  skill: SkillId;
  shownAt: number;
  lastAt: number;
  attempts: Attempt[];
  hints: number;
  hintsBeforeFirst: number;
  maxHintLevel: number;
  videoBeforeFirst: boolean;
  skipped: boolean;
  studentMessages: string[];
}

export function buildTaskRecords(events: InteractionEvent[]): TaskRecord[] {
  const sorted = [...events].sort((a, b) => a.at - b.at);
  const map = new Map<string, TaskRecord>();

  for (const e of sorted) {
    const key = `${e.sessionId}:${e.taskId}`;
    let rec = map.get(key);
    if (!rec) {
      rec = {
        key,
        taskId: e.taskId,
        skill: e.skill,
        shownAt: e.at,
        lastAt: e.at,
        attempts: [],
        hints: 0,
        hintsBeforeFirst: 0,
        maxHintLevel: 0,
        videoBeforeFirst: false,
        skipped: false,
        studentMessages: [],
      };
      map.set(key, rec);
    }
    rec.lastAt = Math.max(rec.lastAt, e.at);

    switch (e.type) {
      case 'task_shown':
        rec.shownAt = Math.min(rec.shownAt, e.at);
        break;
      case 'answer_submitted':
        rec.attempts.push({
          at: e.at,
          correct: e.correct,
          responseMs: e.responseMs,
          firstInputMs: e.firstInputMs,
          edits: e.edits,
          hintsBefore: rec.hints,
          misconceptionKind: e.misconceptionKind,
        });
        break;
      case 'hint_requested':
        rec.hints += 1;
        rec.maxHintLevel = Math.max(rec.maxHintLevel, e.level);
        if (rec.attempts.length === 0) rec.hintsBeforeFirst += 1;
        break;
      case 'explanation_viewed':
        if (rec.attempts.length === 0) rec.videoBeforeFirst = true;
        break;
      case 'tutor_message':
        if (e.role === 'student') rec.studentMessages.push(e.text);
        break;
      case 'task_skipped':
        rec.skipped = true;
        break;
    }
  }

  return [...map.values()]
    .filter((r) => r.attempts.length > 0 || r.skipped)
    .sort((a, b) => a.shownAt - b.shownAt);
}

const DEFAULT_MEDIAN_MS = 25_000;

interface Accumulator {
  n: number;
  firstTryCorrect: number;
  wrongFirst: number;
  hintsTotal: number;
  responseTimes: number[];
  // carelessness
  carelessSum: number;
  fastErrors: number;
  slipOnMastered: number;
  quickFixes: number;
  slipMisconceptions: number;
  fastThresholdMs: number;
  // anxiety
  anxietySum: number;
  hesitations: number;
  hintBeforeTry: number;
  skips: number;
  manyEdits: number;
  affect: number;
  affectQuote: string | null;
  // knowledge gap
  gapSum: number;
  conceptMisconceptions: number;
  deepHints: number;
  slowErrors: number;
  // per skill
  mastery: Partial<Record<SkillId, number>>;
  skillCount: Partial<Record<SkillId, number>>;
  skillFastErrors: Partial<Record<SkillId, number>>;
}

function newAccumulator(): Accumulator {
  return {
    n: 0,
    firstTryCorrect: 0,
    wrongFirst: 0,
    hintsTotal: 0,
    responseTimes: [],
    carelessSum: 0,
    fastErrors: 0,
    slipOnMastered: 0,
    quickFixes: 0,
    slipMisconceptions: 0,
    fastThresholdMs: 6000,
    anxietySum: 0,
    hesitations: 0,
    hintBeforeTry: 0,
    skips: 0,
    manyEdits: 0,
    affect: 0,
    affectQuote: null,
    gapSum: 0,
    conceptMisconceptions: 0,
    deepHints: 0,
    slowErrors: 0,
    mastery: {},
    skillCount: {},
    skillFastErrors: {},
  };
}

const b = (v: boolean) => (v ? 1 : 0);

function ingest(acc: Accumulator, rec: TaskRecord): void {
  const typical = acc.responseTimes.length >= 3 ? median(acc.responseTimes) ?? DEFAULT_MEDIAN_MS : DEFAULT_MEDIAN_MS;
  const fastThr = Math.max(4000, typical * 0.45);
  const hesitationThr = Math.max(35_000, typical * 2.2);
  acc.fastThresholdMs = fastThr;

  const first = rec.attempts[0];
  const second = rec.attempts[1];
  const pre = acc.mastery[rec.skill] ?? BKT_PARAMS.pInit;
  const firstTryCorrect = !!first && first.correct && rec.hintsBeforeFirst === 0 && !rec.videoBeforeFirst;
  const solved = rec.attempts.some((a) => a.correct);

  acc.n += 1;
  acc.hintsTotal += rec.hints;
  acc.skillCount[rec.skill] = (acc.skillCount[rec.skill] ?? 0) + 1;
  if (firstTryCorrect) acc.firstTryCorrect += 1;
  if (first) acc.responseTimes.push(first.responseMs);

  /* ---- carelessness: fast errors on things the student can do ---- */
  let slowError = false;
  let conceptError = false;
  if (first && !first.correct) {
    acc.wrongFirst += 1;
    const fast = first.responseMs < fastThr;
    const mastered = pre >= 0.6;
    const quickFix = !!second && second.correct && second.hintsBefore === first.hintsBefore && second.at - first.at < 25_000;
    const slip = first.misconceptionKind === 'slip';
    conceptError = first.misconceptionKind === 'concept';
    slowError = first.responseMs > typical * 1.3;

    acc.fastErrors += b(fast);
    acc.slipOnMastered += b(mastered);
    acc.quickFixes += b(quickFix);
    acc.slipMisconceptions += b(slip);
    acc.conceptMisconceptions += b(conceptError);
    acc.slowErrors += b(slowError);
    if (fast) acc.skillFastErrors[rec.skill] = (acc.skillFastErrors[rec.skill] ?? 0) + 1;

    acc.carelessSum += clamp(0.35 * b(fast) + 0.25 * b(mastered) + 0.25 * b(quickFix) + 0.3 * b(slip) - 0.3 * b(conceptError));
  }

  /* ---- anxiety: hesitation, avoidance, self-doubt ---- */
  const latency = first ? first.firstInputMs ?? first.responseMs : rec.lastAt - rec.shownAt;
  const hesitation = latency > hesitationThr;
  const hintBeforeTry = rec.hintsBeforeFirst > 0;
  const manyEdits = rec.attempts.some((a) => a.edits >= 4);
  const affectMessages = rec.studentMessages.filter(isAffectMessage);

  acc.hesitations += b(hesitation);
  acc.hintBeforeTry += b(hintBeforeTry);
  acc.skips += b(rec.skipped);
  acc.manyEdits += b(manyEdits);
  acc.affect += affectMessages.length;
  if (affectMessages.length) acc.affectQuote = affectMessages[affectMessages.length - 1];
  acc.anxietySum += clamp(0.35 * b(hesitation) + 0.25 * b(hintBeforeTry) + 0.35 * b(rec.skipped) + 0.2 * b(manyEdits));

  /* ---- knowledge gap: conceptual errors, deep support needed ---- */
  const deepHints = rec.maxHintLevel >= 2;
  acc.deepHints += b(deepHints);
  acc.gapSum += clamp(
    0.35 * b(slowError) +
      0.4 * b(conceptError) +
      0.3 * b(deepHints) +
      0.15 * b(rec.skipped) +
      0.1 * b(rec.videoBeforeFirst) +
      0.2 * b(rec.attempts.length >= 3 && !solved),
  );

  /* ---- mastery (BKT) ---- */
  acc.mastery[rec.skill] = bktUpdate(pre, firstTryCorrect);
}

function practisedSkills(acc: Accumulator): SkillId[] {
  return (Object.keys(acc.mastery) as SkillId[]).filter((s) => (acc.skillCount[s] ?? 0) >= 2);
}

function weakestSkill(acc: Accumulator): SkillId | null {
  const skills = practisedSkills(acc);
  const pool = skills.length ? skills : (Object.keys(acc.mastery) as SkillId[]);
  if (!pool.length) return null;
  return pool.reduce((w, s) => ((acc.mastery[s] ?? 1) < (acc.mastery[w] ?? 1) ? s : w), pool[0]);
}

function levels(acc: Accumulator): Record<LearnerStateKey, number> {
  if (acc.n === 0) return { knowledge_gap: 0, anxiety: 0, carelessness: 0 };
  const conf = acc.n / (acc.n + 4);
  const W = acc.wrongFirst;
  // One slip is not a pattern: evidence ramps up over the first three wrong answers.
  const careless = W ? clamp((acc.carelessSum / W) * Math.min(1, W / 3) * 1.1) : 0;
  const anxiety = clamp((acc.anxietySum / acc.n) * conf * 1.6 + Math.min(0.45, 0.22 * acc.affect));
  const weakest = weakestSkill(acc);
  const weakestMastery = weakest ? acc.mastery[weakest] ?? BKT_PARAMS.pInit : BKT_PARAMS.pInit;
  const gap = clamp((0.6 * (acc.gapSum / acc.n) + 0.4 * (1 - weakestMastery)) * conf * 1.25);
  const round = (v: number) => Math.round(v * 1000) / 1000;
  return { knowledge_gap: round(gap), anxiety: round(anxiety), carelessness: round(careless) };
}

function evidenceFor(acc: Accumulator): Record<LearnerStateKey, Evidence[]> {
  const weakest = weakestSkill(acc);
  const gap: Evidence[] = [];
  if (weakest && (acc.mastery[weakest] ?? 1) < 0.55)
    gap.push({ code: 'weak_skill', params: { skill: weakest, pct: Math.round((acc.mastery[weakest] ?? 0) * 100) } });
  if (acc.conceptMisconceptions) gap.push({ code: 'concept_misconceptions', params: { count: acc.conceptMisconceptions } });
  if (acc.deepHints) gap.push({ code: 'deep_hints', params: { count: acc.deepHints, total: acc.n } });
  if (acc.slowErrors) gap.push({ code: 'slow_errors', params: { count: acc.slowErrors } });

  const anxiety: Evidence[] = [];
  if (acc.affect) anxiety.push({ code: 'affect_language', params: { count: acc.affect, quote: acc.affectQuote ?? '' } });
  if (acc.hesitations) anxiety.push({ code: 'hesitation', params: { count: acc.hesitations } });
  if (acc.hintBeforeTry) anxiety.push({ code: 'hint_before_try', params: { count: acc.hintBeforeTry } });
  if (acc.skips) anxiety.push({ code: 'skips', params: { count: acc.skips } });
  if (acc.manyEdits) anxiety.push({ code: 'many_edits', params: { count: acc.manyEdits } });

  const careless: Evidence[] = [];
  if (acc.fastErrors)
    careless.push({ code: 'fast_errors', params: { count: acc.fastErrors, seconds: Math.round(acc.fastThresholdMs / 1000) } });
  if (acc.slipOnMastered) careless.push({ code: 'slip_on_mastered', params: { count: acc.slipOnMastered } });
  if (acc.quickFixes) careless.push({ code: 'quick_fixes', params: { count: acc.quickFixes } });
  if (acc.slipMisconceptions) careless.push({ code: 'slip_misconceptions', params: { count: acc.slipMisconceptions } });

  // Strongest evidence first: qualitative signals, then by how often it was observed.
  const strength = (e: Evidence) => (e.code !== 'affect_language' && typeof e.params?.count === 'number' ? e.params.count : 99);
  const byStrength = (list: Evidence[]) => list.sort((a, b) => strength(b) - strength(a));
  return { knowledge_gap: byStrength(gap), anxiety: byStrength(anxiety), carelessness: byStrength(careless) };
}

function choosePrimary(acc: Accumulator, lv: Record<LearnerStateKey, number>): PrimaryState {
  if (acc.n < MIN_TASKS_FOR_STATE) return 'on_track';
  const [key, value] = (Object.entries(lv) as [LearnerStateKey, number][]).sort((a, b) => b[1] - a[1])[0];
  return value >= STATE_THRESHOLD ? key : 'on_track';
}

function recommend(acc: Accumulator, primary: PrimaryState): Recommendation {
  const weakest = weakestSkill(acc);
  switch (primary) {
    case 'anxiety':
      return { support: 'encouragement', pace: 'slower', focusSkill: weakest, reason: { code: 'rec_anxiety' } };
    case 'carelessness': {
      const entries = Object.entries(acc.skillFastErrors) as [SkillId, number][];
      const focus = entries.length ? entries.sort((a, b) => b[1] - a[1])[0][0] : weakest;
      return { support: 'self_check', pace: 'slower', focusSkill: focus, reason: { code: 'rec_careless' } };
    }
    case 'knowledge_gap':
      return { support: 'worked_example', pace: 'slower', focusSkill: weakest, reason: { code: 'rec_gap' } };
    default: {
      const acc_ = acc.n ? acc.firstTryCorrect / acc.n : 0;
      if (acc.n >= MIN_TASKS_FOR_STATE && acc_ >= 0.75)
        return { support: 'challenge', pace: 'faster', focusSkill: weakest, reason: { code: 'rec_challenge' } };
      return { support: 'standard', pace: 'normal', focusSkill: weakest, reason: { code: 'rec_standard' } };
    }
  }
}

export function estimateLearnerState(
  studentId: string,
  events: InteractionEvent[],
  now: number = Date.now(),
): LearnerSnapshot {
  const records = buildTaskRecords(events);
  const acc = newAccumulator();
  const timeline: TimelinePoint[] = [];

  for (const rec of records) {
    ingest(acc, rec);
    const first = rec.attempts[0];
    timeline.push({
      at: rec.shownAt,
      taskId: rec.taskId,
      skill: rec.skill,
      firstTryCorrect: !!first && first.correct && rec.hintsBeforeFirst === 0 && !rec.videoBeforeFirst,
      solved: rec.attempts.some((a) => a.correct),
      skipped: rec.skipped,
      responseMs: first ? first.responseMs : null,
      hints: rec.hints,
      masteryAfter: acc.mastery[rec.skill] ?? BKT_PARAMS.pInit,
      levels: levels(acc),
    });
  }

  const lv = levels(acc);
  const ev = evidenceFor(acc);
  const primary = choosePrimary(acc, lv);
  const lastActiveAt = events.length ? Math.max(...events.map((e) => e.at)) : null;

  if (primary === 'on_track' && acc.n >= MIN_TASKS_FOR_STATE && acc.firstTryCorrect / acc.n >= 0.7) {
    // Positive evidence matters for trust too.
    ev.knowledge_gap.unshift({ code: 'high_accuracy', params: { pct: Math.round((acc.firstTryCorrect / acc.n) * 100) } });
  }

  return {
    studentId,
    computedAt: now,
    mastery: acc.mastery,
    states: {
      knowledge_gap: { key: 'knowledge_gap', level: lv.knowledge_gap, evidence: ev.knowledge_gap },
      anxiety: { key: 'anxiety', level: lv.anxiety, evidence: ev.anxiety },
      carelessness: { key: 'carelessness', level: lv.carelessness, evidence: ev.carelessness },
    },
    primary,
    confidence: Math.round((acc.n / (acc.n + 4)) * 100) / 100,
    stats: {
      tasks: acc.n,
      firstTryAccuracy: acc.n ? acc.firstTryCorrect / acc.n : 0,
      medianResponseMs: median(acc.responseTimes),
      hintsPerTask: acc.n ? acc.hintsTotal / acc.n : 0,
      lastActiveAt,
    },
    recommendation: recommend(acc, primary),
    timeline,
  };
}

/** Difficulty of a task, for display. */
export function difficultyOf(taskId: string): number {
  return TASKS_BY_ID[taskId]?.difficulty ?? 1;
}
