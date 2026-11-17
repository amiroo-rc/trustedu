import { useEffect } from 'react';
import { NavLink, Outlet, useParams } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { useTeacherOverview } from '@/services/hooks';
import { useServices } from '@/services/ServicesProvider';
import { Icon, cx } from '@/ui';
import { STATE_META } from '../shared/states';
import { LiveAlerts } from './LiveAlerts';
import { needingAttention } from './stats';
import s from './TeacherLayout.module.css';

/**
 * Shell for the whole teacher area: a sidebar with the overview, every class,
 * and the students of the class currently open, next to the routed page.
 */
export function TeacherLayout() {
  const { t } = useI18n();
  const { classId, studentId } = useParams();
  const { classes } = useTeacherOverview();
  const { liveLesson } = useServices();

  // A lesson only runs while the teacher area is open.
  useEffect(() => () => liveLesson?.stop(), [liveLesson]);

  const activeClassId = classId ?? classes.find((c) => c.rows.some((r) => r.profile.id === studentId))?.classInfo.id;

  return (
    <div className={cx('container', s.shell)}>
      <aside className={s.sidebar}>
        <nav aria-label={t('teacher.nav.label')} className={s.nav}>
          <NavLink to="/teacher" end className={({ isActive }) => cx(s.link, isActive && s.active)}>
            <Icon name="home" size={18} />
            <span className="grow">{t('teacher.nav.overview')}</span>
          </NavLink>

          <p className={s.heading}>{t('teacher.nav.classes')}</p>
          {classes.map(({ classInfo, rows }) => {
            const open = classInfo.id === activeClassId;
            const attention = needingAttention(rows).length;
            const students = [...rows].sort((a, b) => a.profile.displayName.localeCompare(b.profile.displayName));
            return (
              <div key={classInfo.id} className={s.group}>
                <NavLink to={`/teacher/classes/${classInfo.id}`} className={({ isActive }) => cx(s.link, isActive && s.active, open && s.open)}>
                  <Icon name="users" size={18} />
                  <span className="grow">{t('teacher.title', { name: classInfo.name })}</span>
                  {attention > 0 && (
                    <span className={s.count} title={t('teacher.overview.needHelp', { count: attention })}>
                      {attention}
                    </span>
                  )}
                </NavLink>
                {open && (
                  <ul className={s.students} aria-label={t('teacher.nav.studentsOf', { name: classInfo.name })}>
                    {students.map(({ profile, snapshot }) => (
                      <li key={profile.id}>
                        <NavLink to={`/teacher/students/${profile.id}`} className={({ isActive }) => cx(s.student, isActive && s.active)}>
                          <span className={s.dot} style={{ background: STATE_META[snapshot.primary].color }} title={t(`states.${snapshot.primary}.label`)} />
                          <span className="grow">{profile.displayName}</span>
                        </NavLink>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </nav>
      </aside>
      <div className={s.content}>
        <LiveAlerts classes={classes} />
        <Outlet />
      </div>
    </div>
  );
}
