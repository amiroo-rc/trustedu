import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams } from 'react-router-dom';
import { SKILLS_BY_ID } from '@/content';
import { createId } from '@/domain/ids';
import type { EventPayload, LearnerSnapshot, Misconception, SkillId, Task } from '@/domain/types';
import { useI18n } from '@/i18n';
import { checkAnswer, formatExpected } from '@/lib/answers';
import { useStudentInsights } from '@/services/hooks';
import { SESSION_LENGTH, nextTaskInSession, planSession, type SessionPlan, type TaskChoice } from '@/services/learner-model';
import { useServices } from '@/services/ServicesProvider';
import { idleThresholdMs, proactiveNudge, type Nudge, type NudgeTrigger } from '@/services/tutor';
import { Badge, Button, Icon, MathText, cx } from '@/ui';
import { TaskVisual } from '../shared/TaskVisual';
import { ExplainerPlayer } from './ExplainerPlayer';
import { SessionSummary, type TaskResult } from './SessionSummary';
import { TutorDrawer } from './TutorDrawer';
import s from './Practice.module.css';

const MAX_ATTEMPTS = 3;

type Phase = 'answering' | 'solved' | 'revealed';
type Feedback =
  | { kind: 'correct'; praise: number }
  | { kind: 'incorrect'; misconception?: Misconception }
  | { kind: 'unparseable' };

export function PracticePage() {
  const { skillId } = useParams();
  // "mix" is the session TrustEdu plans across all topics.
  if (skillId === 'mix') return <PracticeSession key="mix" skill={null} />;
  if (!skillId || !(skillId in SKILLS_BY_ID)) return <Navigate to="/student" replace />;
  return <PracticeSession key={skillId} skill={skillId as SkillId} />;
}

