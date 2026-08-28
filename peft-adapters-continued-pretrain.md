# Parameter-efficient fine-tuning and continued pretraining of NLLB

## The idea in one line

Instead of fine-tuning all of NLLB's weights on a tiny dataset, train a small
add-on module (an adapter or a LoRA layer) or keep pretraining the model on new
text, so we adapt cheaply and overfit less.

## What it is

Full fine-tuning updates every weight, which is expensive and, on a few hundred
verses, prone to overfitting. Parameter-efficient fine-tuning (PEFT) freezes the
pretrained model and trains only a small number of extra parameters:

- **Adapters** — small modules inserted between the model's layers (Bapna and
  Firat, 2019).
- **LoRA** — low-rank updates to the frozen weight matrices (Hu et al., 2021).
- **Continued pretraining** — keep training the base model on new monolingual or
  parallel text, sometimes with LoRA, to teach it a language it did not know.

## How it works

We hold NLLB's weights fixed and learn a thin layer on top for the new language or
pair. Because only a few percent of the parameters move, the model keeps what it
already knew and needs far less data to adapt. Continued pretraining goes further,
extending the model to a language outside its original set, often paired with a
vocabulary extension so the new language's characters are represented.

## What the literature shows

- **Adapters match or beat full fine-tuning on low-resource pairs, at a fraction
  of the cost** ([Bapna and Firat, 2019](https://arxiv.org/abs/1909.08478)).
- **Continued pretraining with LoRA can teach a model a new language.** One project
  taught a mostly-English model Dutch by continued pretraining on 32B tokens while
  updating only about 10% of parameters
  ([ChocoLlama, 2024](https://arxiv.org/pdf/2412.07633)).
- **It scales to hundreds of new languages.** MaLA-500 adapted a large model to 500
  languages using vocabulary extension and continued pretraining with LoRA
  ([Lin et al., 2024](https://arxiv.org/pdf/2401.13303)).
- **PEFT is now a standard tool for low-resource translation**, with several
  studies confirming gains over both full fine-tuning and frozen baselines
  ([Unlocking PEFT for Low-Resource Translation](https://openreview.net/pdf?id=SQGu-Uc-GE0)).

## How it fits our closed-text, ultra-low-resource case

This is a direct, practical improvement to the system we already run, and it fits
the ultra-low-resource case well because overfitting on a few hundred verses is
exactly the problem adapters are built to avoid. Two uses stand out:

- **Adapters or LoRA instead of full fine-tuning** when the target is one NLLB
  already covers or a close relative — cheaper, and less likely to overfit.
- **Continued pretraining with vocabulary extension** for a target NLLB does not
  cover at all, to add the language before we fine-tune.

## Could it beat, or complement, NLLB fine-tuning?

This is a strong complement and one of the more promising near-term changes,
because it improves how we adapt NLLB rather than replacing it. For languages NLLB
already knows, PEFT should give us the same or better quality more cheaply and with
less overfitting. For unseen languages, continued pretraining plus vocabulary
extension is the standard route to add them.

## Risks and open questions

- **Adapters alone may not add a genuinely new language.** Our own graft
  experiment — a frozen multilingual decoder with a tag row and adapters — scored
  only 9.25 and produced code-switched output. A small module on a frozen model
  learned fluency but not a new language's content. The lesson is that adding an
  unseen language needs continued pretraining and vocabulary work, not just an
  adapter.
- **Vocabulary coverage.** Unseen scripts or characters need the vocabulary
  extended first, or the model cannot represent the language.
- **Diminishing returns for well-covered languages.** Where NLLB is already strong,
  the headroom is small.

## How it relates to what we have already tried

This connects straight to the interlingua graft result: adapters on a frozen
decoder gave fluency without content for a brand-new language. That warns us where
PEFT works (adapting to seen or related languages) and where it does not (adding an
unseen language from nothing). Combined with the related-language transfer idea, the
practical recipe is: continued pretraining to add the language, then a small adapter
to specialise, rather than full fine-tuning throughout.

## Sources

- [Bapna and Firat, 2019 — Simple, Scalable Adaptation for Neural Machine Translation](https://arxiv.org/abs/1909.08478)
- [Hu et al., 2021 — LoRA: Low-Rank Adaptation of Large Language Models](https://arxiv.org/abs/2106.09685)
- [Lin et al., 2024 — MaLA-500: Massive Language Adaptation of Large Language Models](https://arxiv.org/pdf/2401.13303)
- [ChocoLlama, 2024 — Lessons Learned From Teaching Llamas Dutch](https://arxiv.org/pdf/2412.07633)
- [Unlocking Parameter-Efficient Fine-Tuning for Low-Resource Language Translation](https://openreview.net/pdf?id=SQGu-Uc-GE0)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **"Overfits less" has no headroom against our baseline** (serious). PEFT is sold
  as overfitting less on a few hundred verses, but our production baseline is
  already a lightly-regularised full fine-tune with a low learning rate, few epochs
  and early stopping on a held-out validation set. If that is not overfitting,
  there is little for adapters to recover.
- **LoRA learns less on exactly the task that matters** (serious). In standard
  low-rank settings LoRA underperforms full fine-tuning at learning a new target
  distribution; its reliable payoff is forgetting *less* of the base model's other
  languages (Biderman et al., *LoRA Learns Less and Forgets Less*, TMLR 2024). We
  translate one pair and throw the other 199 languages away, so we pay the learning
  penalty and discard the benefit.
- **Continued pretraining has nothing to consume in the ultra-low case** (serious).
  Continued pretraining needs monolingual text; our only text in the language is
  the Bible portion already used as parallel data, so more passes over it are just
  extra epochs (overfitting), and it strips the source-side conditioning NLLB needs
  (the BLOOM+1 line of work shows continued pretraining also risks forgetting seen
  languages).
- **LoRA generalises worse out of distribution, and drafting is out of
  distribution** (serious). LoRA can match full fine-tuning on held-out verses yet
  generalise worse off-distribution ([Shuttleworth et al., 2024](https://arxiv.org/abs/2410.21228)),
  and drafting the next book — often a different genre — is exactly that extrapolation.

**Where this leaves it.** The method is not broken, but its clearest real value is
operational — one frozen base plus kilobyte adapters instead of a full 1.3B
checkpoint per language across the fleet — which is a lower-cost-at-parity win, not
a beats-NLLB quality win. It rates the case against as *undercuts-partly* and
suggests a move **from Tier 1 to Tier 2**. See the README for the consolidated
re-ranking proposal.
