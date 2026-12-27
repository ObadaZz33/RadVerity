# How RadVerity works

[Project overview](../README.md) · [دليل المشروع](../README.ar.md) · [Example report](../examples/cup-loop.json)

The browser computes a first assessment from the user's answers. The worker can request an independent review or queue one for later. Both paths feed the same report viewer.

```mermaid
flowchart LR
  A[12 answers] --> B[4P scores]
  B --> C[Browser draft]
  C -->|Finish| D[Worker]
  D -->|Direct| E[Report provider]
  D -->|Queued| F[(D1 jobs)]
  F <-->|Claim and complete| G[Authorized MCP processor]
  E --> H[Report viewer]
  F -->|Receipt and polling| H
```

## Scoring

Each of Tidd and Bessant’s four dimensions has three questions. Answer choices map to 0, 25, 50, 75 or 100. The [workspace](../client/workspace.js) averages the answered items in each dimension. Treat a partial assessment as provisional.

| Dimension | Weight | What changes |
| --- | ---: | --- |
| Product | 25% | The good or service the customer receives |
| Process | 20% | How the team makes or delivers it |
| Position | 25% | The audience or market context |
| Paradigm | 30% | The operating assumptions or business model |

The weights are RadVerity’s design choices. In a completed assessment with scores of 25, 75, 25 and 50, the weighted index is **42.5**. Looking at the four values reveals the strong process change hidden by that average.

The risk and feasibility chart plots the user's build feasibility and demand risk directly. The separate scoring model also derives a risk index from demand risk (45%), build difficulty (30%) and novelty (25%). Neither measure predicts customer adoption.

## Build and preview

[The client renderer](../scripts/render-client.mjs) assembles the HTML shell, bilingual copy, workspace, styles and pinned browser libraries. [The build script](../scripts/build-worker.mjs) embeds the resulting assets into a single worker using Vite. The worker serves the application and handles API requests on the same origin.

| Path | What to change |
| --- | --- |
| [client/](../client/) | The main assessment, scoring, navigation, copy and styles |
| [public-site/](../public-site/) | HTML template, report components, receipt polling, brand assets and SEO files |
| [worker/](../worker/) | Routes, input checks, provider adapters, report schema and queue |
| [db/schema.ts](../db/schema.ts) and [drizzle/](../drizzle/) | Table definitions and ordered SQL migrations |
| [src/](../src/) | Earlier standalone React interface, scoring reference and market review client |
| [tests/](../tests/) | Node tests including in-memory SQLite, rendered charts and mocked providers |

Use `pnpm dev` for the main interface. Restart it after editing sources to rebuild. The optional `pnpm dev:reference` command runs the earlier Vite interface separately on the same port. Its local storage and client entry point differ from the hosted experience.

## Runtime configuration

The preview passes an empty environment to the worker. It serves the questionnaire and the fictional report at `/example`. Provider calls and persistent jobs require separate runtime bindings.

| Feature | Route | Server configuration |
| --- | --- | --- |
| [Workers AI](cloudflare.md) | `POST /api/report` | D1 binding `DB`, `REPORT_MODE=cloudflare`, `RADVERITY_AI_URL`, `RADVERITY_AI_SECRET` |
| Private archive | `/owner` and `GET /api/owner/assessments` | `DB`, trusted Sites identity and single `RADVERITY_OWNER_EMAIL` |
| Legacy direct report | `POST /api/report` | D1 binding `DB`, `OPENAI_API_KEY` and optional `OPENAI_MODEL` |
| Queued report | `POST /api/report` | `DB`, `REPORT_MODE=codex_queue` and an authorized processor |
| Job status | `GET /api/report-jobs/status` | `DB` and the visitor’s bearer receipt |
| Market review | `POST /api/market-review` | `DB` and one or both of `OPENAI_API_KEY` and `ANTHROPIC_API_KEY` |
| Provider availability | `GET /api/market-review/status` | Returns configured provider names only |
| Model Context Protocol | `POST /mcp` | Verified identity from the hosting gateway and `MCP_ADMIN_EMAILS` for owner operations |

Apply the SQL migrations in order to a dedicated database before enabling reports. Keep provider keys in the hosting environment. The build uses [hosting.example.json](../hosting.example.json) locally. A Sites deployment needs a private `.openai/hosting.json` with its own project ID. Use a trusted gateway that strips incoming identity headers and supplies verified values before exposing MCP. Otherwise keep that route private.

## Report lifecycle

1. The browser sends the completed answers after **Finish**. The [router](../worker/router.js) checks the request origin, content type, payload size and shape.
2. Cloudflare mode saves the submission and claims it for inference in the original request. The site checks the response against the [report schema](../worker/report.js). The private receipt lets the browser recover a result after an interruption.
3. Legacy direct mode calls its configured provider. Legacy queue mode uses a separate processor with a 20-minute claim. Cloudflare mode disables the paid market review and does not fall back to either legacy mode.
4. The [queue client](../public-site/queue-client.js) can resume polling after a refresh. [The report viewer](../public-site/report.js) displays the review alongside the user's own ratings.

**Data handling.** Anyone with a valid receipt can open that report for seven days. Submissions and reports remain in the owner's archive after visitor access expires. Keep real ideas, receipts, claim tokens and exports out of issues, screenshots and test fixtures. Use fictional data when testing.
