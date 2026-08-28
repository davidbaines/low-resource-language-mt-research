# Literature survey: better MT for low-resource Bible translation

This folder collects the survey asked for in [research.md](research.md): a broad
read of the literature for methods that could become a practical MT system for
low- and ultra-low-resource languages, and beat or complement our
current production baseline of fine-tuning NLLB-1.3B with silnlp.

There is one file per idea in markdown, each file covers what the method is, how it works,
what the literature reports and includes citations. It also covers how the method fits
our closed-text MT use case. There's an estimation or guess about whether it could 
produce better results than NLLB fine-tuning and a description of how it relates to what we
have already tried: i.e. the multi-source fusion, interlingua, family-transfer and 
same-script experiments.

`lrmt-survey.mjs` is the research workflow used to scope the survey, kept
here as a permanent copy. `lrmt-adversarial.mjs` is the workflow that built the
case against each idea (see the "Adversarial review" section below).

## The ideas, ranked for our closed-text case

Ranked by how promising each looks for our closed-text, ultra-low-resource
setting, in four tiers. This ordering reflects the adversarial review below.

### Tier 1. Most promising, and closest to what we already run

1. **[Related-language and language-family transfer](related-language-transfer.md)**
    Confirms our best-aligned-source heuristic and adds multi-stage
   fine-tuning and family grouping.

### Tier 2. Cheap and low-risk, but an operational win more than a quality one

2. **[Parameter-efficient fine-tuning and continued pretraining of NLLB](peft-adapters-continued-pretrain.md)**
   Adapters and LoRA adapt NLLB cheaply and overfit less on a few hundred verses.
   Continued pretraining plus vocabulary extension to try to add an unseen
   language. Our graft experiment result shows that adapters alone will not add a new language.

### Tier 3. Conditional or composable value after the case against

3. **[Lexicon induction, word-alignment priors and terminology constraints](lexicon-alignment-constraints.md)**
   The goal here is adequacy and consistency gains, especially forcing agreed renderings of
   key terms. Uses the word alignments we already compute.
4. **[Reranking and quality estimation](reranking-quality-estimation.md)**
   Draft several candidates and keep the best; a cheap inference-time lift that
   pairs naturally with multi-source drafting, plus a confidence signal for
   checking.
5. **[Character-, byte- and subword-level modelling](char-byte-subword-models.md)**
   For morphologically rich or awkward-script targets where NLLB's tokeniser limits
   the performance. Subword regularisation should be quick to test.
6. **[Retrieval-augmented and translation-memory MT for a closed text](retrieval-augmented-closed-text.md)**
   This attempts to make use of the Bible corpus in hundreds of languages. Cheap, and runs on top of an NLLB fine-tune.
7. **[LLM in-context learning: few-shot and grammar-book prompting](llm-in-context-learning.md)**
   MTOB shows the ceiling is higher than I had assumed. Best bet for targets
   where NLLB does poorly (new or out-of-distribution languages, perhaps like our Goofa
   results that were so much better than expected).

### Tier 4. Lowest priority for our setting

8. **[Named-entity handling and transliteration](named-entity-transliteration.md)**
   An attempt to fix the incorrect or inconsistent inferrence of names.
9. **[Script and orthography transfer](script-orthography-transfer.md)**
   Enable related-language transfer across scripts by transliterating a
   related language that is in another script into the same script as the target.
   Then add it to the same-script pool of training sources.
10. **[Active learning and what-to-translate-next selection](active-learning-verse-selection.md)**
    Make use of the translator's efforts by choosing informative verses first as that should
    improve the next model most for the effort.
11. **[Back-translation and synthetic data augmentation](back-translation-augmentation.md)**
    Commonly used technique, but a weak fit: ultra-low-resource has almost no
    monolingual target text, which is what back-translation runs on. Forward
    translation and self-training are variants that might work.
12. **[Pivot and bridge translation](pivot-bridge-translation.md)**
    This is largely subsumed by NLLB's multilingual training, and two-model pivoting adds
    error propagation. Mainly a baseline to compare fusion against.
