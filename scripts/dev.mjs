// Runs the `dev` script of every workspace that has one (web, api…) side by side,
// with prefixed output. Plain Node, so no extra dependency is needed.
// Ctrl+C stops them all; if one exits, the others are stopped too.
import { spawn } from 'node:child_process';
import { readdirSync, readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('..', import.meta.url).pathname.replace(/^\/(\w:)/, '$1');
const { workspaces } = JSON.parse(readFileSync(join(root, 'package.json'), 'utf8'));

const packages = workspaces
  .flatMap((pattern) => {
    const dir = join(root, pattern.replace(/\/\*$/, ''));
    return existsSync(dir) ? readdirSync(dir).map((name) => join(dir, name)) : [];
  })
  .filter((dir) => existsSync(join(dir, 'package.json')))
  .map((dir) => JSON.parse(readFileSync(join(dir, 'package.json'), 'utf8')))
  .filter((pkg) => pkg.scripts?.dev);

if (packages.length === 0) {
  console.error('No workspace has a "dev" script.');
  process.exit(1);
}

const colors = [35, 36, 33, 32];
const children = packages.map((pkg, index) => {
  const label = `\x1b[${colors[index % colors.length]}m[${pkg.name.replace('@wildbloom/', '')}]\x1b[0m`;
  // One command string: Windows needs a shell to run npm, and Node warns about
  // passing an argument list through a shell. Package names are ours, so nothing to escape.
  const child = spawn(`npm run dev -w ${pkg.name}`, {
    cwd: root,
    shell: true,
    env: { ...process.env, FORCE_COLOR: '1' },
  });
  const forward = (stream, target) =>
    stream.on('data', (chunk) => {
      for (const line of chunk.toString().split(/\r?\n/))
        if (line) target.write(`${label} ${line}\n`);
    });
  forward(child.stdout, process.stdout);
  forward(child.stderr, process.stderr);
  child.on('exit', (code) => {
    console.log(`${label} exited with code ${code}`);
    stopAll(code ?? 0);
  });
  return child;
});

let stopping = false;
function stopAll(code) {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode !== null) continue;
    // On Windows the child is a shell; killing it would leave the dev server running.
    if (process.platform === 'win32') spawn('taskkill', ['/pid', String(child.pid), '/T', '/F']);
    else child.kill();
  }
  process.exitCode = code;
}

process.on('SIGINT', () => stopAll(0));
process.on('SIGTERM', () => stopAll(0));