function PracticeSession({ skill }: { skill: SkillId | null }) {
  const i18n = useI18n();
  const { t, pick, pct } = i18n;
  const navigate = useNavigate();
  const { repo, session } = useServices();
  const { snapshot, events, loading } = useStudentInsights(session.studentId);

  const [sessionId, setSessionId] = useState(() => createId('ses'));
  const [choice, setChoice] = useState<TaskChoice | null>(null);
  const [seen, setSeen] = useState<string[]>([]);
  const [results, setResults] = useState<TaskResult[]>([]);
  const [phase, setPhase] = useState<Phase>('answering');
  const [answer, setAnswer] = useState('');
  const [attempts, setAttempts] = useState(0);
  const [hintLevel, setHintLevel] = useState(0);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [lastMisconception, setLastMisconception] = useState<Misconception | undefined>();
  const [videoOpen, setVideoOpen] = useState(false);
  const [tutorOpen, setTutorOpen] = useState(false);
  const [showVisual, setShowVisual] = useState(false);
  const [whyOpen, setWhyOpen] = useState(false);
  const [shakeKey, setShakeKey] = useState(0);
  const [finished, setFinished] = useState(false);
  const [nudge, setNudge] = useState<Nudge | null>(null);
  const [tutorIntro, setTutorIntro] = useState<string | null>(null);

  const startSnapshot = useRef<LearnerSnapshot | null>(null);
  const timing = useRef({ attemptStart: Date.now(), firstInput: null as number | null, edits: 0, videoSeen: false });
  const plan = useRef<SessionPlan | null>(null);
  /** The recognised mistake on the current task, to be tested again next. */
  const followUp = useRef<{ task: Task; misconceptionId: string } | null>(null);
  const followedUp = useRef(new Set<string>());
  const lastActivity = useRef(Date.now());
  const nudged = useRef(new Set<NudgeTrigger>());
  const inputRef = useRef<HTMLInputElement>(null);
  const nextRef = useRef<HTMLButtonElement>(null);

  const task: Task | null = choice?.task ?? null;
  const done = finished;
  const support = snapshot?.recommendation.support ?? 'standard';

  const solvedEver = useMemo(
    () => new Set(events.filter((e) => e.type === 'answer_submitted' && e.correct).map((e) => e.taskId)),
    [events],
  );

  const log = useCallback(
    (payload: EventPayload, forTask: Task) =>
      repo.record({ ...payload, studentId: session.studentId, sessionId, taskId: forTask.id, skill: forTask.skill } as never),
    [repo, session.studentId, sessionId],
  );

  const present = useCallback(
    (next: TaskChoice) => {
      setChoice(next);
      setSeen((s) => [...s, next.task.id]);
      setPhase('answering');
      setAnswer('');
      setAttempts(0);
      setHintLevel(0);
      setFeedback(null);
      setLastMisconception(undefined);
      setWhyOpen(false);
      setNudge(null);
      setTutorIntro(null);
      nudged.current = new Set();
      lastActivity.current = Date.now();
      setShowVisual(!!next.task.visual && (next.support === 'worked_example' || next.support === 'visual' || next.task.difficulty === 1));
      timing.current = { attemptStart: Date.now(), firstInput: null, edits: 0, videoSeen: false };
      void log({ type: 'task_shown' }, next.task);
      requestAnimationFrame(() => inputRef.current?.focus({ preventScroll: true }));
    },
    [log],
  );

  // First task as soon as the learner model has an estimate.
  useEffect(() => {
    if (loading || choice || done) return;
    startSnapshot.current = snapshot;
    plan.current = planSession(snapshot, skill ?? undefined);
    const first = nextTaskInSession(plan.current, snapshot, {
      index: 0,
      seen: new Set(),
      solvedEver,
      missStreak: 0,
      lastReason: null,
      pendingFollowUp: null,
    });
    if (first) present(first);
  }, [loading, choice, done, snapshot, skill, solvedEver, present]);

  /** The tutor speaks first. Each trigger fires at most once per task. */
  const offerNudge = useCallback(
    (trigger: NudgeTrigger, now?: { attempts: number; misconception?: Misconception }) => {
      const current = choice?.task;
      if (!current || nudged.current.has(trigger)) return;
      nudged.current.add(trigger);
      const next = proactiveNudge(trigger, {
        task: current,
        locale: i18n.locale,
        hintLevel,
        attempts: now?.attempts ?? attempts,
        solved: false,
        lastMisconception: now ? now.misconception : lastMisconception,
        support: snapshot?.recommendation.support ?? 'standard',
      });
      setNudge(next);
      void log({ type: 'tutor_message', role: 'tutor', text: next.text }, current);
    },
    [choice, i18n.locale, hintLevel, attempts, lastMisconception, snapshot, log],
  );

  // Watch for a student who is stuck: a long pause, or an answer rewritten again and again.
  const idleLimit = idleThresholdMs(snapshot?.stats.medianResponseMs, snapshot?.recommendation.support ?? 'standard');
  useEffect(() => {
    if (!choice || done || phase !== 'answering' || videoOpen || tutorOpen || nudge) return;
    lastActivity.current = Date.now();
    const id = window.setInterval(() => {
      if (document.hidden) {
        lastActivity.current = Date.now();
        return;
      }
      const idle = Date.now() - lastActivity.current;
      if (timing.current.edits >= 4 && idle > 6000) offerNudge('hesitating');
      else if (idle > idleLimit) offerNudge('idle');
    }, 1000);
    return () => window.clearInterval(id);
  }, [choice, done, phase, videoOpen, tutorOpen, nudge, idleLimit, offerNudge]);

  useEffect(() => {
    if (phase !== 'answering') nextRef.current?.focus({ preventScroll: true });
  }, [phase]);

  const finishTask = (result: TaskResult) => {
    const next = [...results, result];
    setResults(next);
    return next;
  };

  const goNext = (all: TaskResult[] = results) => {
    if (all.length >= SESSION_LENGTH) {
      setFinished(true);
      return;
    }
    if (!plan.current) return;
    let missStreak = 0;
    for (let i = all.length - 1; i >= 0 && !all[i].solved; i--) missStreak += 1;
    const pending = followUp.current && !followedUp.current.has(followUp.current.misconceptionId) ? followUp.current : null;
    const next = nextTaskInSession(plan.current, snapshot, {
      index: all.length,
      seen: new Set(seen),
      solvedEver,
      missStreak,
      lastReason: choice?.reason ?? null,
      pendingFollowUp: pending,
    });
    if (!next) return;
    // An easy task in between keeps the follow-up waiting for the task after it.
    if (next.reason !== 'confidence') {
      if (next.reason === 'followup' && pending) followedUp.current.add(pending.misconceptionId);
      followUp.current = null;
    }
    present(next);
  };

  const onInput = (e: ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    lastActivity.current = Date.now();
    if (timing.current.firstInput === null) timing.current.firstInput = Date.now();
    if (value.length < answer.length) timing.current.edits += 1;
    setAnswer(value);
    if (feedback?.kind === 'unparseable') setFeedback(null);
  };

  const insert = (text: string) => {
    const el = inputRef.current;
    lastActivity.current = Date.now();
    if (timing.current.firstInput === null) timing.current.firstInput = Date.now();
    const start = el?.selectionStart ?? answer.length;
    const end = el?.selectionEnd ?? answer.length;
    const value = answer.slice(0, start) + text + answer.slice(end);
    setAnswer(value);
    requestAnimationFrame(() => {
      el?.focus();
      el?.setSelectionRange(start + text.length, start + text.length);
    });
  };

  const submit = (e?: FormEvent) => {
    e?.preventDefault();
    if (!task || phase !== 'answering' || !answer.trim()) return;
    const check = checkAnswer(task, answer);
    if (check.status === 'unparseable') {
      setFeedback({ kind: 'unparseable' });
      setShakeKey((k) => k + 1);
      return;
    }
    const now = Date.now();
    lastActivity.current = now;
    setNudge(null);
    const attemptNo = attempts + 1;
    const correct = check.status === 'correct';
    void log(
      {
        type: 'answer_submitted',
        answer: answer.trim(),
        correct,
        responseMs: now - timing.current.attemptStart,
        firstInputMs: timing.current.firstInput !== null ? timing.current.firstInput - timing.current.attemptStart : null,
        attemptNo,
        edits: timing.current.edits,
        misconceptionId: check.misconception?.id,
        misconceptionKind: check.misconception?.kind,
      },
      task,
    );
    setAttempts(attemptNo);
    const videoSeen = timing.current.videoSeen;
    timing.current = { attemptStart: now, firstInput: null, edits: 0, videoSeen };

    const base = { taskId: task.id, skill: task.skill, reason: choice?.reason ?? 'focus', hints: hintLevel } as const;
    if (correct) {
      setPhase('solved');
      setFeedback({ kind: 'correct', praise: Math.floor(Math.random() * 4) + 1 });
      const firstTry = attemptNo === 1 && hintLevel === 0 && !videoSeen;
      finishTask({ ...base, firstTry, solved: true, skipped: false, fixedMistake: choice?.reason === 'followup' && firstTry });
    } else {
      setLastMisconception(check.misconception);
      if (check.misconception) followUp.current = { task, misconceptionId: check.misconception.id };
      setFeedback({ kind: 'incorrect', misconception: check.misconception });
      setShakeKey((k) => k + 1);
      if (attemptNo >= MAX_ATTEMPTS) {
        setPhase('revealed');
        finishTask({ ...base, firstTry: false, solved: false, skipped: false });
      } else {
        if (attemptNo === 2) offerNudge('second_miss', { attempts: attemptNo, misconception: check.misconception });
        requestAnimationFrame(() => inputRef.current?.select());
      }
    }
  };

  const showHint = () => {
    if (!task || hintLevel >= task.hints.length) return;
    const level = hintLevel + 1;
    lastActivity.current = Date.now();
    setNudge(null);
    setHintLevel(level);
    void log({ type: 'hint_requested', level }, task);
  };

  const openVideo = () => {
    if (!task) return;
    timing.current.videoSeen = true;
    setNudge(null);
    void log({ type: 'explanation_viewed', mode: 'video' }, task);
    setVideoOpen(true);
  };

  const skip = () => {
    if (!task) return;
    void log({ type: 'task_skipped' }, task);
    const all = finishTask({
      taskId: task.id,
      skill: task.skill,
      reason: choice?.reason ?? 'focus',
      firstTry: false,
      solved: false,
      skipped: true,
      hints: hintLevel,
    });
    goNext(all);
  };

  const restart = () => {
    setSessionId(createId('ses'));
    setFinished(false);
    setResults([]);
    setSeen([]);
    setChoice(null);
    plan.current = null;
    followUp.current = null;
    followedUp.current = new Set();
  };

  const talkToTutor = () => {
    setTutorIntro(nudge?.text ?? null);
    setNudge(null);
    setTutorOpen(true);
  };

  /* ------------------------------------------------------------------ */

  if (done) {
    return (
      <SessionSummary
        skill={plan.current?.focus ?? skill ?? 'fractions'}
        mixed={skill === null}
        results={results}
        before={startSnapshot.current}
        after={snapshot}
        onAgain={restart}
        onHome={() => navigate('/student')}
      />
    );
  }

  if (!task || !choice) {
    return (
      <div className={cx('container', s.page)}>
        <div className="skeleton" style={{ height: 380, marginTop: 24 }} />
      </div>
    );
  }

  const skillMeta = SKILLS_BY_ID[task.skill];
  const hintsLeft = task.hints.length - hintLevel;
  const position = results.length + (phase === 'answering' ? 1 : 0);

  return (
    <div className={cx('container', s.page)}>
      {/* ------------------------- Session bar ------------------------- */}
      <div className={s.topbar}>
        <Button variant="ghost" size="sm" icon="arrowLeft" onClick={() => navigate('/student')}>
          <span className={s.hideSm}>{t('student.practice.exit')}</span>
        </Button>
        <div className={s.sessionTitle}>
          <span aria-hidden>{skillMeta.emoji}</span>
          <strong>{pick(skillMeta.name)}</strong>
        </div>
        <ol className={s.dots} aria-label={t('student.practice.progress', { current: Math.min(position, SESSION_LENGTH), total: SESSION_LENGTH })}>
          {Array.from({ length: SESSION_LENGTH }, (_, i) => {
            const r = results[i];
            const state = r ? (r.firstTry ? 'first' : r.solved ? 'later' : r.skipped ? 'skipped' : 'missed') : i === results.length ? 'current' : 'todo';
            return <li key={i} className={cx(s.dot, s[`dot_${state}`])} />;
          })}
        </ol>
      </div>

      {support === 'encouragement' && (
        <div className={cx(s.calm, 'animate-in')} role="note">
          <Icon name="heart" size={18} />
          <span>{t('student.practice.calm')}</span>
        </div>
      )}

      <div className={s.layout}>
        {/* ------------------------- Task card ------------------------- */}
        <section className={cx('card', s.taskCard)} aria-labelledby="task-prompt" key={task.id}>
          <div className={s.taskMeta}>
            <Badge tone={task.difficulty === 1 ? 'ok' : task.difficulty === 2 ? 'sun' : 'accent'}>
              {t('student.practice.level', { level: task.difficulty })}
            </Badge>
            {support === 'challenge' && (
              <Badge tone="accent" icon="flame">
                {t('student.practice.challenge')}
              </Badge>
            )}
            {choice.reason !== 'focus' && <Badge tone="brand">{t(`student.practice.reason.${choice.reason}`)}</Badge>}
            <button type="button" className={s.why} aria-expanded={whyOpen} onClick={() => setWhyOpen((v) => !v)}>
              <Icon name="info" size={15} />
              {t('student.practice.whyThis')}
            </button>
          </div>

          {whyOpen && (
            <p className={cx(s.whyText, 'animate-in')}>
              {t('student.practice.whyText', { mastery: pct(choice.mastery), level: choice.target })} {t(`student.practice.whyReason.${choice.reason}`)}{' '}
              {t(`student.practice.whySupport.${choice.support}`)}
            </p>
          )}

          <h1 id="task-prompt" className={s.prompt}>
            <MathText text={pick(task.prompt)} />
          </h1>

          {task.visual && (
            <div className={s.visualWrap}>
              {showVisual ? (
                <div className={cx(s.visual, 'animate-in')}>
                  <TaskVisual visual={task.visual} highlight={hintLevel} />
                </div>
              ) : (
                <button type="button" className={s.showVisual} onClick={() => setShowVisual(true)}>
                  <Icon name="eye" size={16} /> {t('student.practice.showPicture')}
                </button>
              )}
            </div>
          )}

          {hintLevel > 0 && (
            <ol className={s.hints} aria-label={t('student.practice.hints')}>
              {task.hints.slice(0, hintLevel).map((h, i) => (
                <li key={i} className={cx(s.hint, 'animate-in')}>
                  <span className={s.hintNo}>
                    <Icon name="lightbulb" size={15} />
                  </span>
                  <MathText text={pick(h)} />
                </li>
              ))}
            </ol>
          )}

          {/* ------------------------- Answer ------------------------- */}
          {phase === 'answering' ? (
            <form className={s.answerForm} onSubmit={submit}>
              <label htmlFor="answer" className="visually-hidden">
                {t('student.practice.answerLabel')}
              </label>
              <div key={shakeKey} className={cx(s.answerRow, shakeKey > 0 && feedback?.kind !== 'correct' && s.shake)}>
                <input
                  id="answer"
                  ref={inputRef}
                  className={cx('input', s.answerInput)}
                  value={answer}
                  onChange={onInput}
                  placeholder={task.answer.kind === 'fraction' ? t('student.practice.placeholderFraction') : t('student.practice.placeholderNumber')}
                  inputMode="text"
                  autoComplete="off"
                  autoCorrect="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-describedby="feedback"
                  aria-invalid={feedback?.kind === 'incorrect' || feedback?.kind === 'unparseable'}
                />
                {task.answer.kind === 'number' && task.answer.unit && <span className={s.unit}>{task.answer.unit}</span>}
                <Button type="submit" variant="primary" size="lg" disabled={!answer.trim()} className={s.checkBtn}>
                  {t('student.practice.check')}
                </Button>
              </div>
              <div className={s.keys} aria-label={t('student.practice.quickKeys')}>
                {['/', '−', ',', ' '].map((k) => (
                  <button key={k} type="button" className={s.key} onClick={() => insert(k === '−' ? '-' : k)} aria-label={k === ' ' ? t('student.practice.space') : k}>
                    {k === ' ' ? '␣' : k}
                  </button>
                ))}
                <span className="tiny subtle">{t('student.practice.enterHint')}</span>
              </div>
              {support === 'self_check' && (
                <div className={s.selfCheck} role="note">
                  <Icon name="target" size={16} />
                  <span>{t('student.practice.selfCheck')}</span>
                </div>
              )}
            </form>
          ) : null}

          {/* ------------------------- Feedback ------------------------- */}
          <div id="feedback" aria-live="polite">
            {feedback?.kind === 'correct' && (
              <div className={cx(s.feedback, s.fbCorrect)}>
                <Burst />
                <span className={s.fbIcon}>
                  <Icon name="check" size={22} />
                </span>
                <div>
                  <strong>{i18n.tx(`student.practice.praise${feedback.praise}`)}</strong>
                  <p className="small">
                    {attempts === 1 && hintLevel === 0 ? t('student.practice.firstTry') : t('student.practice.solvedAfter', { count: attempts })}
                  </p>
                </div>
              </div>
            )}
            {feedback?.kind === 'incorrect' && phase === 'answering' && (
              <div className={cx(s.feedback, s.fbWrong)}>
                <span className={s.fbIcon}>
                  <Icon name="refresh" size={20} />
                </span>
                <div>
                  <strong>{feedback.misconception?.kind === 'slip' ? t('student.practice.almost') : t('student.practice.notYet')}</strong>
                  <p className="small">{feedback.misconception ? pick(feedback.misconception.feedback) : t('student.practice.tryAgainGeneric')}</p>
                  <p className="tiny subtle">{t('student.practice.attemptsLeft', { count: MAX_ATTEMPTS - attempts })}</p>
                </div>
              </div>
            )}
            {feedback?.kind === 'unparseable' && (
              <div className={cx(s.feedback, s.fbInfo)}>
                <span className={s.fbIcon}>
                  <Icon name="info" size={20} />
                </span>
                <p className="small">{t('student.practice.unparseable')}</p>
              </div>
            )}
            {phase === 'revealed' && (
              <div className={cx(s.feedback, s.fbReveal)}>
                <span className={s.fbIcon}>
                  <Icon name="book" size={20} />
                </span>
                <div style={{ minWidth: 0 }}>
                  <strong>{t('student.practice.revealTitle')}</strong>
                  <ol className={s.revealSteps}>
                    {task.steps.map((st, i) => (
                      <li key={i}>
                        <MathText text={pick(st)} />
                      </li>
                    ))}
                  </ol>
                  <p className="small">
                    {t('student.practice.answerWas')} <strong>{formatExpected(task)}</strong>
                  </p>
                </div>
              </div>
            )}
          </div>

          {/* ------------------------- Tutor steps in ------------------------- */}
          <div aria-live="polite">
            {nudge && phase === 'answering' && (
              <div className={cx(s.nudge, 'animate-in')} role="group" aria-label={t('student.practice.nudge.label')}>
                <span className={s.nudgeAvatar} aria-hidden>
                  <Icon name="sparkles" size={17} />
                </span>
                <div className={s.nudgeBody}>
                  <p className="tiny subtle">{t('student.practice.nudge.label')}</p>
                  <p>{nudge.text}</p>
                  <div className={s.nudgeActions}>
                    {nudge.offer === 'hint' ? (
                      <Button size="sm" variant="primary" icon="lightbulb" onClick={showHint}>
                        {t('student.practice.nudge.hint')}
                      </Button>
                    ) : (
                      <Button size="sm" variant="primary" icon="play" onClick={openVideo}>
                        {t('student.practice.nudge.explainer')}
                      </Button>
                    )}
                    <Button size="sm" variant="soft" icon="chat" onClick={talkToTutor}>
                      {t('student.practice.nudge.talk')}
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setNudge(null)}>
                      {t('student.practice.nudge.dismiss')}
                    </Button>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* ------------------------- Card footer ------------------------- */}
          <div className={s.cardFoot}>
            {phase === 'answering' ? (
              <Button variant="ghost" size="sm" icon="skip" onClick={skip}>
                {t('student.practice.skip')}
              </Button>
            ) : (
              <span />
            )}
            {phase !== 'answering' && (
              <Button ref={nextRef} variant="primary" size="lg" iconRight="arrowRight" onClick={() => goNext()}>
                {results.length >= SESSION_LENGTH ? t('student.practice.finish') : t('student.practice.next')}
              </Button>
            )}
          </div>
        </section>

        {/* ------------------------- Support ------------------------- */}
        <aside className={s.support} aria-label={t('student.practice.supportLabel')}>
          <p className={cx('eyebrow', s.hideSm)}>{t('student.practice.supportLabel')}</p>
          <SupportButton
            icon="lightbulb"
            title={t('student.practice.hintBtn')}
            meta={hintsLeft > 0 ? t('student.practice.hintsLeft', { count: hintsLeft }) : t('student.practice.noHints')}
            onClick={showHint}
            disabled={hintsLeft === 0 || phase !== 'answering'}
            highlight={support === 'self_check' ? false : attempts > 0 && hintLevel === 0}
          />
          <SupportButton
            icon="play"
            title={t('student.practice.videoBtn')}
            meta={t('student.practice.videoMeta')}
            onClick={openVideo}
            highlight={support === 'worked_example' || support === 'visual'}
          />
          <SupportButton
            icon="chat"
            title={t('student.practice.tutorBtn')}
            meta={t('student.practice.tutorMeta')}
            onClick={() => setTutorOpen(true)}
            highlight={support === 'encouragement'}
          />
        </aside>
      </div>

      <ExplainerPlayer open={videoOpen} onClose={() => setVideoOpen(false)} task={task} />
      <TutorDrawer
        key={task.id}
        open={tutorOpen}
        onClose={() => setTutorOpen(false)}
        context={{ task, locale: i18n.locale, hintLevel, attempts, solved: phase === 'solved', lastMisconception, support }}
        onMessage={(role, text) => void log({ type: 'tutor_message', role, text }, task)}
        onHintRevealed={showHint}
        intro={tutorIntro}
      />
    </div>
  );
}

