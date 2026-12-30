const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
const vm=require('node:vm')
const get=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8')
const src=get('public/collins.js')
assert.doesNotMatch(src,/book-art|coReader|coPage|<iframe|\.pdf/i)
const root={}
const {books,lesson}=vm.runInNewContext(src.replace('return {library,reader,','return {books,lesson,library,reader,')+'\nCollins',{
  root,window:{scrollTo(){}},user:{id:1},page:'Learn',localStorage:{getItem(){return ''},setItem(){}},
  esc:v=>String(v??'').replaceAll('<','&lt;').replaceAll('>','&gt;'),
  $:s=>s==='.nativeCourse'?{querySelectorAll:()=>[],querySelector:()=>null,addEventListener(){}}:s==='#clUnit'||s==='#clStatus'||s==='#clSearch'?{}:null
})
assert.equal(books.length,3)
const files=new Set()
for(const b of books){
 const data=JSON.parse(get('materials/units/'+b.id+'.json'))
 assert.equal(data.length,b.total)
 assert.equal(b.sections.filter(s=>s.title.startsWith('Unit ')).length,12)
 assert.equal(b.sections.filter(s=>s.key).length,17)
 for(let p=1;p<=b.total;p++){
  assert.ok(data[p-1].length,b.skill+' blank '+p)
  assert.equal(b.parts.filter(a=>a.start<=p&&p<=a.end).length,1,b.skill+' navigation at '+p)
 }
 for(const section of b.sections.filter(s=>s.key)){
  const ref=data[section.key-1].find(q=>q.t==='h'&&q.v!=='Answer key')
  assert.ok(ref?.v.startsWith(section.title.split(' · ')[0]),b.skill+' key for '+section.title)
 }
 for(const item of data.flat()){
  if(item.ref){
   assert.match(item.ref,/^[012]-[1-9][0-9]?-[0-9]$/)
   const file=fs.readFileSync(path.join(__dirname,'../materials/units',item.ref+'.jpg'))
   assert.equal(file.readUInt16BE(0),0xffd8)
   files.add(item.ref)
  }
 }
 let fields=0
 for(const part of b.parts){
  root.innerHTML=''
  lesson(b,part,data,part.start)
  const html=root.innerHTML,msg=b.skill+' '+part.s.title+' '+part.name
  assert.match(html,/<article class="clContent">.+<\/article>/s,msg)
  assert.doesNotMatch(html,/undefined|<iframe|<embed|<object|class="coPage"|<img[^>]+book-art/,msg)
  const controls=Array.from(html.matchAll(/data-cl="([^"]+)"/g),m=>m[1]).filter(x=>/^\d+-/.test(x))
  if(part.s.key) assert.ok(controls.length,msg+' has no inputs')
  fields+=new Set(controls).size
  if(b.id===0&&part.s.key&&(part.start===part.s.exercise&&part.s.title.startsWith('Unit ')||part.start>=87))assert.match(html,/class="clSplit"/,msg)
  if(b.id===2&&(part.name==='Exam practice'||part.s.title==='Practice test'))assert.match(html,/class="clCount"/,msg)
 }
 console.log(b.skill,b.total,'source pages,',b.parts.length,'sections,',fields,'fields')
 if(b.id===1){
  const tracks=data.slice(87,97).flat().filter(q=>q.t==='h'&&/^Track /.test(q.v)).map(q=>+q.v.slice(6))
  const links=data.slice(6,87).flat().filter(b=>b.t==='track').map(b=>+b.v)
  assert.deepEqual([...new Set(links)],tracks)
  assert.deepEqual(tracks,Array.from({length:80},(_,i)=>i+1))
 }
}
console.log(files.size,'illustrations verified')
