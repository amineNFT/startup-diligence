import { ArrowDown, ScanLine } from 'lucide-react';
import { ContainerScroll } from '@/components/ContainerScroll';
import { HeroDashboard } from '@/components/HeroDashboard';
import { DiligenceConsole } from '@/components/DiligenceConsole';

const NETWORK = process.env.NEXT_PUBLIC_GENLAYER_NETWORK ?? 'testnetBradbury';

function HeroTitle() {
  return (
    <div className="px-4">
      <div className="mx-auto mb-6 inline-flex items-center gap-2 rounded-full border border-line bg-ink-800/60 px-4 py-1.5">
        <ScanLine size={14} className="text-amber" />
        <span className="eyebrow text-fg-dim">Optimistic-democracy underwriting</span>
      </div>
      <h1 className="text-4xl font-bold leading-[1.05] tracking-tight text-fg md:text-6xl">
        Diligence a startup
        <br />
        <span style={{ color: 'var(--amber)' }}>without taking anyone&apos;s word for it.</span>
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-base leading-relaxed text-fg-dim md:text-lg">
        Upload the pitch deck, financials, and website. A network of independent
        validators each re-runs the analysis and must agree before an investment
        verdict is written on-chain — no single model, no single opinion.
      </p>
    </div>
  );
}

export default function Home() {
  return (
    <main className="relative min-h-screen">
      {/* nav */}
      <nav className="sticky top-0 z-40 border-b border-line bg-ink-900/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
          <div className="flex items-center gap-2.5">
            <span
              className="flex h-8 w-8 items-center justify-center rounded-lg font-bold"
              style={{ backgroundColor: 'var(--amber)', color: '#1a1204' }}
            >
              D
            </span>
            <span className="font-semibold tracking-tight text-fg">
              Diligence<span className="text-amber">Room</span>
            </span>
          </div>
          <div className="flex items-center gap-4">
            <span className="mono hidden text-xs text-fg-faint sm:inline">
              {NETWORK}
            </span>
            <a
              href="#console"
              className="rounded-lg border border-line px-4 py-2 text-sm text-fg transition hover:border-line-strong hover:text-amber"
            >
              Open a dossier
            </a>
          </div>
        </div>
      </nav>

      {/* hero — scroll-reveal card (animation layer unmodified) */}
      <section className="relative">
        <div className="grid-veil pointer-events-none absolute inset-x-0 top-0 h-[40rem]" />
        <ContainerScroll titleComponent={<HeroTitle />}>
          <div className="h-full w-full bg-ink-900 p-4 md:p-2">
            <HeroDashboard />
          </div>
        </ContainerScroll>
      </section>

      {/* how it works */}
      <section className="mx-auto max-w-6xl px-6">
        <div className="grid grid-cols-1 gap-px overflow-hidden rounded-2xl border border-line bg-line md:grid-cols-3">
          {[
            {
              step: 'Submit evidence',
              body: 'Company, website, pitch deck, and financials go in as a single dossier request.',
            },
            {
              step: 'Validators re-run',
              body: 'The leader renders the site and scores four dimensions; validators independently reproduce the verdict.',
            },
            {
              step: 'Verdict on-chain',
              body: 'Only an agreed recommendation and scores are written — tamper-resistant and auditable.',
            },
          ].map(({ step, body }, i) => (
            <div key={step} className="bg-ink-850 p-6 md:p-8">
              <div className="mono text-2xl text-amber">
                {String(i + 1).padStart(2, '0')}
              </div>
              <h3 className="mt-3 text-base font-semibold text-fg">{step}</h3>
              <p className="mt-2 text-sm leading-relaxed text-fg-dim">{body}</p>
            </div>
          ))}
        </div>

        <div className="mt-6 flex items-center justify-center gap-2 text-fg-faint">
          <ArrowDown size={14} className="animate-bounce" />
          <span className="eyebrow">Run one below</span>
        </div>
      </section>

      {/* the working app */}
      <section className="mx-auto mt-16 max-w-6xl px-6 pb-28">
        <DiligenceConsole />
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-xs text-fg-faint sm:flex-row">
          <span className="mono">consensus-verified underwriting</span>
          <span className="mono">running on {NETWORK}</span>
        </div>
      </footer>
    </main>
  );
}
