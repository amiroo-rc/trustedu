import { useEffect, useMemo, useState } from 'react';
import { SKILLS_BY_ID } from '@/content';
import { useI18n } from '@/i18n';
import type { TeacherClass } from '@/services/hooks';
import { Button, ButtonLink, Icon, cx, type IconName } from '@/ui';
import { detectAlerts, type AlertKind, type LiveAlert } from './alerts';
import s from './TeacherLayout.module.css';

const ICON: Record<AlertKind, IconName> = {
  distress: 'heart',
  repeated_miss: 'refresh',
  miss_streak: 'alert',
  stuck: 'clock',
  shared_mistake: 'users',
};

const MAX_SHOWN = 4;

/**
 * "Happening now": the app tells the teacher who needs them, instead of the
 * teacher scanning the dashboard. Re-evaluated every few seconds because
 * "stuck" depends on time passing, not only on new events.
 */
export function LiveAlerts({ classes }: { classes: TeacherClass[] }) {
  const i18n = useI18n();
  const { t, pick, ago } = i18n;
  const [now, setNow] = useState(() => Date.now());
  const [dismissed, setDismissed] = useState<ReadonlySet<string>>(new Set());

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 5000);
    return () => window.clearInterval(id);
  }, []);

  // New events arrive between ticks; use the freshest clock for them.
  const alerts = useMemo(() => detectAlerts(classes, Math.max(now, Date.now())), [classes, now]);
  const visible = alerts.filter((a) => !dismissed.has(a.id));
  if (!visible.length) return null;

  const text = (a: LiveAlert) => {
    const name = a.students[0]?.displayName ?? '';
    const skill = pick(SKILLS_BY_ID[a.skill].name);
    switch (a.kind) {
      case 'distress':
        return t('teacher.alerts.distress', { name });
      case 'repeated_miss':
        return t('teacher.alerts.repeated_miss', { name, skill });
      case 'miss_streak':
        return t('teacher.alerts.miss_streak', { name, count: a.count ?? 3 });
      case 'stuck':
        return t('teacher.alerts.stuck', { name, skill, minutes: a.minutes ?? 2 });
      case 'shared_mistake':
        return t('teacher.alerts.shared_mistake', { count: a.count ?? 3, className: a.className, skill });
    }
  };

  const detail = (a: LiveAlert) => {
    if (a.kind === 'distress' && a.quote) return `“${a.quote}”`;
    if (a.kind === 'shared_mistake') return `${a.students.map((st) => st.displayName).join(', ')}${a.misconception ? ` · ${pick(a.misconception.feedback)}` : ''}`;
    return t(`teacher.alerts.tip.${a.kind}`);
  };

  return (
    <section className={cx('card', s.alerts)} aria-labelledby="alerts-title">
      <header className={s.alertsHead}>
        <span className="live-dot" />
        <h2 id="alerts-title">{t('teacher.alerts.title')}</h2>
        <span className="tiny subtle">{t('teacher.alerts.hint')}</span>
      </header>
      <ul className={s.alertList} aria-live="polite">
        {visible.slice(0, MAX_SHOWN).map((a) => (
          <li key={a.id} className={cx(s.alert, s[`alert_${a.kind}`], 'animate-in')}>
            <span className={s.alertIcon} aria-hidden>
              <Icon name={ICON[a.kind]} size={17} />
            </span>
            <div className={s.alertBody}>
              <strong>{text(a)}</strong>
              <p className="small muted">{detail(a)}</p>
            </div>
            <span className={cx('tiny subtle', s.alertTime)}>{ago(a.at)}</span>
            <ButtonLink
              to={a.kind === 'shared_mistake' ? `/teacher/classes/${a.classId}` : `/teacher/students/${a.students[0].id}`}
              variant="soft"
              size="sm"
              className={s.alertOpen}
            >
              {a.kind === 'shared_mistake' ? t('teacher.alerts.openClass') : t('teacher.alerts.openStudent')}
            </ButtonLink>
            <Button
              variant="ghost"
              size="sm"
              iconOnly
              icon="x"
              aria-label={t('teacher.alerts.dismiss')}
              onClick={() => setDismissed((d) => new Set([...d, a.id]))}
            />
          </li>
        ))}
      </ul>
      {visible.length > MAX_SHOWN && <p className={cx('tiny subtle', s.alertsMore)}>{t('teacher.alerts.more', { count: visible.length - MAX_SHOWN })}</p>}
    </section>
  );
}
