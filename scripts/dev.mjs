#!/usr/bin/env node
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const mode = process.argv[2] || 'start'; // 'start' | 'web'

const apiProc = spawn(process.execPath, ['backend/src/index.ts'], {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env },
});

const expoArgs = mode === 'web' ? ['expo', 'start', '--web'] : ['expo', 'start'];
const expoProc = spawn('npx', expoArgs, {
  cwd: rootDir,
  stdio: 'inherit',
  env: { ...process.env },
});

function shutdown(signal) {
  if (!apiProc.killed) apiProc.kill(signal);
  if (!expoProc.killed) expoProc.kill(signal);
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

apiProc.on('exit', (code) => {
  if (code && code !== 0) {
    console.error(`[dev] API exited with code ${code}`);
  }
});

expoProc.on('exit', (code) => {
  if (!apiProc.killed) apiProc.kill('SIGTERM');
  process.exit(code ?? 0);
});
