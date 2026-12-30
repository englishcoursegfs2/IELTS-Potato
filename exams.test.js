import test from 'node:test'
import assert from 'node:assert/strict'
process.env.DB_FILE=':memory:'
const {one,run,all}=await import('./db.js')
const {examAPI,current,expire,overall,examState}=await import('./exams.js')
const {api}=await import('./api.js')
const {digest}=await import('./auth.js')
const u={id:1,role:'student'},teacher={id:2,role:'teacher'},other={id:3,role:'student'}
const call=(path,b,who=u)=>examAPI('mock-'+path,b,who,(ok,msg)=>assert(ok,msg))
const finish=(a,answers={})=>call('finish',{id:a.id,revision:a.revision,stage:a.stage,flags:[],answers})
test('Timed assessments, recovery, restrictions, builder and review',async()=>{
 for(const x of [u,teacher,other]){
 run('INSERT INTO users(email,password,role) VALUES(?,?,?)',x.id+'@example.test','disabled',x.role)
 run('INSERT INTO profiles(user,name) VALUES(?,?)',x.id,'Test')
 }
 run("INSERT INTO sessions VALUES(?,1,?,'session')",digest('test'),Date.now()+100000)
 const req={headers:{cookie:'potato=test'},socket:{remoteAddress:'test'}}
 assert.equal(overall([6,6,6,7]),6.5)
 assert.equal(overall([7,7,7,6]),7)
 assert.equal(overall([7,7,7,null]),null)
 for(const id of [1,3]){
 call('start',{id})
 const a=current(u)
 assert.equal(a.blocks.flatMap(b=>b.items).length,40)
 assert(!JSON.stringify(a).includes('"solution"'))
 assert.throws(()=>call('start',{id}))
 for(const route of ['assess','grade','answer','response','submit'])await assert.rejects(api(route,{},req,{}))
 const data={id:a.id,stage:0,revision:0,answers:{0:'False'},flags:[0]}
 call('save',data)
 assert.throws(()=>call('save',data))
 assert.equal(current(u).deadline,a.deadline)
 assert.deepEqual(current(u).flags,[0])
 const keys=all('SELECT items FROM exam_sets WHERE track=? ORDER BY id',id===1?'Academic':'General Training').flatMap(x=>JSON.parse(x.items))
 finish(current(u),Object.fromEntries(keys.map((x,j)=>[j,x.solution.split('|')[0]])))
 assert.equal(call('report',{id:a.id}).sections[0].score,40)
 assert.throws(()=>call('report',{id:a.id},other))
 }
 call('start',{id:1})
 const late=current(u)
 run('UPDATE sittings SET deadline=0 WHERE id=?',late.id)
 assert.throws(()=>finish(late,{0:'False'}))
 assert.equal(call('report',{id:late.id}).sections[0].score,0)
 assert.throws(()=>call('start',{id:5}))
 assert.throws(()=>call('build',{track:'Academic',title:'Invalid',reading:[1,1,2]},teacher))
 const listening=[]
 for(let j=1;j<=4;j++){
 const id=run("INSERT INTO drills(skill,track,title,audio,published) VALUES('Listening',?,'Test','test.wav',0)",'Part '+j).lastInsertRowid
 listening.push(id)
 for(let k=0;k<10;k++)run("INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES(?,'Test','','example','example')",id)
 }
 const {id}=call('build',{title:'Full test',track:'Academic',listening,reading:[1,2,3],writing:[1,3],speaking:[5,6,7]},{id:2,role:'admin'})
 call('start',{id,consent:true})
 const s=current(u)
 assert.equal(s.skill,'Listening')
 assert(!JSON.stringify(s).includes('test.wav'))
 const data={id:s.id,index:0,revision:0,stage:0}
 call('play',data)
 assert.throws(()=>call('play',data))
 finish(current(u))
 assert.equal(current(u).skill,'Reading')
 finish(current(u))
 finish(current(u),{0:'First essay',1:'Second essay'})
 assert.equal(current(u).skill,'Speaking')
 assert.equal(one('SELECT COUNT(*) c FROM exam_links').c,2)
 run('UPDATE sittings SET deadline=0')
 expire()
 assert.equal(call('report',{id:s.id}).sections.length,4)
 const result={}
 examState(result,u)
 assert.equal(result.history.length,4)
})
