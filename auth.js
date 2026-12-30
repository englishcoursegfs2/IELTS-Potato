import {randomBytes,scrypt,timingSafeEqual,createHash} from 'node:crypto'
import {promisify} from 'node:util'
export const token=()=>randomBytes(32).toString('hex')
export const digest=t=>createHash('sha256').update(t).digest('hex')
export async function hash(password,salt=token()){
 const key=await promisify(scrypt)(password,salt,64,{N:131072,r:8,p:1,maxmem:160*1024*1024})
 return salt+':'+key.toString('hex')
}
export async function matches(password,stored){
 const result=await hash(password,stored?.split(':')[0])
 return !!stored&&timingSafeEqual(Buffer.from(result),Buffer.from(stored))
}
