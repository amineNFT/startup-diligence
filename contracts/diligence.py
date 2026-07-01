# { "Depends": "py-genlayer:1jb45aa8ynh2a9c9xn3b7qqh8sm5q93hwfp7jqmwsfhh8jpz09h6" }

import json
from dataclasses import dataclass

from genlayer import *

# --- Error taxonomy (validators compare on the class, not the raw message) ---
ERROR_EXPECTED = "[EXPECTED]"    # deterministic business logic — exact match required
ERROR_EXTERNAL = "[EXTERNAL]"    # external 4xx (deterministic) — exact match required
ERROR_TRANSIENT = "[TRANSIENT]"  # network/5xx — agree if both transient
ERROR_LLM = "[LLM_ERROR]"        # LLM misbehavior — always disagree, force rotation

# Overall recommendation is the consensus-critical verdict field.
RECOMMENDATIONS = ("PASS", "WATCH", "INVEST")

# The four analyst dimensions, each scored on a 1..5 bucket.
DIMENSIONS = ("risk", "market", "founder", "competition")


@allow_storage
@dataclass
class Report:
    company: str
    website: str
    recommendation: str   # one of RECOMMENDATIONS — the agreement key
    risk: u256            # 1..5  (5 = lowest risk / safest)
    market: u256          # 1..5  (5 = largest opportunity)
    founder: u256         # 1..5  (5 = strongest founders)
    competition: u256     # 1..5  (5 = most defensible position)
    summary: str          # short prose, rides along; NOT the agreement key
    analyst: Address
    created_at: str


class StartupDiligence(gl.Contract):
    # --- storage (typed, persisted on-chain) ---
    owner: Address
    reports: DynArray[Report]

    def __init__(self) -> None:
        self.owner = gl.message.sender_address

    # ---------------------------------------------------------------
    # Reads — free, deterministic, no consensus, no gl.nondet.*
    # ---------------------------------------------------------------
    @gl.public.view
    def get_count(self) -> int:
        return len(self.reports)

    @gl.public.view
    def get_report(self, index: int) -> dict:
        if index < 0 or index >= len(self.reports):
            raise gl.vm.UserError(f"{ERROR_EXPECTED} report index out of range")
        return self._as_dict(index)

    @gl.public.view
    def get_latest(self) -> dict:
        if len(self.reports) == 0:
            return {}
        return self._as_dict(len(self.reports) - 1)

    @gl.public.view
    def get_all(self) -> list:
        return [self._as_dict(i) for i in range(len(self.reports))]

    def _as_dict(self, index: int) -> dict:
        r = self.reports[index]
        return {
            "index": index,
            "company": r.company,
            "website": r.website,
            "recommendation": r.recommendation,
            "scores": {
                "risk": int(r.risk),
                "market": int(r.market),
                "founder": int(r.founder),
                "competition": int(r.competition),
            },
            "summary": r.summary,
            "analyst": r.analyst.as_hex,
            "created_at": r.created_at,
        }

    # ---------------------------------------------------------------
    # Write — the consensus-critical due-diligence run
    # ---------------------------------------------------------------
    @gl.public.write
    def diligence(
        self,
        company: str,
        website: str,
        pitch_deck: str,
        financials: str,
    ) -> None:
        company = (company or "").strip()
        website = (website or "").strip()
        if not company:
            raise gl.vm.UserError(f"{ERROR_EXPECTED} company name is required")
        if not website:
            raise gl.vm.UserError(f"{ERROR_EXPECTED} website URL is required")

        verdict = self._adjudicate(website, pitch_deck or "", financials or "")

        self.reports.append(
            Report(
                company=company,
                website=website,
                recommendation=verdict["recommendation"],
                risk=u256(verdict["scores"]["risk"]),
                market=u256(verdict["scores"]["market"]),
                founder=u256(verdict["scores"]["founder"]),
                competition=u256(verdict["scores"]["competition"]),
                summary=verdict["summary"],
                analyst=gl.message.sender_address,
                created_at=_now(),
            )
        )

    # ---------------------------------------------------------------
    # Optimistic Democracy: leader proposes, validators independently re-run
    # ---------------------------------------------------------------
    def _adjudicate(self, website: str, pitch_deck: str, financials: str) -> dict:
        def leader_fn() -> dict:
            # 1. External evidence — validators re-fetch, so never trust a
            #    passed-in value blindly.
            try:
                page = gl.nondet.web.render(website, mode="text")
            except Exception:
                page = ""
            page = (str(page) or "")[:6000]

            # 2. LLM judgment — force a small, comparable, structured verdict.
            prompt = (
                "You are an investment analyst running due diligence on a startup. "
                "Weigh the evidence and produce a disciplined assessment.\n\n"
                f"COMPANY WEBSITE (rendered text):\n{page}\n\n"
                f"PITCH DECK (analyst-provided text):\n{pitch_deck[:6000]}\n\n"
                f"FINANCIALS (analyst-provided text):\n{financials[:4000]}\n\n"
                "Score each dimension from 1 (very weak) to 5 (very strong):\n"
                "- risk: 5 means low investment risk, 1 means high risk.\n"
                "- market: 5 means a large, growing opportunity.\n"
                "- founder: 5 means highly credible, capable founders.\n"
                "- competition: 5 means a strongly defensible position.\n"
                "Then choose recommendation: PASS (do not invest), "
                "WATCH (revisit later), or INVEST (proceed).\n\n"
                "Respond with ONLY compact JSON: "
                '{"risk":1-5,"market":1-5,"founder":1-5,"competition":1-5,'
                '"recommendation":"PASS|WATCH|INVEST","summary":"<one sentence>"}'
            )
            raw = gl.nondet.exec_prompt(prompt, response_format="json")
            return _normalize_verdict(raw)

        def validator_fn(leaders_res: gl.vm.Result) -> bool:
            if not isinstance(leaders_res, gl.vm.Return):
                return _handle_leader_error(leaders_res, leader_fn)

            leader = leaders_res.calldata
            mine = leader_fn()

            # The recommendation is the agreement key — must match exactly.
            if leader.get("recommendation") != mine.get("recommendation"):
                return False

            # Scores are noisier; agree if every dimension is within ±1 bucket.
            for dim in DIMENSIONS:
                if abs(int(leader["scores"][dim]) - int(mine["scores"][dim])) > 1:
                    return False

            return True

        return gl.vm.run_nondet_unsafe(leader_fn, validator_fn)


