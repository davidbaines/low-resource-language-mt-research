export const meta = {
  name: 'lrmt-adversarial-review',
  description: 'Steelman the case AGAINST each surveyed low-resource MT idea for the closed-text Bible setting; return curated, cited counter-arguments + a tier recommendation',
  phases: [
    { title: 'Attack', detail: 'one web-search agent per idea builds the strongest case against it' },
    { title: 'Referee', detail: 'pressure-test the objections, drop strawmen, set severity + tier move' },
  ],
}

// Compact brief so every agent judges "the case against" in David's real setting.
const CONTEXT = `
DAVID'S SETTING (closed-text Bible MT for low / ultra-low-resource languages):
- Translate a CLOSED, known text (the Bible) into low-resource languages. "Ultra-low"
  = the ONLY text in the language is a Bible portion (a Gospel, some epistles, maybe
  the whole NT, occasionally some OT). Goal: draft the not-yet-translated books.
- Production SOTA: fine-tune NLLB-200-distilled-1.3B with silnlp/Serval. Pick the
  source-language Bible with highest word-alignment, fine-tune, draft the next book.
  Bibles are aligned one verse per line ("vref").
- Data: ebible_corpus, redistributable Bibles across hundreds of languages.
- Metric: chrF3. Below ~40 is usually not useful.
- "Better" = a practical system that beats fine-tuned NLLB-1.3B, or works where it
  does poorly.
- Hard constraints that most published low-resource MT work does NOT face, and that a
  good case-against should exploit: only a few hundred to a few thousand verses per
  language; essentially NO monolingual target text beyond the Bible; targets are often
  UNSEEN by any pretrained model; a single narrow domain and register; results must be
  reproducible on redistributable data; automatic metrics (chrF) are shaky at these
  data sizes.
- In-house results the case-against can lean on: NLLB-1.3B beat from-scratch closed-text
  models on 384/392 book-rows (0/320 OT wins); a frozen interlingua gave fluency but
  wrong CONTENT (confabulated names); breadth hurt at fixed model capacity.
`

const ATTACK_SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    objections: {
      type: 'array',
      description: 'the strongest, most specific arguments that this method will NOT help David beat NLLB in his setting',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          title: { type: 'string', description: 'short label for the objection' },
          argument: { type: 'string', description: 'the case against, concretely' },
          evidence: { type: 'string', description: 'published counter-evidence, negative result, or failure mode; name paper + year if possible' },
          url: { type: 'string' },
          applies_to_us: { type: 'string', description: 'how this specifically bites the closed-text ultra-low-resource Bible case' },
        },
        required: ['title', 'argument', 'applies_to_us'],
      },
    },
    strongest_objection: { type: 'string' },
  },
  required: ['objections', 'strongest_objection'],
}

const REFEREE_SCHEMA = {
  type: 'object', additionalProperties: false,
  properties: {
    curated_objections: {
      type: 'array',
      description: 'only objections that are specific and well-supported; drop generic hedging and strawmen',
      items: {
        type: 'object', additionalProperties: false,
        properties: {
          title: { type: 'string' },
          argument: { type: 'string' },
          evidence: { type: 'string' },
          url: { type: 'string' },
          severity: { type: 'string', enum: ['fatal', 'serious', 'moderate', 'minor'] },
        },
        required: ['title', 'argument', 'severity'],
      },
    },
    overall_verdict: { type: 'string', description: 'net effect on the idea’s promise for David’s setting, in 2-4 plain sentences' },
    severity_overall: { type: 'string', enum: ['undercuts-strongly', 'undercuts-partly', 'mostly-holds'] },
    tier_recommendation: {
      type: 'object', additionalProperties: false,
      properties: {
        direction: { type: 'string', enum: ['down', 'up', 'none'] },
        to_tier: { type: 'string', description: 'suggested tier (1-4) or empty if none' },
        reason: { type: 'string' },
      },
      required: ['direction', 'reason'],
    },
  },
  required: ['curated_objections', 'overall_verdict', 'severity_overall', 'tier_recommendation'],
}

