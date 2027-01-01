import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
export function createApp(){return createServer(async(req,res)=>{if(req.url!=='/' || req.method!=='GET'){res.writeHead(404).end();return;}try{const html=await readFile(new URL('../public/index.html',import.meta.url));res.writeHead(200,{'Content-Type':'text/html; charset=utf-8'}).end(html);}catch{res.writeHead(500).end();}});}
if(process.argv[1] && new URL(import.meta.url).pathname===process.argv[1])createApp().listen(8080,'127.0.0.1');
