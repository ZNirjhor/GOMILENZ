/**
 * Ward filter on vs off (run twice by hand, for the report).
 *
 * Sends two items where other wards' rules could cause a mix-up to the running app (POST /api/sort)
 * and APPENDS the answers to scripts/kb_mode_output.md, labelled with the mode the server reports.
 *   Run 1: app started normally            -> kb_mode "ward-filter"
 *   Run 2: app started with KB_MODE=full   -> kb_mode "full"
 * Needs `npm.cmd run dev` running in another terminal. 2 Gemini calls per run.
 * Run:   npx.cmd tsx scripts/compare_kb_mode.ts
 */
import { appendFileSync } from 'fs';

const ITEMS = [
  { ward: 'Ota (大田)', item: 'plastic clothes hanger with a metal hook' },
  { ward: 'Chuo (中央)', item: 'plastic toothbrush' },
];

async function main() {
  const out: string[] = [];
  for (const { ward, item } of ITEMS) {
    let mode = 'unknown';
    let body = '';
    try {
      const res = await fetch('http://localhost:3000/api/sort', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item, ward }),
      });
      const data = await res.json();
      mode = data.kb_mode || 'error';
      body = JSON.stringify(data, null, 2);
    } catch (err: any) {
      body = `ERROR: is npm.cmd run dev running? ${err?.message || err}`;
    }
    out.push(`\n## ${item} — ${ward} — mode: ${mode}\n\nRun: ${new Date().toISOString()}\n\n\`\`\`json\n${body}\n\`\`\`\n`);
    console.log(`Done: ${item} (${ward}), mode ${mode}`);
  }
  appendFileSync('scripts/kb_mode_output.md', out.join('\n'), 'utf8');
  console.log('Appended to scripts/kb_mode_output.md');
}

main();
