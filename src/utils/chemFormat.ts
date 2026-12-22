/**
 * Safe chemical & mathematical notation formatter for GRIT Physical Chemistry CBT.
 * Escapes all raw HTML first before inserting only whitelisted <sub> / <sup> tags.
 */

export function escapeHtml(raw: string | null | undefined): string {
  return String(raw == null ? '' : raw)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function formatChemHTML(raw: string | null | undefined): string {
  let s = escapeHtml(raw);
  const toks: string[] = [];
  const tok = (html: string): string => {
    const id = toks.length;
    toks.push(html);
    return '\uE000' + id + '\uE001';
  };

  const fmtInner = (txt: string): string =>
    txt
      .replace(/([A-Za-zΛλΔμσρχ°ᴬ)])_\(([^()]+)\)/g, '$1<sub>$2</sub>')
      .replace(/([A-Za-zΛλΔμσρχ°ᴬ)])_(1\/2|[A-Za-z0-9∞]+)/g, '$1<sub>$2</sub>')
      .replace(/\bEa\b/g, 'E<sub>a</sub>');

  s = s.replace(/\^\(([^()]+)\)/g, (_, inner: string) =>
    tok('<sup>' + fmtInner(inner) + '</sup>')
  );
  s = s.replace(/\^([-+−]?[0-9A-Za-zγ]+[-+−]?)/g, (_, m: string) =>
    tok('<sup>' + m + '</sup>')
  );
  s = s.replace(/([A-Za-zΛλΔμσρχ°ᴬ)])_\(([^()]+)\)/g, (_, base: string, sub: string) =>
    base + tok('<sub>' + sub + '</sub>')
  );
  s = s.replace(
    /([A-Za-zΛλΔμσρχ°ᴬ)])_(1\/2|[A-Za-z0-9∞]+)/g,
    (_, base: string, sub: string) => base + tok('<sub>' + sub + '</sub>')
  );
  s = s.replace(/\b(mol|L|s|K|cm|dm|m|atm|bar|g)(-[123])\b/g, (_, u: string, exp: string) =>
    u + tok('<sup>' + exp + '</sup>')
  );
  s = s.replace(/\b(K)(sp|eq|c|p|a|b|w|h|f|H)\b/g, (_, b: string, sub: string) =>
    b + tok('<sub>' + sub + '</sub>')
  );
  s = s.replace(/\b(t)(1\/2|75%|99%|50%)\b/g, (_, b: string, sub: string) =>
    b + tok('<sub>' + sub + '</sub>')
  );
  s = s.replace(/\b(E°|E)(cell|cathode|anode|red|ox|a)\b/g, (_, b: string, sub: string) =>
    b + tok('<sub>' + sub + '</sub>')
  );

  s = s.replace(
    /(?<=[A-Za-z)\]])(\d+)(?=[A-Z()[\]\s,.;:+\-–−/·=]|$)/g,
    (m: string, digits: string, offset: number, full: string) => {
      const before = full.slice(Math.max(0, offset - 3), offset);
      if (/(?:Ch|Q|No|Id|Pt|Eq|Ex|St|II|IV|VI)$/i.test(before)) return m;
      const prev1 = full[offset - 1] || '';
      const prev2 = full.slice(Math.max(0, offset - 2), offset);
      const validElem =
        /[HONCSPFIBKVYUW)\]]/.test(prev1) ||
        /^(?:He|Li|Be|Ne|Na|Mg|Al|Si|Cl|Ar|Ca|Sc|Ti|Cr|Mn|Fe|Co|Ni|Cu|Zn|Ga|Ge|As|Se|Br|Kr|Rb|Sr|Ag|Cd|Sn|Sb|Te|Xe|Cs|Ba|Pt|Au|Hg|Pb|Bi|Ra|NH|CH|CO|SO|NO|PO|OH|CN)$/.test(
          prev2
        );
      return validElem ? tok('<sub>' + digits + '</sub>') : m;
    }
  );

  for (let pass = 0; pass < 3; pass++) {
    s = s.replace(/\uE000(\d+)\uE001/g, (_, id: string) => toks[Number(id)] ?? '');
  }
  return s;
}
