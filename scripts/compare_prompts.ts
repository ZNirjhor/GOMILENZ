/**
 * Prompt-engineering comparison for the report (run once, by hand).
 *
 * Sends the SAME items through the three prompt versions:
 *   v1 initial  - one-line system instruction from the first build (commit 72fc043), free-text answer
 *   v2 refined  - first structured instruction (commit 14941cf) + its JSON schema + the full current knowledge base
 *   v3 final    - the running app itself (POST /api/sort): ward filter, instruction v3, schema, confidence caps
 *
 * Needs: GEMINI_API_KEY in .env, `npm.cmd run dev` running in another terminal (for v3), and git.
 * Run:   npx.cmd tsx scripts/compare_prompts.ts
 * Writes scripts/prompt_comparison_output.md. About 6 Gemini calls in total.
 */
import dotenv from 'dotenv';
import { execSync } from 'child_process';
import { readFileSync, writeFileSync } from 'fs';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

dotenv.config();

const ITEMS = [
  { ward: 'Setagaya (世田谷)', item: 'PET bottle' },
  { ward: 'Itabashi (板橋)', item: 'fluorescent tube' },
];
const MODELS = ['gemini-3.8-flash', 'gemini-3.1-flash-lite'];

const V1_INSTRUCTION = 'You are a garbage sorting assistant for Tokyo. Tell the user which bin the item goes in.';
const V2_INSTRUCTION = execSync('git show 14941cf:src/system_instruction_v3.md', { encoding: 'utf8' });
const KB = readFileSync('src/tokyo_23_wards_sorting_kb.md', 'utf8');

// JSON schema exactly as in commit 14941cf (before resource_other, special_collection and kb_tag)
const V2_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    item_name: { type: Type.STRING },
    materials: { type: Type.ARRAY, items: { type: Type.STRING } },
    parts: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          part: { type: Type.STRING },
          category: {
            type: Type.STRING,
            enum: ['burnable', 'non_burnable', 'resource_paper', 'resource_bottles_cans', 'resource_pet',
              'plastic', 'oversized', 'drop_off', 'not_collected', 'unknown'],
          },
          category_ja: { type: Type.STRING },
          prep_steps: { type: Type.ARRAY, items: { type: Type.STRING } },
          kb_reference: { type: Type.STRING },
          confidence: { type: Type.STRING, enum: ['high', 'medium', 'low'] },
        },
        required: ['part', 'category', 'category_ja', 'prep_steps', 'kb_reference', 'confidence'],
      },
    },
    warnings: { type: Type.ARRAY, items: { type: Type.STRING } },
    not_in_kb: { type: Type.BOOLEAN },
    follow_up_question: { type: Type.STRING, nullable: true },
  },
  required: ['item_name', 'materials', 'parts', 'warnings', 'not_in_kb', 'follow_up_question'],
};

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function userPrompt(ward: string, item: string) {
  return `Ward: ${ward}\nItem description: ${item}\nPlease identify and sort this item.`;
}

async function callGemini(systemInstruction: string, contents: string, schema?: object) {
  let lastErr = '';
  for (const model of MODELS) {
    try {
      const config: Record<string, any> = { systemInstruction };
      if (schema) { config.responseMimeType = 'application/json'; config.responseSchema = schema; }
      if (model === 'gemini-3.8-flash') config.thinkingConfig = { thinkingLevel: ThinkingLevel.LOW };
      const r = await ai.models.generateContent({ model, contents, config });
      return { model, text: (r.text || '').trim() };
    } catch (err: any) {
      lastErr = `[${model}] ${err?.message || err}`;
      console.warn(lastErr);
    }
  }
  return { model: 'none', text: `ERROR: ${lastErr}` };
}

function pretty(text: string) {
  try { return JSON.stringify(JSON.parse(text), null, 2); } catch { return text; }
}

async function main() {
  const out: string[] = [`# Prompt comparison\n\nRun: ${new Date().toISOString()}\n`,
    'v2 uses the current full knowledge base and the 14941cf schema without its field descriptions, so the v2 → v3 difference also includes the ward filter and the confidence caps in code.\n'];
  for (const { ward, item } of ITEMS) {
    out.push(`\n## ${item} — ${ward}\n`);

    const v1 = await callGemini(V1_INSTRUCTION, userPrompt(ward, item));
    out.push(`### v1 initial (${v1.model})\n\n\`\`\`\n${v1.text}\n\`\`\`\n`);

    const v2sys = V2_INSTRUCTION.replaceAll('{ward}', ward).replaceAll('{KNOWLEDGE_BASE}', KB);
    const v2 = await callGemini(v2sys, userPrompt(ward, item), V2_SCHEMA);
    out.push(`### v2 refined (${v2.model})\n\n\`\`\`json\n${pretty(v2.text)}\n\`\`\`\n`);

    let v3text = '';
    try {
      const res = await fetch('http://localhost:3000/api/sort', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ item, ward }),
      });
      v3text = JSON.stringify(await res.json(), null, 2);
    } catch (err: any) {
      v3text = `ERROR: is npm.cmd run dev running? ${err?.message || err}`;
    }
    out.push(`### v3 final (running app)\n\n\`\`\`json\n${v3text}\n\`\`\`\n`);
    console.log(`Done: ${item} (${ward})`);
  }
  writeFileSync('scripts/prompt_comparison_output.md', out.join('\n'), 'utf8');
  console.log('Saved scripts/prompt_comparison_output.md');
}

main();
