import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
createServer(async(req,res)=>{
  const path=req.url==='/'?'/preview.html':req.url
  try{
    if(!/^\/(preview\.html|profile\/cards\/[a-z0-9-]+\.svg)$/.test(path))throw Error()
    const data=await readFile(new URL('..'+path,import.meta.url))
    res.setHeader('Content-Type',path.endsWith('.svg')?'image/svg+xml':'text/html; charset=utf-8')
    res.end(data)
  }catch{res.writeHead(404).end()}
}).listen(4173,'127.0.0.1')
