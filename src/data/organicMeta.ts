import type { ChapterMeta } from '../types/grit';

export const ORGANIC_CHAPTERS: ChapterMeta[] = [
  {
    "id": "nm",
    "name": "Nomenclature (IUPAC)",
    "short": "Nomenclature",
    "videoId": "xi3A5UJVgnY",
    "dur": "1h 18m",
    "accent": "#22d3ee",
    "subject": "organic",
    "desc": "Degree of C/H, Functional Group Priority Ladder, PCC/numbering, common & aromatic names"
  },
  {
    "id": "is",
    "name": "Isomerism",
    "short": "Isomerism",
    "videoId": "j7Umzr5ynCI",
    "dur": "1h 30m",
    "accent": "#c084fc",
    "subject": "organic",
    "desc": "DOU, Structural, Tautomerism, Conformations, E/Z Geometrical, R/S Optical & Meso traps"
  },
  {
    "id": "goc",
    "name": "General Organic Chemistry",
    "short": "GOC",
    "videoId": "zlx7PfVx52I",
    "dur": "1h 36m",
    "accent": "#e879f9",
    "subject": "organic",
    "desc": "E+/Nu-, Resonance, Aromaticity (4n+2/4n), +I/-I, Hyperconjugation, Acidic/Basic strength"
  },
  {
    "id": "hc",
    "name": "Hydrocarbons",
    "short": "Hydrocarbons",
    "videoId": "vCCWwrw0VDI",
    "dur": "1h 37m",
    "accent": "#4ade80",
    "subject": "organic",
    "desc": "Alkanes, Wurtz/Kolbe, Markovnikov/Kharasch, Ozonolysis, Alkynes, Benzene EAS & Birch"
  },
  {
    "id": "hh",
    "name": "Haloalkanes & Haloarenes",
    "short": "Haloalkanes",
    "videoId": "mP1mpjdUxHA",
    "dur": "1h 43m",
    "accent": "#2dd4bf",
    "subject": "organic",
    "desc": "SN1/SN2/E1/E2 competition, NGP, Ambident Nu-, Ar–X SNAr, Sandmeyer, Finkelstein/Swarts"
  },
  {
    "id": "ape",
    "name": "Alcohol, Phenol & Ether",
    "short": "Alcohol & Phenol",
    "videoId": "PTVnWUKpfZo",
    "dur": "1h 49m",
    "accent": "#f59e0b",
    "subject": "organic",
    "desc": "OMDM/HBO/Hydration, Lucas/Victor Meyer, PCC/MnO2, Kolbe–Schmidt, Reimer–Tiemann, Williamson"
  },
  {
    "id": "akc",
    "name": "Aldehydes, Ketones & Acids",
    "short": "Aldehydes & Acids",
    "videoId": "uPOgLIbnEds",
    "dur": "1h 10m",
    "accent": "#fb7185",
    "subject": "organic",
    "desc": "RMgX, LiAlH4/NaBH4/DIBAL-H, Acetals, Iodoform, Rosenmund/Stephen, Cannizzaro & Aldol"
  },
  {
    "id": "am",
    "name": "Amines & N-Derivatives",
    "short": "Amines",
    "videoId": "bNSJM2Ljlu8",
    "dur": "1h 02m",
    "accent": "#60a5fa",
    "subject": "organic",
    "desc": "Gabriel, Carbylamine, Hinsberg, BDC dyes, HBD, Aniline nitration 51:47:2, Basicity 231/213"
  }
];

export const ORGANIC_CH_INVARIANTS: Record<
  'nm' | 'is' | 'goc' | 'hc' | 'hh' | 'ape' | 'akc' | 'am',
  string
> = {
  "nm": "Principal functional group priority sets the suffix and lowest-locant numbering direction; substituents follow alphabetical order.",
  "is": "DOU reveals rings/π-bonds; 3D symmetry (plane/center of symmetry) separates chiral, meso, enantiomer, and diastereomer pairs.",
  "goc": "Electron flow via resonance, aromaticity (4n+2 vs 4n), hyperconjugation, and inductive effects governs stability, acidity, and basicity.",
  "hc": "π-bond polarity and intermediate stability (carbocation vs radical vs syn/anti transition state) decide regio- and stereoselectivity.",
  "hh": "Substrate degree, nucleophile/base strength, solvent polarity, and leaving-group ability arbitrate SN1, SN2, E1, E2, and SNAr.",
  "ape": "O–H acidity vs C–O cleavage, selective oxidation (PCC vs strong oxidants), and phenoxide activation drive alcohol, phenol, and ether routes.",
  "akc": "Carbonyl δ+ and steric crowding drive nucleophilic addition (RMgX, acetals, N-derivatives), while α-H acidity splits Aldol from Cannizzaro.",
  "am": "Localized vs resonance-delocalized nitrogen lone pairs govern basicity (231/213), nucleophilic traps (Hinsberg, Gabriel), and BDC couplings."
};

