import { useState, type CSSProperties, type ReactNode } from 'react';
import { STATE_META } from '@/features/shared/states';
import { Sparkline } from '@/features/shared/charts';
import type { PrimaryState } from '@/domain/types';
import { useI18n } from '@/i18n';
import { Avatar, Badge, Button, Dialog, Icon, Logo, MathText, ProgressBar, Ring, Segmented, cx, type BadgeTone, type IconName } from '@/ui';
import { COLOR_GROUPS, CONTRAST_PAIRS, MOTION, RADII, SHADOWS, SPACE, contrast, tokenValue } from './tokens';
import s from './DesignSystem.module.css';

const SECTIONS = [
  { id: 'principles', label: 'Principles' },
  { id: 'colour', label: 'Colour' },
  { id: 'contrast', label: 'Accessibility' },
  { id: 'type', label: 'Typography' },
  { id: 'layout', label: 'Space & shape' },
  { id: 'icons', label: 'Icons' },
  { id: 'components', label: 'Components' },
  { id: 'states', label: 'Learner states' },
  { id: 'patterns', label: 'Patterns' },
] as const;

const ICONS: IconName[] = [
  'arrowRight', 'arrowLeft', 'chevronRight', 'chevronDown', 'check', 'x', 'lightbulb', 'chat', 'pause', 'sparkles',
  'sun', 'moon', 'globe', 'users', 'chart', 'alert', 'clock', 'skip', 'send', 'book', 'flame', 'shield', 'home',
  'info', 'search', 'heart', 'target', 'zap', 'eye', 'refresh', 'graduation', 'pencil', 'lock', 'layers', 'video',
  'database', 'cpu', 'trending', 'wind', 'play', 'star',
];

const COLOR_COUNT = COLOR_GROUPS.reduce((n, g) => n + g.tokens.length, 0);

const BADGE_TONES: BadgeTone[] = ['neutral', 'brand', 'accent', 'sun', 'gap', 'anxiety', 'careless', 'ok'];

const STATE_DOCS: Array<{ state: PrimaryState; signal: string; response: string }> = [
  {
    state: 'knowledge_gap',
    signal: 'Repeated concept misconceptions on one skill, slow and correct-after-hint answers.',
    response: 'Step back to prerequisite tasks, show a worked explainer, slower pace.',
  },
  {
    state: 'anxiety',
    signal: 'Long hesitations, skipped tasks, worried language in the tutor chat.',
    response: 'Fewer, easier wins first, calm copy, hints offered before they are needed.',
  },
  {
    state: 'carelessness',
    signal: 'Fast answers with slip errors on skills the learner already masters.',
    response: 'Ask to double-check, mix in a reflection prompt, keep difficulty.',
  },
  {
    state: 'on_track',
    signal: 'Mostly correct, steady response times, mastery rising.',
    response: 'Raise difficulty, fewer hints, celebrate streaks.',
  },
];

function grade(ratio: number): { label: string; tone: BadgeTone } {
  if (ratio >= 7) return { label: 'AAA', tone: 'ok' };
  if (ratio >= 4.5) return { label: 'AA', tone: 'ok' };
  if (ratio >= 3) return { label: 'AA large', tone: 'careless' };
  return { label: 'Fail', tone: 'accent' };
}

function Section({ id, eyebrow, title, intro, children }: { id: string; eyebrow: string; title: string; intro?: ReactNode; children: ReactNode }) {
  return (
    <section id={id} className={s.section} aria-labelledby={`${id}-title`}>
      <header className={s.sectionHead}>
        <span className="eyebrow">{eyebrow}</span>
        <h2 id={`${id}-title`} className="display">
          {title}
        </h2>
        {intro && <p className="muted">{intro}</p>}
      </header>
      {children}
    </section>
  );
}

function Specimen({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <div className={cx('card', s.specimen, className)}>
      <div className={s.specimenStage}>{children}</div>
      <div className={s.specimenLabel}>{label}</div>
    </div>
  );
}

