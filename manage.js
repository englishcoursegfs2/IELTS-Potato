import {one,run,tx} from './db.js'
import {hash,token,digest} from './auth.js'
const [, ,cmd,email,role]=process.argv
if(cmd==='seed'&&process.env.DB_FILE==='data/dev.sqlite'){
 for(const role of ['student','teacher','admin']){
 const email=role+'@example.test'
 if(one('SELECT id FROM users WHERE email=?',email))continue
 const password=await hash(token())
 tx(()=>{const id=run('INSERT INTO users(email,password,role) VALUES(?,?,?)',email,password,role).lastInsertRowid
 run('INSERT INTO profiles(user,name) VALUES(?,?)',id,'Demo '+role)})
 }
}else if(cmd==='backup'){
 const {backup}=await import('node:sqlite')
 const {db}=await import('./db.js')
 await backup(db,'data/backup-'+Date.now()+'.sqlite')
}else{
 const u=one('SELECT id FROM users WHERE email=?',email||'')
 if(!u)throw Error('Register the account first')
 tx(()=>{
 if(cmd==='role'&&['admin','teacher','student'].includes(role)){
 run('UPDATE users SET role=? WHERE id=?',role,u.id)
 run('DELETE FROM enrollments WHERE teacher=? OR student=?',u.id,u.id)
 run('DELETE FROM sessions WHERE user=?',u.id)
 }else if(cmd==='reset'){
 const t=token()
 run("DELETE FROM sessions WHERE user=? AND kind='reset'",u.id)
 run("INSERT INTO sessions VALUES(?,?,?,'reset')",digest(t),u.id,Date.now()+900000)
 console.log('Private single-use recovery code (15 minutes):',t)
 }else throw Error('Use role EMAIL admin|teacher|student or reset EMAIL')
 run('INSERT INTO audit(event) VALUES(?)','operator '+cmd+' '+u.id+' '+(role||''))
 })
}
