import {expire} from './exams.js'
setInterval(()=>{try{expire()}catch(e){console.error('Exam expiry failed',e.code)}},5000).unref()
import {createServer} from 'node:http'
import {readFile} from 'node:fs/promises'
import {api,check} from './api.js'
const port=Number(process.env.PORT||8787)
const host=process.env.HOST||'127.0.0.1'
const origin=new URL(process.env.ORIGIN||process.env.RENDER_EXTERNAL_URL||'http://localhost:'+port).origin
const types={wav:'audio/wav',html:'text/html',js:'text/javascript',css:'text/css',svg:'image/svg+xml',png:'image/png',woff2:'font/woff2',webmanifest:'application/manifest+json'}
export const server=createServer(async(req,res)=>{
 res.setHeader('Content-Security-Policy',"default-src 'self'; media-src 'self' blob:; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'")
 res.setHeader('X-Content-Type-Options','nosniff')
 res.setHeader('Cache-Control','no-store')
 try{
 const path=req.url.split('?')[0]
 if(path.startsWith('/api/')){
 res.setHeader('Content-Type','application/json')
 check(req.headers.host===new URL(origin).host,'Use '+origin,403)
 const action=path.slice(5)
 let body={}
 if(action.startsWith('book-art/')||action.startsWith('illustration/')){
 check(req.method==='GET')
 const png=await api(action,{},req,res,false)
 res.setHeader('Content-Type',action.startsWith('illustration/')?'image/jpeg':'image/png')
 res.end(png)
 return
 }
 if(action==='state')check(req.method==='GET')
 else{
 check(req.method==='POST'&&req.headers.origin===origin&&req.headers['content-type']==='application/json','Invalid origin or request type.',403)
 const chunks=[]
 let size=0
 for await(const chunk of req){size+=chunk.length;check(size<=(action==='mock-save'||action==='mock-finish'||action==='submit'?5400000:action==='write'||action==='review'?100000:action==='bank'?11000000:action==='draft'||action==='grade'?64000:16000));chunks.push(chunk)}
 try{body=JSON.parse(Buffer.concat(chunks))}catch{check(false)}
 check(body&&typeof body==='object')
 }
 res.end(JSON.stringify(await api(action,body,req,res,origin.startsWith('https:'))))
 }else{
 const file=path==='/'?'index.html':path.slice(1)
 const mime=types[file.split('.').pop()]
 check(/^[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(file)&&mime,'Missing file',404)
 const data=await readFile(new URL('./public/'+file,import.meta.url))
 res.setHeader('Content-Type',mime)
 res.end(data)
 }
 }catch(e){
 res.statusCode=e.status||(e.code==='ENOENT'?404:500)
 if(res.statusCode===500)console.error(e.code||e.name)
 res.end(JSON.stringify({error:e.status?e.message:'Request failed. Please try again.'}))
 }
})
if(import.meta.main)server.listen(port,host,()=>console.log(origin))

