import {one,all,run} from './db.js'
const skills=['Listening','Reading','Writing','Speaking']
const today=()=>one("SELECT date('now','localtime') day").day
const checkDay=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d)&&Number.isFinite(Date.parse(d))&&new Date(d).toISOString().slice(0,10)===d
export function saveGoals(u,b,check){
 if(!b.duration)return
 const estimate=b.estimate
 check(Number.isInteger(b.duration)&&b.duration>=1&&b.duration<=730)
 check(['','Beginner','Intermediate','Advanced'].includes(b.level)&&['',...skills].includes(b.strongest))
 check(!b.strongest||b.strongest!==b.focus,'Choose different strongest and focus skills.')
 check(['','University admission','Scholarship','Immigration','Professional registration','Career','Personal achievement'].includes(b.reason))
 check(estimate===null||typeof estimate==='number'&&estimate>=0&&estimate<=9&&Number.isInteger(estimate*2))
 check(!b.exam||checkDay(b.exam),'Choose a valid exam date.')
 const start=one('SELECT start FROM goals WHERE student=?',u.id)?.start
 run('INSERT OR REPLACE INTO goals VALUES(?,?,?,?,?,?,?)',u.id,b.level,estimate,b.strongest,b.reason,b.duration,b.restart||!start?today():start)
}
export function planningState(s,u){
 if(u?.role!=='student')return
 s.plan={
 today:today(),goal:one('SELECT * FROM goals WHERE student=?',u.id)||{duration:30,start:today()},
 changes:all('SELECT day,lesson,action,destination FROM calendar WHERE student=?',u.id),
 quiz:all('SELECT id,skill,question,options FROM diagnostic_questions ORDER BY id'),
 history:all('SELECT result,created FROM diagnostics WHERE student=? ORDER BY id DESC LIMIT 10',u.id).map(d=>({...d,result:JSON.parse(d.result)})),
 log:all("SELECT l.lesson,q.skill,l.correct,date(l.created,'localtime') day FROM learning_log l JOIN lessons q ON q.id=l.lesson WHERE student=? AND l.created>=datetime('now','-31 days') ORDER BY l.id DESC",u.id),
 ratings:all("SELECT p.skill,f.ratings FROM submissions s JOIN prompts p ON p.id=s.prompt JOIN feedback f ON f.submission=s.id WHERE s.student=? AND s.status='Returned' ORDER BY s.id DESC LIMIT 20",u.id),
 scores:all("SELECT e.track,e.plan,r.stage,r.score,r.total FROM exam_sections r JOIN sittings s ON r.sitting=s.id JOIN exams e ON e.id=s.exam WHERE s.student=? AND s.finished IS NOT NULL AND r.score IS NOT NULL ORDER BY s.id DESC LIMIT 20",u.id).map(x=>({skill:JSON.parse(x.plan)[x.stage].skill,score:x.score,total:x.total}))
 }
}
export function planningAction(path,u,b,check){
 check(u,'Please sign in.',401)
 check(u.role==='student','Students only.',403)
 if(path==='diagnostic'){
 const qs=all('SELECT * FROM diagnostic_questions ORDER BY id')
 check(Array.isArray(b.answers)&&b.answers.length===qs.length&&b.answers.every(a=>Number.isInteger(a)&&a>=0&&a<3),'Answer all questions.')
 const result=qs.map((q,j)=>({skill:q.skill,correct:b.answers[j]===q.answer,selected:b.answers[j],answer:q.answer,reason:q.reason}))
 run('INSERT INTO diagnostics(student,result) VALUES(?,?)',u.id,JSON.stringify(result))
 return {result}
 }
 check(checkDay(b.day)&&b.day>=today()&&Number.isInteger(b.lesson)&&one('SELECT id FROM lessons WHERE id=? AND published=1',b.lesson))
 if(b.action==='undo'){
 run('DELETE FROM calendar WHERE student=? AND day=? AND lesson=?',u.id,b.day,b.lesson)
 return {}
 }
 check(b.action==='skip'||b.action==='move'&&checkDay(b.destination)&&b.destination>b.day,'Select a later date.')
 run('INSERT OR REPLACE INTO calendar VALUES(?,?,?,?,?)',u.id,b.day,b.lesson,b.action,b.action==='move'?b.destination:null)
 return {}
}
