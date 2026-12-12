import { saveTree, readTree } from './storage.js'

export default {
  async fetch(request, env) {
    if (new URL(request.url).pathname !== '/api/trees') {
      const asset = await env.ASSETS.fetch(request)
      const headers = new Headers(asset.headers)
      headers.set('Referrer-Policy', 'no-referrer')
      return new Response(asset.body, { status: asset.status, headers })
    }
    if (request.method === 'GET') return readTree(env.BUCKET, request)
    if (request.method === 'POST') return saveTree(env.BUCKET, request)
    return new Response(null, {status:405,headers:{Allow:'GET, POST'}})
  }
}
