# Launch readiness checklist (Mustard Seed Solutions)

Operational steps to run the studio legally and get paid **before** the first signed SMB build contract. Numbers, payment policy, and care pricing match [`business-plan.md`](./business-plan.md), [`year-one-revenue-model.md`](./year-one-revenue-model.md), [`client-procedures.md`](./client-procedures.md), and [`templates/contract-outline.md`](./templates/contract-outline.md).

**Execution order:** Complete **Steps 1 → 7** in sequence where dependencies apply (LLC → EIN → banking/Stripe → first contract).

---

## Already done

| Item | Status |
| --- | --- |
| **Domain & Microsoft 365 email** (GoDaddy) | Done — **$58.47/year** Year 1 per [`year-one-revenue-model.md`](./year-one-revenue-model.md) ($45.99 domain + $11.88 email + $0.60 tax) |
| **Live marketing site** (Cloudflare **Free** plan) | Done — studio on Free tier; client sites in **client-owned** Cloudflare accounts |
| **Pricing, care plans, handouts, templates** on `main` | Done — packages, ACH policy, proposals, contract outline, client emails merged |
| **Business bank designation** | Done — Drake designated **Morgan Stanley AAA account ending `7442`** as the business account (**Dec 23, 2026**) |

- [x] Domain + `drake@mustard-seed-solutions.com` (GoDaddy)
- [x] Public site live (Cloudflare Free)
- [x] Internal docs & client templates aligned with business plan
- [x] Morgan Stanley AAA `····7442` flagged for business use (title LLC **after** Steps 1–2)

---

## Step 1 — Form the Arkansas LLC (Form LL-01)

