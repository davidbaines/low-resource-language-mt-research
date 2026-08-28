# Related-language and language-family transfer

## The idea in one line

Use a related, higher-resource language: train on it first (or alongside),
then specialise on the low-resource target, so the target inherits structure it
does not have the data to learn on its own.

## What it is

This is the oldest and best-established route in low-resource MT, and it is close
to what we already do in production when we pick the source Bible with the highest
alignment. The literature splits it into a few moves:

- **Parent-child transfer.** Train a model on a high-resource pair (the parent),
  then continue training on the low-resource pair (the child). The child starts
  from useful weights instead of noise (Zoph et al., 2016).
- **Family grouping.** Train one model over a group of related languages so they
  share what they have in common, rather than lumping unrelated languages together
  and running out of capacity.
- **Multi-stage fine-tuning.** First fine-tune on a mix of the rich and poor pair,
  then fine-tune again on the poor pair alone, so the model transfers before it
  specialises.

NLLB itself is built on this principle, which is why fine-tuning it is our current
baseline. The question here is what more the literature offers on top of that.

## How it works

The key choice is which parent or family to use. The consistent finding
is that relatedness is the single most important factor: a related parent gives
high vocabulary overlap and shared structure, and that is what makes the transfer
work. Beyond picking one parent, the field has shown gains from using several
related parents in turn (multi-round transfer) and from grouping a whole family so
the shared signal is pooled rather than diluted.

## What the literature shows

