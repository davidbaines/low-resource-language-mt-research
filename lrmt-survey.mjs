export const meta = {
  name: 'lrmt-literature-survey',
  description: 'Survey low-resource MT literature per idea for a closed-text Bible-MT setting; return verified, cited findings',
  phases: [
    { title: 'Discover', detail: 'find any distinct methods missing from the seed list' },
    { title: 'Research', detail: 'one web-search agent per idea -> structured cited findings' },
    { title: 'Verify', detail: 'adversarially re-check each idea’s load-bearing claims' },
  ],
}

// ---- Compact brief injected into every agent so relevance is grounded ----
const CONTEXT = `
DAVID'S SETTING (closed-text Bible MT for low / ultra-low-resource languages):
- Task: translate a CLOSED, known text (the Bible) into low-resource languages.
  "Ultra-low" = the ONLY text that exists in the language is a Bible portion
  (a single Gospel, some epistles, sometimes the whole NT, occasionally some OT).
  The goal is to draft the not-yet-translated books, not to build a general MT system.
- Current production SOTA (July 2026): fine-tune NLLB-200-distilled-1.3B with
  silnlp / Serval (via scriptureforge.org). Pick the source-language Bible with the
  highest word-alignment to the target, fine-tune, then draft the next book.
  All Bibles are aligned one-verse-per-line ("vref" format).
- Resource available: ebible_corpus, redistributable Bibles across hundreds of
  languages on Hugging Face (DavidCBaines/ebible_corpus). Optional, not required.
- Metric: chrF3 (character n-gram F, beta=3). Below ~40 is usually not useful.
- What "better" means: potential to be a PRACTICAL system that beats fine-tuned
  NLLB-1.3B, OR that works for languages where NLLB fine-tuning does poorly.
- In-house results already found (relate to these where relevant):
  (1) Multi-source fusion: concatenating K renderings of each verse as the source
      beats single-source; K=8 best, +2.5-2.9 chrF3; a held-out NT-only language
      drafted its OT at ~42 chrF3.
  (2) A frozen "interlingua" separates fluency from content; holding CONTENT is the
      hard part, not vocabulary.
  (3) Breadth hurts at fixed capacity: 74 languages on a 210M model underfits.
  (4) Same-script fusion reproduces; Arabic drafting +3.2-3.8 on OT; one target
      (Goofa NT) gained +14-16 (an open anomaly).
  (5) Head-to-head: from-scratch closed-text models LOST to fine-tuned NLLB-1.3B on
      384/392 book-rows (0/320 OT wins). So a from-scratch model does NOT replace
      NLLB for OT drafting; its value is where no pretrained model exists / the
      target is out-of-distribution.
`

const RESEARCH_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    idea_title: { type: 'string' },
    one_line: { type: 'string', description: 'plain one-sentence description' },
    summary: { type: 'string', description: '3-5 sentences, plain language, what the method is' },
    how_it_works: { type: 'string', description: 'the mechanism, concretely' },
    key_papers: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          title: { type: 'string' }, authors: { type: 'string' },
          year: { type: 'string' }, venue: { type: 'string' },
          url: { type: 'string' }, why: { type: 'string', description: 'one line: what it showed' },
        },
        required: ['title', 'year', 'url', 'why'],
      },
    },
    reported_results: {
      type: 'array',
      description: 'concrete numeric results with the exact benchmark they were measured on',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          claim: { type: 'string' }, benchmark: { type: 'string' },
          number: { type: 'string' }, url: { type: 'string' },
        },
        required: ['claim', 'benchmark', 'url'],
      },
    },
    relevance_to_closed_text: { type: 'string', description: 'how it applies to closed-text ultra-low-resource Bible MT specifically' },
    potential_vs_nllb: { type: 'string', description: 'honest read: could this beat fine-tuned NLLB-1.3B, or help where it fails? why / why not' },
    risks: { type: 'string', description: 'main risks, failure modes, or reasons it may not pan out' },
    combines_with: { type: 'array', items: { type: 'string' }, description: 'other ideas in the survey it pairs with' },
    claims_to_verify: {
      type: 'array',
      description: '2-4 of the most load-bearing / surprising factual or numeric claims above, phrased so another agent can check them',
      items: { type: 'string' },
    },
  },
  required: ['idea_title', 'one_line', 'summary', 'how_it_works', 'key_papers', 'relevance_to_closed_text', 'potential_vs_nllb', 'risks', 'claims_to_verify'],
}

