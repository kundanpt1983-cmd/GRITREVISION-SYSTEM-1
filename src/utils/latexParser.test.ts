import assert from 'node:assert/strict';
import test from 'node:test';
import { hasLatexSyntax, parseLatexSegments } from './latexParser';

test('hasLatexSyntax skips plain text and detects TeX/mhchem delimiters', () => {
  assert.equal(hasLatexSyntax('Rate = k[A]^2 for H2O'), false);
  assert.equal(hasLatexSyntax('Price is $5 or $10 only'), false);
  assert.equal(hasLatexSyntax('Solve $\\Delta G^\\circ = -RT\\ln K$'), true);
  assert.equal(hasLatexSyntax('Equation: $$k = A e^{-E_a/RT}$$'), true);
  assert.equal(hasLatexSyntax('Inline \\(x^2 + 1\\)'), true);
  assert.equal(hasLatexSyntax('Display \\[pH = -\\log[H^+]\\]'), true);
  assert.equal(hasLatexSyntax('Reaction \\ce{H2SO4 + 2NaOH -> Na2SO4 + 2H2O}'), true);
  assert.equal(hasLatexSyntax('Unit \\pu{8.314 J mol-1 K-1}'), true);
});

test('parseLatexSegments parses mixed inline, display, and mhchem segments cleanly', () => {
  const mixed = parseLatexSegments(
    'For \\ce{N2 + 3H2 <=> 2NH3}, we get $K_p = K_c(RT)^{\\Delta n_g}$ and $$\\Delta G^\\circ = -RT\\ln K_p$$'
  );
  assert.deepEqual(mixed, [
    { type: 'text', value: 'For ' },
    { type: 'inline-math', value: '\\ce{N2 + 3H2 <=> 2NH3}' },
    { type: 'text', value: ', we get ' },
    { type: 'inline-math', value: 'K_p = K_c(RT)^{\\Delta n_g}' },
    { type: 'text', value: ' and ' },
    { type: 'display-math', value: '\\Delta G^\\circ = -RT\\ln K_p' },
  ]);
});

test('parseLatexSegments handles \\(...\\), \\[...\\], nested braces, and escaped dollars', () => {
  const segs = parseLatexSegments(
    'Cost is \\$50. Find \\(\\frac{1}{2}\\) and \\[E = \\frac{hc}{\\lambda}\\] with \\ce{Fe^{2+} ->[ox] Fe^{3+}}.'
  );
  assert.deepEqual(segs, [
    { type: 'text', value: 'Cost is $50. Find ' },
    { type: 'inline-math', value: '\\frac{1}{2}' },
    { type: 'text', value: ' and ' },
    { type: 'display-math', value: 'E = \\frac{hc}{\\lambda}' },
    { type: 'text', value: ' with ' },
    { type: 'inline-math', value: '\\ce{Fe^{2+} ->[ox] Fe^{3+}}' },
    { type: 'text', value: '.' },
  ]);
});

test('parseLatexSegments leaves currency amounts and unmatched delimiters untouched', () => {
  assert.deepEqual(parseLatexSegments('Tickets cost $5 and $10 today'), [
    { type: 'text', value: 'Tickets cost $5 and $10 today' },
  ]);
  assert.deepEqual(parseLatexSegments('Unclosed $x^2 expression'), [
    { type: 'text', value: 'Unclosed $x^2 expression' },
  ]);
});
