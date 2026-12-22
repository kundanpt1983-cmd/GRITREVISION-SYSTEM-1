import type { ChapterId, Question } from '../types/grit';

export type PhysicalCategory =
  | 'all'
  | 'kinetics'
  | 'thermo'
  | 'electro'
  | 'solutions'
  | 'eqm'
  | 'atom'
  | 'mole'
  | 'redox';

export interface PhysicalSwitchboardEntry {
  id: string;
  ch: ChapterId;
  category: Exclude<PhysicalCategory, 'all'>;
  title: string;
  equation: string;
  variables: string;
  graphCue: string;
  trap: string;
  trapHi: string;
  keywords: string[];
}

export const PHYSICAL_SWITCHBOARD: PhysicalSwitchboardEntry[] = [
  {
    id: 'phy-zero-order',
    ch: 'kinetics',
    category: 'kinetics',
    title: 'Zero-Order Kinetics',
    equation: '[A]ₜ = [A]₀ − kt  ·  t₁/₂ = [A]₀ / 2k',
    variables: 'k unit: mol L⁻¹ s⁻¹  ·  t₁₀₀% = [A]₀ / k',
    graphCue: 'Rate vs [A]: flat horizontal line (slope 0). [A]ₜ vs t: straight line, slope −k.',
    trap: 'Half-life depends directly on [A]₀; doubling concentration doubles t₁/₂.',
    trapHi: 'Zero-order mein half-life [A]₀ ke directly proportional hota hai — double karo toh t₁/₂ double!',
    keywords: ['zero order', 'half life', 'rate', 'kinetics'],
  },
  {
    id: 'phy-first-order',
    ch: 'kinetics',
    category: 'kinetics',
    title: 'First-Order Integrated Law',
    equation: 'k = (2.303 / t) log([A]₀ / [A]ₜ)  ·  t₁/₂ = 0.693 / k',
    variables: 'k unit: s⁻¹  ·  t₇₅% = 2t₁/₂  ·  t₉₉.₉% ≈ 10t₁/₂',
    graphCue: 'ln[A]ₜ vs t has slope −k; log[A]ₜ vs t has slope −k/2.303.',
    trap: 'Never mix ln and log₁₀! t₁/₂ is 100% independent of initial concentration.',
    trapHi: 'First-order mein ln aur log₁₀ ka 2.303 factor dhyan rakho; t₁/₂ concentration se independent hota hai.',
    keywords: ['first order', 'log', '2.303', 'half life', '99.9'],
  },
  {
    id: 'phy-arrhenius',
    ch: 'kinetics',
    category: 'kinetics',
    title: 'Arrhenius Equation',
    equation: 'ln k = ln A − Eₐ / (RT)  ·  log(k₂/k₁) = [Eₐ / 2.303R](1/T₁ − 1/T₂)',
    variables: 'R = 8.314 J mol⁻¹ K⁻¹  ·  Always convert Eₐ from kJ → J!',
    graphCue: 'ln k vs 1/T: slope = −Eₐ/R, intercept = ln A.',
    trap: 'Adding a catalyst lowers Eₐ for both forward and backward equally — ΔH & K_eq stay unchanged.',
    trapHi: 'Catalyst Eₐ kam karta hai par ΔH aur K_eq kabhi change nahi karta!',
    keywords: ['arrhenius', 'activation energy', 'catalyst', 'slope'],
  },
  {
    id: 'phy-first-law',
    ch: 'thermo',
    category: 'thermo',
    title: 'First Law & Work Sign Convention',
    equation: 'ΔU = q + w  ·  w_rev(iso) = −2.303 nRT log(V₂/V₁)',
    variables: 'Chemistry convention: w > 0 ON system, w < 0 BY system (expansion)',
    graphCue: 'Clockwise P–V cycle: net work BY system (w_net < 0).',
    trap: 'In adiabatic free expansion (P_ext = 0, q = 0): w = 0, ΔU = 0, and ΔT = 0 for an ideal gas.',
    trapHi: 'Chemistry mein expansion work negative hota hai! Free expansion ideal gas mein q=w=ΔU=ΔT=0.',
    keywords: ['first law', 'work', 'isothermal', 'adiabatic', 'expansion'],
  },
  {
    id: 'phy-enthalpy',
    ch: 'thermo',
    category: 'thermo',
    title: 'Enthalpy & Δn_g Bridge',
    equation: 'ΔH = ΔU + Δn_g RT  ·  ΔH_rxn = ΣBE(R) − ΣBE(P)',
    variables: 'Δn_g = moles(gas products) − moles(gas reactants) — ignore solids/liquids!',
    graphCue: 'Exothermic: H_P < H_R (ΔH < 0). Bond energy formula is Reactants − Products!',
    trap: 'For ΔH°_f and ΔH°_c use (Products − Reactants), for Bond Energy use (Reactants − Products).',
    trapHi: 'Formation/Combustion mein P − R, par Bond Energy mein R − P lagana!',
    keywords: ['enthalpy', 'bond energy', 'hess', 'deltang', 'combustion'],
  },
  {
    id: 'phy-gibbs',
    ch: 'thermo',
    category: 'thermo',
    title: 'Gibbs Free Energy & Spontaneity',
    equation: 'ΔG = ΔH − TΔS  ·  ΔG° = −RT ln K  ·  T_eq = ΔH / ΔS',
    variables: 'Watch units! ΔH is usually kJ mol⁻¹, ΔS is J mol⁻¹ K⁻¹ → divide ΔS by 1000.',
    graphCue: 'ΔH < 0 & ΔS > 0: spontaneous at ALL T. ΔH > 0 & ΔS < 0: non-spontaneous at ALL T.',
    trap: 'For ΔG° = −RT ln K, remember K = 1 ⇒ ΔG° = 0 (not ΔG = 0 alone for standard state).',
    trapHi: 'ΔH (kJ) aur ΔS (J) ke units match karo! ΔH−, ΔS+ matlab har temperature par spontaneous.',
    keywords: ['gibbs', 'entropy', 'spontaneous', 'equilibrium', 'ln k'],
  },
  {
    id: 'phy-nernst',
    ch: 'electro',
    category: 'electro',
    title: 'Nernst Equation (298 K)',
    equation: 'E_cell = E°_cell − (0.0591 / n) log Q  ·  ΔG° = −nFE°',
    variables: 'F = 96500 C mol⁻¹  ·  n = moles of e⁻ transferred in balanced redox',
    graphCue: 'E_cell vs log Q: straight line with slope −0.0591/n, intercept E°_cell.',
    trap: 'E°_cell is INTENSIVE — never multiply E° by 2 when doubling the balanced equation!',
    trapHi: 'E° intensive property hai — reaction multiply karne par E° multiply nahi hota, ΔG° add karo!',
    keywords: ['nernst', 'emf', 'cell', 'intensive', 'faraday'],
  },
  {
    id: 'phy-kohlrausch',
    ch: 'electro',
    category: 'electro',
    title: 'Kohlrausch Law & Conductivity',
    equation: 'Λ_m = κ × (1000 / M)  ·  Λ°_m = ν₊λ°₊ + ν₋λ°₋  ·  α = Λ_m / Λ°_m',
    variables: 'κ (conductivity) drops on dilution; Λ_m (molar conductivity) rises on dilution',
    graphCue: 'Λ_m vs √C: linear for strong electrolytes; sharp upward bend near 0 for weak electrolytes.',
    trap: 'Never mix κ and Λ_m trends on dilution — fewer ions per mL lowers κ, wider spacing raises Λ_m.',
    trapHi: 'Dilution par κ ghatta hai (kam ions/mL) par Λ_m badhta hai!',
    keywords: ['kohlrausch', 'conductivity', 'molar', 'dilution', 'weak electrolyte'],
  },
  {
    id: 'phy-faraday',
    ch: 'electro',
    category: 'electro',
    title: 'Faraday’s Laws of Electrolysis',
    equation: 'w = (E · I · t) / 96500 = (M · Q) / (n_f · F)',
    variables: 'Q = I × t (t MUST be in seconds) · 1 F = 96500 C = 1 mol e⁻',
    graphCue: 'Series cells pass identical charge Q ⇒ w₁/E₁ = w₂/E₂.',
    trap: 'For dilute NaCl, H₂O (not Na⁺) reduces at cathode; for conc. NaCl, Cl₂ evolves at anode.',
    trapHi: 'Aqueous NaCl mein Na nahi, H₂ cathode pe banta hai; 1 mol e⁻ = 1 Faraday!',
    keywords: ['faraday', 'electrolysis', 'current', 'charge', 'cathode'],
  },
  {
    id: 'phy-raoult',
    ch: 'solutions',
    category: 'solutions',
    title: 'Raoult’s Law & Azeotropes',
    equation: 'P_total = P°_A x_A + P°_B x_B  ·  y_A = (P°_A x_A) / P_total',
    variables: 'x = liquid mole fraction; y = vapour mole fraction',
    graphCue: 'Positive dev (ΔH>0, ΔV>0): min-boiling azeotrope. Negative dev (ΔH<0): max-boiling.',
    trap: 'Do NOT confuse liquid mole fraction (x_A) with vapour mole fraction (y_A) — use Dalton for y_A.',
    trapHi: 'Positive deviation = min-boiling azeotrope (EtOH+H₂O); Negative = max-boiling (CHCl₃+acetone)!',
    keywords: ['raoult', 'azeotrope', 'deviation', 'vapour pressure'],
  },
  {
    id: 'phy-colligative',
    ch: 'solutions',
    category: 'solutions',
    title: 'Colligative Properties & van ’t Hoff (i)',
    equation: 'ΔT_b = i K_b m  ·  ΔT_f = i K_f m  ·  π = i C R T',
    variables: 'Dissociation: i = 1 + (n−1)α  ·  Association: i = 1 + (1/n − 1)α',
    graphCue: 'Observed M_molar = M_normal / i (dimerization halves particle count ⇒ doubles molar mass).',
    trap: 'Higher i·m ⇒ HIGHER boiling point, LOWER freezing point, LOWER vapour pressure.',
    trapHi: 'Particle count (i·m) badhe toh BP↑, FP↓, VP↓, Osmotic Pressure↑!',
    keywords: ['colligative', 'vant hoff', 'osmotic', 'freezing', 'boiling'],
  },
  {
    id: 'phy-eqm-kp',
    ch: 'eqm',
    category: 'eqm',
    title: 'K_p vs K_c & Le Chatelier',
    equation: 'K_p = K_c (RT)^Δn_g  ·  ln(K₂/K₁) = (ΔH°/R)(1/T₁ − 1/T₂)',
    variables: 'R = 0.0821 L atm mol⁻¹ K⁻¹ (with atm) or 0.0831 (with bar)',
    graphCue: 'Inert gas at constant V has ZERO effect on equilibrium; at constant P shifts to higher gas moles.',
    trap: 'ONLY temperature changes K_eq! Concentration, pressure, and catalysts never alter K.',
    trapHi: 'K_eq sirf TEMPERATURE se badalta hai — pressure, volume ya catalyst se nahi!',
    keywords: ['kp', 'kc', 'le chatelier', 'inert gas', 'equilibrium'],
  },
  {
    id: 'phy-ph-buffer',
    ch: 'eqm',
    category: 'eqm',
    title: 'Buffer & Salt Hydrolysis pH',
    equation: 'pH = pK_a + log([Salt]/[Acid])  ·  WA+SB: pH = 7 + ½(pK_a + log C)',
    variables: 'Half-equivalence point of WA+SB titration: pH = pK_a (max buffer capacity)',
    graphCue: 'Pure water at 90°C has K_w = 10⁻¹², so neutral pH = 6 (NOT 7!).',
    trap: 'Neutrality means [H⁺] = [OH⁻], NOT always pH = 7! Temperature shifts K_w and neutral pH.',
    trapHi: 'Neutral matlab [H⁺] = [OH⁻]! High T par K_w badhta hai, toh neutral pH 7 se kam ho jata hai!',
    keywords: ['ph', 'buffer', 'henderson', 'hydrolysis', 'kw'],
  },
  {
    id: 'phy-bohr',
    ch: 'atom',
    category: 'atom',
    title: 'Bohr Energy, Radius & Nodes',
    equation: 'E_n = −13.6(Z²/n²) eV  ·  r_n = 0.529(n²/Z) Å  ·  Nodes = n − 1',
    variables: 'Radial nodes = n − l − 1  ·  Angular nodes = l  ·  KE = −E_n, PE = 2E_n',
    graphCue: 'Ψ²(r) never goes negative; 4πr²Ψ² starts at 0 and shows n−l peaks.',
    trap: 'd_z² has 0 nodal planes (2 conical nodes). Bohr works ONLY for 1-electron ions (H, He⁺, Li²⁺).',
    trapHi: 'Bohr sirf 1-electron species pe chalta hai! d_z² mein planar node 0 hote hain.',
    keywords: ['bohr', 'node', 'radial', 'angular', 'rydberg', 'energy'],
  },
  {
    id: 'phy-debroglie',
    ch: 'atom',
    category: 'atom',
    title: 'Photoelectric & de Broglie',
    equation: 'hν = hν₀ + KE_max  ·  λ = h / mv = h / √(2m·qV)',
    variables: 'Intensity controls photocurrent (# of e⁻); Frequency controls KE_max.',
    graphCue: 'KE_max vs ν: slope = h (universal), x-intercept = ν₀. KE_max vs Intensity: flat line.',
    trap: 'Doubling intensity does NOT raise stopping potential or KE_max — only frequency does!',
    trapHi: 'Intensity badhane se current badhta hai, KE_max aur stopping potential nahi!',
    keywords: ['photoelectric', 'de broglie', 'wavelength', 'intensity', 'frequency'],
  },
  {
    id: 'phy-mole-conc',
    ch: 'mole',
    category: 'mole',
    title: 'Limiting Reagent & Molality',
    equation: 'm = 1000M / (1000d − M·M_solute)  ·  1/n_f(disp) = 1/n_ox + 1/n_red',
    variables: 'm, χ, %w/w are T-independent; M, N, %w/v depend on Temperature.',
    graphCue: 'POAC saves balancing: moles of atom in reactant = moles of same atom in product.',
    trap: 'Smallest (moles ÷ coeff), NOT smallest gram mass, identifies the limiting reagent.',
    trapHi: 'Disproportionation mein 1/n = 1/n₁ + 1/n₂; LR ke liye mass nahi, moles÷coeff dekho!',
    keywords: ['molality', 'molarity', 'limiting reagent', 'n-factor', 'poac'],
  },
  {
    id: 'phy-redox-ban153',
    ch: 'redox',
    category: 'redox',
    title: 'KMnO₄ (BAN 153) & K₂Cr₂O₇',
    equation: 'KMnO₄: B=1 (MnO₄²⁻) · A=5 (Mn²⁺) · N=3 (MnO₂)  ·  K₂Cr₂O₇ (Acidic): n_f = 6',
    variables: 'H₂O₂ (−1): → H₂O (OA) or O₂ (RA), n_f = 2  ·  Hypo → S₄O₆²⁻: n_f = 1',
    graphCue: 'Half-reactions: MnO₄⁻ + 8H⁺ + 5e⁻ → Mn²⁺ + 4H₂O; Cr₂O₇²⁻ + 14H⁺ + 6e⁻ → 2Cr³⁺ + 7H₂O.',
    trap: 'K₂Cr₂O₇ works as an oxidant in ACIDIC medium ONLY; never confuse CrO₅ (+6) with naive +10!',
    trapHi: 'BAN 153 = Basic 1, Acidic 5, Neutral 3! K₂Cr₂O₇ sirf acidic mein (n=6), CrO₅ aur H₂SO₅ dono +6!',
    keywords: ['ban 153', 'kmno4', 'k2cr2o7', 'peroxide', 'hypo', 'n-factor'],
  },
  {
    id: 'phy-redox-titrations',
    ch: 'redox',
    category: 'redox',
    title: 'Disproportionation & Double Titration',
    equation: 'n_f(disp) = (n_ox·n_red)/(n_ox+n_red)  ·  Eq(total Y) = Eq(X) + Eq(Z)',
    variables: 'Na₂CO₃ + HCl: EP1 NaHCO₃ (Phenolphthalein 8.3–10) · EP2 H₂CO₃ (Methyl Orange 3.1–4.4)',
    graphCue: 'Two-step pH curve for CO₃²⁻ shows two jumps: basic EP1 (~8.3) and acidic EP2 (~3.8).',
    trap: 'Across two steps where n_f changes, MOLES (not Equivalents) are always conserved!',
    trapHi: 'Back/iodometric titration mein n_f badle toh MOLES conserve karo! Double titration: EP1 PP, EP2 MO.',
    keywords: ['disproportionation', 'titration', 'phenolphthalein', 'methyl orange', 'back titration', 'iodometric'],
  },
];

export function filterPhysicalSwitchboard(
  list: PhysicalSwitchboardEntry[],
  query: string,
  category: PhysicalCategory
): PhysicalSwitchboardEntry[] {
  const q = query.trim().toLowerCase();
  return list.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.equation.toLowerCase().includes(q) ||
      item.graphCue.toLowerCase().includes(q) ||
      item.trap.toLowerCase().includes(q) ||
      item.keywords.some((k) => k.toLowerCase().includes(q))
    );
  });
}

export function getPhysicalMatchingQuestions(
  entry: PhysicalSwitchboardEntry,
  allQuestions: Question[]
): Question[] {
  const chapterQs = allQuestions.filter((q) => q.ch === entry.ch);
  const scored = chapterQs.filter((q) => {
    const hay = `${q.q} ${q.box} ${q.redPen} ${q.exp}`.toLowerCase();
    return entry.keywords.some((kw) => hay.includes(kw.toLowerCase()));
  });
  return scored.length > 0 ? scored : chapterQs;
}
