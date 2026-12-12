// Immutable, unlisted snapshots. The server never receives the decryption key.
const headers={'cache-control':'no-store, private','x-content-type-options':'nosniff','cross-origin-resource-policy':'same-origin'}
const limit=7300000
function fail(status){return new Response(null,{status,headers})}
export async function saveTree(bucket,req){
 if(req.headers.get('X-Star-Tree')!=='snapshot-v1'||req.headers.get('content-type')!=='application/octet-stream'||req.headers.get('sec-fetch-site')==='cross-site')return fail(403)
 if(!req.body)return fail(400)
 if(Number(req.headers.get('content-length'))>limit)return fail(413)
 try{
  const chunks=[];let size=0;
  const reader=req.body.getReader()
  while(true){
    const {done,value}=await reader.read()
    if(done)break
    size+=value.byteLength
    if(size>limit){await reader.cancel();return fail(413)}
    chunks.push(value)
  }
  if(size<100||chunks[0][0]!==1)return fail(400)
  const id=crypto.randomUUID()
  const obj=await bucket.put('trees/v1/'+id,new Blob(chunks),{onlyIf:{etagDoesNotMatch:'*'}})
  if(!obj)return fail(409)
  return Response.json({id},{status:201,headers})
 }catch{return fail(503)}
}
export async function readTree(bucket,req){
 const id=new URL(req.url).searchParams.get('id')
 if(!id||!(/^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/).test(id))return fail(404)
 try{
  const obj=await bucket.get('trees/v1/'+id)
  if(!obj)return fail(404)
  return new Response(obj.body,{headers:{...headers,'content-type':'application/octet-stream','content-disposition':'attachment'}})
 }catch{return fail(503)}
}
