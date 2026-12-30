import {one,all,run,tx} from './db.js'
import {randomUUID} from 'node:crypto'
import {writeFileSync} from 'node:fs'
const questions=id=>all('SELECT * FROM questions WHERE drill=? ORDER BY id',id)
export function enrich(s,u){
 s.drills=all('SELECT id,title,skill,track,passage,audio,revision FROM drills WHERE published=1')
 for(const d of s.drills)d.items=all('SELECT prompt,choices FROM questions WHERE drill=? ORDER BY id',d.id)
 if(!u)return
 s.results=all('SELECT a.*,d.title,d.skill FROM attempts a JOIN drills d ON drill=d.id WHERE user=? ORDER BY a.id DESC LIMIT 100',u.id)
 s.drafts=all('SELECT * FROM drafts WHERE user=?',u.id)
 s.cards=all('SELECT * FROM reviews WHERE user=? AND id IN (SELECT MAX(id) FROM reviews WHERE user=? GROUP BY lesson)',u.id,u.id)
 if(u.role==='student')return
 const filter=u.role==='admin'?'':' WHERE owner='+Number(u.id)
 s.templates=all("SELECT id,title,passage,track FROM drills WHERE owner IS NULL AND skill='Listening' AND published=0")
 for(const d of s.templates)d.items=questions(d.id)
 s.bank=all('SELECT * FROM drills'+filter)
 for(const d of s.bank)d.items=questions(d.id)
 s.editor=all('SELECT * FROM lessons'+filter)
}
export function review(user,lesson,correct){
 const last=one('SELECT gap,due FROM reviews WHERE user=? AND lesson=? ORDER BY id DESC LIMIT 1',user,lesson)
 const gap=correct?Math.min(60,last?.gap?last.gap*(last.due<=Date.now()?2:1):1):0
 run('INSERT INTO reviews(user,lesson,correct,gap,due) VALUES(?,?,?,?,?)',user,lesson,+correct,gap,Date.now()+(gap?gap*86400000:600000))
}
export function platform(path,b,u,check){
 const valid=(s,n=500)=>typeof s==='string'&&s.trim().length&&s.length<=n
 if(['draft','grade'].includes(path)){
 const d=one('SELECT * FROM drills WHERE published=1 AND id=?',b.id)
 check(d&&d.revision===b.rev,'This set changed. Refresh before continuing.',409)
 const qs=questions(d.id)
 check(Array.isArray(b.answers)&&b.answers.length===qs.length&&b.answers.every(a=>typeof a==='string'&&a.length<=250))
 if(path==='draft'){
 check(u,'Sign in to save.',401)
 run('INSERT OR REPLACE INTO drafts VALUES(?,?,?,?)',u.id,b.id,b.rev,JSON.stringify(b))
 return {}
 }
 const report=qs.map((q,j)=>({...q,response:b.answers[j],correct:q.solution.toLowerCase().split('|').map(x=>x.trim()).includes(b.answers[j].trim().toLowerCase())}))
 const score=report.filter(q=>q.correct).length
 if(u)tx(()=>{
 run('INSERT INTO attempts(user,drill,score,total,review) VALUES(?,?,?,?,?)',u.id,b.id,score,qs.length,JSON.stringify(report))
 run('DELETE FROM drafts WHERE user=? AND drill=?',u.id,b.id)
 })
 return {report,score}
 }
 check(u&&u.role!=='student','Staff only',403)
 const lesson=path==='course',table=lesson?'lessons':'drills'
 const old=b.id?one('SELECT * FROM '+table+' WHERE id=?',b.id):null
 check(!b.id||old&&(old.owner===u.id||u.role==='admin'),'Access denied',403)
 check(valid(b.title,90)&&typeof b.published==='boolean')
 let fields
 if(lesson){
 check(['Foundation','Development','Advanced','Excellence'].includes(b.pathway)&&['Listening','Reading','Writing','Speaking','Vocabulary'].includes(b.skill))
 check(valid(b.chapter,80)&&valid(b.body,3500)&&valid(b.question)&&valid(b.explanation)&&valid(b.options)&&b.options.split('|').length>=2&&b.options.split('|').every(x=>x.trim())&&Number.isInteger(b.answer)&&b.answer>=0&&b.answer<b.options.split('|').length)
 fields={pathway:b.pathway,chapter:b.chapter,skill:b.skill,body:b.body,question:b.question,options:b.options,answer:b.answer,explanation:b.explanation,minutes:old?.minutes||5}
 }else{
 check(['Academic','General Training','Part 1','Part 2','Part 3','Part 4'].includes(b.track)&&valid(b.passage,16000))
 check(Array.isArray(b.items)&&b.items.length&&b.items.length<=40)
 for(const q of b.items)check(q&&valid(q.prompt)&&valid(q.evidence,1000)&&valid(q.solution,250)&&q.solution.split('|').every(x=>x.trim())&&typeof q.choices==='string'&&q.choices.length<=500&&(!q.choices||q.choices.split('|').includes(q.solution)),'Check the answer key and choices.')
 let audio=old?.audio||null
 if(b.file){
 const buf=Buffer.from(b.file,'base64')
 check(buf.length<=8000000&&buf.toString('ascii',0,4)==='RIFF'&&buf.toString('ascii',8,16)==='WAVEfmt '&&buf.readUInt16LE(20)===1&&buf.readUInt32LE(4)+8===buf.length,'Use a valid PCM WAV up to 8 MB.')
 audio=randomUUID()+'.wav'
 writeFileSync(new URL('./public/'+audio,import.meta.url),buf,{flag:'wx'})
 }
 const skill=b.track.startsWith('Part')?'Listening':'Reading'
 check(!b.published||skill==='Reading'||audio,'Attach a recording before publishing.')
 fields={skill,track:b.track,passage:b.passage,audio:skill==='Listening'?audio:null,revision:(old?.revision||0)+1}
 }
 return tx(()=>{
 Object.assign(fields,{title:b.title,published:+b.published})
 let id=b.id
 if(old)run('UPDATE '+table+' SET '+Object.keys(fields).map(k=>k+'=?').join(',')+' WHERE id=?',...Object.values(fields),id)
 else id=run('INSERT INTO '+table+' ('+Object.keys(fields)+',owner) VALUES('+Object.keys(fields).map(()=>'?').join(',')+',?)',...Object.values(fields),u.id).lastInsertRowid
 if(!lesson){
 run('DELETE FROM questions WHERE drill=?',id)
 for(const q of b.items)run('INSERT INTO questions(drill,prompt,choices,solution,evidence) VALUES(?,?,?,?,?)',id,q.prompt,q.choices,q.solution,q.evidence)
 }
 run('INSERT INTO audit(actor,event) VALUES(?,?)',u.id,'Edited '+table+' '+id)
 return {id}
 })
}