// The 13 surveyed ideas, with the claim each writeup makes (what the adversary must attack) and current tier.
const IDEAS = [
  { key: 'related-language-transfer', tier: 1, title: 'Related-language and language-family transfer',
    claim: 'Transfer from a related higher-resource language (parent-child, family grouping, multi-stage fine-tuning) strengthens the NLLB baseline; relatedness is the strongest lever; the most likely near-term win.',
    hint: 'transfer learning low-resource MT negative results, related-language transfer fails, catastrophic forgetting fine-tuning, when does multilingual transfer hurt, curse of multilinguality, NLLB already saw these languages headroom' },
  { key: 'peft-adapters-continued-pretrain', tier: 1, title: 'Parameter-efficient fine-tuning and continued pretraining of NLLB',
    claim: 'Adapters/LoRA adapt NLLB cheaply and overfit less on a few hundred verses; continued pretraining plus vocabulary extension adds an unseen language.',
    hint: 'LoRA underperforms full fine-tuning, adapters worse low-resource, continued pretraining catastrophic forgetting, vocabulary extension new language fails, PEFT limitations translation, LoRA vs full fine-tuning gap' },
  { key: 'retrieval-augmented-closed-text', tier: 1, title: 'Retrieval-augmented and translation-memory MT for a closed text',
    claim: 'kNN-MT / fuzzy-match retrieval exploit the repetitive closed text and the same verse in many languages; cheap and runs on a fixed NLLB fine-tune.',
    hint: 'kNN-MT low-resource fails, retrieval augmented translation domain mismatch harmful, kNN-MT small datastore noisy, translation memory low repetition no gain, kNN-MT quality low-resource languages negative' },
  { key: 'llm-in-context-learning', tier: 2, title: 'LLM in-context learning: few-shot and grammar-book prompting',
    claim: 'MTOB shows ~45 chrF from almost nothing; retrieval-driven few-shot with our aligned verses could beat or complement NLLB for out-of-distribution targets.',
    hint: 'MTOB criticism grammar book little help, LLM translation unseen language fails, in-context learning low-resource worse than NLLB, data contamination Bible LLM evaluation, LLM confabulation low-resource translation, chrF LLM low-resource poor' },
  { key: 'char-byte-subword-models', tier: 2, title: 'Character-, byte- and subword-level modelling',
    claim: 'Byte/char-level models help morphology and awkward scripts; up to +9.85 chrF++ at 0.4k pairs; subword regularisation is a free win.',
    hint: 'ByT5 slow worse than subword, character-level translation underperforms, byte-level model high-resource loss, ByT5 not worth the wait, subword regularization no gain, character NMT low-resource negative' },
  { key: 'lexicon-alignment-constraints', tier: 2, title: 'Lexicon induction, word-alignment priors and terminology constraints',
    claim: 'Dictionary augmentation and lexically constrained decoding improve adequacy and consistency of key terms; the alignment gives a lexicon for free.',
    hint: 'lexically constrained decoding hurts fluency, constrained decoding worse quality, dictionary augmentation no gain NMT, bilingual lexicon induction fails low-resource unreliable, forced terms wrong morphology' },
  { key: 'reranking-quality-estimation', tier: 2, title: 'Reranking and quality estimation',
    claim: 'Sampling several candidates and reranking by QE/MBR gives a cheap lift and a confidence signal; pairs with multi-source drafting.',
    hint: 'QE metric low-resource languages unreliable, COMET does not cover low-resource, MBR decoding small gain, reranking metric gaming, quality estimation fails unseen languages, MBR expensive little benefit' },
  { key: 'script-orthography-transfer', tier: 3, title: 'Script and orthography transfer',
    claim: 'Transliterating a cross-script relative into a shared script raises overlap and lets it join the transfer / same-script pool.',
    hint: 'transliteration transfer no gain, romanization hurts translation, shared script false cognates, transliteration information loss, script transfer negative result low-resource, orthography normalization harmful' },
  { key: 'named-entity-transliteration', tier: 3, title: 'Named-entity handling and transliteration',
    claim: 'A dedicated name transliteration / copy component fixes wrong or inconsistent names; a name list applies consistently across the closed text.',
    hint: 'named entity recognition low-resource fails, transliteration model low-resource poor, copy mechanism errors, name detection unseen language, biblical name transliteration hard, NE handling small chrF impact' },
  { key: 'active-learning-verse-selection', tier: 3, title: 'Active learning and what-to-translate-next selection',
    claim: 'Choosing informative verses first (uncertainty/diversity, COMET-QE) improves the next model most per unit of human effort; COMET-QE selection beat random by up to 5 BLEU.',
    hint: 'active learning machine translation no better than random, active learning negative results NMT, uncertainty selection unreliable low-resource, active learning cold start, QE selection fails, active learning small gains overhead' },
  { key: 'back-translation-augmentation', tier: 4, title: 'Back-translation and synthetic data augmentation',
    claim: 'Weak fit because ultra-low-resource has almost no monolingual target text; forward translation and self-training are the usable variants.',
    hint: 'back-translation harmful low-resource, copying collapse weak model, self-training reinforces errors, forward translation no gain, back-translation saturates, synthetic data hurts quality' },
  { key: 'pivot-bridge-translation', tier: 4, title: 'Pivot and bridge translation',
    claim: 'Largely subsumed by NLLB multilingual training; two-model pivoting adds error propagation; mainly a baseline to compare fusion against.',
    hint: 'pivot translation error propagation, zero-shot beats pivot, pivoting worse than direct multilingual, pivot low-resource negative, bridge language off-target' },
  { key: 'bitext-mining', tier: 4, title: 'Bitext mining and parallel-sentence retrieval',
    claim: 'A utility, not a method: our Bible is already aligned, so its value is bringing in stray data and acting as the retriever behind retrieval and reranking.',
    hint: 'LaBSE LASER fail unseen languages, bitext mining low precision low-resource, sentence embeddings poor unseen language, mined data noisy hurts, bitext mining nothing to mine low-resource' },
]

