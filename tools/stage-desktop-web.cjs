'use strict';
// Stages the files the Tauri desktop build embeds: index.html plus every script
// it loads, copied into dist/desktop-web (git-ignored). Same file set as the
// itch.io zip, so the desktop exe never picks up assets/, docs/ or node_modules/.
// Usage: node tools/stage-desktop-web.cjs [--build]
//   --build  runs `npm run build` first so js/ matches src/
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');

const root = path.join(__dirname, '..');
const outDir = path.join(root, 'dist', 'desktop-web');

if (process.argv.includes('--build')) {
  const build = spawnSync('npm', ['run', 'build'], { cwd: root, stdio: 'inherit', shell: true });
  if (build.status !== 0) process.exit(build.status || 1);
}

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)].map((m) => m[1]);
const entries = [...new Set(['index.html', ...scripts])];

const missing = entries.filter((rel) => !fs.existsSync(path.join(root, rel)));
if (missing.length) {
  console.error(`Missing files referenced by index.html:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}

fs.rmSync(outDir, { recursive: true, force: true });
let bytes = 0;
for (const rel of entries) {
  const dest = path.join(outDir, rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.copyFileSync(path.join(root, rel), dest);
  bytes += fs.statSync(dest).size;
}
console.log(`Staged ${entries.length} files (${(bytes / 1024).toFixed(0)} KB) in ${path.relative(root, outDir)}`);
