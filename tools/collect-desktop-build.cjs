'use strict';
// Copies the Tauri release outputs (standalone exe + NSIS installer) into
// dist/desktop/ (git-ignored). Run after `tauri build`; `npm run desktop:build`
// does this automatically.
// A fresh copy takes the destination folder's ACL. That matters when the
// repository root carries an inheritable Low integrity label (set by some
// sandboxes): files built under src-tauri/target inherit it, and Windows then
// runs the exe at Low integrity, where WebView2 cannot create its profile in
// %LOCALAPPDATA% and the app panics with "Access denied (os error 5)".
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const release = path.join(root, 'src-tauri', 'target', 'release');
const outDir = path.join(root, 'dist', 'desktop');

const exe = path.join(release, 'giga-y.exe');
if (!fs.existsSync(exe)) {
  console.error(`Missing ${path.relative(root, exe)}; run \`npx tauri build\` first.`);
  process.exit(1);
}
const nsisDir = path.join(release, 'bundle', 'nsis');
const installers = fs.existsSync(nsisDir) ? fs.readdirSync(nsisDir).filter((f) => f.endsWith('-setup.exe')) : [];

fs.rmSync(outDir, { recursive: true, force: true });
fs.mkdirSync(outDir, { recursive: true });
for (const src of [exe, ...installers.map((f) => path.join(nsisDir, f))]) {
  const dest = path.join(outDir, path.basename(src));
  fs.copyFileSync(src, dest);
  console.log(`${path.relative(root, dest)} (${(fs.statSync(dest).size / 1048576).toFixed(1)} MB)`);
}
