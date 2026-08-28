# Named-entity handling and transliteration

## The idea in one line

Treat names differently from ordinary words: transliterate them by sound or copy
them across, so the many people and places in the Bible come out consistently
instead of being mistranslated or dropped.

## What it is

Proper nouns are a large, distinct problem in Bible translation. The text is full
of names — people, places, peoples — that should be transliterated into the target
language's spelling and sound system, not translated, and they should be spelled the
same way every time. Two mechanisms address this:

- **Transliteration models** convert a name from the source script and sound system
  into the target's, letter by letter or sound by sound.
- **Copy mechanisms** (CopyNet and its successors) let the model copy a source token
  straight into the output when translating it would be wrong.

## How it works

A name is detected in the source, then either transliterated by a dedicated model or
copied and adapted, rather than passed through the ordinary translation path where a
rare name is likely to be rendered wrongly or replaced with a guess. In practice this is a
side channel: the main model translates the sentence, and the name-handling
component fixes the proper nouns.

## What the literature shows

- **Integrating transliteration lifts low-resource translation.** Adding a
  transliteration component to a low-resource English-Assamese system improved
  translation quality, especially on the names that a plain model handled badly
  ([Cambridge NLP, 2024](https://www.cambridge.org/core/journals/natural-language-processing/article/improving-neural-machine-translation-by-integrating-transliteration-for-lowresource-englishassamese-language/0AFEF3958FE1B807F4738A30885CC598)).
- **Copy mechanisms help in low-resource settings** by handling out-of-vocabulary
  words the model has no translation for
  ([Gu et al., 2016](https://arxiv.org/abs/1603.06393)).
- **Proper-noun handling measurably improves NMT quality**, because named entities
  are a frequent and visible error class
  ([Name entity translation, 2023](https://arxiv.org/pdf/2305.07360)).
- **Transfer learning helps transliteration itself** when the pair is low-resource,
  by borrowing from related pairs or a pivot.

## How it fits our closed-text, ultra-low-resource case

This is a focused fix for a specific, important failure rather than a whole system.
The Bible has thousands of names, and getting them wrong or inconsistent is one of
the clearest ways a draft becomes unusable to a translator. A name that shifts
spelling between chapters, or is quietly replaced by a common noun, is exactly the
kind of error a dedicated component can remove.

Because the same names recur across the whole closed text, we can build a name list
once — from the passages already translated and from the aligned source Bibles — and
apply it consistently everywhere.

## Could it beat, or complement, NLLB fine-tuning?

A complement, aimed at adequacy rather than chrF3. It will not turn a poor system
into a good one, but it removes a whole class of visible mistakes that undermine
trust in a draft. It pairs naturally with the terminology-constraint idea, since a
name list is a special case of an agreed term list.

## Risks and open questions

- **Detecting the names.** We need to know which tokens are names, which is itself a
  small modelling task in a low-resource language.
- **Consistency across the corpus.** The value comes from applying the same name
  everywhere, which needs a maintained list, not a per-verse guess.
- **Small score movement.** The chrF3 gain may be modest even where the usability
  gain is large.

## How it relates to what we have already tried

This speaks straight to the interlingua result, where the model produced fluent
output with confabulated names — content, and names in particular, were the hard
part. A dedicated name-handling component attacks that failure directly, rather than
hoping the main model learns to hold names it barely saw.

## Sources

- [Improving NMT by Integrating Transliteration for Low-Resource English-Assamese, 2024](https://www.cambridge.org/core/journals/natural-language-processing/article/improving-neural-machine-translation-by-integrating-transliteration-for-lowresource-englishassamese-language/0AFEF3958FE1B807F4738A30885CC598)
- [Gu et al., 2016 — Incorporating Copying Mechanism in Sequence-to-Sequence Learning (CopyNet)](https://arxiv.org/abs/1603.06393)
- [Improving the Quality of NMT Through Proper Translation of Name Entities, 2023](https://arxiv.org/pdf/2305.07360)
- [Improving Low-Resource Machine Transliteration Using 3-Way Transfer Learning](https://www.sciencedirect.com/science/article/abs/pii/S0885230821000863)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **It fixes spelling, but our loss to NLLB is a content error** (fatal). The
  binding problem is getting the *right* name into a verse; our in-house failures
  (confabulated names, breadth hurting at fixed capacity) are content and capacity
  problems. A transliteration or copy component only decides *how* to spell a name
  the model has already chosen, so it cannot convert the book-rows we lose into
  wins.
- **The learned copy mechanism does not help at our data scale** (serious). The
  most relevant published ablation trains tag-and-copy at three scales and finds it
  helps at high resource only; at about 6k English–Hausa pairs it stops helping and
  copies frequent hypernyms instead of the rare entity
  ([Tang and Wijaya, 2022](https://arxiv.org/abs/2209.03554)). We are typically an
  order of magnitude below that. (A soft-tagging variant did help at low resource,
  so this kills the hard copy mechanism, not name-handling as a category.)
- **A trained transliteration model is not viable** (serious). Neural
  transliteration is supervised on thousands of name pairs and assumes a known
  target orthography; a language whose only text is one Gospel yields a handful of
  pairs and no spelling standard.
- **The name list is empty for the new book's names, and can lower chrF** (serious).
  Names first appearing in an untranslated book have no attested target spelling;
  and forcing one canonical spelling when the human reference used a different form
  reduces chrF even as consistency improves.

**Where this leaves it.** One thing survives fairly: a zero-cost pass that enforces
consistency of *already-attested* recurring names is a genuine aid to human
post-editors. But it does not meet our "beat NLLB on chrF" bar — metric-invisible
at best, metric-negative at worst. It rates the case against as *undercuts-strongly*
and suggests a move **from Tier 3 to Tier 4**. See the README for the consolidated
re-ranking proposal.
