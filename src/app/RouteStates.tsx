import { useRouteError } from 'react-router-dom';
import { useI18n } from '@/i18n';
import { ButtonLink, Icon } from '@/ui';

function Centered({ icon, title, body }: { icon: 'search' | 'alert'; title: string; body: string }) {
  const { t } = useI18n();
  return (
    <div className="container" style={{ flex: 1, display: 'grid', placeItems: 'center', padding: '80px 16px' }}>
      <div className="stack animate-in" style={{ alignItems: 'center', gap: 14, textAlign: 'center', maxWidth: 420 }}>
        <div style={{ width: 64, height: 64, borderRadius: 20, display: 'grid', placeItems: 'center', background: 'var(--brand-soft)', color: 'var(--brand-ink)' }}>
          <Icon name={icon} size={28} />
        </div>
        <h1 className="display" style={{ fontSize: 30 }}>
          {title}
        </h1>
        <p className="muted">{body}</p>
        <ButtonLink to="/" variant="primary" icon="home">
          {t('common.backHome')}
        </ButtonLink>
      </div>
    </div>
  );
}

export function NotFound() {
  const { t } = useI18n();
  return <Centered icon="search" title={t('errors.notFoundTitle')} body={t('errors.notFoundBody')} />;
}

export function RouteError() {
  const { t } = useI18n();
  const error = useRouteError();
  console.error(error);
  return <Centered icon="alert" title={t('errors.genericTitle')} body={t('errors.genericBody')} />;
}
