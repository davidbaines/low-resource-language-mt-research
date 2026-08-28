# LLM in-context learning: few-shot and grammar-book prompting

## The idea in one line

Give a large language model the material it needs inside the prompt — example
translations, a dictionary, even a grammar — and ask it to translate, without
training a model of our own.

## What it is

Instead of fine-tuning weights, we put the evidence in the context window. Two
flavours matter for us.

**Few-shot in-context learning.** We show the model a handful of source-target
verse pairs and then ask it to translate the next verse. The model never updates;
it learns the pattern from the examples in front of it.

**Grammar-book / "one book" prompting.** We give the model a whole reference
description of the language — grammar explanations, a dictionary, a few hundred
parallel sentences — and ask it to translate from that alone. This is the setup in
the MTOB benchmark (Machine Translation from One Book), which tests translation
into and out of Kalamang, a language with fewer than 200 speakers and almost no
web presence (Tanzer et al., 2024).

## How it works

For few-shot: retrieve the most relevant examples we have (for us, aligned verses
in the target language, or the same verse in related languages), format them as a
prompt, and let a long-context model generalise. No training run, no GPU time
beyond inference.

For grammar-book prompting: the reference material is longer than a few examples,
so it needs long-context models that can hold hundreds of pages. The model is
asked to behave like an adult learning a second language from a textbook rather
than a child soaking up a large corpus.

## What the literature shows

