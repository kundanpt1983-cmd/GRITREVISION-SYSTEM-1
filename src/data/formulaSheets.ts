import type { ChapterId } from '../types/grit';

export interface FormulaItem {
  id: string;
  title: string;
  latex: string;
  variables: string;
  trap: string;
  trapHi: string;
}

export interface ChapterFormulaSheet {
  ch: ChapterId;
  title: string;
  summary: string;
  svgKeys: string[];
  formulas: FormulaItem[];
}

export const FORMULA_SHEETS: Record<ChapterId, ChapterFormulaSheet> = {
  kinetics: {
    ch: 'kinetics',
    title: 'Chemical Kinetics',
    summary: 'Rate laws, integrated equations, half-life scaling, and Arrhenius activation curves.',
    svgKeys: ['zero_order', 'first_order', 'arrhenius'],
    formulas: [
      {
        id: 'kin-f1',
        title: 'Zero-Order Integrated Law',
        latex: '$[A]_t = [A]_0 - kt \\quad,\\quad t_{1/2} = \\frac{[A]_0}{2k}$',
        variables: 'Units of k: mol L⁻¹ s⁻¹',
        trap: 'Half-life is directly proportional to initial concentration [A]₀.',
        trapHi: 'Zero-order mein half-life [A]₀ ke directly proportional hota hai — double karo toh t₁/₂ bhi double!',
      },
      {
        id: 'kin-f2',
        title: 'First-Order Integrated Law',
        latex: '$k = \\frac{2.303}{t}\\log\\frac{[A]_0}{[A]_t} \\quad,\\quad t_{1/2} = \\frac{0.693}{k}$',
        variables: 'Units of k: s⁻¹ (independent of concentration)',
        trap: 't₉₉.₉% ≈ 10 × t₁/₂ and t₇₅% = 2 × t₁/₂ for first-order only.',
        trapHi: 'First-order mein t₁/₂ concentration pe depend nahi karta; t₉₉.₉% ≈ 10 × t₁/₂ yaad rakho.',
      },
      {
        id: 'kin-f3',
        title: 'Arrhenius Equation',
        latex: '$\\ln k = \\ln A - \\frac{E_a}{RT} \\quad,\\quad \\log\\frac{k_2}{k_1} = \\frac{E_a}{2.303R}\\left(\\frac{T_2 - T_1}{T_1 T_2}\\right)$',
        variables: 'R = 8.314 J mol⁻¹ K⁻¹; keep Eₐ in Joules!',
        trap: 'Slope of ln k vs 1/T is −Eₐ/R, while log k vs 1/T is −Eₐ/(2.303R).',
        trapHi: 'ln k vs 1/T ka slope −Eₐ/R hota hai, aur log k vs 1/T mein 2.303 neeche aata hai.',
      },
    ],
  },
  mole: {
    ch: 'mole',
    title: 'Mole Concept & Redox',
    summary: 'Stoichiometry, limiting reagent, concentration conversions, and equivalent concepts.',
    svgKeys: ['boyle', 'ideal_pv'],
    formulas: [
      {
        id: 'mol-f1',
        title: 'Molarity–Molality Relation',
        latex: '$m = \\frac{1000 M}{1000 d - M \\cdot M_{\\text{solute}}}$',
        variables: 'd = solution density (g mL⁻¹), M = molarity',
        trap: 'Molality (m) and mole fraction (χ) are temperature independent; Molarity (M) varies with T.',
        trapHi: 'Molality aur mole fraction temperature pe depend nahi karte; Molarity T ke saath badalti hai.',
      },
      {
        id: 'mol-f2',
        title: 'Equivalence & n-Factor',
        latex: '$\\text{Normality } N = M \\times n_f \\quad,\\quad N_1 V_1 = N_2 V_2$',
        variables: 'n_f = electrons exchanged / H⁺ or OH⁻ transferred',
        trap: 'For disproportionation: 1/n_f = 1/n_ox + 1/n_red.',
        trapHi: 'Disproportionation reaction mein total n-factor seedha add mat karo: 1/n = 1/n₁ + 1/n₂ lagao.',
      },
      {
        id: 'mol-f3',
        title: 'POAC & Limiting Reagent',
        latex: '$\\text{moles of atom in reactant} = \\text{moles of atom in product}$',
        variables: 'Divide moles by stoichiometric coefficient to find LR',
        trap: 'Smallest ratio (moles / coefficient), NOT smallest mass, is the limiting reagent.',
        trapHi: 'Sabse kam mass nahi, sabse kam (moles ÷ coefficient) wala Limiting Reagent hota hai.',
      },
    ],
  },
  atom: {
    ch: 'atom',
    title: 'Atomic Structure',
    summary: 'Bohr orbits, Rydberg series, de Broglie wavelength, and radial/angular nodes.',
    svgKeys: ['radial_prob', 'photoelectric'],
    formulas: [
      {
        id: 'atm-f1',
        title: 'Bohr Energy & Radius',
        latex: '$E_n = -13.6\\frac{Z^2}{n^2}\\text{ eV} \\quad,\\quad r_n = 0.529\\frac{n^2}{Z}\\text{ Å}$',
        variables: 'Velocity vₙ ∝ Z/n; valid only for 1-electron species',
        trap: 'KE = −Eₙ and PE = 2Eₙ, so |PE| = 2 × KE.',
        trapHi: 'Bohr atom mein KE = −TE aur PE = 2×TE — sign flip ki galti bilkul mat karna!',
      },
      {
        id: 'atm-f2',
        title: 'Rydberg Formula',
        latex: '$\\frac{1}{\\lambda} = R_H Z^2\\left(\\frac{1}{n_1^2} - \\frac{1}{n_2^2}\\right)$',
        variables: 'R_H = 1.097 × 10⁷ m⁻¹; n₂ > n₁',
        trap: 'Lyman = UV (n₁=1), Balmer = Visible (n₁=2), Paschen+ = IR.',
        trapHi: 'Lyman UV, Balmer Visible (n₁=2), aur Paschen/Brackett/Pfund sab IR region mein aate hain.',
      },
      {
        id: 'atm-f3',
        title: 'Nodes & Quantum Numbers',
        latex: '$\\text{Radial nodes} = n - l - 1 \\quad,\\quad \\text{Angular} = l \\quad,\\quad \\text{Total} = n - 1$',
        variables: 'Spin magnetic moment μ = √(n(n+2)) BM',
        trap: 'For d_z² orbital, there are 0 nodal planes (2 conical nodes).',
        trapHi: 'Total nodes hamesha n−1 hote hain; d_z² mein planar node 0 hote hain!',
      },
    ],
  },
  thermo: {
    ch: 'thermo',
    title: 'Thermodynamics',
    summary: 'First law sign conventions, work, enthalpy, entropy, and Gibbs spontaneity.',
    svgKeys: ['isotherm_adiabatic', 'gibbs_t'],
    formulas: [
      {
        id: 'thm-f1',
        title: 'First Law & Work (IUPAC)',
        latex: '$\\Delta U = q + w \\quad,\\quad w_{\\text{rev,iso}} = -2.303 nRT\\log\\frac{V_2}{V_1}$',
        variables: 'Work done BY system is negative; ON system is positive',
        trap: 'Free expansion into vacuum (P_ext = 0) gives w = 0 always.',
        trapHi: 'IUPAC sign: system kaam kare toh w negative! Vacuum expansion mein w = 0.',
      },
      {
        id: 'thm-f2',
        title: 'Enthalpy & Heat Capacity',
        latex: '$\\Delta H = \\Delta U + \\Delta n_g RT \\quad,\\quad C_p - C_v = R$',
        variables: 'Δn_g counts ONLY gaseous products − gaseous reactants',
        trap: 'Do NOT include solids or liquids in Δn_g.',
        trapHi: 'Δn_g nikalte waqt solids (s) aur liquids (l) ko count mat karo — sirf gas!',
      },
      {
        id: 'thm-f3',
        title: 'Gibbs Free Energy',
        latex: '$\\Delta G = \\Delta H - T\\Delta S \\quad,\\quad \\Delta G^\\circ = -2.303 RT\\log K$',
        variables: 'Spontaneous when ΔG < 0; equilibrium when ΔG = 0',
        trap: 'Convert ΔS from J K⁻¹ to kJ K⁻¹ before subtracting from ΔH (kJ).',
        trapHi: 'Sabse bada trap: ΔH kJ mein hota hai aur ΔS J mein! Unit match kiye bina subtract mat karo.',
      },
    ],
  },
  eqm: {
    ch: 'eqm',
    title: 'Chemical & Ionic Equilibrium',
    summary: 'Kp–Kc relation, Le Chatelier shifts, buffers, pH, and solubility product.',
    svgKeys: ['titration_weak', 'le_chatelier'],
    formulas: [
      {
        id: 'eqm-f1',
        title: 'Kp & Kc Relation',
        latex: '$K_p = K_c (RT)^{\\Delta n_g}$',
        variables: 'R = 0.0821 L atm mol⁻¹ K⁻¹, T in Kelvin',
        trap: 'Adding inert gas at constant VOLUME causes NO equilibrium shift.',
        trapHi: 'Constant volume par inert gas daalne se equilibrium bilkul shift nahi hota!',
      },
      {
        id: 'eqm-f2',
        title: 'Henderson–Hasselbalch Buffer',
        latex: '$\\text{pH} = \\text{p}K_a + \\log\\frac{[\\text{Salt}]}{[\\text{Acid}]}$',
        variables: 'Max buffer capacity when [Salt] = [Acid] (pH = pKₐ)',
        trap: 'Half-equivalence point of weak acid–strong base titration has pH = pKₐ.',
        trapHi: 'Half-equivalence point pe seedha pH = pKₐ hota hai — calculation ki zaroorat hi nahi!',
      },
      {
        id: 'eqm-f3',
        title: 'Solubility Product (Ksp)',
        latex: '$A_x B_y(s) \\rightleftharpoons xA^{y+} + yB^{x-} \\;\\Rightarrow\\; K_{sp} = x^x y^y s^{x+y}$',
        variables: 'Precipitation occurs only when Q_sp > K_sp',
        trap: 'Common ion suppresses solubility (s) but NEVER changes K_sp.',
        trapHi: 'Common ion effect se solubility ghatti hai, par K_sp sirf temperature pe depend karta hai!',
      },
    ],
  },
  solutions: {
    ch: 'solutions',
    title: 'Solutions & Colligative',
    summary: 'Raoult law deviations, van ’t Hoff factor, and colligative equations.',
    svgKeys: ['raoult_pos', 'raoult_neg'],
    formulas: [
      {
        id: 'sol-f1',
        title: 'Raoult Law & RLVP',
        latex: '$\\frac{P^\\circ - P_s}{P^\\circ} = i \\cdot \\chi_{\\text{solute}} \\quad,\\quad P_{\\text{total}} = P_A^\\circ x_A + P_B^\\circ x_B$',
        variables: 'Positive deviation → ΔH_mix > 0, min-boiling azeotrope',
        trap: 'Negative deviation forms a MAX-boiling azeotrope (ΔH_mix < 0).',
        trapHi: 'Negative deviation = strong H-bonding = boiling point badhega = MAX-boiling azeotrope!',
      },
      {
        id: 'sol-f2',
        title: 'Colligative Properties',
        latex: '$\\Delta T_b = i K_b m \\quad,\\quad \\Delta T_f = i K_f m \\quad,\\quad \\pi = i C R T$',
        variables: 'Osmotic pressure π is best for macromolecules (proteins)',
        trap: 'Observed molar mass M_obs = M_normal / i.',
        trapHi: 'Dissociation (i > 1) mein observed molar mass normal se kam aata hai: M_obs = M / i.',
      },
      {
        id: 'sol-f3',
        title: 'van ’t Hoff Factor (i)',
        latex: '$i_{\\text{diss}} = 1 + (n-1)\\alpha \\quad,\\quad i_{\\text{assoc}} = 1 + \\left(\\frac{1}{n} - 1\\right)\\alpha$',
        variables: 'n = particles formed (or associating count)',
        trap: 'For dimerization of acetic acid in benzene, n = 2 so i < 1.',
        trapHi: 'Benzene mein acetic acid dimer banata hai (i ≈ 0.5), dissociation nahi!',
      },
    ],
  },
  electro: {
    ch: 'electro',
    title: 'Electrochemistry',
    summary: 'Nernst potential, Kohlrausch law, conductivity dilution, and Faraday laws.',
    svgKeys: ['nernst', 'kohlrausch'],
    formulas: [
      {
        id: 'elc-f1',
        title: 'Nernst Equation (298 K)',
        latex: '$E_{\\text{cell}} = E^\\circ_{\\text{cell}} - \\frac{0.0591}{n}\\log Q$',
        variables: 'At equilibrium: E_cell = 0 and E° = (0.0591/n) log K_c',
        trap: 'Solids and pure liquids have activity = 1 inside Q.',
        trapHi: 'Reaction quotient Q mein pure solids aur liquids ki value hamesha 1 rakho.',
      },
      {
        id: 'elc-f2',
        title: 'Conductivity & Kohlrausch Law',
        latex: '$\\Lambda_m = \\frac{1000\\,\\kappa}{M} \\quad,\\quad \\Lambda_m = \\Lambda_m^\\circ - A\\sqrt{c}$',
        variables: 'Kohlrausch: Λ°_m(weak) = sum of limiting ionic conductivities',
        trap: 'On dilution, specific conductance (κ) DECREASES while molar conductance (Λ_m) INCREASES.',
        trapHi: 'Dilution pe κ (per mL ions) ghatta hai, par Λ_m volume badhne se badhta hai!',
      },
      {
        id: 'elc-f3',
        title: 'Faraday First Law',
        latex: '$w = \\frac{E \\cdot I \\cdot t}{96500} = \\frac{M}{n_f} \\cdot \\frac{Q}{F}$',
        variables: '1 F = 96487 C mol⁻¹ (use 96500 C mol⁻¹ in exams)',
        trap: 'Time t must ALWAYS be in seconds (convert minutes/hours first).',
        trapHi: 'I×t lagane se pehle time ko seconds mein zaroor convert karo!',
      },
    ],
  },
  periodic: {
    ch: 'periodic',
    title: 'Periodic Table & Properties',
    summary: 'Effective nuclear charge, IE₁ anomalies, electron gain enthalpy reversals, and oxide nature.',
    svgKeys: ['ie_period2_anomaly', 'ea_group17_anomaly'],
    formulas: [
      {
        id: 'per-f1',
        title: 'Effective Nuclear Charge',
        latex: '$Z_{\\text{eff}} = Z - \\sigma$',
        variables: 'Shielding efficiency: s > p > d > f',
        trap: 'Poor 3d and 4f shielding causes Ga < Al radius anomaly and 4d ≈ 5d (Zr ≈ Hf).',
        trapHi: 'd aur f ki poor shielding ki wajah se Ga ka radius Al se chhota hota hai aur Zr ≈ Hf!',
      },
      {
        id: 'per-f2',
        title: 'Period 2 IE₁ Anomalies',
        latex: '$\\text{Li} < \\text{B} < \\text{Be} < \\text{C} < \\text{O} < \\text{N} < \\text{F} < \\text{Ne}$',
        variables: 'Be (2s²) > B (2p¹); N (2p³ half-filled) > O (2p⁴)',
        trap: 'For IE₂, the jump reverses: O⁺ (2p³) > N⁺ (2p²) and B⁺ (2s²) > C⁺ (2p¹).',
        trapHi: 'IE₁ mein Be>B aur N>O yaad rakho; IE₂ mein configuration shift ho jaati hai (O⁺ > N⁺)!',
      },
      {
        id: 'per-f3',
        title: 'Electron Gain Enthalpy Reversals',
        latex: '$\\text{Cl} > \\text{F} > \\text{Br} > \\text{I} \\quad,\\quad \\text{S} > \\text{Se} > \\text{Te} > \\text{Po} > \\text{O}$',
        variables: 'Magnitude of Δ_egH (more negative = higher affinity)',
        trap: 'F and O have lower |Δ_egH| than Cl and S due to strong inter-electronic repulsion in compact 2p.',
        trapHi: 'Compact 2p repulsion ki wajah se Cl > F aur S > O — oxygen Group 16 mein last hai!',
      },
    ],
  },
  bonding: {
    ch: 'bonding',
    title: 'Chemical Bonding',
    summary: 'MOT bond order, s–p mixing crossover, VSEPR lone-pair compression, and dipole/H-bonding rules.',
    svgKeys: ['mot_le14_vs_gt14', 'vsepr_lp_distortion'],
    formulas: [
      {
        id: 'bnd-f1',
        title: 'MOT Bond Order & Mixing',
        latex: '$\\text{BO} = \\frac{N_b - N_a}{2}$',
        variables: '≤ 14 e⁻: 2121 (s–p mixing); > 14 e⁻: 1221 (no s–p mixing)',
        trap: 'B₂ (10 e⁻) and O₂ (16 e⁻) are paramagnetic; C₂ (12 e⁻) has 2 pure π bonds and is diamagnetic.',
        trapHi: '≤14 e⁻ pe 2121 aur >14 e⁻ pe 1221 lagao — C₂ mein sirf 2 π bonds hote hain, σ nahi!',
      },
      {
        id: 'bnd-f2',
        title: 'Formal Charge & Steric Number',
        latex: '$\\text{SN} = \\text{BP} + \\text{LP} \\quad,\\quad \\text{FC} = V - L - \\frac{B}{2}$',
        variables: 'Repulsion order: lp–lp > lp–bp > bp–bp',
        trap: 'Lone pairs compress sp³ angle: CH₄ (109.5°) > NH₃ (107°) > H₂O (104.5°).',
        trapHi: 'Har lone pair ~2.5° angle kam karta hai: CH₄ 109.5°, NH₃ 107°, H₂O 104.5°!',
      },
      {
        id: 'bnd-f3',
        title: 'Bent’s Rule & Drago Rule',
        latex: '$\\text{More EN substituent} \\rightarrow \\text{more } p\\text{-character}$',
        variables: 'Drago: PH₃, AsH₃, H₂S, H₂Se (~90° angles, no hybridization)',
        trap: 'In sp³d (PCl₅, SF₄), lone pairs occupy equatorial positions while more EN atoms go axial.',
        trapHi: 'sp³d mein lone pair equatorial pe aur more electronegative atom axial pe baithta hai!',
      },
    ],
  },
  dfblock: {
    ch: 'dfblock',
    title: 'd & f Block Elements',
    summary: 'Lanthanoid contraction, spin-only magnetic moment, KMnO₄/K₂Cr₂O₇ n-factors, and redox E° trends.',
    svgKeys: ['lanthanoid_contraction_3d4d5d', 'kmno4_media_nfactor'],
    formulas: [
      {
        id: 'dfb-f1',
        title: 'Spin-Only Magnetic Moment',
        latex: '$\\mu = \\sqrt{n(n + 2)}\\text{ BM}$',
        variables: 'n = number of unpaired electrons',
        trap: 'Quick shortcut: integer part of μ equals n (e.g., n = 4 ⇒ μ ≈ 4.90 BM).',
        trapHi: 'Shortcut: n unpaired e⁻ hone pe μ lagbhag n.87–n.92 BM hota hai!',
      },
      {
        id: 'dfb-f2',
        title: 'KMnO₄ n-Factor by Medium',
        latex: '$\\text{Acidic: } n = 5 \\;(\\text{Mn}^{2+}) \\quad,\\quad \\text{Neutral: } n = 3 \\;(\\text{MnO}_2) \\quad,\\quad \\text{Basic: } n = 1 \\;(\\text{MnO}_4^{2-})$',
        variables: 'Equivalent weight = M / n_f',
        trap: 'In neutral/faintly alkaline medium, I⁻ oxidizes to IO₃⁻ (NOT I₂); acidic oxidizes I⁻ to I₂.',
        trapHi: 'Neutral medium mein KMnO₄ (n=3) I⁻ ko IO₃⁻ banata hai, acidic mein I₂!',
      },
      {
        id: 'dfb-f3',
        title: 'K₂Cr₂O₇ Chromate–Dichromate',
        latex: '$2\\text{CrO}_4^{2-} + 2\\text{H}^+ \\rightleftharpoons \\text{Cr}_2\\text{O}_7^{2-} + \\text{H}_2\\text{O}$',
        variables: 'Acidic n-factor = 6 (two Cr⁺⁶ → two Cr³⁺)',
        trap: 'Chromate (CrO₄²⁻) is yellow in base; dichromate (Cr₂O₇²⁻) is orange in acid.',
        trapHi: 'Base mein yellow chromate, acid mein orange dichromate — n-factor acidic mein 6!',
      },
    ],
  },
  coordination: {
    ch: 'coordination',
    title: 'Coordination Compounds',
    summary: 'CFT octahedral/tetrahedral splitting, CFSE formula, spectrochemical series, and synergic bonding.',
    svgKeys: ['cft_octahedral_splitting', 'cft_tetrahedral_splitting'],
    formulas: [
      {
        id: 'crd-f1',
        title: 'Octahedral CFSE',
        latex: '$\\text{CFSE}_o = \\left(-0.4\\,n_{t_{2g}} + 0.6\\,n_{e_g}\\right)\\Delta_o + xP$',
        variables: 'Compare Δ_o vs pairing energy P (Δ_o > P ⇒ low spin)',
        trap: 'For d⁴–d⁷: strong field ligands pair electrons in t₂g; weak field gives high-spin.',
        trapHi: 'Δ_o > P toh strong field (pairing), Δ_o < P toh weak field (high spin)!',
      },
      {
        id: 'crd-f2',
        title: 'Tetrahedral Splitting',
        latex: '$\\Delta_t = \\frac{4}{9}\\Delta_o \\quad,\\quad \\text{CFSE}_t = \\left(-0.6\\,n_e + 0.4\\,n_{t_2}\\right)\\Delta_t$',
        variables: 'e is lower, t₂ is higher (inverted vs octahedral)',
        trap: 'Because Δ_t is almost always smaller than P, tetrahedral complexes are almost always high-spin.',
        trapHi: 'Tetrahedral mein Δ_t = 4/9 Δ_o bahut chhota hai — hamesha high spin maan ke chalo!',
      },
      {
        id: 'crd-f3',
        title: 'Effective Atomic Number (EAN)',
        latex: '$\\text{EAN} = Z - \\text{OS} + 2 \\times \\text{CN}$',
        variables: 'Stable metal carbonyls typically obey EAN = 36, 54, or 86',
        trap: 'Synergic π back-bonding strengthens M–C bond and weakens C–O bond (lower ν_CO).',
        trapHi: 'Back-bonding badhne se M–C bond strong aur C–O bond weak (stretch freq kam) hota hai!',
      },
    ],
  },
  pblock: {
    ch: 'pblock',
    title: 'p-Block Elements (Gr 13–18)',
    summary: 'Inert pair effect, hydride BP/MP anomalies, Group 13 trends, and oxoacid basicity traps.',
    svgKeys: ['inert_pair_stability', 'bp_hydrides_hbond'],
    formulas: [
      {
        id: 'pbl-f1',
        title: 'Group 13 Radius & IE₁ Traps',
        latex: '$\\text{Radius: B} < \\text{Ga} < \\text{Al} < \\text{In} < \\text{Tl} \\quad,\\quad \\text{IE}_1\\text{: B} > \\text{Tl} > \\text{Ga} > \\text{Al} > \\text{In}$',
        variables: 'Poor 3d shielding shrinks Ga; poor 4f shielding boosts Tl IE₁',
        trap: 'Tl⁺ is far more stable than Tl³⁺ due to the Inert Pair Effect (same for Pb²⁺ and Bi³⁺).',
        trapHi: 'Tl mein +1, Pb mein +2 aur Bi mein +3 stable hai — Inert Pair Effect yaad rakho!',
      },
      {
        id: 'pbl-f2',
        title: 'Hydride BP & MP Orders',
        latex: '$\\text{BP Gr16: H}_2\\text{O} > \\text{H}_2\\text{Te} > \\text{H}_2\\text{Se} > \\text{H}_2\\text{S} \\quad,\\quad \\text{Gr15: BiH}_3 > \\text{SbH}_3 > \\text{NH}_3 > \\text{AsH}_3 > \\text{PH}_3$',
        variables: 'H-bonding lifts H₂O, HF, NH₃; van der Waals rises down group',
        trap: 'In Group 17 melting point, HI > HF > HBr > HCl (HF is #2, NOT #1!).',
        trapHi: 'HF ka boiling point #1 hai, par melting point mein HI > HF > HBr > HCl hota hai!',
      },
      {
        id: 'pbl-f3',
        title: 'Phosphorus Oxoacids Basicity',
        latex: '$\\text{H}_3\\text{PO}_2 = 1 \\quad,\\quad \\text{H}_3\\text{PO}_3 = 2 \\quad,\\quad \\text{H}_3\\text{PO}_4 = 3$',
        variables: 'Count only P–OH groups for basicity; P–H gives reducing power',
        trap: 'H₃PO₂ has 2 P–H bonds (strongest reducing); H₃PO₄ has 0 P–H bonds (non-reducing).',
        trapHi: 'Sirf P–OH count karke basicity nikalo; jitne P–H bonds, utna strong reducing agent!',
      },
    ],
  },
};

export const FORMULA_SHEET_LIST: ChapterFormulaSheet[] = Object.values(FORMULA_SHEETS);
