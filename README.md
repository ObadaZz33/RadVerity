<p align="center">
  <a href="https://radverity.com/"><img src="docs/images/radverity.png" width="100%" alt="RadVerity — What makes your idea different? A sample radar chart compares a founder’s ratings with a review across the four dimensions of innovation."></a>
</p>

<p align="center">
  <a href="https://radverity.com/"><strong>Try RadVerity</strong></a> &nbsp; · &nbsp;
  <a href="README.ar.md"><strong>العربية</strong></a> &nbsp; · &nbsp;
  <a href="#run-locally">Run locally</a> &nbsp; · &nbsp;
  <a href="docs/architecture.md">Architecture</a>
</p>

**RadVerity** helps founders and teams identify what makes an idea different and choose a first experiment. Answer 12 questions in English or Arabic, compare your ratings with an independent review, and see where feasibility or customer demand needs more evidence.

## A cup, two cafés, one experiment

Imagine borrowing a reusable cup at one campus café and dropping it off at another on your way to class. Where is the innovation?

The chart above uses [Cup Loop](examples/cup-loop.json), a fictional example. The cup is familiar. The biggest change is getting two independent cafés to accept, wash and redistribute each other’s cups.

| Dimension | Question | Self-rating | Sample review |
| --- | --- | ---: | ---: |
| Product | What does the student receive? | 50 | 25 |
| Process | How do the cups make their way back? | 83 | **75** |
| Position | Does this reach a different customer? | 33 | 25 |
| Paradigm | Who owns the cups and covers the losses? | 75 | 50 |

**The first test** is to number 50 cups and track them for one week. Count how many come back to the other café and time each handoff. That tells the team whether a shared return network is worth building.

## Inside the workspace

- **Bilingual assessment.** Switch between English and Arabic with right-to-left navigation. The questions adapt to founders and company teams.
- **Visual comparisons.** Compare your ratings with the review on a four-axis radar, plot feasibility against demand risk, or compare up to three saved ideas with the current one.
- **Detailed reports.** Explore alternatives, evidence gaps, risks and an action plan. Check off experiments as you go.
- **Local drafts.** Pick up an assessment in the same browser and keep a portfolio of saved ideas.

The assessment draws on Tidd and Bessant’s 4Ps of innovation. Higher scores indicate a larger change. Demand and feasibility are separate questions. [See how the scores work](docs/architecture.md#scoring).

## Run locally

Use **Node.js 24+** and **pnpm 11**. The local preview requires no API key or database.

```sh
git clone https://github.com/ObadaZz33/RadVerity.git
cd RadVerity
pnpm install --frozen-lockfile
pnpm dev
```

Open [the assessment](http://127.0.0.1:5173/) or jump straight to [the Cup Loop report](http://127.0.0.1:5173/example). Choose **Charts → Risk & feasibility** to see how the team’s assumptions affect the proposed pilot.

The example is hand-written and available only in local preview. Generating a report for a new idea requires [server configuration](docs/architecture.md#runtime-configuration). Restart the preview to pick up source changes.

## Engineering

The React workspace handles the questionnaire and scoring in the browser. When a visitor presses **Finish**, the site saves the submission in D1, asks [Cloudflare Workers AI](docs/cloudflare.md) for an independent review and validates it before display. The review runs on the server without a desktop processor. A [bilingual classifier](docs/training.md) trained on 128 fictional examples uses Qwen embeddings to suggest one practical test. Llama 3.3 70B writes the report. The classifier matched 41 of 42 held-out experiment choices, including cases where it should skip a suggestion.

| Start here | Purpose |
| --- | --- |
| [Workspace](client/workspace.js) · [Bilingual copy](client/strings.js) | Assessment flow, scores and saved ideas |
| [Report viewer](public-site/report.js) | Report sections, charts and comparisons |
| [Worker](worker/router.js) · [Report schema](worker/report.js) | Routing, validation and provider integration |
| [Analyst](worker/cloudflare-report.js) · [Evaluation](docs/analysis-evaluation.md) | Rubric, evidence selection and fictional test cases |
| [Storage](worker/report-queue.js) · [Owner access](worker/owner.js) | Usage budget, private receipts and the owner archive |
| [Tests](tests/) · [Build](scripts/build-worker.mjs) | Scoring, rendering, storage, API behavior and bundle validation |

Run `pnpm check` to execute the tests, build the worker and verify the resulting application. The [architecture guide](docs/architecture.md) covers the build, database migrations, runtime bindings and the separate reference client.

## Data and privacy

Drafts and saved ideas live in browser storage. Pressing **Finish** sends the idea and answers to the site for analysis through Cloudflare. A private receipt gives access to that submission for seven days. The site owner can review submitted answers and reports in the [private archive](https://radverity.com/owner) after that period. The training scripts use fictional descriptions only. Use fictional examples in issues and keep receipts private.
