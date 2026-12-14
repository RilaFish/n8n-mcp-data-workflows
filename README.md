# n8n B2B Data & MCP Workflows by RilaFish

[![MIT License](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![n8n Compatible](https://img.shields.io/badge/n8n-Importable%20JSON-EA4B71.svg)](https://n8n.io/)
[![MCP Streamable HTTP](https://img.shields.io/badge/MCP-mcp.apify.com-0B57D0.svg)](https://rilafish.github.io/)

Seven production-ready, MIT-licensed **n8n workflow templates** powered by [RilaFish Pay-Per-Event Apify Actors & MCP Servers](https://rilafish.github.io/).

No monthly SaaS seat fees, no brittle headless browsers, and zero hardcoded credentials. Every template reads `APIFY_TOKEN` and `ALERT_WEBHOOK_URL` from your n8n environment variables and runs within Apify's **$5.00/month free tier** (1,000 to 2,500 enriched records per month at $0).

---

## Quick 1-Click Import into n8n

1. Set two environment variables in your n8n instance (Docker, Cloud, or self-hosted):
   - `APIFY_TOKEN` — your Apify API token ([free $5/month credit](https://apify.com/rilafish))
   - `ALERT_WEBHOOK_URL` — your Slack Incoming Webhook, Discord Webhook, or CRM/HubSpot webhook URL
2. Download any JSON file from [`workflows/`](./workflows/) (or click **Raw** on GitHub and copy the JSON).
3. In n8n, open a workflow canvas &rarr; click **Menu (`⋮`) &rarr; Import from File** (or paste directly onto the canvas with `Ctrl+V` / `Cmd+V`).
4. Toggle **Active** to run on schedule, or click **Test workflow** to run immediately.

> **Using n8n AI Agent + MCP Client Tool instead of scheduled HTTP pipelines?**
> Connect all 7 servers at once via hosted Streamable HTTP:
> ```text
> https://mcp.apify.com/?actors=rilafish/us-federal-contracts-grants-mcp,rilafish/apple-podcasts-leads-mcp,rilafish/uk-companies-house-leads-mcp,rilafish/shopify-app-store-leads-mcp,rilafish/academic-research-papers-mcp,rilafish/google-patents-prior-art-mcp,rilafish/sec-form-d-funding-leads-mcp
> ```
> Use the interactive [RilaFish MCP Config Builder](https://rilafish.github.io/#mcp-workbench) to generate configs for n8n, Claude Desktop, Cursor, and Windsurf.

---

## Included Workflows (7 Templates)

| # | Workflow File | Data Source | Pricing (PPE) | Covered by $5 Free Tier |
|---|---|---|---|---|
| 01 | [`01-sam-grants-daily-rfp-radar.json`](./workflows/01-sam-grants-daily-rfp-radar.json) | SAM.gov Contracts & Grants.gov RFPs | `$0.0025` / opportunity (`$2.50/1K`) | **2,000** opportunities/mo |
| 02 | [`02-apple-podcasts-host-email-outreach.json`](./workflows/02-apple-podcasts-host-email-outreach.json) | Apple Podcasts Host Emails & Guest Signals | `$0.0040` / lead (`$4.00/1K`) | **1,250** podcast leads/mo |
| 03 | [`03-uk-companies-house-kyb-compliance-watch.json`](./workflows/03-uk-companies-house-kyb-compliance-watch.json) | UK Companies House KYB, Directors & PSCs | `$0.0030` / company (`$3.00/1K`) | **1,666** UK companies/mo |
| 04 | [`04-shopify-competitor-churn-alerts.json`](./workflows/04-shopify-competitor-churn-alerts.json) | Shopify App Store Churn Reviews & Dev Emails | `$0.0035` / record (`$3.50/1K`) | **1,428** records/mo |
| 05 | [`05-academic-papers-weekly-rag-digest.json`](./workflows/05-academic-papers-weekly-rag-digest.json) | OpenAlex, PubMed, arXiv & Crossref Papers | `$0.0020` / paper (`$2.00/1K`) | **2,500** papers/mo |
| 06 | [`06-google-patents-competitor-ip-watch.json`](./workflows/06-google-patents-competitor-ip-watch.json) | Global Google Patents Claims & Citations | `$0.0050` / patent (`$5.00/1K`) | **1,000** patents/mo |
| 07 | [`07-sec-form-d-1m-funded-startups-crm.json`](./workflows/07-sec-form-d-1m-funded-startups-crm.json) | SEC EDGAR Form D $1M+ Funded US Startups | `$0.0040` / filing (`$4.00/1K`) | **1,250** filings/mo |

---

### 1. Daily SAM.gov & Grants.gov Federal RFP Radar
**File:** [`workflows/01-sam-grants-daily-rfp-radar.json`](./workflows/01-sam-grants-daily-rfp-radar.json)
**Actor:** [US Federal Contracts & Grants MCP](https://apify.com/rilafish/us-federal-contracts-grants-mcp) · **Guide:** [Daily SAM.gov AI Radar Walkthrough](https://rilafish.github.io/blog/sam-gov-federal-contracts-ai-radar/)

Runs every weekday morning to pull active SAM.gov solicitations and Grants.gov funding opportunities matching your NAICS codes and SBA set-asides, filters for opportunities with open deadlines and extracted `.gov`/`.mil` contracting officer emails, and sends structured alerts to Slack or your capture CRM.

![US Federal Contracts and Grants MCP Preview](https://rilafish.github.io/assets/previews/us-federal-contracts-grants-mcp-preview.png)

---

### 2. Apple Podcasts Host Email & Guest-Booking Outreach
**File:** [`workflows/02-apple-podcasts-host-email-outreach.json`](./workflows/02-apple-podcasts-host-email-outreach.json)
**Actor:** [Apple Podcasts Leads & Host Emails MCP](https://apify.com/rilafish/apple-podcasts-leads-mcp) · **Docs:** [Server Reference](https://rilafish.github.io/apple-podcasts-leads-mcp/)

Runs weekly to discover active podcasts (published within 60 days) with verified RSS/website contact emails and guest-interview signals, normalizes host name, recent episode titles, and LinkedIn/X links, and pushes warm PR/sponsorship prospects into your outreach webhook.

![Apple Podcasts Leads and Host Emails MCP Preview](https://rilafish.github.io/assets/previews/apple-podcasts-leads-mcp-preview.png)

---

### 3. UK Companies House KYB & Overdue Accounts Watch
**File:** [`workflows/03-uk-companies-house-kyb-compliance-watch.json`](./workflows/03-uk-companies-house-kyb-compliance-watch.json)
**Actor:** [UK Companies House KYB, Directors & Beneficial Owners MCP](https://apify.com/rilafish/uk-companies-house-leads-mcp) · **Docs:** [Server Reference](https://rilafish.github.io/uk-companies-house-leads-mcp/)

Monitors target UK company numbers or SIC-filtered active companies, extracts active directors, Persons with Significant Control (PSC), and statutory filing due dates, and triggers alerts whenever `kybSignals.hasOverdueAccounts` or `kybSignals.hasOverdueConfirmationStatement` is flagged.

![UK Companies House KYB MCP Preview](https://rilafish.github.io/assets/previews/uk-companies-house-leads-mcp-preview.png)

---

### 4. Shopify App Store Competitor Churn & Developer Email Alerts
**File:** [`workflows/04-shopify-competitor-churn-alerts.json`](./workflows/04-shopify-competitor-churn-alerts.json)
**Actor:** [Shopify App Store Leads, Pricing & Churn Reviews MCP](https://apify.com/rilafish/shopify-app-store-leads-mcp) · **Guide:** [Shopify Churn Leads n8n Walkthrough](https://rilafish.github.io/blog/shopify-app-churn-leads-n8n-workflow/)

Checks competitor Shopify apps every day for fresh 1 to 2 star merchant reviews, filters on high-intent churn signals (`pricing_hike`, `bug_broken`, `support_delay`, `switching_away`), and forwards merchant store details + review text straight to Slack or HubSpot.

![Shopify App Store Leads and Churn Reviews MCP Preview](https://rilafish.github.io/assets/previews/shopify-app-store-leads-mcp-preview.png)

---

### 5. Weekly Academic Research Papers RAG Digest (arXiv + PubMed + OpenAlex)
**File:** [`workflows/05-academic-papers-weekly-rag-digest.json`](./workflows/05-academic-papers-weekly-rag-digest.json)
**Actor:** [Academic Research Papers MCP](https://apify.com/rilafish/academic-research-papers-mcp) · **Docs:** [Server Reference](https://rilafish.github.io/academic-research-papers-mcp/)

Runs weekly across OpenAlex, PubMed/Europe PMC, arXiv, and Crossref, deduplicates hits by DOI/title, keeps papers with open-access PDFs, and formats compact title + abstract + BibTeX + PDF digests for Notion, Slack, or vector-database ingestion.

![Academic Research Papers MCP Preview](https://rilafish.github.io/assets/previews/academic-research-papers-mcp-preview.png)

---

### 6. Weekly Competitor Patent & Prior-Art Watchlist (Google Patents)
**File:** [`workflows/06-google-patents-competitor-ip-watch.json`](./workflows/06-google-patents-competitor-ip-watch.json)
**Actor:** [Google Patents & Prior-Art Claims MCP](https://apify.com/rilafish/google-patents-prior-art-mcp) · **Guide:** [Patent Prior Art MCP Walkthrough](https://rilafish.github.io/blog/google-patents-prior-art-ai-agent-mcp/)

Monitors new patent grants and published applications by competitor assignee or CPC class using incremental `onlyNew: true` deduplication ($0.00 on already-seen patents), returning separated `independentClaims[]`, CPC codes, expiration dates, and direct PDF links.

![Google Patents and Prior-Art Claims MCP Preview](https://rilafish.github.io/assets/previews/google-patents-prior-art-mcp-preview.png)

---

### 7. Daily $1M+ Newly Funded US Startups CRM Pipeline (SEC Form D)
**File:** [`workflows/07-sec-form-d-1m-funded-startups-crm.json`](./workflows/07-sec-form-d-1m-funded-startups-crm.json)
**Actor:** [SEC Form D Startup Funding & VC Deal Leads MCP](https://apify.com/rilafish/sec-form-d-funding-leads-mcp) · **Guide:** [Real-Time SEC Form D + Claude MCP Walkthrough](https://rilafish.github.io/blog/sec-form-d-startup-funding-mcp-claude/)

Streams freshly filed SEC EDGAR Form D private placements every weekday, automatically excludes pooled investment funds (`excludePooledFunds: true`), requires `$1,000,000+` capital already sold plus a direct issuer phone number, deduplicates via `onlyNew: true`, and delivers executive officers + `dealBriefMarkdown` to your Slack or CRM.

![SEC Form D Startup Funding MCP Preview](https://rilafish.github.io/assets/previews/sec-form-d-funding-leads-mcp-preview.png)

---

## Resources & Links

- **Interactive MCP Config Builder:** [rilafish.github.io](https://rilafish.github.io/)
- **Technical Walkthrough Guides:** [rilafish.github.io/blog/](https://rilafish.github.io/blog/)
- **Apify Store Profile:** [apify.com/rilafish](https://apify.com/rilafish)
- **GitHub Organization:** [github.com/RilaFish](https://github.com/RilaFish)

Licensed under the [MIT License](LICENSE).
