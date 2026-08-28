# Research: Improving low-resource machine translation systems.

I'm working in Bible translation for low and ultra low resource languages.
By ultra low I mean that there is only one text written in the language and
that text is a portion of the Bible. It may be a Gospel from the New
Testament or include some epistles. It may include the whole New Testament. 
Sometimes there will be a mix of New and Old Testament text available.

I consider fine-tuning NLLB (the 1.3B distilled model) to be the  state of 
the art for this task at present (July 2026). We use this system in production
using silnlp / Serval and available through scriptureforge.org.
Generally we fine-tune with a source text Bible that has the highest alignment
we find and then draft the next book from that source text. The Bibles are
already aligned in 'vref' format which is one verse per line. 

Consider methods for obtaining a better machine translation system where
we have a small but highly multilingual parallel dataset over hundreds of languages.
That is the ebible_corpus of redistributable Bibles available on Hugging Face:
https://huggingface.co/datasets/DavidCBaines/ebible_corpus. New methods are not
required to make use of this dataset, it's simply a resource that may be useful
for certain approaches. Several of which have been attempted already in this
local Github folder. They attempt to make use of the fact that we are dealing
with a closed-text and are not trying to create a general purpose mt system.
Can we use zero or few-shot in context learning with an LLM? These are examples
of ideas not an exhaustive list. Creating a list of ideas is the main aim of 
this literature survey is to find methods that could potentially be developed
into a practical system that out performs the one we have at present.

The search should be a broad survey of the literature. 
Please also make sure to cover data augmentation and back-translation, 
script and orthography transfer, active learning, and character and 
byte-level models, as well as the closed-text and few-shot/
zero-shot in-context learning ideas. 

Where relevant, relate findings back towhat I've already tried and learned
in my own work on interlingua fusion, family-transfer, and same-script transfer 
between related languages.

Don't filter out methods based on the computing power required. First we will
consider all possiblities and later filter those that are infeasible. 

When judging a method, the main question is whether it has the potential to
be the basis of a practical machine translation system for low-resource
languages. Another practical system may work well for some languages where
the current system doesn't perform well.  chrF3 is a useful proxy for that,
and roughly speaking a score below 40 usually isn't good enough to be useful.