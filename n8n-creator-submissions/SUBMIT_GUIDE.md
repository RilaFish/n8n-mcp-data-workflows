# n8n Official Creator Hub Submission Guide

This folder contains **3 guideline-compliant n8n workflow templates** designed for submission to the official [n8n Creator Hub](https://n8n.io/creators/) (Verified Creator badge + 30% recurring affiliate revenue).

Every JSON file in this directory adheres strictly to [n8n Template Submission Guidelines](https://docs.n8n.io/contribute/create-templates/submission-guidelines/):
- 3 color-coded `n8n-nodes-base.stickyNote` nodes per workflow ("What this workflow does", "Setup in 3 steps", "Customization tips").
- Zero hardcoded API tokens, webhook URLs, personal IDs, or pinned data (all credentials use standard n8n credential stubs + clear `YOUR_*` placeholders).
- Dedicated **Configure (...)** `Set` node grouping all user-editable parameters.
- Clean node naming, clear left-to-right layout, and built-in filtering + deduplication.

---

## Template 1: `01-abm-ats-hiring-intent-to-sheets-slack.json`

### Title
`Zero-Key ABM ATS Hiring-Intent Enricher: Detect Greenhouse, Ashby & Lever Signals to Google Sheets & Slack`

### Short Description
`Automatically detect target accounts' ATS platforms (Greenhouse, Ashby, Lever, SmartRecruiters, Workable) via a zero-API-key REST endpoint, extract hiring-intent triggers and tech stack signals, log qualified accounts to Google Sheets, and alert Slack.`

### Categories
- `Sales`
- `Marketing`
- `Lead Generation`

### Full Markdown Description
```markdown
## How it works

This workflow turns public job boards into real-time B2B buying-intent alerts for RevOps and outbound sales teams with zero API keys needed for enrichment:

1. **Schedule or Manual Trigger**: Runs every Monday at 08:00 (or on demand via Manual Test Trigger).
2. **Configure Target Companies & Split Domains**: Centralizes your target domain list (e.g. `stripe.com`, `openai.com`, `figma.com`, `linear.app`, `anthropic.com`) in one editable Set node and splits them into individual items.
3. **Fetch Live ATS & Hiring Signals**: Calls the free, public, zero-auth endpoint `GET https://mcp.rilafish.dev/api/ats-check?company={{ $json.domain }}` to detect each company's live ATS (Greenhouse, Ashby, Lever, SmartRecruiters, Workable) and extract open role counts, department splits, Eng-to-GTM ratio, detected tech stack, USD salary bands, remote share %, and structured buying-intent triggers (`AI_INFRA_BUILD`, `ENTERPRISE_UPMARKET_EXPANSION`, `SECURITY_COMPLIANCE_PUSH`, `REVOPS_GTM_SCALING`, etc.).
4. **Has Buying-Intent Signals?**: Filters out quiet accounts and only routes accounts with one or more active buying-intent triggers (`intentTriggers.length > 0`).
5. **Normalize & Deliver**: Flattens each qualified account into clean columns, appends a row to **Google Sheets**, and posts a rich alert to **Slack** with the career board URL.

## Set up steps

1. **Test enrichment immediately (zero API key required)**: Click **Test workflow** to verify live Greenhouse/Ashby JSON output from `https://mcp.rilafish.dev/api/ats-check` right away.
2. **Edit target companies**: Open **Configure Target Companies** and replace the example domains with your ABM target list (or connect a Google Sheets / CRM reader upstream).
3. **Connect Google Sheets and Slack**:
   - Attach your Google Sheets OAuth2 credential and replace `YOUR_GOOGLE_SHEET_ID` with your spreadsheet ID (with a sheet tab named `ABM_Hiring_Signals`).
   - Attach your Slack OAuth2 credential and replace `YOUR_SLACK_CHANNEL_ID` with your sales alerts channel ID.
4. Toggle **Active** for automated weekly runs.

## Requirements

- No API key required for the ATS hiring-signal lookup (`https://mcp.rilafish.dev/api/ats-check`, up to 12 checks/min per IP).
- A Google Sheets account with a destination spreadsheet.
- A Slack workspace and channel for alerts.
- Zero-auth interactive browser preview tool: [rilafish.dev/tools/ats-checker](https://rilafish.dev/tools/ats-checker/)
```

---

## Template 2: `02-sec-form-d-startup-funding-to-slack-crm.json`

### Title
`Daily SEC Form D $1M+ Newly Funded Startup Deal-Flow Alerts to Slack & Google Sheets CRM`

### Short Description
`Monitor official SEC EDGAR Form D filings every weekday, exclude pooled funds, filter operating startups that raised $1M+, and route executive names, issuer phone numbers, and filing links to Slack and Google Sheets.`

### Categories
- `Sales`
- `Finance & Accounting`
- `Lead Generation`

### Full Markdown Description
```markdown
## How it works

Freshly funded startups buy infrastructure, security, recruiting, and GTM software within 30–90 days of closing a round—often weeks before press releases hit Crunchbase or TechCrunch. This template automates daily SEC EDGAR Form D monitoring:

1. **Weekday 08:30 Deal-Flow Trigger**: Runs Monday through Friday at 08:30 (plus Manual Test Trigger).
2. **Configure Deal-Flow Filters**: Groups `lookbackDays`, `minAmountSoldUsd` (`$1,000,000`), `states` (`CA, NY, TX, MA, WA`), `industryGroups`, and `maxItems` in one Set node.
3. **Fetch New SEC Form D Filings (Apify)**: Calls `rilafish/sec-form-d-funding-leads-mcp` with `excludePooledFunds: true` and `onlyNew: true` so previously alerted accession numbers are skipped automatically at zero cost.
4. **Filter Operating Startups >= $1M Raised**: Double-checks that `totalAmountSoldUsd >= 1000000` and `isPooledInvestmentFund === false`.
5. **Format & Route**: Normalizes company name, amount sold, total offering, industry, state, executive officers, issuer phone number, and official SEC EDGAR link, then posts to **Slack** and logs every deal to **Google Sheets** (easily swappable for HubSpot).

## Set up steps

1. **Create an Apify Header Auth credential** in n8n:
   - Header Name: `Authorization`
   - Header Value: `Bearer YOUR_APIFY_TOKEN`
2. **Customize target geography and check size**: Open **Configure Deal-Flow Filters** and adjust `states`, `industryGroups`, and `minAmountSoldUsd` to match your ICP.
3. **Connect Slack and Google Sheets**:
   - Select your Slack OAuth2 credential and replace `YOUR_SLACK_CHANNEL_ID`.
   - Select your Google Sheets OAuth2 credential and replace `YOUR_GOOGLE_SHEET_ID` (sheet tab `SEC_Form_D_Leads`), or swap this node for n8n's native HubSpot / Pipedrive node.
4. Click **Test workflow** to run a live check, then enable **Active**.

## Requirements

- An [Apify](https://apify.com/) API token (free $5/month credit covers ~1,250 filings/month).
- A Slack workspace and channel.
- A Google Sheets spreadsheet (or HubSpot CRM account if swapping the destination node).
```

---

## Template 3: `03-google-patents-competitor-ip-monitor-to-notion.json`

### Title
`Weekly Competitor Patent & Prior-Art IP Monitor to Notion Database & Slack Digest`

### Short Description
`Automatically track new competitor patent publications across USPTO, EPO, and WIPO via Apify, parse independent claims and assignees into structured briefs, archive them in Notion, and post one weekly Slack digest.`

### Categories
- `Engineering`
- `Productivity`
- `Research`

### Full Markdown Description
```markdown
## How it works

R&D, legal, and competitive intelligence teams need timely visibility into new patent filings without manually searching Google Patents every week. This workflow automates end-to-end patent monitoring:

1. **Weekly Monday 09:00 Trigger**: Runs every Monday morning (plus Manual Test Trigger for ad-hoc prior-art lookups).
2. **Configure Patent Watchlist**: Sets your search `query`, optional competitor `assignee`, `country` (`US`, `EP`, `WO`, or `ALL`), and `maxItems` in one editable Set node.
3. **Fetch New Competitor Patents (Apify)**: Calls `rilafish/google-patents-prior-art-mcp` with `includeFullClaims: true`, `includeCitations: true`, and `onlyNew: true` incremental deduplication.
4. **Build Structured Patent Brief**: Parses assignees, CPC codes, abstract, and independent claim previews into a clean Notion-ready brief and compact Slack bullet line.
5. **Save to Notion & Post Consolidated Slack Digest**: Creates one database page per new patent in **Notion**, then aggregates all new filings into a single clean weekly summary message in **Slack** (preventing channel noise).

## Set up steps

1. **Create an Apify Header Auth credential** in n8n:
   - Header Name: `Authorization`
   - Header Value: `Bearer YOUR_APIFY_TOKEN`
2. **Configure your IP watchlist**: Open **Configure Patent Watchlist** and set your technical `query` (e.g., `solid state battery electrolyte`), optional competitor `assignee`, and `country`.
3. **Connect Notion and Slack**:
   - Attach your Notion API credential, share your target Notion database with your n8n integration, and replace `YOUR_NOTION_DATABASE_ID`.
   - Attach your Slack OAuth2 credential and replace `YOUR_SLACK_CHANNEL_ID`.
4. Click **Test workflow** to inspect the first batch in Notion and Slack, then activate the weekly schedule.

## Requirements

- An [Apify](https://apify.com/) API token (free $5/month credit covers ~1,000 enriched patents/month).
- A Notion workspace with an integration-shared database.
- A Slack workspace and channel for the weekly IP summary.
```

---

## Pre-Submission Verification Checklist

- [x] All 3 JSON files parse cleanly with valid `id`, `name`, `type`, `typeVersion`, `position`, and `connections`.
- [x] Every workflow includes 3 color-coded `n8n-nodes-base.stickyNote` nodes.
- [x] Every workflow uses native n8n credential stubs (`httpHeaderAuth`, `googleSheetsOAuth2Api`, `slackOAuth2Api`, `notionApi`) with zero hardcoded secrets, emails, or personal IDs.
- [x] Security hygiene scan confirms 0 matches for tokens, local file paths, or private emails.
