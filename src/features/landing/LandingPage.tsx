import { useI18n } from '@/i18n';
import { Badge, ButtonLink, Icon, MathText, ProgressBar, cx, type IconName } from '@/ui';
import { STATE_KEYS, STATE_META } from '../shared/states';
import s from './Landing.module.css';

export function LandingPage() {
  const { t } = useI18n();

  const steps: Array<{ icon: IconName; key: 'observe' | 'estimate' | 'adapt' }> = [
    { icon: 'eye', key: 'observe' },
    { icon: 'cpu', key: 'estimate' },
    { icon: 'sparkles', key: 'adapt' },
  ];

  const stack: Array<{ icon: IconName; key: 'frontend' | 'data' | 'model' | 'privacy' | 'i18n' | 'a11y' }> = [
    { icon: 'layers', key: 'frontend' },
    { icon: 'database', key: 'data' },
    { icon: 'cpu', key: 'model' },
    { icon: 'shield', key: 'privacy' },
    { icon: 'globe', key: 'i18n' },
    { icon: 'heart', key: 'a11y' },
  ];

  return (
    <div className={s.page}>
      {/* ------------------------------ Hero ------------------------------ */}
      <section className={cx('container', s.hero)}>
        <div className={cx(s.heroCopy, 'animate-in')}>
          <Badge tone="brand" icon="sparkles">
            {t('landing.badge')}
          </Badge>
          <h1 className={cx('display', s.title)}>
            {t('landing.titleA')} <span className={s.titleAccent}>{t('landing.titleB')}</span>
          </h1>
          <p className={s.lead}>{t('landing.lead')}</p>
          <div className={s.ctas}>
            <ButtonLink to="/student" variant="primary" size="lg" iconRight="arrowRight">
              {t('landing.ctaStudent')}
            </ButtonLink>
            <ButtonLink to="/teacher" size="lg" icon="graduation">
              {t('landing.ctaTeacher')}
            </ButtonLink>
          </div>
          <p className={cx('small subtle', s.tip)}>
            <Icon name="info" size={16} /> {t('landing.tip')}
          </p>
        </div>

        <div className={s.heroArt} aria-hidden>
          <div className={cx(s.mock, s.mockTask)}>
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="eyebrow">{t('landing.mock.task')}</span>
              <Badge tone="sun">{t('student.practice.level', { level: 2 })}</Badge>
            </div>
            <div className={s.mockPrompt}>
              <MathText text={String.raw`$\dfrac{2}{3} + \dfrac{1}{4} = \;?$`} />
            </div>
            <div className={s.mockInput}>
              <span>11/12</span>
              <span className={s.mockCheck}>
                <Icon name="check" size={18} />
              </span>
            </div>
            <div className={s.mockMeta}>
              <span>
                <Icon name="clock" size={14} /> 24 s
              </span>
              <span>
                <Icon name="lightbulb" size={14} /> 0 {t('landing.mock.hints')}
              </span>
            </div>
          </div>

          <div className={cx(s.mock, s.mockModel)}>
            <div className="row" style={{ gap: 8, marginBottom: 12 }}>
              <Icon name="cpu" size={16} />
              <strong className="small">{t('landing.mock.model')}</strong>
            </div>
            {STATE_KEYS.map((k, i) => (
              <div key={k} className={s.mockBar}>
                <span className="tiny muted">{t(`states.${k}.label`)}</span>
                <ProgressBar value={[0.18, 0.72, 0.12][i]} color={STATE_META[k].color} height={7} />
              </div>
            ))}
          </div>

          <div className={cx(s.mock, s.mockTutor)}>
            <span className={s.tutorAvatar}>
              <Icon name="sparkles" size={14} />
            </span>
            <p className="small">{t('landing.mock.tutor')}</p>
          </div>
        </div>
      </section>

      {/* ------------------------------ How it works ------------------------------ */}
      <section className={cx('container', s.section)}>
        <p className="eyebrow">{t('landing.how.eyebrow')}</p>
        <h2 className={cx('display', s.h2)}>{t('landing.how.title')}</h2>
        <div className={s.steps}>
          {steps.map((step, i) => (
            <article key={step.key} className={cx('card card--pad', s.step)} style={{ animationDelay: `${i * 80}ms` }}>
              <div className={s.stepHead}>
                <span className={s.stepIcon}>
                  <Icon name={step.icon} size={22} />
                </span>
                <span className={s.stepNo}>0{i + 1}</span>
              </div>
              <h3>{t(`landing.how.${step.key}.title`)}</h3>
              <p className="muted">{t(`landing.how.${step.key}.body`)}</p>
            </article>
          ))}
        </div>
      </section>

      {/* ------------------------------ States ------------------------------ */}
      <section className={cx('container', s.section)}>
        <p className="eyebrow">{t('landing.states.eyebrow')}</p>
        <h2 className={cx('display', s.h2)}>{t('landing.states.title')}</h2>
        <div className={s.states}>
          {STATE_KEYS.map((k) => (
            <article key={k} className={s.stateCard} style={{ ['--c' as string]: STATE_META[k].color, ['--soft' as string]: STATE_META[k].soft }}>
              <span className={s.stateIcon}>
                <Icon name={STATE_META[k].icon} size={22} />
              </span>
              <h3>{t(`states.${k}.label`)}</h3>
              <p className="muted small">{t(`states.${k}.signals`)}</p>
              <div className={s.stateAdapt}>
                <Icon name="arrowRight" size={16} />
                <span>{t(`states.${k}.adaptation`)}</span>
              </div>
            </article>
          ))}
        </div>
      </section>

      {/* ------------------------------ Under the hood ------------------------------ */}
      <section className={cx('container', s.section)}>
        <div className={cx('card', s.hood)}>
          <div className={s.hoodHead}>
            <p className="eyebrow">{t('landing.hood.eyebrow')}</p>
            <h2 className={cx('display', s.h2)}>{t('landing.hood.title')}</h2>
            <p className="muted">{t('landing.hood.body')}</p>
          </div>
          <div className={s.hoodGrid}>
            {stack.map((item) => (
              <div key={item.key} className={s.hoodItem}>
                <Icon name={item.icon} size={20} />
                <div>
                  <strong>{t(`landing.hood.items.${item.key}.title`)}</strong>
                  <p className="small muted">{t(`landing.hood.items.${item.key}.body`)}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      <footer className={cx('container', s.footer)}>
        <span className="small subtle">{t('landing.footer')}</span>
        <ButtonLink to="/design-system" variant="ghost" size="sm" icon="layers">
          {t('nav.design')}
        </ButtonLink>
      </footer>
    </div>
  );
}
