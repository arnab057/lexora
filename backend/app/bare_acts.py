"""Local Indian Bare-Act reference index for grounded legal_clues retrieval.

Provides fast, offline keyword retrieval over core Indian statutes so local LLM
legal clues are grounded in verified statutory names and sections rather than
unverified parametric memory.
"""
from __future__ import annotations

import re
from typing import Any

BARE_ACT_ENTRIES: list[dict[str, Any]] = [
    {
        "area_of_law": "Lease, Tenancy & Lockout",
        "act": "Transfer of Property Act, 1882 & State Rent Control / Model Tenancy Principles",
        "provisions": "Transfer of Property Act, 1882 (Sec. 105, 106, 108, 111); Specific Relief Act, 1963 (Sec. 6)",
        "keywords": {"lease", "rent", "landlord", "tenant", "shop", "premises", "lock", "locked", "lockout", "evict", "eviction", "tenancy", "notice", "commercial"},
        "clue": "Check lease term, notice-to-quit requirements under Sec. 106 TPA (or applicable State Rent Act), and whether summary recovery of possession under Sec. 6 Specific Relief Act applies for forcible dispossession.",
        "verification_note": "Verify registered/unregistered lease deed, rent receipts, and applicable State Rent Control legislation.",
    },
    {
        "area_of_law": "Property & Boundary Dispute",
        "act": "Specific Relief Act, 1963 & Transfer of Property Act, 1882",
        "provisions": "Specific Relief Act, 1963 (Sec. 5, 6, 34, 38); Transfer of Property Act, 1882 (Sec. 54)",
        "keywords": {"property", "plot", "land", "boundary", "survey", "sale", "deed", "encroachment", "possession", "title", "access", "easement", "injunction"},
        "clue": "Assess whether suit is for declaration of title, recovery of possession (Sec. 5/6), or perpetual/mandatory injunction (Sec. 38) with interim relief under Order XXXIX Rules 1–2 CPC.",
        "verification_note": "Verify registered sale deed schedule, survey sketch, encumbrance certificate, and possession history.",
    },
    {
        "area_of_law": "Civil Jurisdiction & Injunction",
        "act": "Code of Civil Procedure, 1908 (CPC)",
        "provisions": "CPC (Sec. 9, 16, 20; Order XXXIX Rules 1 & 2)",
        "keywords": {"civil", "suit", "court", "jurisdiction", "injunction", "stay", "notice", "dispute", "damages", "recovery"},
        "clue": "Confirm territorial jurisdiction (Sec. 16 for immovable property; Sec. 20 for residence/cause of action) and pecuniary jurisdiction before filing, plus urgency for ex-parte ad-interim injunction.",
        "verification_note": "Verify valuation of suit property/claim and exact location of immovable property or defendant.",
    },
    {
        "area_of_law": "Limitation Period",
        "act": "Limitation Act, 1963",
        "provisions": "Limitation Act, 1963 (Art. 55, 64, 65, 113; Sec. 5)",
        "keywords": {"date", "year", "month", "limitation", "delay", "time", "2024", "2025", "2026", "dispossession", "breach", "contract", "salary"},
        "clue": "Compute limitation from the exact date of breach/dispossession (e.g., 3 years for contract/arrears; 12 years for title-based possession under Art. 65; 6 months for Sec. 6 Specific Relief Act).",
        "verification_note": "Confirm exact date cause of action arose and any written acknowledgments under Sec. 18.",
    },
    {
        "area_of_law": "Contract & Commercial Breach",
        "act": "Indian Contract Act, 1872",
        "provisions": "Indian Contract Act, 1872 (Sec. 10, 37, 73, 74)",
        "keywords": {"contract", "agreement", "breach", "payment", "invoice", "commercial", "business", "vendor", "client", "refund", "deposit", "arbitration"},
        "clue": "Check for arbitration/jurisdiction clauses in the signed agreement, liquidated damages (Sec. 74) vs. unliquidated compensation (Sec. 73), and pre-suit legal notice.",
        "verification_note": "Inspect signed agreement, stamp duty sufficiency, and written default correspondence.",
    },
    {
        "area_of_law": "Labour & Employment",
        "act": "Code on Wages, 2019 / Payment of Wages Act, 1936 & Industrial Disputes Act, 1947",
        "provisions": "Payment of Wages Act, 1936 / Code on Wages, 2019; Industrial Disputes Act, 1947 (Sec. 2(s), 25F); Indian Contract Act, 1872",
        "keywords": {"salary", "wages", "employment", "employee", "employer", "termination", "separation", "resignation", "hr", "pf", "gratuity", "payslip", "workman"},
        "clue": "Determine whether the employee qualifies as a 'workman' (Sec. 2(s) ID Act) for Labour Court jurisdiction or must pursue a civil recovery suit for contractual dues.",
        "verification_note": "Verify appointment letter, role/supervisory duties, salary slips, and termination/separation notice.",
    },
    {
        "area_of_law": "Cheque Dishonour & Debt Recovery",
        "act": "Negotiable Instruments Act, 1881",
        "provisions": "Negotiable Instruments Act, 1881 (Sec. 138, 141, 142)",
        "keywords": {"cheque", "bounce", "dishonour", "bank", "loan", "debt", "memo", "return", "ni"},
        "clue": "Verify strict statutory timelines: cheque presentation within validity, demand notice within 30 days of bank return memo, 15-day cure period, and complaint within 30 days thereafter.",
        "verification_note": "Check original cheque, bank return memo date, and RPAD/speed-post proof of statutory notice.",
    },
    {
        "area_of_law": "Criminal Procedure & Evidence (New Criminal Laws)",
        "act": "BNS, 2023 / BNSS, 2023 / BSA, 2023",
        "provisions": "Bharatiya Nyaya Sanhita, 2023 (BNS); Bharatiya Nagarik Suraksha Sanhita, 2023 (BNSS Sec. 173, 175); Bharatiya Sakshya Adhiniyam, 2023 (BSA Sec. 63)",
        "keywords": {"police", "fir", "complaint", "criminal", "fraud", "cheating", "threat", "assault", "trespass", "cctv", "whatsapp", "recording", "electronic"},
        "clue": "For offences on or after 1 July 2024, apply BNS/BNSS/BSA; ensure electronic evidence (WhatsApp, CCTV, audio) has a Sec. 63 BSA certificate.",
        "verification_note": "Verify date of alleged incident (IPC/CrPC vs BNS/BNSS applicability) and preserve original digital media.",
    },
    {
        "area_of_law": "Consumer Protection",
        "act": "Consumer Protection Act, 2019",
        "provisions": "Consumer Protection Act, 2019 (Sec. 2(7), 2(11), 34, 35)",
        "keywords": {"consumer", "deficiency", "service", "defect", "builder", "insurance", "warranty", "refund", "product"},
        "clue": "Evaluate whether the client is a 'consumer' (excluding purely commercial resale) and check District/State/National Commission pecuniary limits based on consideration paid.",
        "verification_note": "Verify payment receipts, service agreement, and 2-year limitation under Sec. 69.",
    },
]


def retrieve_relevant_acts(text: str, limit: int = 3) -> list[dict[str, Any]]:
    """Return top matching Bare-Act entries for a consultation transcript/summary."""
    tokens = set(re.findall(r"[a-z0-9]+", (text or "").lower()))
    scored: list[tuple[int, dict[str, Any]]] = []
    for entry in BARE_ACT_ENTRIES:
        overlap = len(tokens & entry["keywords"])
        if overlap > 0:
            scored.append((overlap, entry))
    scored.sort(key=lambda pair: pair[0], reverse=True)
    return [entry for _, entry in scored[:limit]]
