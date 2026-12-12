import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import worker from './worker.mjs'
const html=readFileSync(new URL('tree.html',import.meta.url),'utf8')
const {sealTree,unsealTree}=new Function(html.slice(html.indexOf('function hex(bytes)'),html.indexOf('async function createSnapshot()'))+'return {sealTree,unsealTree}')()
const map=new Map()
const env={BUCKET:{async put(k,body){map.set(k,body);return {key:k}},async get(k){return map.has(k)?{body:map.get(k)}:null}}}
const endpoint='https://example.org/api/trees'
const request=(suffix='',init)=>worker.fetch(new Request(endpoint+suffix,init),env)
const sets=[]
for(const ch of ['A','B']){
  const data=['data:image/jpeg;base64,/9j/'+ch.repeat(128)]
  const {key,bytes}=await sealTree(data)
  const response=await request('',{method:'POST',body:bytes,headers:{'X-Star-Tree':'snapshot-v1'}})
  assert.equal(response.status,201)
  const {id}=await response.json()
  sets.push({id,key,data})
}
for(const [i,{id,key,data}] of sets.entries()){
  const response=await request('?id='+id)
  assert.equal(response.status,200)
  const encrypted=new Uint8Array(await response.arrayBuffer())
  assert.deepEqual(await unsealTree(encrypted,key),data)
  await assert.rejects(unsealTree(encrypted,sets[1-i].key))
  encrypted[17]^=1
  await assert.rejects(unsealTree(encrypted,key))
}
assert.equal((await request()).status,404)
assert.equal((await request('',{method:'POST',body:'invalid'})).status,403)
console.log('Passed independent photo links, wrong keys, tampering and invalid requests.')
