import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const rootDir = path.resolve(__dirname, '..');
const statusPath = path.join(rootDir, 'docs', 'STATUS.md');

if (!fs.existsSync(statusPath)) {
  console.error(`ERROR: Status file not found at ${statusPath}`);
  process.exit(1);
}

const content = fs.readFileSync(statusPath, 'utf8');
const lines = content.split('\n');

let checkedCount = 0;
let missingFiles = 0;

for (const line of lines) {
  // Matches markdown table row: | ID | Claim | Status | Evidence file | Checked |
  if (!line.startsWith('|')) continue;
  const parts = line.split('|').map((p) => p.trim());
  if (parts.length < 6) continue;

  const id = parts[1];
  const claim = parts[2];
  const status = parts[3];
  const evidenceFile = parts[4];

  if (id === 'ID' || id.startsWith('---')) continue;

  const cleanStatus = status.replace(/\*/g, '').trim().toUpperCase();
  if (cleanStatus === 'VERIFIED') {
    checkedCount++;
    // Extract file path from potential markdown link or raw text
    const cleanPathMatch = evidenceFile.match(/\[(.*?)\]\((.*?)\)/) || [null, null, evidenceFile];
    const rawFile = (cleanPathMatch[2] || cleanPathMatch[1] || evidenceFile).trim().replace(/[`*]/g, '');

    const resolvedFile = path.resolve(rootDir, rawFile);
    if (!fs.existsSync(resolvedFile)) {
      console.error(`FAIL: Claim [${id}] "${claim}" is marked VERIFIED, but evidence file does not exist: ${rawFile}`);
      missingFiles++;
    } else {
      console.log(`OK: Claim [${id}] verified against ${rawFile}`);
    }
  }
}

console.log(`\nVerification Summary: ${checkedCount} VERIFIED claims checked, ${missingFiles} missing files.`);

if (missingFiles > 0) {
  console.error(`Status check FAILED: ${missingFiles} missing evidence files.`);
  process.exit(1);
} else {
  console.log(`Status check PASSED cleanly.`);
  process.exit(0);
}