| Detail | Value |
| --- | --- |
| Form | **Certificate of Organization — Domestic LLC** (`Form LL-01`) |
| File online | [Arkansas SOS Business & Commercial Services](https://www.sos.arkansas.gov/business-commercial-services-bcs/) |
| Filing fee (online) | **$45** |
| Filing fee (paper) | **$50** |
| Franchise tax registration | **$0** (filed with LL-01) |
| Planned legal name | **Mustard Seed Solutions LLC** |

### Checklist

- [ ] Search name availability (**Mustard Seed Solutions LLC**) on SOS site
- [ ] Choose **registered agent**: Drake with an **Arkansas street address**, or a **commercial registered agent**
- [ ] File **Form LL-01** online (**$45**) + franchise tax registration (**$0**)
- [ ] Save **approved Articles / Certificate of Organization** (PDF) for banking & EIN
- [ ] Draft **single-member Operating Agreement** (internal only — **not** filed with state; keep with LLC records for banking & liability protection)
- [ ] Calendar **Annual LLC Franchise Tax Report**: **$150/year** flat, due **May 1** starting the calendar year **after** formation (**$25** late penalty if missed)

---

## Step 2 — Get a free federal EIN from the IRS

**Order:** Finish **Step 1** (Arkansas LLC approved) **before** applying.

| Detail | Value |
| --- | --- |
| Cost | **$0** — apply only on **IRS.gov**; never pay a third-party “EIN service” |
| Apply | [IRS EIN](https://www.irs.gov/EIN) → online assistant: [Apply for an EIN](https://sa.www4.irs.gov/applyein/) |
| Hours | Mon–Fri, **7:00 AM–10:00 PM ET** |
| Session rules | One session; **15-minute** inactivity timeout — have LLC approval PDF and Operating Agreement handy |

### Checklist

- [ ] Apply online as **Mustard Seed Solutions LLC** (responsible party = Drake)
- [ ] At session end: **download, print, and store** **EIN Confirmation Letter (CP 575)** in a secure backup (password manager + physical file)
- [ ] Add EIN to Operating Agreement cover sheet / internal ops doc (do not publish EIN on the website)

---

## Step 3 — Confirm LLC-titled business banking

Drake already designated **Morgan Stanley AAA account ending `7442`** for business use (**Dec 23, 2026**). After **Steps 1–2**, confirm the account supports clean **LLC liability separation** (“corporate veil”).

### Checklist

- [ ] Contact Morgan Stanley: can account **`····7442`** be titled **Mustard Seed Solutions LLC** using **CP 575 + Articles of Organization + Operating Agreement**?
- [ ] If yes: complete retitle paperwork; obtain **voided check or bank letter** with LLC legal name for Stripe
- [ ] If no: open a dedicated **$0/month LLC business checking** (no mingling with personal spending)
- [ ] **Strict separation:** all client income, Stripe payouts, and studio expenses flow through the **business** account only
- [ ] Optional: create a **tax-reserve sub-account or bucket** at the same institution (feeds Step 6)

---

## Step 4 — Set up Stripe with ACH Direct Debit

Align with [`client-procedures.md`](./client-procedures.md) Stage 7 and [`year-one-revenue-model.md`](./year-one-revenue-model.md) Stripe table (US published rates, Dec 2026).

### Account & verification

- [ ] Create / verify Stripe account under **Mustard Seed Solutions LLC** legal name, **EIN**, and **LLC bank account**
- [ ] Business email on receipts: **`drake@mustard-seed-solutions.com`**

### Enable payment methods

| Method | Rate (US) | Studio use |
| --- | --- | --- |
| **Cards** | **2.9% + $0.30** | Standard quoted build price; care plans ACH or card at **full monthly price** |
| **ACH Direct Debit** | **0.8%**, cap **$5.00** | Build invoices when client chooses **3% ACH bank-transfer discount** (ACH-only on discounted invoice) |
| **Stripe Invoicing** (Starter) | **+0.4%** on invoiced amount | Build deposits, milestones, go-live |
| **Stripe Billing** (subscriptions) | **+0.7%** on subscription volume | Care plans (**replaces** 0.4%, not stacked) |

- [ ] Enable **US Bank Account (ACH Direct Debit)** alongside cards
- [ ] Enable **Invoicing** for builds; **Billing** for care subscriptions

### Test mode (both flows)

- [ ] **Build invoice (50% deposit / 50% go-live):** standard card line item; separate test invoice with **3% ACH discount** + **ACH-only** payment methods — matches [`client-procedures.md`](./client-procedures.md) (never frame as card surcharge)
- [ ] **Care Plan subscription:** recurring **$95 / $295 / $695** — test ACH and card at **standard monthly price** (no ACH discount on care)
- [ ] Branded invoice settings: **Mustard Seed Solutions**, logo, support email **`drake@mustard-seed-solutions.com`**

---

## Step 5 — Pick & set up a lightweight e-signature tool

Year 1 volume ≈ **2 builds/quarter** (see [`year-one-revenue-model.md`](./year-one-revenue-model.md) — 8 builds in base year). Free tiers (verified Dec 2026) cover volume.

| Tool | Cost | Limits | Notes |
| --- | --- | --- | --- |
| **BoldSign Essential** (recommended) | **$0/mo** | 25 envelopes/mo, 2 templates, audit trail | Growth **$5/user/mo** (billed yearly) if needed later |
| **PandaDoc Free** | **$0/mo** | 5 documents/mo (**60/yr**) | Proposals + e-sign in one tool |
| **SignWell Free** / **Dropbox Sign Free** | **$0/mo** | **3** documents/requests per month | Upload PDF → sign |

Matches [`client-procedures.md`](./client-procedures.md) Stage 2: PDF proposal + plain-English contract via lightweight e-sign (not a heavy CRM in Year 1).

### Checklist

- [ ] Create account; pick one free-tier provider above
- [ ] Upload reusable templates: finalized **Proposal** + **Contract** PDFs (from [`templates/`](./templates/))
- [ ] Send **one test envelope** to yourself; confirm audit trail and completed PDF storage
- [ ] Document chosen tool in internal ops notes (for [`year-one-revenue-model.md`](./year-one-revenue-model.md) e-sign line item if upgraded)

---

## Step 6 — Simple bookkeeping & 25–30% tax reserve

Not tax advice — confirm timing with a **local CPA** when profit ramps ([`year-one-revenue-model.md`](./year-one-revenue-model.md) §6).

### Monthly tracker

- [ ] Use **Google Sheet** or **Wave Free**: log every **client invoice**, **Stripe fee**, and **business expense**
- [ ] Expense categories to track from day one:

| Expense | Year-one reference |
| --- | --- |
| GoDaddy domain + email | **$58.47** (Year 1) |
| Claude Pro | **$240/year** ($20/mo) |
| Grok Premium | **$300/year** |
| AR LLC filing | **$45** (if filed Year 1) |
| AR franchise tax | **$150/year** (May 1, year **after** formation) |
| Attorney (contract review) | Quote when scheduled |
| Cloudflare (studio) | **$0** Free; **$60/year** if Workers Paid upgrade |

### Tax reserve habit

- [ ] After each **paid invoice**, transfer **25–30% of net business profit** to the **tax-reserve** bucket (Step 3)
- [ ] When studio profit is steady: confirm **quarterly estimated taxes** (**IRS Form 1040-ES** + **Arkansas** estimated tax) with CPA — stacks on W-2 income per revenue model

---

## Step 7 — Attorney review of contract template (before first signed SMB contract)

**Do not sign** a paying SMB client until an **Arkansas business attorney** converts [`templates/contract-outline.md`](./templates/contract-outline.md) into a signed-ready **Master Services Agreement / Website Agreement**.

### Send to attorney

- [ ] Full contract outline + sample completed Proposal PDF
- [ ] Business plan payment terms: **50% / 50%** (optional **40/40/20** on Partner), **3% ACH discount on build invoices only**, care **$95 / $295 / $695** month-to-month, **30-day** warranty

### Must finalize (currently `[TBD]`)

| Section | Attorney goal (examples — not legal advice) |
| --- | --- |
| **§8 Cancellation & kill fee** | Non-refundable deposit + prorated milestone work completed; pause/refund rules aligned with [`client-procedures.md`](./client-procedures.md) Stage 5 |
| **§9 Limitation of liability** | Cap (e.g. fees paid under the project or last **3 months** of care plan); Arkansas governing law; disclaimer of consequential damages |

### Confirm in final MSA

- [ ] **100% IP/code transfer** upon **final payment** (outline §6)
- [ ] **Month-to-month** care cancellation notice
- [ ] **Client-paid ad spend** & third-party licensing disclaimer (Elite ads ≤ **$2,500/mo** to platforms; studio does not advance spend)
- [ ] **Arkansas** governing law and venue

After attorney return:

- [ ] Replace outline placeholders in templates; store **executed master template** for e-sign (Step 5)
- [ ] Remove `[TBD — attorney]` gate in [`client-procedures.md`](./client-procedures.md) Stage 2 from your live workflow once MSA is approved

---

## After Steps 1–7 — client-ready gates

| Gate | Requirement |
| --- | --- |
| First **deposit invoice** | LLC + EIN + Stripe live; contract = **attorney-approved** MSA + signed Proposal |
| First **care subscription** | Stripe Billing tested; scope matches business plan tiers |
| GTM | Phase 1 warm referrals per [`go-to-market-plan.md`](./go-to-market-plan.md) while active builds finish |

---

## Related documents

- [`business-plan.md`](./business-plan.md) — offers, payment terms, care plans, warranty
- [`client-procedures.md`](./client-procedures.md) — full client lifecycle & Stripe workflow
- [`year-one-revenue-model.md`](./year-one-revenue-model.md) — fees, fixed costs, tax reserve band
- [`templates/contract-outline.md`](./templates/contract-outline.md) — MSA terms pending attorney draft
- [`templates/README.md`](./templates/README.md) — proposal, onboarding, emails