# Startup Due Diligence

A consensus-verified underwriting workspace. An investor submits a startup's
**pitch deck**, **financials**, and **website**; a GenLayer intelligent contract
runs the assessment under **Optimistic Democracy** — a leader validator renders
the live site and scores the startup, and every other validator independently
re-runs the same analysis. The verdict is only written on-chain once validators
**agree**.

The contract produces, for each startup:

- **Investment risk** (1–5, higher = safer)
- **Market opportunity** (1–5, higher = larger)
- **Founder credibility** (1–5, higher = stronger)
- **Competitive landscape** (1–5, higher = defensible)
- an overall **recommendation** — `PASS`, `WATCH`, or `INVEST`

The **recommendation** is the consensus-critical field: validators must reproduce
it exactly, while the four scores must agree within ±1 bucket. LLM output is
defensively normalized so consensus is reproducible.

## Structure

```
contracts/diligence.py     intelligent contract (Optimistic Democracy)
scripts/deploy.mjs         deploy to the Bradbury testnet
scripts/receipt.mjs        recover a contract address from a pending deploy tx
tests/direct/              in-memory (direct-mode) contract tests
web/                       Next.js frontend (Vercel root directory)
```

## Contract

The consensus-critical verdict lives in `diligence()`:

1. The leader renders the startup website and reads the submitted documents.
2. An LLM scores the four dimensions and picks a recommendation, forced into
   compact JSON.
3. The output is normalized (scores clamped to 1–5, recommendation validated).
4. `run_nondet_unsafe` runs validators, which re-run the analysis and agree only
   when the recommendation matches exactly and every score is within ±1.

Reads (`get_count`, `get_report`, `get_latest`, `get_all`) are deterministic and
free.

### Test & lint

```bash
pip install genvm-linter genlayer-test
genvm-lint check contracts/diligence.py
npm test                     # pytest -q  → direct-mode tests
```

## Deploy the contract (Bradbury testnet)

```bash
cp .env.example .env         # set DEPLOYER_PRIVATE_KEY (funded on Bradbury)
npm install
npm run deploy               # prints the deployed contract address
```

Fund the deployer address on the Bradbury faucet first. If the deploy call times
out client-side, the transaction is still on-chain — recover the address with:

```bash
npm run receipt 0x<txHash>
```

## Frontend

```bash
cd web
npm install
# web/.env.local:
#   NEXT_PUBLIC_CONTRACT_ADDRESS=0x<deployed address>
#   NEXT_PUBLIC_GENLAYER_NETWORK=testnetBradbury
npm run dev
```

Connect a wallet, open a dossier, and watch the pending-consensus state resolve
into an on-chain verdict.

## Deploy the frontend (Vercel)

1. Push to GitHub and import the repo in Vercel.
2. **Root Directory = `web/`**, Framework Preset = **Next.js**.
3. Set env vars (build-time): `NEXT_PUBLIC_CONTRACT_ADDRESS`,
   `NEXT_PUBLIC_GENLAYER_NETWORK=testnetBradbury`.
4. Deploy.
