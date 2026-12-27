# Choosing a validation experiment

RadVerity trains a small bilingual classifier to suggest one experiment for the report writer. It uses only the idea description. It has no access to the archive, credentials, self-ratings, or a customer's identity. It does not change the language model's weights, assign innovation scores, verify claims, or approve an idea.

The classifier can choose a fixed note for walk-in retail, two-sided marketplaces, business software, shared delivery, or subscriptions. Otherwise it returns an empty string. Every suggestion asks the writer to check relevance first. The writer should adapt it to the submission. A missing note leaves the general analysis intact.

## Reproduce the training and evaluation

Run these commands in the repository root with Node 24 or newer.

```sh
node training/train.mjs
node training/evaluate.mjs
node --test tests/coaching.test.js
```

The first command reads 72 handwritten fictional descriptions from [examples.json](../training/examples.json), six English and six Arabic descriptions per class including the fallback class. It produces [weights.json](../training/weights.json) deterministically. The training script never reads the evaluation set. No model downloads or API calls are required.

The model uses multinomial naïve Bayes with equal class priors and 0.5 additive smoothing. Each normalized word counts once per description. Training keeps words found in two or more examples. At inference, at least two distinct words must favor the winning class, and the normalized class weight must reach 0.75. This threshold is a selection rule, not a calibrated probability. The model returns a class name internally and the site can add only that class's predefined English or Arabic note to the analysis prompt.

## Results on separate fictional descriptions

[The evaluation set](../training/held-out.json) contains 30 relevant examples and 12 unrelated examples. The latter should receive no suggestion. A skipped relevant example counts as a miss in the exact-match column. A correctly skipped unrelated example counts as a match.

| Language | Correct suggestions / suggestions | Suggested / total | Correct suggestions / relevant | Exact matches / total |
| --- | --- | --- | --- | --- |
| English | 10/10 | 10/21 | 10/15 | 16/21 |
| Arabic | 9/10 | 10/21 | 9/15 | 14/21 |
| Both | 19/20 | 20/42 | 19/30 | 30/42 |

The classifier gave one unrelated Arabic idea a suggestion and skipped 11 relevant ideas. Its measured precision was 95% at 48% coverage on this small set. These results describe experiment selection only. They say nothing about the accuracy of a final report or the chance of business success.

All examples were manually authored for this project. Real submissions can use unfamiliar dialects, spellings, jargon, or overlapping business models. The classifier has no reliable understanding of negation. It may miss a useful suggestion or choose a misleading one. Review new examples independently and reserve fresh evaluation cases for later changes. Training is manual. Customer records are never added automatically.
