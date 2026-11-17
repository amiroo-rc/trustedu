import { Link, useParams } from 'react-router-dom';
import { SKILLS, TASKS_BY_ID } from '@/content';
import type { LearnerStateKey } from '@/domain/types';
import { useI18n } from '@/i18n';
import { isAffectMessage } from '@/services/learner-model/estimate';
import { useClassInsights, useStudentInsights } from '@/services/hooks';
import { useServices } from '@/services/ServicesProvider';
import { Avatar, Badge, ButtonLink, Icon, MathText, ProgressBar, cx } from '@/ui';
import { ResponseScatter, StateHistoryChart } from '../shared/charts';
import { STATE_KEYS, STATE_META, StateChip, evidenceText } from '../shared/states';
import s from './Teacher.module.css';

export function StudentDetail() {
  const { studentId } = useParams();
  const i18n = useI18n();
  const { t, pick, pct, seconds, ago } = i18n;
  const { learnerModel } = useServices();
  const { loading, profile, snapshot, events } = useStudentInsights(studentId);
  const { classInfo } = useClassInsights(profile?.classId ?? '');

  if (loading) {
    return (
      <div className={s.page}>
        <div className="skeleton" style={{ height: 90, marginBottom: 16 }} />
        <div className="skeleton" style={{ height: 420 }} />
      </div>
    );
  }

  if (!profile || !snapshot) {
    return (
      <div className={s.page}>
        <p className="muted">{t('teacher.detail.notFound')}</p>
        <ButtonLink to="/teacher" icon="arrowLeft" style={{ marginTop: 12 }}>
          {t('teacher.detail.back')}
        </ButtonLink>
      </div>
    );
  }

  const primary = snapshot.primary;
  const orderedStates: LearnerStateKey[] = [...STATE_KEYS].sort((a, b) => snapshot.states[b].level - snapshot.states[a].level);
  const messages = events.filter((e) => e.type === 'tutor_message' && e.role === 'student').slice(-6).reverse();
  const recent = [...snapshot.timeline].reverse().slice(0, 8);

  return (
    <div className={s.page}>
      <nav className={s.crumbs} aria-label={t('teacher.nav.breadcrumb')}>
        <Link to="/teacher">{t('teacher.nav.overview')}</Link>
        <Icon name="chevronRight" size={14} />
        <Link to={`/teacher/classes/${profile.classId}`}>{t('teacher.title', { name: classInfo?.name ?? '…' })}</Link>
        <Icon name="chevronRight" size={14} />
        <span aria-current="page">{profile.displayName}</span>
      </nav>

      <header className={cx('card', s.detailHead)} style={{ ['--c' as string]: STATE_META[primary].color }}>
        <Avatar name={profile.displayName} hue={profile.avatarHue} size={64} live={profile.isLive} />
        <div className="grow">
          <div className="row wrap" style={{ gap: 10 }}>
            <h1 className="display" style={{ fontSize: 'clamp(26px, 4vw, 34px)' }}>
              {profile.displayName}
            </h1>
            {profile.isLive && <Badge tone="brand">{t('teacher.students.liveYou')}</Badge>}
          </div>
          <p className="small muted">
            {snapshot.stats.tasks ? t('teacher.detail.lastActive', { when: ago(snapshot.stats.lastActiveAt) }) : t('teacher.students.noActivity')}
          </p>
        </div>
        <div className={s.detailState}>
          <StateChip state={primary} />
          <span className="tiny subtle">{t('teacher.detail.confidence', { value: pct(snapshot.confidence) })}</span>
        </div>
      </header>

      <div className={s.detailGrid}>
        <div className="stack" style={{ gap: 16, minWidth: 0 }}>
          {/* ------------------------- Recommendation ------------------------- */}
          <section className={cx('card card--pad', s.recommend)} style={{ ['--c' as string]: STATE_META[primary].color, ['--soft' as string]: STATE_META[primary].soft }}>
            <span className={s.recIcon}>
              <Icon name={STATE_META[primary].icon} size={22} />
            </span>
            <div>
              <p className="eyebrow">{t('teacher.detail.suggested')}</p>
              <h2 className={s.recTitle}>{t(`states.${primary}.teacherAction`)}</h2>
              <p className="small muted" style={{ marginTop: 6 }}>
                <Icon name="sparkles" size={14} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
                {t('teacher.detail.platformDoes')} {t(`states.${primary}.adaptation`)}
              </p>
            </div>
          </section>

          {/* ------------------------- Why ------------------------- */}
          <section className="card card--pad" aria-labelledby="why-title">
            <h2 id="why-title" className={s.h2}>
              <Icon name="eye" size={18} /> {t('teacher.detail.whyTitle')}
            </h2>
            <p className="small muted" style={{ margin: '4px 0 16px' }}>
              {t('teacher.detail.whySub')}
            </p>
            <div className={s.stateRows}>
              {orderedStates.map((k) => {
                const st = snapshot.states[k];
                const active = k === primary;
                return (
                  <div key={k} className={cx(s.stateRow, active && s.stateRowActive)} style={{ ['--c' as string]: STATE_META[k].color }}>
                    <div className="row" style={{ gap: 10 }}>
                      <span className={s.stateIconSm} style={{ background: STATE_META[k].soft, color: STATE_META[k].color }}>
                        <Icon name={STATE_META[k].icon} size={16} />
                      </span>
                      <strong className="grow">{t(`states.${k}.label`)}</strong>
                      <span className="tabular" style={{ fontWeight: 700, color: STATE_META[k].color }}>
                        {pct(st.level)}
                      </span>
                    </div>
                    <div className={s.gauge}>
                      <ProgressBar value={st.level} color={STATE_META[k].color} height={8} label={t(`states.${k}.label`)} />
                      <span className={s.threshold} style={{ left: '40%' }} title={t('teacher.detail.threshold')} />
                    </div>
                    {st.evidence.length > 0 ? (
                      <ul className={s.evidence}>
                        {st.evidence.map((e, i) => (
                          <li key={i}>{evidenceText(i18n, e)}</li>
                        ))}
                      </ul>
                    ) : (
                      <p className="tiny subtle">{t('teacher.detail.noSignals')}</p>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* ------------------------- Charts ------------------------- */}
          <section className="card card--pad" aria-labelledby="hist-title">
            <h2 id="hist-title" className={s.h2}>
              <Icon name="trending" size={18} /> {t('teacher.detail.stateHistory')}
            </h2>
            <p className="small muted" style={{ margin: '4px 0 14px' }}>
              {t('teacher.detail.stateHistorySub')}
            </p>
            <StateHistoryChart timeline={snapshot.timeline} />
          </section>

          <section className="card card--pad" aria-labelledby="rt-title">
            <h2 id="rt-title" className={s.h2}>
              <Icon name="clock" size={18} /> {t('teacher.detail.responseTimes')}
            </h2>
            <p className="small muted" style={{ margin: '4px 0 14px' }}>
              {t('teacher.detail.responseTimesSub')}
            </p>
            <ResponseScatter timeline={snapshot.timeline} />
          </section>
        </div>

        <aside className="stack" style={{ gap: 16, minWidth: 0 }}>
          {/* ------------------------- Stats ------------------------- */}
          <section className={cx('card card--pad', s.statsCard)}>
            <Stat label={t('teacher.detail.tasks')} value={String(snapshot.stats.tasks)} />
            <Stat label={t('teacher.detail.firstTry')} value={snapshot.stats.tasks ? pct(snapshot.stats.firstTryAccuracy) : '–'} />
            <Stat label={t('teacher.detail.medianTime')} value={seconds(snapshot.stats.medianResponseMs)} />
            <Stat label={t('teacher.detail.hintsPerTask')} value={snapshot.stats.tasks ? i18n.num(Math.round(snapshot.stats.hintsPerTask * 10) / 10) : '–'} />
          </section>

          {/* ------------------------- Mastery ------------------------- */}
          <section className="card card--pad" aria-labelledby="mastery-title">
            <h2 id="mastery-title" className={s.h2}>
              <Icon name="target" size={18} /> {t('teacher.detail.mastery')}
            </h2>
            <div className="stack" style={{ gap: 14, marginTop: 14 }}>
              {SKILLS.map((sk) => {
                const m = snapshot.mastery[sk.id];
                return (
                  <div key={sk.id}>
                    <div className="row small" style={{ justifyContent: 'space-between', marginBottom: 6 }}>
                      <span>
                        <span aria-hidden>{sk.emoji}</span> {pick(sk.name)}
                      </span>
                      <strong className="tabular">{m === undefined ? t('teacher.detail.notPractised') : pct(m)}</strong>
                    </div>
                    <ProgressBar value={m ?? 0} color={`hsl(${sk.hue} 55% 46%)`} label={pick(sk.name)} />
                  </div>
                );
              })}
            </div>
          </section>

          {/* ------------------------- Tutor messages ------------------------- */}
          <section className="card card--pad" aria-labelledby="msg-title">
            <h2 id="msg-title" className={s.h2}>
              <Icon name="chat" size={18} /> {t('teacher.detail.messages')}
            </h2>
            {messages.length === 0 ? (
              <p className="small muted" style={{ marginTop: 10 }}>
                {t('teacher.detail.noMessages')}
              </p>
            ) : (
              <ul className={s.messages}>
                {messages.map((m) =>
                  m.type === 'tutor_message' ? (
                    <li key={m.id} className={cx(s.message, isAffectMessage(m.text) && s.messageFlag)}>
                      <p>“{m.text}”</p>
                      <span className="tiny subtle">
                        {ago(m.at)}
                        {isAffectMessage(m.text) && (
                          <>
                            {' · '}
                            <span style={{ color: 'var(--state-anxiety)', fontWeight: 600 }}>{t('teacher.detail.flagged')}</span>
                          </>
                        )}
                      </span>
                    </li>
                  ) : null,
                )}
              </ul>
            )}
            <p className="tiny subtle row" style={{ gap: 5, marginTop: 10 }}>
              <Icon name="lock" size={13} /> {t('teacher.detail.privacy')}
            </p>
          </section>

          {/* ------------------------- Activity ------------------------- */}
          <section className="card card--pad" aria-labelledby="act-title">
            <h2 id="act-title" className={s.h2}>
              <Icon name="layers" size={18} /> {t('teacher.detail.recent')}
            </h2>
            {recent.length === 0 ? (
              <p className="small muted" style={{ marginTop: 10 }}>
                {t('teacher.students.noActivity')}
              </p>
            ) : (
              <ul className={s.activity}>
                {recent.map((p, i) => {
                  const task = TASKS_BY_ID[p.taskId];
                  const status = p.firstTryCorrect ? 'first' : p.solved ? 'later' : p.skipped ? 'skipped' : 'missed';
                  return (
                    <li key={i} className={s.activityItem}>
                      <span className={cx(s.activityDot, s[`act_${status}`])} />
                      <div className="grow" style={{ minWidth: 0 }}>
                        <div className={cx('small', s.clamp1)}>{task ? <MathText text={pick(task.prompt)} /> : p.taskId}</div>
                        <span className="tiny subtle">
                          {t(`teacher.detail.status.${status}`)} · {seconds(p.responseMs)}
                          {p.hints > 0 && ` · ${t('teacher.detail.hintsN', { count: p.hints })}`}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </section>

          <p className="tiny subtle" style={{ textAlign: 'center' }}>
            {t('teacher.detail.modelInfo', { model: learnerModel.name, events: events.length })}
          </p>
        </aside>
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className={s.stat}>
      <span className="tiny muted">{label}</span>
      <strong className="tabular">{value}</strong>
    </div>
  );
}
