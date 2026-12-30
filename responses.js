import {one,all,run,tx} from './db.js'
import {assess,provider} from './assessment.js'

export function responseState(s,u){
 s.prompts=all('SELECT * FROM prompts WHERE imported=0 OR ?=1',u?1:0)
 s.provider=provider
 s.inbox=[]
 s.writing=[]
 if(!u)return
 if(u.role==='student'){
 const scores=all("SELECT p.part,p.track,f.ratings FROM submissions s JOIN prompts p ON p.id=s.prompt LEFT JOIN feedback f ON f.submission=s.id WHERE s.student=? AND p.skill='Writing' AND (p.track=? OR p.track='Both') AND s.status='Returned' ORDER BY s.id DESC",u.id,u.track)
 const latest=[1,2].map(n=>scores.filter(x=>x.part===n).map(x=>JSON.parse(x.ratings)).find(r=>r?.length===4&&r.every(Number.isFinite)))
 if(latest.every(Boolean)){
 const [first,second]=latest.map(a=>a.reduce((x,y)=>x+y,0)/4)
 s.writingEstimate=Math.round((first+2*second)*2/3)/2
 }
 }
 if(u.role==='student')s.writing=all('SELECT * FROM response_drafts WHERE student=?',u.id)
 const scope=u.role==='admin'?'1':u.role==='teacher'?'s.student IN (SELECT student FROM enrollments WHERE teacher=?)':'s.student=?'
 s.inbox=all('SELECT s.id,s.prompt,s.status,s.created,p.name FROM submissions s JOIN profiles p ON p.user=s.student WHERE '+scope+' ORDER BY s.id DESC',...u.role==='admin'?[]:[u.id])
}
export function validateAudio(data,seconds,check){
 check(typeof data==='string','Record your response first.')
 const a=Buffer.from(data,'base64')
 check(a.length>8000&&a.length<=44+32000*seconds&&a.length%2===0&&a.toString('latin1',0,4)==='RIFF'&&a.toString('latin1',8,16)==='WAVEfmt '&&a.toString('latin1',36,40)==='data'&&a.readUInt32LE(4)===a.length-8&&a.readUInt32LE(40)===a.length-44&&a.readUInt32LE(16)===16&&a.readUInt16LE(20)===1&&a.readUInt16LE(22)===1&&a.readUInt32LE(24)===16000&&a.readUInt16LE(34)===16,'Use a valid recording within the time limit.')
 return a
}
export async function responses(action,b,u,check){
 check(u,'Please sign in again.',401)
 check(Number.isInteger(b.id))
 if(['write','submit'].includes(action)){
 check(u.role==='student','Students only.',403)
 const p=one('SELECT * FROM prompts WHERE id=?',b.id)
 check(p&&typeof b.body==='string'&&b.body.length<=16000)
 const speaking=p.skill==='Speaking'
 if(action==='submit'){
 check(typeof b.request==='string'&&/^[a-zA-Z0-9-]{16,64}$/.test(b.request))
 const old=one('SELECT id FROM submissions WHERE student=? AND request=?',u.id,b.request)
 if(old)return old
 }
 if(!speaking){
 const version=one('SELECT version FROM response_drafts WHERE student=? AND prompt=?',u.id,p.id)?.version||0
 check(version===b.version,'Draft changed in another tab. Copy your text and reopen before saving.',409)
 }
 if(action==='write'){
 check(!speaking)
 const next=Math.max(Date.now(),b.version+1)
 run('INSERT OR REPLACE INTO response_drafts(student,prompt,body,version) VALUES(?,?,?,?)',u.id,p.id,b.body,next)
 return {version:next}
 }
 check(speaking?b.consent===true:b.body.trim().length>0,'Provide your response and consent before submitting.')
 check(one("SELECT count(*) n FROM submissions WHERE student=? AND created>=datetime('now','-1 day')",u.id).n<40,'Daily submission limit reached.',429)
 const audio=speaking?validateAudio(b.audio,p.seconds,check):null
 return tx(()=>{
 const id=run('INSERT INTO submissions(student,prompt,body,audio,request) VALUES(?,?,?,?,?)',u.id,p.id,b.body,audio,b.request).lastInsertRowid
 if(!speaking)run('DELETE FROM response_drafts WHERE student=? AND prompt=?',u.id,p.id)
 return {id}
 })
 }
 const row=one('SELECT * FROM submissions WHERE id=?',b.id)
 check(row&&(u.role==='admin'||u.role==='student'&&row.student===u.id||u.role==='teacher'&&one('SELECT 1 FROM enrollments WHERE teacher=? AND student=?',u.id,row.student)),'Submission unavailable.',403)
 if(action==='response'){
 const f=one('SELECT comments,ratings,updated FROM feedback WHERE submission=?',row.id)
 return {id:row.id,prompt:row.prompt,status:row.status,body:row.body,audio:row.audio?Buffer.from(row.audio).toString('base64'):null,feedback:f?{...f,ratings:JSON.parse(f.ratings)}:null,ai:JSON.parse(one('SELECT result FROM ai_reviews WHERE submission=?',row.id)?.result||'null')}
 }
 if(action==='assess'){
 check(u.role==='student'&&b.consent===true,'Explicit consent required.',403)
 return assess(row,one('SELECT * FROM prompts WHERE id=?',row.prompt),check)
 }
 if(action==='withdraw'){
 check(u.role==='student','Students only.',403)
 run('DELETE FROM submissions WHERE id=?',b.id)
 return {}
 }
 check(action==='review'&&u.role!=='student','Staff only.',403)
 check(['Returned','Revise'].includes(b.status)&&typeof b.comments==='string'&&b.comments.trim()&&b.comments.length<=6000&&Array.isArray(b.ratings)&&b.ratings.length===4&&b.ratings.every(n=>n===null||typeof n==='number'&&n>=0&&n<=9&&Number.isInteger(n*2)))
 return tx(()=>{
 run('INSERT OR REPLACE INTO feedback(submission,reviewer,comments,ratings) VALUES(?,?,?,?)',b.id,u.id,b.comments,JSON.stringify(b.ratings))
 run('UPDATE submissions SET status=? WHERE id=?',b.status,b.id)
 run('INSERT INTO audit(actor,event) VALUES(?,?)',u.id,b.status+' submission '+b.id)
 return {}
 })
}
