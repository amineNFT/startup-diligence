import { Dimension, DIMENSION_META, Scores } from '@/lib/types';

const ORDER: Dimension[] = ['risk', 'market', 'founder', 'competition'];

function meterColor(value: number): string {
  if (value >= 4) return 'var(--invest)';
  if (value === 3) return 'var(--watch)';
  return 'var(--pass)';
}

export function ScoreMeter({
  dimension,
  value,
}: {
  dimension: Dimension;
  value: number;
}) {
  const meta = DIMENSION_META[dimension];
  const clamped = Math.max(0, Math.min(5, value));
  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-baseline justify-between">
        <span className="text-sm text-fg">{meta.label}</span>
        <span className="mono text-sm text-fg-dim">
          <span style={{ color: meterColor(clamped) }}>{clamped}</span>
          <span className="text-fg-faint">/5</span>
        </span>
      </div>
      <div className="flex gap-1.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((step) => (
          <span
            key={step}
            className="h-1.5 flex-1 rounded-full transition-colors"
            style={{
              backgroundColor:
                step <= clamped ? meterColor(clamped) : 'var(--ink-600)',
            }}
          />
        ))}
      </div>
      <span className="eyebrow text-fg-faint">{meta.hint}</span>
    </div>
  );
}

export function ScoreGrid({ scores }: { scores: Scores }) {
  return (
    <div className="grid grid-cols-1 gap-x-8 gap-y-6 sm:grid-cols-2">
      {ORDER.map((dim) => (
        <ScoreMeter key={dim} dimension={dim} value={scores[dim]} />
      ))}
    </div>
  );
}