export const ORGANIC_NOTEBOOKLM_PROMPT = "Act as an elite JEE Main 2027 Organic Chemistry Exam Setter and Mind Map Auditor.\nSTRICT GROUNDING RULE: Use ONLY the reactions, reagents, conditions, exceptions, mnemonics, priority rules, tests, and mechanisms explicitly taught in this uploaded Vora Classes Organic Chemistry Mind Map source. Do NOT import outside textbook reactions.\n\nGenerate a Zero-Omission Rapid-Fire Theoretical MCQ Sprint covering every point in the video:\n- Core 1-Liners: exact reagents (e.g., PCC vs MnO2, NaBH4 vs LiAlH4 vs DIBAL-H, Sandmeyer vs Gattermann), named reactions, distinguishing tests (Iodoform, Carbylamine, Hinsberg, Lucas, 2,4-DNP, NaHSO3), stereochemistry & GOC orders.\n- NTA-Format Traps: Statement I/II, Assertion-Reason, Match the Column, How Many Correct (e.g., aniline nitration 51:47:2, Gabriel phthalimide aryl trap, NaBH4 + RCOCl exception, semicarbazide terminal N).\n\nFor EVERY question, provide:\n1. Mind Map Box tag + exact Video Timestamp [MM:SS].\n2. 4 crisp, balanced options (A–D) with JEE-grade distractors.\n3. First-Principles 2.0 Solution:\n   - I. Governing Principle (electronic effect, sterics, orbital overlap, or resonance/aromaticity)\n   - II. First-Principles Derivation (exact mechanism/logic from source)\n   - III. Adversarial Verification (why the top distractor fails)\n   - IV. Red-Pen Rule (1-line exam invariant).\n\nEnd with a Box-by-Box Red-Pen Cheat Sheet covering 100% of exceptions and reagents spoken in the video.";

