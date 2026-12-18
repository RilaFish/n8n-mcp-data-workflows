#!/usr/bin/env node
/**
 * Strict validation suite for RilaFish n8n Official Creator Hub templates.
 * Enforces official n8n Template 13868 sticky-note geometry, Overview format,
 * Title Case alphanumeric node naming, expression integrity, and security hygiene.
 * Zero third-party dependencies (Node 18+).
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SUBMISSIONS_DIR = path.resolve(__dirname, '..', 'n8n-creator-submissions');

const GRID = 16;
const GROUP_STICKY_GAP = 32;
const OVERVIEW_WIDTH = 480;
const OVERVIEW_MIN_GAP = 80;

const GENERIC_NAME_RE = /^(?:Code|HTTP Request|IF|Set|Switch|Merge|Wait|Slack|Gmail|Notion|Google Sheets)\s*\d+$/i;
const CLEAN_NAME_RE = /^[A-Za-z0-9 ]+$/;
const MINOR_WORDS = new Set(['to', 'by', 'in', 'for', 'of', 'on', 'or', 'at', 'and', 'from', 'via', 'with', 'a', 'an', 'the']);
const AI_CONNECTION_TYPES = new Set(['ai_languageModel', 'ai_tool', 'ai_memory', 'ai_outputParser']);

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

function isTitleCase(name) {
  const words = name.trim().split(/\s+/);
  for (let i = 0; i < words.length; i++) {
    const w = words[i];
    if (/^[0-9]/.test(w)) continue; // digits / tokens like 4o, 5, 14
    if (i > 0 && MINOR_WORDS.has(w)) continue;
    if (!/^[A-Z]/.test(w)) return false;
  }
  return true;
}

function estimateGroupTextHeight(content, stickyWidth) {
  const lines = (content || '').split('\n').filter((l) => l.trim().length > 0);
  const titleLine = lines[0] || '';
  const descText = lines.slice(1).join(' ');
  const charsPerLine = Math.max(1, Math.floor(stickyWidth / 9));
  let height = 24;
  height += Math.ceil(titleLine.length / charsPerLine) * 36;
  if (descText.trim()) {
    height += 12 + Math.ceil(descText.length / charsPerLine) * 22;
  }
  height += 20;
  return Math.max(80, height);
}

function rectsOverlap(a, b, gap = 0) {
  return !(
    a.x + a.w + gap <= b.x ||
    b.x + b.w + gap <= a.x ||
    a.y + a.h + gap <= b.y ||
    b.y + b.h + gap <= a.y
  );
}

function findExpressionRefs(obj, out = new Set()) {
  if (obj === null || obj === undefined) return out;
  if (typeof obj === 'string') {
    const re1 = /\$\(['"]([^'"]+)['"]\)/g;
    const re2 = /\$node\[['"]([^'"]+)['"]\]/g;
    let m;
    while ((m = re1.exec(obj)) !== null) out.add(m[1]);
    while ((m = re2.exec(obj)) !== null) out.add(m[1]);
    return out;
  }
  if (Array.isArray(obj)) {
    for (const item of obj) findExpressionRefs(item, out);
    return out;
  }
  if (typeof obj === 'object') {
    for (const v of Object.values(obj)) findExpressionRefs(v, out);
  }
  return out;
}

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
  let sawFunctionalBeforeSticky = false;

  for (const n of nodes) {
    if (!n.id || !n.name || !n.type || n.typeVersion === undefined || !Array.isArray(n.position) || n.position.length !== 2) {
      errors.push(`Invalid node schema: ${JSON.stringify(n).slice(0, 140)}`);
      continue;
    }
    if (idSet.has(n.id)) errors.push(`Duplicate node id: ${n.id}`);
    if (nameMap.has(n.name)) errors.push(`Duplicate node name: ${n.name}`);
    idSet.add(n.id);
    nameMap.set(n.name, n);

    if (n.position[0] % GRID !== 0 || n.position[1] % GRID !== 0) {
      errors.push(`Node "${n.name}" position [${n.position}] is not snapped to ${GRID}px grid`);
    }

    if (n.type === 'n8n-nodes-base.stickyNote') {
      if (functionalNodes.length > 0) sawFunctionalBeforeSticky = true;
      stickyNotes.push(n);
    } else {
      functionalNodes.push(n);

      // Template 13868 + Wave 4 strict node-naming checks
      if (GENERIC_NAME_RE.test(n.name)) {
        errors.push(`Generic auto-generated node name forbidden: "${n.name}"`);
      }
      if (!CLEAN_NAME_RE.test(n.name)) {
        errors.push(`Node name contains special characters (must match ^[A-Za-z0-9 ]+$): "${n.name}"`);
      }
      if (n.name.length >= 40) {
        errors.push(`Node name length ${n.name.length} >= 40 chars: "${n.name}"`);
      }
      if (!isTitleCase(n.name)) {
        errors.push(`Node name is not Title Case: "${n.name}"`);
      }
    }
  }

  if (sawFunctionalBeforeSticky) {
    errors.push('Sticky notes should appear before functional nodes in workflow.nodes (13868 render order)');
  }

  // 3. Node depth thresholds
  if (functionalNodes.length < 20) {
    errors.push(`Expected >= 20 functional nodes, got ${functionalNodes.length}`);
  }

  // 4. Connection integrity + AI sub-node & handle slot tracking
  const incomingAiPorts = new Map();
  const incomingMainFrom = new Map();
  const aiSubNodesByParent = new Map(); // parentName -> Set<subName>
  const parentBySubNode = new Map(); // subName -> parentName
  const maxInputIndex = new Map();
  const maxOutputIndex = new Map();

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
      if (portType === 'main') {
        maxOutputIndex.set(srcName, Math.max(maxOutputIndex.get(srcName) || 0, branches.length));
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
            const inIdx = (edge.index ?? 0) + 1;
            maxInputIndex.set(edge.node, Math.max(maxInputIndex.get(edge.node) || 0, inIdx));
          } else {
            if (!incomingAiPorts.has(edge.node)) incomingAiPorts.set(edge.node, new Set());
            incomingAiPorts.get(edge.node).add(portType);
            if (AI_CONNECTION_TYPES.has(portType)) {
              if (!aiSubNodesByParent.has(edge.node)) aiSubNodesByParent.set(edge.node, new Set());
              aiSubNodesByParent.get(edge.node).add(srcName);
              parentBySubNode.set(srcName, edge.node);
            }
          }
        }
      }
    }
  }

  // 5. Expression reference integrity ($('Node Name') / $node["Node Name"])
  let totalExprRefs = 0;
  for (const n of functionalNodes) {
    const refs = findExpressionRefs(n.parameters);
    totalExprRefs += refs.size;
    for (const refName of refs) {
      if (!nameMap.has(refName)) {
        errors.push(`Broken expression reference in "${n.name}": $('${refName}') does not exist`);
      }
    }
  }

  // Compute node bounding boxes (matching 13868 + conservative 100x100 floor for standard nodes)
  function getNodeBox(n) {
    const isSub = parentBySubNode.has(n.name);
    if (isSub) {
      return { x: n.position[0], y: n.position[1], w: 80, h: 80 };
    }
    const inSlots = maxInputIndex.get(n.name) || 1;
    const outSlots = maxOutputIndex.get(n.name) || 1;
    const maxHandles = Math.max(inSlots, outSlots, 1);
    const h = Math.max(100, 96 + Math.max(0, maxHandles - 2) * GRID * 2);
    if (aiSubNodesByParent.has(n.name)) {
      const subCount = aiSubNodesByParent.get(n.name).size;
      const portCount = Math.max(4, subCount);
      const calcWidth = 80 + GRID * ((portCount - 1) * 3);
      return { x: n.position[0], y: n.position[1], w: Math.max(256, calcWidth), h };
    }
    return { x: n.position[0], y: n.position[1], w: 100, h };
  }

  // 6. Functional node overlap check (clearance >= 32px between actual node boxes)
  for (let i = 0; i < functionalNodes.length; i++) {
    for (let j = i + 1; j < functionalNodes.length; j++) {
      const a = functionalNodes[i];
      const b = functionalNodes[j];
      const boxA = getNodeBox(a);
      const boxB = getNodeBox(b);
      if (rectsOverlap(boxA, boxB, 32)) {
        errors.push(
          `Overlapping functional nodes: "${a.name}" [${a.position}] vs "${b.name}" [${b.position}]`
        );
      }
    }
  }

  // 7. Template 13868 Sticky-Note Standards
  const overviewStickies = stickyNotes.filter((s) => s.parameters?.color === undefined);
  const groupStickies = stickyNotes.filter((s) => s.parameters?.color === 7);
  const otherColorStickies = stickyNotes.filter(
    (s) => s.parameters?.color !== undefined && s.parameters?.color !== 7
  );

  if (overviewStickies.length !== 1) {
    errors.push(`Expected exactly 1 Overview sticky note (color omitted), found ${overviewStickies.length}`);
  }
  if (otherColorStickies.length > 0) {
    errors.push(
      `Found ${otherColorStickies.length} sticky note(s) with non-13868 colors (expected omitted for Overview or 7 for groups)`
    );
  }

  const parentNodeCount = functionalNodes.filter((n) => !parentBySubNode.has(n.name)).length;
  const minGroups = Math.ceil(parentNodeCount / 3);
  if (groupStickies.length < minGroups) {
    errors.push(`Expected >= ${minGroups} color:7 group stickies (ceil(${parentNodeCount}/3)), got ${groupStickies.length}`);
  }

  for (const s of stickyNotes) {
    const w = s.parameters?.width;
    const h = s.parameters?.height;
    if (typeof w !== 'number' || typeof h !== 'number') {
      errors.push(`Sticky "${s.name}" missing numeric width/height`);
      continue;
    }
    if (w % GRID !== 0 || h % GRID !== 0) {
      errors.push(`Sticky "${s.name}" size ${w}x${h} is not snapped to ${GRID}px grid`);
    }
  }

  // Check Overview sticky geometry & required sections
  if (overviewStickies.length === 1) {
    const ov = overviewStickies[0];
    const ovContent = ov.parameters?.content || '';
    if (ov.parameters?.width !== OVERVIEW_WIDTH) {
      errors.push(`Overview sticky width must be ${OVERVIEW_WIDTH}, got ${ov.parameters?.width}`);
    }
    if (!/how it works/i.test(ovContent)) {
      errors.push('Overview sticky missing "How it works" section');
    }
    if (!/- \[ \] /.test(ovContent)) {
      errors.push('Overview sticky missing "- [ ] " setup checklist items');
    }
    const ovRight = ov.position[0] + ov.parameters.width;
    const minWorkflowX = Math.min(
      ...groupStickies.map((g) => g.position[0]),
      ...functionalNodes.map((n) => n.position[0])
    );
    if (minWorkflowX - ovRight < OVERVIEW_MIN_GAP) {
      errors.push(
        `Overview sticky right edge (${ovRight}) must be >= ${OVERVIEW_MIN_GAP}px left of workflow (${minWorkflowX}), gap=${minWorkflowX - ovRight}`
      );
    }
  }

  // Check ZERO overlap between ANY two sticky notes (with >= 32px gap between group stickies)
  const stickyRects = stickyNotes.map((s) => ({
    name: s.name,
    isOverview: s.parameters?.color === undefined,
    x: s.position[0],
    y: s.position[1],
    w: s.parameters?.width || 0,
    h: s.parameters?.height || 0,
  }));

  for (let i = 0; i < stickyRects.length; i++) {
    for (let j = i + 1; j < stickyRects.length; j++) {
      const a = stickyRects[i];
      const b = stickyRects[j];
      const requiredGap = a.isOverview || b.isOverview ? OVERVIEW_MIN_GAP : GROUP_STICKY_GAP;
      if (rectsOverlap(a, b, requiredGap)) {
        errors.push(
          `Sticky collision/insufficient gap (<${requiredGap}px): "${a.name}" [${a.x},${a.y},${a.w}x${a.h}] vs "${b.name}" [${b.x},${b.y},${b.w}x${b.h}]`
        );
      }
    }
  }

  // Check 100% functional node containment inside color:7 group stickies BELOW header text
  const nodeToGroup = new Map();
  for (const n of functionalNodes) {
    const nb = getNodeBox(n);
    const matches = [];
    for (const gs of groupStickies) {
      const gx = gs.position[0];
      const gy = gs.position[1];
      const gw = gs.parameters.width;
      const gh = gs.parameters.height;
      const textH = estimateGroupTextHeight(gs.parameters.content, gw);
      const insideBounds =
        nb.x >= gx &&
        nb.y >= gy &&
        nb.x + nb.w <= gx + gw &&
        nb.y + nb.h <= gy + gh;
      if (insideBounds) {
        matches.push({ gs, textH, gy });
      }
    }
    if (matches.length === 0) {
      errors.push(`Functional node "${n.name}" [${nb.x},${nb.y},${nb.w}x${nb.h}] is NOT fully inside any color:7 group sticky`);
    } else if (matches.length > 1) {
      errors.push(`Functional node "${n.name}" falls inside multiple group stickies`);
    } else {
      const { gs, textH, gy } = matches[0];
      nodeToGroup.set(n.name, gs.name);
      if (nb.y < gy + textH - GRID) {
        errors.push(
          `Functional node "${n.name}" (y=${nb.y}) overlaps header text of "${gs.name}" (text bottom=${gy + textH})`
        );
      }
    }
  }

  // Verify AI sub-nodes sit inside the same group sticky and below their AI parent
  for (const [subName, parentName] of parentBySubNode.entries()) {
    const subNode = nameMap.get(subName);
    const parentNode = nameMap.get(parentName);
    if (nodeToGroup.get(subName) !== nodeToGroup.get(parentName)) {
      errors.push(
        `AI sub-node "${subName}" (${nodeToGroup.get(subName)}) is not in the same group sticky as AI parent "${parentName}" (${nodeToGroup.get(parentName)})`
      );
    }
    if (subNode.position[1] <= parentNode.position[1]) {
      errors.push(
        `AI sub-node "${subName}" (y=${subNode.position[1]}) should sit below AI parent "${parentName}" (y=${parentNode.position[1]})`
      );
    }
  }

  // 8. Verify splitInBatches v3 port semantics (output 0 = done, output 1 = loop, plus loop-back edge)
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

  // 9. Verify LangChain chainLlm v1.4 has BOTH ai_languageModel and ai_outputParser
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

  // 10. Verify Switch v3.2 has 3 wired outputs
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

  // 11. Verify explicit error handling (continueErrorOutput on httpRequest)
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
      `PASS [${file}]: ${functionalNodes.length} functional nodes, 1 overview + ${groupStickies.length} color:7 groups, ${totalExprRefs} verified expr refs, 0 overlaps, 0 security hits`
    );
  }
}

if (!allPassed) {
  process.exit(1);
}
console.log('\nALL 3 N8N CREATOR HUB TEMPLATES PASSED 13868 GEOMETRY & NAMING VALIDATION.');
