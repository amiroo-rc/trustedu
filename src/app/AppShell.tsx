import { useEffect } from 'react';
import { Link, NavLink, Outlet, useLocation, useNavigation } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { Icon, Logo, Segmented, cx } from '@/ui';
import { usePreferences, type Theme } from './preferences';
import s from './AppShell.module.css';

const THEME_NEXT: Record<Theme, Theme> = { system: 'light', light: 'dark', dark: 'system' };

export function AppShell() {
  const { t, locale, setLocale } = useI18n();
  const { theme, setTheme } = usePreferences();
  const { pathname } = useLocation();
  const navigation = useNavigation();

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [pathname]);

  const themeIcon = theme === 'dark' ? 'moon' : theme === 'light' ? 'sun' : 'eye';

  return (
    <>
      <a className="skip-link" href="#main">
        {t('common.skipToContent')}
      </a>
      <div className={cx(s.routeProgress, navigation.state !== 'idle' && s.routeLoading)} aria-hidden />
      <header className={s.header}>
        <div className={cx('container', s.inner)}>
          <Link to="/" className={s.brand} aria-label="TrustEdu">
            <Logo size={30} />
          </Link>

          <nav className={s.nav} aria-label={t('nav.label')}>
            <NavLink to="/student" className={({ isActive }) => cx(s.navLink, isActive && s.active)}>
              <Icon name="pencil" size={17} />
              <span>{t('nav.student')}</span>
            </NavLink>
            <NavLink to="/teacher" className={({ isActive }) => cx(s.navLink, isActive && s.active)}>
              <Icon name="graduation" size={17} />
              <span>{t('nav.teacher')}</span>
            </NavLink>
            <NavLink to="/design-system" className={({ isActive }) => cx(s.navLink, isActive && s.active)}>
              <Icon name="layers" size={17} />
              <span>{t('nav.design')}</span>
            </NavLink>
          </nav>

          <div className={s.tools}>
            <Segmented
              label={t('common.language')}
              value={locale}
              onChange={setLocale}
              options={[
                { value: 'de', label: 'DE', title: 'Deutsch' },
                { value: 'en', label: 'EN', title: 'English' },
              ]}
            />
            <button
              type="button"
              className={s.themeBtn}
              onClick={() => setTheme(THEME_NEXT[theme])}
              aria-label={t('common.theme', { mode: t(`common.themes.${theme}`) })}
              title={t('common.theme', { mode: t(`common.themes.${theme}`) })}
            >
              <Icon name={themeIcon} size={18} />
            </button>
          </div>
        </div>
      </header>
      <main id="main" className={s.main}>
        <Outlet />
      </main>
    </>
  );
}
