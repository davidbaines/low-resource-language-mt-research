# Reranking and quality estimation

## The idea in one line

Generate several candidate translations of a verse and keep the best one, chosen by
a quality-estimation metric or by agreement among the candidates, instead of
trusting the model's single first guess.

## What it is

A model's top-scoring output is often not its best. Reranking generates many
candidates and picks a better one after the fact:

- **Quality-estimation (QE) reranking** scores each candidate with a reference-free
  metric (such as COMET-Kiwi) and keeps the highest.
- **Minimum Bayes risk (MBR) decoding** picks the candidate that most agrees with
  the others under a similarity metric — a consensus choice rather than the most
  probable one.

## How it works

Sample a set of candidate translations for each verse, then score them. QE reranking
scores each on its own; MBR compares them against each other and keeps the one
closest to the rest. Either way the final output is chosen by a quality measure, not
by raw model probability. The same scores also flag verses where every candidate is
weak, which points human checking at the shaky drafts.

## What the literature shows

- **Quality-aware decoding beats plain decoding** by choosing among candidates with
  a learned metric ([Fernandes et al., 2022](https://arxiv.org/abs/2205.00978)).
- **MBR with neural metrics improves quality** over standard beam search
  ([Freitag et al., 2022](https://arxiv.org/abs/2111.09388)).
- **The strongest systems already rely on this.** The top WMT24 system sampled 100
  candidates per input from a large model and reranked them
  ([Calibrating Translation Decoding with QE, 2025](https://arxiv.org/pdf/2504.19044)).
- **MBR and QE reranking are close** — neither is a clear winner over the other, and
  both add cost at inference.

## How it fits our closed-text, ultra-low-resource case

This is a cheap boost that sits on top of whatever model we run, and it connects to
two things we already have.

- **Multi-source drafts to rerank.** We can draft the same verse from several
  sources and let reranking or MBR pick the best, which is a lighter alternative to
  training on fused sources.
- **Confidence for checking.** The QE scores tell us which verses to send to a
  translator first, which ties into the active-learning idea.

## Could it beat, or complement, NLLB fine-tuning?

A complement, not a new system. It gives a modest, reliable lift at drafting time
for the cost of extra sampling, and it produces a confidence signal we can use
elsewhere. Worth adding once a base model is in place.

## Risks and open questions

- **The QE metric needs to know the language.** COMET-style metrics are themselves
  trained on data that may not cover our low-resource targets, so their scores may
  be unreliable for exactly the languages we care about. This is the main thing to
  check before relying on it.
- **Inference cost.** Sampling and scoring many candidates is slower, though only at
  drafting time.
- **Metric gaming.** Reranking to a metric can push outputs towards what the metric
  likes rather than what is correct.

## How it relates to what we have already tried

This is a natural partner to multi-source fusion: fusion combines sources during
training, while reranking lets us draft from each source and pick the best at
inference — cheaper, and easy to compare against fusion head-to-head. The confidence
scores also feed the active-learning loop for deciding what to check.

## Sources

- [Fernandes et al., 2022 — Quality-Aware Decoding for Neural Machine Translation](https://arxiv.org/abs/2205.00978)
- [Freitag et al., 2022 — Minimum Bayes Risk Decoding with Neural Metrics of Translation Quality](https://arxiv.org/abs/2111.09388)
- [Calibrating Translation Decoding with Quality Estimation on LLMs, 2025](https://arxiv.org/pdf/2504.19044)
- [MBR and QE Finetuning: Distillation of the Best and Most Expensive Decoding Methods, 2023](https://arxiv.org/pdf/2309.10966)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **A symmetric add-on cannot move the comparison** (serious). Reranking is a
  decoding-time wrapper over any model. Whatever lift it gives our challenger,
  fine-tuned NLLB gets the same lift for free by sampling and reranking too. Beating
  NLLB needs a *differential* advantage, and none is shown; the honest effect is
  small and only becomes significant at large candidate counts
  ([Eikema and Aziz, 2021](https://arxiv.org/abs/2108.04718)), which a weak low-data
  model cannot usefully produce.
- **No valid utility metric for unseen languages** (serious). Neural QE (COMET and
  kin) is documented as unreliable for uncovered languages, and our targets are
  often unseen; a chrF-family utility then inflates same-family scores and can nudge
  a number across the 40 bar without a real quality change
  ([Kovacs et al., 2024](https://arxiv.org/abs/2411.03524)) — a false win that human
  revisers would reverse.
- **Reranking only reorders existing candidates** (serious). It cannot supply the
  correct name or number if every candidate got it wrong, and a weak model's
  candidates differ mostly by punctuation. It can even prefer a fluent hallucination
  the metric likes ([Müller and Sennrich, 2021](https://arxiv.org/abs/2105.08504)) —
  our documented content-error failure.

**Where this leaves it.** The method delivers a genuine small, safe lift and
composes with multi-source drafting, so it is not worthless — but as a route to
beating NLLB it is mispositioned. It rates the case against as *undercuts-partly*
and suggests a move **from Tier 2 to Tier 3**. See the README for the consolidated
re-ranking proposal.