export const ORGANIC_SVG_GRAPHS: Record<string, string> = {
  "cip_ez_rs": "<svg viewBox=\"0 0 320 185\" class=\"w-full max-w-sm mx-auto\" xmlns=\"http://www.w3.org/2000/svg\">\n      <rect width=\"320\" height=\"185\" rx=\"10\" fill=\"#0f172a\"/>\n      <text x=\"16\" y=\"22\" fill=\"#fbbf24\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">CIP Priority: E/Z (Alkene) &amp; R/S (Chiral C)</text>\n      <rect x=\"16\" y=\"38\" width=\"138\" height=\"128\" rx=\"8\" fill=\"#1e293b\" stroke=\"#38bdf8\" stroke-width=\"1.5\"/>\n      <text x=\"32\" y=\"58\" fill=\"#7dd3fc\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">E / Z (Double Bond)</text>\n      <line x1=\"60\" y1=\"96\" x2=\"108\" y2=\"96\" stroke=\"#cbd5e1\" stroke-width=\"2.5\"/>\n      <line x1=\"60\" y1=\"101\" x2=\"108\" y2=\"101\" stroke=\"#cbd5e1\" stroke-width=\"2.5\"/>\n      <text x=\"28\" y=\"84\" fill=\"#34d399\" font-size=\"10\" font-family=\"Inter,sans-serif\" font-weight=\"700\">#1 High</text>\n      <text x=\"104\" y=\"84\" fill=\"#34d399\" font-size=\"10\" font-family=\"Inter,sans-serif\" font-weight=\"700\">#1 High</text>\n      <text x=\"28\" y=\"124\" fill=\"#94a3b8\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">#2 Low</text>\n      <text x=\"106\" y=\"124\" fill=\"#94a3b8\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">#2 Low</text>\n      <text x=\"26\" y=\"150\" fill=\"#6ee7b7\" font-size=\"9.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Same=Z (Zusammen)</text>\n      <rect x=\"166\" y=\"38\" width=\"138\" height=\"128\" rx=\"8\" fill=\"#1e293b\" stroke=\"#f472b6\" stroke-width=\"1.5\"/>\n      <text x=\"180\" y=\"58\" fill=\"#f9a8d4\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">R / S (1→2→3 Rule)</text>\n      <circle cx=\"235\" cy=\"96\" r=\"26\" fill=\"none\" stroke=\"#f472b6\" stroke-width=\"2\" stroke-dasharray=\"4,2\"/>\n      <text x=\"230\" y=\"70\" fill=\"#fbbf24\" font-size=\"10\" font-family=\"Inter,sans-serif\" font-weight=\"700\">1</text>\n      <text x=\"264\" y=\"102\" fill=\"#fbbf24\" font-size=\"10\" font-family=\"Inter,sans-serif\" font-weight=\"700\">2</text>\n      <text x=\"230\" y=\"132\" fill=\"#fbbf24\" font-size=\"10\" font-family=\"Inter,sans-serif\" font-weight=\"700\">3</text>\n      <text x=\"176\" y=\"150\" fill=\"#fda4af\" font-size=\"9\" font-family=\"Inter,sans-serif\" font-weight=\"700\">#4 dash: CW=R, CCW=S</text>\n    </svg>",
  "newman_butane": "<svg viewBox=\"0 0 320 185\" class=\"w-full max-w-sm mx-auto\" xmlns=\"http://www.w3.org/2000/svg\">\n      <rect width=\"320\" height=\"185\" rx=\"10\" fill=\"#0f172a\"/>\n      <text x=\"16\" y=\"22\" fill=\"#fbbf24\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">n-Butane Conformations (C2–C3 Energy)</text>\n      <line x1=\"36\" y1=\"150\" x2=\"296\" y2=\"150\" stroke=\"#94a3b8\" stroke-width=\"1.8\"/>\n      <line x1=\"36\" y1=\"150\" x2=\"36\" y2=\"34\" stroke=\"#94a3b8\" stroke-width=\"1.8\"/>\n      <path d=\"M 48 44 Q 72 114 96 108 Q 124 102 150 68 Q 178 134 206 134 Q 236 100 264 68 Q 282 106 292 108\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"2.6\"/>\n      <circle cx=\"48\" cy=\"44\" r=\"3.5\" fill=\"#f43f5e\"/><text x=\"42\" y=\"38\" fill=\"#fda4af\" font-size=\"8.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Full Ecl.</text>\n      <circle cx=\"96\" cy=\"108\" r=\"3.5\" fill=\"#fbbf24\"/><text x=\"76\" y=\"124\" fill=\"#fbbf24\" font-size=\"8.5\" font-family=\"Inter,sans-serif\">Gauche (60°)</text>\n      <circle cx=\"206\" cy=\"134\" r=\"4\" fill=\"#34d399\"/><text x=\"184\" y=\"146\" fill=\"#6ee7b7\" font-size=\"9\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Anti (180°)</text>\n      <text x=\"44\" y=\"168\" fill=\"#cbd5e1\" font-size=\"9\" font-family=\"Inter,sans-serif\">0°</text>\n      <text x=\"90\" y=\"168\" fill=\"#cbd5e1\" font-size=\"9\" font-family=\"Inter,sans-serif\">60°</text>\n      <text x=\"142\" y=\"168\" fill=\"#cbd5e1\" font-size=\"9\" font-family=\"Inter,sans-serif\">120°</text>\n      <text x=\"196\" y=\"168\" fill=\"#cbd5e1\" font-size=\"9\" font-family=\"Inter,sans-serif\">180°</text>\n      <text x=\"252\" y=\"168\" fill=\"#cbd5e1\" font-size=\"9\" font-family=\"Inter,sans-serif\">240°</text>\n      <text x=\"10\" y=\"46\" fill=\"#cbd5e1\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">E</text>\n    </svg>",
  "goc_aromaticity_stability": "<svg viewBox=\"0 0 320 185\" class=\"w-full max-w-sm mx-auto\" xmlns=\"http://www.w3.org/2000/svg\">\n      <rect width=\"320\" height=\"185\" rx=\"10\" fill=\"#0f172a\"/>\n      <text x=\"16\" y=\"24\" fill=\"#fbbf24\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Hückel Stability Map (Cyclic, Planar, Conjugated)</text>\n      <rect x=\"18\" y=\"42\" width=\"88\" height=\"114\" rx=\"8\" fill=\"#34d399\" fill-opacity=\"0.16\" stroke=\"#34d399\" stroke-width=\"1.8\"/>\n      <text x=\"28\" y=\"64\" fill=\"#6ee7b7\" font-size=\"11\" font-family=\"Inter,sans-serif\" font-weight=\"700\">AROMATIC</text>\n      <text x=\"28\" y=\"84\" fill=\"#e2e8f0\" font-size=\"10\" font-family=\"Inter,sans-serif\">(4n + 2) π e⁻</text>\n      <text x=\"28\" y=\"102\" fill=\"#94a3b8\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">2, 6, 10, 14…</text>\n      <text x=\"28\" y=\"124\" fill=\"#6ee7b7\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">e.g. C₆H₆, Cp⁻</text>\n      <text x=\"28\" y=\"142\" fill=\"#34d399\" font-size=\"9.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">MOST STABLE</text>\n      <rect x=\"116\" y=\"42\" width=\"88\" height=\"114\" rx=\"8\" fill=\"#38bdf8\" fill-opacity=\"0.16\" stroke=\"#38bdf8\" stroke-width=\"1.8\"/>\n      <text x=\"122\" y=\"64\" fill=\"#7dd3fc\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">NON-AROM.</text>\n      <text x=\"122\" y=\"84\" fill=\"#e2e8f0\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">Non-planar or</text>\n      <text x=\"122\" y=\"100\" fill=\"#e2e8f0\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">broken conj.</text>\n      <text x=\"122\" y=\"124\" fill=\"#7dd3fc\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">e.g. COT (tub)</text>\n      <text x=\"122\" y=\"142\" fill=\"#38bdf8\" font-size=\"9.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">MIDDLE</text>\n      <rect x=\"214\" y=\"42\" width=\"88\" height=\"114\" rx=\"8\" fill=\"#f43f5e\" fill-opacity=\"0.16\" stroke=\"#f43f5e\" stroke-width=\"1.8\"/>\n      <text x=\"220\" y=\"64\" fill=\"#fda4af\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">ANTI-AROM.</text>\n      <text x=\"220\" y=\"84\" fill=\"#e2e8f0\" font-size=\"10\" font-family=\"Inter,sans-serif\">(4n) π e⁻</text>\n      <text x=\"220\" y=\"102\" fill=\"#94a3b8\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">4, 8, 12…</text>\n      <text x=\"220\" y=\"124\" fill=\"#fda4af\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">e.g. Cp⁺, CBD</text>\n      <text x=\"220\" y=\"142\" fill=\"#f43f5e\" font-size=\"9.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">LEAST STABLE</text>\n    </svg>",
  "sn1_vs_sn2_profile": "<svg viewBox=\"0 0 320 185\" class=\"w-full max-w-sm mx-auto\" xmlns=\"http://www.w3.org/2000/svg\">\n      <rect width=\"320\" height=\"185\" rx=\"10\" fill=\"#0f172a\"/>\n      <line x1=\"36\" y1=\"150\" x2=\"298\" y2=\"150\" stroke=\"#94a3b8\" stroke-width=\"1.8\"/>\n      <line x1=\"36\" y1=\"150\" x2=\"36\" y2=\"24\" stroke=\"#94a3b8\" stroke-width=\"1.8\"/>\n      <path d=\"M 48 118 Q 100 32 152 84 Q 190 50 228 116 L 284 128\" fill=\"none\" stroke=\"#f472b6\" stroke-width=\"2.6\"/>\n      <path d=\"M 48 118 Q 160 18 284 128\" fill=\"none\" stroke=\"#38bdf8\" stroke-width=\"2.4\" stroke-dasharray=\"5,3\"/>\n      <text x=\"64\" y=\"42\" fill=\"#f9a8d4\" font-size=\"10\" font-family=\"Inter,sans-serif\" font-weight=\"700\">SN1: 2 steps (R⁺)</text>\n      <text x=\"128\" y=\"96\" fill=\"#fbbf24\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">Carbocation</text>\n      <text x=\"190\" y=\"38\" fill=\"#7dd3fc\" font-size=\"10\" font-family=\"Inter,sans-serif\" font-weight=\"700\">SN2: 1 step (TS)</text>\n      <text x=\"118\" y=\"168\" fill=\"#cbd5e1\" font-size=\"10\" font-family=\"Inter,sans-serif\">Reaction Coordinate →</text>\n      <text x=\"10\" y=\"36\" fill=\"#cbd5e1\" font-size=\"10\" font-family=\"Inter,sans-serif\">E</text>\n    </svg>",
  "amines_basicity_map": "<svg viewBox=\"0 0 320 185\" class=\"w-full max-w-sm mx-auto\" xmlns=\"http://www.w3.org/2000/svg\">\n      <rect width=\"320\" height=\"185\" rx=\"10\" fill=\"#0f172a\"/>\n      <text x=\"18\" y=\"24\" fill=\"#fbbf24\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Basicity of Aliphatic Amines</text>\n      <rect x=\"20\" y=\"44\" width=\"280\" height=\"32\" rx=\"6\" fill=\"#1e293b\" stroke=\"#38bdf8\" stroke-width=\"1.5\"/>\n      <text x=\"32\" y=\"64\" fill=\"#7dd3fc\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Gas (+I only):   3° &gt; 2° &gt; 1° &gt; NH₃</text>\n      <rect x=\"20\" y=\"88\" width=\"280\" height=\"32\" rx=\"6\" fill=\"#1e293b\" stroke=\"#34d399\" stroke-width=\"1.5\"/>\n      <text x=\"32\" y=\"108\" fill=\"#6ee7b7\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Aq. Ethyl (231):  2° &gt; 3° &gt; 1° &gt; NH₃</text>\n      <rect x=\"20\" y=\"132\" width=\"280\" height=\"32\" rx=\"6\" fill=\"#1e293b\" stroke=\"#f472b6\" stroke-width=\"1.5\"/>\n      <text x=\"32\" y=\"152\" fill=\"#f9a8d4\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Aq. Methyl (213): 2° &gt; 1° &gt; 3° &gt; NH₃</text>\n    </svg>",
  "aldol_vs_cannizzaro": "<svg viewBox=\"0 0 320 185\" class=\"w-full max-w-sm mx-auto\" xmlns=\"http://www.w3.org/2000/svg\">\n      <rect width=\"320\" height=\"185\" rx=\"10\" fill=\"#0f172a\"/>\n      <rect x=\"96\" y=\"18\" width=\"128\" height=\"34\" rx=\"7\" fill=\"#1e293b\" stroke=\"#fbbf24\" stroke-width=\"1.8\"/>\n      <text x=\"114\" y=\"39\" fill=\"#fbbf24\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">Aldehyde / Ketone</text>\n      <line x1=\"126\" y1=\"52\" x2=\"78\" y2=\"86\" stroke=\"#34d399\" stroke-width=\"2\"/>\n      <line x1=\"194\" y1=\"52\" x2=\"242\" y2=\"86\" stroke=\"#f43f5e\" stroke-width=\"2\"/>\n      <rect x=\"16\" y=\"88\" width=\"132\" height=\"76\" rx=\"8\" fill=\"#34d399\" fill-opacity=\"0.16\" stroke=\"#34d399\" stroke-width=\"1.6\"/>\n      <text x=\"26\" y=\"108\" fill=\"#6ee7b7\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">HAS α-H + dil. base</text>\n      <text x=\"26\" y=\"128\" fill=\"#e2e8f0\" font-size=\"10\" font-family=\"Inter,sans-serif\">→ β-hydroxy (Aldol)</text>\n      <text x=\"26\" y=\"148\" fill=\"#cbd5e1\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">Δ (–H₂O) → α,β-unsat.</text>\n      <rect x=\"172\" y=\"88\" width=\"132\" height=\"76\" rx=\"8\" fill=\"#f43f5e\" fill-opacity=\"0.16\" stroke=\"#f43f5e\" stroke-width=\"1.6\"/>\n      <text x=\"180\" y=\"108\" fill=\"#fda4af\" font-size=\"10.5\" font-family=\"Inter,sans-serif\" font-weight=\"700\">NO α-H + conc. NaOH</text>\n      <text x=\"180\" y=\"128\" fill=\"#e2e8f0\" font-size=\"10\" font-family=\"Inter,sans-serif\">→ Cannizzaro (H⁻)</text>\n      <text x=\"180\" y=\"148\" fill=\"#cbd5e1\" font-size=\"9.5\" font-family=\"Inter,sans-serif\">Salt + Alcohol</text>\n    </svg>"
};
