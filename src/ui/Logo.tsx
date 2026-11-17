export function Logo({ size = 30, withWord = true }: { size?: number; withWord?: boolean }) {
  return (
    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
      <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
        <rect width="64" height="64" rx="18" fill="var(--brand)" />
        <path d="M18 23h28M32 23v21" stroke="var(--on-brand)" strokeWidth="7" strokeLinecap="round" />
        <circle cx="46.5" cy="44" r="6.5" fill="var(--accent)" />
      </svg>
      {withWord && (
        <span className="display" style={{ fontSize: size * 0.7, lineHeight: 1 }}>
          Trust<span style={{ color: 'var(--brand)' }}>Edu</span>
        </span>
      )}
    </span>
  );
}
