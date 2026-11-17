import type { TaskVisual as Visual } from '@/domain/types';

const COLORS = ['var(--brand)', 'var(--accent)', 'var(--state-gap)'];

/** Small, crisp SVG visualisations that make the maths tangible. */
export function TaskVisual({ visual, highlight = 0 }: { visual: Visual; highlight?: number }) {
  switch (visual.type) {
    case 'fraction-bars':
      return <FractionBars fractions={visual.fractions} />;
    case 'number-line':
      return <NumberLine from={visual.from} to={visual.to} marks={visual.marks} highlight={highlight} />;
    case 'balance':
      return <Balance left={visual.left} right={visual.right} />;
    case 'percent-grid':
      return <PercentGrid percent={visual.percent} />;
  }
}

function FractionBars({ fractions }: { fractions: Array<[number, number]> }) {
  const w = 320;
  const h = 26;
  const gap = 14;
  return (
    <svg viewBox={`0 0 ${w} ${fractions.length * (h + gap)}`} width="100%" style={{ maxWidth: 380 }} role="img" aria-label={fractions.map(([n, d]) => `${n}/${d}`).join(' + ')}>
      {fractions.map(([num, den], row) => {
        const cell = w / den;
        return (
          <g key={row} transform={`translate(0 ${row * (h + gap)})`}>
            {Array.from({ length: den }, (_, i) => (
              <rect
                key={i}
                x={i * cell + 1}
                y={1}
                width={cell - 2}
                height={h - 2}
                rx={6}
                fill={i < num ? COLORS[row % COLORS.length] : 'var(--surface-sunken)'}
                stroke="var(--border-strong)"
                strokeWidth={i < num ? 0 : 1}
                style={{ transition: 'fill 300ms var(--ease)', transitionDelay: `${i * 40}ms` }}
              />
            ))}
          </g>
        );
      })}
    </svg>
  );
}

function NumberLine({ from, to, marks, highlight }: { from: number; to: number; marks: number[]; highlight: number }) {
  const w = 360;
  const pad = 18;
  const x = (v: number) => pad + ((v - from) / (to - from)) * (w - 2 * pad);
  const ticks = Array.from({ length: to - from + 1 }, (_, i) => from + i);
  const [start, end] = marks;
  return (
    <svg viewBox={`0 0 ${w} 74`} width="100%" style={{ maxWidth: 420 }} role="img" aria-label={`${start} → ${end}`}>
      <defs>
        <marker id="nl-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
          <path d="M0 0L10 5L0 10z" fill="var(--accent)" />
        </marker>
      </defs>
      <line x1={pad - 8} x2={w - pad + 8} y1={48} y2={48} stroke="var(--ink-3)" strokeWidth={1.5} />
      {ticks.map((v) => (
        <g key={v}>
          <line x1={x(v)} x2={x(v)} y1={42} y2={54} stroke={v === 0 ? 'var(--ink)' : 'var(--ink-3)'} strokeWidth={v === 0 ? 2 : 1} />
          <text x={x(v)} y={70} textAnchor="middle" fontSize={11} fill={v === 0 ? 'var(--ink)' : 'var(--ink-3)'} fontWeight={v === 0 ? 700 : 400}>
            {v}
          </text>
        </g>
      ))}
      {end !== undefined && highlight > 0 && (
        <path
          d={`M${x(start)} 40 Q ${(x(start) + x(end)) / 2} ${4} ${x(end)} 40`}
          fill="none"
          stroke="var(--accent)"
          strokeWidth={2.2}
          strokeDasharray="5 4"
          markerEnd="url(#nl-arrow)"
        />
      )}
      <circle cx={x(start)} cy={48} r={6.5} fill="var(--brand)" />
    </svg>
  );
}

function Balance({ left, right }: { left: string; right: string }) {
  return (
    <svg viewBox="0 0 320 120" width="100%" style={{ maxWidth: 360 }} role="img" aria-label={`${left} = ${right}`}>
      <path d="M160 30 L160 104 M128 108 H192" stroke="var(--ink-3)" strokeWidth={4} strokeLinecap="round" />
      <path d="M50 34 H270" stroke="var(--ink-2)" strokeWidth={4} strokeLinecap="round" />
      <circle cx={160} cy={30} r={7} fill="var(--accent)" />
      <path d="M70 34 L48 70 H92 Z M250 34 L228 70 H272 Z" fill="none" stroke="var(--ink-3)" strokeWidth={1.5} />
      <rect x={20} y={70} width={100} height={30} rx={10} fill="var(--brand-soft)" stroke="var(--brand)" />
      <rect x={200} y={70} width={100} height={30} rx={10} fill="var(--sun-soft)" stroke="var(--sun)" />
      <text x={70} y={90} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--brand-ink)" fontStyle="italic">
        {left}
      </text>
      <text x={250} y={90} textAnchor="middle" fontSize={15} fontWeight={700} fill="var(--ink)">
        {right}
      </text>
    </svg>
  );
}

function PercentGrid({ percent }: { percent: number }) {
  const size = 14;
  const gap = 3;
  return (
    <svg viewBox={`0 0 ${10 * (size + gap)} ${10 * (size + gap)}`} width={150} role="img" aria-label={`${percent}%`}>
      {Array.from({ length: 100 }, (_, i) => (
        <rect
          key={i}
          x={(i % 10) * (size + gap)}
          y={Math.floor(i / 10) * (size + gap)}
          width={size}
          height={size}
          rx={3}
          fill={i < percent ? 'var(--accent)' : 'var(--surface-sunken)'}
        />
      ))}
    </svg>
  );
}
