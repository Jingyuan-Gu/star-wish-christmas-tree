// Only these files are served. Local paths and production URLs share one mapping.
export const files = new Map([
  ['/', 'tree.html'],
  ...['script.woff2','noel.html','favicon.svg','font-license.txt'].map(f=>['/'+f,f]),
  ...['lite.js','lite.wasm','palm.bin','hand.bin'].map(f=>['/vision/'+f,f]),
  ['/vision/NOTICE.txt','vision-NOTICE.txt'],
  ['/vision/LICENSE.txt','vision-LICENSE.txt']
])
