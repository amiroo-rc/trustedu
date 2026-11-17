import { useI18n } from '@/i18n';
import { Link } from 'react-router-dom';
import { ButtonLink, Icon, cx, type IconName } from '@/ui';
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

  const roles: Array<{ key: 'student' | 'teacher'; to: string; icon: IconName; primary: boolean }> = [
    { key: 'student', to: '/student', icon: 'pencil', primary: true },
    { key: 'teacher', to: '/teacher', icon: 'graduation', primary: false },
  ];

  return (
    <div className={s.page}>
      {/* ------------------------------ Hero: one question, two clear doors ------------------------------ */}
      <section className={cx('container', s.hero)}>
        <div className={cx(s.heroCopy, 'animate-in')}>
          <h1 className={cx('display', s.title)}>
            {t('landing.titleA')} <span className={s.titleAccent}>{t('landing.titleB')}</span>
          </h1>
          <p className={s.lead}>{t('landing.short')}</p>
        </div>

        <h2 className={s.chooseTitle}>{t('landing.chooseTitle')}</h2>
        <div className={s.roles}>
          {roles.map((role) => (
            <Link key={role.key} to={role.to} className={cx('card', s.role, role.primary && s.rolePrimary)}>
              <span className={s.roleIcon}>
                <Icon name={role.icon} size={26} />
              </span>
              <span className={s.roleText}>
                <strong className={s.roleTitle}>{t(`landing.roles.${role.key}.title`)}</strong>
                <span className="muted">{t(`landing.roles.${role.key}.body`)}</span>
              </span>
              <span className={cx('btn', role.primary ? 'btn--primary' : 'btn--soft', s.roleCta)}>
                {t(role.key === 'student' ? 'landing.ctaStudent' : 'landing.ctaTeacher')}
                <Icon name="arrowRight" size={18} />
              </span>
            </Link>
          ))}
        </div>
        <p className={cx('small muted', s.tip)}>
          <Icon name="info" size={16} /> {t('landing.tip')}
        </p>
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
