'use strict';
// Rewrites index.html `js/<file>.js?v=<hash>` cache-bust tags with the first
// 12 hex digits of each emitted script's SHA-256. Run after `tsc`.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const root = path.join(__dirname, '..');
const htmlPath = path.join(root, 'index.html');
const html = fs.readFileSync(htmlPath, 'utf8');
const out = html.replace(/(src="(js\/[\w-]+\.js))\?v=[0-9a-f]+"/g, (m, pre, rel) => {
  const hash = crypto.createHash('sha256').update(fs.readFileSync(path.join(root, rel))).digest('hex').slice(0, 12);
  return `${pre}?v=${hash}"`;
});
if (out !== html) fs.writeFileSync(htmlPath, out);
