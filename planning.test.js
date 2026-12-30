import test from 'node:test'
import assert from 'node:assert/strict'
process.env.DB_FILE=':memory:'
const {api}=await import('./api.js')
const {run}=await import('./db.js')
const {digest}=await import('./auth.js')
test('Study plan, diagnostic, rescheduling and progress privacy',async()=>{
 for(let id=1;id<=2;id++){
 run("INSERT INTO users(email,password) VALUES(?, 'disabled')",id+'@example.test')
 run("INSERT INTO profiles(user,name) VALUES(?,'Student')",id)
 run("INSERT INTO sessions VALUES(?,?,?,'session')",digest(String(id).repeat(64)),id,Date.now()+300000)
 }
 const call=(path,b={},id=1)=>api(path,b,{headers:{cookie:'potato='+String(id).repeat(64)},socket:{remoteAddress:'test'}},{})
 const initial=(await call('state')).plan
 assert.equal(initial.quiz.length,8)
 assert(!('answer' in initial.quiz[0]))
 const prefs={name:'Alex',track:'Academic',minutes:30,exam:'',target:7,focus:'Writing',strongest:'Reading',level:'Intermediate',reason:'Scholarship',estimate:5.5,duration:60}
 await call('profile',prefs)
 await assert.rejects(call('profile',{...prefs,duration:900}))
 await assert.rejects(call('diagnostic',{answers:[1]}))
 await call('diagnostic',{answers:[2,0,1,2,1,2,0,1]})
 const move={day:initial.today,action:'move',destination:new Date(Date.parse(initial.today)+86400000).toISOString().slice(0,10),lesson:1}
 await call('schedule',move)
 await call('answer',{id:1,answer:2})
 const {plan}=await call('state')
 assert.equal(plan.goal.duration,60)
 assert.equal(plan.changes.length,1)
 assert.equal(plan.log[0].correct,1)
 assert(plan.history[0].result.every(x=>x.correct))
 const other=(await call('state',{},2)).plan
 assert.equal(other.history.length+other.log.length+other.changes.length,0)
 await call('schedule',{...move,action:'undo'})
 assert.equal((await call('state')).plan.changes.length,0)
})

