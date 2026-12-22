/**
 * Curated Physical Chemistry data for the Interactive Periodic Table trend explorer
 * and Step-by-Step Guided Numerical Solver lab.
 */

import type { ChapterId } from '../types/grit';

export type ElementCategory =
  | 'alkali'
  | 'alkaline'
  | 'transition'
  | 'metalloid'
  | 'nonmetal'
  | 'halogen'
  | 'noble'
  | 'post-transition';

export interface ElementData {
  z: number;
  sym: string;
  name: string;
  row: number; // 1..7
  col: number; // 1..18
  mass: number;
  cat: ElementCategory;
  radiusPm: number | null;
  en: number | null; // Pauling electronegativity
  ieKj: number; // 1st ionization enthalpy (kJ/mol)
  eaKj: number | null; // magnitude of electron gain enthalpy (kJ/mol, negative = exothermic)
  config: string;
  ox: string;
  chemNote: string;
}

export const PERIODIC_ELEMENTS: ElementData[] = [
  // Period 1
  { z: 1, sym: 'H', name: 'Hydrogen', row: 1, col: 1, mass: 1.008, cat: 'nonmetal', radiusPm: 53, en: 2.20, ieKj: 1312, eaKj: -73, config: '1s¹', ox: '+1, −1', chemNote: 'Standard hydrogen electrode (E° = 0.00 V); Bohr model baseline.' },
  { z: 2, sym: 'He', name: 'Helium', row: 1, col: 18, mass: 4.003, cat: 'noble', radiusPm: 31, en: null, ieKj: 2372, eaKj: 0, config: '1s²', ox: '0', chemNote: 'Highest first ionization enthalpy; He⁺ obeys Bohr formula (Z = 2).' },
  // Period 2
  { z: 3, sym: 'Li', name: 'Lithium', row: 2, col: 1, mass: 6.94, cat: 'alkali', radiusPm: 167, en: 0.98, ieKj: 520, eaKj: -60, config: '[He] 2s¹', ox: '+1', chemNote: 'Most negative E° (−3.04 V) due to huge hydration enthalpy.' },
  { z: 4, sym: 'Be', name: 'Beryllium', row: 2, col: 2, mass: 9.012, cat: 'alkaline', radiusPm: 112, en: 1.57, ieKj: 899, eaKj: 0, config: '[He] 2s²', ox: '+2', chemNote: 'Higher IE₁ than Boron due to completely filled 2s² subshell.' },
  { z: 5, sym: 'B', name: 'Boron', row: 2, col: 13, mass: 10.81, cat: 'metalloid', radiusPm: 87, en: 2.04, ieKj: 801, eaKj: -27, config: '[He] 2s² 2p¹', ox: '+3', chemNote: 'BF₃ is trigonal planar (sp², Lewis acid, zero dipole moment).' },
  { z: 6, sym: 'C', name: 'Carbon', row: 2, col: 14, mass: 12.011, cat: 'nonmetal', radiusPm: 67, en: 2.55, ieKj: 1086, eaKj: -122, config: '[He] 2s² 2p²', ox: '−4 to +4', chemNote: 'Reference isotope ¹²C defines the mole (12 g = Nₐ atoms).' },
  { z: 7, sym: 'N', name: 'Nitrogen', row: 2, col: 15, mass: 14.007, cat: 'nonmetal', radiusPm: 56, en: 3.04, ieKj: 1402, eaKj: 0, config: '[He] 2s² 2p³', ox: '−3 to +5', chemNote: 'Higher IE₁ than Oxygen due to half-filled stable 2p³ configuration.' },
  { z: 8, sym: 'O', name: 'Oxygen', row: 2, col: 16, mass: 15.999, cat: 'nonmetal', radiusPm: 48, en: 3.44, ieKj: 1314, eaKj: -141, config: '[He] 2s² 2p⁴', ox: '−2, −1', chemNote: 'Smaller exothermic electron gain enthalpy than S due to 2p crowding.' },
  { z: 9, sym: 'F', name: 'Fluorine', row: 2, col: 17, mass: 18.998, cat: 'halogen', radiusPm: 42, en: 3.98, ieKj: 1681, eaKj: -328, config: '[He] 2s² 2p⁵', ox: '−1', chemNote: 'Most electronegative element; strongest oxidizing agent (E° = +2.87 V).' },
  { z: 10, sym: 'Ne', name: 'Neon', row: 2, col: 18, mass: 20.18, cat: 'noble', radiusPm: 38, en: null, ieKj: 2081, eaKj: 0, config: '[He] 2s² 2p⁶', ox: '0', chemNote: 'Closed-shell octet; behaves near-ideally at standard conditions.' },
  // Period 3
  { z: 11, sym: 'Na', name: 'Sodium', row: 3, col: 1, mass: 22.99, cat: 'alkali', radiusPm: 190, en: 0.93, ieKj: 496, eaKj: -53, config: '[Ne] 3s¹', ox: '+1', chemNote: 'Common electrolyte ion; strong base NaOH dissociates completely (i = 2).' },
  { z: 12, sym: 'Mg', name: 'Magnesium', row: 3, col: 2, mass: 24.305, cat: 'alkaline', radiusPm: 145, en: 1.31, ieKj: 738, eaKj: 0, config: '[Ne] 3s²', ox: '+2', chemNote: 'Divalent salt MgCl₂ gives van ’t Hoff factor i = 3 in water.' },
  { z: 13, sym: 'Al', name: 'Aluminium', row: 3, col: 13, mass: 26.982, cat: 'post-transition', radiusPm: 118, en: 1.61, ieKj: 578, eaKj: -43, config: '[Ne] 3s² 3p¹', ox: '+3', chemNote: 'Faraday electrolysis: 3 mol e⁻ (3 F) deposit 1 mol Al (27 g).' },
  { z: 14, sym: 'Si', name: 'Silicon', row: 3, col: 14, mass: 28.085, cat: 'metalloid', radiusPm: 111, en: 1.90, ieKj: 787, eaKj: -134, config: '[Ne] 3s² 3p²', ox: '+4, −4', chemNote: 'Network covalent solid with sp³ tetrahedral bonding.' },
  { z: 15, sym: 'P', name: 'Phosphorus', row: 3, col: 15, mass: 30.974, cat: 'nonmetal', radiusPm: 98, en: 2.19, ieKj: 1012, eaKj: -72, config: '[Ne] 3s² 3p³', ox: '−3, +3, +5', chemNote: 'Classic equilibrium: PCl₅(g) ⇌ PCl₃(g) + Cl₂(g), Δn_g = +1.' },
  { z: 16, sym: 'S', name: 'Sulfur', row: 3, col: 16, mass: 32.06, cat: 'nonmetal', radiusPm: 88, en: 2.58, ieKj: 1000, eaKj: -200, config: '[Ne] 3s² 3p⁴', ox: '−2, +4, +6', chemNote: 'More negative electron gain enthalpy than O; H₂SO₄ contact process.' },
  { z: 17, sym: 'Cl', name: 'Chlorine', row: 3, col: 17, mass: 35.45, cat: 'halogen', radiusPm: 79, en: 3.16, ieKj: 1251, eaKj: -349, config: '[Ne] 3s² 3p⁵', ox: '−1 to +7', chemNote: 'Most negative electron gain enthalpy in the entire periodic table!' },
  { z: 18, sym: 'Ar', name: 'Argon', row: 3, col: 18, mass: 39.948, cat: 'noble', radiusPm: 71, en: null, ieKj: 1521, eaKj: 0, config: '[Ne] 3s² 3p⁶', ox: '0', chemNote: 'Inert gas added at constant V leaves equilibrium unchanged.' },
  // Period 4 (key representative + d-block)
  { z: 19, sym: 'K', name: 'Potassium', row: 4, col: 1, mass: 39.098, cat: 'alkali', radiusPm: 243, en: 0.82, ieKj: 419, eaKj: -48, config: '[Ar] 4s¹', ox: '+1', chemNote: 'KCl used in salt bridges (nearly equal K⁺ and Cl⁻ ionic mobilities).' },
  { z: 20, sym: 'Ca', name: 'Calcium', row: 4, col: 2, mass: 40.078, cat: 'alkaline', radiusPm: 194, en: 1.00, ieKj: 590, eaKj: 0, config: '[Ar] 4s²', ox: '+2', chemNote: 'CaCO₃(s) ⇌ CaO(s) + CO₂(g); K_p = P(CO₂).' },
  { z: 21, sym: 'Sc', name: 'Scandium', row: 4, col: 3, mass: 44.956, cat: 'transition', radiusPm: 184, en: 1.36, ieKj: 633, eaKj: -18, config: '[Ar] 3d¹ 4s²', ox: '+3', chemNote: 'Sc³⁺ is d⁰, diamagnetic, and colorless.' },
  { z: 22, sym: 'Ti', name: 'Titanium', row: 4, col: 4, mass: 47.867, cat: 'transition', radiusPm: 176, en: 1.54, ieKj: 659, eaKj: -8, config: '[Ar] 3d² 4s²', ox: '+4, +3', chemNote: 'Strong metal oxide TiO₂ used in photocatalysis.' },
  { z: 23, sym: 'V', name: 'Vanadium', row: 4, col: 5, mass: 50.942, cat: 'transition', radiusPm: 171, en: 1.63, ieKj: 651, eaKj: -51, config: '[Ar] 3d³ 4s²', ox: '+2 to +5', chemNote: 'V₂O₅ catalyzes SO₂ → SO₃ by lowering activation energy Eₐ.' },
  { z: 24, sym: 'Cr', name: 'Chromium', row: 4, col: 6, mass: 51.996, cat: 'transition', radiusPm: 166, en: 1.66, ieKj: 653, eaKj: -64, config: '[Ar] 3d⁵ 4s¹', ox: '+3, +6', chemNote: 'Exceptional half-filled 3d⁵ 4s¹ stability (6 unpaired electrons!).' },
  { z: 25, sym: 'Mn', name: 'Manganese', row: 4, col: 7, mass: 54.938, cat: 'transition', radiusPm: 161, en: 1.55, ieKj: 717, eaKj: 0, config: '[Ar] 3d⁵ 4s²', ox: '+2 to +7', chemNote: 'In acidic redox titration, KMnO₄ n-factor = 5 (MnO₄⁻ → Mn²⁺).' },
  { z: 26, sym: 'Fe', name: 'Iron', row: 4, col: 8, mass: 55.845, cat: 'transition', radiusPm: 156, en: 1.83, ieKj: 762, eaKj: -15, config: '[Ar] 3d⁶ 4s²', ox: '+2, +3', chemNote: 'Haber process catalyst; Fe²⁺/Fe³⁺ redox couple in electrochemistry.' },
  { z: 27, sym: 'Co', name: 'Cobalt', row: 4, col: 9, mass: 58.933, cat: 'transition', radiusPm: 152, en: 1.88, ieKj: 760, eaKj: -64, config: '[Ar] 3d⁷ 4s²', ox: '+2, +3', chemNote: 'Forms classic octahedral complexes like [Co(NH₃)₆]³⁺.' },
  { z: 28, sym: 'Ni', name: 'Nickel', row: 4, col: 10, mass: 58.693, cat: 'transition', radiusPm: 149, en: 1.91, ieKj: 737, eaKj: -112, config: '[Ar] 3d⁸ 4s²', ox: '+2', chemNote: 'Hydrogenation catalyst; Ni²⁺/Ni used in Daniell-like cells.' },
  { z: 29, sym: 'Cu', name: 'Copper', row: 4, col: 11, mass: 63.546, cat: 'transition', radiusPm: 145, en: 1.90, ieKj: 745, eaKj: -118, config: '[Ar] 3d¹⁰ 4s¹', ox: '+1, +2', chemNote: 'Exceptional full 3d¹⁰ 4s¹; Daniell cell cathode (E° = +0.34 V).' },
  { z: 30, sym: 'Zn', name: 'Zinc', row: 4, col: 12, mass: 65.38, cat: 'transition', radiusPm: 142, en: 1.65, ieKj: 906, eaKj: 0, config: '[Ar] 3d¹⁰ 4s²', ox: '+2', chemNote: 'Daniell cell anode (E° = −0.76 V); full 3d¹⁰ gives high IE₁.' },
  { z: 31, sym: 'Ga', name: 'Gallium', row: 4, col: 13, mass: 69.723, cat: 'post-transition', radiusPm: 136, en: 1.81, ieKj: 579, eaKj: -29, config: '[Ar] 3d¹⁰ 4s² 4p¹', ox: '+3', chemNote: 'Smaller radius than Al due to poor 3d-electron shielding!' },
  { z: 32, sym: 'Ge', name: 'Germanium', row: 4, col: 14, mass: 72.63, cat: 'metalloid', radiusPm: 125, en: 2.01, ieKj: 762, eaKj: -119, config: '[Ar] 3d¹⁰ 4s² 4p²', ox: '+4, +2', chemNote: 'Semiconductor metalloid bridging Si and Sn.' },
  { z: 33, sym: 'As', name: 'Arsenic', row: 4, col: 15, mass: 74.922, cat: 'metalloid', radiusPm: 114, en: 2.18, ieKj: 947, eaKj: -78, config: '[Ar] 3d¹⁰ 4s² 4p³', ox: '−3, +3, +5', chemNote: 'Half-filled 4p³ raises IE₁ above Se.' },
  { z: 34, sym: 'Se', name: 'Selenium', row: 4, col: 16, mass: 78.971, cat: 'nonmetal', radiusPm: 103, en: 2.55, ieKj: 941, eaKj: -195, config: '[Ar] 3d¹⁰ 4s² 4p⁴', ox: '−2, +4, +6', chemNote: 'Photoconductive chalcogen below S.' },
  { z: 35, sym: 'Br', name: 'Bromine', row: 4, col: 17, mass: 79.904, cat: 'halogen', radiusPm: 94, en: 2.96, ieKj: 1140, eaKj: -325, config: '[Ar] 3d¹⁰ 4s² 4p⁵', ox: '−1 to +5', chemNote: 'Only liquid non-metal at 298 K; strong London dispersion.' },
  { z: 36, sym: 'Kr', name: 'Krypton', row: 4, col: 18, mass: 83.798, cat: 'noble', radiusPm: 88, en: 3.00, ieKj: 1351, eaKj: 0, config: '[Ar] 3d¹⁰ 4s² 4p⁶', ox: '0, +2', chemNote: 'Forms KrF₂ under extreme conditions.' },
  // Period 5 highlights (representative)
  { z: 37, sym: 'Rb', name: 'Rubidium', row: 5, col: 1, mass: 85.468, cat: 'alkali', radiusPm: 265, en: 0.82, ieKj: 403, eaKj: -47, config: '[Kr] 5s¹', ox: '+1', chemNote: 'Very low IE₁; reactive alkali metal.' },
  { z: 38, sym: 'Sr', name: 'Strontium', row: 5, col: 2, mass: 87.62, cat: 'alkaline', radiusPm: 219, en: 0.95, ieKj: 550, eaKj: 0, config: '[Kr] 5s²', ox: '+2', chemNote: 'Crimson flame; low-solubility SrSO₄.' },
  { z: 47, sym: 'Ag', name: 'Silver', row: 5, col: 11, mass: 107.87, cat: 'transition', radiusPm: 165, en: 1.93, ieKj: 731, eaKj: -126, config: '[Kr] 4d¹⁰ 5s¹', ox: '+1', chemNote: 'AgCl K_sp = s²; classic Faraday electrolysis (108 g per 1 F).' },
  { z: 53, sym: 'I', name: 'Iodine', row: 5, col: 17, mass: 126.90, cat: 'halogen', radiusPm: 115, en: 2.66, ieKj: 1008, eaKj: -295, config: '[Kr] 4d¹⁰ 5s² 5p⁵', ox: '−1 to +7', chemNote: 'Sublimes readily; iodometric titrations with S₂O₃²⁻.' },
  { z: 54, sym: 'Xe', name: 'Xenon', row: 5, col: 18, mass: 131.29, cat: 'noble', radiusPm: 108, en: 2.60, ieKj: 1170, eaKj: 0, config: '[Kr] 4d¹⁰ 5s² 5p⁶', ox: '0, +2, +4, +6', chemNote: 'Forms XeF₂, XeF₄ (sq planar), XeF₆ with fluorine.' },
];

