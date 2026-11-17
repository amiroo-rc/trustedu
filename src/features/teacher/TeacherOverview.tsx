import { Link } from 'react-router-dom';
import type { PrimaryState } from '@/domain/types';
import { useI18n } from '@/i18n';
import { useTeacherOverview } from '@/services/hooks';
import { Avatar, Badge, Icon, cx, type IconName } from '@/ui';
import { STATE_META, StateChip, evidenceText } from '../shared/states';
import { STATE_ORDER, classMastery, needingAttention, stateCounts, tasksSince } from './stats';
import s from './Teacher.module.css';

/** Teacher home: every class at a glance, and the students who need help most across all of them. */
export function TeacherOverview() {
  const i18n = useI18n();
  const { t, pct } = i18n;
  const { loading, classes } = useTeacherOverview();

  const allRows = classes.flatMap((c) => c.rows);
  const classNameOf = new Map(classes.flatMap((c) => c.rows.map((r) => [r.profile.id, c.classInfo.name] as const)));
  const attention = needingAttention(allRows).slice(0, 6);
  const mastery = classMastery(allRows);
  const weekAgo = Date.now() - 7 * 86_400_000;

  const kpis: Array<{ icon: IconName; label: string; value: string; tone: string }> = [
    { icon: 'users', label: t('teacher.overview.kpiStudents'), value: String(allRows.length), tone: 'var(--brand)' },
    { icon: 'target', label: t('teacher.kpi.mastery'), value: mastery === null ? '–' : pct(mastery), tone: 'var(--state-gap)' },
    { icon: 'alert', label: t('teacher.kpi.attention'), value: String(needingAttention(allRows).length), tone: 'var(--state-careless)' },
    { icon: 'check', label: t('teacher.kpi.tasks'), value: i18n.num(tasksSince(allRows, weekAgo)), tone: 'var(--success)' },
  ];

  return (
    <div className={s.page}>
      <header className={s.head}>
        <div>
          <p className="eyebrow">{t('teacher.eyebrow')}</p>
          <h1 className="display" style={{ fontSize: 'clamp(28px, 4.5vw, 40px)' }}>
            {t('teacher.overview.title')}
          </h1>
          <p className={cx('muted', s.intro)}>{t('teacher.overview.intro')}</p>
        </div>
      </header>

      {/* ------------------------- Start here: across all classes ------------------------- */}
      <section className={cx('card card--pad', s.attention)} aria-labelledby="overview-attention">
        <Badge tone="brand" icon="target">
          {t('teacher.attention.startHere')}
        </Badge>
        <h2 id="overview-attention" className={s.attentionTitle}>
          {t('teacher.overview.attentionTitle')}
        </h2>
        <p className="small muted" style={{ marginBottom: 12 }}>
          {t('teacher.overview.attentionHint')}
        </p>
        {loading && <div className="skeleton" style={{ height: 160 }} />}
        {!loading && attention.length === 0 && <p className="muted small">{t('teacher.attention.none')}</p>}
        <ul className={cx(s.attentionList, s.attentionColumns)}>
          {attention.map((r) => {
            const primary = r.snapshot.primary as Exclude<PrimaryState, 'on_track'>;
            const top = r.snapshot.states[primary]?.evidence[0];
            return (
              <li key={r.profile.id}>
                <Link to={`/teacher/students/${r.profile.id}`} className={s.attentionItem}>
                  <Avatar name={r.profile.displayName} hue={r.profile.avatarHue} live={r.profile.isLive} />
                  <div className="grow">
                    <div className="row wrap" style={{ gap: 8 }}>
                      <strong>{r.profile.displayName}</strong>
                      <span className={s.classTag}>{classNameOf.get(r.profile.id)}</span>
                      <StateChip state={primary} size="sm" />
                    </div>
                    {top && <p className={cx('small muted', s.clamp)}>{evidenceText(i18n, top)}</p>}
                    <p className={cx('tiny', s.action)} style={{ color: STATE_META[primary].color }}>
                      <Icon name="arrowRight" size={13} /> {t(`states.${primary}.teacherShort`)}
                    </p>
                  </div>
                  <Icon name="chevronRight" size={18} className="subtle" />
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* ------------------------- Classes ------------------------- */}
      <h2 className={s.sectionTitle}>{t('teacher.overview.classesTitle')}</h2>
      <div className={s.classGrid}>
        {loading
          ? Array.from({ length: 3 }, (_, i) => <div key={i} className="skeleton" style={{ height: 220 }} />)
          : classes.map(({ classInfo, rows }) => {
              const counts = stateCounts(rows);
              const m = classMastery(rows);
              const need = needingAttention(rows).length;
              return (
                <Link key={classInfo.id} to={`/teacher/classes/${classInfo.id}`} className={cx('card card--interactive', s.classCard)}>
                  <div className="row" style={{ justifyContent: 'space-between', gap: 8 }}>
                    <h3 className={s.className}>{t('teacher.title', { name: classInfo.name })}</h3>
                    {rows.some((r) => r.profile.isLive) && (
                      <Badge tone="ok">
                        <span className="live-dot" /> {t('teacher.live')}
                      </Badge>
                    )}
                  </div>
                  <dl className={s.classStats}>
                    <div>
                      <dt>{t('teacher.overview.statStudents')}</dt>
                      <dd className="tabular">{rows.length}</dd>
                    </div>
                    <div>
                      <dt>{t('teacher.overview.statMastery')}</dt>
                      <dd className="tabular">{m === null ? '–' : pct(m)}</dd>
                    </div>
                    <div>
                      <dt>{t('teacher.overview.statHelp')}</dt>
                      <dd className="tabular">{need}</dd>
                    </div>
                  </dl>
                  <div
                    className={s.stackBar}
                    role="img"
                    aria-label={STATE_ORDER.map((k) => `${t(`states.${k}.label`)}: ${counts[k]}`).join(', ')}
                  >
                    {STATE_ORDER.map((k) => (counts[k] ? <span key={k} style={{ flex: counts[k], background: STATE_META[k].color }} /> : null))}
                  </div>
                  <span className={cx('btn btn--soft btn--sm', s.classOpen)}>
                    {t('teacher.overview.open')} <Icon name="arrowRight" size={16} />
                  </span>
                </Link>
              );
            })}
      </div>

      {/* ------------------------- Numbers ------------------------- */}
      <h2 className={s.sectionTitle}>{t('teacher.overview.kpiLabel')}</h2>
      <section className={s.kpis} aria-label={t('teacher.overview.kpiLabel')}>
        {kpis.map((k) => (
          <div key={k.label} className={cx('card', s.kpi)}>
            <span className={s.kpiIcon} style={{ color: k.tone, background: `color-mix(in srgb, ${k.tone} 13%, transparent)` }}>
              <Icon name={k.icon} size={20} />
            </span>
            <div>
              <div className={cx(s.kpiValue, 'tabular')}>{loading ? '…' : k.value}</div>
              <div className="tiny muted">{k.label}</div>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
