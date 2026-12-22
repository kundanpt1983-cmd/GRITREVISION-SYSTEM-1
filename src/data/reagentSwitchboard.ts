import type { ChapterId } from '../types/grit';

export type ReagentCategory = 'all' | 'reduction' | 'oxidation' | 'substitution' | 'test' | 'named';

export interface ReagentSubstrateRow {
  substrate: string;
  product: string;
  note: string;
  ch: ChapterId;
}

export interface ReagentEntry {
  id: string;
  formula: string;
  name: string;
  category: Exclude<ReagentCategory, 'all'>;
  chapters: ChapterId[];
  aliases: string[];
  matchKeywords: string[];
  trap: string;
  trapHi: string;
  rows: ReagentSubstrateRow[];
}

export const REAGENT_SWITCHBOARD: ReagentEntry[] = [
  {
    id: 'nabh4',
    formula: 'NaBH₄',
    name: 'Sodium Borohydride (Mild Hydride)',
    category: 'reduction',
    chapters: ['ape', 'akc'],
    aliases: ['nabh4', 'borohydride', 'mild hydride', 'selective reduction'],
    matchKeywords: ['nabh4', 'nabh₄', 'borohydride'],
    trap: 'Does NOT reduce acids, esters, amides, nitriles, or isolated C=C — EXCEPT it DOES reduce acid chlorides (RCOCl → RCH₂OH)!',
    trapHi: 'NaBH₄ acid/ester/amide ko nahi chhoota, par acid chloride (RCOCl) ko alcohol mein reduce kar deta hai!',
    rows: [
      { substrate: 'Aldehyde (R–CHO)', product: '1° Alcohol (R–CH₂OH)', note: 'Fast, chemoselective', ch: 'akc' },
      { substrate: 'Ketone (R–CO–R′)', product: '2° Alcohol (R–CH(OH)–R′)', note: 'Leaves C=C untouched', ch: 'akc' },
      { substrate: 'Acid Chloride (R–COCl)', product: '1° Alcohol (R–CH₂OH)', note: 'High-yield exam exception!', ch: 'akc' },
      { substrate: 'RCOOH / RCOOR′ / RCONH₂ / RCN', product: 'No Reaction', note: 'Too weak to reduce', ch: 'akc' },
    ],
  },
  {
    id: 'lialh4',
    formula: 'LiAlH₄',
    name: 'Lithium Aluminium Hydride (Strong Hydride)',
    category: 'reduction',
    chapters: ['ape', 'akc', 'am'],
    aliases: ['lialh4', 'lah', 'strong hydride', 'lithium aluminum'],
    matchKeywords: ['lialh4', 'lialh₄', 'lithium aluminium'],
    trap: 'Reduces almost every polar C=O/C≡N/NO₂ group, but NEVER isolated C=C or C≡C (except cinnamic acid-type conjugated systems).',
    trapHi: 'LiAlH₄ polar groups (acid, ester, amide, CN, NO₂) sab reduce karta hai, par isolated C=C nahi!',
    rows: [
      { substrate: 'Aldehyde / Ketone', product: '1° / 2° Alcohol', note: 'Workup with H₂O / H₃O⁺', ch: 'akc' },
      { substrate: 'Carboxylic Acid (RCOOH)', product: '1° Alcohol (RCH₂OH)', note: 'Via dry ether, then H₃O⁺', ch: 'akc' },
      { substrate: 'Ester (RCOOR′)', product: 'RCH₂OH + R′OH', note: 'Two alcohols formed', ch: 'akc' },
      { substrate: 'Amide (RCONH₂) / Nitrile (RCN)', product: '1° Amine (RCH₂NH₂)', note: 'Same carbon count', ch: 'am' },
      { substrate: 'Nitroalkane (RNO₂) / ArNO₂', product: 'RNH₂ / Azo compound', note: 'ArNO₂ gives Ar–N=N–Ar!', ch: 'am' },
    ],
  },
  {
    id: 'dibalh',
    formula: 'DIBAL-H',
    name: 'Diisobutylaluminium Hydride (−78°C)',
    category: 'reduction',
    chapters: ['akc'],
    aliases: ['dibal', 'dibal-h', 'diisobutyl'],
    matchKeywords: ['dibal', 'dibal-h', 'diisobutyl'],
    trap: 'Strictly stops at ALDEHYDE (R–CHO) after H₂O workup — do NOT over-reduce to alcohol!',
    trapHi: 'DIBAL-H ester aur nitrile dono ko aldehyde pe rok deta hai (−78°C, phir H₂O)!',
    rows: [
      { substrate: 'Ester (R–COOR′)', product: 'R–CHO + R′OH', note: 'Low temp (−78°C) + H₂O', ch: 'akc' },
      { substrate: 'Nitrile (R–CN)', product: 'R–CHO', note: 'Imine hydrolyzed by H₂O', ch: 'akc' },
      { substrate: 'Acid Chloride (R–COCl)', product: 'R–CHO', note: 'Alternative to Rosenmund', ch: 'akc' },
    ],
  },
  {
    id: 'b2h6',
    formula: 'B₂H₆ / AcOH',
    name: 'Diborane (Chemoselective Reduction)',
    category: 'reduction',
    chapters: ['hc', 'ape', 'akc'],
    aliases: ['b2h6', 'diborane', 'bh3', 'acoh'],
    matchKeywords: ['b2h6', 'b₂h₆', 'diborane'],
    trap: 'B₂H₆/THF reduces –COOH faster than esters, –NO₂, or –X; B₂H₆ + AcOH turns alkynes into cis-alkenes.',
    trapHi: 'B₂H₆/THF carboxylic acid ko selectively 1° alcohol banata hai (ester/NO₂/halo safe rehte hain)!',
    rows: [
      { substrate: 'Carboxylic Acid (R–COOH)', product: '1° Alcohol (R–CH₂OH)', note: 'Ignores –NO₂, –X, –COOR', ch: 'akc' },
      { substrate: 'Alkyne (R–C≡C–R)', product: 'cis-Alkene (with AcOH)', note: 'Syn hydroboration + protonolysis', ch: 'hc' },
      { substrate: 'Alkene (+ H₂O₂ / OH⁻)', product: 'Anti-Markovnikov Alcohol', note: 'No carbocation shift', ch: 'ape' },
    ],
  },
  {
    id: 'pcc',
    formula: 'PCC / PDC',
    name: 'Pyridinium Chlorochromate / Dichromate',
    category: 'oxidation',
    chapters: ['ape', 'akc'],
    aliases: ['pcc', 'pdc', 'collins', 'mild oxidant', 'anhydrous'],
    matchKeywords: ['pcc', 'pdc', 'collins'],
    trap: 'Anhydrous (in CH₂Cl₂) so there is NO water to hydrate RCHO → stops cleanly at aldehyde, never acid!',
    trapHi: 'PCC/PDC mein paani nahi hota (CH₂Cl₂ solvent), isliye 1° alcohol aldehyde pe ruk jaata hai!',
    rows: [
      { substrate: '1° Alcohol (RCH₂OH)', product: 'Aldehyde (RCHO)', note: 'Stops cleanly; no over-ox', ch: 'ape' },
      { substrate: '2° Alcohol (R₂CHOH)', product: 'Ketone (R₂C=O)', note: 'High yield', ch: 'ape' },
      { substrate: '3° Alcohol (R₃COH)', product: 'No Reaction', note: 'No α-hydrogen', ch: 'ape' },
    ],
  },
  {
    id: 'kmno4',
    formula: 'KMnO₄ / Jones',
    name: 'Strong Oxidants (KMnO₄, K₂Cr₂O₇/H⁺, CrO₃/H₂SO₄)',
    category: 'oxidation',
    chapters: ['hc', 'ape', 'akc'],
    aliases: ['kmno4', 'k2cr2o7', 'jones', 'strong oxidant', 'baeyer'],
    matchKeywords: ['kmno4', 'kmno₄', 'jones', 'k2cr2o7', 'k₂cr₂o₇'],
    trap: 'Hot alkaline KMnO₄ cleaves ANY alkylbenzene (with ≥1 benzylic H) directly to benzoic acid (C₆H₅COOH) regardless of chain length!',
    trapHi: 'Benzylic H ho toh chain kitni bhi lambi ho — hot KMnO₄ seedha Benzoic acid banata hai! (t-butyl nahi deta.)',
    rows: [
      { substrate: '1° Alcohol', product: 'Carboxylic Acid (RCOOH)', note: 'Over-oxidizes past aldehyde', ch: 'ape' },
      { substrate: '2° Alcohol', product: 'Ketone (R₂C=O)', note: 'Mild heating stops here', ch: 'ape' },
      { substrate: 'Alkylbenzene (≥1 α-H)', product: 'Benzoic Acid (PhCOOH)', note: 'tert-butylbenzene → NR', ch: 'akc' },
      { substrate: 'Alkene (cold dil. Baeyer)', product: 'syn-1,2-Diol', note: 'Purple colour discharges', ch: 'hc' },
    ],
  },
  {
    id: 'cu300',
    formula: 'Cu / 300°C',
    name: 'Red-Hot Copper (Catalytic Dehydrogenation)',
    category: 'oxidation',
    chapters: ['ape'],
    aliases: ['cu', '300', '573', 'copper', 'dehydrogenation'],
    matchKeywords: ['cu / 300', 'cu/300', '573 k', 'red-hot copper'],
    trap: 'Unlike PCC/Jones (NR on 3°), Cu/300°C DEHYDRATES 3° alcohols to ALKENES!',
    trapHi: 'Cu/300°C pe 1°→Aldehyde, 2°→Ketone, aur 3°→No Reaction nahi, ALKENE (dehydration)!',
    rows: [
      { substrate: '1° Alcohol', product: 'Aldehyde (RCHO) + H₂↑', note: 'Dehydrogenation', ch: 'ape' },
      { substrate: '2° Alcohol', product: 'Ketone (R₂CO) + H₂↑', note: 'Dehydrogenation', ch: 'ape' },
      { substrate: '3° Alcohol', product: 'Alkene + H₂O', note: 'Dehydration trap!', ch: 'ape' },
    ],
  },
  {
    id: 'ozonolysis',
    formula: 'O₃ + Zn/H₂O',
    name: 'Reductive Ozonolysis (vs H₂O₂ Oxidative)',
    category: 'oxidation',
    chapters: ['hc', 'akc'],
    aliases: ['o3', 'ozone', 'ozonolysis', 'zn/h2o', 'me2s', 'dms'],
    matchKeywords: ['ozonolysis', 'o3', 'o₃', 'zn/h2o'],
    trap: 'Shortcut: cleave C=C and put =O on both carbons. With Zn/H₂O or Me₂S stop at RCHO; with H₂O₂ oxidize H–C=O to –COOH.',
    trapHi: 'C=C kaato aur dono side =O chipkao. Zn/H₂O = aldehyde rukega; H₂O₂ = acid ban jaayega.',
    rows: [
      { substrate: 'R₂C=CR′₂ (Zn/H₂O)', product: 'R₂C=O + O=CR′₂', note: 'Reductive cleavage', ch: 'hc' },
      { substrate: 'RCH=CHR′ (H₂O₂)', product: 'RCOOH + R′COOH', note: 'Oxidative cleavage', ch: 'hc' },
      { substrate: 'Terminal Alkene (=CH₂)', product: 'HCHO (or HCOOH/CO₂)', note: 'Used to locate = position', ch: 'hc' },
    ],
  },
  {
    id: 'chcl3_koh',
    formula: 'CHCl₃ + KOH',
    name: 'Chloroform + Alcoholic Base (Dichlorocarbene :CCl₂)',
    category: 'test',
    chapters: ['ape', 'am'],
    aliases: ['chcl3', 'carbylamine', 'reimer', 'tiemann', 'chloroform', 'dichlorocarbene'],
    matchKeywords: ['chcl3', 'chcl₃', 'carbylamine', 'reimer', 'isocyanide'],
    trap: 'With PHENOL it is Reimer–Tiemann (→ salicylaldehyde); with 1° AMINE it is Carbylamine (foul isocyanide). Both share :CCl₂ electrophile!',
    trapHi: 'Dono rxn mein :CCl₂ intermediate hai: Phenol → Salicylaldehyde (RT), 1° Amine → Isocyanide smell (Carbylamine)!',
    rows: [
      { substrate: '1° Amine (RNH₂ / ArNH₂)', product: 'Isocyanide (RNC / ArNC)', note: 'Foul odour test; 2°/3° → NR', ch: 'am' },
      { substrate: 'Phenol (PhOH)', product: 'Salicylaldehyde (o-major)', note: 'Reimer–Tiemann reaction', ch: 'ape' },
      { substrate: 'Phenol + CCl₄ + KOH', product: 'Salicylic Acid', note: 'Acid analogue of RT', ch: 'ape' },
    ],
  },
  {
    id: 'hinsberg',
    formula: 'C₆H₅SO₂Cl',
    name: 'Hinsberg Reagent (Benzenesulphonyl Chloride)',
    category: 'test',
    chapters: ['am'],
    aliases: ['hinsberg', 'c6h5so2cl', 'phso2cl', 'sulphonyl chloride'],
    matchKeywords: ['hinsberg', 'c6h5so2cl', 'c₆h₅so₂cl', 'phso2cl', 'benzenesulphonyl'],
    trap: '1° gives acidic N–H sulphonamide (SOLUBLE in aq. KOH); 2° has no N–H (INSOLUBLE in KOH); 3° does not react.',
    trapHi: '1° amine → KOH mein soluble; 2° → insoluble; 3° → no reaction! Acidic N–H yaad rakho.',
    rows: [
      { substrate: '1° Amine (RNH₂)', product: 'PhSO₂NHR (KOH-soluble)', note: 'Acidic H on nitrogen', ch: 'am' },
      { substrate: '2° Amine (R₂NH)', product: 'PhSO₂NR₂ (KOH-insoluble)', note: 'No N–H left', ch: 'am' },
      { substrate: '3° Amine (R₃N)', product: 'No Reaction', note: 'Can extract into HCl', ch: 'am' },
    ],
  },
  {
    id: 'iodoform',
    formula: 'NaOH + I₂',
    name: 'Haloform / Iodoform Test (Yellow CHI₃↓)',
    category: 'test',
    chapters: ['ape', 'akc'],
    aliases: ['iodoform', 'haloform', 'chi3', 'naoi', 'naoh + i2', 'yellow ppt'],
    matchKeywords: ['iodoform', 'haloform', 'chi3', 'chi₃', 'naoi'],
    trap: 'Positive for CH₃CO– (methyl ketones, ethanal) AND CH₃CH(OH)– (ethanol, 2° methyl alcohols). Acetic acid & esters FAIL (no yellow ppt)!',
    trapHi: 'Sirf CH₃CO– ya CH₃CH(OH)– unit yellow CHI₃ ppt dete hain. Ethanal (+) deta hai, propanal (−)!',
    rows: [
      { substrate: 'Ethanal (CH₃CHO)', product: 'CHI₃↓ (yellow) + HCOO⁻', note: 'ONLY aldehyde giving +', ch: 'akc' },
      { substrate: 'Methyl Ketone (RCOCH₃)', product: 'CHI₃↓ + RCOO⁻ (−1 C)', note: 'Acetone, acetophenone +', ch: 'akc' },
      { substrate: 'Ethanol / 2-Propanol', product: 'CHI₃↓ (yellow)', note: 'Oxidized in-situ first', ch: 'ape' },
      { substrate: 'Methanol / Propanal / Pentan-3-one', product: 'Negative (−)', note: 'No CH₃CO– / CH₃CH(OH)–', ch: 'akc' },
    ],
  },
  {
    id: 'nano2_hcl',
    formula: 'NaNO₂ + HCl',
    name: 'Nitrous Acid / Diazotization (0–5°C)',
    category: 'named',
    chapters: ['am'],
    aliases: ['nano2', 'hno2', 'diazotization', 'bdc', 'sandmeyer', 'nitrous'],
    matchKeywords: ['nano2', 'nano₂', 'hno2', 'hno₂', 'diazot', 'bdc'],
    trap: 'Aliphatic 1° amine gives unstable R–N₂⁺ → R–OH + N₂↑ (quantitative); Aromatic 1° amine at 0–5°C gives stable BDC (Ar–N₂⁺Cl⁻)!',
    trapHi: 'Aliphatic 1° → Alcohol + N₂↑ (no stable diazo); Aromatic 1° (0–5°C) → Stable BDC (Sandmeyer/Dye coupling)!',
    rows: [
      { substrate: '1° Aliphatic Amine (RNH₂)', product: 'ROH + N₂↑ (effervescence)', note: 'Rearrangement possible', ch: 'am' },
      { substrate: 'Aniline (ArNH₂, 0–5°C)', product: 'BDC (ArN₂⁺Cl⁻)', note: 'Gateway to Sandmeyer & dyes', ch: 'am' },
      { substrate: '2° Amine (R₂NH)', product: 'Yellow oily N-nitrosamine', note: 'Liebermann nitroso test', ch: 'am' },
      { substrate: 'BDC + H₃PO₂ / EtOH', product: 'Benzene (Ar–H)', note: 'Mild reduction removes N₂⁺', ch: 'am' },
    ],
  },
  {
    id: 'socl2',
    formula: 'SOCl₂ (± Py)',
    name: 'Thionyl Chloride / Darzens Process',
    category: 'substitution',
    chapters: ['hh', 'ape', 'akc'],
    aliases: ['socl2', 'darzens', 'sni', 'thionyl', 'pyridine'],
    matchKeywords: ['socl2', 'socl₂', 'darzens', 'sni', 'thionyl'],
    trap: 'Best lab method for R–Cl because both byproducts (SO₂↑, HCl↑) escape as gases. NO base = Retention (SNi); + Pyridine = Inversion (SN2)!',
    trapHi: 'SOCl₂ akela = RETENTION (SNi); SOCl₂ + Pyridine = INVERSION (SN2). Gases escape → pure product!',
    rows: [
      { substrate: 'Chiral Alcohol (no base)', product: 'R–Cl (Retention)', note: 'SNi mechanism (intimate pair)', ch: 'hh' },
      { substrate: 'Chiral Alcohol (+ Pyridine)', product: 'R–Cl (Inversion)', note: 'SN2 via Cl⁻ backside attack', ch: 'hh' },
      { substrate: 'Carboxylic Acid (RCOOH)', product: 'Acid Chloride (RCOCl)', note: 'Plus SO₂↑ + HCl↑', ch: 'akc' },
    ],
  },
  {
    id: 'hg_bh3',
    formula: 'Hg(OAc)₂ / BH₃',
    name: 'OMDM vs HBO Hydration of Alkenes',
    category: 'named',
    chapters: ['hc', 'ape'],
    aliases: ['omdm', 'hbo', 'hg(oac)2', 'oxymercuration', 'hydroboration', 'kucherov'],
    matchKeywords: ['omdm', 'hbo', 'hg(oac)', 'oxymercur', 'hydroborat'],
    trap: 'ZERO carbocation rearrangement in both OMDM and HBO! Only acid-catalyzed H₃O⁺ rearranges.',
    trapHi: 'OMDM = Markovnikov (no shift), HBO = Anti-Markovnikov syn (no shift). Shift sirf H₃O⁺ mein hota hai!',
    rows: [
      { substrate: 'Alkene + Hg(OAc)₂ / NaBH₄', product: 'Markovnikov Alcohol', note: 'OMDM — no rearrangement', ch: 'ape' },
      { substrate: 'Alkene + BH₃·THF / H₂O₂, OH⁻', product: 'Anti-Markovnikov Alcohol', note: 'HBO — syn, no shift', ch: 'ape' },
      { substrate: 'Alkyne + HgSO₄ / H₂SO₄', product: 'Methyl Ketone (RCOCH₃)', note: 'Kucherov (ethyne → CH₃CHO)', ch: 'hc' },
    ],
  },
  {
    id: 'rmgx',
    formula: 'RMgX',
    name: 'Grignard Reagent (Nucleophile + Strong Base)',
    category: 'substitution',
    chapters: ['hh', 'ape', 'akc'],
    aliases: ['rmgx', 'grignard', 'organometallic', 'active h'],
    matchKeywords: ['rmgx', 'grignard'],
    trap: 'Active H (H₂O, ROH, RCOOH, –NH₂, terminal alkyne) ALWAYS kills RMgX instantly into alkane R–H before nucleophilic attack!',
    trapHi: 'Pehle Acid-Base dekho: active H (paani, alcohol, acid, terminal ≡C–H) ho toh RMgX seedha alkane (R–H) banayega!',
    rows: [
      { substrate: 'HCHO / RCHO / R₂CO', product: '1° / 2° / 3° Alcohol', note: '+1 carbon chain growth', ch: 'akc' },
      { substrate: 'CO₂ (dry ice) + H₃O⁺', product: 'R–COOH', note: 'Adds 1 carbon', ch: 'akc' },
      { substrate: 'Ester (excess RMgX)', product: '3° Alcohol (2× R added)', note: 'Stops at ketone only with Cd/Cu', ch: 'akc' },
      { substrate: 'Active H (H₂O / ROH / R–C≡CH)', product: 'Alkane (R–H)', note: 'Acid-base wins over addition!', ch: 'hh' },
    ],
  },
  {
    id: 'cro2cl2',
    formula: 'CrO₂Cl₂',
    name: 'Chromyl Chloride / Étard Reaction',
    category: 'named',
    chapters: ['akc'],
    aliases: ['cro2cl2', 'etard', 'étard', 'chromyl', 'toluene'],
    matchKeywords: ['cro2cl2', 'cro₂cl₂', 'etard', 'étard', 'chromyl'],
    trap: 'Unlike hot KMnO₄ (→ benzoic acid), CrO₂Cl₂/CS₂ selectively stops toluene oxidation at BENZALDEHYDE (PhCHO).',
    trapHi: 'Étard reaction toluene ko acid nahi, BENZALDEHYDE pe rokta hai (brown chromium complex → H₃O⁺)!',
    rows: [
      { substrate: 'Toluene (Ph–CH₃)', product: 'Benzaldehyde (Ph–CHO)', note: 'CS₂ solvent, then H₃O⁺', ch: 'akc' },
      { substrate: 'Ethylbenzene (Ph–CH₂CH₃)', product: 'Ph–CH₂–CHO / side chain ox', note: 'Same brown complex route', ch: 'akc' },
      { substrate: 'Alternative: CrO₃ + Ac₂O', product: 'Benzaldehyde (Ph–CHO)', note: 'Gem-diacetate prevents over-ox', ch: 'akc' },
    ],
  },
];
