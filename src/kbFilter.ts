/**
 * Ward-filter retrieval step (GOMILENZ).
 *
 * Instead of sending the WHOLE knowledge base (all 23 wards) to Gemini on every
 * request, keep only:
 *   - the header and Part A (rules shared by all wards)
 *   - Part B: intro, the selected ward's plastic row (with its Type heading), common edge cases
 *   - Part C: lines of C1–C3 that name the ward or apply to all wards, plus the ward's own section
 *   - Part D (item guide) and Part E (known gaps) in full
 *   - Part F: the ward's own sources plus the shared ones
 * If anything looks wrong (unknown ward, no Part B row found), return the full KB unchanged.
 *
 * This is metadata filtering by ward, NOT semantic (embedding) search.
 */

export interface KbSectionText {
  name: string;
  text: string;
}

export interface KbFilterResult {
  text: string;
  filtered: boolean;
  wardName: string | null;
  sections: string[];
  sectionTexts: KbSectionText[];
}

const escapeRegex = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Extract top-level Part headings when the full KB is used without ward filtering. */
export function getFullKbSections(kb: string): string[] {
  const sections: string[] = [];
  for (const line of kb.replace(/\r\n/g, '\n').split('\n')) {
    const pm = /^## (Part [A-Z])\./.exec(line);
    if (pm) sections.push(pm[1]);
  }
  return sections;
}

/** Extract top-level Part headings and full Part text when the full KB is used. */
export function getFullKbSectionTexts(kb: string): KbSectionText[] {
  const lines = kb.replace(/\r\n/g, '\n').split('\n');
  const sectionTexts: KbSectionText[] = [];
  let current: { name: string; lines: string[] } | null = null;

  for (const line of lines) {
    const pm = /^## (Part [A-Z])\./.exec(line);
    if (pm) {
      if (current) {
        sectionTexts.push({ name: current.name, text: current.lines.join('\n').trim() });
      }
      current = { name: pm[1], lines: [line] };
    } else if (current) {
      current.lines.push(line);
    }
  }
  if (current) {
    sectionTexts.push({ name: current.name, text: current.lines.join('\n').trim() });
  }
  return sectionTexts;
}

export function filterKnowledgeBase(kb: string, wardText: string): KbFilterResult {
  const makeFull = (): KbFilterResult => ({
    text: kb,
    filtered: false,
    wardName: null,
    sections: getFullKbSections(kb),
    sectionTexts: getFullKbSectionTexts(kb),
  });
  const m = /^([A-Za-z]+)/.exec((wardText || '').trim());
  if (!m) return makeFull();
  const ward = m[1];
  const wardRe = new RegExp(`\\b${escapeRegex(ward)}\\b`);
  const wardRowRe = new RegExp(`^\\| ${escapeRegex(ward)} \\(`);

  const lines = kb.replace(/\r\n/g, '\n').split('\n');

  // Split into parts by "## Part X." headings; everything before Part A is the header.
  type Part = { key: string; lines: string[] };
  const parts: Part[] = [{ key: 'header', lines: [] }];
  for (const line of lines) {
    const pm = /^## Part ([A-Z])\./.exec(line);
    if (pm) parts.push({ key: pm[1], lines: [line] });
    else parts[parts.length - 1].lines.push(line);
  }

  const out: string[] = [];
  const sections: string[] = [];
  const sectionTexts: KbSectionText[] = [];
  let foundRow = false;

  for (const part of parts) {
    switch (part.key) {
      case 'B': {
        // Keep text before the first "### " block, then per block:
        // Type tables -> heading + table header + this ward's row only; other blocks -> whole.
        let i = 0;
        while (i < part.lines.length && !part.lines[i].startsWith('### ')) out.push(part.lines[i++]);
        while (i < part.lines.length) {
          const block: string[] = [part.lines[i++]];
          while (i < part.lines.length && !part.lines[i].startsWith('### ')) block.push(part.lines[i++]);
          if (/^### Type/.test(block[0])) {
            const row = block.find((l) => wardRowRe.test(l));
            if (row) {
              foundRow = true;
              const tableHead = block.filter((l) => /^\| Ward/.test(l) || /^\|---/.test(l));
              const keptLines = [block[0], '', ...tableHead, row, ''];
              out.push(...keptLines);
              const typeMatch = /^### (Type \d+)/.exec(block[0]);
              const name = typeMatch
                ? `Part B – ${typeMatch[1]}: ${ward} row`
                : `Part B – ${block[0].replace(/^###\s+/, '')}: ${ward} row`;
              sections.push(name);
              sectionTexts.push({ name, text: keptLines.join('\n').trim() });
            }
          } else {
            out.push(...block);
            const name = `Part B – ${block[0].replace(/^###\s+/, '')}`;
            sections.push(name);
            sectionTexts.push({ name, text: block.join('\n').trim() });
          }
        }
        break;
      }
      case 'C': {
        // Split into numbered sections ("C1.", "C2." ...).
        let i = 0;
        while (i < part.lines.length && !/^C\d+\. /.test(part.lines[i])) out.push(part.lines[i++]);
        while (i < part.lines.length) {
          const block: string[] = [part.lines[i++]];
          while (i < part.lines.length && !/^C\d+\. /.test(part.lines[i])) block.push(part.lines[i++]);
          const num = Number(/^C(\d+)\./.exec(block[0])![1]);
          if (num <= 3) {
            // Cross-ward lists: keep the heading line, plus bullets naming this ward or all wards.
            const keptLines = [block[0]];
            for (const l of block.slice(1)) {
              if (!l.startsWith('- ') || wardRe.test(l) || /^- (All|Others)/.test(l)) keptLines.push(l);
            }
            out.push(...keptLines);
            const name = block[0].split(':')[0].trim();
            sections.push(name);
            sectionTexts.push({ name, text: keptLines.join('\n').trim() });
          } else if (wardRe.test(block[0])) {
            out.push(...block);
            const wardHeadingMatch = /^(C\d+\.\s+[A-Za-z]+)/.exec(block[0]);
            const name = wardHeadingMatch ? wardHeadingMatch[1] : block[0].split(':')[0].trim();
            sections.push(name);
            sectionTexts.push({ name, text: block.join('\n').trim() });
          }
        }
        break;
      }
      case 'F': {
        // Keep numbered sources for this ward plus the shared ones (TMG, backup tracker).
        const keptLines: string[] = [];
        for (const l of part.lines) {
          if (!/^\d+\. /.test(l) || wardRe.test(l) || /TMG|BACKUP/.test(l)) keptLines.push(l);
        }
        out.push(...keptLines);
        const name = 'Part F';
        sections.push(name);
        sectionTexts.push({ name, text: keptLines.join('\n').trim() });
        break;
      }
      default:
        out.push(...part.lines); // header, A, D, E: keep in full
        if (part.key !== 'header') {
          const name = `Part ${part.key}`;
          sections.push(name);
          sectionTexts.push({ name, text: part.lines.join('\n').trim() });
        }
    }
  }

  if (!foundRow) return makeFull();

  const note =
    `NOTE: This is a filtered copy of the knowledge base for ${ward} only. ` +
    `Other wards' plastic rows, ward sections and sources were removed. ` +
    `Rules in Parts A, D and E still apply. If something isn't covered here, say so.\n\n`;
  return { text: note + out.join('\n'), filtered: true, wardName: ward, sections, sectionTexts };
}