// ────────────────────────── GUIDED NUMERICAL SOLVER DATA ──────────────────────────

export interface SolverStep {
  prompt: string;
  formulaHint: string;
  expected: number;
  tolerance: number;
  unit: string;
}

export interface GuidedProblem {
  id: string;
  ch: ChapterId;
  title: string;
  statement: string;
  steps: SolverStep[];
  derivation: string;
}

export const GUIDED_PROBLEMS: GuidedProblem[] = [
  {
    id: 'sol-kinetics-1',
    ch: 'kinetics',
    title: 'First-Order Half-Life & 75% Decay',
    statement:
      'A first-order reaction $\\ce{A -> B}$ has rate constant $k = 0.0693\\text{ min}^{-1}$. Find its half-life and the total time required to reach 75% completion.',
    steps: [
      {
        prompt: 'Step 1 · Half-life $t_{1/2} = \\frac{0.693}{k}$',
        formulaHint: 'Divide 0.693 by 0.0693.',
        expected: 10,
        tolerance: 0.2,
        unit: 'min',
      },
      {
        prompt: 'Step 2 · Number of half-lives for 75% completion (25% left)',
        formulaHint: '(1/2)^n = 0.25 ⇒ n = ?',
        expected: 2,
        tolerance: 0.05,
        unit: 'half-lives',
      },
      {
        prompt: 'Step 3 · Total time $t_{75\\%} = n \\times t_{1/2}$',
        formulaHint: 'Multiply the number of half-lives by t₁/₂.',
        expected: 20,
        tolerance: 0.3,
        unit: 'min',
      },
    ],
    derivation:
      '$$t_{1/2} = \\frac{0.693}{0.0693} = 10\\text{ min},\\quad t_{75\\%} = 2\\,t_{1/2} = 20\\text{ min}$$',
  },
  {
    id: 'sol-electro-1',
    ch: 'electro',
    title: 'Nernst Equation at 298 K',
    statement:
      'For the cell $\\ce{Zn(s) | Zn^{2+}(0.01\\,M) || Cu^{2+}(1\\,M) | Cu(s)}$ with $E^\\circ_{\\text{cell}} = 1.10\\text{ V}$, calculate $E_{\\text{cell}}$ at 298 K.',
    steps: [
      {
        prompt: 'Step 1 · Electrons transferred $n$',
        formulaHint: 'Zn → Zn²⁺ + 2e⁻',
        expected: 2,
        tolerance: 0.01,
        unit: 'mol e⁻',
      },
      {
        prompt: 'Step 2 · Reaction quotient $\\log_{10} Q = \\log_{10}\\frac{[\\ce{Zn^{2+}}]}{[\\ce{Cu^{2+}}]}$',
        formulaHint: 'log₁₀(0.01 / 1) = log₁₀(10⁻²)',
        expected: -2,
        tolerance: 0.05,
        unit: '',
      },
      {
        prompt: 'Step 3 · Cell EMF $E_{\\text{cell}} = E^\\circ - \\frac{0.059}{n}\\log_{10} Q$',
        formulaHint: '1.10 − (0.059/2) × (−2)',
        expected: 1.159,
        tolerance: 0.01,
        unit: 'V',
      },
    ],
    derivation:
      '$$E_{\\text{cell}} = 1.10 - \\frac{0.059}{2}(-2) = 1.10 + 0.059 = 1.159\\text{ V}$$',
  },
  {
    id: 'sol-thermo-1',
    ch: 'thermo',
    title: 'Gibbs Free Energy & Equilibrium Crossover',
    statement:
      'A reaction has $\\Delta H^\\circ = +40\\text{ kJ/mol}$ and $\\Delta S^\\circ = +100\\text{ J/(mol}\\cdot\\text{K)}$. Find the crossover temperature and $\\Delta G^\\circ$ at 500 K.',
    steps: [
      {
        prompt: 'Step 1 · Convert $\\Delta S^\\circ$ to $\\text{kJ/(mol}\\cdot\\text{K)}$',
        formulaHint: 'Divide 100 J by 1000.',
        expected: 0.1,
        tolerance: 0.005,
        unit: 'kJ/mol·K',
      },
      {
        prompt: 'Step 2 · Equilibrium temperature $T_{\\text{eq}} = \\frac{\\Delta H^\\circ}{\\Delta S^\\circ}$',
        formulaHint: '40 / 0.1 (in Kelvin).',
        expected: 400,
        tolerance: 2,
        unit: 'K',
      },
      {
        prompt: 'Step 3 · $\\Delta G^\\circ$ at $T = 500\\text{ K}$',
        formulaHint: 'ΔG° = 40 − 500 × 0.1 (keep minus sign!)',
        expected: -10,
        tolerance: 0.5,
        unit: 'kJ/mol',
      },
    ],
    derivation:
      '$$T_{\\text{eq}} = \\frac{40}{0.1} = 400\\text{ K},\\quad \\Delta G^\\circ(500\\text{ K}) = 40 - 50 = -10\\text{ kJ/mol}$$',
  },
  {
    id: 'sol-eqm-1',
    ch: 'eqm',
    title: 'Weak Acid Buffer pH (Henderson)',
    statement:
      'A buffer contains $0.1\\text{ M}$ acetic acid ($\\text{p}K_a = 4.76$) and $1.0\\text{ M}$ sodium acetate. Compute the buffer pH.',
    steps: [
      {
        prompt: 'Step 1 · Ratio $[\\ce{A-}]/[\\ce{HA}]$',
        formulaHint: '1.0 / 0.1',
        expected: 10,
        tolerance: 0.1,
        unit: '',
      },
      {
        prompt: 'Step 2 · $\\log_{10}([\\ce{A-}]/[\\ce{HA}])$',
        formulaHint: 'log₁₀(10)',
        expected: 1,
        tolerance: 0.02,
        unit: '',
      },
      {
        prompt: 'Step 3 · Final buffer $\\text{pH} = \\text{p}K_a + \\log_{10}\\frac{[\\ce{A-}]}{[\\ce{HA}]}$',
        formulaHint: '4.76 + 1',
        expected: 5.76,
        tolerance: 0.05,
        unit: 'pH',
      },
    ],
    derivation:
      '$$\\text{pH} = 4.76 + \\log_{10}\\left(\\frac{1.0}{0.1}\\right) = 4.76 + 1 = 5.76$$',
  },
  {
    id: 'sol-solutions-1',
    ch: 'solutions',
    title: 'Boiling Point Elevation with Dissociation',
    statement:
      'Calculate the boiling point of a $0.5\\text{ m}$ aqueous $\\ce{NaCl}$ solution assuming complete dissociation ($K_b = 0.52\\text{ K}\\cdot\\text{kg/mol}$).',
    steps: [
      {
        prompt: 'Step 1 · van ’t Hoff factor $i$ for NaCl',
        formulaHint: 'NaCl → Na⁺ + Cl⁻',
        expected: 2,
        tolerance: 0.01,
        unit: '',
      },
      {
        prompt: 'Step 2 · Elevation $\\Delta T_b = i\\,K_b\\,m$',
        formulaHint: '2 × 0.52 × 0.5',
        expected: 0.52,
        tolerance: 0.02,
        unit: 'K',
      },
      {
        prompt: 'Step 3 · Solution boiling point $T_b = 100 + \\Delta T_b$',
        formulaHint: 'Add ΔT_b to 100 °C.',
        expected: 100.52,
        tolerance: 0.05,
        unit: '°C',
      },
    ],
    derivation:
      '$$\\Delta T_b = 2 \\times 0.52 \\times 0.5 = 0.52\\text{ K} \\implies T_b = 100.52^\\circ\\text{C}$$',
  },
  {
    id: 'sol-atom-1',
    ch: 'atom',
    title: 'Bohr Orbit Energy of He⁺',
    statement:
      'Find the energy of an electron in the $n = 2$ state of $\\ce{He+}$ ($Z = 2$) using $E_n = -13.6\\frac{Z^2}{n^2}\\text{ eV}$.',
    steps: [
      {
        prompt: 'Step 1 · Factor $Z^2 / n^2$',
        formulaHint: '2² / 2²',
        expected: 1,
        tolerance: 0.01,
        unit: '',
      },
      {
        prompt: 'Step 2 · Energy $E_2$ (include minus sign!)',
        formulaHint: '−13.6 × (Z² / n²)',
        expected: -13.6,
        tolerance: 0.1,
        unit: 'eV',
      },
    ],
    derivation:
      '$$E_2(\\ce{He+}) = -13.6 \\times \\frac{2^2}{2^2} = -13.6\\text{ eV}$$',
  },
  {
    id: 'sol-mole-1',
    ch: 'mole',
    title: 'Molarity After Dilution',
    statement:
      '200 mL of $2.5\\text{ M}$ $\\ce{HCl}$ is diluted with water to a total volume of 1000 mL. Find the moles of HCl and final molarity.',
    steps: [
      {
        prompt: 'Step 1 · Moles of HCl ($M_1 V_1$ in litres)',
        formulaHint: '2.5 × 0.2',
        expected: 0.5,
        tolerance: 0.01,
        unit: 'mol',
      },
      {
        prompt: 'Step 2 · Final molarity $M_2 = \\frac{M_1 V_1}{V_2}$',
        formulaHint: '0.5 mol / 1.0 L',
        expected: 0.5,
        tolerance: 0.02,
        unit: 'M',
      },
    ],
    derivation:
      '$$n = 2.5 \\times 0.2 = 0.5\\text{ mol} \\implies M_2 = \\frac{0.5}{1.0} = 0.5\\text{ M}$$',
  },
];
