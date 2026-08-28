# Retrieval-augmented and translation-memory MT for a closed text

## The idea in one line

At translation time, look up verses we have already translated (or the same
verse in other languages) and hand those to the model as extra evidence, instead
of relying only on what the weights learned during fine-tuning.

## What it is

Two related lines of work sit under this heading.

The first is **translation memory / fuzzy-match augmentation**. Before
translating a sentence, we retrieve the most similar source sentences we have
already translated, and feed their known translations to the model as a hint. The
model learns to repair and adapt the retrieved translation rather than start from
nothing. The best-known version is Neural Fuzzy Repair (Bulte and Tezcan, 2019),
which concatenates the retrieved target sentences onto the source.

The second is **k-nearest-neighbour MT (kNN-MT)** (Khandelwal et al., 2021).
Here we build a datastore of every target token we have ever produced, keyed by
the decoder's hidden state at that point. While translating, at each step we look
up the nearest neighbours in that datastore and mix their target tokens into the
model's own prediction. It is a way to bolt a large memory onto a fixed model
without retraining it.

## How it works

For fuzzy-match augmentation: index the source side of everything we already have
in parallel, retrieve the top matches for each new sentence (by edit distance or
by embedding similarity), and format the input as retrieved-translation plus
source. The model is trained to trust the retrieval when it is close and ignore it
when it is not.

For kNN-MT: run the base model once over all our parallel data to cache
(hidden-state, next-token) pairs. At inference, each decoding step queries that
cache, and the retrieved neighbours are turned into a probability distribution
that is interpolated with the model's own. Nothing is retrained; the memory does
the adapting.

## What the literature shows

