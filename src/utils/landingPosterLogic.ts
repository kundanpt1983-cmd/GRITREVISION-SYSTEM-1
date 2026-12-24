import type { ChapterId, ChapterMeta, Question, SubjectId } from '../types/grit';

export interface SplashTileSpec {
  id: 'g' | 'r' | 'i' | 't';
  atomicNo: string;
  symbol: string;
  frontCode: string;
  frontMeta: string;
  label: string;
  stat: string;
  delayMs: number;
}

export function buildSplashTiles(stats: {
  svgCount: number;
  switchboardCount: number;
  inorganicChapters: number;
}): SplashTileSpec[] {
  return [
    {
      id: 'g',
      atomicNo: '01',
      symbol: 'G',
      frontCode: 'Gr',
      frontMeta: 'SVG',
      label: 'Graphs',
      stat: `${stats.svgCount} SVG`,
      delayMs: 0,
    },
    {
      id: 'r',
      atomicNo: '02',
      symbol: 'R',
      frontCode: 'Rg',
      frontMeta: 'REF',
      label: 'Reagents',
      stat: `${stats.switchboardCount} Cards`,
      delayMs: 110,
    },
    {
      id: 'i',
      atomicNo: '03',
      symbol: 'I',
      frontCode: 'In',
      frontMeta: 'BLK',
      label: 'Inorganic',
      stat: `${stats.inorganicChapters} Ch`,
      delayMs: 220,
    },
    {
      id: 't',
      atomicNo: '04',
      symbol: 'T',
      frontCode: 'Tm',
      frontMeta: 'CBT',
      label: 'Timed',
      stat: '+4 / −1',
      delayMs: 330,
    },
  ];
}

export const SPLASH_STORAGE_KEY = 'grit_splash_seen_v1';

export function shouldShowFullSplash(storage?: Pick<Storage, 'getItem'> | null): boolean {
  try {
    if (!storage) return true;
    return storage.getItem(SPLASH_STORAGE_KEY) !== '1';
  } catch {
    return true;
  }
}

export function markSplashSeen(storage?: Pick<Storage, 'setItem'> | null): void {
  try {
    storage?.setItem(SPLASH_STORAGE_KEY, '1');
  } catch {
    // ignore private browsing quota errors
  }
}

export function clearSplashSeen(storage?: Pick<Storage, 'removeItem'> | null): void {
  try {
    storage?.removeItem(SPLASH_STORAGE_KEY);
  } catch {
    // ignore storage errors
  }
}

export interface TickerItem {
  id: string;
  branch: SubjectId;
  formula: string;
  tag: string;
  trap: string;
  targetChapter: ChapterId;
}

export const REACTION_TICKER_ITEMS: TickerItem[] = [
  {
    id: 'tk-ban153',
    branch: 'physical',
    formula: 'KMnO₄ · BAN 153  →  n = 1 / 5 / 3',
    tag: 'Redox',
    trap: 'Basic gives MnO₄²⁻ (n=1), Acidic gives Mn²⁺ (n=5), Neutral gives MnO₂ (n=3). K₂Cr₂O₇ works only in acidic medium (n=6).',
    targetChapter: 'redox',
  },
  {
    id: 'tk-arrhenius',
    branch: 'physical',
    formula: 'ln k = ln A − Ea / RT',
    tag: 'Kinetics',
    trap: 'When plotting log₁₀k vs 1/T, the slope drops by a factor of 2.303: slope = −Ea / (2.303 R).',
    targetChapter: 'kinetics',
  },
  {
    id: 'tk-ie1',
    branch: 'inorganic',
    formula: 'IE₁ (Period 2)  ·  Be > B  &  N > O',
    tag: 'Periodic',
    trap: 'Full 2s² penetration (Be) beats 2p¹ (B); half-filled 2p³ exchange energy (N) beats 2p⁴ (O).',
    targetChapter: 'periodic',
  },
  {
    id: 'tk-kharasch',
    branch: 'organic',
    formula: 'HBr + R₂O₂  →  Anti-Markovnikov',
    tag: 'Hydrocarbons',
    trap: 'Peroxide radical chain reversal operates exclusively for HBr — HCl and HI always stay Markovnikov.',
    targetChapter: 'hc',
  },
  {
    id: 'tk-cro5',
    branch: 'inorganic',
    formula: 'CrO₅  →  Cr = +6 (2 peroxide rings)',
    tag: 'd & f Block',
    trap: 'Four oxygen atoms sit in O–O peroxide linkages (−1 each) plus one oxo (=O, −2). Never report +10.',
    targetChapter: 'dfblock',
  },
  {
    id: 'tk-gibbs',
    branch: 'physical',
    formula: 'ΔG° = −nFE° = −RT ln K',
    tag: 'Electrochem',
    trap: 'E° is intensive (do not multiply when scaling equations); ΔG° is extensive and always additive.',
    targetChapter: 'electro',
  },
  {
    id: 'tk-halogen-eg',
    branch: 'inorganic',
    formula: '|ΔegH|  ·  Cl > F > Br > I',
    tag: 'Periodic',
    trap: 'Compact 2p subshell in Fluorine causes severe inter-electronic repulsion, pushing Cl to the top.',
    targetChapter: 'periodic',
  },
  {
    id: 'tk-nabh4',
    branch: 'organic',
    formula: 'NaBH₄  ·  Aldehyde / Ketone only',
    tag: 'Carbonyls',
    trap: 'NaBH₄ leaves esters, amides, and carboxylic acids untouched — reserve LiAlH₄ for full reduction.',
    targetChapter: 'akc',
  },
  {
    id: 'tk-cft',
    branch: 'inorganic',
    formula: 'Δ₀  ·  CO > CN⁻ > en > NH₃ > H₂O > F⁻',
    tag: 'Coordination',
    trap: 'Weak-field halides yield high-spin complexes with larger paramagnetic moment; CN⁻ and CO force pairing.',
    targetChapter: 'coordination',
  },
  {
    id: 'tk-cannizzaro',
    branch: 'organic',
    formula: '2 RCHO (no α-H) + conc. OH⁻  →  RCOO⁻ + RCH₂OH',
    tag: 'Carbonyls',
    trap: 'Cross-Cannizzaro with HCHO always oxidizes formaldehyde to formate and reduces the other aldehyde to alcohol.',
    targetChapter: 'akc',
  },
];

