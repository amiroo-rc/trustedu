import { Link } from 'react-router-dom';
import { SKILLS_BY_ID } from '@/content';
import type { InteractionEvent } from '@/domain/types';
import { useI18n } from '@/i18n';
import type { ClassRow } from '@/services/hooks';
import type { LessonState } from '@/services/repository/liveLesson';
import { Avatar, Icon, cx } from '@/ui';
import { STATE_META } from '../shared/states';
import s from './Teacher.module.css';

interface Seat {
  status: 'ready' | 'working' | 'retry' | 'solved' | 'missed' | 'skipped';
  /** Attempt number the student is on (for "retry"). */
  attempt: number;
  solved: number;
  finished: number;
  /** Last answer, used to flash the seat green or amber. */
  lastAnswer: { id: string; correct: boolean } | null;
}

/** What one student is doing right now, from their events since the lesson started. */
export function seatOf(events: InteractionEvent[], since: number): Seat {
  const seat: Seat = { status: 'ready', attempt: 1, solved: 0, finished: 0, lastAnswer: null };
  let wrong = 0;
  let open = false;
  for (const e of events) {
    if (e.at < since) continue;
    if (e.type === 'task_shown') {
      open = true;
      wrong = 0;
      seat.status = 'working';
      seat.attempt = 1;
    } else if (!open) {
      continue;
    } else if (e.type === 'answer_submitted') {
      seat.lastAnswer = { id: e.id, correct: e.correct };
      if (e.correct) {
        open = false;
        seat.solved += 1;
        seat.finished += 1;
        seat.status = 'solved';
      } else if (++wrong >= 3) {
        open = false;
        seat.finished += 1;
        seat.status = 'missed';
      } else {
        seat.status = 'retry';
        seat.attempt = wrong + 1;
      }
    } else if (e.type === 'task_skipped') {
      open = false;
      seat.finished += 1;
      seat.status = 'skipped';
    }
  }
  return seat;
}

/**
 * The classroom during a live lesson: one seat per student, showing what each
 * is doing this second. A seat flashes when its student submits an answer.
 */
export function Classroom({ rows, lesson }: { rows: ClassRow[]; lesson: LessonState }) {
  const { t, pick } = useI18n();
  const since = lesson.startedAt ?? 0;
  const seats = [...rows]
    .sort((a, b) => a.profile.displayName.localeCompare(b.profile.displayName))
    .map((row) => ({ row, seat: seatOf(row.events, since) }));
  const working = seats.filter(({ seat }) => seat.status !== 'ready').length;
  const solved = seats.reduce((n, { seat }) => n + seat.solved, 0);

  return (
    <section className={cx('card card--pad', s.classroom)} aria-labelledby="classroom-title">
      <header className={s.classroomHead}>
        <div>
          <h2 id="classroom-title" className={s.h2}>
            <span className="live-dot" /> {t('teacher.lesson.title')}
          </h2>
          <p className="small muted">{t('teacher.lesson.hint', { skill: lesson.skill ? pick(SKILLS_BY_ID[lesson.skill].name) : '' })}</p>
        </div>
        <p className={cx('small tabular', s.classroomStat)}>{t('teacher.lesson.stat', { working, total: seats.length, solved })}</p>
      </header>
      <ul className={s.seats}>
        {seats.map(({ row, seat }) => (
          <li key={row.profile.id}>
            <Link to={`/teacher/students/${row.profile.id}`} className={cx(s.seat, s[`seat_${seat.status}`])}>
              {/* Re-mounted on every answer, so the flash animation plays again. */}
              {seat.lastAnswer && <span key={seat.lastAnswer.id} className={cx(s.seatFlash, seat.lastAnswer.correct ? s.flashOk : s.flashMiss)} aria-hidden />}
              <Avatar name={row.profile.displayName} hue={row.profile.avatarHue} size={34} live={row.profile.isLive} />
              <span className={s.seatText}>
                <strong>
                  <span className={s.seatDot} style={{ background: STATE_META[row.snapshot.primary].color }} title={t(`states.${row.snapshot.primary}.label`)} />
                  {row.profile.displayName}
                </strong>
                <span className={cx('tiny', s.seatStatus)}>
                  {seat.status === 'solved' && <Icon name="check" size={13} />}
                  {seat.status === 'retry' ? t('teacher.lesson.status.retry', { n: seat.attempt }) : t(`teacher.lesson.status.${seat.status}`)}
                  {seat.status === 'working' && <span className={s.typing} aria-hidden />}
                </span>
              </span>
              <span className={cx('tiny subtle tabular', s.seatScore)}>
                {seat.solved}/{seat.finished}
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
