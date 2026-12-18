#!/usr/bin/env node
/**
 * Strict validation suite for RilaFish n8n Official Creator Hub templates.
 * Zero third-party dependencies (Node 18+).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SUBMISSIONS_DIR = path.resolve(__dirname, '..', 'n8n-creator-submissions');

const GENERIC_NAME_RE = /^(?:Code|HTTP Request|IF|Set|Switch|Merge|Wait|Slack|Gmail|Notion|Google Sheets)\s*\d+$/i;
const FORBIDDEN_SECRET_PATTERNS = [
  /apify[_]api_[a-zA-Z0-9]+/i,
  /\b(?:ghp|gho|ghu|ghs)_[a-zA-Z0-9]{10,}/,
  /\bsk-[a-zA-Z0-9]{16,}/,
  /\bxox[baprs]-[a-zA-Z0-9-]+/,
  /hooks\.slack\.com\/services\//i,
  /\b[a-z0-9._%+-]+@proton\.me\b/i,
  /[A-Z]:[\\/]+Users[\\/]+/i,
  /\/Users\/[a-zA-Z0-9._-]+\//,
  /rilafish\/ats-hiring-intent/i,
];

const files = fs
  .readdirSync(SUBMISSIONS_DIR)
  .filter((f) => f.endsWith('.json'))
  .sort();

if (files.length !== 3) {
  console.error(`FAIL: Expected 3 JSON templates in ${SUBMISSIONS_DIR}, found ${files.length}`);
  process.exit(1);
}

let allPassed = true;

for (const file of files) {
  const fullPath = path.join(SUBMISSIONS_DIR, file);
  const raw = fs.readFileSync(fullPath, 'utf8');
  const errors = [];

  // 1. Secret / private URL hygiene check
  for (const re of FORBIDDEN_SECRET_PATTERNS) {
    const match = raw.match(re);
    if (match) {
      errors.push(`Forbidden pattern matched: ${re} -> "${match[0]}"`);
    }
  }

  let wf;
  try {
    wf = JSON.parse(raw);
  } catch (err) {
    console.error(`FAIL [${file}]: Invalid JSON: ${err.message}`);
    allPassed = false;
    continue;
  }

  // 2. pinData ban
  if (wf.pinData && Object.keys(wf.pinData).length > 0) {
    errors.push('Workflow must not include pinData');
  }

  const nodes = Array.isArray(wf.nodes) ? wf.nodes : [];
  const connections = wf.connections && typeof wf.connections === 'object' ? wf.connections : {};

  const functionalNodes = [];
  const stickyNotes = [];
  const idSet = new Set();
  const nameMap = new Map();

  for (const n of nodes) {
    if (!n.id || !n.name || !n.type || n.typeVersion === undefined || !Array.isArray(n.position) || n.position.length !== 2) {
      errors.push(`Invalid node schema: ${JSON.stringify(n).slice(0, 140)}`);
      continue;
    }
    if (idSet.has(n.id)) errors.push(`Duplicate node id: ${n.id}`);
    if (nameMap.has(n.name)) errors.push(`Duplicate node name: ${n.name}`);
    idSet.add(n.id);
    nameMap.set(n.name, n);

    if (GENERIC_NAME_RE.test(n.name)) {
      errors.push(`Generic auto-generated node name forbidden: "${n.name}"`);
    }

    if (n.type === 'n8n-nodes-base.stickyNote') {
      stickyNotes.push(n);
    } else {
      functionalNodes.push(n);
    }
  }

  // 3. Node depth thresholds
  if (functionalNodes.length < 20) {
    errors.push(`Expected >= 20 functional nodes, got ${functionalNodes.length}`);
  }
  if (stickyNotes.length < 5) {
    errors.push(`Expected >= 5 stickyNote nodes, got ${stickyNotes.length}`);
  }

  // 4. Bounding-box overlap check across all functional nodes (180x120 minimum clearance)
  for (let i = 0; i < functionalNodes.length; i++) {
    for (let j = i + 1; j < functionalNodes.length; j++) {
      const a = functionalNodes[i];
      const b = functionalNodes[j];
      const dx = Math.abs(a.position[0] - b.position[0]);
      const dy = Math.abs(a.position[1] - b.position[1]);
      if (dx < 180 && dy < 120) {
        errors.push(
          `Overlapping functional nodes: "${a.name}" [${a.position}] vs "${b.name}" [${b.position}] (dx=${dx}, dy=${dy})`
        );
      }
    }
  }

  // 5. Connection integrity + incoming AI port tracking
  const incomingAiPorts = new Map(); // targetName -> Set<portType>
  const incomingMainFrom = new Map(); // targetName -> Set<sourceName>

  for (const [srcName, portMap] of Object.entries(connections)) {
    if (!nameMap.has(srcName)) {
      errors.push(`Dangling connection source: "${srcName}"`);
      continue;
    }
    for (const [portType, branches] of Object.entries(portMap || {})) {
      if (!Array.isArray(branches)) {
        errors.push(`Invalid branches array on "${srcName}".${portType}`);
        continue;
      }
      for (const branch of branches) {
        if (!Array.isArray(branch)) continue;
        for (const edge of branch) {
          if (!edge || !nameMap.has(edge.node)) {
            errors.push(`Dangling connection target from "${srcName}".${portType} -> "${edge?.node}"`);
            continue;
          }
          if (portType === 'main') {
            if (!incomingMainFrom.has(edge.node)) incomingMainFrom.set(edge.node, new Set());
            incomingMainFrom.get(edge.node).add(srcName);
          } else {
            if (!incomingAiPorts.has(edge.node)) incomingAiPorts.set(edge.node, new Set());
            incomingAiPorts.get(edge.node).add(portType);
          }
        }
      }
    }
  }

  // 6. Verify splitInBatches v3 port semantics (output 0 = done, output 1 = loop, plus loop-back edge)
  const batchNodes = functionalNodes.filter((n) => n.type === 'n8n-nodes-base.splitInBatches');
  if (batchNodes.length === 0) {
    errors.push('Expected at least one splitInBatches v3 node');
  }
  for (const bn of batchNodes) {
    if (bn.typeVersion !== 3) {
      errors.push(`splitInBatches "${bn.name}" must use typeVersion 3 (got ${bn.typeVersion})`);
    }
    const mainOuts = connections[bn.name]?.main || [];
    if (!mainOuts[0] || mainOuts[0].length === 0) {
      errors.push(`splitInBatches "${bn.name}" missing output 0 (done) connection`);
    }
    if (!mainOuts[1] || mainOuts[1].length === 0) {
      errors.push(`splitInBatches "${bn.name}" missing output 1 (loop) connection`);
    }
    const loopFeeders = incomingMainFrom.get(bn.name) || new Set();
    if (loopFeeders.size < 2) {
      errors.push(`splitInBatches "${bn.name}" needs both initial input and loop-back edge (found ${loopFeeders.size} incoming sources)`);
    }
  }

  // 7. Verify LangChain chainLlm v1.4 has BOTH ai_languageModel and ai_outputParser
  const llmNodes = functionalNodes.filter((n) => n.type === '@n8n/n8n-nodes-langchain.chainLlm');
  if (llmNodes.length === 0) {
    errors.push('Expected at least one @n8n/n8n-nodes-langchain.chainLlm node');
  }
  for (const ln of llmNodes) {
    if (!ln.parameters?.hasOutputParser) {
      errors.push(`chainLlm "${ln.name}" must set hasOutputParser: true`);
    }
    const ports = incomingAiPorts.get(ln.name) || new Set();
    if (!ports.has('ai_languageModel')) {
      errors.push(`chainLlm "${ln.name}" missing incoming ai_languageModel connection`);
    }
    if (!ports.has('ai_outputParser')) {
      errors.push(`chainLlm "${ln.name}" missing incoming ai_outputParser connection`);
    }
  }

  // 8. Verify Switch v3.2 has 3 wired outputs
  const switchNodes = functionalNodes.filter((n) => n.type === 'n8n-nodes-base.switch');
  if (switchNodes.length === 0) {
    errors.push('Expected at least one 3-way switch v3.2 node');
  }
  for (const sn of switchNodes) {
    if (sn.typeVersion !== 3.2) {
      errors.push(`Switch "${sn.name}" must use typeVersion 3.2 (got ${sn.typeVersion})`);
    }
    const mainOuts = connections[sn.name]?.main || [];
    const wiredCount = mainOuts.filter((b) => Array.isArray(b) && b.length > 0).length;
    if (wiredCount < 3) {
      errors.push(`Switch "${sn.name}" must wire at least 3 outputs (wired=${wiredCount})`);
    }
  }

  // 9. Verify explicit error handling (continueErrorOutput on httpRequest)
  const httpWithErrorBranch = functionalNodes.filter(
    (n) => n.type === 'n8n-nodes-base.httpRequest' && n.onError === 'continueErrorOutput'
  );
  if (httpWithErrorBranch.length === 0) {
    errors.push('Expected at least one httpRequest node with onError: "continueErrorOutput"');
  } else {
    for (const hn of httpWithErrorBranch) {
      const mainOuts = connections[hn.name]?.main || [];
      if (!mainOuts[1] || mainOuts[1].length === 0) {
        errors.push(`httpRequest "${hn.name}" has continueErrorOutput but output 1 (error branch) is unwired`);
      }
    }
  }

  if (errors.length > 0) {
    allPassed = false;
    console.error(`FAIL [${file}]:`);
    for (const e of errors) console.error(`  - ${e}`);
  } else {
    console.log(
      `PASS [${file}]: ${functionalNodes.length} functional nodes, ${stickyNotes.length} sticky notes, ${Object.keys(connections).length} connected nodes, 0 overlaps, 0 security hits`
    );
  }
}

if (!allPassed) {
  process.exit(1);
}
console.log('\nALL 3 N8N CREATOR HUB TEMPLATES PASSED STRICT VALIDATION.');