const VERIFY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    verdicts: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          claim: { type: 'string' },
          verdict: { type: 'string', enum: ['supported', 'refuted', 'uncertain'] },
          note: { type: 'string', description: 'what the evidence actually says; correct the number/benchmark if wrong' },
          url: { type: 'string' },
        },
        required: ['claim', 'verdict', 'note'],
      },
    },
    overall_reliability: { type: 'string', enum: ['solid', 'mostly-solid', 'shaky'] },
    corrections: { type: 'string', description: 'any correction the writer should fold in; empty if none' },
  },
  required: ['verdicts', 'overall_reliability'],
}

const DISCOVERY_SCHEMA = {
  type: 'object',
  additionalProperties: false,
  properties: {
    additional_ideas: {
      type: 'array',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          key: { type: 'string', description: 'short kebab-case slug' },
          title: { type: 'string' },
          rationale: { type: 'string', description: 'why it is DISTINCT from the seed list and worth its own file' },
          search_hint: { type: 'string' },
        },
        required: ['key', 'title', 'rationale', 'search_hint'],
      },
    },
  },
  required: ['additional_ideas'],
}

// ---- Seed ideas ----
const SEED = [
  { key: 'retrieval-augmented-closed-text', title: 'Retrieval-augmented & translation-memory MT for closed text', hint: 'kNN-MT, nearest-neighbour machine translation, translation memory, fuzzy-match augmented NMT, retrieval-augmented translation, few-shot retrieval for MT' },
  { key: 'llm-in-context-learning', title: 'LLM in-context learning: few-shot and grammar-book prompting', hint: 'in-context learning machine translation low-resource, MTOB machine translation from one book, Kalamang, grammar book prompting LLM translation, few-shot translation GPT-4 low-resource, long-context translation from dictionary and grammar' },
  { key: 'llm-finetuning-decoder', title: 'Fine-tuning / instruction-tuning decoder-only LLMs for MT', hint: 'fine-tuning LLaMA for machine translation, ALMA translation model, instruction tuning translation low-resource, decoder-only NMT low-resource, TowerLLM translation' },
  { key: 'multi-source-fusion', title: 'Multi-source fusion (many renderings of the same verse)', hint: 'multi-source neural machine translation, multi-encoder NMT, translating from multiple source languages, source combination, multi-source Bible translation' },
  { key: 'related-language-transfer', title: 'Related-language & language-family transfer', hint: 'related language transfer learning NMT, language family multilingual translation, cross-lingual transfer closely related languages, high-resource pivot fine-tuning transfer low-resource' },
  { key: 'pivot-bridge-translation', title: 'Pivot / bridge translation via a related high-resource language', hint: 'pivot translation low-resource, bridge language machine translation, zero-shot pivoting, triangulation MT, teacher-student pivot' },
  { key: 'back-translation-augmentation', title: 'Back-translation & synthetic data augmentation', hint: 'back-translation low-resource NMT, iterative back-translation, synthetic parallel data augmentation, forward translation self-training MT, data augmentation neural machine translation' },
  { key: 'lexicon-alignment-constraints', title: 'Lexicon induction, word-alignment priors & terminology constraints', hint: 'bilingual lexicon induction low-resource, dictionary augmented NMT, lexically constrained decoding, word alignment priors translation, code-switched data augmentation from dictionary' },
  { key: 'char-byte-subword-models', title: 'Character-, byte- and subword-level modelling', hint: 'byte-level machine translation, ByT5, character-level NMT low-resource, subword regularization BPE-dropout, tokenizer-free translation, morphologically rich languages NMT' },
  { key: 'script-orthography-transfer', title: 'Script & orthography transfer / transliteration', hint: 'transliteration transfer learning NMT, cross-script transfer, romanization multilingual model, orthography normalization low-resource translation, shared script transfer' },
  { key: 'active-learning-verse-selection', title: 'Active learning & what-to-translate-next selection', hint: 'active learning machine translation, sentence selection low-resource NMT, data selection for translation, which sentences to annotate translation, curriculum data selection' },
  { key: 'peft-adapters-continued-pretrain', title: 'Parameter-efficient fine-tuning & continued pretraining of NLLB', hint: 'adapters NLLB, LoRA machine translation low-resource, language adapters, continued pretraining new language NLLB, extending NLLB to unseen languages, denoising pretraining mBART new language' },
]