export interface RadarNode {
  id: ChapterId;
  short: string;
  name: string;
  subject: SubjectId;
  mcqs: number;
  ntaTraps: number;
  svgs: number;
  angleDeg: number;
  radius: number;
  x1: number;
  y1: number;
  x2: number;
  y2: number;
  labelX: number;
  labelY: number;
  hasSvg: boolean;
}

export interface PolarArcMeta {
  subject: SubjectId;
  label: string;
  startDeg: number;
  endDeg: number;
  pathD: string;
  count: number;
  mcqs: number;
}

function degToRad(deg: number): number {
  return (deg * Math.PI) / 180;
}

function arcPath(cx: number, cy: number, r: number, startDeg: number, endDeg: number): string {
  const s = degToRad(startDeg);
  const e = degToRad(endDeg);
  const x1 = cx + r * Math.cos(s);
  const y1 = cy + r * Math.sin(s);
  const x2 = cx + r * Math.cos(e);
  const y2 = cy + r * Math.sin(e);
  const large = endDeg - startDeg > 180 ? 1 : 0;
  return `M ${x1.toFixed(2)} ${y1.toFixed(2)} A ${r} ${r} 0 ${large} 1 ${x2.toFixed(2)} ${y2.toFixed(2)}`;
}

export function buildPolarRadarGeometry(
  chapters: ChapterMeta[],
  questions: Question[],
  svgMap: Record<string, string>,
  options: { cx?: number; cy?: number; innerR?: number; maxOuterR?: number } = {}
): { nodes: RadarNode[]; arcs: PolarArcMeta[]; maxMcqs: number } {
  const cx = options.cx ?? 210;
  const cy = options.cy ?? 210;
  const innerR = options.innerR ?? 76;
  const maxOuterR = options.maxOuterR ?? 162;

  const grouped: Record<SubjectId, ChapterMeta[]> = {
    physical: chapters.filter((c) => (c.subject ?? 'physical') === 'physical'),
    inorganic: chapters.filter((c) => c.subject === 'inorganic'),
    organic: chapters.filter((c) => c.subject === 'organic'),
  };

  const counts = new Map<ChapterId, { mcqs: number; ntaTraps: number; svgs: number }>();
  for (const ch of chapters) {
    counts.set(ch.id, { mcqs: 0, ntaTraps: 0, svgs: 0 });
  }
  const seenSvgs = new Map<ChapterId, Set<string>>();
  for (const q of questions) {
    const entry = counts.get(q.ch);
    if (!entry) continue;
    entry.mcqs += 1;
    if (q.style === 'nta') entry.ntaTraps += 1;
    if (q.svg && svgMap[q.svg]) {
      let set = seenSvgs.get(q.ch);
      if (!set) {
        set = new Set<string>();
        seenSvgs.set(q.ch, set);
      }
      set.add(q.svg);
    }
  }
  for (const [chId, set] of seenSvgs.entries()) {
    const entry = counts.get(chId);
    if (entry) entry.svgs = set.size;
  }

  let maxMcqs = 1;
  for (const c of counts.values()) {
    if (c.mcqs > maxMcqs) maxMcqs = c.mcqs;
  }

  // Leave subtle 10° visual gaps between the 3 branch sectors around full 360°
  const totalCh = Math.max(1, chapters.length);
  const gapDeg = 10;
  const usableDeg = 360 - gapDeg * 3;
  const order: SubjectId[] = ['physical', 'inorganic', 'organic'];
  const labels: Record<SubjectId, string> = {
    physical: 'Physical',
    inorganic: 'Inorganic',
    organic: 'Organic',
  };

  let cursor = -90;
  const nodes: RadarNode[] = [];
  const arcs: PolarArcMeta[] = [];

  for (const subject of order) {
    const list = grouped[subject];
    const span = (list.length / totalCh) * usableDeg;
    const startDeg = cursor;
    const endDeg = cursor + span;
    const step = list.length > 1 ? span / list.length : span;

    let branchMcqs = 0;
    list.forEach((ch, idx) => {
      const stat = counts.get(ch.id) ?? { mcqs: 0, ntaTraps: 0, svgs: 0 };
      branchMcqs += stat.mcqs;
      const angleDeg = startDeg + step * (idx + 0.5);
      const rad = degToRad(angleDeg);
      const ratio = Math.max(0.22, stat.mcqs / maxMcqs);
      const radius = innerR + ratio * (maxOuterR - innerR);
      const dotR = maxOuterR + 12;

      nodes.push({
        id: ch.id,
        short: ch.short,
        name: ch.name,
        subject,
        mcqs: stat.mcqs,
        ntaTraps: stat.ntaTraps,
        svgs: stat.svgs,
        angleDeg,
        radius,
        x1: Number((cx + innerR * Math.cos(rad)).toFixed(2)),
        y1: Number((cy + innerR * Math.sin(rad)).toFixed(2)),
        x2: Number((cx + radius * Math.cos(rad)).toFixed(2)),
        y2: Number((cy + radius * Math.sin(rad)).toFixed(2)),
        labelX: Number((cx + dotR * Math.cos(rad)).toFixed(2)),
        labelY: Number((cy + dotR * Math.sin(rad)).toFixed(2)),
        hasSvg: stat.svgs > 0,
      });
    });

    arcs.push({
      subject,
      label: labels[subject],
      startDeg,
      endDeg,
      pathD: arcPath(cx, cy, maxOuterR + 22, startDeg + 2, endDeg - 2),
      count: list.length,
      mcqs: branchMcqs,
    });

    cursor = endDeg + gapDeg;
  }

  return { nodes, arcs, maxMcqs };
}