function Code({ children }: { children: ReactNode }) {
  return <code className={s.code}>{children}</code>;
}

export function DesignSystemPage() {
  const { t } = useI18n();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [seg, setSeg] = useState<'week' | 'month' | 'term'>('week');

  return (
    <div className={cx('container', s.page)}>
      <aside className={s.toc} aria-label="Sections">
        <nav>
          {SECTIONS.map((sec) => (
            <a key={sec.id} href={`#${sec.id}`} className={s.tocLink}>
              {sec.label}
            </a>
          ))}
        </nav>
      </aside>

      <div className={s.content}>
        <header className={s.hero}>
          <Logo size={40} />
          <h1 className="display">Design system</h1>
          <p className={s.lead}>
            The single source of truth for TrustEdu&rsquo;s interface. Every value below is a live CSS variable from{' '}
            <Code>src/styles/tokens.css</Code> and every component is the real production component, so this page can never
            drift from the product. Switch theme or language in the header to see both modes.
          </p>
          <div className="row wrap" style={{ gap: 8 }}>
            <Badge tone="brand" icon="layers">{COLOR_COUNT} colour tokens</Badge>
            <Badge icon="sun">Light + dark</Badge>
            <Badge icon="globe">DE + EN</Badge>
            <Badge tone="ok" icon="shield">WCAG 2.2 AA target</Badge>
          </div>
        </header>

        <Section id="principles" eyebrow="01" title="Principles">
          <div className={s.grid3}>
            {[
              { icon: 'heart' as IconName, title: 'Calm over clever', body: 'Learners who struggle with maths are often anxious. Soft surfaces, generous space and no red crosses for wrong answers.' },
              { icon: 'eye' as IconName, title: 'Explain every number', body: 'Teachers never see a score without the evidence behind it. Each estimate links to the interactions that produced it.' },
              { icon: 'target' as IconName, title: 'One colour, one meaning', body: 'Learner states keep the same colour and icon across every screen and chart, so the language is learned once.' },
            ].map((p) => (
              <div key={p.title} className="card card--pad">
                <span className={s.iconTile}>
                  <Icon name={p.icon} size={20} />
                </span>
                <h3 className={s.h3}>{p.title}</h3>
                <p className="small muted">{p.body}</p>
              </div>
            ))}
          </div>
        </Section>

        <Section
          id="colour"
          eyebrow="02"
          title="Colour"
          intro="Semantic tokens only: components reference roles such as surface or ink, never raw hex values. Each token has a light and a dark value."
        >
          {COLOR_GROUPS.map((g) => (
            <div key={g.id} className={s.group}>
              <div className={s.groupHead}>
                <h3 className={s.h3}>{g.title}</h3>
                <p className="small muted">{g.note}</p>
              </div>
              <div className={s.swatches}>
                {g.tokens.map((tk) => (
                  <div key={tk.token} className={s.swatch}>
                    <div className={s.chip} style={{ background: `var(--${tk.token})` }} />
                    <div className={s.swatchMeta}>
                      <Code>--{tk.token}</Code>
                      <span className="tiny subtle">{tk.use}</span>
                      <span className={cx('tiny', s.hex)}>
                        <span className={s.modeDot} style={{ background: tk.light }} /> {tk.light}
                        <span className={s.modeDot} style={{ background: tk.dark }} /> {tk.dark}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </Section>

        <Section
          id="contrast"
          eyebrow="03"
          title="Accessibility"
          intro="Contrast ratios are calculated from the token values, in both modes. Pairs below AA are only used for large or non-essential text."
        >
          <div className={cx('card', s.table)} role="table" aria-label="Contrast ratios">
            <div className={cx(s.tr, s.th)} role="row">
              <span role="columnheader">Pair</span>
              <span role="columnheader">Light</span>
              <span role="columnheader">Dark</span>
            </div>
            {CONTRAST_PAIRS.map((p) => (
              <div key={p.label} className={s.tr} role="row">
                <span role="cell" className={s.pairCell}>
                  <span className={s.pairSample} style={{ background: `var(--${p.bg})`, color: `var(--${p.fg})` }}>
                    Aa
                  </span>
                  <span>
                    <span className="small">{p.label}</span>
                    <br />
                    <span className="tiny subtle">
                      {p.fg} / {p.bg}
                    </span>
                  </span>
                </span>
                {(['light', 'dark'] as const).map((mode) => {
                  const r = contrast(tokenValue(p.fg, mode), tokenValue(p.bg, mode));
                  const g = grade(r);
                  return (
                    <span key={mode} role="cell" className={s.ratio}>
                      <span className="tabular">{r.toFixed(1)}:1</span>
                      <Badge tone={g.tone}>{g.label}</Badge>
                    </span>
                  );
                })}
              </div>
            ))}
          </div>
          <ul className={s.checklist}>
            {[
              'Visible 3px focus ring on every interactive element (--ring)',
              'All controls reachable by keyboard; dialogs use native <dialog> for focus trapping',
              'Colour is never the only signal: states always pair colour with an icon and a label',
              'Respects prefers-reduced-motion and prefers-color-scheme',
              'Touch targets at least 40×40px; layouts tested at 375px',
              'Maths is rendered with KaTeX and exposed to screen readers as MathML',
            ].map((item) => (
              <li key={item}>
                <Icon name="check" size={16} /> <span className="small">{item}</span>
              </li>
            ))}
          </ul>
        </Section>

        <Section id="type" eyebrow="04" title="Typography" intro="Fraunces gives headings a warm, editorial voice; Inter keeps UI and numbers crisp. Numbers use tabular figures.">
          <div className={cx('card', s.typeScale)}>
            {[
              { name: 'Display XL', meta: 'Fraunces 600 · 56/1.05 · −2%', style: { fontFamily: 'var(--font-display)', fontSize: 56, lineHeight: 1.05, letterSpacing: '-0.02em', fontWeight: 600 }, text: 'Maths that listens' },
              { name: 'Display L', meta: 'Fraunces 600 · 36/1.15', style: { fontFamily: 'var(--font-display)', fontSize: 36, lineHeight: 1.15, letterSpacing: '-0.02em', fontWeight: 600 }, text: 'Your class this week' },
              { name: 'Heading', meta: 'Inter 700 · 22/1.25', style: { fontSize: 22, fontWeight: 700, lineHeight: 1.25 }, text: 'Fractions · Adding unlike denominators' },
              { name: 'Title', meta: 'Inter 600 · 17/1.35', style: { fontSize: 17, fontWeight: 600 }, text: 'Lena might be anxious, not stuck' },
              { name: 'Body', meta: 'Inter 400 · 16/1.55', style: { fontSize: 16 }, text: 'Take your time. You can ask the tutor for a hint whenever you like.' },
              { name: 'Small', meta: 'Inter 400 · 14/1.5', style: { fontSize: 14, color: 'var(--ink-2)' }, text: 'Based on 12 interactions in the last 7 days' },
              { name: 'Eyebrow', meta: 'Inter 700 · 12 · +8% · caps', style: { fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--ink-3)' }, text: 'Recommended next' },
            ].map((row) => (
              <div key={row.name} className={s.typeRow}>
                <div className={s.typeMeta}>
                  <span className="small" style={{ fontWeight: 600 }}>
                    {row.name}
                  </span>
                  <span className="tiny subtle">{row.meta}</span>
                </div>
                <div style={row.style as CSSProperties} className={s.typeSample}>
                  {row.text}
                </div>
              </div>
            ))}
            <div className={s.typeRow}>
              <div className={s.typeMeta}>
                <span className="small" style={{ fontWeight: 600 }}>
                  Maths
                </span>
                <span className="tiny subtle">KaTeX · inherits size</span>
              </div>
              <div className={s.typeSample} style={{ fontSize: 22 }}>
                <MathText text="$\frac{3}{4} + \frac{1}{6} = \frac{9}{12} + \frac{2}{12} = \frac{11}{12}$" />
              </div>
            </div>
          </div>
        </Section>

        <Section id="layout" eyebrow="05" title="Space & shape" intro="A 4px grid, six radii and four elevations. Radius grows with surface size so nested corners stay concentric.">
          <div className={s.grid2}>
            <div className="card card--pad">
              <h3 className={s.h3}>Spacing</h3>
              <div className={s.spaceList}>
                {SPACE.map((sp) => (
                  <div key={sp.token} className={s.spaceRow}>
                    <Code>--{sp.token}</Code>
                    <span className={s.spaceBar} style={{ width: `var(--${sp.token})` }} />
                    <span className="tiny subtle tabular">{sp.px}px</span>
                  </div>
                ))}
              </div>
            </div>
            <div className="stack" style={{ gap: 16 }}>
              <div className="card card--pad">
                <h3 className={s.h3}>Radius</h3>
                <div className={s.radii}>
                  {RADII.map((r) => (
                    <div key={r.token} className={s.radiusItem}>
                      <span className={s.radiusBox} style={{ borderRadius: `var(--${r.token})` }} />
                      <Code>{r.px}</Code>
                      <span className="tiny subtle">{r.use}</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="card card--pad">
                <h3 className={s.h3}>Elevation</h3>
                <div className={s.shadows}>
                  {SHADOWS.map((sh) => (
                    <div key={sh.token} className={s.shadowItem}>
                      <span className={s.shadowBox} style={{ boxShadow: `var(--${sh.token})` }} />
                      <Code>--{sh.token}</Code>
                      <span className="tiny subtle">{sh.use}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
          <div className={cx('card card--pad', s.motion)}>
            <h3 className={s.h3}>Motion</h3>
            <div className={s.motionList}>
              {MOTION.map((m) => (
                <div key={m.token} className={s.motionRow}>
                  <Code>--{m.token}</Code>
                  <span className="tiny tabular">{m.value}</span>
                  <span className="tiny subtle">{m.use}</span>
                </div>
              ))}
            </div>
          </div>
        </Section>

        <Section id="icons" eyebrow="06" title="Icons" intro="One 24px stroke set, 1.8px weight, rounded caps. Icons always come with a text label or an aria-label.">
          <div className={cx('card', s.icons)}>
            {ICONS.map((name) => (
              <div key={name} className={s.iconCell} title={name}>
                <Icon name={name} size={22} />
                <span className="tiny subtle">{name}</span>
              </div>
            ))}
          </div>
        </Section>

        <Section id="components" eyebrow="07" title="Components" intro="Production components rendered live. Hover, focus with Tab, and press to see every state.">
          <h3 className={s.h3}>Button</h3>
          <div className={s.grid2}>
            <Specimen label="Variants · primary, accent, soft, default, ghost">
              <div className="row wrap" style={{ gap: 10 }}>
                <Button variant="primary">Primary</Button>
                <Button variant="accent">Accent</Button>
                <Button variant="soft">Soft</Button>
                <Button>Default</Button>
                <Button variant="ghost">Ghost</Button>
              </div>
            </Specimen>
            <Specimen label="Sizes · sm, md, lg · with icons">
              <div className="row wrap" style={{ gap: 10, alignItems: 'center' }}>
                <Button size="sm" variant="primary" icon="play">
                  Small
                </Button>
                <Button variant="primary" iconRight="arrowRight">
                  Medium
                </Button>
                <Button size="lg" variant="primary" icon="sparkles">
                  Large
                </Button>
              </div>
            </Specimen>
            <Specimen label="Icon only · needs aria-label">
              <div className="row wrap" style={{ gap: 10 }}>
                <Button iconOnly icon="lightbulb" aria-label="Hint" />
                <Button iconOnly variant="soft" icon="chat" aria-label="Tutor" />
                <Button iconOnly variant="ghost" icon="x" aria-label="Close" />
              </div>
            </Specimen>
            <Specimen label="Disabled">
              <div className="row wrap" style={{ gap: 10 }}>
                <Button variant="primary" disabled>
                  Check answer
                </Button>
                <Button disabled>Skip</Button>
              </div>
            </Specimen>
          </div>

          <h3 className={s.h3}>Badge</h3>
          <Specimen label="Tones · with dot or icon">
            <div className="row wrap" style={{ gap: 8 }}>
              {BADGE_TONES.map((tone) => (
                <Badge key={tone} tone={tone} dot={tone === 'neutral' || tone === 'brand'}>
                  {tone}
                </Badge>
              ))}
              <Badge tone="sun" icon="star">
                Streak 5
              </Badge>
            </div>
          </Specimen>

          <h3 className={s.h3}>Form controls</h3>
          <div className={s.grid2}>
            <Specimen label="Input · answer field">
              <div className="stack" style={{ gap: 6, width: '100%', maxWidth: 320 }}>
                <label htmlFor="ds-input" className="small" style={{ fontWeight: 600 }}>
                  Your answer
                </label>
                <input id="ds-input" className="input" placeholder="e.g. 11/12" />
                <span className="tiny subtle">Fractions, decimals and negatives are accepted.</span>
              </div>
            </Specimen>
            <Specimen label="Segmented control">
              <Segmented
                label="Time range"
                value={seg}
                onChange={setSeg}
                options={[
                  { value: 'week', label: 'Week' },
                  { value: 'month', label: 'Month' },
                  { value: 'term', label: 'Term' },
                ]}
              />
            </Specimen>
          </div>

          <h3 className={s.h3}>Data display</h3>
          <div className={s.grid3}>
            <Specimen label="Avatar · generated hue · live dot">
              <div className="row" style={{ gap: 10 }}>
                <Avatar name="Alex Brandt" hue={170} live />
                <Avatar name="Lena Kraus" hue={265} />
                <Avatar name="Mo Yilmaz" hue={30} size={32} />
              </div>
            </Specimen>
            <Specimen label="Progress & ring · mastery">
              <div className="row" style={{ gap: 16, width: '100%' }}>
                <Ring value={0.72} label="72% mastery">
                  72
                </Ring>
                <div className="stack grow" style={{ gap: 10 }}>
                  <ProgressBar value={0.72} label="Mastery" />
                  <ProgressBar value={0.4} color="var(--state-gap)" label="Gap" />
                </div>
              </div>
            </Specimen>
            <Specimen label="Sparkline · 7-day trend">
              <Sparkline values={[0.3, 0.34, 0.33, 0.42, 0.5, 0.56, 0.64]} width={160} height={40} />
            </Specimen>
          </div>

          <h3 className={s.h3}>Feedback & overlays</h3>
          <div className={s.grid2}>
            <Specimen label="Answer feedback · correct / misconception">
              <div className="stack" style={{ gap: 10, width: '100%' }}>
                <div className={s.feedback} style={{ background: 'var(--success-soft)', borderColor: 'var(--success)' }}>
                  <Icon name="check" size={18} style={{ color: 'var(--success)' }} />
                  <span className="small">Exactly right, nice work.</span>
                </div>
                <div className={s.feedback} style={{ background: 'var(--state-gap-soft)', borderColor: 'var(--state-gap)' }}>
                  <Icon name="lightbulb" size={18} style={{ color: 'var(--state-gap)' }} />
                  <span className="small">Looks like the denominators were added too. Let&rsquo;s find a common one first.</span>
                </div>
              </div>
            </Specimen>
            <Specimen label="Dialog · native <dialog>">
              <Button variant="soft" icon="info" onClick={() => setDialogOpen(true)}>
                Open dialog
              </Button>
              <Dialog open={dialogOpen} onClose={() => setDialogOpen(false)} title="Why we think Lena is anxious" width={460}>
                <p className="small muted">
                  Long pauses before answering, two skipped tasks, and she wrote &ldquo;I&rsquo;m bad at this&rdquo; to the tutor. Her answers that she
                  did submit were mostly correct.
                </p>
                <div className="row" style={{ justifyContent: 'flex-end', gap: 8, marginTop: 16 }}>
                  <Button onClick={() => setDialogOpen(false)}>Close</Button>
                  <Button variant="primary" onClick={() => setDialogOpen(false)}>
                    Got it
                  </Button>
                </div>
              </Dialog>
            </Specimen>
          </div>
        </Section>

        <Section
          id="states"
          eyebrow="08"
          title="Learner states"
          intro="The product's core visual language. Each hidden state has one colour, one icon and one plain-language label, everywhere."
        >
          <div className={s.grid2}>
            {STATE_DOCS.map((d) => {
              const meta = STATE_META[d.state];
              return (
                <div key={d.state} className={cx('card card--pad', s.stateCard)} style={{ borderTopColor: meta.color }}>
                  <div className="row" style={{ gap: 12 }}>
                    <span className={s.stateIcon} style={{ background: meta.soft, color: meta.color }}>
                      <Icon name={meta.icon} size={20} />
                    </span>
                    <div className="stack" style={{ gap: 2 }}>
                      <span style={{ fontWeight: 700 }}>{t(`states.${d.state}.label`)}</span>
                      <Code>--state-{meta.tone}</Code>
                    </div>
                  </div>
                  <dl className={s.stateDl}>
                    <dt className="eyebrow">Signals</dt>
                    <dd className="small muted">{d.signal}</dd>
                    <dt className="eyebrow">System response</dt>
                    <dd className="small muted">{d.response}</dd>
                  </dl>
                </div>
              );
            })}
          </div>
        </Section>

        <Section id="patterns" eyebrow="09" title="Patterns" intro="How components combine into the two key surfaces of the product.">
          <div className={s.grid2}>
            <Specimen label="Student · task card" className={s.patternSpec}>
              <div className={cx('card card--pad', s.patternCard)}>
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <Badge tone="brand" icon="layers">
                    Fractions
                  </Badge>
                  <span className="tiny subtle tabular">Task 3 of 8</span>
                </div>
                <div style={{ fontSize: 22, margin: '14px 0' }}>
                  <MathText text="$\frac{3}{4} + \frac{1}{6} = \;?$" />
                </div>
                <input className="input" placeholder="Your answer" aria-label="Your answer" />
                <div className="row" style={{ gap: 8, marginTop: 12 }}>
                  <Button variant="ghost" icon="lightbulb" size="sm">
                    Hint
                  </Button>
                  <span className="grow" />
                  <Button variant="primary" size="sm" iconRight="arrowRight">
                    Check
                  </Button>
                </div>
              </div>
            </Specimen>
            <Specimen label="Teacher · student row" className={s.patternSpec}>
              <div className={cx('card', s.patternRow)}>
                <Avatar name="Lena Kraus" hue={265} size={36} />
                <div className="stack grow" style={{ gap: 4, minWidth: 0 }}>
                  <span style={{ fontWeight: 600 }}>Lena Kraus</span>
                  <ProgressBar value={0.58} height={6} label="Mastery" />
                </div>
                <Badge tone="anxiety" icon="wind">
                  {t('states.anxiety.label')}
                </Badge>
              </div>
              <div className={cx('card', s.patternRow)}>
                <Avatar name="Mo Yilmaz" hue={30} size={36} />
                <div className="stack grow" style={{ gap: 4, minWidth: 0 }}>
                  <span style={{ fontWeight: 600 }}>Mo Yilmaz</span>
                  <ProgressBar value={0.84} height={6} label="Mastery" />
                </div>
                <Badge tone="ok" icon="check">
                  {t('states.on_track.label')}
                </Badge>
              </div>
            </Specimen>
          </div>
        </Section>
      </div>
    </div>
  );
}