phase('Discover')
log(`Seeded ${SEED.length} ideas; looking for distinct methods missing from the list...`)

const discovery = await agent(
  `You are scoping a literature survey on LOW-RESOURCE MACHINE TRANSLATION for the setting below.
${CONTEXT}

The survey already has these seed ideas (each will get its own writeup):
${SEED.map((s, i) => `${i + 1}. ${s.title}`).join('\n')}

Search the recent literature (surveys of low-resource / unsupervised NMT, WMT low-resource findings, recent arXiv). Propose additional methods that are DISTINCT from every seed idea above and could plausibly help a closed-text ultra-low-resource Bible translation system. Do NOT restate seed ideas or trivial variants of them. Good candidates might include (only if genuinely distinct and supported): named-entity / name transliteration and pointer-copy mechanisms; unsupervised morphological segmentation; reranking / quality-estimation to pick the best draft; bitext / parallel-sentence mining with multilingual sentence embeddings; ensembling; multilingual denoising pretraining objectives; contrastive or consistency training. Only include an idea if you can point to real published work. Aim for 3-8 additions.`,
  { label: 'discover:missing-ideas', phase: 'Discover', schema: DISCOVERY_SCHEMA },
)

const seenKeys = new Set(SEED.map(s => s.key))
const extras = ((discovery && discovery.additional_ideas) || [])
  .filter(x => x && x.key && !seenKeys.has(x.key))
  .filter(x => { if (seenKeys.has(x.key)) return false; seenKeys.add(x.key); return true })
  .slice(0, 8)
  .map(x => ({ key: x.key, title: x.title, hint: x.search_hint }))

const IDEAS = SEED.concat(extras)
log(`Researching ${IDEAS.length} ideas (${SEED.length} seed + ${extras.length} discovered).`)

// ---- Research -> Verify pipeline (no barrier: each idea verifies as soon as its research lands) ----
const results = await pipeline(
  IDEAS,
  (idea) => agent(
    `You are a machine-translation researcher writing a rigorous, HONEST literature review of ONE method for the setting below.
${CONTEXT}

METHOD TO REVIEW: "${idea.title}"
Search terms to start from (expand as needed): ${idea.hint}

Do a thorough web search. Prioritise primary sources (ACL/EMNLP/NAACL/WMT/TACL papers, arXiv). Record EXACT numeric results together with the exact benchmark/dataset and language pair they were measured on (e.g. "FLORES-200 xx->en, +3.1 chrF++"). Note publication years; the field moves fast, so prefer recent work but include the seminal papers. Be honest about what is proven vs speculative.

Fill the schema. Your relevance_to_closed_text and potential_vs_nllb assessments must engage specifically with David's setting (closed text, only a Bible portion exists, must beat or complement fine-tuned NLLB-1.3B, chrF3>40 to be useful). In claims_to_verify, list the 2-4 claims (especially numbers) most important to the method's case, so another agent can independently check them. Your output is data for a writer, not a message to a human.`,
    { label: `research:${idea.key}`, phase: 'Research', schema: RESEARCH_SCHEMA },
  ).then(r => ({ idea, research: r })),
  (prev) => {
    if (!prev || !prev.research) return prev
    const claims = (prev.research.claims_to_verify || []).slice(0, 4)
    if (!claims.length) return { ...prev, verify: null }
    return agent(
      `You are an ADVERSARIAL fact-checker. For the method "${prev.idea.title}", independently check each claim below against the literature via your own web searches. Try to REFUTE each one. Default to "uncertain" if you cannot find clear support. If a number or benchmark is wrong, say what the correct value is in the note.
${CONTEXT}

CLAIMS:
${claims.map((c, i) => `${i + 1}. ${c}`).join('\n')}

Also give an overall_reliability for the method's case and any corrections the writer should fold in.`,
      { label: `verify:${prev.idea.key}`, phase: 'Verify', schema: VERIFY_SCHEMA },
    ).then(v => ({ ...prev, verify: v }))
  },
)

const clean = results.filter(Boolean).filter(r => r.research)
log(`Done: ${clean.length}/${IDEAS.length} ideas researched and verified.`)

return {
  idea_count: clean.length,
  discovered_extra: extras.map(e => e.title),
  ideas: clean.map(r => ({
    key: r.idea.key,
    title: r.idea.title,
    research: r.research,
    verify: r.verify || null,
  })),
}
