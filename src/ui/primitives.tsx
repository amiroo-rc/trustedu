import { forwardRef, useEffect, useRef, type ButtonHTMLAttributes, type CSSProperties, type ReactNode } from 'react';
import { Link, type LinkProps } from 'react-router-dom';
import { Icon, type IconName } from './Icon';

export function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

/* ---------------------------------- Button ---------------------------------- */

type Variant = 'primary' | 'accent' | 'soft' | 'ghost' | 'default';
type Size = 'sm' | 'md' | 'lg';

interface ButtonStyleProps {
  variant?: Variant;
  size?: Size;
  block?: boolean;
  icon?: IconName;
  iconRight?: IconName;
  iconOnly?: boolean;
}

function buttonClass({ variant = 'default', size = 'md', block, iconOnly }: ButtonStyleProps, extra?: string) {
  return cx(
    'btn',
    variant !== 'default' && `btn--${variant}`,
    size !== 'md' && `btn--${size}`,
    block && 'btn--block',
    iconOnly && 'btn--icon',
    extra,
  );
}

const iconSize = (size: Size = 'md') => (size === 'sm' ? 16 : size === 'lg' ? 20 : 18);

export const Button = forwardRef<HTMLButtonElement, ButtonHTMLAttributes<HTMLButtonElement> & ButtonStyleProps>(
  function Button({ variant, size, block, icon, iconRight, iconOnly, className, children, type = 'button', ...rest }, ref) {
    return (
      <button ref={ref} type={type} className={buttonClass({ variant, size, block, iconOnly }, className)} {...rest}>
        {icon && <Icon name={icon} size={iconSize(size)} />}
        {children}
        {iconRight && <Icon name={iconRight} size={iconSize(size)} />}
      </button>
    );
  },
);

export function ButtonLink({
  variant,
  size,
  block,
  icon,
  iconRight,
  iconOnly,
  className,
  children,
  ...rest
}: LinkProps & ButtonStyleProps) {
  return (
    <Link className={buttonClass({ variant, size, block, iconOnly }, className)} {...rest}>
      {icon && <Icon name={icon} size={iconSize(size)} />}
      {children}
      {iconRight && <Icon name={iconRight} size={iconSize(size)} />}
    </Link>
  );
}

/* ---------------------------------- Badge ---------------------------------- */

export type BadgeTone = 'neutral' | 'brand' | 'accent' | 'sun' | 'gap' | 'anxiety' | 'careless' | 'ok';

export function Badge({
  tone = 'neutral',
  dot,
  icon,
  children,
  className,
  title,
}: {
  tone?: BadgeTone;
  dot?: boolean;
  icon?: IconName;
  children: ReactNode;
  className?: string;
  title?: string;
}) {
  return (
    <span className={cx('badge', tone !== 'neutral' && `badge--${tone}`, className)} title={title}>
      {dot && <span className="badge__dot" aria-hidden />}
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

/* ---------------------------------- Avatar ---------------------------------- */

export function Avatar({ name, hue, size = 40, live }: { name: string; hue: number; size?: number; live?: boolean }) {
  const initials = name
    .split(/\s+/)
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();
  return (
    <span className="avatar" style={{ ['--size' as string]: `${size}px`, ['--hue' as string]: hue } as CSSProperties} aria-hidden>
      {initials}
      {live && <span className="avatar__live" />}
    </span>
  );
}

/* --------------------------------- Progress --------------------------------- */

export function ProgressBar({
  value,
  color,
  height = 8,
  label,
}: {
  value: number;
  color?: string;
  height?: number;
  label?: string;
}) {
  const pct = Math.round(Math.min(1, Math.max(0, value)) * 100);
  return (
    <div
      className="progress"
      style={{ height, ['--progress-color' as string]: color } as CSSProperties}
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={pct}
      aria-label={label}
    >
      <div className="progress__bar" style={{ width: `${pct}%` }} />
    </div>
  );
}

export function Ring({
  value,
  size = 56,
  stroke = 6,
  color = 'var(--brand)',
  children,
  label,
}: {
  value: number;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
  label?: string;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const v = Math.min(1, Math.max(0, value));
  return (
    <div style={{ position: 'relative', width: size, height: size, flex: 'none' }} role="img" aria-label={label}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ transform: 'rotate(-90deg)' }}>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--surface-sunken)" strokeWidth={stroke} />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          strokeDashoffset={c * (1 - v)}
          style={{ transition: 'stroke-dashoffset 600ms var(--ease)' }}
        />
      </svg>
      {children && (
        <div style={{ position: 'absolute', inset: 0, display: 'grid', placeItems: 'center', fontWeight: 700, fontSize: size * 0.26 }}>
          {children}
        </div>
      )}
    </div>
  );
}

/* --------------------------------- Segmented --------------------------------- */

export function Segmented<T extends string>({
  value,
  options,
  onChange,
  label,
}: {
  value: T;
  options: Array<{ value: T; label: ReactNode; title?: string }>;
  onChange: (v: T) => void;
  label: string;
}) {
  return (
    <div className="segmented" role="group" aria-label={label}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          className="segmented__item"
          aria-pressed={o.value === value}
          title={o.title}
          onClick={() => onChange(o.value)}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/* ---------------------------------- Dialog ---------------------------------- */

/** Native <dialog>: focus trapping, Esc and top-layer for free, accessible by default. */
export function Dialog({
  open,
  onClose,
  title,
  icon,
  children,
  width,
}: {
  open: boolean;
  onClose: () => void;
  title: ReactNode;
  icon?: ReactNode;
  children: ReactNode;
  width?: number;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  return (
    <dialog
      ref={ref}
      className="dialog"
      style={width ? { maxWidth: `min(${width}px, calc(100vw - 24px))` } : undefined}
      onClose={onClose}
      onClick={(e) => {
        if (e.target === ref.current) onClose();
      }}
    >
      {open && (
        <div className="dialog__panel">
          <div className="dialog__head">
            {icon}
            <h2 style={{ fontSize: 18, flex: 1 }}>{title}</h2>
            <Button variant="ghost" iconOnly size="sm" icon="x" aria-label="Close" onClick={onClose} />
          </div>
          <div className="dialog__body">{children}</div>
        </div>
      )}
    </dialog>
  );
}
