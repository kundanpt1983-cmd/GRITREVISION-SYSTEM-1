import type { ChapterId } from '../types/grit';

export interface ConversionStep {
  reagentPrompt: string;
  options: string[];
  correctIdx: number;
  productLabel: string;
  hint: string;
  explanation: string;
}

export interface ConversionChain {
  id: string;
  title: string;
  difficulty: 'Core' | 'Tricky' | 'JEE Adv';
  startCompound: string;
  targetCompound: string;
  chapters: ChapterId[];
  steps: ConversionStep[];
  trap: string;
}

export const CONVERSION_CHAINS: ConversionChain[] = [
  {
    id: 'chain-benzene-phenol',
    title: 'Benzene → Phenol via Diazonium Route',
    difficulty: 'Core',
    startCompound: 'C₆H₆ (Benzene)',
    targetCompound: 'C₆H₅OH (Phenol)',
    chapters: ['hc', 'am', 'ape'],
    trap: 'Use warm H₂O (not Cu₂Cl₂!) in the final step to hydrolyse BDC into Phenol.',
    steps: [
      {
        reagentPrompt: 'Step 1: C₆H₆ → C₆H₅NO₂',
        options: ['conc. HNO₃ + conc. H₂SO₄', 'NaNO₂ + HCl (0–5°C)', 'dil. HNO₃', 'NH₃ / Δ'],
        correctIdx: 0,
        productLabel: 'Nitrobenzene (C₆H₅NO₂)',
        hint: 'Electrophilic nitration generates NO₂⁺.',
        explanation: 'Conc. HNO₃ + H₂SO₄ generates nitronium ion (NO₂⁺) to nitrate benzene cleanly.',
      },
      {
        reagentPrompt: 'Step 2: C₆H₅NO₂ → C₆H₅NH₂',
        options: ['PCC / CH₂Cl₂', 'Sn + HCl (or Fe + HCl)', 'Br₂ / KOH', 'O₃ / Zn'],
        correctIdx: 1,
        productLabel: 'Aniline (C₆H₅NH₂)',
        hint: 'Reduce the nitro group selectively with metal + acid.',
        explanation: 'Sn/HCl or Fe/HCl reduces aromatic –NO₂ cleanly into primary aromatic amine (aniline).',
      },
      {
        reagentPrompt: 'Step 3: C₆H₅NH₂ → C₆H₅N₂⁺Cl⁻',
        options: ['NaNO₂ + HCl, 0–5°C', 'CHCl₃ + KOH, Δ', 'Ac₂O / Pyridine', 'CuCl / HCl'],
        correctIdx: 0,
        productLabel: 'Benzenediazonium Chloride (BDC)',
        hint: 'Keep temperature ice-cold (273–278 K) to stabilize the diazonium salt.',
        explanation: 'Diazotization below 5°C traps the unstable Ar–N₂⁺Cl⁻ ion.',
      },
      {
        reagentPrompt: 'Step 4: C₆H₅N₂⁺Cl⁻ → C₆H₅OH',
        options: ['H₃PO₂', 'Warm H₂O', 'CuCN / KCN', 'KI'],
        correctIdx: 1,
        productLabel: 'Phenol (C₆H₅OH)',
        hint: 'Simple aqueous hydrolysis replaces N₂⁺ with –OH.',
        explanation: 'Warming aqueous BDC releases N₂ gas and forms phenol cleanly.',
      },
    ],
  },
  {
    id: 'chain-ethanol-propanol',
    title: 'Step-Up: Ethanol → Propan-1-amine',
    difficulty: 'Core',
    startCompound: 'CH₃CH₂OH',
    targetCompound: 'CH₃CH₂CH₂NH₂',
    chapters: ['ape', 'hh', 'am'],
    trap: 'Use KCN (NOT AgCN!) so you get nitrile (–CN) instead of isocyanide (–NC).',
    steps: [
      {
        reagentPrompt: 'Step 1: CH₃CH₂OH → CH₃CH₂Cl',
        options: ['SOCl₂ (Darzen)', 'alc. KOH', 'KMnO₄', 'NaBH₄'],
        correctIdx: 0,
        productLabel: 'Chloroethane',
        hint: 'Gives gaseous side-products SO₂ and HCl leaving pure halide.',
        explanation: 'SOCl₂ cleanly converts 1° alcohol into alkyl chloride without rearrangement.',
      },
      {
        reagentPrompt: 'Step 2: CH₃CH₂Cl → CH₃CH₂CN',
        options: ['AgCN', 'KCN (alc.)', 'NH₃ (excess)', 'NaNO₂'],
        correctIdx: 1,
        productLabel: 'Propanenitrile (+1 C)',
        hint: 'Ionic cyanide attacks via C to build a new C–C bond.',
        explanation: 'Ionic KCN yields alkyl cyanide (nitrile), stepping up the carbon chain by 1.',
      },
      {
        reagentPrompt: 'Step 3: CH₃CH₂CN → CH₃CH₂CH₂NH₂',
        options: ['LiAlH₄ / ether (or H₂/Ni)', 'Br₂ / KOH', 'DIBAL-H, −78°C', 'H₃O⁺, boil'],
        correctIdx: 0,
        productLabel: 'Propan-1-amine',
        hint: 'Complete reduction of C≡N adds 2 H₂ equivalents.',
        explanation: 'LiAlH₄ or catalytic hydrogenation reduces nitriles all the way to 1° amines (Mendius route).',
      },
    ],
  },
  {
    id: 'chain-toluene-salicyl',
    title: 'Toluene → Benzaldehyde → Cinnamic Acid',
    difficulty: 'Tricky',
    startCompound: 'C₆H₅CH₃ (Toluene)',
    targetCompound: 'C₆H₅CH=CHCOOH',
    chapters: ['hc', 'akc'],
    trap: 'Etard stops at benzaldehyde; KMnO₄ would overshoot straight to benzoic acid.',
    steps: [
      {
        reagentPrompt: 'Step 1: C₆H₅CH₃ → C₆H₅CHO',
        options: ['KMnO₄ / H⁺, Δ', 'CrO₂Cl₂ / CS₂ then H₃O⁺ (Etard)', 'NaBH₄', 'Zn–Hg / HCl'],
        correctIdx: 1,
        productLabel: 'Benzaldehyde (C₆H₅CHO)',
        hint: 'Mild chromyl chloride complex arrests oxidation at aldehyde.',
        explanation: 'Etard reaction selectively oxidises the methyl side chain to benzaldehyde.',
      },
      {
        reagentPrompt: 'Step 2: C₆H₅CHO → C₆H₅CH=CHCOOH',
        options: ['(CH₃CO)₂O + CH₃COONa, Δ (Perkin)', 'conc. NaOH (Cannizzaro)', 'Tollens reagent', 'I₂ + NaOH'],
        correctIdx: 0,
        productLabel: 'Cinnamic acid',
        hint: 'Aromatic aldehyde + acid anhydride + sodium salt of the acid.',
        explanation: 'Perkin condensation yields α,β-unsaturated aromatic carboxylic acid (cinnamic acid).',
      },
    ],
  },
  {
    id: 'chain-phenol-aspirin',
    title: 'Phenol → Salicylic Acid → Aspirin',
    difficulty: 'Core',
    startCompound: 'C₆H₅OH (Phenol)',
    targetCompound: '2-Acetoxybenzoic acid (Aspirin)',
    chapters: ['ape', 'akc'],
    trap: 'Kolbe–Schmidt uses CO₂ (gives –COOH); Reimer–Tiemann uses CHCl₃ (gives –CHO).',
    steps: [
      {
        reagentPrompt: 'Step 1: Phenol → Sodium Salicylate → Salicylic Acid',
        options: ['NaOH, then CO₂ (4–7 atm, 140°C), H⁺', 'CHCl₃ + aq. NaOH', 'Zn dust, Δ', 'Br₂ / H₂O'],
        correctIdx: 0,
        productLabel: 'Salicylic acid (o-HOC₆H₄COOH)',
        hint: 'Kolbe–Schmidt carboxylation uses carbon dioxide as electrophile.',
        explanation: 'Phenoxide ion undergoes ortho-selective carboxylation with CO₂ to yield salicylic acid.',
      },
      {
        reagentPrompt: 'Step 2: Salicylic Acid → Aspirin',
        options: ['(CH₃CO)₂O / conc. H₂SO₄ (acetylation)', 'CH₃OH / H⁺ (esterification)', 'NaHCO₃', 'LiAlH₄'],
        correctIdx: 0,
        productLabel: 'Aspirin (Acetylsalicylic acid)',
        hint: 'Acetylate the phenolic –OH, NOT the –COOH group!',
        explanation: 'Acetic anhydride acetylates the phenolic –OH leaving –COOH free to produce aspirin.',
      },
    ],
  },
  {
    id: 'chain-ethyne-acetophenone',
    title: 'Ethyne → Benzene → Acetophenone',
    difficulty: 'Core',
    startCompound: 'HC≡CH (Ethyne)',
    targetCompound: 'C₆H₅COCH₃',
    chapters: ['hc', 'akc'],
    trap: 'Friedel–Crafts acylation avoids polyalkylation and carbocation rearrangement.',
    steps: [
      {
        reagentPrompt: 'Step 1: 3 HC≡CH → C₆H₆',
        options: ['Red-hot Fe tube, 873 K', 'Lindlar catalyst', 'Na / liq. NH₃', 'HgSO₄ / H₂SO₄'],
        correctIdx: 0,
        productLabel: 'Benzene (C₆H₆)',
        hint: 'Cyclic trimerization of ethyne.',
        explanation: 'Passing ethyne through a red-hot iron tube at 873 K gives aromatic benzene.',
      },
      {
        reagentPrompt: 'Step 2: C₆H₆ → C₆H₅COCH₃',
        options: ['CH₃COCl / anhy. AlCl₃', 'CH₃Cl / anhy. AlCl₃', 'CH₃CHO / H⁺', 'KMnO₄ / OH⁻'],
        correctIdx: 0,
        productLabel: 'Acetophenone',
        hint: 'Friedel–Crafts acylation attaches CH₃CO⁺.',
        explanation: 'CH₃COCl + anhy. AlCl₃ generates acylium ion to give acetophenone cleanly.',
      },
      {
        reagentPrompt: 'Step 3 (Bonus): C₆H₅COCH₃ → Yellow ppt',
        options: ['Fehling solution', 'NaOH + I₂ (Iodoform)', 'Lucas reagent', 'Hinsberg reagent'],
        correctIdx: 1,
        productLabel: 'CHI₃ (yellow) + C₆H₅COONa',
        hint: 'Acetophenone contains a methyl ketone (CH₃CO–) group.',
        explanation: 'All methyl ketones (CH₃CO–) give positive yellow CHI₃ precipitate with NaOH + I₂.',
      },
    ],
  },
  {
    id: 'chain-step-down-amide',
    title: 'Step-Down: Propanamide → Methanamine',
    difficulty: 'Tricky',
    startCompound: 'CH₃CH₂CONH₂',
    targetCompound: 'CH₃NH₂ (or CH₃CH₂NH₂)',
    chapters: ['am', 'akc'],
    trap: 'HBD drops 1 carbon cleanly while retaining the –NH₂ group (unlike LiAlH₄ which keeps all carbons).',
    steps: [
      {
        reagentPrompt: 'Step 1: CH₃CH₂CONH₂ → CH₃CH₂NH₂ (−1 C)',
        options: ['Br₂ + KOH (HBD)', 'LiAlH₄ / ether', 'P₂O₅, Δ', 'HNO₂'],
        correctIdx: 0,
        productLabel: 'Ethanamine (CH₃CH₂NH₂)',
        hint: 'Hofmann bromamide degradation removes the carbonyl carbon as CO₃²⁻.',
        explanation: 'HBD transforms a 1° amide into a 1° amine with one fewer carbon atom.',
      },
      {
        reagentPrompt: 'Step 2: CH₃CH₂NH₂ → CH₃CH₂OH',
        options: ['HNO₂ (NaNO₂ + HCl)', 'CHCl₃ + KOH', 'PhSO₂Cl', 'Br₂ / H₂O'],
        correctIdx: 0,
        productLabel: 'Ethanol (CH₃CH₂OH)',
        hint: 'Aliphatic diazonium ions rapidly collapse with water losing N₂.',
        explanation: 'Unlike aryl amines, aliphatic 1° amines react with HNO₂ to give alcohols + N₂ gas.',
      },
      {
        reagentPrompt: 'Step 3: CH₃CH₂OH → CH₃COOH',
        options: ['PCC', 'alk. KMnO₄, Δ then H⁺', 'Cu / 573 K', 'H₂ / Pd'],
        correctIdx: 1,
        productLabel: 'Acetic acid (CH₃COOH)',
        hint: 'Strong oxidiser pushes 1° alcohol past aldehyde to acid.',
        explanation: 'Alkaline KMnO₄ oxidises primary alcohols completely to carboxylic acids.',
      },
    ],
  },
  {
    id: 'chain-propene-propanal',
    title: 'Propene → Propan-1-ol → Propanal',
    difficulty: 'Core',
    startCompound: 'CH₃CH=CH₂ (Propene)',
    targetCompound: 'CH₃CH₂CHO (Propanal)',
    chapters: ['hc', 'ape', 'akc'],
    trap: 'Use HBO (anti-Markovnikov) + PCC so the aldehyde does NOT over-oxidise to propanoic acid.',
    steps: [
      {
        reagentPrompt: 'Step 1: Propene → Propan-1-ol (anti-Markovnikov)',
        options: ['B₂H₆ / THF, then H₂O₂ / OH⁻ (HBO)', 'Hg(OAc)₂ / H₂O, then NaBH₄ (OMDM)', 'dil. H₂SO₄', 'HCl / H₂O'],
        correctIdx: 0,
        productLabel: 'Propan-1-ol',
        hint: 'Anti-Markovnikov syn-hydration without rearrangement.',
        explanation: 'Hydroboration-oxidation places –OH on the less-substituted terminal carbon.',
      },
      {
        reagentPrompt: 'Step 2: Propan-1-ol → Propanal (STOP at aldehyde)',
        options: ['PCC / CH₂Cl₂', 'K₂Cr₂O₇ / H₂SO₄ (Jones)', 'alk. KMnO₄', 'HNO₃'],
        correctIdx: 0,
        productLabel: 'Propanal (CH₃CH₂CHO)',
        hint: 'Anhydrous Cr(VI) reagent stops cleanly at aldehyde.',
        explanation: 'PCC in anhydrous CH₂Cl₂ prevents gem-diol formation and halts oxidation at aldehyde.',
      },
    ],
  },
  {
    id: 'chain-aniline-tribromo',
    title: 'Aniline → p-Bromoaniline (Protection Trick)',
    difficulty: 'JEE Adv',
    startCompound: 'C₆H₅NH₂ (Aniline)',
    targetCompound: '4-Bromoaniline',
    chapters: ['am', 'goc'],
    trap: 'Direct Br₂/H₂O gives 2,4,6-tribromoaniline! Always protect –NH₂ with Ac₂O first.',
    steps: [
      {
        reagentPrompt: 'Step 1: Protect –NH₂ group of Aniline',
        options: ['Ac₂O / Pyridine', 'Br₂ / H₂O', 'HNO₃ / H₂SO₄', 'NaNO₂ / HCl'],
        correctIdx: 0,
        productLabel: 'Acetanilide (C₆H₅NHCOCH₃)',
        hint: 'Reduce ring activation by putting a carbonyl lone-pair sink on N.',
        explanation: 'Acetylation dampens the strong +M activation of –NH₂ so monobromination occurs.',
      },
      {
        reagentPrompt: 'Step 2: Monobrominate at para position',
        options: ['Br₂ / CH₃COOH', 'HBr / H₂O₂', 'NBS', 'PBr₃'],
        correctIdx: 0,
        productLabel: 'p-Bromoacetanilide',
        hint: 'Steric bulk of –NHCOCH₃ directs Br⁺ almost exclusively to para.',
        explanation: 'Br₂ in acetic acid gives p-bromoacetanilide as the major product.',
      },
      {
        reagentPrompt: 'Step 3: Deprotect back to p-Bromoaniline',
        options: ['H₃O⁺ or OH⁻, Δ (hydrolysis)', 'LiAlH₄', 'PCC', 'Sn / HCl'],
        correctIdx: 0,
        productLabel: 'p-Bromoaniline',
        hint: 'Cleaving the amide restores the free –NH₂.',
        explanation: 'Acidic or alkaline hydrolysis cleanly removes the acetyl protecting group.',
      },
    ],
  },
  {
    id: 'chain-acid-aldehyde',
    title: 'Carboxylic Acid → Aldehyde (Rosenmund)',
    difficulty: 'Core',
    startCompound: 'R–COOH',
    targetCompound: 'R–CHO',
    chapters: ['akc'],
    trap: 'Poison BaSO₄ + S/quinoline stops reduction at aldehyde instead of rushing to 1° alcohol.',
    steps: [
      {
        reagentPrompt: 'Step 1: R–COOH → R–COCl',
        options: ['SOCl₂ (or PCl₅)', 'NaBH₄', 'Ag₂O', 'alc. KOH'],
        correctIdx: 0,
        productLabel: 'Acyl chloride (R–COCl)',
        hint: 'Convert acid to the most reactive carboxylic derivative.',
        explanation: 'SOCl₂ gives pure acyl chloride with gaseous SO₂ and HCl escaping.',
      },
      {
        reagentPrompt: 'Step 2: R–COCl → R–CHO (STOP at aldehyde)',
        options: ['H₂ / Pd–BaSO₄ (Rosenmund)', 'LiAlH₄ (excess)', 'RMgX (excess)', 'NH₃ / Δ'],
        correctIdx: 0,
        productLabel: 'Aldehyde (R–CHO)',
        hint: 'Partially poisoned Pd catalyst prevents over-reduction.',
        explanation: 'Rosenmund reduction halts cleanly at the aldehyde stage.',
      },
    ],
  },
  {
    id: 'chain-bromopropane-butanoic',
    title: '2-Bromopropane → Propene → 1-Bromopropane',
    difficulty: 'Tricky',
    startCompound: 'CH₃CH(Br)CH₃',
    targetCompound: 'CH₃CH₂CH₂Br',
    chapters: ['hh', 'hc'],
    trap: 'Peroxide effect (Kharasch) works ONLY for HBr — NEVER for HCl or HI!',
    steps: [
      {
        reagentPrompt: 'Step 1: 2-Bromopropane → Propene',
        options: ['alc. KOH, Δ (E2)', 'aq. KOH (SN2)', 'Na / dry ether', 'Zn / HCl'],
        correctIdx: 0,
        productLabel: 'Propene (CH₃CH=CH₂)',
        hint: 'Alcoholic base triggers β-elimination (dehydrohalogenation).',
        explanation: 'Hot alcoholic KOH drives E2 elimination to yield propene.',
      },
      {
        reagentPrompt: 'Step 2: Propene → 1-Bromopropane',
        options: ['HBr + R₂O₂ (Peroxide effect)', 'HBr alone', 'HCl + R₂O₂', 'Br₂ / CCl₄'],
        correctIdx: 0,
        productLabel: '1-Bromopropane',
        hint: 'Anti-Markovnikov free-radical addition.',
        explanation: 'Peroxide flips HBr addition to anti-Markovnikov, placing Br at C-1.',
      },
    ],
  },
];

