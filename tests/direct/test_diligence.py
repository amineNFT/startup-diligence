import json

CONTRACT = "contracts/diligence.py"

WEBSITE = "https://example-startup.com"
WEB_MOCK = r".*example-startup\.com.*"
LLM_MOCK = r".*investment analyst.*"


def _mock_web(direct_vm, body="Acme builds AI tooling for logistics."):
    direct_vm.mock_web(WEB_MOCK, {"status": 200, "body": body})


def _mock_llm(direct_vm, verdict: dict):
    direct_vm.mock_llm(LLM_MOCK, json.dumps(verdict))


def test_diligence_stores_normalized_report(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice

    _mock_web(direct_vm)
    _mock_llm(
        direct_vm,
        {
            "risk": 4,
            "market": 5,
            "founder": 4,
            "competition": 3,
            "recommendation": "invest",  # lower-case on purpose -> normalized
            "summary": "Strong team in a large market.",
        },
    )

    assert contract.get_count() == 0
    contract.diligence("Acme", WEBSITE, "deck text", "financials text")

    assert contract.get_count() == 1
    latest = contract.get_latest()
    assert latest["company"] == "Acme"
    assert latest["recommendation"] == "INVEST"
    assert latest["scores"] == {"risk": 4, "market": 5, "founder": 4, "competition": 3}
    assert latest["summary"] == "Strong team in a large market."


def test_scores_are_clamped_into_1_to_5(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice

    _mock_web(direct_vm)
    _mock_llm(
        direct_vm,
        {
            "risk": 9,      # too high -> 5
            "market": 0,    # too low  -> 1
            "founder": 3,
            "competition": -2,  # too low -> 1
            "recommendation": "WATCH",
            "summary": "Mixed signals.",
        },
    )

    contract.diligence("Beta", WEBSITE, "deck", "fin")
    scores = contract.get_latest()["scores"]
    assert scores == {"risk": 5, "market": 1, "founder": 3, "competition": 1}


def test_invalid_recommendation_is_rejected(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice

    _mock_web(direct_vm)
    _mock_llm(
        direct_vm,
        {"risk": 3, "market": 3, "founder": 3, "competition": 3, "recommendation": "MAYBE"},
    )

    with direct_vm.expect_revert():
        contract.diligence("Gamma", WEBSITE, "deck", "fin")
    assert contract.get_count() == 0


def test_requires_company_and_website(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice

    with direct_vm.expect_revert():
        contract.diligence("", WEBSITE, "deck", "fin")

    with direct_vm.expect_revert():
        contract.diligence("NoSite", "", "deck", "fin")


def test_get_report_out_of_range_reverts(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice
    with direct_vm.expect_revert():
        contract.get_report(0)


def test_history_accumulates(direct_vm, direct_deploy, direct_alice):
    contract = direct_deploy(CONTRACT)
    direct_vm.sender = direct_alice

    _mock_web(direct_vm)
    _mock_llm(
        direct_vm,
        {"risk": 2, "market": 2, "founder": 2, "competition": 2, "recommendation": "PASS"},
    )
    contract.diligence("One", WEBSITE, "d", "f")
    contract.diligence("Two", WEBSITE, "d", "f")

    assert contract.get_count() == 2
    all_reports = contract.get_all()
    assert [r["company"] for r in all_reports] == ["One", "Two"]
    assert all(r["recommendation"] == "PASS" for r in all_reports)
