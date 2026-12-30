const Collins=(()=>{
 const books=[
 ['Reading',136,'Friendship|Body and mind|Studying abroad|Science and technology at home|Back to nature|Communication|Business management|Young people’s rights|Community matters|British culture|Crime detection|Travel',[97,99,100,102,103,104,105,107,108,109,110,112,113,115,117,119,120],121],
 ['Speaking',136,'Family|Free time|Special occasions|Hometown|TV and radio|Weather|Studying|Work|Holidays and travel|Health|Important events|Possessions',[98,100,101,103,104,106,108,110,111,114,116,118,119,121,124,126,127],128],
 ['Writing',135,'Hobbies and interests|Education|Culture|Family|Tourism|Films|Technology|Happiness|The natural world|Places to live|Health|Transport',[89,91,92,94,95,96,97,99,100,102,104,105,106,107,109,111,112],113]
 ].map(([skill,total,titles,keys,gloss],id)=>{
  const units=titles.split('|'),sections=[{title:'Cover & contents',p:1},{title:'Introduction',p:3}]
  ;[7,13,19,25,27,33,39,45,47,53,59,65,67,73,79,85,87].forEach((p,j)=>{
   const u=j-Math.floor(j/4),review=j%4===3,test=j===16
   sections.push({p,title:test?'Practice test':review?'Review '+(j+1)/4:'Unit '+(u+1)+' · '+units[u],exercise:review||test?p:p+(id?5:4),key:keys[j]})
  })
  if(id===1)sections.push({title:'Audio scripts',p:88})
  sections.push({title:'Answer key',p:keys[0]},{title:'Glossary',p:gloss})
  if(id===1)sections.push({title:'Pronunciation chart',p:133})
  return {skill,total,sections,id}
 })
 const storage=(id,k)=>'collins.'+user.id+'.'+id+'.'+k
 const link=(id,p)=>'#'+page+'/Collins/'+id+'/'+p
 const slug=(b,s)=>s.title.replace(/^Unit \d+ · /,'')
 function outline(b){
  const result=[]
  for(const [j,s] of b.sections.entries()){
   const end=(b.sections[j+1]?.p||b.total+1)-1
   let parts=[[s.p,s.title]]
   if(s.title.startsWith('Unit ')){
    const middle=b.id===1?3:b.id===2&&[13,19,33].includes(s.p)?3:2
    parts=[[s.p,b.id?'Language':'Vocabulary'],[s.p+middle,'Skills'],[s.exercise,'Exam practice']]
   }else if(s.p===87&&b.id===0)parts=[[87,'Passage 1'],[91,'Passage 2'],[94,'Passage 3']]
   else if(s.p===87&&b.id===2)parts=[[87,'Task 1'],[88,'Task 2']]
   else if(s.title==='Answer key')parts=b.sections.filter(a=>a.key).map(a=>[a.key,a.title])
   else if(s.title==='Glossary'||s.title==='Audio scripts')parts=Array.from({length:Math.min(end,b.id===2?132:133)-s.p+1},(_,n)=>[s.p+n,'Section '+(n+1)])
   else if(s.p===1)parts=[[1,'About this course']]
   for(let n=0;n<parts.length;n++){
    const [start,name]=parts[n]
    const last=parts[n+1]?.[0]-1||end
    result.push({s,start,end:last,name})
   }
  }
  return result
 }
 for(const b of books){
  b.sections[0].title='Course guide'
  b.sections.push({title:'About this edition',p:b.total-2})
  b.parts=outline(b)
  b.find=p=>b.parts.find(a=>a.start<=p&&p<=a.end)
 }
 function library(){
  const practice=page==='Practice'
  return `<section class="coShelf"><small>COLLINS · A2+ / PRE-INTERMEDIATE</small><h2>Get Ready for IELTS</h2><p>${practice?'Practise by unit, revise three units at a time or try a complete practice test.':'Explore vocabulary, language and exam skills in 12 guided units per course.'}</p><div class="coGrid">${books.map(b=>{
   const {skill,id,sections}=b
   const last=user&&b.find(Number(localStorage.getItem(storage(id,'last'))))
   const start=practice?sections[2].exercise:7
   return `<article class="${skill}">${badge(skill)}<h3>${skill}</h3><a class="coStart" href="${link(id,start)}">${practice?'Start exercises':'Start learning'} →</a>
   ${last?'<a href="'+link(id,last.start)+'">Resume · '+esc(last.s.title)+'</a>':''}
   <details><summary>12 units · 4 reviews</summary>${sections.filter(s=>s.exercise).map(s=>'<a href="'+link(id,practice?s.exercise:s.p)+'">'+esc(s.title)+'</a>').join('')}</details>
   <a href="${link(id,practice?87:1)}">${practice?'Practice test':'Browse course'}</a></article>`
  }).join('')}</div></section>`
 }
 let stop=()=>{},session=0
 function reader(id,p){
  const b=books[id],part=b?.find(p)
  if(!part)return false
  if(!user){root.innerHTML='<section><h2>Get Ready for IELTS · '+b.skill+'</h2><p>Sign in to open this course.</p>'+btn('Sign in','login','primary')+'</section>';return true}
  const ticket=++session
  root.innerHTML='<section class="nativeCourse" role="status">Loading '+b.skill+'…</section>'
  api('collins',{id}).then(data=>{
   if(ticket===session)lesson(b,part,data,p)
  }).catch(e=>{if(ticket===session)root.innerHTML='<section><p>'+esc(e.message)+'</p>'+btn('Try again','retry','primary')+'</section>'})
  return true
 }
 const fieldName=(n,j,k=0)=>n+'-'+j+'-'+k
 function renderBlock(b,n,j,id){
  let count=0
  const key=fieldName(n,j)
  const {t,v}=b
  const inline=(s,table=false)=>String(s).split('___').map((x,i)=>i?'<input spellcheck="false" autocomplete="off" class="clGap" aria-label="Blank '+(count+1)+'" data-cl="'+fieldName(n,j,count++)+'">'+esc(x):esc(x)).join('')
  const number=s=>inline(s).replace(/^([0-9]{1,2}[a-z]?)\.?\s+/, '<b class="clNum">$1</b> ')
  const img='<img class="clVisual" src="/api/illustration/'+esc(b.ref)+'" alt="'+esc(v)+'" loading="lazy">'
  if(t==='snake')return '<p class="clSnake">'+esc(v)+'</p>'
  if(t==='crossword'){
   const grid=new Map()
   const clues=b.entries.map(({num,x,y,len,dir,clue},k)=>{
    const cells=[]
    for(let c=0;c<len;c++){
     const a=x+(dir==='across'?c:0),d=y+(dir==='down'?c:0),cell=d*15+a
     cells.push(cell)
     if(!grid.has(cell))grid.set(cell,'<span data-cell="'+cell+'">'+(c===0?'<sup>'+num+'</sup>':'')+'<b></b></span>')
    }
    return (b.entries[k-1]?.dir===dir?'':'<h3>'+dir[0].toUpperCase()+dir.slice(1)+'</h3>')+'<label>'+number(clue)+' <input class="clGap" data-letters="'+cells.join(',')+'" data-cl="'+fieldName(n,j,k)+'" placeholder="'+len+' letters" maxlength="'+(len+1)+'" spellcheck="false" autocomplete="off"></label>'
   })
   return '<div class="clPuzzle"><div class="clBoard" aria-hidden="true">'+Array.from({length:150},(_,i)=>grid.get(i)||'<i></i>').join('')+'</div><small role="status">Type your answers below to fill the grid.</small>'+clues.join('')+'</div>'
  }
  if(t==='fig')return '<figure>'+img+'</figure>'
  if(t==='stage')return '<div class="clStage">'+img+'<div>'+inline(v)+'</div></div>'
  if(t==='tree')return '<div class="clTree"><div>Bill &amp; Pat</div>↓<div>Anna &amp; Simon</div>↓<div>Andrew · Clare · Jon</div></div>'
  if(t==='contents')return '<div class="clIndex">'+books[id].sections.slice(1).map(s=>'<a href="'+link(id,s.p)+'">'+esc(s.title)+' →</a>').join('')+'</div>'
  if(t==='aim')return '<ul class="clAims">'+v.split(/\s*[•»]\s*/).filter(Boolean).map(s=>'<li>'+esc(s)+'</li>').join('')+'</ul>'
  if(t==='words')return '<div class="clBank">'+v.map(q=>'<span>'+esc(q)+'</span>').join('')+'</div>'
  if(t==='table')return '<div class="clTable"><table><caption>'+esc(v)+'</caption>'+b.rows.map((row,k)=>'<tr>'+row.map(c=>k?'<td>'+inline(c,true)+'</td>':'<th scope="col">'+esc(c)+'</th>').join('')+'</tr>').join('')+'</table></div>'
  if(t==='check')return '<label class="clCheck"><input type="checkbox" data-cl="'+key+'">'+esc(v)+'</label>'
  if(t==='task')return '<div class="clTask">'+number(v)+'</div>'
  if(t==='tip')return '<div class="clTip">'+esc(v)+'</div>'
  if(t==='step')return '<div class="clStep">'+inline(v)+'</div>'
  if(t==='h')return '<h3>'+esc(v)+'</h3>'
  if(t==='track')return '<button class="clTrack" data-track="'+esc(v)+'">Track '+esc(v)+' · Read transcript</button>'
  if(t==='gloss')return '<p class="clDefinition">'+esc(v).replace(/^(.+?) [-–—] /,'<b>$1</b> · ')+'</p>'
  if(t==='choice'){
   const compact=b.opts.every(x=>x.length<=9)
   return '<fieldset class="clChoice"><legend>'+number(v)+'</legend><div class="'+(compact?'compact':'')+'">'+b.opts.map((opt,a)=>'<label><input type="radio" name="cl'+key+'" data-cl="'+key+'" value="'+a+'">'+(compact||/^[ivx]+ /.test(opt)?'':'<b>'+String.fromCharCode(65+a)+'</b>')+'<span>'+esc(opt)+'</span></label>').join('')+'</div></fieldset>'
  }
  if(t==='answer'||t==='essay'){
   const essay=t==='essay'
   return '<label class="clWrite">'+(essay?'Your response · at least '+esc(v)+' words':number(v))+'<textarea rows="'+(essay?13:b.lines||2)+'" data-cl="'+key+'" placeholder="Write your answer…"></textarea>'+(essay?'<small class="clCount"></small>':'')+'</label>'
  }
  return '<p>'+number(v)+'</p>'
 }
 function lesson(b,part,data,p){
  const {id,skill,sections,parts}=b,{s,start,end}=part
  const key=k=>storage(id,k)
  const save=(k,v)=>localStorage.setItem(key(k),v)
  const read=k=>localStorage.getItem(key(k))||''
  const nav=(n,t)=>'<a href="'+link(id,n)+'">'+esc(t)+'</a>'
  const siblings=parts.filter(x=>x.s===s)
  const pos=parts.indexOf(part)
  const last=Number(read('work'))
  const appendix=['Glossary','Answer key','Audio scripts'].includes(s.title)
  const practice=s.exercise===start
  const glossary=sections.find(x=>x.title==='Glossary').p
  const sectionLinks=sections.map(x=>'<option value="'+x.p+'" '+(s===x?'selected':'')+'>'+esc(x.title)+'</option>').join('')
  const options=appendix?'<select aria-label="Reference section" id="clSub">'+siblings.map(x=>'<option value="'+x.start+'" '+(x===part?'selected':'')+'>'+esc(x.name)+'</option>').join('')+'</select>':siblings.length>1?siblings.map((x,j)=>'<a class="'+(x===part?'active':'')+'" href="'+link(id,x.start)+'" '+(x===part?'aria-current="page"':'')+'>'+(j+1)+' · '+esc(x.name)+'</a>').join(''):''
  const label=s.title.startsWith('Unit ')?s.title.split(' · ')[0]:s.title
  const heading=slug(b,s)
  const items=(from,to)=>data.slice(from-1,to).flatMap((blocks,k)=>blocks.map((block,j)=>({block,n:from+k,j})))
  const renderItems=arr=>arr.map(({block,n,j})=>renderBlock(block,n,j,id)).join('')
  const all=items(start,end)
  const aim=all.filter(x=>x.block.t==='aim')
  const body=all.filter(x=>x.block.t!=='aim')
  let content=renderItems(body)
  if(id===0&&[11,17,23,31,37,43,51,57,63,71,77,83,87,91,94].includes(start)){
   const practiceTest=start>=87
   const firstPassage={11:'',17:'The body',23:'',31:'Cupcakes are',37:'The many uses',43:'One criticism',51:'Setting up',57:'Participating in',63:'The importance of community',71:'Is this the end',77:'Investigating a crime',83:''}[start]
   const split=practiceTest?body.findIndex(x=>/^QUESTIONS/i.test(x.block.v)):body.findIndex(x=>x.n>start||firstPassage&&x.block.v.startsWith(firstPassage))
   const check=body.findIndex(x=>/^Progress check/i.test(x.block.v))
   const first=body.slice(0,split),second=body.slice(split,check<0?undefined:check)
   let [passage,questions]=practiceTest?[first,second]:[second,first]
   if(start===37){
    passage=second.filter(x=>x.n===37)
    questions=first.concat(second.filter(x=>x.n===38))
   }
   if(start===43){
    const isPassage=x=>x.n===43?(x.j>=7&&x.j<=9||x.j>=13):(x.j<3||x.j>=6)
    const main=body.slice(0,check)
    passage=main.filter(isPassage)
    questions=main.filter(x=>!isPassage(x))
   }
   if(split>0&&passage.length&&questions.length){
    content='<div class="clSplit"><div tabindex="0"><h3>Passage</h3>'+renderItems(passage)+'</div><div tabindex="0"><h3>Questions</h3>'+renderItems(questions)+'</div></div>'+(check<0?'':renderItems(body.slice(check)))
   }
  }
  const markable=s.key&&body.some(x=>x.block.t==='task'&&/\b(underline|cross out|circle)\b/i.test(x.block.v))
  const context=()=>s.key?'<button id="clKey">Answer key</button>':last&&appendix?nav(last,'Return to unit'):''
  const foot=part.end<b.total?parts[pos+1]:null
  const legacy=Array.from({length:end-start+1},(_,i)=>start+i).filter(n=>read('notes'+n)||read('done'+n)==='1')
  const legacyHtml=legacy.length?'<details><summary>Previous notes & progress</summary>'+legacy.map(n=>'<p class="prose">'+esc(read('notes'+n))+(read('done'+n)==='1'?' ✓':'')+'</p>').join('')+'</details>':''
  root.innerHTML=`<div class="nativeCourse ${skill}">
    <div class="clTop"><a href="#${page}">← ${page}</a><b>Collins · ${skill}</b><select aria-label="Choose unit" id="clUnit">${sectionLinks}</select><span id="clStatus" role="status"></span></div>
    <div class="clMain ${content.includes('clSplit')?'clWide':''}">
    <div class="clIntro"><small>GET READY FOR IELTS · A2+ ${label===heading?'':' / '+esc(label.toUpperCase())}</small>
    <h1>${esc(heading)}</h1>${renderItems(aim)}</div>
    <div class="clTabs">${options}<div class="clRefs">${context()}${id===1&&s.key?'<button id="clScripts">Scripts</button>':''}${s.key?nav(glossary,'Glossary'):''}</div></div>
    ${appendix?'<input type="search" id="clSearch" placeholder="Find in '+esc(s.title.toLowerCase())+'…" aria-label="Search reference"><div id="clMatches"></div>':''}
    ${id===1&&s.key?'<div class="clVoice"><button class="primary" id="coMic">Record answer</button><audio hidden controls></audio><a hidden id="coExport" download="speaking-'+start+'.webm">Download</a><small>Original audio unavailable. Use Scripts to read along.</small></div>':''}
    ${markable?'<div class="clVoice"><button id="clMarker" aria-pressed="false">Mark words</button><small>Turn on to mark or unmark words in the text. You can also use the arrow keys and Space.</small></div>':''}
    <article class="clContent">${content}</article>
    ${legacyHtml}
    ${s.key?'<details class="clExtra"><summary>Additional answers & notes</summary><label>Saved in this browser<textarea rows="6" data-cl="extra-'+start+'"></textarea></label></details>':''}
    <div class="clBottom">${pos?nav(parts[pos-1].start,'← Previous'):''}${s.key?'<label class="clCheck"><input type="checkbox" data-cl="complete-'+start+'"> Mark complete</label>':''}${foot?nav(foot.start,'Next · '+(foot.s===s?foot.name:foot.s.title)+' →'):nav(1,'Course guide')}</div>
    </div></div>`
  window.scrollTo(0,0)
  const host=$('.nativeCourse')
  if(s.key)save('work',start)
  save('last',start)
  $('#clUnit').onchange=e=>location.hash=link(id,+e.target.value)
  if($('#clSub'))$('#clSub').onchange=$('#clUnit').onchange
  const search=(el,arr,result)=>{
   el.oninput=()=>{
    const term=el.value.trim().toLowerCase()
    if(!term){result.innerHTML='';return}
    const found=arr.filter(x=>String(x.block.v).toLowerCase().includes(term))
    result.innerHTML='<strong>'+found.length+' matches</strong>'+found.slice(0,60).map(x=>'<p>'+nav(x.n,x.block.v)+'</p>').join('')
   }
  }
  if(appendix)search($('#clSearch'),items(s.p,siblings.at(-1).end),$('#clMatches'))
  function reference(title,from,to){
   const refs=items(from,to)
   modal(title,'<article class="clContent clRef">'+renderItems(refs)+'</article>')
   dialog.scrollTop=0
  }
  function transcript(track){
   const entries=items(88,97)
   const tracks=entries.filter(x=>x.block.t==='h'&&/^Track /.test(x.block.v))
   const options=tracks.map(({block})=>'<option value="'+esc(block.v)+'">'+esc(block.v)+'</option>').join('')
   modal('Audio scripts','<article class="clContent clRef"><label>Transcript<select id="clTrackSelect">'+options+'</select></label><section id="clTranscript"></section></article>')
   const picker=$('#clTrackSelect')
   if(track)picker.value='Track '+track
   const show=()=>{
    const start=entries.findIndex(x=>x.block.v===picker.value)
    const end=entries.findIndex((x,k)=>k>start&&x.block.t==='h')
    $('#clTranscript').innerHTML=renderItems(entries.slice(start+1,end<0?undefined:end))
    dialog.scrollTop=0
   }
   picker.onchange=show
   show()
  }
  if($('#clKey'))$('#clKey').onclick=()=>{
   const entry=b.find(s.key)
   reference('Answer key · '+s.title,s.key,entry.end)
  }
  if($('#clScripts'))$('#clScripts').onclick=()=>transcript(host.querySelector('[data-track]')?.dataset.track||data.slice(s.p-1,siblings.at(-1).end).flat().find(q=>q.t==='track')?.v)
  host.querySelectorAll('[data-track]').forEach(el=>el.onclick=()=>transcript(el.dataset.track))
  const updateCount=el=>{
   if(el.nextElementSibling?.classList.contains('clCount'))el.nextElementSibling.textContent=(el.value.match(/\S+/g)||[]).length+' words'
  }
  const fields=host.querySelectorAll('[data-cl]')
  for(const el of fields){
   const v=read('field.'+el.dataset.cl)
   if(el.type==='checkbox')el.checked=v==='1'
   else if(el.type==='radio')el.checked=v===el.value
   else el.value=v
   updateCount(el)
  }
  const status=$('#clStatus')
  if(s.key)status.textContent='Saved locally'
  host.addEventListener('input',e=>{
   const el=e.target
   if(!el.hasAttribute('data-cl'))return
   try{save('field.'+el.dataset.cl,el.type==='checkbox'?+el.checked:el.value);status.textContent='Saved locally'}
   catch{status.textContent='Storage full · copy your answer'}
   updateCount(el)
  })
  const marker=$('#clMarker')
  if(marker){
   const slot='marked.'+start,marks=new Set(read(slot).split(',').filter(Boolean))
   const article=host.querySelector('article.clContent')
   let tokens=[],active=false,focus=0
   function prepareWords(){
    if(tokens.length)return
    const walker=document.createTreeWalker(article,NodeFilter.SHOW_TEXT)
    const nodes=[]
    for(let node;node=walker.nextNode();){
     if(node.parentElement.closest('button,small,legend,label,textarea,.clNum,h3')||!/\p{L}/u.test(node.data))continue
     nodes.push(node)
    }
    for(const node of nodes){
     const fragment=document.createDocumentFragment()
     for(const word of node.data.split(/([\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*)/u)){
      if(!/\p{L}/u.test(word)){fragment.append(word);continue}
      const token=document.createElement('span')
      token.dataset.word=String(tokens.length)
      token.textContent=word
      token.classList.toggle('marked',marks.has(token.dataset.word))
      fragment.append(token)
      tokens.push(token)
     }
     node.replaceWith(fragment)
    }
   }
   if(marks.size)prepareWords()
   marker.onclick=()=>{
    active=!active
    prepareWords()
    marker.setAttribute('aria-pressed',String(active))
    marker.textContent=active?'Finish marking':'Mark words'
    article.classList.toggle('marking',active)
    for(const token of tokens){
     if(active){token.setAttribute('role','button');token.setAttribute('aria-pressed',String(marks.has(token.dataset.word)))}
     else{token.removeAttribute('role');token.removeAttribute('aria-pressed');token.removeAttribute('tabindex')}
    }
    if(active&&tokens.length)tokens[focus].tabIndex=0
   }
   article.addEventListener('click',e=>{
    const el=e.target,id=el.dataset.word
    if(!active||id==null)return
    tokens[focus].tabIndex=-1
    focus=+id
    el.tabIndex=0
    if(marks.has(id))marks.delete(id)
    else marks.add(id)
    el.classList.toggle('marked',marks.has(id))
    el.setAttribute('aria-pressed',String(marks.has(id)))
    try{save(slot,[...marks].join(','));status.textContent='Saved locally'}catch{status.textContent='Storage full'}
   })
   article.addEventListener('keydown',e=>{
    const id=e.target.dataset.word
    if(!active||id==null)return
    if(e.key==='Enter'||e.key===' '){e.preventDefault();e.target.click()}
    if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
     e.preventDefault()
     tokens[focus].tabIndex=-1
     focus=(+id+(e.key==='ArrowRight'?1:-1)+tokens.length)%tokens.length
     tokens[focus].tabIndex=0
     tokens[focus].focus()
    }
   })
  }
  const board=host.querySelector('.clPuzzle')
  if(board){
   const paint=()=>{
    const letters=new Map(),conflicts=new Set()
    for(const el of board.querySelectorAll('[data-letters]')){
     const text=el.value.replace(/\s/g,'').toUpperCase()
     el.dataset.letters.split(',').forEach((cell,i)=>{
      if(!text[i])return
      if(letters.has(cell)&&letters.get(cell)!==text[i])conflicts.add(cell)
      letters.set(cell,text[i])
     })
    }
    for(const box of board.querySelectorAll('[data-cell]')){
      box.querySelector('b').textContent=letters.get(box.dataset.cell)||''
      box.classList.toggle('conflict',conflicts.has(box.dataset.cell))
    }
    board.querySelector('small').textContent=conflicts.size?'Check the highlighted letters where answers cross.':'Type your answers below to fill the grid.'
   }
   board.addEventListener('input',paint)
   paint()
  }
  if($('#coMic'))record()
 }
 function record(){
  const mic=$('#coMic'),audio=$('.nativeCourse audio'),download=$('#coExport')
  let stream,rec,url,closed=false
  const release=()=>stream?.getTracks().forEach(t=>t.stop())
  stop=()=>{closed=true;release();if(url)URL.revokeObjectURL(url)}
  mic.onclick=async()=>{
   if(rec?.state==='recording'){rec.stop();return}
   mic.disabled=true
   try{
    stream=await navigator.mediaDevices.getUserMedia({audio:true})
    if(closed)return release()
    rec=new MediaRecorder(stream)
    const chunks=[]
    rec.ondataavailable=e=>chunks.push(e.data)
    rec.onstop=()=>{
     release();if(closed)return
     if(url)URL.revokeObjectURL(url)
     url=URL.createObjectURL(new Blob(chunks,{type:rec.mimeType}))
     audio.src=download.href=url;audio.hidden=download.hidden=false
     download.textContent='Download before leaving this page'
     mic.textContent='Record again'
    }
    rec.start();mic.textContent='Stop recording'
   }catch{release();toast('Microphone unavailable. Check your browser permissions.')}
   finally{mic.disabled=false}
  }
 }
 return {library,reader,close(){session++;stop();stop=()=>{}}}
})()