# -------------------------------------------------------------------
# Deterministic normalization — this is what makes consensus reproducible
# -------------------------------------------------------------------
def _now() -> str:
    # Block datetime lives on the raw message dict; it is identical for the
    # leader and every validator, so it stays consensus-safe.
    try:
        return str(gl.message.raw["datetime"])
    except Exception:
        return ""


def _clamp_score(raw) -> int:
    try:
        val = int(round(float(str(raw).strip())))
    except (ValueError, TypeError):
        val = 1
    return max(1, min(5, val))


def _normalize_verdict(raw) -> dict:
    if isinstance(raw, dict):
        obj = raw
    else:
        try:
            text = str(raw)
            obj = json.loads(text[text.find("{"): text.rfind("}") + 1])
        except Exception:
            raise gl.vm.UserError(f"{ERROR_LLM} unparseable verdict")

    if not isinstance(obj, dict):
        raise gl.vm.UserError(f"{ERROR_LLM} verdict is not an object")

    rec = str(obj.get("recommendation", "")).strip().upper()
    if rec not in RECOMMENDATIONS:
        raise gl.vm.UserError(f"{ERROR_LLM} invalid recommendation: {rec!r}")

    scores = {dim: _clamp_score(obj.get(dim)) for dim in DIMENSIONS}
    summary = str(obj.get("summary", ""))[:280]

    return {"recommendation": rec, "scores": scores, "summary": summary}


# -------------------------------------------------------------------
# Canonical validator-side error handler (agree on the error class)
# -------------------------------------------------------------------
def _handle_leader_error(leaders_res, leader_fn) -> bool:
    leader_msg = getattr(leaders_res, "message", "") or ""
    try:
        leader_fn()
        return False  # leader errored, validator succeeded — disagree
    except gl.vm.UserError as e:
        validator_msg = getattr(e, "message", "") or str(e)
        if validator_msg.startswith(ERROR_EXPECTED) or validator_msg.startswith(ERROR_EXTERNAL):
            return validator_msg == leader_msg
        if validator_msg.startswith(ERROR_TRANSIENT) and leader_msg.startswith(ERROR_TRANSIENT):
            return True
        return False
    except Exception:
        return False
