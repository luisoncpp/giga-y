'use strict';
// Dependency-free local art-review server (same PNG endpoint as capture-server.py).
const http = require('node:http'), fs = require('node:fs'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const mime = {'.html':'text/html','.js':'text/javascript','.png':'image/png','.json':'application/json'};
http.createServer((req,res) => {
  const url = new URL(req.url,'http://localhost');
  res.setHeader('Cache-Control','no-store');
  if(req.method==='POST' && url.pathname==='/__capture') {
    const name=url.searchParams.get('name');
    if(!/^[\w.-]{1,80}$/.test(name||'')) {res.writeHead(400).end();return;}
    let body='';req.on('data',c=>body+=c);req.on('end',()=>{
      fs.mkdirSync(path.join(root,'.captures'),{recursive:true});
      fs.writeFileSync(path.join(root,'.captures',name+'.png'),Buffer.from(body.split(',').pop(),'base64'));
      res.writeHead(204).end();
    });return;
  }
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/index.html':url.pathname));
  if(!file.startsWith(root+path.sep)) {res.writeHead(403).end();return;}
  fs.readFile(file,(error,data)=>{
    if(error){res.writeHead(404).end();return;}
    res.setHeader('Content-Type',mime[path.extname(file)]||'text/plain');res.end(data);
  });
}).listen(Number(process.argv[2]) || 8766,'127.0.0.1',()=>console.log('Art review: http://127.0.0.1:'+(Number(process.argv[2]) || 8766)+'/'));
