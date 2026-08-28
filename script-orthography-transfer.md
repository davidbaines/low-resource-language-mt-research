# Script and orthography transfer

## The idea in one line

Put the source and target into the same script — by transliterating one into the
other, or both into Latin — so related languages share more letters and the model
can transfer between them.

## What it is

Two languages can be close in sound and structure yet written in different scripts,
which hides their similarity from the model: no shared characters means no shared
subwords and little transfer. Script transfer removes that barrier by converting
text between scripts. Related work also normalises inconsistent spelling, which is
common in low-resource Bibles.

- **Transliteration to a shared script** raises the overlap between a related source
  and the target, so transfer learning has more to work with.
- **Romanisation** converts everything to Latin, which suits models trained mostly
  on Latin-script text.
- **Reversible transliteration** keeps a way back to the original script, so we do
  not lose information.

## How it works

Before training, transliterate the related source (or both sides) into a common
script. Shared characters become shared subwords, and a related language that was
invisible across the script barrier now transfers. Afterwards, transliterate the
output back to the target's real script. Orthography normalisation is a related
pre-processing step that regularises variable spelling first.

## What the literature shows

- **Transliteration into a shared script improves cross-script transfer** for
  low-resource languages, by raising lexical overlap with a related high-resource
  language ([TransliCo, 2024](https://arxiv.org/pdf/2401.06620)).
- **Romanisation unlocks more of a model's multilingual ability** for languages in
  non-Latin scripts ([RomanSetu, 2024](https://arxiv.org/html/2401.14280v1)).
- **A shared vocabulary is much of the benefit** — studies of transliteration
  methods find the gain comes largely from the extra overlap it creates
  ([Sharing a Vocabulary, 2025](https://arxiv.org/pdf/2510.10827)).
- **Reversible schemes avoid information loss** so nothing is thrown away in the
  round trip ([reversible transliteration, 2025](https://arxiv.org/pdf/2509.17493)).

## How it fits our closed-text, ultra-low-resource case

This is an enabler for related-language transfer rather than a method on its own.
When the best-aligned source for a target is a close relative in a different script,
transliterating it into the target's script lets it join the transfer — or the
same-script pool — instead of being held apart by the writing system.

- For a target whose closest relatives use other scripts, script transfer turns
  them into usable sources.
- For low-resource Bibles with inconsistent spelling, normalisation cleans the data
  before we train.

## Could it beat, or complement, NLLB fine-tuning?

A complement that widens the pool of sources we can transfer from. It does not
translate anything by itself; it makes related-language transfer and fusion work
across scripts as well as within one. The clean experiment is to take a target with
a cross-script relative, transliterate that relative into the target script, and see
whether it now helps as much as an in-script source would.

## Risks and open questions

- **Transliteration errors.** A poor scheme adds noise; the mapping has to be
  accurate and, ideally, reversible.
- **Not every gain survives.** If two languages are close only in writing and not in
  structure, shared script alone will not deliver transfer.
- **Extra pipeline steps.** Transliterating in and out adds moving parts that can go
  wrong.

## How it relates to what we have already tried

Our same-script series found that fusion reproduces within a script. Script transfer
is the tool that would let us test the same idea across scripts: transliterate
cross-script relatives into a common script and see whether they contribute like
in-script sources. It turns the same-script result into a lever for the
cross-script cases family-transfer is aimed at.

## Sources

- [TransliCo, 2024 — A Contrastive Learning Framework to Address the Script Barrier](https://arxiv.org/pdf/2401.06620)
- [RomanSetu, 2024 — Unlocking Multilingual Capabilities of LLMs via Romanization](https://arxiv.org/html/2401.14280v1)
- [Sharing a Vocabulary: A Study of Transliteration Methods, 2025](https://arxiv.org/pdf/2510.10827)
- [Reversible Transliteration for Cross-Lingual Transfer, 2025](https://arxiv.org/pdf/2509.17493)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **It is a from-scratch shared-vocab technique, and that regime already loses**
  (serious). The gain mechanism — shared-script pooling to raise subword overlap —
  is what helps a from-scratch shared-vocabulary model, the regime we already
  measured losing to NLLB on 384/392 book-rows. The alternative, romanising the
  source as input to NLLB itself, feeds it out-of-distribution text with no matching
  language token; work on script and transfer finds the tokeniser matters more than
  shared script ([Unknown Script, 2024](https://arxiv.org/abs/2404.18810)).
- **Overlap-maximisation is the wrong objective for unseen targets** (serious). The
  closest controlled study (Amrhein and Sennrich, 2020) concludes it matters more to
  minimise information loss than to maximise subword sharing, and that romanisation
  degrades unseen, unrelated languages — though it does help genuinely related
  unseen-script ones, so the mechanism is not universally wrong.
- **Best-case magnitude is below the noise floor** (serious). Positive results for
  this manoeuvre are ~1–3 BLEU on richer, genuinely-close pairs; at a few-hundred-verse
  scale that sits inside chrF noise and comes nowhere near the systematic NLLB
  deficit we would need to overturn.
- **We may already capture the benefit** (moderate). Our eflomal source selection is
  script-independent, so a genuinely related donor ranks high regardless of script —
  though alignment quality is not the same as subword sharing, which is the one hole
  this argument leaves open.

**Where this leaves it.** Its one legitimate home is the from-scratch regime we have
measured losing to NLLB, and its best case is inside the noise. It rates the case
against as *undercuts-strongly* and suggests a move **from Tier 3 to Tier 4**. See
the README for the consolidated re-ranking proposal.
