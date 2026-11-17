import { useMemo, useState } from 'react';
import { SKILLS, SKILLS_BY_ID } from '@/content';
import type { SkillId } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useStudentInsights } from '@/services/hooks';
import { useServices } from '@/services/ServicesProvider';
import { planSession, type TaskReason } from '@/services/learner-model';
import { BKT_PARAMS } from '@/services/learner-model/estimate';
import { Badge, Button, ButtonLink, Icon, Ring, cx } from '@/ui';
import s from './Student.module.css';

export function StudentHome() {
  const i18n = useI18n();
  const { t, pick, pct } = i18n;
  const { session, repo } = useServices();
  const { snapshot, profile, loading } = useStudentInsights(session.studentId);
  const [confirmReset, setConfirmReset] = useState(false);

  const mastery = (id: SkillId) => snapshot?.mastery[id] ?? BKT_PARAMS.pInit;
  const practised = (id: SkillId) => snapshot?.mastery[id] !== undefined;
  // The session TrustEdu would run right now, grouped by topic for the preview.
  const plan = useMemo(() => planSession(snapshot), [snapshot]);
  const planGroups = useMemo(() => {
    const groups = new Map<SkillId, { skill: SkillId; count: number; reason: TaskReason }>();
    for (const slot of plan.slots) {
      const g = groups.get(slot.skill);
      if (g) g.count += 1;
      else groups.set(slot.skill, { skill: slot.skill, count: 1, reason: slot.reason });
    }
    return [...groups.values()].sort((a, b) => b.count - a.count);
  }, [plan]);
  const focus: SkillId = plan.focus;
  const focusSkill = SKILLS_BY_ID[focus];
  const support = snapshot?.recommendation.support ?? 'standard';
  const tasksDone = snapshot?.stats.tasks ?? 0;
  const hour = new Date().getHours();
  const greeting = hour < 11 ? t('student.home.morning') : hour < 18 ? t('student.home.day') : t('student.home.evening');

  return (
    <div className={cx('container', s.home)}>
      <header className={cx(s.homeHead, 'animate-in')}>
        <p className="eyebrow">{t('student.home.eyebrow')}</p>
        <h1 className="display" style={{ fontSize: 'clamp(30px, 5vw, 44px)' }}>
          {greeting}, {profile?.displayName ?? 'Alex'} <span className={s.wave}>👋</span>
        </h1>
        <p className="muted">{tasksDone ? t('student.home.subtitleBack', { count: tasksDone }) : t('student.home.subtitleNew')}</p>
      </header>

      {/* ------------------------- Step 1: start here ------------------------- */}
      <div className={s.homeGrid}>
        {/* ------------------------- Next up ------------------------- */}
        <section className={cx(s.nextCard, 'animate-in')} style={{ ['--hue' as string]: focusSkill.hue }} aria-labelledby="next-title">
          <div className={s.nextGlow} aria-hidden />
          <div className={s.nextBody}>
            <Badge tone="brand" icon="target">
              {t('student.home.startHere')}
            </Badge>
            <h2 id="next-title" className="display">
              {t('student.home.todayTitle')}
            </h2>
            <ul className={s.plan}>
              {planGroups.map((g) => (
                <li key={g.skill} className={s.planItem} style={{ ['--hue' as string]: SKILLS_BY_ID[g.skill].hue }}>
                  <span aria-hidden>{SKILLS_BY_ID[g.skill].emoji}</span>
                  <strong>
                    {g.count} × {pick(SKILLS_BY_ID[g.skill].name)}
                  </strong>
                  {plan.kind === 'adaptive' && <span className="tiny subtle">{t(`student.home.planReason.${g.reason}`)}</span>}
                </li>
              ))}
            </ul>
            <p className="muted">
              {t(`student.home.planKind.${plan.kind}`, { focus: pick(focusSkill.name) })} {plan.kind === 'adaptive' && t(`student.home.support.${support}`)}
            </p>
            <div className="row wrap" style={{ gap: 10, marginTop: 8 }}>
              <ButtonLink to="/student/practice/mix" variant="primary" size="lg" iconRight="arrowRight">
                {t('student.home.start')}
              </ButtonLink>
              <span className="small subtle row" style={{ gap: 6 }}>
                <Icon name="clock" size={15} /> {t('student.home.duration')}
              </span>
            </div>
          </div>
          <Ring value={practised(focus) ? mastery(focus) : 0} size={112} stroke={10} color={`hsl(${focusSkill.hue} 60% 42%)`} label={t('student.home.masteryLabel')}>
            <span className="tabular" style={{ fontSize: practised(focus) ? undefined : 18 }}>
              {practised(focus) ? pct(mastery(focus)) : t('student.home.new')}
            </span>
          </Ring>
        </section>

      </div>

      {/* ------------------------- Topics ------------------------- */}
      <section style={{ marginTop: 40 }} aria-labelledby="topics-title">
        <div className="row" style={{ justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 id="topics-title" style={{ fontSize: 22 }}>
            {t('student.home.topics')}
          </h2>
        </div>
        <div className={s.topics}>
          {SKILLS.map((skill, i) => (
            <article
              key={skill.id}
              className={cx('card card--interactive', s.topic)}
              style={{ ['--hue' as string]: skill.hue, animationDelay: `${i * 60}ms` }}
            >
              <div className={s.topicTop}>
                <span className={s.topicEmoji} aria-hidden>
                  {skill.emoji}
                </span>
                <Ring value={practised(skill.id) ? mastery(skill.id) : 0} size={52} stroke={5} color={`hsl(${skill.hue} 60% 45%)`} label={t('student.home.masteryLabel')}>
                  <span className="tabular" style={{ fontSize: 12.5 }}>
                    {practised(skill.id) ? pct(mastery(skill.id)) : '–'}
                  </span>
                </Ring>
              </div>
              <h3>{pick(skill.name)}</h3>
              <p className="small muted">{pick(skill.blurb)}</p>
              <ButtonLink to={`/student/practice/${skill.id}`} variant="soft" size="sm" iconRight="arrowRight" className={s.topicBtn}>
                {practised(skill.id) ? t('student.home.continue') : t('student.home.begin')}
              </ButtonLink>
            </article>
          ))}
        </div>
      </section>

      {/* ------------------------- Progress (secondary) ------------------------- */}
      <aside className={cx('card card--pad', s.profile)} aria-labelledby="profile-title">
        <div className="row" style={{ gap: 10 }}>
          <span className={s.profileIcon}>
            <Icon name="sparkles" size={18} />
          </span>
          <h2 id="profile-title" style={{ fontSize: 17 }}>
            {t('student.home.profileTitle')}
          </h2>
        </div>
        <p className="small muted" style={{ marginTop: 8 }}>
          {loading ? '…' : t(`student.home.profile.${snapshot && tasksDone >= 3 ? snapshot.primary : 'new'}`)}
        </p>
        <dl className={s.stats}>
          <div>
            <dt>{t('student.home.statTasks')}</dt>
            <dd className="tabular">{tasksDone}</dd>
          </div>
          <div>
            <dt>{t('student.home.statFirstTry')}</dt>
            <dd className="tabular">{tasksDone ? pct(snapshot!.stats.firstTryAccuracy) : '–'}</dd>
          </div>
          <div>
            <dt>{t('student.home.statHints')}</dt>
            <dd className="tabular">{tasksDone ? i18n.num(Math.round(snapshot!.stats.hintsPerTask * 10) / 10) : '–'}</dd>
          </div>
        </dl>
        <p className={cx('tiny subtle', s.transparency)}>
          <Icon name="shield" size={14} /> {t('student.home.transparency')}
        </p>
      </aside>

      <footer className={s.homeFoot}>
        {confirmReset ? (
          <div className="row wrap" style={{ gap: 8, justifyContent: 'center' }}>
            <span className="small muted">{t('student.home.resetConfirm')}</span>
            <Button
              size="sm"
              variant="accent"
              onClick={async () => {
                await repo.resetStudent(session.studentId);
                setConfirmReset(false);
              }}
            >
              {t('student.home.resetYes')}
            </Button>
            <Button size="sm" variant="ghost" onClick={() => setConfirmReset(false)}>
              {t('common.cancel')}
            </Button>
          </div>
        ) : (
          tasksDone > 0 &&
          repo.kind === 'local' && (
            <Button size="sm" variant="ghost" icon="refresh" onClick={() => setConfirmReset(true)}>
              {t('student.home.reset')}
            </Button>
          )
        )}
      </footer>
    </div>
  );
}