- **Relatedness is the strongest lever.** Across transfer-learning studies, the
  relationship between parent and child languages is repeatedly identified as the
  most crucial factor; a linguistically similar parent gives high vocabulary
  overlap and more meaningful cross-lingual embeddings
  ([Ranathunga et al., 2023 survey](https://arxiv.org/pdf/2106.15115)).
- **A related parent can add several BLEU.** In parent-child experiments,
  English-Estonian improved from 17.03 BLEU alone to 19.74 with a related parent,
  and to 20.41 with the best-chosen parent
  ([Kocmi and Bojar, 2018](https://arxiv.org/pdf/2001.01622)).
- **Grouping by family beats one big multilingual pool.** When unrelated languages
  share the same parameters, capacity runs short and quality drops. Language-family
  adapters — a small module trained per family on top of a frozen model — recover
  quality cheaply ([Chronopoulou et al., 2023](https://arxiv.org/pdf/2209.15236)).
- **Typological similarity, not just genetic family, helps.** Choosing a
  high-resource helper by typological features improves low-resource pairs
  ([2025 cross-linguistic transfer study](https://arxiv.org/pdf/2501.00045)).
- **Multi-stage and multi-round fine-tuning help.** Fine-tuning on mixed
  rich-plus-poor data before specialising, and cycling through several
  high-resource parents, both beat a single parent-child step.

## How it fits our closed-text, ultra-low-resource case

This is the method we already rely on, so the value of the survey is in the
refinements we are not yet using:

- Our production step picks one source Bible by alignment. The literature says a
  single best parent is good, but a small family of related sources, used in
  stages or pooled, tends to be better. This lines up with our own multi-source
  fusion result.
- Family grouping directly explains our in-house finding that breadth hurts at
  fixed capacity (74 languages on a 210M model underfit). The fix the literature
  proposes is not "more languages" but "the right related group," which is exactly
  what our family-transfer and same-script series are testing.
- Because the Bible is aligned by verse across the whole corpus, we can measure
  relatedness directly from the data (we already rank sources by eflomal
  alignment) rather than relying on a family tree, which may matter for languages
  whose genetic classification is uncertain.

## Could it beat, or complement, NLLB fine-tuning?

This is the most likely near-term win, because it improves the baseline rather
than trying to replace it. Our own head-to-head showed NLLB-1.3B beating
from-scratch closed-text models on almost every book, so the productive question
is whether better parent and family choices can make our NLLB fine-tune itself
stronger, rather than whether we can beat NLLB from scratch. Multi-stage fine-tuning over a related
family, and family adapters for the cases where full fine-tuning overfits, are
both cheap to try on the system we already run.

## Risks and open questions

- **Picking the wrong parent hurts.** An unrelated or badly aligned parent can
  transfer noise. Our eflomal ranking is the guard here.
- **Diminishing returns near NLLB.** NLLB already saw many of these languages, so
  the headroom from adding a related parent may be smaller than the from-scratch
  numbers above suggest. The honest test is our own SOTA comparison harness.
- **Capacity.** Bigger related groups help only up to the model's capacity; past
  that, grouping or adapters are needed, not more data.

## How it relates to what we have already tried

This is the method our family-transfer and same-script series are built on, so the
survey mostly confirms the design. The two refinements worth pulling in are
multi-stage fine-tuning (mix then specialise) and family adapters as a
parameter-efficient alternative to full fine-tuning — both of which sit naturally
on top of the NLLB baseline rather than competing with it.

## Sources

- [Zoph et al., 2016 — Transfer Learning for Low-Resource Neural Machine Translation](https://aclanthology.org/D16-1163/)
- [Kocmi and Bojar, 2018 — Trivial Transfer Learning for Low-Resource NMT](https://arxiv.org/pdf/2001.01622)
- [Chronopoulou et al., 2023 — Language-Family Adapters for Low-Resource Multilingual NMT](https://arxiv.org/pdf/2209.15236)
- [Ranathunga et al., 2023 — Neural Machine Translation for Low-Resource Languages: A Survey](https://arxiv.org/pdf/2106.15115)
- [2025 — Cross-Linguistic Transfer from Typologically Similar High-Resource Languages](https://arxiv.org/pdf/2501.00045)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for published critiques and failure
modes, and for reasons the reported gains might not carry over to our closed-text,
ultra-low-resource case. The main points, strongest first:

- **The honest comparison is thinner than it looks** (serious). The lever is
  transfer from a related, higher-resource language, but in our world the related
  language is usually itself Bible-only — the same size and the same narrow
  register as the target. And NLLB is already pretrained across the target's
  family, so much of the shared signal a related-donor stage would add is already
  in the weights. The real comparison is not transfer versus from-scratch (which
  transfer wins easily) but a related-language stage versus just fine-tuning NLLB
  on the target Bible, and that margin is small.
- **Same family does not guarantee a usable result** (serious). Two languages of
  the same Tupí-Guaraní family, fine-tuned with comparable data, scored chrF about
  40 and about 67; the authors ruled out model choice, size and data amount, and
  put the difference down to structural complexity
  ([Gonçalves et al., 2025](https://arxiv.org/abs/2511.22482)). Relatedness did not
  decide whether the hard target cleared the useful bar.
- **Family grouping dilutes capacity, and we saw this in-house** (moderate).
  Pooling more languages at a fixed 1.3B budget helps in moderation, then degrades
  the language we care about ([Chang et al., 2024](https://arxiv.org/abs/2311.09205));
  our own "breadth hurt at fixed capacity" is the same result, and we cannot scale
  the model out of the trade-off.
- **Donor bleed-through** (moderate). Related Bibles share script and vocabulary,
  so transfer can import the donor's spelling of names and key terms — fluent
  output with wrong content, the failure our frozen-interlingua run already showed.

**Where this leaves it.** The safe core survives, because "pick a well-aligned
related source and fine-tune NLLB" is essentially what we already do in production.
What the pass undercuts is the superlative framing ("the strongest lever", "the
most likely near-term win") and the novel add-ons (multi-stage, family grouping).
It rates the case against as *undercuts-partly* and suggests the idea **stays in
Tier 1** — though if the tier were meant to grade only the distinctive new
machinery, a soft move to Tier 2 would be fair. See the README for the
consolidated re-ranking proposal.
