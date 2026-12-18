import http from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import {resolve,extname,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
const types={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.webmanifest':'application/manifest+json','.png':'image/png','.md':'text/plain'};
export function serve(port=8080){let s=http.createServer(async(req,res)=>{try{
 let p=decodeURIComponent(new URL(req.url,'http://localhost').pathname);if(p.endsWith('/'))p+='index.html';
 let file=resolve(root,'.'+p);if(!file.startsWith(resolve(root)+sep))throw Error();
 let info=await stat(file);if(!info.isFile())throw Error();
 res.writeHead(200,{'Content-Type':types[extname(file)]||'application/octet-stream','Cache-Control':'no-cache'});res.end(await readFile(file))
 }catch{res.writeHead(404);res.end('Not found')}});s.listen(port,'127.0.0.1');return s}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){let port=Number(process.argv[2]||8080);serve(port);console.log('PocetPetKitten at http://localhost:'+port)}

