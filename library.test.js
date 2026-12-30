import assert from 'node:assert/strict'
process.env.DB_FILE=':memory:'
const {one,all,run}=await import('./db.js')
const {current,examAPI}=await import('./exams.js')
const {api}=await import('./api.js')
const {digest}=await import('./auth.js')
const exams=all('SELECT * FROM exams WHERE collection IS NOT NULL')
assert.equal(exams.length,28)
assert.equal(one('SELECT count(*) n FROM prompts WHERE imported=1').n,40)
const pictures=new Set()
let count=0
for(const [j,e] of exams.entries()){
 const u={id:j+1,role:'student'}
 run("INSERT INTO users(email,password) VALUES(?,'disabled')",j+'@example.test')
 run("INSERT INTO profiles(user,name) VALUES(?,'Test')",u.id)
 const test=(path,b)=>examAPI('mock-'+path,b,u,assert.ok)
 test('start',{id:e.id,consent:true})
 const a=current(u),keys=JSON.parse(e.plan)[0]
 assert(!JSON.stringify(a).includes('"solution"'))
 for(const m of JSON.stringify(a).matchAll(/figure:(book[0-9]+p[0-9]+)/g))pictures.add(m[1])
 const answers={}
 if(keys.blocks){
 const items=keys.blocks.flatMap(b=>b.items)
 assert.equal(items.length,40)
 assert(a.blocks.every(b=>b.sheet&&b.passage))
 count+=items.length
 items.forEach((q,i)=>answers[i]=q.solution?.split('|')[0]||'Response')
 items.forEach((q,i)=>{if(q.pair===i+1)[answers[i],answers[i+1]]=[answers[i+1],answers[i]]})
 }
 test('finish',{id:a.id,stage:0,revision:0,flags:[],answers})
 const r=test('report',{id:a.id}).sections[0]
 if(keys.blocks)assert.equal(r.score,keys.manual?null:40)
 if(keys.samples)assert.equal(r.samples.length,2)
}
assert.equal(pictures.size,13)
run("INSERT INTO sessions VALUES(?,1,?,'session')",digest('b'.repeat(64)),Date.now()+600000)
for(const ref of pictures){
 const path='book-art/'+ref
 await assert.rejects(api(path,{},{headers:{},socket:{}},{}))
 const b=await api(path,{},{headers:{cookie:'potato='+'b'.repeat(64)},socket:{}},{})
 assert.equal(b[0],137)
}
console.log('All 28 sections passed. Items:',count,'Figures:',pictures.size)