- **Fuzzy-match augmentation helps most exactly where the text repeats itself.**
  Neural Fuzzy Repair reported gains of up to about 6 BLEU on narrow-domain tasks
  where target sentences are repetitive
  ([Bulte and Tezcan, 2019](https://aclanthology.org/P19-1175/)). Later work made
  it more robust when the memory does not match the domain, recovering up to about
  5.8 BLEU that a domain mismatch would otherwise lose
  ([Xu et al., 2022](https://arxiv.org/abs/2210.05047)).
- **kNN-MT gives large domain-adaptation gains from a fixed model**, but it is
  slow — the original method decodes roughly an order of magnitude slower than the
  plain model because it does a retrieval at every token
  ([Khandelwal et al., 2021](https://arxiv.org/abs/2010.00710)). Scalable variants
  (SK-MT / cluster-based kNN-MT) close most of that speed gap and still add about a
  point of BLEU and chrF on the standard domain-adaptation benchmarks
  ([Dai et al., 2023](https://arxiv.org/abs/2302.12188)).
- **Multilingual datastores work.** Building one shared datastore from several
  languages, rather than one per language, improves low-resource pairs and shrinks
  the store ([Stap and Monz, 2023](https://arxiv.org/pdf/2310.14644)).
- **The main risk is a mismatched memory.** Several papers warn that retrieving
  from a memory that does not match the input can make things worse than using no
  memory at all.

## How it fits our closed-text, ultra-low-resource case

This is the method that most directly exploits the thing that makes our task
unusual: we are translating a fixed, known, internally repetitive text, and we
already have it in hundreds of other languages.

- The Bible repeats itself — parallel passages (the Synoptic Gospels, quoted Old
  Testament in the New, repeated formulae) and shared names and vocabulary across
  books. Narrow, repetitive domains are where fuzzy-match methods work best.
- Our datastore does not have to be earlier drafts of the same language. It can be
  the same verse in every other language we hold in the ebible corpus, retrieved
  by verse reference — which is effectively free, because the corpus is already
  aligned one verse per line. That turns our multi-source signal into a
  retrieval problem rather than a training problem.
- Because it works on top of a fixed model, we could layer it on our existing
  NLLB-1.3B fine-tunes without retraining them.

## Could it beat, or complement, NLLB fine-tuning?

I think this is a complement to NLLB rather than a replacement, and a promising
one. kNN-MT and fuzzy-match repair are both designed to sit on top of an existing
model and adapt it to a domain — and "one specific closed text" is about as narrow
a domain as exists. The natural experiment is: take our current NLLB-1.3B
fine-tune, add a datastore built from the books we have already translated in the
target language (plus the same verses in the best source languages), and see
whether drafting the next book improves. If the repetition in the text is as
strong as I expect, the gain should be real and it costs no extra training.

## Risks and open questions

- **Speed.** Token-level kNN-MT is slow. For drafting whole books this may be
  fine, but the scalable variants are the ones to use.
- **Cold start.** For a genuinely first book, the only memory is other languages,
  not earlier drafts of this language — so this depends on the multi-source retrieval
  angle until we have translated something.
- **Mismatch hurts.** We would need the retrieval to be tight (same verse, close
  paraphrase) rather than loose, or it can drag quality down.

## How it relates to what we have already tried

This is the retrieval-time twin of our multi-source fusion result. There, we
concatenated K renderings of a verse as the training input and got +2.5-2.9
chrF3. Retrieval-augmentation asks the same signal to help at inference on a fixed
model instead, which is cheaper and runs on top of the NLLB fine-tune we already use in
production. It is worth testing whether the fusion gain survives when it is moved
from training to retrieval.

## Sources

- [Bulte and Tezcan, 2019 — Neural Fuzzy Repair](https://aclanthology.org/P19-1175/)
- [Khandelwal et al., 2021 — Nearest Neighbor Machine Translation](https://arxiv.org/abs/2010.00710)
- [Dai et al., 2023 — Simple and Scalable Nearest Neighbor Machine Translation](https://arxiv.org/abs/2302.12188)
- [Stap and Monz, 2023 — Multilingual k-Nearest-Neighbor Machine Translation](https://arxiv.org/pdf/2310.14644)
- [Xu et al., 2022 — Controlling Source and Fuzzy-Match Interactions](https://arxiv.org/abs/2210.05047)
- [Cai et al., 2022 — Improving Robustness of Retrieval Augmented Translation](https://arxiv.org/abs/2210.05059)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **No target-side datastore for the new book's content** (fatal). kNN-MT and
  translation memory both retrieve from already-translated target text. Drafting a
  not-yet-translated book means the only retrievable target material is the
  recurring, in-genre text NLLB already handles; the genuinely new content that
  decides the score — new names, places, terms — has no target entry at all. The
  method adds signal where NLLB is already strong and is silent exactly where help
  is needed. You cannot retrieve target tokens that exist nowhere.
- **The fuzzy-match threshold is never met on the deciding verses** (serious).
  Translation memory only pays off above roughly 65–70% similarity; the Bible's
  repetition (formulae, genealogies, synoptic overlaps) is boilerplate a fine-tuned
  NLLB already translates, while the verses that decide chrF are dense with new
  content and have no close neighbour in the translated portion.
- **The cross-lingual fallback repeats our own negative result** (serious). The
  writeup's fix for the empty datastore — retrieve the verse in other languages —
  is functionally the multi-source / interlingua approach we already ran, which
  gave fluency, not correct content; retrieval cannot know the target's own
  spelling of a name it has never seen, so it pastes the donor's.

**Where this leaves it.** The honest floor is parity with NLLB on the deciding
content rather than active harm, because the harm-based objections can be gated
away with standard adaptive weighting — but gating away the harm also removes any
gain, since the only high-similarity matches are boilerplate NLLB already handles.
A narrow niche remains (fluency polish when drafting a book whose genre is already
well covered, e.g. later epistles once most epistles are done). It rates the case
against as *undercuts-strongly* and suggests a move **from Tier 1 to Tier 3**. See
the README for the consolidated re-ranking proposal.
