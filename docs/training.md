# Choosing a useful first experiment

RadVerity trains a six-class model to choose a validation experiment from a founder’s description. A software team could compare a workflow against a spreadsheet. A retailer might count paying customers at a temporary stall before committing to rent.

## What learns from examples

[Qwen3 Embedding 0.6B](https://developers.cloudflare.com/workers-ai/models/qwen3-embedding-0.6b/) on Cloudflare Workers AI converts the description to 1,024 numbers. We train a linear classifier on those vectors and deploy [its weights](../cloudflare/experiment-model.json) with the AI Worker. The Qwen encoder and [Llama 3.3 70B report writer](https://developers.cloudflare.com/workers-ai/models/llama-3.3-70b-instruct-fp8-fast/) keep their original weights.

The classifier can select a walk-in retail test, a two-sided marketplace trial, a business software comparison, a shared delivery pilot or a subscription renewal test. A sixth class skips the hint. Only a fixed [English or Arabic suggestion](../worker/coaching.js) can enter the system prompt. The report writer still has to check whether the experiment fits the idea. The classifier has no access to scores, customer accounts or archived reports.

| Stage | Method |
| --- | --- |
| Training set | 128 fictional descriptions, 64 per language. Each experiment has 20 examples and 28 examples call for no suggestion. |
| Representation | Center the embeddings on the training mean and normalize each vector to unit length. |
| Fit | Minimize multiclass cross-entropy with L2 regularization using 120 full-batch gradient steps. |
| Selection | Four-fold cross-validation on the training set chooses the lowest tested threshold with at least 20 suggestions and 97% observed precision. This run selected 0.45. The score is a decision rule, not a calibrated probability. |
| Runtime | Use the quantized classifier rows. Skip the note below threshold or when the model selects the fallback class. Keep the original lexical hint if the embedding request fails, times out or would exceed the prompt limit. |

The [first 72 examples](../training/examples.json) also train the word-based fallback. The [additional 56](../training/semantic-examples.json) include paraphrases, colloquial Arabic and near misses. Both files are fictional. No customer data or report receipts enter training.

For a stronger match (a class share of at least 0.70), [a measurement check](../cloudflare/measure.js) looks at the proposed demand test. If the writer missed the relevant measure, the service adds a conditional suggestion in the requested language. For instance, offering free samples cannot demonstrate that customers will pay to renew. The check uses keywords, so it can miss a paraphrase. It never changes submitted evidence or scores.

## Evaluation on separate descriptions

[These 42 examples](../training/held-out.json) include 30 cases with a target experiment and 12 where the correct action is to skip. The evaluation script checks for duplicates across the sets. The threshold and weights were fixed before this evaluation.

| Selector | Language | Correct suggestions / issued | Correct suggestions / relevant | Correct decisions / all |
| --- | --- | ---: | ---: | ---: |
| Word-based fallback | Both | 19/20 | 19/30 | 30/42 |
| Qwen + trained classifier | English | 14/14 | 14/15 | 20/21 |
| Qwen + trained classifier | Arabic | 15/15 | 15/15 | 21/21 |
| **Qwen + trained classifier** | **Both** | **29/29** | **29/30** | **41/42** |

The new model skipped one relevant English example. It correctly skipped all 12 unrelated ideas. The two systems used different training set sizes, so the improvement cannot be attributed to the encoder alone. This small test measures experiment selection. It does not measure report accuracy, innovation scores or business outcomes. Mixed business models, negation and unfamiliar dialects can still cause errors. Use fresh fictional cases for future comparisons.

## Reproduce the result

Use Node.js 24.2 or newer. For the two semantic commands, supply `CLOUDFLARE_ACCOUNT_ID` and `CLOUDFLARE_API_TOKEN` with Workers AI access in the shell environment. They call the embedding model and use the account’s [daily allocation](https://developers.cloudflare.com/workers-ai/platform/pricing/). The site and CI use the checked-in weights and need no training credentials. Never commit keys or real customer examples.

```sh
node training/train-semantic.mjs
node training/evaluate-semantic.mjs
pnpm check
```

The first command rewrites the classifier file. The second reads it and prints both systems’ metrics. Hosted model revisions and numeric precision can change results. Review the diff and the [report evaluation guide](analysis-evaluation.md) before deploying. The independent AI Worker bundles the weights, so a GitHub commit alone cannot change predictions in production.

To reproduce the offline fallback, run `node training/train.mjs` followed by `node training/evaluate.mjs`. That multinomial naïve Bayes model uses normalized words, equal class priors and 0.5 smoothing. It requires two supporting words and a relative class weight of at least 0.75.
