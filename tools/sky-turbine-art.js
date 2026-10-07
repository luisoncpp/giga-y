'use strict';
// Review-only importer. Runs inside the inspector's isolated game iframe.
// Uses the real ThemeTerrain, loadLevel and drawWorld contracts; never ships in index.html.
async function installSkyTurbinePreview() {
  const root = 'assets/sky-turbine-v2/';
  const read = async name => {
    const image = new Image(); image.src = root + name;
    await image.decode();
    const c = makeCanvas(image.width, image.height), g = c.getContext('2d');
    g.imageSmoothingEnabled = false; g.drawImage(image, 0, 0);
    return { c, pixels: g.getImageData(0, 0, c.width, c.height).data };
  };
  const atlas = await read('atlas.png'), girder = await read('girder.png');
  const color = (asset, x, y) => {
    const i = (y * asset.c.width + x) * 4, d = asset.pixels;
    return d[i+3] ? '#' + [d[i], d[i+1], d[i+2]].map(v => v.toString(16).padStart(2, '0')).join('') : null;
  };
  const terrain = {
    wall: (x, y) => color(atlas, x % 32, y % 32) || '#183c4e',
    top: (x, y, ly) => ly < 6 ? color(atlas, 64 + x % 32, 2+ly) : null,
    alt: (x, y, lx, ly) => color(girder, x % 32, ly),
    openAlt: true,
  };
  const module = (g, col, row, x, y, scale = 1) => g.drawImage(atlas.c, col*32, row*32, 32, 32, x, y, 32*scale, 32*scale);
  // Palette remap background props once; keep opaque pixels and hard shade steps.
  const distant = makeCanvas(128, 128), dg = distant.getContext('2d');
  dg.drawImage(atlas.c, 0, 0);
  const img = dg.getImageData(0, 0, 128, 128);
  for (let i = 0; i < img.data.length; i += 4) {
    img.data[i] = Math.round(img.data[i] * .47 + 25);
    img.data[i+1] = Math.round(img.data[i+1] * .47 + 40);
    img.data[i+2] = Math.round(img.data[i+2] * .47 + 53);
  }
  dg.putImageData(img, 0, 0);
  THEMES.wind = {
    terrain, sky: ['#18394f','#24495f','#345f73','#4a7889','#668f9b'],
    spike: ['#8cabb6','#edf1dd','#182d3b'],
    far: (p, w) => {
      for (let x = -32; x < w; x += 128) {
        p.g.drawImage(distant, 64, 96, 32, 32, x+64, 98, 64, 64);
        p.g.drawImage(distant, 0, 96, 32, 32, x, 152, 64, 64);
      }
    },
    mid: (p, w) => {
      for (let x = -64; x < w; x += 192) {
        p.g.drawImage(distant, 96, 64, 32, 32, x, 128, 64, 64);
        p.g.drawImage(distant, 32, 96, 32, 32, x+52, 168, 64, 64);
      }
    },
  };
  const rows = await (await fetch(root + 'preview-map.json')).json();
  LEVEL_DATA.wind = { ...LEVEL_DATA.wind, chunks: Array.from({ length: 20 }, (_, i) => rows.map(row => row.slice(i*16, i*16+16))) };
  G.progress = defaultProgress(); G.progress.intro = true; G.lives = 3;
  startStage('wind');
  const L = G.level, rear = makeCanvas(L.w*16, L.h*16), rg = rear.getContext('2d');
  for (const [tx,ty,tw,th] of [[44,0,44,42],[140,0,36,42],[194,19,2,12]]) {
    rg.save(); rg.beginPath(); rg.rect(tx*16,ty*16,tw*16,th*16); rg.clip();
    for (let y=ty*16;y<(ty+th)*16;y+=32) for (let x=tx*16;x<(tx+tw)*16;x+=32) module(rg, (Math.floor(x/32)+Math.floor(y/32))%2, 2, x,y);
    for (let x=tx*16+64;x<(tx+tw)*16;x+=192) {
      module(rg,2,1,x,ty*16+96,2); module(rg,2,2,x,ty*16+288,2);
      for(let y=ty*16;y<(ty+th)*16;y+=32) module(rg,1,1,x-48,y);
    }
    rg.restore();
  }
  const lg = L.canvas.getContext('2d');
  lg.save(); lg.globalCompositeOperation = 'destination-over'; lg.drawImage(rear,0,0); lg.restore();
  // Rear mooring props: no bright walkable edge or collision claims.
  module(lg,3,3,204*16,11*16,2);
  G.phase = 'play'; G.player.state = 'normal'; G.player.inv = 0; G.player.t = 0;
  G.t = 90; G.shake = 0; G.flash = 0;
  return { width: L.w, height: L.h, atlas: [atlas.c.width,atlas.c.height] };
}

function positionSkyPreview(camx, camy) {
  G.camx = camx; G.camy = camy;
  const targetRow = Math.round((camy+176)/16), center = Math.round((camx+80)/16);
  let col = center;
  for (const delta of [0,1,-1,2,-2,3,-3,4,-4,5,-5,6,-6,7,-7]) {
    const candidate = center+delta;
    const t = tileAt2(G.level,candidate,targetRow);
    if ((t === T_SOLID || t === T_ALT) && tileAt2(G.level,candidate,targetRow-1) === T_EMPTY) { col=candidate; break; }
  }
  G.player.x = col*16+1; G.player.y = targetRow*16-G.player.h;
  G.player.dir = 1; G.player.vx = 0; G.player.vy = 0; G.player.ground = true;
  G.ents = [new Drone((col+8)*16+8,targetRow*16-64)];
  for(let delta=5;delta<12;delta++) {
    const candidate=col+delta;
    if(candidate*16>camx+240) break;
    const t=tileAt2(G.level,candidate,targetRow);
    if((t===T_SOLID||t===T_ALT)&&tileAt2(G.level,candidate,targetRow-1)===T_EMPTY) {
      G.ents.push(new Walker(candidate*16+8,targetRow*16)); break;
    }
  }
}
