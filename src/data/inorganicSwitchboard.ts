import type { ChapterId } from '../types/grit';

export type InorganicCategory =
  | 'all'
  | 'periodic'
  | 'bonding'
  | 'dfblock'
  | 'coordination'
  | 'pblock';

export interface InorganicExceptionEntry {
  id: string;
  ch: ChapterId;
  category: Exclude<InorganicCategory, 'all'>;
  title: string;
  order: string;
  reason: string;
  trap: string;
  trapHi: string;
  keywords: string[];
}

export const INORGANIC_SWITCHBOARD: InorganicExceptionEntry[] = [
  {
    id: 'inorg-ie-p2',
    ch: 'periodic',
    category: 'periodic',
    title: 'Period 2 IE₁ Anomalies',
    order: 'Li < B < Be < C < O < N < F < Ne',
    reason: 'Be (2s²) has full s-penetration over B (2p¹); N (2p³) has half-filled exchange stability over O (2p⁴).',
    trap: 'Students blindly increase IE₁ left-to-right and forget Be > B and N > O.',
    trapHi: 'Be > B (full 2s²) aur N > O (half-filled 2p³) — ye dono swap har saal aate hain!',
    keywords: ['ie', 'ionization', 'be', 'b', 'n', 'o', 'period 2'],
  },
  {
    id: 'inorg-ea-g17',
    ch: 'periodic',
    category: 'periodic',
    title: 'Halogen Electron Gain Enthalpy |ΔegH|',
    order: 'Cl > F > Br > I',
    reason: 'Compact 2p subshell in Fluorine causes strong inter-electronic repulsion for the incoming electron.',
    trap: 'Fluorine has highest electronegativity (3.98), NOT highest negative electron gain enthalpy!',
    trapHi: 'Electronegativity mein F > Cl, par Electron Gain Enthalpy mein Cl > F!',
    keywords: ['ea', 'electron affinity', 'halogen', 'cl', 'f', 'gain enthalpy'],
  },
  {
    id: 'inorg-ea-g16',
    ch: 'periodic',
    category: 'periodic',
    title: 'Group 16 Electron Gain Enthalpy |ΔegH|',
    order: 'S > Se > Te > Po > O',
    reason: 'Oxygen’s tiny 2p shell suffers maximum electron-electron repulsion — making O the LOWEST in Group 16.',
    trap: 'Unlike F (which is #2 in Gr 17), Oxygen drops all the way to LAST in Group 16.',
    trapHi: 'Group 16 mein Oxygen sabse peeche chala jata hai: S > Se > Te > Po > O!',
    keywords: ['ea', 'oxygen', 'sulfur', 'group 16', 'chalcogen'],
  },
  {
    id: 'inorg-g13-rad',
    ch: 'pblock',
    category: 'pblock',
    title: 'Group 13 Atomic Radius Anomaly',
    order: 'B < Ga < Al < In < Tl',
    reason: 'Poor shielding by 10 inner 3d electrons pulls Ga’s outer shell tighter than Al.',
    trap: 'Ga (135 pm) is smaller than Al (143 pm) despite being one period lower.',
    trapHi: '3d ki poor shielding ke kaaran Ga < Al hota hai: B < Ga < Al < In < Tl!',
    keywords: ['radius', 'group 13', 'ga', 'al', 'boron', 'shielding'],
  },
  {
    id: 'inorg-g13-ie',
    ch: 'pblock',
    category: 'pblock',
    title: 'Group 13 IE₁ "W" Graph Trap',
    order: 'B > Tl > Ga > Al > In',
    reason: 'Poor 3d shielding raises Ga slightly above Al, and poor 4f shielding jumps Tl way above Ga & In.',
    trap: 'Tl is #2 (just below Boron), NOT the lowest — In has the lowest IE₁ in Group 13.',
    trapHi: 'Yaad rakho: B > Tl > Ga > Al > In (Tl #2 pe jump karta hai, 4f poor shielding!).',
    keywords: ['ie', 'group 13', 'tl', 'ga', 'al', 'in'],
  },
  {
    id: 'inorg-inert-pair',
    ch: 'pblock',
    category: 'pblock',
    title: 'Inert Pair Effect (Period 6)',
    order: 'Tl⁺ > Tl³⁺ · Pb²⁺ > Pb⁴⁺ · Bi³⁺ > Bi⁵⁺',
    reason: 'Poor shielding by 4f and 5d electrons keeps the 6s² pair tightly held to the nucleus.',
    trap: 'Pb⁴⁺ (PbO₂) and Bi⁵⁺ act as strong oxidizing agents because they rush down to +2 / +3.',
    trapHi: 'Neeche aate-aate (OS − 2) stable hota hai — isliye PbO₂ strong oxidizing agent hai!',
    keywords: ['inert pair', 'tl', 'pb', 'bi', 'oxidation state'],
  },
  {
    id: 'inorg-hx-mp-bp',
    ch: 'pblock',
    category: 'pblock',
    title: 'Group 17 Hydrides BP vs MP Trap',
    order: 'BP: HF > HI > HBr > HCl · MP: HI > HF > HBr > HCl',
    reason: 'Strong H-bonding keeps HF #1 in boiling point, but HI’s large van der Waals lattice beats HF in melting point.',
    trap: 'Students assume HF is #1 in both BP and MP — in MP, HI beats HF!',
    trapHi: 'Boiling Point mein HF #1 hai, par Melting Point mein HI > HF > HBr > HCl!',
    keywords: ['hf', 'hi', 'hbr', 'hcl', 'boiling point', 'melting point', 'hydride'],
  },
  {
    id: 'inorg-g15-bp',
    ch: 'pblock',
    category: 'pblock',
    title: 'Group 15 Hydrides Boiling Point',
    order: 'BiH₃ > SbH₃ > NH₃ > AsH₃ > PH₃',
    reason: 'NH₃ has H-bonding, yet heavy molar masses of SbH₃ and BiH₃ create stronger dispersion forces.',
    trap: 'NH₃ is #3 in boiling point (below SbH₃ & BiH₃), NOT #1 like H₂O or HF.',
    trapHi: 'H₂O aur HF #1 pe rehte hain, par NH₃ teesre number pe: BiH₃ > SbH₃ > NH₃ > AsH₃ > PH₃!',
    keywords: ['nh3', 'ph3', 'sbh3', 'bih3', 'group 15', 'boiling point'],
  },
  {
    id: 'inorg-p-oxoacids',
    ch: 'pblock',
    category: 'pblock',
    title: 'Phosphorus Oxoacids Basicity & Reducing Power',
    order: 'Basicity: H₃PO₂(1) < H₃PO₃(2) < H₃PO₄(3)',
    reason: 'Basicity counts ONLY P–OH bonds; reducing power comes from directly bonded P–H bonds.',
    trap: 'H₃PO₂ has 3 H atoms yet is monobasic (1 P–OH, 2 P–H) and the strongest reducing agent.',
    trapHi: 'Formula ke H mat gino! Sirf P–OH = basicity, aur P–H = reducing power.',
    keywords: ['h3po2', 'h3po3', 'h3po4', 'basicity', 'oxoacid', 'phosphorus'],
  },
  {
    id: 'inorg-mot-mixing',
    ch: 'bonding',
    category: 'bonding',
    title: 'MOT s-p Mixing (≤ 14 e⁻ vs > 14 e⁻)',
    order: '≤14 e⁻: π2p < σ2p (2121) · >14 e⁻: σ2p < π2p (1221)',
    reason: 'Smaller 2s–2p energy gap up to N₂ causes s-p mixing, pushing σ2p_z above π2p_x,y.',
    trap: 'B₂ (10 e⁻) and O₂ (16 e⁻) are both paramagnetic despite having even electron counts!',
    trapHi: '14 e⁻ tak 2121 (π neeche), 14 ke baad 1221 (σ neeche). B₂ aur O₂ dono paramagnetic!',
    keywords: ['mot', 'mixing', 'b2', 'o2', 'n2', 'paramagnetic', 'bond order'],
  },
  {
    id: 'inorg-vsepr-lp',
    ch: 'bonding',
    category: 'bonding',
    title: 'VSEPR Lone-Pair Angle Compression',
    order: 'CH₄ (109.5°) > NH₃ (107°) > H₂O (104.5°)',
    reason: 'Repulsion order is lp–lp > lp–bp > bp–bp, squeezing bonding pairs closer together.',
    trap: 'All three are sp³ hybridized, yet each lone pair reduces bond angle by ~2.5°.',
    trapHi: 'Hybridization teeno ka sp³ hai — har lone pair ~2.5° angle kam kar deta hai!',
    keywords: ['vsepr', 'ch4', 'nh3', 'h2o', 'angle', 'lone pair'],
  },
  {
    id: 'inorg-drago',
    ch: 'bonding',
    category: 'bonding',
    title: "Drago's Rule (No Hybridization)",
    order: 'PH₃ (~93°), H₂S (~92°), AsH₃ (~92°), H₂Se (~91°)',
    reason: 'Period 3+ central atoms with low-EN H atoms bond using nearly pure unhybridized p-orbitals.',
    trap: 'Do NOT assign sp³ to PH₃ or H₂S bond angle reasoning — pure p-orbitals give ~90°.',
    trapHi: 'PH₃, H₂S, AsH₃ mein hybridization nahi hoti — pure p-orbital se angle ~90°!',
    keywords: ['drago', 'ph3', 'h2s', 'ash3', 'bond angle', 'hybridization'],
  },
  {
    id: 'inorg-lanthanoid',
    ch: 'dfblock',
    category: 'dfblock',
    title: 'Lanthanoid Contraction (4d ≈ 5d)',
    order: 'Zr ≈ Hf · Nb ≈ Ta · Mo ≈ W',
    reason: 'Poor shielding by 14 intervening 4f electrons steadily shrinks 5d atomic radii to match 4d.',
    trap: '5d elements have almost identical radii to 4d yet nearly double the density.',
    trapHi: '4f ki poor shielding ki wajah se Zr ≈ Hf aur Nb ≈ Ta ka size barabar ho jaata hai!',
    keywords: ['lanthanoid', 'contraction', 'zr', 'hf', '4d', '5d', 'density'],
  },
  {
    id: 'inorg-kmno4-nf',
    ch: 'dfblock',
    category: 'dfblock',
    title: 'KMnO₄ pH-Dependent n-Factors',
    order: 'Acidic: n = 5 (Mn²⁺) · Neutral: n = 3 (MnO₂) · Basic: n = 1 (MnO₄²⁻)',
    reason: 'Permanganate (+7) reduces to +2 in strong acid, +4 in neutral/faintly basic, and +6 in strong base.',
    trap: 'Mnemonic: A-N-B = 5-3-1 (K₂Cr₂O₇ in acidic medium always has n = 6).',
    trapHi: 'KMnO₄ ke liye A-N-B = 5-3-1 yaad rakho! Aur K₂Cr₂O₇ (acidic) = hamesha n = 6.',
    keywords: ['kmno4', 'k2cr2o7', 'n-factor', 'acidic', 'neutral', 'basic', 'redox'],
  },
  {
    id: 'inorg-cft-split',
    ch: 'coordination',
    category: 'coordination',
    title: 'CFT Octahedral vs Tetrahedral Splitting',
    order: 'Δ_t = (4/9) Δ_o · Tetrahedral ≈ always high-spin',
    reason: 'Fewer ligands (4 vs 6) and off-axis geometry make Δ_t too small to overcome pairing energy P.',
    trap: 'In tetrahedral, t₂ is HIGHER (+0.4 Δ_t) and e is LOWER (−0.6 Δ_t) — exact opposite of octahedral!',
    trapHi: 'Tetrahedral mein levels ulte ho jaate hain (e neeche, t₂ upar) aur hamesha high-spin!',
    keywords: ['cft', 'delta', 'octahedral', 'tetrahedral', 'high spin', 'cfse'],
  },
  {
    id: 'inorg-synergic',
    ch: 'coordination',
    category: 'coordination',
    title: 'Synergic π Back-Bonding in Carbonyls',
    order: 'More back-bonding → Stronger M–C, Weaker C–O (lower ν_CO)',
    reason: 'Filled metal d-orbitals donate electron density back into empty π* antibonding orbitals of CO.',
    trap: 'CO bond order decreases when negative charge on the complex increases (e.g. [V(CO)₆]⁻ < Cr(CO)₆ < [Mn(CO)₆]⁺).',
    trapHi: 'Complex pe jitna negative charge, utni zyada back-bonding → M–C strong, C–O weak!',
    keywords: ['carbonyl', 'synergic', 'back bonding', 'co', 'bond order'],
  },
];