export interface OrderingMiniItem {
  id: string;
  symbol: string;
  hint: string;
}

export const ORDERING_MINI_INITIAL: OrderingMiniItem[] = [
  { id: 'be', symbol: 'Be', hint: '1s² 2s²' },
  { id: 'n', symbol: 'N', hint: '1s² 2s² 2p³' },
  { id: 'li', symbol: 'Li', hint: '1s² 2s¹' },
  { id: 'b', symbol: 'B', hint: '1s² 2s² 2p¹' },
];

export const ORDERING_MINI_ANSWER = ['li', 'b', 'be', 'n'] as const;

export function checkOrderingMini(ids: string[]): {
  exact: boolean;
  correctCount: number;
  matches: boolean[];
} {
  const matches = ORDERING_MINI_ANSWER.map((ans, idx) => ids[idx] === ans);
  const correctCount = matches.filter(Boolean).length;
  return {
    exact: ids.length === ORDERING_MINI_ANSWER.length && correctCount === ORDERING_MINI_ANSWER.length,
    correctCount,
    matches,
  };
}

export type LandingChapterSort = 'curriculum' | 'traps' | 'diagrams';

export interface LandingChapterRow {
  ch: ChapterMeta;
  index: number;
  subject: SubjectId;
  mcqs: number;
  ntaTraps: number;
  svgs: number;
}

export function buildLandingChapterRows(
  chapters: ChapterMeta[],
  questions: Question[],
  svgMap: Record<string, string>
): LandingChapterRow[] {
  return chapters.map((ch, idx) => {
    const qs = questions.filter((q) => q.ch === ch.id);
    const ntaTraps = qs.filter((q) => q.style === 'nta').length;
    const svgSet = new Set<string>();
    for (const q of qs) {
      if (q.svg && svgMap[q.svg]) svgSet.add(q.svg);
    }
    return {
      ch,
      index: idx + 1,
      subject: (ch.subject ?? 'physical') as SubjectId,
      mcqs: qs.length,
      ntaTraps,
      svgs: svgSet.size,
    };
  });
}

export function filterAndSortLandingChapters(
  rows: LandingChapterRow[],
  filter: 'all' | SubjectId,
  query: string,
  sort: LandingChapterSort
): LandingChapterRow[] {
  const q = query.trim().toLowerCase();
  const filtered = rows.filter((row) => {
    if (filter !== 'all' && row.subject !== filter) return false;
    if (!q) return true;
    return (
      row.ch.name.toLowerCase().includes(q) ||
      row.ch.short.toLowerCase().includes(q) ||
      row.subject.includes(q)
    );
  });

  if (sort === 'traps') {
    return [...filtered].sort((a, b) => b.ntaTraps - a.ntaTraps || a.index - b.index);
  }
  if (sort === 'diagrams') {
    return [...filtered].sort((a, b) => b.svgs - a.svgs || a.index - b.index);
  }
  return filtered;
}
