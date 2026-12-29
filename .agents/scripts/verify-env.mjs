#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const errors = [];
const warnings = [];
const ok = [];

function check(label, condition, detail = '') {
  if (condition) {
    ok.push(detail ? `${label}: ${detail}` : label);
  } else {
    errors.push(detail ? `${label}: ${detail}` : label);
  }
}

function readText(relPath) {
  return fs.readFileSync(path.join(root, relPath), 'utf8');
}

// 1. Required root files & JSON validity
const requiredFiles = [
  'GEMINI.md',
  'AGENTS.md',
  '.gitignore',
  '.editorconfig',
  '.prettierrc.json',
  '.coderabbit.yaml',
  '.github/workflows/ci.yml',
  '.agents/mcp_config.json',
  '.agents/workflows/controlled-execution-loop.md',
  '.planning/PROJECT.md',
  '.planning/REQUIREMENTS.md',
  '.planning/ROADMAP.md',
  '.planning/STATE.md',
  '.planning/config.json',
  '.planning/research/WEBSITE-INVENTORY.md',
  '.planning/research/DESIGN-SYSTEM.md',
  '.planning/research/CONTENT-SYNC.md',
  '.planning/research/ARCHITECTURE.md',
  '.planning/research/DECISIONS.md',
  '.planning/research/QUALITY-GATES.md',
];

for (const file of requiredFiles) {
  check(`file:${file}`, fs.existsSync(path.join(root, file)), 'missing');
}

const jsonFiles = [
  '.prettierrc.json',
  '.agents/mcp_config.json',
  '.planning/config.json',
  'skills-lock.json',
];
for (const file of jsonFiles) {
  const full = path.join(root, file);
  if (!fs.existsSync(full)) {
    warnings.push(`json-optional:${file} not found`);
    continue;
  }
  try {
    JSON.parse(fs.readFileSync(full, 'utf8'));
    ok.push(`json-valid:${file}`);
  } catch (err) {
    errors.push(`json-invalid:${file}: ${err.message}`);
  }
}

// 2. Custom Avhishek skills + frontmatter verification
const customSkills = [
  'avhishek-mobile-design',
  'react-native-architecture',
  'mobile-ux-review',
  'website-content-sync',
  'financial-calculator-validation',
  'mobile-performance-audit',
  'android-release-readiness',
  'accessibility-review',
  'mobile-security-review',
  'visual-quality-audit',
  'controlled-execution-loop',
];

const expoSkills = [
  'eas-app-stores',
  'eas-simulator',
  'eas-update',
  'eas-workflows',
  'expo-animation',
  'expo-data-fetching',
  'expo-design-system',
  'expo-dev-client',
  'expo-examples',
  'expo-module',
  'expo-native-ui',
  'expo-overview',
  'expo-project-structure',
  'expo-router',
  'expo-ui',
  'expo-upgrade',
];

function validateSkill(name) {
  const rel = path.join('.agents', 'skills', name, 'SKILL.md');
  const full = path.join(root, rel);
  if (!fs.existsSync(full)) {
    errors.push(`skill-missing:${name}`);
    return;
  }
  const content = fs.readFileSync(full, 'utf8');
  const fmMatch = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) {
    errors.push(`skill-frontmatter-missing:${name}`);
    return;
  }
  const fm = fmMatch[1];
  const hasName = new RegExp(`^name:\\s*${name}\\s*$`, 'm').test(fm);
  const hasDesc = /^description:\s*\S+/m.test(fm);
  const bodyLen = content.slice(fmMatch[0].length).trim().length;
  check(`skill:${name}`, hasName && hasDesc && bodyLen >= 200, `name=${hasName} desc=${hasDesc} body=${bodyLen}B`);
}

for (const name of [...customSkills, ...expoSkills]) {
  validateSkill(name);
}

// 3. GSD Core presence check
const gsdVersionPath = path.join(root, '.agents', 'gsd-core', 'VERSION');
check(
  'gsd-core',
  fs.existsSync(gsdVersionPath) && fs.existsSync(path.join(root, '.agents', 'gsd-core', 'bin', 'gsd-tools.cjs')),
  fs.existsSync(gsdVersionPath) ? `v${fs.readFileSync(gsdVersionPath, 'utf8').trim()}` : 'missing',
);

const gsdSkillDirs = fs
  .readdirSync(path.join(root, '.agents', 'skills'), { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name.startsWith('gsd-'));
check('gsd-skills', gsdSkillDirs.length > 0, `${gsdSkillDirs.length} installed`);

// 4. Context7 MCP entry check
const mcpCfg = JSON.parse(readText('.agents/mcp_config.json'));
check(
  'mcp:context7',
  Boolean(mcpCfg?.mcpServers?.context7?.url || mcpCfg?.mcpServers?.context7?.serverUrl),
  mcpCfg?.mcpServers?.context7?.url || mcpCfg?.mcpServers?.context7?.serverUrl || 'missing',
);
check('mcp:gsd', Boolean(mcpCfg?.mcpServers?.gsd?.command), 'configured');

// 5. Simple secret pattern scan across authored config/doc files (skip gsd-core internals)
const secretPatterns = [
  /AKIA[0-9A-Z]{16}/,
  /ghp_[A-Za-z0-9]{36}/,
  /github_pat_[A-Za-z0-9_]{40,}/,
  /sk-[A-Za-z0-9]{20,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /ctx7sk-[A-Za-z0-9_-]{16,}/,
];

let secretHits = 0;
function scanDir(dir) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    const rel = path.relative(root, full);
    if (
      rel === '.git' ||
      rel.startsWith('node_modules') ||
      rel.startsWith('.agents/gsd-core') ||
      rel.startsWith('.agents/agents') ||
      rel.startsWith('.agents/skills/gsd-') ||
      rel.startsWith('.agents/.gsd-staging')
    ) {
      continue;
    }
    if (entry.isDirectory()) {
      scanDir(full);
    } else if (/\.(md|json|ya?ml|mjs|js|ts|tsx|gitignore|editorconfig)$/i.test(entry.name)) {
      const text = fs.readFileSync(full, 'utf8');
      for (const pat of secretPatterns) {
        if (pat.test(text)) {
          secretHits += 1;
          errors.push(`secret-pattern:${rel} matched ${pat}`);
        }
      }
    }
  }
}
scanDir(root);
if (secretHits === 0) {
  ok.push('secret-scan:clean');
}

// 6. Enforce GEMINI.md size limit (24 KB cap)
const geminiBytes = Buffer.byteLength(readText('GEMINI.md'), 'utf8');
check('rules-size:GEMINI.md', geminiBytes < 24000, `${geminiBytes}B / 24000B`);

console.log(`PASS (${ok.length}) | WARN (${warnings.length}) | FAIL (${errors.length})`);
if (warnings.length) console.log('Warnings:\n' + warnings.map((w) => `  - ${w}`).join('\n'));
if (errors.length) {
  console.error('Errors:\n' + errors.map((e) => `  - ${e}`).join('\n'));
  process.exit(1);
}
