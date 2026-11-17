/**
 * Documentation data for the design system page.
 * Values mirror src/styles/tokens.css; the page renders swatches with the live
 * CSS variables, so the visual is always the real token even if this table drifts.
 */

export interface ColorToken {
  token: string;
  light: string;
  dark: string;
  use: string;
}

export interface ColorGroup {
  id: string;
  title: string;
  note: string;
  tokens: ColorToken[];
}

export const COLOR_GROUPS: ColorGroup[] = [
  {
    id: 'surfaces',
    title: 'Surfaces',
    note: 'Plain neutral greys with white cards: quiet, high-contrast and easy on the eyes in long sessions.',
    tokens: [
      { token: 'bg', light: '#f6f7f9', dark: '#111418', use: 'App background' },
      { token: 'bg-tint', light: '#eef0f3', dark: '#161a1f', use: 'Hero and band backgrounds' },
      { token: 'surface', light: '#ffffff', dark: '#1a1e24', use: 'Cards, dialogs, inputs' },
      { token: 'surface-2', light: '#fafbfc', dark: '#1e232a', use: 'Nested panels' },
      { token: 'surface-sunken', light: '#f1f3f5', dark: '#15191e', use: 'Tracks, wells, code' },
      { token: 'border', light: '#e2e5ea', dark: '#2c323b', use: 'Default dividers' },
      { token: 'border-strong', light: '#c9ced6', dark: '#3b434e', use: 'Inputs, hover borders' },
    ],
  },
  {
    id: 'text',
    title: 'Text',
    note: 'Three ink levels only. Body copy always uses ink or ink-2 to keep AA contrast on every surface.',
    tokens: [
      { token: 'ink', light: '#111827', dark: '#f3f4f6', use: 'Headings, body' },
      { token: 'ink-2', light: '#374151', dark: '#d1d5db', use: 'Secondary copy' },
      { token: 'ink-3', light: '#5b6472', dark: '#a3aab5', use: 'Meta, placeholders (large / non-essential)' },
      { token: 'on-brand', light: '#ffffff', dark: '#04201d', use: 'Text on brand fills' },
    ],
  },
  {
    id: 'brand',
    title: 'Brand',
    note: 'One brand colour. Teal signals trust and focus; accent maps to the same teal, sun is kept only for stars.',
    tokens: [
      { token: 'brand', light: '#0f766e', dark: '#3cc2ae', use: 'Primary actions, focus ring' },
      { token: 'brand-hover', light: '#0b5f58', dark: '#5bd1bf', use: 'Primary hover' },
      { token: 'brand-soft', light: '#e3f3f0', dark: '#14302c', use: 'Soft buttons, highlights' },
      { token: 'brand-ink', light: '#0b5751', dark: '#8fe3d6', use: 'Brand text on soft fill' },
      { token: 'accent', light: '#0f766e', dark: '#3cc2ae', use: 'Tutor, streaks' },
      { token: 'accent-soft', light: '#e3f3f0', dark: '#14302c', use: 'Tutor bubbles' },
      { token: 'sun', light: '#d99a1e', dark: '#e8b44c', use: 'Stars, achievements' },
      { token: 'sun-soft', light: '#fbf3e0', dark: '#33280f', use: 'Hint cards' },
    ],
  },
  {
    id: 'feedback',
    title: 'Feedback',
    note: 'Wrong answers are never shouted: danger is reserved for real errors, misconceptions use the learner-state colours.',
    tokens: [
      { token: 'success', light: '#15803d', dark: '#4ade80', use: 'Correct answer' },
      { token: 'success-soft', light: '#e6f4ea', dark: '#12301f', use: 'Correct answer panel' },
      { token: 'danger', light: '#c2410c', dark: '#fb8a5c', use: 'Errors, destructive' },
      { token: 'danger-soft', light: '#fdece4', dark: '#3a1d12', use: 'Error panel' },
    ],
  },
  {
    id: 'states',
    title: 'Learner states',
    note: 'One colour per hidden state, used identically in the student view, the teacher dashboard and every chart.',
    tokens: [
      { token: 'state-gap', light: '#2f5bd3', dark: '#86a5f5', use: 'Knowledge gap' },
      { token: 'state-anxiety', light: '#7046c9', dark: '#b59cf0', use: 'Maths anxiety' },
      { token: 'state-careless', light: '#a86400', dark: '#e8b44c', use: 'Carelessness' },
      { token: 'state-ok', light: '#15803d', dark: '#4ade80', use: 'On track' },
    ],
  },
];

export const CONTRAST_PAIRS: Array<{ fg: string; bg: string; label: string }> = [
  { fg: 'ink', bg: 'bg', label: 'Body on background' },
  { fg: 'ink-2', bg: 'surface', label: 'Secondary on card' },
  { fg: 'ink-3', bg: 'surface', label: 'Meta on card' },
  { fg: 'on-brand', bg: 'brand', label: 'Primary button' },
  { fg: 'brand-ink', bg: 'brand-soft', label: 'Soft button' },
  { fg: 'state-gap', bg: 'surface', label: 'Gap label' },
  { fg: 'state-anxiety', bg: 'surface', label: 'Anxiety label' },
  { fg: 'state-careless', bg: 'surface', label: 'Careless label' },
];

export const SPACE = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16].map((n) => ({ token: `space-${n}`, px: n === 16 ? 64 : n * 4 }));

export const RADII = [
  { token: 'radius-xs', px: '8px', use: 'Chips, small controls' },
  { token: 'radius-sm', px: '10px', use: 'Buttons, inputs' },
  { token: 'radius', px: '14px', use: 'Cards' },
  { token: 'radius-lg', px: '20px', use: 'Panels, dialogs' },
  { token: 'radius-xl', px: '28px', use: 'Hero surfaces' },
  { token: 'radius-pill', px: '999px', use: 'Badges, segmented' },
];

export const SHADOWS = [
  { token: 'shadow-xs', use: 'Resting controls' },
  { token: 'shadow-sm', use: 'Cards' },
  { token: 'shadow', use: 'Hover, popovers' },
  { token: 'shadow-lg', use: 'Dialogs, hero mockups' },
];

export const MOTION = [
  { token: 'dur-fast', value: '120ms', use: 'Hover, press' },
  { token: 'dur', value: '200ms', use: 'Most transitions' },
  { token: 'dur-slow', value: '420ms', use: 'Progress, reveal' },
  { token: 'ease', value: 'cubic-bezier(0.2, 0.8, 0.2, 1)', use: 'Default easing' },
  { token: 'ease-spring', value: 'cubic-bezier(0.34, 1.56, 0.64, 1)', use: 'Celebration only' },
];

/* WCAG 2.x contrast */
function luminance(hex: string): number {
  const n = parseInt(hex.slice(1), 16);
  const ch = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
}

export function contrast(a: string, b: string): number {
  const [l1, l2] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

const ALL = new Map(COLOR_GROUPS.flatMap((g) => g.tokens).map((t) => [t.token, t]));

export function tokenValue(token: string, mode: 'light' | 'dark'): string {
  const t = ALL.get(token);
  if (!t) throw new Error(`Unknown colour token ${token}`);
  return t[mode];
}
