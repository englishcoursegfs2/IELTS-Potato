import test from 'node:test'
import assert from 'node:assert/strict'
process.env.DB_FILE=':memory:'
process.env.AI_KEY='test'
process.env.AI_MODEL='test'
process.env.AI_URL='https://example.invalid/chat'
process.env.AI_QUOTA='2'
const {responses,responseState}=await import('./responses.js')
const {run}=await import('./db.js')
const check=(ok,message)=>{if(!ok)throw Error(message)}
const student={role:'student',id:1,track:'Academic'},admin={role:'admin',id:2}
test('Combined writing score, consent and provider contract (stubbed)',async()=>{
 run("INSERT INTO users(email,password,role) VALUES('a','disabled','student'),('b','disabled','admin')")
 const original=global.fetch
 try{
 for(const id of [1,3]){
 const {id:submission}=await responses('submit',{id,body:'A response in the test environment.',version:0,request:'contractTestCase'+id},student,check)
 await responses('review',{id:submission,status:'Returned',comments:'Reviewed',ratings:Array(4).fill(id===1?6:9)},admin,check)
 }
 const s={}
 responseState(s,student)
 assert.equal(s.writingEstimate,8)
 await assert.rejects(responses('assess',{id:1},student,check),/consent/)
 global.fetch=async()=>({ok:false})
 await assert.rejects(responses('assess',{id:1,consent:true},student,check),/unavailable/)
 global.fetch=async(url,o)=>{
 assert.equal(url,process.env.AI_URL)
 assert(!o.body.includes('student@'))
 const content=JSON.stringify({ratings:[5,6,7,8],strengths:'test',improvements:'test',revision:'test',correction:'test',exercise:'test'})
 return {ok:true,json:async()=>({choices:[{message:{content}}]})}
 }
 await responses('assess',{id:1,consent:true},student,check)
 assert.equal((await responses('response',{id:1},student,check)).ai.ratings.length,4)
 await assert.rejects(responses('assess',{id:2,consent:true},student,check),/limit/)
 }finally{global.fetch=original}
})