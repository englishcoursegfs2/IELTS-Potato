import {DatabaseSync} from 'node:sqlite'
import {mkdirSync,readFileSync} from 'node:fs'
import {dirname} from 'node:path'
const file=process.env.DB_FILE||'data/academy.sqlite'
mkdirSync(dirname(file),{recursive:true})
export const db=new DatabaseSync(file)
db.exec('PRAGMA foreign_keys=ON; PRAGMA busy_timeout=5000; PRAGMA journal_mode=WAL')
export const one=(sql,...a)=>db.prepare(sql).get(...a), all=(sql,...a)=>db.prepare(sql).all(...a), run=(sql,...a)=>db.prepare(sql).run(...a)
export function tx(fn){
 db.exec('BEGIN IMMEDIATE')
 try{const result=fn();db.exec('COMMIT');return result}
 catch(e){db.exec('ROLLBACK');throw e}
}
tx(()=>{for(let i=one('PRAGMA user_version').user_version+1;i<=9;i++) db.exec(readFileSync(new URL('./migrations/00'+i+'.sql',import.meta.url),'utf8'))})

