import {one,all,run,tx} from './db.js'
import {validateAudio} from './responses.js'
const json=JSON.stringify,parse=JSON.parse
const query='SELECT s.*,e.title,e.track,e.plan FROM sittings s JOIN exams e ON s.exam=e.id '
const active=id=>one(query+'WHERE student=? AND finished IS NULL',id)
const norm=x=>x.trim().toLowerCase().replace(/\s+/g,' ')
const correct=(q,a)=>q.solution.split('|').some(k=>norm(k)===norm(a||''))
function marks(qs,answers){
 const result=qs.map((q,j)=>q.solution?correct(q,answers[j]):null)
 for(let i=0;i<qs.length;i++){
 const q=qs[i]
 if(q.pair!==i+1)continue
 const bank=[q.solution,qs[i+1].solution].map(norm)
 for(const j of [i,i+1]){
 const pos=bank.indexOf(norm(answers[j]||''))
 result[j]=pos!==-1
 if(pos!==-1)bank.splice(pos,1)
 }
 }
 return result
}
const half=n=>Math.round(n*2)/2
export function overall(bands){return bands.length===4&&bands.every(Number.isFinite)?half(bands.reduce((a,b)=>a+b,0)/4):null}
function reference(score,skill,track){
 const anchors=skill==='Listening'?[[16,5],[23,6],[30,7],[35,8]]:track==='Academic'?[[15,5],[23,6],[30,7],[35,8]]:[[15,4],[23,5],[30,6],[35,7]]
 for(let j=0;j<anchors.length;j++){
 const [x,y]=anchors[j]
 if(x===score)return y
 if(score<x)return j?half(y-(x-score)/(x-anchors[j-1][0])):null
 }
 return null
}
function material(part){
 if(part.blocks)return part.blocks
 if(part.sets)return part.sets.map(id=>{
 const d=one('SELECT * FROM exam_sets WHERE id=?',id)
 return {title:d.title,passage:d.passage,items:parse(d.items)}
 })
 return part.prompts.map(id=>{
 const p=one('SELECT * FROM prompts WHERE id=?',id)
 return {title:p.title,passage:p.task,visual:p.visual,items:[{prompt:p.skill==='Writing'?'Task '+p.part+' · at least '+p.minimum+' words':'Part '+p.part+' · '+p.seconds+' seconds',seconds:p.seconds,part:p.part}]}
 })
}
const summary=plan=>plan.map(p=>({skill:p.skill,seconds:p.seconds,count:material(p).reduce((n,b)=>n+b.items.length,0)}))
export function examState(state,user){
 state.tests=all('SELECT id,title,track,plan,collection,book_number FROM exams WHERE published=1').map(e=>({...e,plan:summary(parse(e.plan))}))
 state.history=[]
 if(!user)return
 if(user.role==='student')state.history=all('SELECT s.id,title,finished FROM sittings s JOIN exams e ON exam=e.id WHERE student=? AND finished IS NOT NULL ORDER BY s.id DESC LIMIT 100',user.id)
 else state.builder={sets:all('SELECT id,track,title FROM exam_sets'),list:all('SELECT id,title,published FROM exams '+(user.role==='admin'?'':'WHERE owner='+Number(user.id)))}
}
function snapshot(s){
 const plan=parse(s.plan),part=plan[s.stage]
 const blocks=material(part).map(b=>({title:b.title,visual:b.visual,sheet:b.sheet,passage:part.skill==='Listening'&&!part.transcript?null:b.passage,items:b.items.map(({prompt,choices,seconds,part})=>({prompt,choices,seconds,part}))}))
 return {id:s.id,title:s.title,stage:s.stage,stages:plan.length,skill:part.skill,deadline:s.deadline,now:Date.now(),revision:s.revision,answers:parse(s.answers),flags:parse(s.flags),opened:parse(s.opened),blocks}
}
function finish(s){
 const plan=parse(s.plan),part=plan[s.stage],qs=material(part).flatMap(x=>x.items),answers=parse(s.answers)
 const score=part.prompts||part.manual?null:marks(qs,answers).filter(Boolean).length
 run('INSERT INTO exam_sections VALUES(?,?,?,?,?,?)',s.id,s.stage,s.answers,score,qs.length,Math.max(0,part.seconds-Math.ceil(Math.max(0,s.deadline-Date.now())/1000)))
 if(part.prompts)part.prompts.forEach((id,j)=>{
 const voice=part.skill==='Speaking'?one('SELECT audio FROM exam_voice WHERE sitting=? AND idx=?',s.id,j)?.audio:null
 if(voice||part.skill==='Writing'&&answers[j]?.trim()){
 const sub=run('INSERT INTO submissions(student,prompt,body,audio,request) VALUES(?,?,?,?,?)',s.student,id,voice?'':answers[j],voice||null,'exam:'+s.id+':'+s.stage+':'+j)
 run('INSERT INTO exam_links VALUES(?,?,?,?)',s.id,s.stage,j,sub.lastInsertRowid)
 }
 })
 run('DELETE FROM exam_voice WHERE sitting=?',s.id)
 if(s.stage+1===plan.length)run('UPDATE sittings SET finished=CURRENT_TIMESTAMP WHERE id=?',s.id)
 else run("UPDATE sittings SET stage=stage+1,deadline=?,revision=revision+1,answers='{}',flags='[]',opened='[]' WHERE id=?",Math.min(Date.now(),s.deadline)+plan[s.stage+1].seconds*1000,s.id)
}
export function expire(){
 for(const row of all('SELECT student FROM sittings WHERE finished IS NULL AND deadline<=?',Date.now()))tx(()=>{
 let s=active(row.student)
 while(s&&s.deadline<=Date.now()){finish(s);s=active(row.student)}
 })
}
export function current(user){
 if(!user||user.role!=='student')return null
 expire()
 const s=active(user.id)
 return s?snapshot(s):null
}
function report(s){
 const plan=parse(s.plan)
 const sections=all('SELECT * FROM exam_sections WHERE sitting=? ORDER BY stage',s.id).map(r=>{
 const p=plan[r.stage],ans=parse(r.answers)
 const reviews=all('SELECT l.idx,l.submission,f.ratings,u.status FROM exam_links l LEFT JOIN submissions u ON u.id=l.submission LEFT JOIN feedback f ON f.submission=l.submission WHERE sitting=? AND stage=?',s.id,r.stage)
 const grades=reviews.map(x=>{const a=parse(x.ratings);return x.status==='Returned'&&a?.length===4&&a.every(Number.isFinite)?a.reduce((v,n)=>v+n,0)/4:null})
 let band=r.total===40&&!p.transcript&&!p.manual?reference(r.score,p.skill,s.track):null
 if(p.prompts&&grades.length===r.total&&grades.every(Number.isFinite))band=half(p.skill==='Writing'?(grades[0]+grades[1]*2)/3:grades.reduce((a,b)=>a+b)/grades.length)
 const items=material(p).flatMap(x=>x.items),results=marks(items,ans)
 return {samples:p.samples,manual:p.manual,transcript:p.transcript,skill:p.skill,elapsed:r.elapsed,total:r.total,score:r.score,band,reviews,items:material(p).flatMap(b=>b.items).map((q,j)=>({...q,response:ans[j]||'',correct:results[j]}))}
 })
 return {title:s.title,sections,overall:overall(sections.map(x=>x.band))}
}
function build(u,b,check){
 check(u.role!=='student','Staff only',403)
 if(b.toggle){
 const exam=one('SELECT * FROM exams WHERE id=?',b.toggle)
 check(exam&&(u.role==='admin'||exam.owner===u.id),'Access denied',403)
 run('UPDATE exams SET published=1-published WHERE id=?',b.toggle)
 run('INSERT INTO audit(actor,event) VALUES(?,?)',u.id,'Changed mock visibility '+b.toggle)
 return {}
 }
 check(['Academic','General Training'].includes(b.track)&&typeof b.title==='string'&&b.title.trim()&&b.title.length<=90)
 const plan=[]
 if(b.listening?.length){
 check(Array.isArray(b.listening)&&b.listening.length===4)
 const blocks=b.listening.map((id,j)=>{
 const d=one('SELECT * FROM drills WHERE id=? AND track=? AND skill=?',id,'Part '+(j+1),'Listening')
 check(d&&d.audio&&(u.role==='admin'||d.owner===u.id),'Select an accessible recording for each part.')
 const items=all('SELECT prompt,choices,solution,evidence FROM questions WHERE drill=? ORDER BY id',id)
 check(items.length===10,'Each listening part needs ten questions.')
 return {title:d.title,audio:d.audio,items}
 })
 plan.push({skill:'Listening',seconds:1800,blocks})
 }
 if(b.reading){
 check(Array.isArray(b.reading)&&b.reading.length===3&&new Set(b.reading).size===3&&b.reading.every(id=>one('SELECT id FROM exam_sets WHERE id=? AND track=?',id,b.track)))
 plan.push({skill:'Reading',seconds:3600,sets:b.reading})
 }
 if(b.writing||b.speaking)for(const skill of ['Writing','Speaking']){
 const ids=b[skill.toLowerCase()]
 if(!ids)continue
 check(Array.isArray(ids)&&ids.length===(skill==='Writing'?2:3)&&ids.every((id,j)=>one("SELECT id FROM prompts WHERE id=? AND skill=? AND part=? AND track IN (?,'Both')",id,skill,j+1,b.track)))
 plan.push({skill,seconds:skill==='Writing'?3600:720,prompts:ids})
 }
 check(plan.length,'Select at least one section.')
 const id=run('INSERT INTO exams(owner,title,track,plan) VALUES(?,?,?,?)',u.id,b.title.trim(),b.track,json(plan)).lastInsertRowid
 run('INSERT INTO audit(actor,event) VALUES(?,?)',u.id,'Published mock '+id)
 return {id}
}
export function examAPI(action,b,u,check){
 check(u,'Please sign in.',401)
 if(action==='mock-build')return tx(()=>build(u,b,check))
 check(u.role==='student','Students only',403)
 expire()
 return tx(()=>{
 let s=active(u.id)
 if(action==='mock-report'){
 check(!s,'Finish your current test first.',409)
 const old=one(query+'WHERE s.id=? AND student=? AND finished IS NOT NULL',b.id,u.id)
 check(old,'Result unavailable.',403)
 return report(old)
 }
 if(action==='mock-start'){
 check(!s,'An attempt is already open.',409)
 const e=one('SELECT * FROM exams WHERE id=? AND published=1',b.id)
 check(e,'Test unavailable.',404)
 const p=parse(e.plan)
 check(!p.some(x=>x.skill==='Speaking')||b.consent===true,'Recording consent required.')
 check(one("SELECT COUNT(*) n FROM sittings WHERE student=? AND created>=datetime('now','-1 day')",u.id).n<20,'Daily test limit reached.',429)
 run('INSERT INTO sittings(exam,student,deadline) VALUES(?,?,?)',e.id,u.id,Date.now()+p[0].seconds*1000)
 return {}
 }
 check(s&&s.id===b.id&&s.stage===b.stage&&s.revision===b.revision,'Test changed or time expired. Reload to resume.',409)
 const p=parse(s.plan)[s.stage],blocks=material(p),questions=blocks.flatMap(x=>x.items)
 if(action==='mock-play'){
 const played=parse(s.opened)
 check(p.skill==='Listening'&&!p.transcript&&b.index===played.length&&blocks[b.index],'Playback already used.',409)
 run('UPDATE sittings SET opened=? WHERE id=?',json([...played,b.index]),s.id)
 return {audio:blocks[b.index].audio}
 }
 check(['mock-save','mock-finish'].includes(action))
 const valid=j=>Number.isInteger(j)&&j>=0&&j<questions.length
 check(Array.isArray(b.flags)&&b.flags.every(valid)&&b.flags.length<=questions.length)
 let answers=parse(s.answers)
 if(p.skill==='Speaking'){
 if(b.audio){
 check(valid(b.index))
 const audio=validateAudio(b.audio,questions[b.index].seconds,check)
 run('INSERT OR REPLACE INTO exam_voice VALUES(?,?,?)',s.id,b.index,audio)
 answers[b.index]='Recorded'
 }
 }else{
 check(b.answers&&typeof b.answers==='object'&&!Array.isArray(b.answers))
 for(const [key,v] of Object.entries(b.answers)){
 check(valid(+key)&&String(+key)===key&&typeof v==='string'&&v.length<=(p.skill==='Writing'?16000:250))
 answers[key]=v
 }
 }
 run('UPDATE sittings SET revision=revision+1,answers=?,flags=? WHERE id=?',json(answers),json(b.flags),s.id)
 if(action==='mock-finish')finish(active(u.id))
 return {revision:s.revision+1}
 })
}
