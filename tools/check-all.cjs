'use strict';
// Runs every tools/check-*.cjs plus the harness boot check in parallel worker processes.
// Usage: node tools/check-all.cjs [name-filter ...] [--jobs N]
const { spawn } = require('node:child_process');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const args = process.argv.slice(2), jobsAt = args.indexOf('--jobs');
const jobs = jobsAt >= 0 ? Math.max(1, Number(args.splice(jobsAt, 2)[1]) || 1) : Math.max(1, os.availableParallelism() - 1);
const filters = args;
const files = [...fs.readdirSync(__dirname).filter(f => /^check-.*\.cjs$/.test(f) && f !== 'check-all.cjs'), 'game-harness.cjs']
  .filter(f => !filters.length || filters.some(s => f.includes(s)));
const queue = [...files], failed = [], start = Date.now();
function next() {
  const file = queue.shift();
  if (!file) return null;
  return new Promise(resolve => {
    const t = Date.now(), out = [];
    const child = spawn(process.execPath, [path.join(__dirname, file)], { cwd: path.resolve(__dirname, '..') });
    child.stdout.on('data', d => out.push(d));
    child.stderr.on('data', d => out.push(d));
    child.on('close', code => {
      const secs = ((Date.now() - t) / 1000).toFixed(1);
      if (code === 0) console.log(`PASS ${file} (${secs}s)`);
      else { failed.push(file); console.log(`FAIL ${file} (${secs}s, exit ${code})\n${Buffer.concat(out).toString().trimEnd()}\n`); }
      resolve();
    });
  }).then(next);
}
Promise.all(Array.from({ length: Math.min(jobs, files.length) }, next)).then(() => {
  console.log(`${files.length - failed.length}/${files.length} passed in ${((Date.now() - start) / 1000).toFixed(1)}s with ${jobs} jobs`);
  if (failed.length) { console.log('Failed: ' + failed.join(', ')); process.exitCode = 1; }
});
