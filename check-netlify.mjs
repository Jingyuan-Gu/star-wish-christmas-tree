import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { BlobsServer } from '@netlify/blobs/server'
import { setEnvironmentContext } from '@netlify/blobs'
import trees from './netlify-trees.mjs'
const dir = mkdtempSync(join(tmpdir(),'gift-test-'))
const server = new BlobsServer({ directory:dir, token:'local-test' })
const html=readFileSync(new URL('./tree.html',import.meta.url),'utf8')
const {sealTree,unsealTree,shareImages}=new Function(html.slice(html.indexOf('function hex(bytes)'),html.indexOf('async function createSnapshot()'))+'return {sealTree,unsealTree,shareImages}')()
const url='https://test.invalid/api/trees'
const post=(body,origin='https://test.invalid')=>trees(new Request(url,{method:'POST',headers:{'X-Star-Tree':'snapshot-v1',origin},body}))
try {
 const {port}=await server.start()
 setEnvironmentContext({apiURL:'http://127.0.0.1:'+port,siteID:'local-test',token:'local-test'})
 const photos=Array.from({length:12},()=>({src:'data:image/jpeg;base64,/9j/'+'A'.repeat(324900)}))
 const data=shareImages(photos)
 const {key,bytes}=await sealTree(data)
 assert.ok(bytes.size>3800000 && bytes.size<4000000)
 assert.equal((await post(bytes,'https://other.invalid')).status,403)
 assert.equal((await post(new Blob([new Uint8Array(4000001)],{type:'application/octet-stream'}))).status,413)
 const created=await post(bytes)
 assert.equal(created.status,201)
 const {id}=await created.json()
 const read=await trees(new Request(url+'?id='+id))
 assert.equal(read.status,200)
 assert.match(read.headers.get('cache-control'),/no-store/)
 const stored=new Uint8Array(await read.arrayBuffer())
 assert.deepEqual(await unsealTree(stored,key),data)
 assert.equal((await trees(new Request(url))).status,404)
 console.log('Netlify Blobs emulator: 12 photos, 3.9 MB, upload, retrieval, decryption and origin checks passed.')
} finally { await server.stop(); rmSync(dir,{recursive:true,force:true}) }
