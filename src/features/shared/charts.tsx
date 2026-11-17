import { useId, useState } from 'react';
import type { LearnerStateKey, TimelinePoint } from '@/domain/types';
import { useI18n } from '@/i18n';
import { STATE_KEYS, STATE_META } from './states';

/** Lightweight SVG charts: no chart library, theme-aware, accessible. */

export function Sparkline({ values, color = 'var(--brand)', width = 96, height = 28 }: { values: number[]; color?: string; width?: number; height?: number }) {
  const id = useId();
  if (values.length < 2) return <div style={{ width, height }} />;
  const x = (i: number) => (i / (values.length - 1)) * (width - 4) + 2;
  const y = (v: number) => height - 3 - v * (height - 6);
  const d = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity={0.25} />
          <stop offset="1" stopColor={color} stopOpacity={0} />
        </linearGradient>
      </defs>
      <path d={`${d} L${x(values.length - 1)} ${height} L${x(0)} ${height} Z`} fill={`url(#${id})`} />
      <path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={2.6} fill={color} />
    </svg>
  );
}

/** How the three hidden-state estimates evolved, task by task. */
export function StateHistoryChart({ timeline }: { timeline: TimelinePoint[] }) {
  const { t } = useI18n();
  const [hover, setHover] = useState<number | null>(null);
  const w = 560;
  const h = 200;
  const pad = { l: 34, r: 12, t: 12, b: 24 };
  if (timeline.length < 2) return <p className="muted small">{t('teacher.detail.notEnoughData')}</p>;

  const x = (i: number) => pad.l + (i / (timeline.length - 1)) * (w - pad.l - pad.r);
  const y = (v: number) => pad.t + (1 - v) * (h - pad.t - pad.b);
  const path = (key: LearnerStateKey) => timeline.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(p.levels[key]).toFixed(1)}`).join(' ');

  return (
    <div style={{ position: 'relative' }}>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={t('teacher.detail.stateHistory')} onMouseLeave={() => setHover(null)}>
        {[0, 0.4, 1].map((v) => (
          <g key={v}>
            <line x1={pad.l} x2={w - pad.r} y1={y(v)} y2={y(v)} stroke="var(--border)" strokeDasharray={v === 0.4 ? '4 4' : undefined} />
            <text x={pad.l - 8} y={y(v) + 4} fontSize={10.5} textAnchor="end" fill="var(--ink-3)">
              {Math.round(v * 100)}
            </text>
          </g>
        ))}
        <text x={w - pad.r} y={y(0.4) - 5} fontSize={10} textAnchor="end" fill="var(--ink-3)">
          {t('teacher.detail.threshold')}
        </text>
        {STATE_KEYS.map((k) => (
          <path key={k} d={path(k)} fill="none" stroke={STATE_META[k].color} strokeWidth={2.2} strokeLinecap="round" strokeLinejoin="round" />
        ))}
        {timeline.map((_, i) => (
          <rect key={i} x={x(i) - (w / timeline.length) / 2} y={0} width={w / timeline.length} height={h} fill="transparent" onMouseEnter={() => setHover(i)} />
        ))}
        {hover !== null && (
          <g pointerEvents="none">
            <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={h - pad.b} stroke="var(--ink-3)" strokeDasharray="3 3" />
            {STATE_KEYS.map((k) => (
              <circle key={k} cx={x(hover)} cy={y(timeline[hover].levels[k])} r={4} fill={STATE_META[k].color} stroke="var(--surface)" strokeWidth={2} />
            ))}
          </g>
        )}
        <text x={pad.l} y={h - 6} fontSize={10.5} fill="var(--ink-3)">
          {t('teacher.detail.task')} 1
        </text>
        <text x={w - pad.r} y={h - 6} fontSize={10.5} textAnchor="end" fill="var(--ink-3)">
          {t('teacher.detail.task')} {timeline.length}
        </text>
      </svg>
      <div className="row wrap small" style={{ gap: 14, marginTop: 6 }}>
        {STATE_KEYS.map((k) => (
          <span key={k} className="row" style={{ gap: 6 }}>
            <span style={{ width: 10, height: 10, borderRadius: 3, background: STATE_META[k].color }} />
            <span className="muted">{t(`states.${k}.label`)}</span>
            {hover !== null && <strong className="tabular">{Math.round(timeline[hover].levels[k] * 100)}</strong>}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Each task as a dot: response time (y) by order (x), colored by outcome. */
export function ResponseScatter({ timeline }: { timeline: TimelinePoint[] }) {
  const { t, seconds } = useI18n();
  const pts = timeline.filter((p) => p.responseMs != null);
  if (pts.length < 2) return <p className="muted small">{t('teacher.detail.notEnoughData')}</p>;
  const w = 560;
  const h = 170;
  const pad = { l: 40, r: 12, t: 10, b: 22 };
  const maxMs = Math.max(30_000, ...pts.map((p) => p.responseMs!));
  const x = (i: number) => pad.l + (i / Math.max(1, timeline.length - 1)) * (w - pad.l - pad.r);
  const y = (ms: number) => pad.t + (1 - Math.sqrt(ms / maxMs)) * (h - pad.t - pad.b);
  const grid = [5_000, 30_000, maxMs].filter((v, i, a) => a.indexOf(v) === i && v <= maxMs);

  return (
    <div>
      <svg viewBox={`0 0 ${w} ${h}`} width="100%" role="img" aria-label={t('teacher.detail.responseTimes')}>
        {grid.map((ms) => (
          <g key={ms}>
            <line x1={pad.l} x2={w - pad.r} y1={y(ms)} y2={y(ms)} stroke="var(--border)" />
            <text x={pad.l - 6} y={y(ms) + 4} fontSize={10.5} textAnchor="end" fill="var(--ink-3)">
              {Math.round(ms / 1000)}s
            </text>
          </g>
        ))}
        {timeline.map((p, i) =>
          p.responseMs == null ? (
            <g key={i} transform={`translate(${x(i)} ${h - pad.b - 4})`}>
              <title>{t('teacher.detail.skipped')}</title>
              <path d="M-4 -4 L4 4 M4 -4 L-4 4" stroke="var(--ink-3)" strokeWidth={1.8} strokeLinecap="round" />
            </g>
          ) : (
            <circle
              key={i}
              cx={x(i)}
              cy={y(p.responseMs)}
              r={5.5 + Math.min(p.hints, 3)}
              fill={p.firstTryCorrect ? 'var(--success)' : p.solved ? 'var(--sun)' : 'var(--danger)'}
              fillOpacity={0.85}
              stroke="var(--surface)"
              strokeWidth={1.5}
            >
              <title>{`${seconds(p.responseMs)} · ${t('teacher.detail.hintsN', { count: p.hints })}`}</title>
            </circle>
          ),
        )}
      </svg>
      <div className="row wrap small muted" style={{ gap: 14, marginTop: 4 }}>
        <Legend color="var(--success)" label={t('teacher.detail.legendFirstTry')} />
        <Legend color="var(--sun)" label={t('teacher.detail.legendLater')} />
        <Legend color="var(--danger)" label={t('teacher.detail.legendUnsolved')} />
        <span>{t('teacher.detail.legendSize')}</span>
      </div>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <span className="row" style={{ gap: 6 }}>
      <span style={{ width: 9, height: 9, borderRadius: '50%', background: color }} />
      {label}
    </span>
  );
}
