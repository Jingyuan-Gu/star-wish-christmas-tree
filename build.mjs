import { mkdir,copyFile } from 'node:fs/promises'
import { files } from './assets.mjs'
const out = new URL('dist/',import.meta.url)
for(const [route,source] of files) {
  const target=new URL(route==='/'?'index.html':route.slice(1),out)
  await mkdir(new URL('.',target),{recursive:true})
  await copyFile(new URL(source,import.meta.url),target)
}
