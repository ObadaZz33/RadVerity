# Running RadVerity with Workers AI

## What happens on Finish

The browser creates a random receipt and keeps it on the visitor's device. The site validates the submission, saves it in the existing D1 database and stores a hash of the receipt. The site calls a second Worker over HTTPS. Only this second Worker has the Workers AI binding. It verifies the shared secret, uses Qwen3 Embedding 0.6B with a trained RadVerity classifier to choose an experiment, and calls Llama 3.3 70B Instruct FP8 Fast to write the report. No desktop task or separate visitor login is needed.

The [analyst](../worker/cloudflare-report.js) uses the four dimensions, compares with ordinary practice, asks for the most relevant answer in each dimension and requests measurable tests. The site inserts the selected answers verbatim, checks the output and calculates the comparison against self-ratings. The founder's numeric self-ratings stay out of the model prompt. Read about [the experiment selector](training.md) and [how to evaluate the reports](analysis-evaluation.md).

## Server configuration

1. Deploy [the AI Worker](../cloudflare/analysis.js) to your Cloudflare account with the [provided configuration](../cloudflare/wrangler.jsonc). Use a dedicated Worker. From the repository root run `npx wrangler deploy --config cloudflare/wrangler.jsonc`. It refuses inference until the secret is configured.
2. Generate a long random secret in a password manager. Use `npx wrangler secret put RADVERITY_AI_SECRET --config cloudflare/wrangler.jsonc` and enter it at the prompt. Keep it out of Git, browser code, command arguments and logs.
3. Configure the [site](architecture.md#runtime-configuration) with its existing migrated D1 binding `DB`. Set `REPORT_MODE=cloudflare`, `RADVERITY_AI_URL` to the Worker's HTTPS URL ending in `/analyze`, and `RADVERITY_AI_SECRET` to the matching secret. Set `RADVERITY_OWNER_EMAIL` to the single verified email used to sign in to Sites. Store the email and secret privately.
4. Build with `pnpm check` and deploy the site. Only run the site behind a trusted gateway that strips client-supplied identity headers and supplies authenticated Sites user ID and email. The public AI Worker must never have the database binding.
5. Check that visiting `/owner` signed out requires sign-in, that a non-owner is denied and that a fictional assessment appears in the signed-in owner's archive. Avoid publishing receipts, submissions or screenshots with real data.

## Access and recovery

The owner signs in with ChatGPT at [the archive](https://radverity.com/owner). The archive lists submitted assessments, including incomplete jobs. Select an entry to inspect the answers and any completed report. The same owner check applies to privileged MCP tools. If the explicit owner setting is absent, a single configured MCP administrator can be used. A list of email addresses is rejected.

A visitor receipt works for seven days. The owner archive has no automatic expiry. Past reports survive the switch. Old pending desktop jobs are never automatically forwarded to Cloudflare. Their visitors need to submit again. A new Cloudflare request can recover once after an interrupted 115-second processing lease. A failed analysis preserves the answers. No paid backup provider is called in Cloudflare mode.

## Daily usage

Cloudflare's [Workers AI allowance](https://developers.cloudflare.com/workers-ai/platform/pricing/) is shared across the account. The site budgets 8,000 neurons per UTC day. It reserves 1,320 before each analysis, then reconciles the reservation against the combined usage of the embedding and generation calls. A missing embedding usage value counts as eight neurons. Missing generation usage, generation failures and interruptions keep the reservation. If there is too little remaining for another reservation, new reports stop until the next UTC day. This limit does not include other Workers, direct API tests or other Cloudflare products. Recheck pricing and the reservation before changing the model, prompt size, or generation limit. A paid account can incur overages if total usage exceeds its allowance.
