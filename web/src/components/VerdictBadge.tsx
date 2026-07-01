import { Recommendation, RECOMMENDATION_META } from '@/lib/types';

export function VerdictBadge({
  recommendation,
  size = 'md',
}: {
  recommendation: Recommendation;
  size?: 'sm' | 'md' | 'lg';
}) {
  const meta = RECOMMENDATION_META[recommendation];
  const pad =
    size === 'lg'
      ? 'px-4 py-2 text-sm'
      : size === 'sm'
        ? 'px-2.5 py-1 text-[0.65rem]'
        : 'px-3 py-1.5 text-xs';
  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border font-mono uppercase tracking-widest ${pad}`}
      style={{
        color: meta.color,
        borderColor: meta.color,
        backgroundColor: 'color-mix(in srgb, ' + meta.color + ' 12%, transparent)',
      }}
    >
      <span
        className="h-1.5 w-1.5 rounded-full"
        style={{ backgroundColor: meta.color }}
      />
      {meta.label}
    </span>
  );
}
