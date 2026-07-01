import { FileText, Globe, LineChart } from 'lucide-react';
import { Report } from '@/lib/types';
import { ScoreGrid } from './ScoreMeter';
import { VerdictBadge } from './VerdictBadge';

const PREVIEW: Report = {
  index: 6,
  company: 'Northwind Robotics',
  website: 'https://northwind.example',
  recommendation: 'WATCH',
  scores: { risk: 3, market: 5, founder: 4, competition: 2 },
  summary:
    'Large logistics-automation TAM and a credible technical team, tempered by a crowded field and thin runway.',
  analyst: '0x91ab34cd56ef7890abcd1234ef567890abcd1234',
  created_at: '2026-06-30 14:02',
};

const INPUTS = [
  { icon: FileText, label: 'Pitch deck', meta: '24 slides' },
  { icon: LineChart, label: 'Financials', meta: 'ARR · burn · runway' },
  { icon: Globe, label: 'Website', meta: 'rendered by validators' },
];

export function HeroDashboard() {
  return (
    <div className="flex h-full w-full flex-col gap-4 overflow-hidden text-left">
      {/* top bar */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="scan-dot h-2 w-2 rounded-full" style={{ backgroundColor: 'var(--invest)' }} />
          <span className="eyebrow text-fg-dim">Consensus settled · 5 validators</span>
        </div>
        <VerdictBadge recommendation={PREVIEW.recommendation} size="sm" />
      </div>

      <div className="grid flex-1 grid-cols-1 gap-4 md:grid-cols-5">
        {/* left: evidence intake */}
        <div className="flex flex-col gap-3 md:col-span-2">
          <span className="eyebrow text-fg-faint">Evidence submitted</span>
          {INPUTS.map(({ icon: Icon, label, meta }) => (
            <div
              key={label}
              className="flex items-center gap-3 rounded-xl border border-line bg-ink-800/60 px-3 py-3"
            >
              <span className="flex h-8 w-8 items-center justify-center rounded-lg" style={{ backgroundColor: 'var(--amber-soft, rgba(230,178,74,.14))', color: 'var(--amber)' }}>
                <Icon size={16} />
              </span>
              <div className="min-w-0">
                <div className="truncate text-sm text-fg">{label}</div>
                <div className="mono truncate text-[0.68rem] text-fg-faint">{meta}</div>
              </div>
            </div>
          ))}
        </div>

        {/* right: verdict */}
        <div className="flex flex-col gap-4 rounded-xl border border-line bg-ink-800/40 p-4 md:col-span-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="eyebrow text-fg-faint">Subject</div>
              <div className="text-base font-semibold text-fg">{PREVIEW.company}</div>
            </div>
            <div className="mono text-[0.68rem] text-fg-faint">
              #{String(PREVIEW.index + 1).padStart(3, '0')}
            </div>
          </div>
          <ScoreGrid scores={PREVIEW.scores} />
          <p className="mt-auto border-t border-line pt-3 text-xs leading-relaxed text-fg-dim">
            {PREVIEW.summary}
          </p>
        </div>
      </div>
    </div>
  );
}
