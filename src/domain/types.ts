/**
 * Core domain model. Everything the UI, the data layer and the learner model
 * exchange is defined here, so each layer can be replaced independently.
 */

export type Locale = 'en' | 'de';
export type LocalizedText = Record<Locale, string>;

export type SkillId = 'fractions' | 'integers' | 'equations' | 'percent';

export interface Skill {
  id: SkillId;
  name: LocalizedText;
  blurb: LocalizedText;
  /** Visual identity used across student and teacher views. */
  hue: number;
  emoji: string;
}

export type Difficulty = 1 | 2 | 3;

export type AnswerSpec =
  | { kind: 'number'; value: number; tolerance?: number; unit?: string }
  | { kind: 'fraction'; num: number; den: number };

export interface Misconception {
  id: string;
  /** "concept" = a misunderstanding; "slip" = a careless execution error. */
  kind: 'concept' | 'slip';
  answers: string[];
  feedback: LocalizedText;
}

export type TaskVisual =
  | { type: 'fraction-bars'; fractions: Array<[number, number]> }
  | { type: 'number-line'; from: number; to: number; marks: number[] }
  | { type: 'balance'; left: string; right: string }
  | { type: 'percent-grid'; percent: number };

export interface Task {
  id: string;
  skill: SkillId;
  difficulty: Difficulty;
  /** May contain inline LaTeX wrapped in $…$. */
  prompt: LocalizedText;
  answer: AnswerSpec;
  /** Graded hints, from a gentle nudge to almost the full solution. */
  hints: LocalizedText[];
  /** Worked solution, shown step by step in the explainer video. */
  steps: LocalizedText[];
  misconceptions?: Misconception[];
  visual?: TaskVisual;
}

/* ------------------------------------------------------------------ */
/* Interaction events: the raw data the platform records.              */
/* ------------------------------------------------------------------ */

export type EventPayload =
  | { type: 'task_shown' }
  | {
      type: 'answer_submitted';
      answer: string;
      correct: boolean;
      /** Time from task shown (or previous attempt) to submission. */
      responseMs: number;
      /** Time until the first keystroke for this attempt. */
      firstInputMs: number | null;
      attemptNo: number;
      /** How many times the student deleted characters before submitting. */
      edits: number;
      misconceptionId?: string;
      misconceptionKind?: Misconception['kind'];
    }
  | { type: 'hint_requested'; level: number }
  | { type: 'explanation_viewed'; mode: 'video' }
  | { type: 'tutor_message'; role: 'student' | 'tutor'; text: string }
  | { type: 'task_skipped' };

export type EventType = EventPayload['type'];

export interface EventContext {
  studentId: string;
  sessionId: string;
  taskId: string;
  skill: SkillId;
}

export type InteractionEvent = EventContext & EventPayload & { id: string; at: number };

export type NewInteractionEvent = EventContext & EventPayload & { at?: number };

/* ------------------------------------------------------------------ */
/* People                                                              */
/* ------------------------------------------------------------------ */

export interface StudentProfile {
  id: string;
  displayName: string;
  classId: string;
  /** Hue for the generated avatar, so no photos are needed. */
  avatarHue: number;
  /** The student currently using this browser (live demo). */
  isLive?: boolean;
}

export interface ClassInfo {
  id: string;
  name: string;
  subject: LocalizedText;
}

/* ------------------------------------------------------------------ */
/* Learner model output                                                */
/* ------------------------------------------------------------------ */

export type LearnerStateKey = 'knowledge_gap' | 'anxiety' | 'carelessness';
export type PrimaryState = LearnerStateKey | 'on_track';

/** A piece of evidence, localised at render time from its code. */
export interface Evidence {
  code: string;
  params?: Record<string, string | number>;
}

export interface StateEstimate {
  key: LearnerStateKey;
  /** 0 … 1 */
  level: number;
  evidence: Evidence[];
}

export type SupportMode = 'worked_example' | 'visual' | 'encouragement' | 'self_check' | 'challenge' | 'standard';

export interface Recommendation {
  support: SupportMode;
  pace: 'slower' | 'normal' | 'faster';
  focusSkill: SkillId | null;
  reason: Evidence;
}

export interface TimelinePoint {
  at: number;
  taskId: string;
  skill: SkillId;
  firstTryCorrect: boolean;
  solved: boolean;
  skipped: boolean;
  responseMs: number | null;
  hints: number;
  masteryAfter: number;
  levels: Record<LearnerStateKey, number>;
}

export interface LearnerSnapshot {
  studentId: string;
  computedAt: number;
  /** 0 … 1 per practised skill (Bayesian Knowledge Tracing). */
  mastery: Partial<Record<SkillId, number>>;
  states: Record<LearnerStateKey, StateEstimate>;
  primary: PrimaryState;
  /** 0 … 1: how much data supports this estimate. */
  confidence: number;
  stats: {
    tasks: number;
    firstTryAccuracy: number;
    medianResponseMs: number | null;
    hintsPerTask: number;
    lastActiveAt: number | null;
  };
  recommendation: Recommendation;
  timeline: TimelinePoint[];
}

/** Omit that keeps discriminated unions intact. */
export type DistributiveOmit<T, K extends PropertyKey> = T extends unknown ? Omit<T, K> : never;
