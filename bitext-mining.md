# Bitext mining and parallel-sentence retrieval

## The idea in one line

Use multilingual sentence embeddings to find and align parallel sentences
automatically — to bring in any extra parallel data that exists, and to power
verse-similarity lookups.

## What it is

Bitext mining embeds sentences from two languages into a shared space and pairs the
ones that sit closest, so parallel sentences can be extracted from unaligned or
comparable text. The standard tools are LASER3 and LaBSE, the same family of
embeddings NLLB used to build much of its training data (Heffernan et al., 2022;
Feng et al., 2022).

## How it works

Encode every candidate sentence on both sides, then pair those whose embeddings are
close under a margin-based score. For us the verses are already aligned, so the
mining step is not needed for the Bible itself. The useful parts are the embeddings
underneath: they can align translations that are not yet in verse-per-line form,
pull in non-Bible parallel text where any exists, and measure how similar two verses
are for retrieval and source selection.

## What the literature shows

- **Distilled multilingual embeddings mine usable parallel data across hundreds of
  languages** ([Heffernan et al., 2022](https://arxiv.org/pdf/2205.12654)).
- **The embeddings are weak on genuinely unseen languages.** Zero-shot alignment can
  fall below 2% for a language the encoder never saw, but adapting on a small
  parallel set more than doubles it
  ([contrastive bitext mining, 2022](https://arxiv.org/pdf/2208.11194)).
- **Word alignment improves the embeddings for low-resource languages**, a cheap way
  to make them more reliable
  ([cross-lingual embeddings with word alignment, 2024](https://arxiv.org/pdf/2404.02490)).

## How it fits our closed-text, ultra-low-resource case

This has the lowest direct relevance of the ideas surveyed, for a simple reason: our
core data is already aligned verse by verse, so we do not need to mine it. Its value
is at the edges.

- **Bringing in stray data.** If a target language has any parallel text beyond the
  Bible, or a Bible that is not yet in our aligned format, mining can add it.
- **Alignment of awkward editions.** Differently versified or partially translated
  editions could be aligned automatically rather than by hand.
- **A retriever for the retrieval-augmentation idea.** The same embeddings can find
  the most similar verses to feed a retrieval-augmented or few-shot system.

The catch is the second finding above: these encoders are weakest on exactly the
unseen languages we care about, so we would have to adapt them on our small parallel
set before trusting them.

## Could it beat, or complement, NLLB fine-tuning?

Not a translation method, and not a route to a better system on its own. It is a
utility: it can widen the data and provide the similarity backbone that the
retrieval and reranking ideas rely on. I would rank it lowest for the core task,
while noting it may be needed as plumbing for the higher-ranked ideas.

## Risks and open questions

- **Weak on unseen languages.** The embeddings need adapting before they work for
  our targets.
- **Little to mine.** For a truly ultra-low-resource language there may be no extra
  parallel text to find.
- **Redundant for the aligned Bible.** The main corpus is already aligned, so the
  mining step adds nothing there.

## How it relates to what we have already tried

We already have aligned Bibles and rank sources by eflomal, so bitext mining is not
needed for the data we have. Where it connects is as the retriever behind the
retrieval-augmentation idea and as a similarity measure for choosing sources — a
supporting tool for other ideas rather than one to pursue for its own sake.

## Sources

- [Heffernan et al., 2022 — Bitext Mining Using Distilled Sentence Representations (LASER3)](https://arxiv.org/pdf/2205.12654)
- [Feng et al., 2022 — Language-agnostic BERT Sentence Embedding (LaBSE)](https://arxiv.org/abs/2007.01852)
- [Bitext Mining for Low-Resource Languages via Contrastive Learning, 2022](https://arxiv.org/pdf/2208.11194)
- [Enhancing Cross-lingual Sentence Embedding for Low-resource Languages with Word Alignment, 2024](https://arxiv.org/pdf/2404.02490)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not help in
our case. The main points, strongest first:

- **The target-side retriever collapses on unseen languages** (fatal). Any gain has
  to come from a target-side operation, which needs a sentence encoder that
  represents the target. For unseen languages that representation is near-random —
  reported zero-shot top-1 alignment was about 22% for LaBSE and 1.5% for LASER on
  unseen Luhya, versus 97% on seen Swahili (Chimoto and Bassett, 2022). Our targets
  are the unseen case.
- **There is no monolingual haystack to mine** (fatal). Mining searches a
  monolingual pool for aligning sentences, and our only target text is an
  already-aligned Bible; searching across the source Bibles is not new data, it is
  the production baseline.
- **Where a retrieval path works, it adds nothing NLLB lacks, and can import wrong
  names** (serious). Source-side retrieval on a seen language gives nothing new, and
  high-similarity cross-lingual hits are usually another translation with different
  name spellings — reproducing our confabulated-names failure.

**Where this leaves it.** Both claimed uses fail at the root for our setting. It
rates the case against as *undercuts-strongly* and recommends the idea **stays in
Tier 4**. See the README for the consolidated re-ranking proposal.
