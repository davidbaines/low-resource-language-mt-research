# Character-, byte- and subword-level modelling

## The idea in one line

Work below the word level — on characters, raw bytes, or randomised subword
pieces — so the model handles rare words, rich morphology and unusual scripts that
a fixed subword vocabulary splits up badly.

## What it is

Most MT models, NLLB included, split text into subword pieces from a fixed
vocabulary. For a morphologically rich or low-resource language that vocabulary was
not built for, common words get split into many pieces and the model wastes
capacity on them. Three responses:

- **Byte-level models** (ByT5) work directly on UTF-8 bytes with no vocabulary at
  all, so they handle any script or spelling out of the box (Xue et al., 2022).
- **Character-level models** work on characters, which helps with morphology and
  rare or misspelled words.
- **Subword regularisation** (BPE-dropout) randomises how words are split during
  training, making a subword model more robust on low-resource data (Provilkov et
  al., 2020).

## How it works

Dropping to bytes or characters removes the vocabulary bottleneck: there is nothing
to be out-of-vocabulary. The cost is longer sequences, so training and decoding are
slower. Subword regularisation is the cheap middle ground — keep the subword model,
but vary the segmentation so it does not memorise one brittle split.

## What the literature shows

- **Character-level modelling helps most exactly when data is scarce.** One study
  reported gains of up to +9.85 chrF++ at only 0.4k training pairs, with the
  benefit shrinking as data grows
  ([character-level transfer, 2025](https://arxiv.org/pdf/2505.24561)).
- **Byte-level models are robust to any orthography** but pay for it in speed; the
  trade-off is real and not always worth it
  ([Are Character-level Translations Worth the Wait?, 2024](https://aclanthology.org/2024.tacl-1.22/)).
- **ByT5 is competitive with subword models and better on noisy or
  morphologically rich text** ([Xue et al., 2022](https://arxiv.org/abs/2105.13626)).
- **Subword regularisation gives a steady low-resource gain** with no change of
  model ([Provilkov et al., 2020](https://arxiv.org/abs/1910.13267)).

## How it fits our closed-text, ultra-low-resource case

This is a strong fit for the harder targets — languages with rich morphology or a
script NLLB's vocabulary handles poorly. The +9.85 chrF++ at 0.4k pairs is the kind
of very-low-data result that matches our setting, where a single Gospel is a few
thousand verses at most.

The catch is that going byte-level means leaving NLLB. ByT5 is a general
text-to-text model, not a translation model, so we would give up NLLB's translation
pretraining to get the vocabulary robustness. For a target NLLB already handles
well, that is a bad trade. For a target whose script or morphology NLLB handles poorly, it
may be worth it — and it is a clean experiment to run.

The cheapest thing to try first is subword regularisation on our existing NLLB
fine-tunes, which costs nothing and needs no new model.

## Could it beat, or complement, NLLB fine-tuning?

Subword regularisation is a free complement worth turning on now. Byte- or
character-level models are a possible replacement for the specific case of
morphologically rich or awkward-script targets where NLLB's tokeniser is the
bottleneck — worth testing head-to-head there, not as a general switch.

## Risks and open questions

- **Speed.** Byte and character sequences are long; training and drafting are
  slower.
- **Losing NLLB's pretraining.** A byte-level base model starts without NLLB's
  translation knowledge, so it needs to make that back before it wins.
- **Where the gain lives.** The benefit concentrates in rare words and morphology;
  for a target NLLB already handles, there may be little to gain.

## How it relates to what we have already tried

Our from-scratch models used a single 32k vocabulary that struggled across 74
languages and many scripts — a vocabulary bottleneck exactly of the kind byte-level
modelling removes. If we revisit from-scratch or many-script pools, a byte-level
backbone is the natural fix for that specific failure. It also pairs with script
transfer, which attacks the same problem from the orthography side.

## Sources

- [Xue et al., 2022 — ByT5: Towards a Token-Free Future with Pre-trained Byte-to-Byte Models](https://arxiv.org/abs/2105.13626)
- [Edman et al., 2024 — Are Character-level Translations Worth the Wait? Comparing ByT5 and mT5](https://aclanthology.org/2024.tacl-1.22/)
- [Character-level modelling for language and modality transfer, 2025](https://arxiv.org/pdf/2505.24561)
- [Provilkov et al., 2020 — BPE-Dropout: Simple and Effective Subword Regularization](https://arxiv.org/abs/1910.13267)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **The +9.85 headline rides a mechanism we do not have** (serious). That figure is
  fine-tuned ByT5 versus fine-tuned mT5, on languages both models saw in
  pretraining, and the byte advantage comes from copying orthographically similar
  and rare words (Edman et al., TACL 2024). Our targets are ultra-low, often
  unseen, with novel orthography and a donor (often English) that shares little
  surface form — so both ingredients behind the number are missing. NLLB's
  tokeniser was also purpose-built over 200 languages to avoid over-fragmenting, so
  the "subwords shatter low-resource text" premise is already softened.
- **Byte-level needs data to induce morphology** (serious). Learning a novel
  language's morphology from the byte stream needs more text than a few hundred
  verses; at that scale byte models lose long-range coherence and invent plausible
  but wrong words — the confabulation and capacity failures we have already hit
  in-house.
- **5–6× slower loses on our real criterion** (serious). Byte sequences are several
  times longer; ByT5 was roughly 4–5× slower to train and 5–6× slower to decode
  than mT5. On one 3090 the same hours would fine-tune NLLB for many more pairs, so
  once the quality case is gone the throughput penalty is dead weight.

**Where this leaves it.** The one piece that survives is subword regularisation as
a cheap tweak on the existing NLLB fine-tune, which the low-resource literature
mildly favours (though "free win" oversells it). The ambitious byte-model claim
does not hold in our regime. It rates the case against as *undercuts-strongly* and
suggests a move **from Tier 2 to Tier 3** (the surviving tweak keeps it off the
floor). See the README for the consolidated re-ranking proposal.
