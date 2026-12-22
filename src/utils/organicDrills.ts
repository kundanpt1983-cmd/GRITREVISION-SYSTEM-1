import type { Question } from '../types/grit';
import type { ReagentCategory, ReagentEntry } from '../data/reagentSwitchboard';

const ORGANIC_CH_SET = new Set(['nm', 'is', 'goc', 'hc', 'hh', 'ape', 'akc', 'am']);

const TEST_PATTERNS = [
  /\biodoform\b/i,
  /\bhaloform\b/i,
  /\bchi[3₃]\b/i,
  /2,\s*4-?dnp/i,
  /\bnahso[3₃]\b/i,
  /\blucas\b/i,
  /\bvictor\s*meyer\b/i,
  /\bcarbylamine\b/i,
  /\bhinsberg\b/i,
  /\bmustard\s*oil\b/i,
  /\bbr[2₂]\s*\/\s*h[2₂]o\b/i,
  /\bbromine\s*water\b/i,
  /\bbaeyer/i,
  /\bagno[3₃]\b/i,
  /\bnahco[3₃]\b/i,
  /\btollens/i,
  /\bfehling/i,
  /\bfecl[3₃]\b/i,
  /\bneutral\s*fecl/i,
  /\bdye\s*test\b/i,
  /\bazo\s*dye\b/i,
  /\btest\b/i,
];

const NAMED_PATTERNS = [
  /\bwurtz\b/i,
  /\bfittig\b/i,
  /\bkolbe\b/i,
  /\blindlar\b/i,
  /\bbirch\b/i,
  /\bomdm\b/i,
  /\boxymercuration\b/i,
  /\bhbo\b/i,
  /\bhydroboration\b/i,
  /\bkucherov\b/i,
  /\bdarzens\b/i,
  /\bswarts\b/i,
  /\bfinkelstein\b/i,
  /\bdow['’]?s?\b/i,
  /\breimer[–\-]tiemann\b/i,
  /\bwilliamson\b/i,
  /\b[eé]tard\b/i,
  /\bgattermann\b/i,
  /\brosenmund\b/i,
  /\bstephen\b/i,
  /\baldol\b/i,
  /\bcannizzaro\b/i,
  /\bclaisen\b/i,
  /\bgabriel\b/i,
  /\bsandmeyer\b/i,
  /\bbalz[–\-]schiemann\b/i,
  /\bhofmann\b/i,
  /\bhbd\b/i,
  /\bschotten[–\-]baumann\b/i,
  /\bcurtius\b/i,
  /\bschmidt\b/i,
  /\bbeckmann\b/i,
  /\bfriedel[–\-]crafts\b/i,
  /\bclemmensen\b/i,
  /\bwolff[–\-]kishner\b/i,
  /\bhvz\b/i,
  /\bhell[–\-]volhard\b/i,
  /\bperkin\b/i,
  /\bcarbylamine\b/i,
  /\bdiazotiz/i,
];

function questionSearchText(q: Question): string {
  return `${q.box} ${q.q} ${q.redPen} ${q.opts.join(' ')}`;
}

export function isOrganicQuestion(q: Question): boolean {
  return ORGANIC_CH_SET.has(q.ch);
}

/**
 * Filters all Organic MCQs testing qualitative / distinguishing chemical tests.
 */
export function getDistinguishingTestQuestions(allQuestions: Question[]): Question[] {
  return allQuestions.filter((q) => {
    if (!isOrganicQuestion(q)) return false;
    if (/\btests?\b/i.test(q.box)) return true;
    const text = questionSearchText(q);
    return TEST_PATTERNS.some((re) => re.test(text));
  });
}

/**
 * Filters all Organic MCQs covering classic named reactions.
 */
export function getNamedReactionQuestions(allQuestions: Question[]): Question[] {
  return allQuestions.filter((q) => {
    if (!isOrganicQuestion(q)) return false;
    if (/\bnamed\b/i.test(q.box)) return true;
    const text = questionSearchText(q);
    return NAMED_PATTERNS.some((re) => re.test(text));
  });
}

/**
 * Filters Reagent Switchboard entries by category and free-text query.
 */
export function filterReagents(
  reagents: ReagentEntry[],
  query: string,
  category: ReagentCategory
): ReagentEntry[] {
  const norm = query.trim().toLowerCase();
  return reagents.filter((r) => {
    if (category !== 'all' && r.category !== category) return false;
    if (!norm) return true;
    const hay = [
      r.formula,
      r.name,
      r.trap,
      r.trapHi,
      ...r.aliases,
      ...r.rows.map((row) => `${row.substrate} ${row.product} ${row.note}`),
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(norm);
  });
}

/**
 * Finds all Organic MCQs referencing a specific reagent entry.
 */
export function getReagentMatchingQuestions(
  reagent: ReagentEntry,
  allQuestions: Question[]
): Question[] {
  const keys = reagent.matchKeywords.map((k) => k.toLowerCase());
  return allQuestions.filter((q) => {
    if (!isOrganicQuestion(q)) return false;
    const hay = `${q.box} ${q.q} ${q.redPen} ${q.exp}`.toLowerCase();
    return keys.some((k) => hay.includes(k));
  });
}
