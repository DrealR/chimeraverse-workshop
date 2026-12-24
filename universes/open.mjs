// node universes/open.mjs <folder>   Opens one universe on this computer only.
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {extname,join,normalize,sep} from 'node:path'
import {fileURLToPath} from 'node:url'
const root=fileURLToPath(new URL('./',import.meta.url)),name=process.argv[2]||'start',port=Number(process.env.PORT)||8500
if(!/^[a-z0-9-]+$/.test(name))throw new Error('Use a folder name with small letters, numbers and dashes')
const kinds={'.html':'text/html; charset=utf-8','.mjs':'text/javascript','.js':'text/javascript','.json':'application/json','.css':'text/css','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.webp':'image/webp','.mp3':'audio/mpeg','.wasm':'application/wasm'}
createServer(async(q,r)=>{try{
  let path=decodeURIComponent(new URL(q.url,'http://x').pathname);if(path.endsWith('/'))path+='index.html'
  const file=normalize(join(root,path));if(!file.startsWith(normalize(root+sep).replace(/[\\/]+$/,sep)))throw 0
  const body=await readFile(file);r.writeHead(200,{'content-type':kinds[extname(file)]||'application/octet-stream','cache-control':'no-store'});r.end(body)
}catch{r.writeHead(404);r.end('Not here')}}).listen(port,'127.0.0.1',()=>console.log(`Open http://127.0.0.1:${port}/${name}/   Ctrl+C stops it.`))
