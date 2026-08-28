# Lexicon induction, word-alignment priors and terminology constraints

## The idea in one line

Build a source-to-target word list from the data we have, then use it to teach the
model new words and to force the right rendering of key terms at decoding time.

## What it is

Three related tools that work at the word level rather than the sentence level:

- **Bilingual lexicon induction** — extract a dictionary between two languages from
  aligned or comparable text, even without much parallel data.
- **Dictionary-augmented training** — add word-level translations, or synthetic
  word-by-word sentences, to the training data so the model sees vocabulary it
  would otherwise miss.
- **Lexically constrained decoding** — require the output to contain a chosen
  translation for a given source word or phrase (Hokamp and Liu, 2017; Post and
  Vilar, 2018).

## How it works

We already align the Bibles at the word level with eflomal to rank sources, so a
source-to-target lexicon falls out of the alignment almost for free. That lexicon
can then feed training (extra word pairs, or word-substituted synthetic sentences)
or feed decoding, where constrained beam search guarantees a key term comes out the
agreed way regardless of what the model would otherwise prefer.

## What the literature shows

- **Dictionaries improve low-resource translation, sometimes without any parallel
  sentences at all.** A dictionary-based NMT method built usable translation from
  bilingual lexicons alone
  ([Duan et al., 2020](https://aclanthology.org/2020.acl-main.143.pdf)).
- **Morphology-aware dictionary augmentation helps under-represented languages** by
  generating inflected forms rather than just citation forms
  ([Nag et al., 2024](https://arxiv.org/pdf/2402.01939)).
- **Constrained decoding reliably forces chosen terms** into the output at
  manageable cost ([Post and Vilar, 2018](https://arxiv.org/abs/1804.06609)).
- **Inducing a lexicon for a truly low-resource pair is hard**, and often needs a
  seed of shared strings or a pivot to get started
  ([unsupervised BLI, 2024](https://arxiv.org/pdf/2412.16894)).

## How it fits our closed-text, ultra-low-resource case

This fits well, and for a reason specific to Bible translation: consistency of key
terms matters as much as fluency. Names, place names and theological vocabulary
should render the same way every time, and constrained decoding is a direct way to
enforce a term list that translators have already agreed.

- The word alignments we compute anyway give us a source-to-target lexicon at no
  extra cost.
- A key-terms list is a natural constraint set: feed the agreed renderings as
  decoding constraints and the draft uses them consistently.
- Dictionary augmentation can teach the model vocabulary that appears rarely in the
  few books we have.

## Could it beat, or complement, NLLB fine-tuning?

This is a complement that targets adequacy and consistency rather than raw chrF3.
It may not move the score much, but it addresses a real weakness in drafts — wrong
or inconsistent key terms — that matters for whether translators can use the
output. Constrained decoding on an agreed term list is cheap to add on top of the
NLLB fine-tune and worth trying early.

## Risks and open questions

- **Alignment noise.** An induced lexicon is only as good as the alignments; wrong
  entries become wrong constraints.
- **Morphology.** Forcing a citation form can produce the wrong inflection; the
  constraint needs to allow the right surface form.
- **Modest score impact.** The gain shows up in adequacy and consistency more than
  in chrF3, so it needs judging on the right measure.

## How it relates to what we have already tried

We already rank sources by eflomal alignment, so the lexicon is a by-product we are
not yet using. This also speaks to the interlingua finding that content — including
names — was the hard part: a term list and constrained decoding attack that failure
directly, by pinning the words the model tends to get wrong.

## Sources

- [Hokamp and Liu, 2017 — Lexically Constrained Decoding with Grid Beam Search](https://arxiv.org/abs/1704.07138)
- [Post and Vilar, 2018 — Fast Lexically Constrained Decoding with Dynamic Beam Allocation](https://arxiv.org/abs/1804.06609)
- [Duan et al., 2020 — Bilingual Dictionary Based NMT without Using Parallel Sentences](https://aclanthology.org/2020.acl-main.143.pdf)
- [Nag et al., 2024 — A Morphologically-Aware Dictionary-based Data Augmentation Technique](https://arxiv.org/pdf/2402.01939)
- [Unsupervised Bilingual Lexicon Induction for Low-Resource Languages, 2024](https://arxiv.org/pdf/2412.16894)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **Circular against our baseline** (serious). The published gains for constrained
  decoding come from closing a gap in generic or out-of-domain models. Our baseline
  is NLLB fine-tuned on the same verses the alignment lexicon is drawn from, so
  those term correspondences are already in the weights; re-feeding them at decode
  time largely re-tells the model what it just learned.
- **Constraints cannot rescue a broken base** (serious). Forcing the right term
  into an otherwise confabulated verse fixes one token and leaves the adequacy
  failure, so chrF3 does not cross 40. The method helps most where the draft is
  already good and least on the hard unseen cases we need to win. The WMT23
  terminology task even notes that forcing terms can disturb the decoder and
  produce broken output.
- **Coverage points the wrong way** (serious). A constraint can only be built for a
  term with an existing alignment. The recurring canon terms are exactly the ones
  fine-tuning already handles, while the not-yet-translated book's genuinely new
  names have no attestation and so no possible constraint.
- **Wrong inflection costs chrF** (moderate). Forcing a citation surface form breaks
  agreement in morphologically rich targets, and because chrF is character-level a
  wrong inflection lowers the score even when the lemma is right (Jon et al., ACL
  2021 found 46% of constrained errors were agreement-related).

**Where this leaves it.** Two things survive: a training-time dictionary-augmentation
branch that the decode-time objections do not reach, and cross-book key-term
*consistency* — a real translation need, but off both of our win conditions since
chrF3 does not measure it. It rates the case against as *undercuts-strongly* and
suggests a move **from Tier 2 to Tier 3**. See the README for the consolidated
re-ranking proposal.
