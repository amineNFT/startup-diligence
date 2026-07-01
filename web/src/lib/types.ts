export type Recommendation = 'PASS' | 'WATCH' | 'INVEST';

export type Dimension = 'risk' | 'market' | 'founder' | 'competition';

export interface Scores {
  risk: number;
  market: number;
  founder: number;
  competition: number;
}

export interface Report {
  index: number;
  company: string;
  website: string;
  recommendation: Recommendation;
  scores: Scores;
  summary: string;
  analyst: string;
  created_at: string;
}

export const DIMENSION_META: Record<
  Dimension,
  { label: string; hint: string }
> = {
  risk: { label: 'Investment risk', hint: 'higher = safer' },
  market: { label: 'Market opportunity', hint: 'higher = larger' },
  founder: { label: 'Founder credibility', hint: 'higher = stronger' },
  competition: { label: 'Competitive landscape', hint: 'higher = defensible' },
};

export const RECOMMENDATION_META: Record<
  Recommendation,
  { label: string; blurb: string; color: string; token: string }
> = {
  INVEST: {
    label: 'Invest',
    blurb: 'Evidence supports proceeding.',
    color: 'var(--invest)',
    token: 'invest',
  },
  WATCH: {
    label: 'Watch',
    blurb: 'Promising, revisit with more data.',
    color: 'var(--watch)',
    token: 'watch',
  },
  PASS: {
    label: 'Pass',
    blurb: 'Risk outweighs the opportunity.',
    color: 'var(--pass)',
    token: 'pass',
  },
};

// Normalize whatever shape genlayer-js returns from get_latest / get_all into a Report.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function toReport(raw: any): Report | null {
  if (!raw || typeof raw !== 'object') return null;
  const scores = raw.scores ?? {};
  const rec = String(raw.recommendation ?? '').toUpperCase();
  if (rec !== 'PASS' && rec !== 'WATCH' && rec !== 'INVEST') return null;
  return {
    index: Number(raw.index ?? 0),
    company: String(raw.company ?? ''),
    website: String(raw.website ?? ''),
    recommendation: rec as Recommendation,
    scores: {
      risk: Number(scores.risk ?? 0),
      market: Number(scores.market ?? 0),
      founder: Number(scores.founder ?? 0),
      competition: Number(scores.competition ?? 0),
    },
    summary: String(raw.summary ?? ''),
    analyst: String(raw.analyst ?? ''),
    created_at: String(raw.created_at ?? ''),
  };
}
