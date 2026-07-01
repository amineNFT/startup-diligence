'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { FileText, Globe, LineChart, Loader2, ShieldCheck, Upload } from 'lucide-react';
import {
  CONTRACT_ADDRESS,
  HAS_CONTRACT,
  getWriteClient,
  readClient,
  requestAccount,
} from '@/lib/genlayer';
import { Report, toReport } from '@/lib/types';
import { ReportCard } from './ReportCard';

type Phase = 'idle' | 'signing' | 'consensus' | 'done' | 'error';

const PHASE_COPY: Record<Phase, string> = {
  idle: '',
  signing: 'Confirm the transaction in your wallet…',
  consensus: 'Validators are independently re-running the analysis…',
  done: 'Consensus reached.',
  error: '',
};

async function readAllReports(): Promise<Report[]> {
  const raw = (await readClient.readContract({
    address: CONTRACT_ADDRESS,
    functionName: 'get_all',
    args: [],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
  })) as any[];
  if (!Array.isArray(raw)) return [];
  return raw
    .map(toReport)
    .filter((r): r is Report => r !== null)
    .sort((a, b) => b.index - a.index);
}

async function readCount(): Promise<number> {
  const c = await readClient.readContract({
    address: CONTRACT_ADDRESS,
    functionName: 'get_count',
    args: [],
  });
  return Number(c ?? 0);
}

function FileField({
  id,
  icon: Icon,
  label,
  hint,
  placeholder,
  value,
  onChange,
}: {
  id: string;
  icon: typeof FileText;
  label: string;
  hint: string;
  placeholder: string;
  value: string;
  onChange: (v: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState<string | null>(null);

  const loadFile = (file?: File) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      onChange(String(reader.result ?? ''));
      setFileName(file.name);
    };
    reader.readAsText(file);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="flex items-center gap-2 text-sm text-fg">
          <Icon size={15} className="text-amber" />
          {label}
        </label>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="mono flex items-center gap-1.5 text-[0.68rem] text-fg-faint hover:text-amber"
        >
          <Upload size={12} />
          {fileName ? 'replace file' : 'load .txt / .md'}
        </button>
        <input
          ref={inputRef}
          type="file"
          accept=".txt,.md,.markdown,.csv,text/plain"
          className="hidden"
          onChange={(e) => loadFile(e.target.files?.[0])}
        />
      </div>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        rows={4}
        className="focus-amber w-full resize-y rounded-xl border border-line bg-ink-850 px-3.5 py-3 text-sm text-fg placeholder:text-fg-faint"
      />
      <span className="eyebrow text-fg-faint">{fileName ? `loaded · ${fileName}` : hint}</span>
    </div>
  );
}

