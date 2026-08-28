# Pivot and bridge translation

## The idea in one line

When we have little or no direct source-to-target data, translate through a
related high-resource language in the middle: source to pivot, then pivot to
target.

## What it is

Pivoting splits one hard translation into two easier ones. Instead of going
straight from the source language to the target, we route through a pivot (or
bridge) language that has more data on both sides. The classic form uses two
separate models chained together; newer forms share one multilingual model and
use a bridge language during training rather than at inference.

## How it works

The simplest version runs two models in a row: source to pivot, pivot to target.
More useful for us is pivoting inside a multilingual model, where a related
bridge language shapes a shared representation so the low-resource direction can
borrow from it. The choice of pivot is the key decision — a pivot closely
related to the target transfers more.

## What the literature shows

- **Pivoting through a related language beats a plain multilingual baseline.**
  Pivot-based transfer between non-English pairs reported gains of around 9 BLEU
  over a multilingual baseline, and about 2 BLEU over naive two-model pivoting
  ([Kim et al., 2019](https://arxiv.org/abs/1909.09524)).
- **It helps most when there is no direct data.** A zero-shot English-Assamese
  system built on pivoting and embedding alignment reached 28.65 BLEU, about 7.5
  points over a direct baseline
  ([Assamese pivot study, 2026](https://www.nature.com/articles/s41598-026-44209-w)).
- **Error propagation is the main weakness.** Mistakes in the first step feed into
  the second, so the two-model form is fragile; the quality depends on how related
  the pivot is to the target
  ([Ranathunga et al., 2023 survey](https://arxiv.org/pdf/2106.15115)).

## How it fits our closed-text, ultra-low-resource case

Pivoting is a partial fit, because NLLB already does much of what pivoting was
invented for: it is trained across hundreds of languages at once, so it can
translate directions it never saw directly by sharing a multilingual space.
Explicit two-model pivoting on top of that mostly adds error propagation.

Where it could still help us is when the target has one clearly closest relative
that NLLB handles well. Drafting through that relative — rather than from English
or a distant source — may carry more of the content. But this is close to what we
already do when we pick the best-aligned source, and to the related-language
transfer idea.

## Could it beat, or complement, NLLB fine-tuning?

I would treat this as a minor complement, not a route to a better system on its
own. The multilingual pivoting effect is already inside NLLB. The one experiment
worth running is drafting a book through the target's closest high-resource
relative and comparing it with drafting from our usual source, to see whether the
extra relatedness beats the extra error.

## Risks and open questions

- **Error propagation.** Two chained models compound mistakes.
- **Overlap with what we have.** Much of the benefit is already provided by NLLB's
  multilingual training and by choosing a related source.
- **Pivot choice.** A poorly related pivot can be worse than going direct.

## How it relates to what we have already tried

Our multi-source fusion uses many source languages at once, which is a stronger
use of several languages than routing through a single pivot in sequence. If
several related renderings help more than one bridge, fusion already captures
that. Pivoting is mainly interesting here as a baseline to compare fusion against.

## Sources

- [Kim et al., 2019 — Pivot-based Transfer Learning for NMT between Non-English Languages](https://arxiv.org/abs/1909.09524)
- [Assamese pivot study, 2026 — Zero-shot English-Assamese NMT via pivot-based cross-lingual embedding alignment](https://www.nature.com/articles/s41598-026-44209-w)
- [Dabre et al., 2021 — Simultaneous Multi-Pivot NMT](https://arxiv.org/pdf/2104.07410)
- [Ranathunga et al., 2023 — Neural Machine Translation for Low-Resource Languages: A Survey](https://arxiv.org/pdf/2106.15115)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **It reshuffles the easy side and never touches the bottleneck** (fatal). A pivot
  pipeline is source → pivot → target, and the only hard step, pivot → target,
  needs a model trained on target-side data — the same few-hundred-verse corpus a
  direct NLLB fine-tune already uses. Pivoting buys nothing on the hard side and
  adds an extra error stage on top of the same weak decoder
  ([Haddow et al., 2021](https://arxiv.org/abs/2109.00486)). The steelman —
  bridging through a close relative rather than English — collapses into the
  alignment-based source selection we already do, minus a hop.
- **NLLB already bridges implicitly** (serious). Our production model routes
  hundreds of languages through shared representations; its zero-shot directions
  lose only about 4 chrF++ ([NLLB, 2022](https://arxiv.org/abs/2207.04672)).
  Wrapping an external two-model pivot around it re-adds the cascade NLLB was built
  to avoid.
- **Cascade errors hit proper nouns worst** (serious). Chained models compound
  errors, and the tokens that survive worst are rare content tokens — the names and
  places Bible drafts most need, and which chrF penalises.

**Where this leaves it.** The method keeps value only as the comparison baseline the
writeup already calls it. It rates the case against as *undercuts-strongly* and
recommends the idea **stays in Tier 4**. See the README for the consolidated
re-ranking proposal.