13. **[Bitext mining and parallel-sentence retrieval](bitext-mining.md)**
    This is a utility: our Bible is already aligned, so its value is bringing
    in stray data and acting as the retriever behind the retrieval and reranking ideas (6 and 4).

## How the ideas fit together

Several of these could be implemented together and the adversarial review narrowed
the list of those that could be stacked. Options are: fine-tune NLLB on a well-aligned related source (1),
using adapters so the NLLB base stays frozen and only a low-rank adapter is trained
(2) since that is much quicker and smaller, and could retain approximately equal quality
compared with a full fine-tune. Add cheap, low-risk extras where they help:
subword regularisation (5), training-time dictionary augmentation and key-term
consistency (3), and reranking of multi-source drafts (4). The from-scratch and
retrieval routes (6) and the LLM route for unseen targets (7) are weaker than the
first survey suggested; the Tier 4 methods are mainly baselines to compare against.

## Adversarial review: findings and applied re-ranking

A second pass built the strongest *case against* each idea for our setting (see the
"Adversarial review" section at the foot of each idea file, and the workflow in
`lrmt-adversarial.mjs`). It did not re-check the numbers; it looked for reasons each
method may not beat fine-tuned NLLB in the closed-text, ultra-low-resource case.
David approved the re-ranking on 2026-07-30, so the tier list above now reflects it.
The findings below record what the pass concluded, idea by idea.

- **Related-language transfer**: *undercuts-partly*. The safe core (pick a
  well-aligned related source, fine-tune NLLB) survives because it is essentially
  production practice; the superlative framing and the family-grouping add-on take
  the damage. **Stays Tier 1.**
- **PEFT / adapters / continued pretraining**: *undercuts-partly*. Real value is
  operational (one base plus tiny adapters across the fleet), not a quality win;
  continued pretraining has no monolingual text to use here. **Down 1 → 2.**
- **Lexicon and terminology constraints**: *undercuts-strongly*, but a training-time
  augmentation branch and cross-book key-term consistency survive. **Down 2 → 3.**
- **Reranking / quality estimation**: *undercuts-partly*; a symmetric add-on NLLB
  gets for free, but it composes with multi-source drafting. **Down 2 → 3.**
- **Char/byte/subword**: *undercuts-strongly*; only subword regularisation survives
  as a cheap tweak. **Down 2 → 3.**
- **Retrieval-augmented**: *undercuts-strongly*; empty target-side datastore for the
  new book's content; a narrow fluency-polish niche remains. **Down 1 → 3.**
- **LLM in-context learning**: *undercuts-strongly*; grammar-book headline refuted,
  contamination and confabulation; a squeezed niche on seen languages remains.
  **Down 2 → 3.**
- **Named-entity handling**: *undercuts-strongly* (fatal: fixes spelling, not the
  content error we lose on); recurring-name consistency survives as a post-editor
  aid. **Down 3 → 4.**
- **Script / orthography transfer**: *undercuts-strongly*; its one home is the
  from-scratch regime we already measured losing to NLLB. **Down 3 → 4.**
- **Active learning**: *undercuts-strongly* (fatal: the closed canon is all
  translated eventually in a project-set order, so selection cannot reduce effort).
  **Down 3 → 4.**
- **Back-translation**, **pivot / bridge**, **bitext mining**: *undercuts-strongly*;
  the pass confirms all three at the floor. **Stay Tier 4.**

Reconciling those across all thirteen (the per-idea tier calls are not calibrated
against each other, so I ordered them together rather than applying each in
isolation), the applied ranking is:

- **Tier 1:** related-language transfer.
- **Tier 2:** PEFT / adapters / continued pretraining.
- **Tier 3:** lexicon and terminology constraints; reranking / quality estimation;
  char/byte/subword (the subword-regularisation slice); retrieval-augmented; LLM
  in-context learning.
- **Tier 4:** named-entity handling; script / orthography transfer; active learning;
  back-translation; pivot / bridge; bitext mining.

## A note on the numbers

Scores quoted from papers are on their own benchmarks and metrics. Reported chrF
is not identical to our chrF3, and reported BLEU is not comparable at all. 
We'll create our own scores during testing. The ideas are drawn from a single web 
search per idea without any adversarial verification. 
