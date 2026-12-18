# n8n Official Creator Hub Submission Guide (v3 — Production Multi-Branch AI Suite, Template 13868 Standards)

This folder contains **3 production-grade, multi-branch AI intelligence workflow templates** engineered to exceed [n8n Template Submission Guidelines](https://docs.n8n.io/contribute/create-templates/submission-guidelines/) and match official n8n Template `13868` sticky-note geometry & Title Case node-naming standards (25–26 functional nodes + 1 yellow `480px` Overview sticky + 10 `color: 7` group stickies per workflow, zero overlaps, `16px` grid-snapped).

Every template includes:
- **Multi-trigger support** (Schedule + Manual, plus on-demand Webhook on Template #1).
- **Stateful deduplication & cooldown logic** backed by Google Sheets so repeated runs never spam Slack or CRM.
- **Rate-limit-safe batching** (`splitInBatches` v3 + `Wait` node) and explicit **error recovery** (`retryOnFail` + `continueErrorOutput` -> `Error_Log` Google Sheet).
- **Deterministic multi-factor scoring (`0–100`)** followed by **3-way tiered routing (`Switch` v3.2)**.
- **Cost-efficient LangChain AI sub-node chain** (`chainLlm` v1.4 + `lmChatOpenAi` v1.2 + `outputParserStructured` v1.2) invoked **only** on the highest-priority tier.
- **Executive Run Telemetry Digest** firing once via `splitInBatches` `done` output `0`.
- **Zero hardcoded credentials, tokens, or `pinData`** — validated automatically by [`scripts/validate-n8n-templates.mjs`](../scripts/validate-n8n-templates.mjs).

---

## Template 1 (Priority Submission): `01-abm-ats-hiring-intent-to-sheets-slack.json`

### Title
`AI ABM Hiring-Intent Engine: Multi-ATS Signal Scoring, Dedupe, Tiered Routing & Gmail Drafts`

### Short Description
`Score target B2B accounts (0–100) from live Greenhouse, Ashby, Lever, SmartRecruiters & Workable boards with 14-day cooldown dedupe, error recovery, 3-way Switch routing, OpenAI structured outreach playbooks, Gmail drafts, and Slack digests—zero API key needed for ATS lookup.`

### Categories
- `Sales`
- `AI`
- `Marketing`

### Required Google Sheet Tabs (`YOUR_GOOGLE_SHEET_ID`)
| Tab Name | Required Columns |
|---|---|
| `Target_Accounts` | `domain`, `companyName`, `ownerEmail`, `icpTier` |
| `Alert_History` | `domain`, `companyName`, `lastAlertedAt`, `lastScore`, `tier`, `atsProvider`, `triggers`, `recommendedPersona` |
| `Warm_Accounts` | `domain`, `companyName`, `intentScore`, `atsProvider`, `totalOpenRoles`, `intentTriggers`, `techStack`, `boardUrl`, `checkedAt` |
| `Monitor_Log` | `domain`, `intentScore`, `atsProvider`, `totalOpenRoles`, `scoreBreakdown`, `checkedAt` |
| `Error_Log` | `domain`, `stage`, `errorMessage`, `failedAt` |

### Full Markdown Description
```markdown
## How it works

This production ABM workflow turns live public job boards into scored, deduplicated sales intelligence with AI-drafted outreach—without requiring an ATS API key:

1. **Multi-Trigger Ingestion & 14-Day Cooldown**: Runs twice weekly (Mon & Thu 08:00), manually, or on demand via POST Webhook (`/abm-enrich-account`). Reads `Target_Accounts` and `Alert_History` in parallel, merges both tables, normalizes domains, and skips accounts already alerted within `cooldownDays` (default 14 days) unless overridden by Webhook.
2. **Rate-Limited Enrichment & Error Recovery**: Loops 1 account per iteration (`splitInBatches` v3 loop output) with a 5-second wait guard, querying the public zero-key endpoint `GET https://mcp.rilafish.dev/api/ats-check?company={{ domain }}` across Greenhouse, Ashby, Lever, SmartRecruiters, and Workable. Failed or unmatched lookups route via `continueErrorOutput` to `Error_Log` without halting the batch.
3. **Weighted ICP Intent Scoring (`0–100`) & 3-Way Switch**: Scores each account across live ATS presence, open role velocity, buying-intent triggers (`AI_INFRA_BUILD`, `SECURITY_COMPLIANCE_PUSH`, `ENTERPRISE_UPMARKET_EXPANSION`, `REVOPS_GTM_SCALING`), ICP tech-stack overlap, USD salary disclosures, Eng/GTM balance, and sudden score surges (`scoreDelta >= 20`). Routes into `HOT`, `WARM`, or `MONITOR`.
4. **AI Account Strategist (`HOT` Branch Only)**: Uses `gpt-4o-mini` + a strict JSON **Structured Output Parser** to synthesize an executive summary, buying hypothesis, target buyer persona, 3 discovery questions, and a concise signal-anchored email. Saves a **Gmail Draft** for rep review, posts a rich **Slack** alert, and upserts `Alert_History` to activate cooldown.
5. **Warm/Monitor Queues & Executive Digest**: Routes `WARM` accounts to `Warm_Accounts` + Slack and `MONITOR` accounts to `Monitor_Log`. When the batch loop completes (`done` output `0`), posts one consolidated **Executive Run Digest** to Slack.

## Set up steps

1. **Create the Google Sheet**: Create one spreadsheet with 5 tabs (`Target_Accounts`, `Alert_History`, `Warm_Accounts`, `Monitor_Log`, `Error_Log`) using the header columns listed in the Overview sticky note.
2. **Configure workflow settings**: Open **Set Workflow Configuration** and replace `YOUR_GOOGLE_SHEET_ID`, `YOUR_HOT_ALERTS_CHANNEL_ID`, and `YOUR_DIGEST_CHANNEL_ID`. Tune `hotScoreThreshold` (default `70`), `cooldownDays` (default `14`), and `icpTechKeywords`.
3. **Connect credentials**: Attach your Google Sheets OAuth2, Slack OAuth2, OpenAI API, and Gmail OAuth2 credentials (no API key is required for the RilaFish ATS lookup step).
4. **Test & activate**: Click **Test workflow** (if `Target_Accounts` is empty, it automatically tests against `stripe.com`, `openai.com`, and `linear.app`), review the generated Gmail draft and Slack digest, then toggle **Active**.

## Requirements

- No API key required for live ATS signal lookups (`https://mcp.rilafish.dev/api/ats-check`, 12 req/min per IP; interactive browser preview at [rilafish.dev/tools/ats-checker](https://rilafish.dev/tools/ats-checker/)).
- Google Sheets, Slack, OpenAI (`gpt-4o-mini`), and Gmail accounts connected in n8n.
```

---

## Template 2: `02-sec-form-d-startup-funding-to-slack-crm.json`

### Title
`AI Venture Deal-Flow Radar: SEC Form D Scoring, Dedupe, Tiered Routing & Executive Intro Drafts`

### Short Description
`Monitor weekday SEC EDGAR Form D filings, filter out pooled funds, deduplicate by accession number, score deals 0–100, route MEGA_ROUND / CORE_ICP / WATCHLIST via Switch, draft AI executive intros in Gmail, and post daily Slack deal-flow digests.`

### Categories
- `Sales`
- `AI`
- `Finance & Accounting`

### Required Google Sheet Tabs (`YOUR_GOOGLE_SHEET_ID`)
| Tab Name | Required Columns |
|---|---|
| `Processed_Filings` | `accessionNumber`, `companyName`, `tier`, `dealScore`, `totalAmountSoldUsd`, `state`, `industryGroup`, `executives`, `issuerPhone`, `processedAt` |
| `Watchlist_Filings` | `accessionNumber`, `companyName`, `dealScore`, `totalAmountSoldUsd`, `state`, `industryGroup`, `filingDate`, `secFilingUrl` |
| `Error_Log` | `stage`, `errorMessage`, `failedAt` |

### Full Markdown Description
```markdown
## How it works

Automates end-to-end SEC EDGAR Form D deal sourcing for VC teams and B2B enterprise sales:

1. **Parallel History Load & Live SEC Retrieval**: Runs weekdays at 08:30 (or manually), reading `Processed_Filings` while calling the public Apify Actor `rilafish/sec-form-d-funding-leads-mcp` with `excludePooledFunds: true`. Any upstream error routes via `continueErrorOutput` to `Error_Log` + Slack ops notice.
2. **Accession Deduplication & Deal Scoring (`0–100`)**: Strips already-processed accession numbers and pooled investment funds, then scores operating startups by capital raised, target state, industry group, executive roster completeness, direct phone availability, and Rule 506(c) momentum.
3. **Throttled Batch Loop & 3-Way Switch**: Processes 1 filing per step (2s wait guard) across `MEGA_ROUND` (`>= $10M` or score `>= 75`), `CORE_ICP` (`$1M–$10M`), and `WATCHLIST` (`< $1M`).
4. **AI Venture Deal Analyst (`MEGA_ROUND` Only)**: Calls `gpt-4o-mini` + **Structured Deal Brief Parser** to generate a grounded deal thesis, top 3 post-funding 90-day spending priorities, primary executive contact, and warm intro email saved as a **Gmail Draft**, followed by a **Slack Deal Room Alert** and `Processed_Filings` upsert.
5. **Executive Daily Digest**: When the batch finishes (`done` output `0`), posts total new operating startups, aggregate capital raised, and largest rounds to Slack.

## Set up steps

1. **Create Apify Header Auth credential**: Header Name `Authorization`, Value `Bearer YOUR_APIFY_TOKEN` (Apify's $5/month free tier covers ~1,250 Form D filings/month).
2. **Create the Google Sheet**: Add tabs `Processed_Filings`, `Watchlist_Filings`, and `Error_Log`.
3. **Edit Deal-Flow Configuration**: Open **Set Deal Flow Configuration** and replace `YOUR_GOOGLE_SHEET_ID`, `YOUR_DEAL_ROOM_CHANNEL_ID`, `YOUR_DIGEST_CHANNEL_ID`, and `dealOwnerEmail`.
4. **Connect credentials & test**: Connect Google Sheets, Slack, OpenAI, and Gmail credentials, run a manual test, then activate.

## Requirements

- Apify API token (`rilafish/sec-form-d-funding-leads-mcp` public Store Actor).
- Google Sheets, Slack, OpenAI (`gpt-4o-mini`), and Gmail accounts in n8n.
```

---

## Template 3: `03-google-patents-competitor-ip-monitor-to-notion.json`

### Title
`AI Competitive Patent & Prior-Art IP Monitor: Threat Scoring, Claim Teardown, Notion & Slack`

### Short Description
`Track new competitor patents across USPTO, EPO & WIPO from a Google Sheets watchlist, deduplicate seen publications, score IP threat 0–100, generate AI Independent Claim 1 teardowns for high-threat filings, archive to Notion, and send weekly Slack IP digests.`

### Categories
- `Engineering`
- `AI`
- `Research`

### Required Google Sheet Tabs (`YOUR_GOOGLE_SHEET_ID`)
| Tab Name | Required Columns |
|---|---|
| `Competitor_Watchlist` | `query`, `assignee`, `country`, `competitorTier` |
| `Seen_Patents` | `publicationNumber`, `title`, `assignees`, `threatScore`, `tier`, `archivedAt` |
| `Error_Log` | `query`, `stage`, `errorMessage`, `failedAt` |

### Full Markdown Description
```markdown
## How it works

Automates weekly competitive IP and prior-art intelligence for R&D, product, and legal ops teams:

1. **Watchlist & Seen-Patent Deduplication**: Runs every Monday at 09:00 (or manually), reading `Competitor_Watchlist` and `Seen_Patents` in parallel so already-archived `publicationNumber`s never create duplicate Notion pages.
2. **Rate-Limited Patent Retrieval & Error Recovery**: Iterates 1 watchlist query per step (`splitInBatches` v3 + 3s wait), calling the public Apify Actor `rilafish/google-patents-prior-art-mcp` with full independent claims and citations enabled. Query failures log to `Error_Log` via `continueErrorOutput` without stopping remaining watchlist items.
3. **IP Threat Scorer (`0–100`) & 3-Way Switch**: Evaluates core R&D keyword hits, independent claim count, publication freshness, Tier-1 competitor match, and granted legal status, routing patents into `HIGH_THREAT`, `MONITOR`, or `LOW_RELEVANCE`.
4. **AI Patent Claim Teardown (`HIGH_THREAT` Only)**: Uses `gpt-4o-mini` + **Structured IP Brief Parser** to produce a plain-English Claim 1 summary, 3 key technical limitations for design-around analysis, R&D impact assessment, and recommended next action—saving to **Notion**, alerting the Legal/R&D **Slack** channel, and recording in `Seen_Patents`.
5. **Monitor Archiving & Weekly Executive Digest**: Archives `MONITOR` patents to Notion (without LLM cost), logs `LOW_RELEVANCE` to `Seen_Patents`, and posts one weekly **Executive IP Digest** to Slack once the loop completes (`done` output `0`).

## Set up steps

1. **Create Apify Header Auth credential**: Header Name `Authorization`, Value `Bearer YOUR_APIFY_TOKEN` (Apify's $5/month free tier covers ~1,000 patents/month).
2. **Create Google Sheet & Notion Database**: Set up tabs `Competitor_Watchlist`, `Seen_Patents`, and `Error_Log`, plus a Notion database shared with your n8n integration.
3. **Edit IP Watchlist Configuration**: Open **Set IP Watchlist Configuration**, replace `YOUR_GOOGLE_SHEET_ID`, `YOUR_NOTION_DATABASE_ID`, `YOUR_LEGAL_ALERTS_CHANNEL_ID`, and `YOUR_IP_DIGEST_CHANNEL_ID`, and customize `coreTechKeywords`.
4. **Connect credentials & test**: Connect Google Sheets, Notion, Slack, and OpenAI credentials, click **Test workflow**, then toggle **Active**.

## Requirements

- Apify API token (`rilafish/google-patents-prior-art-mcp` public Store Actor).
- Google Sheets, Notion, Slack, and OpenAI (`gpt-4o-mini`) accounts in n8n.
```

---

## Automated Validation Check

Run the zero-dependency validator before any submission:

```bash
node scripts/validate-n8n-templates.mjs
```
