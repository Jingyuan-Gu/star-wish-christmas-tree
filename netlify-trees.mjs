import { getStore } from '@netlify/blobs'
import { saveTree, readTree } from './storage.js'

// Only encrypted snapshots are persisted. They survive subsequent deploys.
const bucket = {
  async put(key, bytes) {
    const { modified } = await getStore('christmas-gifts').set(key, bytes, {onlyIfNew:true})
    return modified ? {key} : null
  },
  async get(key) {
    const body = await getStore('christmas-gifts').get(key, {type:'arrayBuffer', consistency:'strong'})
    return body ? {body} : null
  }
}

export default async function trees(request) {
  if (request.method === 'GET') return readTree(bucket, request)
  if (request.method === 'POST') {
    const origin = request.headers.get('origin')
    if (origin && origin !== new URL(request.url).origin) return new Response(null, {status:403})
    return saveTree(bucket, request, 4000000)
  }
  return new Response(null, {status:405, headers:{Allow:'GET, POST'}})
}
