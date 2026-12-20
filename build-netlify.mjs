import './build.mjs'
import { mkdir, writeFile } from 'node:fs/promises'
const dir = new URL('generated-functions/', import.meta.url)
await mkdir(dir,{recursive:true})
await writeFile(new URL('trees.mjs',dir), `export { default } from '../netlify-trees.mjs'
export const config = { path: '/api/trees' }
`)
