import { SKILLS_BY_ID } from '@/content';
import type { Evidence, LearnerStateKey, PrimaryState, SkillId } from '@/domain/types';
import { useI18n, type I18n } from '@/i18n';
import { Badge, type BadgeTone, type IconName } from '@/ui';

export const STATE_META: Record<PrimaryState, { tone: BadgeTone; color: string; soft: string; icon: IconName }> = {
  knowledge_gap: { tone: 'gap', color: 'var(--state-gap)', soft: 'var(--state-gap-soft)', icon: 'book' },
  anxiety: { tone: 'anxiety', color: 'var(--state-anxiety)', soft: 'var(--state-anxiety-soft)', icon: 'wind' },
  carelessness: { tone: 'careless', color: 'var(--state-careless)', soft: 'var(--state-careless-soft)', icon: 'zap' },
  on_track: { tone: 'ok', color: 'var(--state-ok)', soft: 'var(--state-ok-soft)', icon: 'check' },
};

export const STATE_KEYS: LearnerStateKey[] = ['knowledge_gap', 'anxiety', 'carelessness'];

export function StateChip({ state, size = 'md' }: { state: PrimaryState; size?: 'sm' | 'md' }) {
  const { t } = useI18n();
  const meta = STATE_META[state];
  return (
    <Badge tone={meta.tone} icon={meta.icon} className={size === 'sm' ? 'tiny' : undefined}>
      {t(`states.${state}.label`)}
    </Badge>
  );
}

/** Turns an evidence code into a sentence in the current language. */
export function evidenceText(i18n: I18n, e: Evidence): string {
  const params = { ...(e.params ?? {}) };
  if (typeof params.skill === 'string' && params.skill in SKILLS_BY_ID) {
    params.skill = i18n.pick(SKILLS_BY_ID[params.skill as SkillId].name);
  }
  return i18n.tx(`evidence.${e.code}`, params);
}
