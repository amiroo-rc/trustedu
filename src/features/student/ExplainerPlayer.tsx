import { useEffect, useState } from 'react';
import type { Task } from '@/domain/types';
import { useI18n } from '@/i18n';
import { Button, Dialog, Icon, MathText, cx } from '@/ui';
import { TaskVisual } from '../shared/TaskVisual';
import s from './Explainer.module.css';

const STEP_MS = 4200;

/**
 * Animated, captioned walkthrough of the worked solution. It behaves like a
 * short video (play, pause, scrub), but is generated from the task data, so
 * every task gets one and it is fully translated and accessible.
 * Real recorded videos can be plugged in per task later.
 */
export function ExplainerPlayer({ open, onClose, task }: { open: boolean; onClose: () => void; task: Task }) {
  const { t, pick } = useI18n();
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const [tick, setTick] = useState(0);
  const total = task.steps.length;

  useEffect(() => {
    if (open) {
      setStep(0);
      setPlaying(true);
      setTick(0);
    }
  }, [open, task.id]);

  useEffect(() => {
    if (!open || !playing) return;
    const started = Date.now() - tick;
    const id = setInterval(() => {
      const elapsed = Date.now() - started;
      if (elapsed >= STEP_MS) {
        setTick(0);
        setStep((st) => {
          if (st + 1 >= total) {
            setPlaying(false);
            return st;
          }
          return st + 1;
        });
        clearInterval(id);
      } else setTick(elapsed);
    }, 50);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, playing, step, total]);

  const go = (n: number) => {
    setStep(Math.max(0, Math.min(total - 1, n)));
    setTick(0);
  };

  const finished = !playing && step === total - 1;

  return (
    <Dialog
      open={open}
      onClose={onClose}
      width={760}
      title={t('student.video.title')}
      icon={
        <span className={s.titleIcon}>
          <Icon name="video" size={18} />
        </span>
      }
    >
      <div className={s.stage}>
        <div className={s.stageInner}>
          <div className={s.prompt}>
            <MathText text={pick(task.prompt)} />
          </div>
          {task.visual && (
            <div className={s.visual}>
              <TaskVisual visual={task.visual} highlight={step + 1} />
            </div>
          )}
          <div key={step} className={s.caption}>
            <span className={s.stepBadge}>{t('student.video.step', { n: step + 1, total })}</span>
            <MathText text={pick(task.steps[step])} />
          </div>
        </div>
      </div>

      <div className={s.controls}>
        <Button
          variant="primary"
          iconOnly
          icon={finished ? 'refresh' : playing ? 'pause' : 'play'}
          aria-label={finished ? t('student.video.replay') : playing ? t('student.video.pause') : t('student.video.play')}
          onClick={() => {
            if (finished) {
              go(0);
              setPlaying(true);
            } else setPlaying((p) => !p);
          }}
        />
        <div className={s.segments} role="group" aria-label={t('student.video.chapters')}>
          {task.steps.map((_, i) => (
            <button
              key={i}
              type="button"
              className={cx(s.segment, i < step && s.segDone)}
              onClick={() => go(i)}
              aria-label={t('student.video.step', { n: i + 1, total })}
              aria-current={i === step}
            >
              <span style={{ width: i < step ? '100%' : i === step ? `${Math.min(100, (tick / STEP_MS) * 100)}%` : '0%' }} />
            </button>
          ))}
        </div>
        <Button variant="ghost" iconOnly size="sm" icon="arrowLeft" aria-label={t('student.video.prev')} onClick={() => go(step - 1)} disabled={step === 0} />
        <Button variant="ghost" iconOnly size="sm" icon="arrowRight" aria-label={t('student.video.next')} onClick={() => go(step + 1)} disabled={step === total - 1} />
      </div>
      <p className="tiny subtle" style={{ marginTop: 12 }}>
        <Icon name="info" size={13} style={{ display: 'inline', verticalAlign: '-2px', marginRight: 4 }} />
        {t('student.video.note')}
      </p>
    </Dialog>
  );
}
