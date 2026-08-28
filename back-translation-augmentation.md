# Back-translation and synthetic data augmentation

## The idea in one line

Manufacture extra parallel data: translate text we only have on one side back
into the other, and train on the synthetic pairs alongside the real ones.

## What it is

Back-translation is the workhorse of low-resource MT. The classic form (Sennrich
et al., 2016) takes monolingual text in the target language, runs it through a
rough target-to-source model to produce synthetic source sentences, and adds those
synthetic-source / real-target pairs to training. The target side is always real
text, so the model learns to produce fluent target language; only the input is
machine-made.

Several refinements can make a difference:

- **Iterative back-translation** (Hoang et al., 2018): repeat the process, using
  the improved model to make better synthetic data each round.
- **Tagged back-translation** (Caswell et al., 2019): mark synthetic sentences
  with a tag so the model can tell real from synthetic and not be dragged down by
  the noise.
- **Forward translation / self-training**: translate source-side monolingual text
  and train on that, which suits us better (see below).

## How it works

You need monolingual text on one side and a rough model in the reverse direction.
The rough model translates the monolingual text; you pair its output with the real
text and train on the mix. Quality depends heavily on two things: how good the
reverse model is, and how clean the monolingual text is.

## What the literature shows

- **Mixing synthetic and real data gives solid gains when conditions are right.**
  Reported improvements of about +4.3-4.6 chrF from combining synthetic with
  authentic parallel data
  ([source-side monolingual study, 2023](https://www.mdpi.com/2076-3417/13/2/1201)).
- **It fails for weak models — "copying collapse."** When the reverse model is too
  weak, back-translation can collapse into the model copying its input instead of
  translating, and quality drops rather than rises
  ([Abdulmumin et al., 2020](https://arxiv.org/pdf/2006.02876)).
- **Data quality beats data quantity.** Back-translating low-quality monolingual
  text harms performance; prioritising clean data matters more than adding more of
  it ([Rethinking Monolingual Data, 2024](https://direct.mit.edu/coli/article/50/1/25/118132/Rethinking-the-Exploitation-of-Monolingual-Data)).
- **Gains saturate.** On a high-quality low-resource pair, back-translation stopped
  helping past a point — more synthetic data added nothing
  ([saturation-point study, 2025](https://arxiv.org/pdf/2506.21566)).

## How it fits our closed-text, ultra-low-resource case

The problem is that back-translation runs on monolingual text in the target 
language, and in the ultra-low-resource case that text barely exists. By
definition the only text in the language is the Bible portion we already have. So
the data needed for this approach isn't usually available in our context.

Other versions may still be useful:

- **Forward translation over the source is the better fit.** We hold the whole
  Bible in many source languages, including the books not yet translated into the
  target. Translating that source text with our current model and training on the
  synthetic pairs (self-training) uses data we actually have. The target side is
  synthetic here, so it needs the tagging and filtering tricks to avoid teaching
  the model its own mistakes.
- **Iterative bootstrapping once we have a first draft.** After drafting one book,
  that draft becomes a small amount of target text we can back-translate for the
  next round — a slow bootstrap rather than a one-shot gain.
- **For merely low-resource (not ultra-low) languages**, where some target text
  exists beyond the Bible, classic back-translation techniques can be applied in
  the normal way.

## Could it beat, or complement, NLLB fine-tuning?

This is a complement, not a contender, and a weaker one for us than for typical
low-resource work because of the monolingual-data problem. Forward translation and
self-training are worth trying on top of the NLLB fine-tune, especially iteratively
as drafts accumulate. But the "copying collapse" and saturation findings warn that
with a weak starting model — which is the ultra-low-resource case — the gain may be
small or negative. I would rank this below retrieval and related-language transfer
for our setting.

## Risks and open questions

- **No monolingual target text.** The central limitation. Most of the field's
  back-translation results assume monolingual data we do not have.
- **Copying collapse.** Weak reverse models can make things worse, and
  ultra-low-resource is exactly where reverse models are weak.
- **Teaching the model its own errors.** Self-training on our own drafts risks
  reinforcing mistakes unless we tag and filter carefully.
- **Diminishing returns.** Even where it works, gains are limited.

## How it relates to what we have already tried

Our multi-source fusion already exploits the source side, which is the part of the
data we actually have in abundance — and it did so without the copying-collapse
risk that self-training carries. Forward translation is a close cousin: both use
source-side Bible text. The open question is whether self-training adds anything
over fusion, or whether it mostly re-teaches the model what it already produces.

## Sources

- [Sennrich et al., 2016 — Improving NMT Models with Monolingual Data](https://aclanthology.org/P16-1009/)
- [Hoang et al., 2018 — Iterative Back-Translation for NMT](https://aclanthology.org/W18-2703/)
- [Caswell et al., 2019 — Tagged Back-Translation](https://aclanthology.org/W19-5206/)
- [Abdulmumin et al., 2020 — Enhanced Back-Translation using Self-Training](https://arxiv.org/pdf/2006.02876)
- [Rethinking the Exploitation of Monolingual Data for Low-Resource NMT, 2024](https://direct.mit.edu/coli/article/50/1/25/118132/Rethinking-the-Exploitation-of-Monolingual-Data)
- [The Saturation Point of Back-translation, 2025](https://arxiv.org/pdf/2506.21566)

## Adversarial review — the case against

A later pass built the strongest case *against* this idea for our setting. It did
not re-check the numbers above; it looked for reasons the method may not beat
fine-tuned NLLB in our case. The main points, strongest first:

- **Self-training canonises the exact failure we must fix** (fatal). The only live
  variant — forward translation / self-training, since classic back-translation is
  impossible here — trains the model on its own output over the very verses we want
  to draft. Because the synthetic text sits on the target side, systematic errors,
  including confabulated names, are reproduced at inference. It works on fluency,
  which was never the problem, and leaves adequacy untouched or worse.
- **Classic back-translation is empty by construction** (fatal). It runs on
  monolingual target text, and our only target text is the Bible portion already
  used as parallel data — the writeup already concedes this.
- **Gains scale with base quality, and ours is weak** (serious). Both
  back-translation and self-training only help when the model making the synthetic
  data is already competent; a few-hundred-verse model on an unseen language is
  below that threshold and can collapse into copying. The method is weakest exactly
  where it would have to carry the most weight.

**Where this leaves it.** The pass confirms the placement rather than changing it.
It rates the case against as *undercuts-strongly* and recommends the idea **stays in
Tier 4**. See the README for the consolidated re-ranking proposal.