export interface RoadmapEntry {
  id: string;
  from: string;
  to: string;
  reagent: string;
  named?: string;
  family: 'Hydrocarbons' | 'Halides & Alcohols' | 'Carbonyls & Acids' | 'Amines & BDC';
  ch: ChapterId;
  trap: string;
}

export const CONVERSION_ROADMAP: RoadmapEntry[] = [
  { id: 'rm-1', from: 'Alkane (R–H)', to: 'Alkyl halide (R–X)', reagent: 'X₂ / hν (free radical)', family: 'Hydrocarbons', ch: 'hc', trap: 'Br₂ is highly selective (3° > 2° > 1°); Cl₂ is less selective.' },
  { id: 'rm-2', from: 'Alkene', to: '1° Alcohol (anti-Mark.)', reagent: 'B₂H₆/THF, H₂O₂/OH⁻', named: 'HBO', family: 'Hydrocarbons', ch: 'hc', trap: 'Zero carbocation rearrangement; syn addition of H and OH.' },
  { id: 'rm-3', from: 'Alkene', to: '2° Alcohol (Mark. no rearr.)', reagent: 'Hg(OAc)₂/H₂O, NaBH₄', named: 'OMDM', family: 'Hydrocarbons', ch: 'hc', trap: 'No rearrangement — preferred over dil. H₂SO₄ hydration.' },
  { id: 'rm-4', from: 'Ethyne', to: 'Benzene', reagent: 'Red-hot Fe tube, 873 K', family: 'Hydrocarbons', ch: 'hc', trap: 'Classic entry bridge from aliphatic alkynes to aromatics.' },
  { id: 'rm-5', from: 'R–X', to: 'R–R (2× carbons, even)', reagent: 'Na / dry ether', named: 'Wurtz', family: 'Halides & Alcohols', ch: 'hh', trap: 'Fails poorly for 3° halides (elimination) & unsymmetrical mixtures.' },
  { id: 'rm-6', from: 'R–X', to: 'R–CN (+1 C)', reagent: 'KCN (alc.)', family: 'Halides & Alcohols', ch: 'hh', trap: 'AgCN gives R–NC (isocyanide), NOT nitrile!' },
  { id: 'rm-7', from: 'R–OH', to: 'R–Cl (pure)', reagent: 'SOCl₂', named: 'Darzen', family: 'Halides & Alcohols', ch: 'ape', trap: 'Side-products SO₂ and HCl are gases and escape cleanly.' },
  { id: 'rm-8', from: '1° R–OH', to: 'Aldehyde (R–CHO)', reagent: 'PCC / CH₂Cl₂', family: 'Halides & Alcohols', ch: 'ape', trap: 'Use anhydrous PCC so it never over-oxidises to –COOH.' },
  { id: 'rm-9', from: 'Phenol', to: 'Salicylaldehyde', reagent: 'CHCl₃ + aq. NaOH, H⁺', named: 'Reimer–Tiemann', family: 'Halides & Alcohols', ch: 'ape', trap: 'Electrophile is neutral dichlorocarbene (:CCl₂); ortho major.' },
  { id: 'rm-10', from: 'R–COCl', to: 'R–CHO', reagent: 'H₂ / Pd–BaSO₄', named: 'Rosenmund', family: 'Carbonyls & Acids', ch: 'akc', trap: 'BaSO₄ poisons Pd to stop at aldehyde.' },
  { id: 'rm-11', from: 'R–CN', to: 'R–CHO', reagent: 'SnCl₂/HCl or DIBAL-H (−78°C)', named: 'Stephen', family: 'Carbonyls & Acids', ch: 'akc', trap: 'Keep DIBAL-H cold (−78°C) to stop at aldehyde.' },
  { id: 'rm-12', from: 'R–CHO (no α-H)', to: 'R–CH₂OH + R–COO⁻', reagent: 'conc. NaOH / KOH', named: 'Cannizzaro', family: 'Carbonyls & Acids', ch: 'akc', trap: 'Requires ZERO α-H (HCHO, PhCHO); with α-H gives Aldol!' },
  { id: 'rm-13', from: 'R–COOH', to: 'R–CH₂–OH', reagent: 'LiAlH₄ (NOT NaBH₄)', family: 'Carbonyls & Acids', ch: 'akc', trap: 'NaBH₄ cannot reduce –COOH or esters!' },
  { id: 'rm-14', from: 'R–CONH₂', to: 'R–NH₂ (−1 C)', reagent: 'Br₂ + KOH', named: 'Hofmann (HBD)', family: 'Amines & BDC', ch: 'am', trap: 'Guaranteed 1-carbon step-down reaction!' },
  { id: 'rm-15', from: 'Ar–NH₂', to: 'Ar–N₂⁺Cl⁻ (BDC)', reagent: 'NaNO₂ + HCl (0–5°C)', family: 'Amines & BDC', ch: 'am', trap: 'Above 5°C, BDC hydrolyses directly into phenol + N₂!' },
  { id: 'rm-16', from: 'Ar–N₂⁺Cl⁻', to: 'Ar–H (deamination)', reagent: 'H₃PO₂ + H₂O (or EtOH)', family: 'Amines & BDC', ch: 'am', trap: 'Used to remove –NH₂ after using it as a directing group.' },
  { id: 'rm-17', from: 'Ar–N₂⁺Cl⁻', to: 'Ar–Cl / Ar–Br / Ar–CN', reagent: 'CuCl/HCl · CuBr/HBr · CuCN', named: 'Sandmeyer', family: 'Amines & BDC', ch: 'am', trap: 'Ar–I only needs warm KI (no Cu catalyst!).' },
  { id: 'rm-18', from: 'R–X (1° aliph.)', to: 'Pure 1° R–NH₂', reagent: 'K-phthalimide, then OH⁻', named: 'Gabriel', family: 'Amines & BDC', ch: 'am', trap: 'NEVER makes aniline (Ar–X does not undergo SN2).' },
];
