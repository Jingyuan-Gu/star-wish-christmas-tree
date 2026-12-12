import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname } from 'node:path'
import { Readable } from 'node:stream'
import { files } from './assets.mjs'
import worker from './worker.mjs'

// For local previews only. Snapshots expire at process exit or after 16 submissions.
const snapshots = new Map()
const types = {
  '.html':'text/html; charset=utf-8', '.js':'text/javascript', '.wasm':'application/wasm',
  '.svg':'image/svg+xml', '.woff2':'font/woff2', '.txt':'text/plain; charset=utf-8'
}
const env = {
  BUCKET: {
    async put(key, blob) {
      if (snapshots.has(key)) return null
      if (snapshots.size >= 16) snapshots.delete(snapshots.keys().next().value)
      snapshots.set(key, blob)
      return {key}
    },
    async get(key) {
      return snapshots.has(key) ? {body:snapshots.get(key)} : null
    }
  },
  ASSETS: {
    async fetch(req) {
      const file = files.get(new URL(req.url).pathname)
      if (!file) return new Response(null, {status:404})
      return new Response(await readFile(new URL(file, import.meta.url)), {
        headers:{'content-type':types[extname(file)] || 'application/octet-stream'}
      })
    }
  }
}
const port = Number(process.env.PORT || 8787)
const origin = 'http://127.0.0.1:'+port
createServer(async (req,res)=>{
  try {
    if (req.headers.host !== '127.0.0.1:'+port && req.headers.host !== 'localhost:'+port) {
      res.writeHead(403).end()
      return
    }
    const init = {method:req.method,headers:req.headers}
    if (req.method==='POST') Object.assign(init,{body:Readable.toWeb(req),duplex:'half'})
    const response = await worker.fetch(new Request(origin+req.url,init),env)
    res.writeHead(response.status,Object.fromEntries(response.headers))
    if (response.body) Readable.fromWeb(response.body).pipe(res)
    else res.end()
  } catch {
    if (!res.headersSent) res.writeHead(500)
    res.end()
  }
}).listen(port,'127.0.0.1',()=>console.log('星愿圣诞树 · '+origin))
