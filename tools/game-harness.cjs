'use strict';
// Dependency-free semantic harness. Canvas stubs verify calls, not pixels/audio/device feel.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');
function makeCanvas() {
  const canvas = { width: 256, height: 224, style: {} };
  const pixels = (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  const methods = {
    canvas, getImageData: (x, y, w, h) => pixels(w, h), createImageData: pixels,
    createLinearGradient: () => ({ addColorStop() {} }),
    createRadialGradient: () => ({ addColorStop() {} }),
    measureText: text => ({ width: text.length * 6 }),
  };
  const ctx = new Proxy(methods, { get: (obj, key) => key in obj ? obj[key] : () => {} });
  canvas.getContext = () => ctx;
  canvas.addEventListener = () => {};
  return canvas;
}
function createGame(options = {}) {
  const store = new Map(Object.entries(options.storage || {})), listeners = {};
  let writes = 0;
  const localStorage = {
    getItem(key) { if (options.denyRead) throw Error('storage read denied'); return store.get(key) ?? null; },
    setItem(key, value) { if (options.denyWrite) throw Error('storage write denied'); writes++; store.set(key, String(value)); },
    removeItem(key) { store.delete(key); },
  };
  const document = {
    getElementById: () => makeCanvas(), createElement: () => makeCanvas(),
    documentElement: {}, fullscreenElement: null,
  };
  const sandbox = {
    console, document, localStorage, innerWidth: 768, innerHeight: 672,
    navigator: { getGamepads: () => [] }, performance: { now: () => 0 },
    requestAnimationFrame: () => 0, setInterval: () => 1, clearInterval() {},
    setTimeout: () => 1, clearTimeout() {},
    addEventListener(name, cb) { (listeners[name] ||= []).push(cb); }, devicePixelRatio: 1,
  };
  // DONT_CONTEXTIFY gives the context an ordinary global object. A contextified
  // sandbox routes every global lookup (Math, G, ...) through C++ interceptors,
  // which made stage art generation and ticks over 10x slower.
  const context = vm.createContext(vm.constants.DONT_CONTEXTIFY);
  Object.assign(context, sandbox);
  context.window = context;
  // A timeout starts a watchdog thread per call, which dominated per-tick cost;
  // only pay for it when a caller asks. Script loading below stays guarded.
  const run = (code, timeout) => vm.runInContext(code, context, timeout ? { timeout } : undefined);
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const scripts = [...html.matchAll(/<script src="([^"?]+)(?:\?[^"]*)?"/g)].map(m => m[1]);
  for (const script of scripts) vm.runInContext(fs.readFileSync(path.join(root, script), 'utf8'), context, { filename: script, timeout: 30000 });
  // Scripted route bots facetank fights, so route checks use the pre-retune combat tuning (authored damage, 80-tick
  // invulnerability) and prove reachability and clears, not difficulty. Their alternating left/right taps would also start
  // accidental double-tap dashes, so the botTuning run turns that off too. Rule checks keep the game's tuning (player.ts).
  if (options.botTuning) run('gigaDamageScale=1;gigaHurtInv=80;dashTapEnabled=false');
  return { context, run, store, options, listeners, get writes() { return writes; } };
}
module.exports = { createGame };
if (require.main === module) {
  const game = createGame();
  // The Vanguard Base (category hub) has no boss and boots through check-hub.cjs instead of startStage().
  for (const id of game.run("Object.keys(LEVEL_DATA).filter(id=>Array.isArray(LEVEL_DATA[id].chunks)&&LEVEL_DATA[id].campaign.category!=='hub')")) {
    game.run(`G.lives=2;startStage(${JSON.stringify(id)});for(let i=0;i<180;i++)tick();if(G.player.state!=='normal'||G.player.hp<=0)throw Error('unsafe start');drawPlay();`);
    console.log('PASS playable boot:', id);
  }
}