export function DiligenceConsole() {
  const [company, setCompany] = useState('');
  const [website, setWebsite] = useState('');
  const [deck, setDeck] = useState('');
  const [financials, setFinancials] = useState('');

  const [phase, setPhase] = useState<Phase>('idle');
  const [error, setError] = useState<string | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [freshIndex, setFreshIndex] = useState<number | null>(null);
  const [loadingHistory, setLoadingHistory] = useState(true);

  const refresh = useCallback(async () => {
    try {
      const all = await readAllReports();
      setReports(all);
    } catch {
      /* contract may be empty or unreachable */
    } finally {
      setLoadingHistory(false);
    }
  }, []);

  useEffect(() => {
    if (!HAS_CONTRACT) {
      setLoadingHistory(false);
      return;
    }
    refresh();
  }, [refresh]);

  const busy = phase === 'signing' || phase === 'consensus';
  const canSubmit =
    HAS_CONTRACT && !busy && company.trim().length > 0 && website.trim().length > 0;

  const submit = async () => {
    setError(null);
    setFreshIndex(null);
    try {
      const before = await readCount();

      setPhase('signing');
      const account = await requestAccount();
      const client = getWriteClient(account);

      const txHash = await client.writeContract({
        address: CONTRACT_ADDRESS,
        functionName: 'diligence',
        args: [company.trim(), website.trim(), deck, financials],
        value: BigInt(0),
      });

      setPhase('consensus');

      // Best-effort receipt wait (never block on it — Bradbury can exceed the
      // client default and THROW). We surface the verdict by polling the read.
      try {
        await client.waitForTransactionReceipt({
          hash: txHash,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          status: 'ACCEPTED' as any,
          interval: 4000,
          retries: 75,
        });
      } catch {
        /* ignore — polling below is the source of truth */
      }

      // Poll get_count until a new dossier appears (up to ~6 min).
      let appeared = false;
      for (let i = 0; i < 90; i++) {
        await new Promise((r) => setTimeout(r, 4000));
        let now = before;
        try {
          now = await readCount();
        } catch {
          continue;
        }
        if (now > before) {
          appeared = true;
          break;
        }
      }

      const all = await readAllReports();
      setReports(all);
      if (appeared && all.length) {
        setFreshIndex(all[0].index);
        setPhase('done');
      } else {
        setPhase('done');
      }
    } catch (e) {
      setPhase('error');
      setError(e instanceof Error ? e.message : 'Submission failed. Please retry.');
    }
  };

  const freshReport =
    freshIndex !== null ? reports.find((r) => r.index === freshIndex) ?? null : null;

  return (
    <div className="flex flex-col gap-16">
      {/* ---- intake console ---- */}
      <div id="console" className="grid grid-cols-1 gap-8 lg:grid-cols-5">
        <div className="lg:col-span-2">
          <div className="eyebrow text-amber">01 — Submit</div>
          <h2 className="mt-3 text-2xl font-semibold text-fg md:text-3xl">
            Open a due-diligence dossier
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-fg-dim">
            Provide what you have on the startup. The leader validator renders the
            live website and reads your documents; every other validator re-runs the
            same analysis and must independently agree on the verdict before it is
            written on-chain.
          </p>
          <ul className="mt-6 flex flex-col gap-3 text-sm text-fg-dim">
            {[
              'Investment risk',
              'Market opportunity',
              'Founder credibility',
              'Competitive landscape',
            ].map((t) => (
              <li key={t} className="flex items-center gap-3">
                <ShieldCheck size={15} className="text-amber" />
                {t}
              </li>
            ))}
          </ul>
        </div>

        <div className="card p-6 md:p-8 lg:col-span-3">
          <div className="flex flex-col gap-5">
            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="company" className="text-sm text-fg">
                  Company name
                </label>
                <input
                  id="company"
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  placeholder="Northwind Robotics"
                  className="focus-amber w-full rounded-xl border border-line bg-ink-850 px-3.5 py-3 text-sm text-fg placeholder:text-fg-faint"
                />
              </div>
              <div className="flex flex-col gap-2">
                <label htmlFor="website" className="flex items-center gap-2 text-sm text-fg">
                  <Globe size={15} className="text-amber" />
                  Website URL
                </label>
                <input
                  id="website"
                  value={website}
                  onChange={(e) => setWebsite(e.target.value)}
                  placeholder="https://…"
                  className="focus-amber w-full rounded-xl border border-line bg-ink-850 px-3.5 py-3 text-sm text-fg placeholder:text-fg-faint"
                />
              </div>
            </div>

            <FileField
              id="deck"
              icon={FileText}
              label="Pitch deck"
              hint="paste the deck narrative, or load a text export"
              placeholder="Problem, product, traction, team, ask…"
              value={deck}
              onChange={setDeck}
            />
            <FileField
              id="financials"
              icon={LineChart}
              label="Financials"
              hint="paste key figures, or load a text / csv export"
              placeholder="ARR, MRR, burn, runway, cap table highlights…"
              value={financials}
              onChange={setFinancials}
            />

            <button
              type="button"
              onClick={submit}
              disabled={!canSubmit}
              className="group relative mt-1 flex items-center justify-center gap-2 rounded-xl px-5 py-3.5 text-sm font-semibold transition disabled:cursor-not-allowed disabled:opacity-40"
              style={{ backgroundColor: 'var(--amber)', color: '#1a1204' }}
            >
              {busy ? <Loader2 size={16} className="animate-spin" /> : <ShieldCheck size={16} />}
              {phase === 'signing'
                ? 'Awaiting signature…'
                : phase === 'consensus'
                  ? 'Running consensus…'
                  : 'Run due diligence'}
            </button>

            {!HAS_CONTRACT && (
              <p className="mono text-[0.72rem] leading-relaxed text-watch">
                No contract configured. Set NEXT_PUBLIC_CONTRACT_ADDRESS in the
                environment, then redeploy.
              </p>
            )}
            {error && (
              <p className="mono text-[0.72rem] leading-relaxed text-pass">{error}</p>
            )}
          </div>
        </div>
      </div>

      {/* ---- pending consensus / verdict reveal ---- */}
      {(busy || phase === 'done') && (
        <div className="flex flex-col gap-6">
          <div className="eyebrow text-amber">02 — Verdict</div>
          {busy ? (
            <PendingConsensus label={PHASE_COPY[phase]} />
          ) : freshReport ? (
            <div className="flex flex-col gap-3">
              <span className="mono text-xs text-invest">
                ✓ {PHASE_COPY.done} Written on-chain.
              </span>
              <ReportCard report={freshReport} highlight />
            </div>
          ) : (
            <p className="text-sm text-fg-dim">
              The transaction was submitted. The dossier will appear below once
              validators finalize the verdict — refresh in a moment.
            </p>
          )}
        </div>
      )}

      {/* ---- history ---- */}
      <div className="flex flex-col gap-6">
        <div className="flex items-end justify-between">
          <div>
            <div className="eyebrow text-amber">03 — Ledger</div>
            <h2 className="mt-2 text-xl font-semibold text-fg">
              Settled dossiers
            </h2>
          </div>
          <span className="mono text-xs text-fg-faint">
            {reports.length} on-chain
          </span>
        </div>

        {loadingHistory ? (
          <div className="flex items-center gap-2 text-sm text-fg-dim">
            <Loader2 size={15} className="animate-spin" /> loading ledger…
          </div>
        ) : reports.length === 0 ? (
          <div className="card p-8 text-center text-sm text-fg-dim">
            No dossiers yet. Be the first to open one above.
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            {reports.map((r) => (
              <ReportCard key={r.index} report={r} highlight={r.index === freshIndex} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function PendingConsensus({ label }: { label: string }) {
  return (
    <div className="card relative overflow-hidden p-8">
      <div className="grid-veil pointer-events-none absolute inset-0 opacity-40" />
      <div className="relative flex flex-col items-center gap-5 py-6 text-center">
        <div className="flex items-center gap-2">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className="scan-dot h-2.5 w-2.5 rounded-full"
              style={{
                backgroundColor: 'var(--amber)',
                animationDelay: `${i * 0.18}s`,
              }}
            />
          ))}
        </div>
        <p className="max-w-md text-sm leading-relaxed text-fg-dim">{label}</p>
        <p className="mono text-[0.68rem] text-fg-faint">
          consensus can take a minute — keep this tab open
        </p>
      </div>
    </div>
  );
}
