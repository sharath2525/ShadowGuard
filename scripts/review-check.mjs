import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { spawnSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const mode = process.argv[2];
const evidencePrefix = process.argv[3] === 'ui-repair' ? 'ui-repair' : 'review';
const checks = {
  'web-types': ['web', 'node_modules/typescript/bin/tsc', '--noEmit'],
  'worker-types': ['worker', 'node_modules/typescript/bin/tsc', '--noEmit'],
  build: ['web', 'node_modules/next/dist/bin/next', 'build'],
  status: ['.', 'scripts/verify-status.mjs'],
};
let baseBlockNumber = null;
const networkFile = path.join(root, 'evidence/review-network.json');
if (fs.existsSync(networkFile)) baseBlockNumber = JSON.parse(fs.readFileSync(networkFile, 'utf8')).baseBlockNumber;
let rawOutput;
let exitCode;
let command;
if (mode === 'network') {
  command = 'node scripts/review-check.mjs network: eth_blockNumber via public Base RPC';
  try {
    const response = await fetch('https://mainnet.base.org', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'eth_blockNumber', params: [] }), signal: AbortSignal.timeout(12000) });
    const body = await response.text();
    rawOutput = { httpStatus: response.status, body };
    const rpc = JSON.parse(body);
    if (!response.ok || rpc.error || !/^0x[0-9a-f]+$/i.test(rpc.result)) throw new Error('Base block read failed');
    baseBlockNumber = Number(BigInt(rpc.result));
    exitCode = 0;
  } catch (error) {
    rawOutput = { response: rawOutput ?? null, error: String(error), cause: error.cause ? String(error.cause) : null };
    exitCode = 1;
  }
} else {
  if (!Object.hasOwn(checks, mode)) throw new Error('Unknown review check');
  const [dir, script, ...args] = checks[mode];
  command = `node ${script} ${args.join(' ')} (cwd: ${dir})`;
  const result = spawnSync(process.execPath, [script, ...args], { cwd: path.join(root, dir), encoding: 'utf8', env: { ...process.env, NEXT_TELEMETRY_DISABLED: '1' }, maxBuffer: 10 * 1024 * 1024 });
  exitCode = result.status ?? 1;
  rawOutput = { stdout: result.stdout, stderr: result.stderr, error: result.error ? String(result.error) : null };
}
const evidence = { command, timestamp: new Date().toISOString(), baseBlockNumber, blockStatus: baseBlockNumber === null ? 'UNVERIFIED: no Base block obtained' : 'read-only RPC observation; local checks do not verify chain state', status: exitCode === 0 ? 'PASSED' : 'FAILED', exitCode, rawOutput };
fs.writeFileSync(path.join(root, `evidence/${evidencePrefix}-${mode}.json`), JSON.stringify(evidence, null, 2) + '\n');
console.log(JSON.stringify(evidence, null, 2));
process.exitCode = exitCode;