function SupportButton({
  icon,
  title,
  meta,
  onClick,
  disabled,
  highlight,
}: {
  icon: 'lightbulb' | 'play' | 'chat';
  title: string;
  meta: string;
  onClick: () => void;
  disabled?: boolean;
  highlight?: boolean;
}) {
  return (
    <button type="button" className={cx(s.supportBtn, highlight && s.supportHighlight)} onClick={onClick} disabled={disabled}>
      <span className={cx(s.supportIcon, s[`supportIcon_${icon}`])}>
        <Icon name={icon} size={20} />
      </span>
      <span className={s.supportText}>
        <strong>{title}</strong>
        <span className="tiny subtle">{meta}</span>
      </span>
      <Icon name="chevronRight" size={18} className={s.hideSm} />
    </button>
  );
}

/** A small celebratory particle burst (respects reduced motion via global CSS). */
function Burst() {
  const parts = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => ({
        angle: (i / 14) * 360 + Math.random() * 18,
        dist: 34 + Math.random() * 30,
        color: ['var(--brand)', 'var(--accent)', 'var(--sun)', 'var(--state-gap)'][i % 4],
        delay: Math.random() * 80,
      })),
    [],
  );
  return (
    <span className={s.burst} aria-hidden>
      {parts.map((p, i) => (
        <span
          key={i}
          style={{
            ['--a' as string]: `${p.angle}deg`,
            ['--d' as string]: `${p.dist}px`,
            background: p.color,
            animationDelay: `${p.delay}ms`,
          }}
        />
      ))}
    </span>
  );
}
