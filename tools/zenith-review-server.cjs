'use strict';
// Local-only art review server. Captures stay in the repository's ignored .captures/.
const http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const root=path.resolve(__dirname,'..'),out=path.join(root,'.captures');
const types={'.html':'text/html','.js':'text/javascript','.png':'image/png','.json':'application/json','.css':'text/css'};
http.createServer((req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(req.method==='POST'&&['/__capture','/__report'].includes(url.pathname)){
    const name=url.searchParams.get('name');if(!/^[\w.-]{1,80}$/.test(name||'')){res.writeHead(400).end();return;}
    let body='';req.on('data',b=>body+=b);req.on('end',()=>{
      fs.mkdirSync(out,{recursive:true});const png=url.pathname==='/__capture';
      fs.writeFileSync(path.join(out,name+(png?'.png':'.json')),png?Buffer.from(body.split(',').pop(),'base64'):body);
      res.writeHead(204).end();
    });return;
  }
  const file=path.resolve(root,'.'+decodeURIComponent(url.pathname==='/'?'/tools/zenith-first-visuals.html':url.pathname));
  if(!file.startsWith(root+path.sep)){res.writeHead(403).end();return;}
  fs.readFile(file,(err,data)=>{if(err){res.writeHead(404).end();return;}res.writeHead(200,{'Content-Type':types[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(data);});
}).listen(8767,'127.0.0.1',()=>console.log('Zenith review: http://127.0.0.1:8767/tools/zenith-first-visuals.html'));