phase('Attack')
log(`Building the case against ${IDEAS.length} ideas...`)

const results = await pipeline(
  IDEAS,
  (idea) => agent(
    `You are a sharp, fair critic. Build the STRONGEST honest CASE AGAINST the method below actually helping David beat fine-tuned NLLB-1.3B in his setting. Do NOT re-verify his cited numbers; instead find published critiques, negative results, replication failures, and concrete failure modes, and reason about why the method's reported gains may NOT transfer to his hard constraints.
${CONTEXT}

METHOD: "${idea.title}"
WHAT THE WRITEUP CLAIMS (attack this): ${idea.claim}
Search leads for counter-evidence (expand as needed): ${idea.hint}

Do a real web search. Favour specific, cited objections over generic hedging. Every objection must say, in applies_to_us, exactly how it bites the closed-text ultra-low-resource Bible case (few hundred verses, no monolingual data, unseen languages, chrF3>40 bar, must beat NLLB). Your output is data for a writer, not a message.`,
    { label: `attack:${idea.key}`, phase: 'Attack', schema: ATTACK_SCHEMA },
  ).then(a => ({ idea, attack: a })),
  (prev) => {
    if (!prev || !prev.attack) return prev
    const objs = (prev.attack.objections || [])
    return agent(
      `You are a fair-minded referee. Below are objections raised against a method for David's setting. Pressure-test them: KEEP only objections that are specific and supported by real evidence or a sound mechanism; DROP generic hedging, strawmen, and objections that any method would face. Assign each kept objection a severity (fatal / serious / moderate / minor) FOR DAVID'S SETTING. Then give an overall verdict, an overall severity, and a tier recommendation (current tier is ${prev.idea.tier} of 4, where 1 = most promising). Only recommend a tier move if the surviving objections clearly justify it.
${CONTEXT}

METHOD: "${prev.idea.title}"
WHAT THE WRITEUP CLAIMS: ${prev.idea.claim}
CANDIDATE OBJECTIONS:
${objs.map((o, i) => `${i + 1}. ${o.title}: ${o.argument} | evidence: ${o.evidence || 'n/a'} | applies: ${o.applies_to_us || ''}`).join('\n')}`,
      { label: `referee:${prev.idea.key}`, phase: 'Referee', schema: REFEREE_SCHEMA },
    ).then(r => ({ ...prev, referee: r }))
  },
)

const clean = results.filter(Boolean).filter(r => r.attack && r.referee)
log(`Done: ${clean.length}/${IDEAS.length} ideas reviewed.`)

return {
  reviewed: clean.length,
  ideas: clean.map(r => ({
    key: r.idea.key,
    title: r.idea.title,
    current_tier: r.idea.tier,
    referee: r.referee,
  })),
}
