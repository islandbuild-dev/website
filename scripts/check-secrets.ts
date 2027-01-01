// Local defense-in-depth heuristic. Does not print matched credential values.
import { readdir } from 'node:fs/promises';
import { join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../', import.meta.url));
const patterns: [label: string, pattern: RegExp][] = [
  ['private key', /-----BEGIN (?:[A-Z]+ )?PRIVATE KEY-----/],
  ['GitHub token', /\b(?:gh[pousr]_[A-Za-z0-9]{30,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['AWS access key', /\b(?:AKIA|ASIA)[A-Z0-9]{16}\b/],
  ['OpenAI/Stripe key', /\b(?:sk-(?:proj-|svcacct-)?[A-Za-z0-9_-]{24,}|[rs]k_live_[A-Za-z0-9]{16,})\b/],
  ['Slack token', /\bxox[baprs]-[A-Za-z0-9-]{14,}\b/],
  ['Google API key', /\bAIza[0-9A-Za-z_-]{35}\b/],
  ['JWT', /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
  ['credential URL', /\b(?:https?|postgres(?:ql)?|mysql|mongodb(?:\+srv)?|redis):\/\/[^\s/'":]+:[^\s/'"@]+@/i],
  ['credential assignment', /\b(?:password|passwd|api[_-]?key|client[_-]?secret|access[_-]?token|secret[_-]?key|auth[_-]?token)\s*[:=]\s*["'][^"'\n]{8,}["']/i],
];
const findings: string[] = [];
let fileCount = 0;
async function scan(dir: string) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, entry.name), rel = relative(root, path);
    if (['.git', 'node_modules', 'coverage', '.DS_Store'].includes(entry.name)) continue;
    if (/^\.env(?:\.|$)|\.(?:pem|key|p12|pfx|kdbx)$|^credentials.*\.json$|^secrets$/i.test(entry.name) && entry.name !== '.env.example') {
      findings.push(rel + ': sensitive filename');
    }
    if (entry.isDirectory()) { await scan(path); continue; }
    if (!entry.isFile()) { findings.push(rel + ': unexpected nonregular entry'); continue; }
    if (rel === 'scripts/check-secrets.ts') continue; // pattern definitions, not app data
    fileCount++;
    const bytes = Buffer.from(await Bun.file(path).arrayBuffer());
    const shareImage = /^(public|dist\/client)\/share-(en|es)\.png$/.test(rel) &&
      bytes.subarray(0, 8).toString('hex') === '89504e470d0a1a0a';
    const portrait = /^(public|dist\/client)\/bryan-astacio\.webp$/.test(rel) &&
      bytes.toString('ascii', 0, 4) === 'RIFF' && bytes.toString('ascii', 8, 12) === 'WEBP';
    if (bytes.includes(0) && !shareImage && !portrait) { findings.push(rel + ': unexpected binary file'); continue; }
    const content = bytes.toString('utf8');
    for (const [label, regex] of patterns) if (regex.test(content)) findings.push(rel + ': ' + label);
  }
}
await scan(root);
if (findings.length) {
  console.error(findings.join('\n'));
  process.exitCode = 1;
} else console.log('Secret-pattern scan passed on ' + fileCount + ' source/output files; no matching credentials or sensitive filenames.');
