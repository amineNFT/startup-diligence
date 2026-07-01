import { ExternalLink } from 'lucide-react';
import { Report, RECOMMENDATION_META } from '@/lib/types';
import { ScoreGrid } from './ScoreMeter';
import { VerdictBadge } from './VerdictBadge';

function shortAddr(a: string) {
  if (!a?.startsWith('0x') || a.length < 12) return a || '—';
  return `${a.slice(0, 6)}…${a.slice(-4)}`;
}

export function ReportCard({
  report,
  highlight = false,
}: {
  report: Report;
  highlight?: boolean;
}) {
  const meta = RECOMMENDATION_META[report.recommendation];
  return (
    <article
      className="card overflow-hidden"
      style={
        highlight
          ? { borderColor: 'color-mix(in srgb, ' + meta.color + ' 45%, transparent)' }
          : undefined
      }
    >
      <div
        className="h-0.5 w-full"
        style={{ backgroundColor: meta.color, opacity: 0.7 }}
      />
      <div className="flex flex-col gap-6 p-6 md:p-8">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="min-w-0">
            <div className="eyebrow text-fg-faint">
              Dossier #{String(report.index + 1).padStart(3, '0')}
            </div>
            <h3 className="mt-1 truncate text-xl font-semibold text-fg">
              {report.company}
            </h3>
            {report.website ? (
              <a
                href={report.website}
                target="_blank"
                rel="noreferrer"
                className="mt-1 inline-flex items-center gap-1.5 text-sm text-fg-dim hover:text-amber"
              >
                <span className="truncate max-w-[16rem]">
                  {report.website.replace(/^https?:\/\//, '')}
                </span>
                <ExternalLink size={13} />
              </a>
            ) : null}
          </div>
          <VerdictBadge recommendation={report.recommendation} size="lg" />
        </header>

        {report.summary ? (
          <p className="border-l-2 pl-4 text-sm leading-relaxed text-fg-dim" style={{ borderColor: meta.color }}>
            {report.summary}
          </p>
        ) : null}

        <ScoreGrid scores={report.scores} />

        <footer className="flex items-center justify-between border-t border-line pt-4 text-xs text-fg-faint">
          <span className="mono">analyst {shortAddr(report.analyst)}</span>
          <span className="mono">{report.created_at?.slice(0, 16) || 'settled'}</span>
        </footer>
      </div>
    </article>
  );
}
