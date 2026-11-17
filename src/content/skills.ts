import type { Skill, SkillId } from '@/domain/types';

export const SKILLS: Skill[] = [
  {
    id: 'fractions',
    name: { en: 'Fractions', de: 'Brüche' },
    blurb: { en: 'Add and subtract with different denominators', de: 'Addieren und subtrahieren mit verschiedenen Nennern' },
    hue: 172,
    emoji: '🍕',
  },
  {
    id: 'integers',
    name: { en: 'Negative numbers', de: 'Negative Zahlen' },
    blurb: { en: 'Calculate confidently below zero', de: 'Sicher rechnen unter null' },
    hue: 222,
    emoji: '🌡️',
  },
  {
    id: 'equations',
    name: { en: 'Linear equations', de: 'Lineare Gleichungen' },
    blurb: { en: 'Find x by keeping the balance', de: 'x finden, indem man das Gleichgewicht hält' },
    hue: 262,
    emoji: '⚖️',
  },
  {
    id: 'percent',
    name: { en: 'Percentages', de: 'Prozentrechnung' },
    blurb: { en: 'Discounts, shares and changes', de: 'Rabatte, Anteile und Veränderungen' },
    hue: 18,
    emoji: '🏷️',
  },
];

export const SKILLS_BY_ID = Object.fromEntries(SKILLS.map((s) => [s.id, s])) as Record<SkillId, Skill>;