- **MTOB reached useful chrF from almost nothing.** Long-context LLMs given the
  Kalamang reference materials scored about 44.7 chrF (Kalamang to English) and
  45.8 chrF (English to Kalamang), against a human learner's 51.6 and 57.0 on the
  same materials ([Tanzer et al., 2024](https://arxiv.org/pdf/2309.16575)). For a
  language with no real web presence, clearing the mid-40s is notable — it sits
  above the ~40 chrF line where output starts being useful, though note their chrF
  is not exactly our chrF3.
- **But most of that gain came from the parallel data, not the grammar.** A
  follow-up found that the dictionary and the parallel sentence list do most of
  the work; the grammar explanations add little once you have the word list and
  examples ([Aycock et al., 2024](https://arxiv.org/pdf/2409.19151)). So "learning
  from a grammar book" is, in large part, retrieval and few-shot learning from a
  small parallel set.
- **On genuinely low-resource pairs, LLMs still trail NLLB.** One broad evaluation
  found ChatGPT underperformed a dedicated MT system on about 84% of languages,
  beating NLLB on roughly 47% of high-resource languages but only about 6% of
  low-resource ones
  ([Robinson et al., 2023](https://aclanthology.org/2023.acl-short.72/)). GPT-4
  narrows the gap but does not close it for the low-resource tail.
- **Few-shot examples help a lot, and the strongest models help most.** Adding a
  handful of in-context examples lifts GPT-3.5 and GPT-4 clearly on low-resource
  languages, while smaller open models struggle to use the examples
  ([Cahyawijaya et al., 2024](https://aclanthology.org/2024.naacl-long.24.pdf)).

## How it fits our closed-text, ultra-low-resource case

The honest tension here matters. Earlier I concluded that an LLM
cannot translate into a language it has never seen, so this could not help the
ultra-low-resource case. MTOB pushes back on that: with the right material in the
prompt, a model reached the mid-40s on a language it had effectively never seen.

Two things make our case better than MTOB's, not worse:

- We are not limited to one book of grammar. We have the same verse in hundreds of
  languages, already aligned, plus whatever the target language already has (a
  Gospel, some epistles). That is a large, clean, in-domain parallel set — exactly
  the ingredient MTOB found was doing the real work.
- The text is closed. The examples we retrieve for a given verse are drawn from the
  same book, in the same register, about the same content.

So the promising version for us is not "hand the model a grammar and hope." It is
retrieval-driven few-shot: for each verse to draft, pull the same verse in the
best related languages and the closest verses we already have in the target, put
them in the prompt, and let a strong long-context model translate.

## Could it beat, or complement, NLLB fine-tuning?

For truly low-resource languages, the evidence says an off-the-shelf LLM does not
yet beat a fine-tuned NLLB on its own. But MTOB shows the ceiling is higher than I
had assumed, and our parallel data is richer than the MTOB setup. I would treat
this as a serious contender for languages where NLLB fine-tuning does poorly —
new or out-of-distribution targets, where the Goofa signal in our own work hints
that the pretrained model has little to offer. It may also be the better tool when
we have almost nothing and cannot yet fine-tune anything sensible.

## Risks and open questions

- **The target language must be reachable in the prompt.** If the model has zero
  prior exposure and we only have a few hundred verses, it may still confabulate,
  as we saw with the frozen-interlingua "fluent but wrong content" failure.
- **Cost and reproducibility.** The best results use large API models. If we want a
  system we can publish and others can verify, we need to check open long-context
  models, which the literature says use few-shot examples less well.
- **Metric mismatch.** Reported chrF is not identical to our chrF3; any comparison
  needs re-scoring on our own metric before we trust it.
- **Contamination.** For any language already on the web, an LLM may have seen the
  Bible in it, which flatters scores. The ultra-low-resource languages we care
  about are the honest test.

## How it relates to what we have already tried

This is the inference-time counterpart to the multi-source fusion and interlingua
work. Fusion showed that many renderings of a verse carry real content signal;
few-shot prompting asks a general model to use that same signal without our
training it. Our earlier "content is the hard part" finding is the thing to watch:
whether a strong LLM, given many aligned renderings, holds the content better than
our from-scratch models did.

## Sources

- [Tanzer et al., 2024 — A Benchmark for Learning to Translate a New Language from One Grammar Book (MTOB)](https://arxiv.org/pdf/2309.16575)
- [Aycock et al., 2024 — Can LLMs Really Learn to Translate a Low-Resource Language from One Grammar Book?](https://arxiv.org/pdf/2409.19151)
- [Cahyawijaya et al., 2024 — LLMs Are Few-Shot In-Context Low-Resource Language Learners](https://aclanthology.org/2024.naacl-long.24.pdf)
- [Robinson et al., 2023 — ChatGPT MT: Competitive for High- but Not Low-Resource Languages](https://aclanthology.org/2023.acl-short.72/)
- [MTOB project page and code](https://lukemelas.github.io/mtob/)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **The grammar-book headline is refuted and collapses to parallel data** (fatal).
  The ~45 chrF result was investigated directly: almost all the gain comes from the
  book's parallel examples, not the grammar, and an encoder-decoder fine-tune
  matched the LLM-with-grammar-book (Aycock, Bawden et al., ICLR 2025). Our targets
  have no reference grammar anyway, and the residual signal — parallel verses — is
  exactly what NLLB fine-tuning already consumes, verse by verse.
- **In-context learning is documented to fail on unseen languages** (serious). The
  method is pitched for out-of-distribution targets, but few-shot prompting has no
  way to install a lexicon or orthography the model never saw; it can only reweight
  what is already there. Our ultra-low targets are precisely the unseen case, the
  one regime where fine-tuning's advantage is largest.
- **Bible contamination makes any apparent win untrustworthy** (serious). For
  languages already online, few-shot chrF on "held-out" books is partly recalled
  and will collapse on the genuinely-untranslated books we actually need drafted;
  for truly unseen languages there is no recall benefit and no prior signal.
- **Confabulation is unacceptable here** (serious). Hallucination is systematically
  worse into low-resource languages, and Bible drafting is unforgiving about names,
  numbers and theological terms — a fluent confabulation is worse than a rough but
  faithful draft.

**Where this leaves it.** The pitched niche (unseen targets) is where the method is
weakest, and the only plausible complement niche (higher-resource, LLM-seen
languages) is where contamination voids the evaluation and NLLB already does well.
A squeezed, cheap-to-probe value remains for that seen subset. It rates the case
against as *undercuts-strongly* and suggests a move **from Tier 2 to Tier 3**. See
the README for the consolidated re-ranking proposal.
