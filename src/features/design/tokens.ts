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
    note: 'Warm paper instead of clinical white: calmer for anxious learners and easier on the eyes in long sessions.',
    tokens: [
      { token: 'bg', light: '#f6f3ec', dark: '#0e1120', use: 'App background' },
      { token: 'bg-tint', light: '#efe9dd', dark: '#13172a', use: 'Hero and band backgrounds' },
      { token: 'surface', light: '#ffffff', dark: '#171b2f', use: 'Cards, dialogs, inputs' },
      { token: 'surface-2', light: '#fbf9f4', dark: '#1b2036', use: 'Nested panels' },
      { token: 'surface-sunken', light: '#f2eee5', dark: '#121628', use: 'Tracks, wells, code' },
      { token: 'border', light: '#e7e0d2', dark: '#272c47', use: 'Default dividers' },
      { token: 'border-strong', light: '#d4cbb8', dark: '#363c5c', use: 'Inputs, hover borders' },
    ],
  },
  {
    id: 'text',
    title: 'Text',
    note: 'Three ink levels only. Body copy always uses ink or ink-2 to keep AA contrast on every surface.',
    tokens: [
      { token: 'ink', light: '#161a2c', dark: '#eef0f8', use: 'Headings, body' },
      { token: 'ink-2', light: '#4a4f66', dark: '#b6bacd', use: 'Secondary copy' },
      { token: 'ink-3', light: '#7d8197', dark: '#868aa3', use: 'Meta, placeholders (large / non-essential)' },
      { token: 'on-brand', light: '#ffffff', dark: '#032521', use: 'Text on brand fills' },
    ],
  },
  {
    id: 'brand',
    title: 'Brand',
    note: 'Teal signals trust and focus; coral and sun are used sparingly for warmth and celebration.',
    tokens: [
      { token: 'brand', light: '#0f766e', dark: '#2cc4ae', use: 'Primary actions, focus ring' },
      { token: 'brand-hover', light: '#0c655e', dark: '#49d3bf', use: 'Primary hover' },
      { token: 'brand-soft', light: '#dcf1ec', dark: '#10302d', use: 'Soft buttons, highlights' },
      { token: 'brand-ink', light: '#0b5751', dark: '#7fe5d4', use: 'Brand text on soft fill' },
      { token: 'accent', light: '#f26b4f', dark: '#ff8a6f', use: 'Tutor, streaks' },
      { token: 'accent-soft', light: '#fde5dd', dark: '#3a211b', use: 'Tutor bubbles' },
      { token: 'sun', light: '#f2b234', dark: '#f7c255', use: 'Stars, achievements' },
      { token: 'sun-soft', light: '#fdf1d4', dark: '#352a12', use: 'Hint cards' },
    ],
  },
  {
    id: 'feedback',
    title: 'Feedback',
    note: 'Wrong answers are never shouted: danger is reserved for real errors, misconceptions use the learner-state colours.',
    tokens: [
      { token: 'success', light: '#0f9d63', dark: '#3fd39a', use: 'Correct answer' },
      { token: 'success-soft', light: '#dbf4e8', dark: '#0f2f23', use: 'Correct answer panel' },
      { token: 'danger', light: '#d64536', dark: '#ff7b6e', use: 'Errors, destructive' },
      { token: 'danger-soft', light: '#fbe4e0', dark: '#3a1a17', use: 'Error panel' },
    ],
  },
  {
    id: 'states',
    title: 'Learner states',
    note: 'One colour per hidden state, used identically in the student view, the teacher dashboard and every chart.',
    tokens: [
      { token: 'state-gap', light: '#3563e9', dark: '#7c9dff', use: 'Knowledge gap' },
      { token: 'state-anxiety', light: '#8250e6', dark: '#b394ff', use: 'Maths anxiety' },
      { token: 'state-careless', light: '#c97c00', dark: '#f5b54a', use: 'Carelessness' },
      { token: 'state-ok', light: '#0f9d63', dark: '#3fd39a', use: 'On track' },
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
