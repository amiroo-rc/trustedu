import { SKILLS_BY_ID } from '@/content';
import type { LearnerSnapshot, SkillId } from '@/domain/types';
import { useI18n } from '@/i18n';
import { BKT_PARAMS } from '@/services/learner-model/estimate';
import { Button, Icon, Ring, cx } from '@/ui';
import s from './Practice.module.css';

export interface TaskResult {
  taskId: string;
  firstTry: boolean;
  solved: boolean;
  skipped: boolean;
  hints: number;
}

export function SessionSummary({
  skill,
  results,
  before,
  after,
  onAgain,
  onHome,
}: {
  skill: SkillId;
  results: TaskResult[];
  before: LearnerSnapshot | null;
  after: LearnerSnapshot | null;
  onAgain: () => void;
  onHome: () => void;
}) {
  const { t, pick, pct } = useI18n();
  const meta = SKILLS_BY_ID[skill];
  const m0 = before?.mastery[skill] ?? BKT_PARAMS.pInit;
  const m1 = after?.mastery[skill] ?? m0;
  const delta = Math.round((m1 - m0) * 100);
  const solved = results.filter((r) => r.solved).length;
  const firstTry = results.filter((r) => r.firstTry).length;
  const primary = after && after.stats.tasks >= 3 ? after.primary : 'new';

  return (
    <div className={cx('container', s.page)}>
      <section className={cx('card', s.summary, 'animate-in')} aria-labelledby="summary-title">
        <div className={s.summaryHero}>
          <span className={s.trophy} aria-hidden>
            🎉
          </span>
          <p className="eyebrow">{pick(meta.name)}</p>
          <h1 id="summary-title" className="display" style={{ fontSize: 'clamp(28px, 4.5vw, 40px)' }}>
            {t('student.summary.title')}
          </h1>
          <p className="muted">{t('student.summary.subtitle', { solved, total: results.length })}</p>
        </div>

        <div className={s.summaryStats}>
          <div className={s.summaryStat}>
            <Ring value={m1} size={96} stroke={9} color={`hsl(${meta.hue} 60% 42%)`} label={t('student.home.masteryLabel')}>
              <span className="tabular">{pct(m1)}</span>
            </Ring>
            <div>
              <strong>{t('student.summary.mastery')}</strong>
              <p className={cx('small', delta >= 0 ? s.up : s.down)}>
                <Icon name="trending" size={15} style={{ display: 'inline', verticalAlign: '-3px' }} /> {delta >= 0 ? '+' : ''}
                {delta} {t('student.summary.points')}
              </p>
            </div>
          </div>
          <div className={s.summaryStat}>
            <span className={s.bigNum}>{firstTry}</span>
            <div>
              <strong>{t('student.summary.firstTry')}</strong>
              <p className="small muted">{t('student.summary.firstTryBody')}</p>
            </div>
          </div>
        </div>

        <ol className={s.resultList}>
          {results.map((r, i) => (
            <li key={i} className={s.resultItem}>
              <span className={cx(s.resultDot, r.firstTry ? s.dot_first : r.solved ? s.dot_later : r.skipped ? s.dot_skipped : s.dot_missed)} />
              <span className="grow small">
                {t('student.summary.task', { n: i + 1 })} ·{' '}
                {r.firstTry
                  ? t('student.summary.rFirst')
                  : r.solved
                    ? t('student.summary.rLater')
                    : r.skipped
                      ? t('student.summary.rSkipped')
                      : t('student.summary.rMissed')}
              </span>
              {r.hints > 0 && (
                <span className="tiny subtle row" style={{ gap: 4 }}>
                  <Icon name="lightbulb" size={13} /> {r.hints}
                </span>
              )}
            </li>
          ))}
        </ol>

        <div className={s.noticed}>
          <Icon name="sparkles" size={18} />
          <div>
            <strong>{t('student.summary.noticed')}</strong>
            <p className="small">{t(`student.home.profile.${primary}`)}</p>
          </div>
        </div>

        <div className="row wrap" style={{ gap: 10, justifyContent: 'center', marginTop: 8 }}>
          <Button variant="primary" size="lg" icon="refresh" onClick={onAgain}>
            {t('student.summary.again')}
          </Button>
          <Button size="lg" icon="home" onClick={onHome}>
            {t('student.summary.home')}
          </Button>
        </div>
        <p className="tiny subtle" style={{ textAlign: 'center', marginTop: 14 }}>
          <Icon name="graduation" size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
          {t('student.summary.teacherNote')}
        </p>
      </section>
    </div>
  );
}
