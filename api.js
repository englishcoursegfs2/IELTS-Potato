import {readFile as readCourse} from 'node:fs/promises'
import {planningState,planningAction,saveGoals} from './planning.js'
import {current,examAPI,examState} from './exams.js'
import {responseState,responses} from './responses.js'
import {enrich,review,platform} from './platform.js'
import {one,all,run,tx} from './db.js'
import {hash,matches,digest,token} from './auth.js'
export function check(ok,message='Check the submitted fields.',status=400){
 if(!ok)throw Object.assign(Error(message),{status})
}
const limits=new Map()
setInterval(()=>{for(const [k,v] of limits)if(v.until<Date.now())limits.delete(k)},60000).unref()
function limit(k,max){
 let v=limits.get(k)
 if(!v||v.until<Date.now())limits.set(k,v={count:0,until:Date.now()+60000})
 check(++v.count<=max,'Too many requests. Try again in one minute.',429)
}
const profile='SELECT id,name,email,role,track,target,exam,focus,minutes FROM users JOIN profiles ON profiles.user=id '
const name=s=>typeof s==='string'&&s.trim().length>=1&&s.length<=48
export async function api(path,b,req,res,secure){
 const sid=digest(req.headers.cookie?.match(/(?:^|; )potato=([a-f0-9]{64})/)?.[1]||'')
 const u=one(profile+"JOIN sessions s ON s.user=id WHERE token=? AND expires>? AND kind='session'",sid,Date.now())
 const cookie=(t,seconds)=>res.setHeader('Set-Cookie','potato='+t+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+seconds+(secure?'; Secure':''))
 const ip=req.socket.remoteAddress
 limit(ip,240)
 if(path==='collins'||path.startsWith('illustration/')){
 check(u,'Please sign in.',401)
 if(path==='collins'){
 check([0,1,2].includes(b.id),'Unknown course',404)
 return JSON.parse(await readCourse(new URL('./materials/units/'+b.id+'.json',import.meta.url),'utf8'))
 }
 const ref=path.slice('illustration/'.length)
 check(/^[012]-[1-9][0-9]?-[0-9]$/.test(ref),'Unknown figure',404)
 return readCourse(new URL('./materials/units/'+ref+'.jpg',import.meta.url))
 }
 if(path.startsWith('book-art/')){
 check(u,'Please sign in.',401)
 const image=one('SELECT png FROM book_art WHERE ref=?',path.slice(9))
 check(image,'Image unavailable.',404)
 return image.png
 }
 if(path.startsWith('mock-'))return examAPI(path,b,u,check)
 const sitting=current(u)
 if(sitting){
 if(path==='state')return {user:u,lessons:[],sitting}
 check(path==='logout','Finish the current test before using other features.',409)
 }
 if(['diagnostic','schedule'].includes(path))return planningAction(path,u,b,check)
 if(['write','submit','response','assess','withdraw','review'].includes(path))return responses(path,b,u,check)
 if(path==='state'){
 const state={user:u||null,lessons:all('SELECT id,title,minutes,skill,pathway,chapter,body,question,options FROM lessons WHERE published=1')}
 planningState(state,u);examState(state,u);responseState(state,u);enrich(state,u);if(!u)return state
 state.done=all('SELECT lesson,completed FROM progress WHERE user=? ORDER BY completed DESC',u.id)
 state.saved=all('SELECT lesson FROM saved WHERE user=?',u.id).map(x=>x.lesson)
 if(u.role==='admin'){
 state.people=all('SELECT id,name,role,created,(SELECT count(*) FROM progress WHERE user=id) total FROM users JOIN profiles ON user=id ORDER BY id DESC')
 state.links=all('SELECT * FROM enrollments')
 state.events=all('SELECT event,created FROM audit ORDER BY id DESC LIMIT 12')
 state.catalog=all('SELECT id,title,published FROM lessons')
 }else if(u.role==='teacher')state.people=all('SELECT id,name,(SELECT count(*) FROM progress WHERE user=id) total FROM enrollments JOIN users ON student=id JOIN profiles ON user=id WHERE teacher=?',u.id)
 return state
 }
 if(['draft','grade','bank','course'].includes(path)){check(path!=='grade'||!b.record||u,'Session expired',401);return platform(path,b,u,check)}
 if(path==='recall'){
 check(u||!b.record,'Please sign in again.',401)
 check(Number.isInteger(b.id)&&typeof b.word==='string'&&b.word.trim()&&b.word.length<=90)
 const l=one("SELECT title FROM lessons WHERE id=? AND published=1 AND skill='Vocabulary'",b.id)
 check(l)
 const correct=l.title.toLowerCase()===b.word.trim().toLowerCase()
 if(u)tx(()=>{
 run('INSERT INTO learning_log(student,lesson,correct) VALUES(?,?,?)',u.id,b.id,+correct)
 review(u.id,b.id,correct)
 if(correct)run('INSERT OR IGNORE INTO progress(user,lesson) VALUES(?,?)',u.id,b.id)
 })
 return {correct}
 }
 if(path==='logout'){run('DELETE FROM sessions WHERE token=?',sid);cookie('',0);return {}}
 if(['login','register','reset'].includes(path)){
 limit(ip+'auth',16)
 check(typeof b.password==='string'&&b.password.length>=12&&b.password.length<=128,'Use 12 to 128 characters.')
 const email=String(b.email).trim().toLowerCase()
 if(path==='reset'){
 const code=digest(String(b.code))
 const password=await hash(b.password)
 return tx(()=>{
 const row=one("SELECT user FROM sessions WHERE token=? AND kind='reset' AND expires>?",code,Date.now())
 check(row,'Invalid or expired recovery code.')
 run('UPDATE users SET password=? WHERE id=?',password,row.user)
 run('DELETE FROM sessions WHERE user=?',row.user)
 return {}
 })
 }
 check(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)&&email.length<=254)
 limit('email'+email,8)
 const old=one('SELECT id,password FROM users WHERE email=?',email)
 if(path==='login')check(await matches(b.password,old?.password),'Email or password incorrect.',401)
 else check(name(b.name))
 const password=path==='register'?await hash(b.password):old.password
 const t=token()
 tx(()=>{
 let id=old?.id
 if(path==='register'){
 check(!one('SELECT id FROM users WHERE email=?',email),'Unable to register. Try signing in.',409)
 id=run('INSERT INTO users(email,password) VALUES(?,?)',email,password).lastInsertRowid
 run('INSERT INTO profiles(user,name) VALUES(?,?)',id,b.name.trim())
 }else check(one('SELECT id FROM users WHERE id=? AND password=?',id,password))
 run('DELETE FROM sessions WHERE expires<=? OR token=?',Date.now(),sid)
 run("INSERT INTO sessions VALUES(?,?,?,'session')",digest(t),id,Date.now()+604800000)
 })
 cookie(t,604800)
 return {}
 }
 check(u||(path==='answer'&&!b.record),'Please sign in to continue.',401)
 if(path==='profile'){
 check(typeof b.exam==='string'&&name(b.name)&&['Academic','General Training'].includes(b.track)&&['Listening','Reading','Writing','Speaking',''].includes(b.focus))
 check([15,30,45,60].includes(b.minutes)&&(!b.exam||(/^\d{4}-\d\d-\d\d$/.test(b.exam)&&Number.isFinite(Date.parse(b.exam)))))
 check(b.target===null||(typeof b.target==='number'&&b.target>=1&&b.target<=9&&Number.isInteger(b.target*2)))
 tx(()=>{saveGoals(u,b,check)
 run('UPDATE profiles SET name=?,track=?,focus=?,minutes=?,target=?,exam=? WHERE user=?',b.name.trim(),b.track,b.focus,b.minutes,b.target,b.exam||null,u.id)})
 }else if(path==='answer'||path==='save'){
 const l=one('SELECT * FROM lessons WHERE published=1 AND id=?',b.id)
 check(l)
 if(path==='save'){
 check(l.skill==='Vocabulary')
 run(b.save?'INSERT OR IGNORE INTO saved VALUES(?,?)':'DELETE FROM saved WHERE user=? AND lesson=?',u.id,l.id)
 }else{
 check(Number.isInteger(b.answer)&&b.answer>=0&&b.answer<l.options.split('|').length)
 const correct=l.answer===b.answer
 if(u)run('INSERT INTO learning_log(student,lesson,correct) VALUES(?,?,?)',u.id,l.id,+correct)
 if(u&&l.skill==='Vocabulary')review(u.id,l.id,correct)
 if(correct&&u)run('INSERT OR IGNORE INTO progress(user,lesson) VALUES(?,?)',u.id,l.id)
 return {correct,explanation:l.explanation}
 }
 }else{
 check(u.role==='admin','Access denied.',403)
 tx(()=>{
 let event
 if(path==='assign'){
 check(one("SELECT id FROM users WHERE id=? AND role='student'",b.student))
 if(b.teacher)check(one("SELECT id FROM users WHERE id=? AND role='teacher'",b.teacher))
 run('DELETE FROM enrollments WHERE student=?',b.student)
 if(b.teacher)run('INSERT INTO enrollments VALUES(?,?)',b.teacher,b.student)
 event='Assigned student '+b.student+' to '+(b.teacher||'no teacher')
 }else if(path==='publish'){
 check(typeof b.published==='boolean'&&run('UPDATE lessons SET published=? WHERE id=?',+b.published,b.id).changes)
 event=(b.published?'Published':'Withdrew')+' lesson '+b.id
 }else check(false,'Unknown route',404)
 run('INSERT INTO audit(actor,event) VALUES(?,?)',u.id,event)
 })
 }
 return {}
}
