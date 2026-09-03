# Active learning and what-to-translate-next selection

## The idea in one line

Choose the order carefully: pick the verses whose human translation will teach the
model the most, so each hour of translator time buys the largest jump in quality.

## What it is

Active learning selects, from a pool of untranslated text, the sentences most worth
getting a human to translate next. Instead of translating in book order or at
random, we translate the most informative verses first, retrain, and repeat. The
usual selection signals are model uncertainty (where the model is least confident)
and diversity (covering as much new vocabulary and structure as possible).

## How it works

Score every untranslated verse for how much it would help if we had its
translation, send the top ones to a translator, add the results to training, and
retrain. The scoring can use the model's own uncertainty, a reference-free quality
estimator, or a diversity measure that favours verses with unseen words. The loop
repeats as the budget allows.

## What the literature shows

- **Good selection beats random by a wide margin.** Using COMET-QE, a
  reference-free quality metric, to choose sentences beat random selection and
  round-trip methods by up to 5 BLEU: 20k selected sentences on a 30k baseline
  ([Chimoto & Bassett, 2022](https://arxiv.org/pdf/2210.15696)).
- **Phrase-level selection saves effort** by asking for only the informative part
  of a sentence rather than the whole thing, which matters when annotators are few.
- **The gains are largest under a tight annotation budget**, which is the case for
  endangered and low-resource languages with few translators.

## How it fits our closed-text, ultra-low-resource case

Our text is closed and translated by people over time, so the order is a real lever
we control. Two uses fit:

- **Bootstrap order.** Rather than always drafting the next book in sequence, draft
  and human-correct the verses that would most improve the model first, so later
  books start from a stronger model.
- **Where to spend checking effort.** Point translators at the verses the model is
  least sure about, so limited checking time goes where drafts are weakest.

This is more about getting more quality per hour of human effort than about a
higher ceiling. For a project measured in translator years, that can matter as much
as a model change.

## Could it beat, or complement, NLLB fine-tuning?

It complements any model, NLLB included, by improving the data and the order rather
than the architecture. It will not by itself push a language over the useful line,
but it can get there sooner and with less human effort, and it is cheap to test in
simulation on languages where we already hold the whole Bible.

## Risks and open questions

- **It changes workflow, not just modelling.** Translators have their own reasons
  for book order (audience, project needs), so any reordering has to respect those.
- **Selection cost.** Scoring every verse each round adds compute, though small
  next to training.
- **Measured in effort, not only chrF3.** The payoff is quality per unit of human
  work, which needs a different evaluation than a single score.

## How it relates to what we have already tried

We have not used active learning in the series so far. It sits alongside the
validation-set policy we agreed: both are about spending a fixed amount of held-out
or human-labelled data well. It is worth a simulation study on a fully-translated
language before proposing any change to how real projects order their work.

## Sources

- [Chimoto & Bassett, 2022: COMET-QE and Active Learning for Low-Resource Machine Translation](https://arxiv.org/pdf/2210.15696)
- [Onception, 2023: Active Learning with Expert Advice for Real-World MT](https://direct.mit.edu/coli/article/49/2/325/114185/Onception-Active-Learning-with-Expert-Advice-for)
- [Cost-Effective Training in Low-Resource Neural Machine Translation, 2022](https://arxiv.org/pdf/2201.05700)

## Adversarial review: the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **Wrong problem shape** (fatal). Active learning exists to save annotation under a
  budget by leaving low-value items untranslated. But we translate the whole closed
  canon eventually, in an order set by the translation project, and we must deliver
  coherent running books. So selection can only reorder human effort, never reduce
  it, and cannot hand a translator a usable product made of scattered "informative"
  verses. The premise the idea rests on has no target to act on here.
- **Both selection signals fail at once** (serious). The method offers two
  acquisition signals, and in our regime both break: COMET-QE is built on an encoder
  whose own card says results for uncovered languages are unreliable, and our
  targets are unseen; the fallback, model uncertainty, is unreliable for a model fit
  on a few hundred verses (the cold-start case).
- **The one on-regime study shows it loses to random** (serious). Run at 100 and 500
  samples, active learning beat random in only 7 of 54 configurations, all by under
  2 chrF, and ordering explained most of the variance
  ([Flores et al., 2026](https://arxiv.org/abs/2604.08977)). That is our data scale,
  on better-resourced languages than ours.
- **The headline 5-BLEU win came from conditions we lack** (serious). It selected
  20k sentences from a clean 50k pool on a 30k baseline for languages the encoder
  had seen ([Chimoto & Bassett, 2022](https://arxiv.org/abs/2210.15696)): a seen-language,
  large-clean-pool, from-scratch setup none of which holds for us.

**Where this leaves it.** The structural mismatch is decisive: selection cannot
reduce effort or deliver books. It rates the case against as *undercuts-strongly*
and suggests a move **from Tier 3 to Tier 4**. See the README for the consolidated
re-ranking proposal.
