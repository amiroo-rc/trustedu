import { useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { SKILLS } from '@/content';
import type { LearnerSnapshot, PrimaryState } from '@/domain/types';
import { useI18n } from '@/i18n';
import { mean } from '@/lib/stats';
import { useClassInsights, useLiveLesson, type ClassRow } from '@/services/hooks';
import { useServices } from '@/services/ServicesProvider';
import { Avatar, Badge, Button, Icon, Segmented, cx, type IconName } from '@/ui';
import { Sparkline } from '../shared/charts';
import { Classroom } from './Classroom';
import { STATE_META, StateChip, evidenceText } from '../shared/states';
import { STATE_ORDER, avgMastery, severity } from './stats';
import s from './Teacher.module.css';

type Filter = PrimaryState | 'all';
const ORDER = STATE_ORDER;

function rollingAccuracy(snap: LearnerSnapshot, window = 4): number[] {
  return snap.timeline.map((_, i, arr) => {
    const slice = arr.slice(Math.max(0, i - window + 1), i + 1);
    return slice.filter((p) => p.firstTryCorrect).length / slice.length;
  });
}

export function TeacherDashboard() {
  const i18n = useI18n();
  const { t, pick, pct, ago } = i18n;
  const { session, liveLesson } = useServices();
  const lesson = useLiveLesson();
  const { classId = session.classId } = useParams();
  const { loading, classInfo, rows, justUpdated } = useClassInsights(classId);
  const [filter, setFilter] = useState<Filter>('all');
  const [query, setQuery] = useState('');
  const [view, setView] = useState<'cards' | 'heatmap'>('cards');
  const lessonHere = lesson.running && lesson.classId === classId;

  const sorted = useMemo(
    () =>
      [...rows].sort(
        (a, b) => Number(!!b.profile.isLive) - Number(!!a.profile.isLive) || severity(b.snapshot) - severity(a.snapshot) || a.profile.displayName.localeCompare(b.profile.displayName),
      ),
    [rows],
  );

  const counts = useMemo(() => {
    const c: Record<PrimaryState, number> = { knowledge_gap: 0, anxiety: 0, carelessness: 0, on_track: 0 };
    rows.forEach((r) => (c[r.snapshot.primary] += 1));
    return c;
  }, [rows]);

  const visible = sorted.filter(
    (r) => (filter === 'all' || r.snapshot.primary === filter) && r.profile.displayName.toLowerCase().includes(query.trim().toLowerCase()),
  );

  const attention = sorted.filter((r) => r.snapshot.primary !== 'on_track').sort((a, b) => severity(b.snapshot) - severity(a.snapshot)).slice(0, 4);
  const weekAgo = Date.now() - 7 * 86_400_000;
  const tasksWeek = rows.reduce((n, r) => n + r.snapshot.timeline.filter((p) => p.at > weekAgo).length, 0);
  const masteries = rows.map((r) => avgMastery(r.snapshot)).filter((v): v is number => v !== null);
  const activeStudents = rows.filter((r) => r.snapshot.stats.tasks > 0).length;

  const kpis: Array<{ icon: IconName; label: string; value: string; tone: string }> = [
    { icon: 'users', label: t('teacher.kpi.active'), value: `${activeStudents}/${rows.length}`, tone: 'var(--brand)' },
    { icon: 'target', label: t('teacher.kpi.mastery'), value: masteries.length ? pct(mean(masteries)) : '–', tone: 'var(--state-gap)' },
    { icon: 'alert', label: t('teacher.kpi.attention'), value: String(rows.length - counts.on_track), tone: 'var(--accent)' },
    { icon: 'check', label: t('teacher.kpi.tasks'), value: i18n.num(tasksWeek), tone: 'var(--success)' },
  ];

  return (
    <div className={s.page}>
      <nav className={s.crumbs} aria-label={t('teacher.nav.breadcrumb')}>
        <Link to="/teacher">{t('teacher.nav.overview')}</Link>
        <Icon name="chevronRight" size={14} />
        <span aria-current="page">{t('teacher.title', { name: classInfo?.name ?? '…' })}</span>
      </nav>
      <header className={s.head}>
        <div>
          <p className="eyebrow">{t('teacher.eyebrow')}</p>
          <h1 className="display" style={{ fontSize: 'clamp(28px, 4.5vw, 40px)' }}>
            {t('teacher.title', { name: classInfo?.name ?? '…' })}
            {classInfo && <span className={s.subject}> · {pick(classInfo.subject)}</span>}
          </h1>
          <p className={cx('muted', s.intro)}>{t('teacher.intro')}</p>
        </div>
        <div className={s.headActions}>
          {liveLesson &&
            (lessonHere ? (
              <Button size="sm" icon="pause" onClick={() => liveLesson.stop()}>
                {t('teacher.lesson.stop')}
              </Button>
            ) : (
              <Button size="sm" variant="primary" icon="play" disabled={loading} onClick={() => liveLesson.start(classId, rows.map((r) => r.profile))} title={t('teacher.lesson.startHint')}>
                {t('teacher.lesson.start')}
              </Button>
            ))}
          <Badge tone="ok" className={s.liveBadge}>
            <span className="live-dot" /> {t('teacher.live')}
          </Badge>
        </div>
      </header>

      {lessonHere && <Classroom rows={rows} lesson={lesson} />}


      <div className={s.topGrid}>
        {/* ------------------------- Attention ------------------------- */}
        <section className={cx('card card--pad', s.attention)} aria-labelledby="attention-title">
          <Badge tone="brand" icon="target">
            {t('teacher.attention.startHere')}
          </Badge>
          <h2 id="attention-title" className={s.attentionTitle}>
            {t('teacher.attention.title')}
          </h2>
          <p className="small muted" style={{ marginBottom: 12 }}>
            {t('teacher.attention.hint')}
          </p>
          {attention.length === 0 && !loading && <p className="muted small">{t('teacher.attention.none')}</p>}
          <ul className={s.attentionList}>
            {attention.map((r) => {
              const st = r.snapshot.states[r.snapshot.primary as Exclude<PrimaryState, 'on_track'>];
              const top = st?.evidence[0];
              return (
                <li key={r.profile.id}>
                  <Link to={`/teacher/students/${r.profile.id}`} className={s.attentionItem}>
                    <Avatar name={r.profile.displayName} hue={r.profile.avatarHue} live={r.profile.isLive} />
                    <div className="grow">
                      <div className="row wrap" style={{ gap: 8 }}>
                        <strong>{r.profile.displayName}</strong>
                        <StateChip state={r.snapshot.primary} size="sm" />
                      </div>
                      {top && <p className={cx('small muted', s.clamp)}>{evidenceText(i18n, top)}</p>}
                      <p className={cx('tiny', s.action)} style={{ color: STATE_META[r.snapshot.primary].color }}>
                        <Icon name="arrowRight" size={13} /> {t(`states.${r.snapshot.primary}.teacherShort`)}
                      </p>
                    </div>
                    <Icon name="chevronRight" size={18} className="subtle" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* ------------------------- Distribution ------------------------- */}
        <section className={cx('card card--pad', s.distribution)} aria-labelledby="dist-title">
          <h2 id="dist-title" className={s.h2}>
            <Icon name="chart" size={18} /> {t('teacher.distribution.title')}
          </h2>
          <p className="small muted">{t('teacher.distribution.hint')}</p>
          <div className={s.stackBar} role="img" aria-label={ORDER.map((k) => `${t(`states.${k}.label`)}: ${counts[k]}`).join(', ')}>
            {ORDER.map((k) =>
              counts[k] ? <span key={k} style={{ flex: counts[k], background: STATE_META[k].color }} title={`${t(`states.${k}.label`)}: ${counts[k]}`} /> : null,
            )}
          </div>
          <ul className={s.distList}>
            {ORDER.map((k) => (
              <li key={k}>
                <button type="button" className={cx(s.distItem, filter === k && s.distActive)} onClick={() => setFilter(filter === k ? 'all' : k)} aria-pressed={filter === k}>
                  <span className={s.distSwatch} style={{ background: STATE_META[k].color }} />
                  <span className="grow">{t(`states.${k}.label`)}</span>
                  <strong className="tabular">{counts[k]}</strong>
                </button>
              </li>
            ))}
          </ul>
          <p className="tiny subtle" style={{ marginTop: 'auto' }}>
            {t('teacher.distribution.note')}
          </p>
        </section>
      </div>

      {/* ------------------------- KPIs ------------------------- */}
      <h2 className={s.sectionTitle}>{t('teacher.kpi.label')}</h2>
      <section className={s.kpis} aria-label={t('teacher.kpi.label')}>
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

      {/* ------------------------- Students ------------------------- */}
      <section style={{ marginTop: 40 }} aria-labelledby="students-title">
        <div className={s.toolbar}>
          <h2 id="students-title" style={{ fontSize: 22 }}>
            {t('teacher.students.title')}
          </h2>
          <div className={s.search}>
            <Icon name="search" size={17} />
            <input className={s.searchInput} placeholder={t('teacher.students.search')} value={query} onChange={(e) => setQuery(e.target.value)} aria-label={t('teacher.students.search')} />
          </div>
          <Segmented
            label={t('teacher.students.view')}
            value={view}
            onChange={setView}
            options={[
              { value: 'cards', label: t('teacher.students.cards') },
              { value: 'heatmap', label: t('teacher.students.heatmap') },
            ]}
          />
        </div>
        {filter !== 'all' && (
          <div className="row" style={{ gap: 8, marginBottom: 12 }}>
            <span className="small muted">{t('teacher.students.filtered')}</span>
            <button type="button" onClick={() => setFilter('all')}>
              <Badge tone={STATE_META[filter].tone} icon="x">
                {t(`states.${filter}.label`)}
              </Badge>
            </button>
          </div>
        )}

        {loading ? (
          <div className={s.grid}>
            {Array.from({ length: 8 }, (_, i) => (
              <div key={i} className="skeleton" style={{ height: 176 }} />
            ))}
          </div>
        ) : view === 'cards' ? (
          <div className={s.grid}>
            {visible.map((r) => (
              <StudentCard key={r.profile.id} row={r} flash={justUpdated.has(r.profile.id)} ago={ago} />
            ))}
          </div>
        ) : (
          <Heatmap rows={visible} />
        )}
        {!loading && visible.length === 0 && <p className="muted" style={{ padding: 24, textAlign: 'center' }}>{t('teacher.students.empty')}</p>}
      </section>
    </div>
  );
}

function StudentCard({ row, flash, ago }: { row: ClassRow; flash: boolean; ago: (at: number | null) => string }) {
  const { t, pick, pct } = useI18n();
  const { profile, snapshot } = row;
  const acc = rollingAccuracy(snapshot);
  return (
    <Link to={`/teacher/students/${profile.id}`} className={cx('card card--interactive', s.studentCard, flash && s.flash)}>
      <div className="row" style={{ gap: 12 }}>
        <Avatar name={profile.displayName} hue={profile.avatarHue} live={profile.isLive} />
        <div className="grow">
          <strong className={s.name}>{profile.displayName}</strong>
          <span className="tiny subtle">{snapshot.stats.tasks ? ago(snapshot.stats.lastActiveAt) : t('teacher.students.noActivity')}</span>
        </div>
        <Sparkline values={acc} color={STATE_META[snapshot.primary].color} />
      </div>
      <div className="row wrap" style={{ gap: 6, marginTop: 14 }}>
        <StateChip state={snapshot.primary} size="sm" />
        {profile.isLive && <Badge tone="brand">{t('teacher.students.liveYou')}</Badge>}
        {snapshot.stats.tasks > 0 && snapshot.confidence < 0.5 && <Badge>{t('teacher.students.lowData')}</Badge>}
      </div>
      <div className={s.miniSkills}>
        {SKILLS.map((sk) => {
          const m = snapshot.mastery[sk.id];
          return (
            <div key={sk.id} className={s.miniSkill} title={`${pick(sk.name)}: ${m === undefined ? '–' : pct(m)}`}>
              <span aria-hidden>{sk.emoji}</span>
              <span className={s.miniTrack}>
                <span style={{ width: `${(m ?? 0) * 100}%`, background: `hsl(${sk.hue} 55% 48%)` }} />
              </span>
            </div>
          );
        })}
      </div>
    </Link>
  );
}

function Heatmap({ rows }: { rows: ClassRow[] }) {
  const { t, pick, pct } = useI18n();
  return (
    <div className={cx('card', s.heatmapWrap)}>
      <table className={s.heatmap}>
        <thead>
          <tr>
            <th scope="col">{t('teacher.students.student')}</th>
            {SKILLS.map((sk) => (
              <th key={sk.id} scope="col">
                <span aria-hidden>{sk.emoji}</span> <span className={s.hmSkill}>{pick(sk.name)}</span>
              </th>
            ))}
            <th scope="col">{t('teacher.students.state')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.profile.id}>
              <th scope="row">
                <Link to={`/teacher/students/${r.profile.id}`} className="row" style={{ gap: 8 }}>
                  <Avatar name={r.profile.displayName} hue={r.profile.avatarHue} size={28} live={r.profile.isLive} />
                  {r.profile.displayName}
                </Link>
              </th>
              {SKILLS.map((sk) => {
                const m = r.snapshot.mastery[sk.id];
                return (
                  <td key={sk.id}>
                    <span
                      className={s.cell}
                      style={{
                        background: m === undefined ? 'var(--surface-sunken)' : `color-mix(in srgb, var(--brand) ${Math.round(12 + m * 80)}%, var(--surface))`,
                        color: m !== undefined && m > 0.55 ? 'var(--on-brand)' : 'var(--ink-2)',
                      }}
                    >
                      {m === undefined ? '–' : pct(m)}
                    </span>
                  </td>
                );
              })}
              <td>
                <StateChip state={r.snapshot.primary} size="sm" />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
