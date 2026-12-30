import test from 'node:test'
import assert from 'node:assert/strict'
process.env.DB_FILE=':memory:'
process.env.ORIGIN='http://127.0.0.1:18787'
const {server}=await import('./server.js')
const {run,one}=await import('./db.js')
const {digest}=await import('./auth.js')
test('Phase 3 HTTP integration',async t=>{
 await new Promise(r=>server.listen(18787,'127.0.0.1',r))
 t.after(()=>server.close())
 let cookie=''
 async function call(action,b,status=200,origin=process.env.ORIGIN){
 const res=await fetch('http://127.0.0.1:18787/api/'+action,{headers:{cookie,origin,'Content-Type':'application/json'},method:b?'POST':'GET',body:JSON.stringify(b)})
 const data=await res.json()
 assert.equal(res.status,status,JSON.stringify(data).slice(0,100))
 if(res.headers.get('set-cookie'))cookie=res.headers.get('set-cookie').split(';')[0]
 return data
 }
 const account={name:'Tester',email:'test@example.test',password:'unique test phrase',role:'admin'}
 const guest=await call('state')
 assert.equal(guest.lessons.length,31)
 assert(!('answer' in guest.lessons[0]))
 await call('register',account,403,'http://evil.invalid')
 await call('register',account)
 const d=(await call('state')).drills[0]
 assert.equal(d.items.length,5)
 assert(!('solution' in d.items[0]))
 const payload={id:d.id,rev:1,answers:['True','B','False','Not Given','traffic noise']}
 await call('draft',payload)
 assert.equal((await call('state')).drafts.length,1)
 assert.equal((await call('grade',payload)).score,5)
 assert.equal((await call('state')).drafts.length,0)
 await call('bank',{},403)
 await call('answer',{id:3,answer:1})
 assert.equal((await call('state')).cards[0].gap,0)
 assert.equal(guest.drills.length,6)
 for(const set of guest.drills)assert.equal(set.items.length,5)
 await call('recall',{id:1,word:'example'},400)
 assert.equal((await call('recall',{id:3,word:'wrong'})).correct,false)
 const draft={id:1,body:'The share of car users fell significantly over the period.',version:0}
 const {version}=await call('write',draft)
 await call('write',draft,409)
 assert.equal((await call('state')).writing[0].body,draft.body)
 const send={...draft,version,request:'abcdefgh12345678'}
 const sub=await call('submit',send)
 assert.equal((await call('submit',send)).id,sub.id)
 assert.equal((await call('state')).writing.length,0)
 await call('submit',{...send,id:5,request:'abcdefgh12345679',audio:'invalid'},400)
 await call('review',sub,403)
 await call('assess',sub,403)
 const student=cookie
 assert.equal((await call('state')).user.role,'student')
 await call('publish',{id:1,published:false},403)
 await call('profile',{name:'Test',target:7.5,exam:'2028-03-01',minutes:30,track:'Academic',focus:'Reading'})
 assert.equal((await call('state')).user.target,7.5)
 assert.equal((await call('answer',{id:1,answer:0})).correct,false)
 for(let i=0;i<2;i++)await call('answer',{id:1,answer:2})
 await call('save',{id:3,save:true})
 const state=await call('state')
 assert.deepEqual(state.saved,[3])
 assert.equal(state.done.length,1)
 cookie=''
 await call('register',{...account,email:'teacher@example.test'})
 await call('response',sub,403)
 await call('withdraw',sub,403)
 const teacher=cookie
 run("UPDATE users SET role='teacher' WHERE id=2")
 assert.equal((await call('state')).people.length,0)
 await call('response',sub,403)
 await call('assign',{student:1,teacher:2},403)
 cookie=''
 await call('register',{...account,email:'admin@example.test'})
 run("UPDATE users SET role='admin' WHERE id=3")
 await call('assign',{student:1,teacher:2})
 await call('publish',{id:1,published:false})
 assert.equal((await call('state')).events.length,2)
 const set=(await call('state')).bank[0]
 await call('bank',{...set,published:true})
 await call('course',{...(await call('state')).editor[1],published:true})
 await call('grade',payload,409)
 cookie=teacher
 assert.equal((await call('state')).people[0].total,1)
 const feedback={...sub,ratings:[6,7,6.5,7],comments:'Add a comparison.',status:'Revise'}
 await call('review',{...feedback,ratings:[11,7,7,7]},400)
 await call('review',feedback)
 cookie=student
 assert.equal((await call('response',sub)).feedback.comments,feedback.comments)
 assert.equal((await call('state')).inbox[0].status,'Revise')
 await call('withdraw',sub)
 await call('response',sub,403)
 await call('answer',{id:1,answer:2},400)
 await call('logout',{})
 cookie=student
 assert.equal((await call('state')).user,null)
 await call('login',account)
 run("INSERT INTO sessions VALUES(?,1,?,'reset')",digest('example'),Date.now()+30000)
 await call('reset',{password:'another test phrase',code:'example'})
 assert.equal((await call('state')).user,null)
 await call('reset',{password:'another test phrase',code:'example'},400)
 await call('login',{...account,password:'another test phrase'})
 assert.equal((await call('recall',{id:3,word:' SUBSTANTIAL '})).correct,true)
 assert.equal((await call('state')).cards[0].gap,1)
 assert.equal(one('PRAGMA integrity_check').integrity_check,'ok')
})
