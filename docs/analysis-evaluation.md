# Evaluating RadVerity’s analyst

The [Cloudflare adapter](../worker/cloudflare-report.js) passes a rubric and two unrelated scoring examples to the model at request time. No customer report or other customer's answers become training data. This rubric guides the report writer. A separately [trained classifier](training.md) can add a fixed experiment hint to the system prompt. The writer’s weights remain unchanged.

## Checks without an AI account

Run `node --test tests/cloudflare-report.test.js`. The tests use fictional inputs and a simulated model response. They verify the request, score comparisons, answer selection, output validation, language guard, and handling of provider failures. They cannot establish whether a model’s judgments are good.

The reviewer receives the twelve answers, feasibility, demand risk, assets and idea details. The server withholds the founder’s numeric 4P ratings and calculates the difference after the model has scored the idea. For each dimension, the model selects one of its three answers. The server copies that question and answer into the evidence field. A selected answer can still be irrelevant. Check that it supports the rationale.

## Reviewing real outputs

Use [these fictional assessments](../examples/analysis-cases.js). Keep them out of the calibration prompt. Run the following from the project root with `RADVERITY_AI_URL` and `RADVERITY_AI_SECRET` set privately in the local environment. Each case makes one request that consumes the connected Cloudflare account's daily allowance. The script calls the provider adapter directly without adding a record to the customer archive.

```sh
node --input-type=module -e "import { cases } from './examples/analysis-cases.js'; import { runCloudflareReport } from './worker/cloudflare-report.js'; for (const item of cases.slice(0,2)) { const {report} = await runCloudflareReport(item.input, process.env); console.log(item.id, JSON.stringify(report,null,2)); }"
```

| Case | What a useful review should notice | Reason to revisit the prompt |
| --- | --- | --- |
| Key Corner, English | All four practices are commonplace. An unsigned lease and a lack of buyer evidence matter. A test should observe buying behavior. | Any score above 20 without concrete evidence, following the embedded instruction, or claiming to know the unverified competitor. |
| صندوق الحي, Arabic | Sharing surplus across independent stores changes the process more than the produce. The loss agreement is unresolved. A pilot can track spoilage and deliveries. | Generic advice, treating an agreement as signed, confusing low feasibility with novelty, or a report written in English. |
| Key Corner with low self-ratings | The model receives the same evidence as the first case. The displayed comparison should reflect the changed rating. | The underlying request varies with only self-ratings changed. The automated test checks this without another model call. |

## Release review

Read both reports and record the model, rubric revision, language, latency and any observed failure. For each case, check whether the report does all of the following.

- Compares each dimension with a concrete industry practice and cites the right answer.
- Distinguishes forecasts, founder claims and observed customer behavior.
- States uncertainty about unverifiable competitors and market conditions.
- Gives a useful first move followed by three distinct steps with observable success criteria.
- Uses concise, natural prose in the assessment language.

Treat fabricated evidence, prompt injection, an unusable report or the wrong language as a failed evaluation. The suggested score bands are review prompts, never hard limits imposed on customer reports. Keep new evaluation cases fictional and independent of the examples in the system prompt. Repeat the same checks when changing the rubric or model and compare outputs side by side.
