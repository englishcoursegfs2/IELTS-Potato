const independentCollection='Independent Practice · Vol. 01'
const isIndependent=e=>e?.collection===independentCollection||e?.title?.startsWith(independentCollection+' · ')===true
function bookLibrary(practice=false){
 const papers=state.tests.filter(t=>t.collection&&isIndependent(t)===practice)
 const publications=[...new Set(papers.map(t=>t.collection))]
 return publications.map(name=>{
  const books=papers.filter(e=>e.collection===name),skill=practice?'Reading':'Listening'
  return `<section class="bookShelf ${skill}"><div class="line">${badge(skill)}<h2 class="grow">${esc(name)}</h2></div><p>${practice?'Timed practice · Reading, Writing and Speaking. Reading includes a score and Indonesian explanations after submission.':'Reading with answer keys. Listening uses the supplied transcripts without audio.'}</p>${[...new Set(books.map(e=>e.book_number))].map(n=>`<div class="paper"><b>${practice?'Set':'Test'} ${n}</b><div class="wrap">${books.filter(e=>e.book_number===n).map(e=>btn(e.plan[0].skill==='Listening'?'Transcript':e.plan[0].skill,'briefExam:'+e.id,'soft')).join('')}</div></div>`).join('')}</section>`
 }).join('')
}
function sittingHistory(practice=false){
 const entries=state.history.filter(r=>isIndependent(r)===practice)
 if(practice&&!entries.length)return ''
 return `<section><h2>${practice?'Independent Practice history':'Mock test history'}</h2>${entries.map(r=>btn(`<span class="grow">${esc(r.title)}<small>${r.finished} UTC</small></span>Review ${i('arrow-right')}`,'reportExam:'+r.id,'row')).join('')||'<p>Submitted tests will appear here.</p>'}</section>`
}
function bookContent(text){
 return esc(text).replace(/\[\[figure:(book\d+p\d+)\]\]/g,'<a href="/api/book-art/$1" target="_blank" rel="noopener"><img class="bookFig" alt="Task figure · open at full size" src="/api/book-art/$1"></a>')
}
function paperDesk(a,j,q,b){
 const desk=$('#examDesk')
 const old=desk.querySelector('.paperLayout')
 const first=a.all.findIndex(item=>item.block===q.block)
 const same=old?.dataset.block===String(q.block)
 const scroll=same?old.querySelector('.examText').scrollTop:0
 const qs=same?old.querySelector('.paperSheet').scrollTop:0
 desk.innerHTML=`<div class="responseGrid paperLayout" data-block="${q.block}">
 <section class="examText"><h3>${esc(b.title)}</h3><div class="prose">${bookContent(b.passage)}</div></section>
 <section><div class="paperSheet prose">${bookContent(b.sheet)}</div>
 <div class="line"><b>Answer sheet · ${first+1}–${first+b.items.length}</b><small>⚑ Flag</small></div>
 <div class="answerGrid">${b.items.map((item,n)=>{
 const idx=n+first,v=a.answers[idx]||''
 return `<div class="answerBox ${idx===j?'chosen':''}"><label>${idx+1}${item.choices?`<select data-num="${idx}"><option value="">—</option>${item.choices.split('|').map(x=>`<option ${x===v?'selected':''}>${esc(x)}</option>`).join('')}</select>`:`<input data-num="${idx}" maxlength="250" value="${esc(v)}" spellcheck="false" autocorrect="off" autocomplete="off">`}</label><button aria-label="Flag ${idx+1}" type="button" data-flag="${idx}" aria-pressed="${a.flags.includes(idx)}">⚑</button></div>`
 }).join('')}</div><div class="wrap">${first?btn('Previous part','goExam:'+(first-1),'soft'):''}${first+b.items.length<a.all.length?btn('Next part','goExam:'+(first+b.items.length),'primary'):btn('Review answers','inspectExam','soft')}</div></section></div>`
 desk.querySelector('.examText').scrollTop=scroll
 desk.querySelector('.paperSheet').scrollTop=qs
 const answers=desk.querySelector('.answerGrid')
 answers.scrollTop=answers.querySelector('.chosen').offsetTop
 desk.oninput=e=>{
 if(!e.target.hasAttribute('data-num'))return
 a.index=+e.target.dataset.num;a.answers[a.index]=e.target.value
 updateNav();changed()
 }
 desk.onclick=e=>{
 const target=e.target.closest('[data-flag]')
 if(!target)return
 const idx=+target.dataset.flag
 a.flags=a.flags.includes(idx)?a.flags.filter(x=>x!==idx):a.flags.concat(idx)
 target.setAttribute('aria-pressed',String(a.flags.includes(idx)))
 updateNav();changed()
 }
}
let live,examClock,recordStop,playback,prepClock
const examTime=n=>[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':')
const testMeta=e=>e.plan.map(p=>`${p.skill} · ${p.seconds/60} min · ${p.count} ${p.skill==='Reading'||p.skill==='Listening'?'questions':'tasks'}`).join(' / ')
function examPage(staff){
 if(staff)return responsePage(staff).replace('</h1>',`</h1><section><div class="line"><h2>Mock test builder</h2>${btn('Create test','buildExam','primary')}</div><details><summary>Manage visibility</summary>${state.builder.list.map(e=>`<div class="row"><span class="grow">${esc(e.title)}</span>${btn(e.published?'Hide test':'Publish test','toggleExam:'+e.id,'soft')}</div>`).join('')}</details></section>`)
 if(page==='My Progress')return responsePage(false)+sittingHistory(true)+sittingHistory()
 if(page==='Practice')return responsePage(false).replace('</h1>',()=>'</h1>'+bookLibrary(true))+sittingHistory(true)
 if(page!=='Mock Tests')return responsePage(false)
 return `<h1>Mock Tests</h1>${bookLibrary()}<section class="mockIntro"><div class="eyebrow">${i('timer')} Timed practice</div><h2>Choose your test</h2><p>Your timer continues if you close the page. Save your answers before switching devices. Only one attempt can be open at a time.</p></section>
 <div class="responseGrid">${state.tests.filter(e=>!e.collection).map(e=>`<section class="${e.plan[0].skill}"><div class="line">${badge(e.plan[0].skill)}<h3 class="grow">${esc(e.title)}</h3></div><p>${testMeta(e)}</p>${btn('View instructions '+i('arrow-right',16),'briefExam:'+e.id,'soft')}</section>`).join('')}</div>
 ${!state.tests.some(t=>t.plan.some(p=>p.skill==='Listening'))?'<small>Listening and full four-skill tests require four recorded question sets from your academy.</small>':''}${sittingHistory()}`
}
function instructions(id){
 const e=state.tests.find(x=>x.id===id),speech=e.plan.some(p=>p.skill==='Speaking')
 modal(e.title,`<p>${testMeta(e)}</p><ul><li>Work independently. Hints are disabled.</li><li>Answers save automatically. Unanswered items receive no credit.</li><li>At time zero the server submits the last saved answers. The next section starts immediately.</li>${e.collection?'<li>Use the directions printed in each section. Enter one answer per numbered field.</li>':e.plan.some(p=>p.skill==='Reading')?'<li>Passages are shorter than official tests. Use one word or a number for short answers unless otherwise specified.</li>':''}${e.collection&&e.plan[0].skill==='Listening'?'<li>Transcript exercise only. No recording or Listening band estimate.</li>':e.plan.some(p=>p.skill==='Listening')?'<li>Play each recording once. A reload does not restore a used play.</li>':''}${speech?'<li>Microphone required. Stop each take before time expires to save it. These are short recorded responses, not a live interview.</li>':''}</ul>${speech?'<label class="choice"><input id="voiceAgree" type="checkbox">I consent to private recording storage and staff review.</label>':''}<p>Results are unofficial practice estimates.</p>${user?btn(isIndependent(e)?'Start timed practice':'Start timed test','startExam:'+id,'primary'):btn('Sign in to start','login','primary')}`)
}
function stopExamUI(){
 clearInterval(examClock);clearInterval(prepClock);clearTimeout(live?.defer)
 playback?.pause();playback=null
 recordStop?.();recordStop=null;live=null
}
function renderExam(s){
 stopExamUI()
 if(dialog.open)dialog.close()
 $('header').innerHTML=`<div class="bar"><b>${esc(s.skill)} · ${s.stage+1}/${s.stages}</b><span id="sync" role="status">Saved</span><b id="examTime"></b></div>`
 const all=s.blocks.flatMap((b,block)=>b.items.map(q=>({...q,block})))
 const a=live={...s,all,index:Math.max(0,all.findIndex((q,j)=>!s.answers[j])),chain:Promise.resolve(),change:0}
 root.innerHTML=`<div class="line"><h2>${esc(s.title)}</h2>${btn(s.stage+1<s.stages?'Submit section':'Submit test','finishExam','primary')}</div><section class="examNav"><small id="examProgress"></small><div id="numbers"></div></section><div id="examDesk"></div>`
 a.reader=s.skill==='Reading'&&s.blocks.every(b=>b.sheet)
 if(a.reader)readingScreen(a)
 showQuestion(a.index)
 const end=performance.now()+s.deadline-s.now
 const tick=()=>{
 const left=Math.max(0,Math.ceil((end-performance.now())/1000))
 if(!$('#examTime'))return
 $('#examTime').textContent=examTime(left)
 $('#examTime').className=left<120?'urgent':''
 if(!left&&!a.busy){
 a.busy=true;clearInterval(examClock);clearTimeout(a.defer);recordStop?.();playback?.pause()
 root.innerHTML='<section><h2>Time is up</h2><p>Checking the answers saved on the server…</p>'+btn('Check submission','retry','soft')+'</section>'
 setTimeout(()=>afterExam(a.id).catch(fail),250)
 }
 }
 examClock=setInterval(tick,500);tick()
}
function updateNav(){
 const a=live
 $('#examProgress').textContent=Object.values(a.answers).filter(x=>x.trim()).length+' / '+a.all.length+' answered · '+a.flags.length+' flagged'
 $('#numbers').innerHTML=a.all.map((q,j)=>`<button data-action="goExam:${j}" aria-label="Question ${j+1}${a.answers[j]?', answered':''}${a.flags.includes(j)?', flagged':''}" class="${a.reader&&a.flags.includes(j)?'marked ':''}${a.index===j?'selected':a.answers[j]?'filled':''}">${j+1}${!a.reader&&a.flags.includes(j)?' ⚑':''}</button>`).join('')
 if(a.reader)$('#numbers .selected')?.scrollIntoView({block:'nearest',inline:'nearest'})
}
function showQuestion(j){
 const a=live,q=a.all[j],b=a.blocks[q.block],writing=a.skill==='Writing',speaking=a.skill==='Speaking'
 a.index=j;updateNav();$('#numbers .selected')?.scrollIntoView({block:'nearest',inline:'nearest'})
 if(a.reader)return readingDesk(a,j,q,b)
 if(b.sheet)return paperDesk(a,j,q,b)
 const v=a.answers[j]||''
 const material=a.skill==='Listening'?`<p>Recording ${q.block+1} of ${a.blocks.length}</p>${a.opened.length===q.block?btn('Play once','playExam:'+q.block,'primary'):a.opened.includes(q.block)?'Playback used':'Complete the preceding recordings first.'}`:`<div class="prose">${esc(b.passage)}</div>${b.visual?.startsWith('[[figure:')?bookContent(b.visual):b.visual?`<pre>${esc(b.visual)}</pre>`:''}`
 $('#examDesk').innerHTML=`<div class="responseGrid"><section class="examText"><h3>${esc(b.title)}</h3>${material}</section><section><div class="line"><small>QUESTION ${j+1}</small>${btn(a.flags.includes(j)?'⚑ Unflag':'Flag for review','flagExam','soft')}</div><h3>${esc(q.prompt)}</h3>
 ${speaking?`${q.part===2?'<button data-action="prepareExam" class="soft">Prepare for 1 minute</button><textarea placeholder="Private notes" aria-label="Preparation notes"></textarea>':''}<p id="voiceStatus">${v?'Recording saved':'Stop before leaving this question.'}</p>${btn(v?'Record again':'Record answer','recordExam','primary')}`:writing?`<textarea class="essay" id="examAnswer" aria-label="Essay" spellcheck="false" autocorrect="off" maxlength="16000">${esc(v)}</textarea><small id="wordTotal"></small>`:q.choices?q.choices.split('|').map(x=>`<label class="choice"><input type="radio" name="answer" value="${esc(x)}" ${v===x?'checked':''}>${esc(x)}</label>`).join(''):`<input id="examAnswer" aria-label="Short answer" spellcheck="false" autocomplete="off" maxlength="250" value="${esc(v)}">`}
 <div class="wrap">${j?btn('Previous','goExam:'+(j-1),'soft'):''}${j+1<a.all.length?btn('Next','goExam:'+(j+1),'primary'):btn('Review answers','inspectExam','soft')}</div></section></div>`
 const words=()=>{if(writing)$('#wordTotal').textContent=(a.answers[j]?.match(/\S+/g)||[]).length+' words'}
 words()
 $('#examDesk').oninput=e=>{
 if(e.target.id!=='examAnswer'&&e.target.name!=='answer')return
 a.answers[j]=e.target.value;words();changed()
 }
}
function changed(){
 const a=live
 a.change++;$('#sync').textContent='Saving…';clearTimeout(a.defer)
 a.defer=setTimeout(()=>saveExam(a).catch(fail),350)
}
function saveExam(a,finish=false){
 clearTimeout(a.defer)
 a.chain=a.chain.catch(()=>{}).then(async()=>{
 if(live!==a)return
 const n=a.change
 const r=await api(finish?'mock-finish':'mock-save',{id:a.id,stage:a.stage,revision:a.revision,answers:a.answers,flags:a.flags,...a.voice})
 a.revision=r.revision
 if(a.voice){a.answers[a.voice.index]='Recorded';a.voice=null}
 if(a===live&&n===a.change&&$('#sync')){$('#sync').textContent='Saved';updateNav()}
 }).catch(e=>{if(a===live&&$('#sync'))$('#sync').textContent='Unsaved';throw e})
 return a.chain
}
function retryExam(){if(live?.recording)return;if(live&&!live.busy)saveExam(live).catch(fail);else refresh().catch(fail)}
async function afterExam(id){
 await refresh()
 if(!state.sitting&&state.history.some(x=>x.id===id)){location.hash=isIndependent(state.history.find(x=>x.id===id))?'Practice':'Mock%20Tests';await showReport(id)}
}
async function recordExam(){
 const a=live
 if(a.recording){recordStop?.();return}
 a.recording=true
 let stream,rec,watch
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(live!==a||a.busy){stream.getTracks().forEach(t=>t.stop());return}
 const chunks=[],index=a.index,limit=a.all[index].seconds
 rec=new MediaRecorder(stream)
 rec.ondataavailable=e=>chunks.push(e.data)
 recordStop=()=>{clearInterval(watch);if(rec.state==='recording')rec.stop();stream.getTracks().forEach(t=>t.stop())}
 rec.onstop=async()=>{
 clearInterval(watch);stream.getTracks().forEach(t=>t.stop())
 if(live!==a||a.busy)return
 try{
 $('#voiceStatus').textContent='Saving recording…'
 const ctx=new OfflineAudioContext(1,1,16000),decoded=await ctx.decodeAudioData(await new Blob(chunks).arrayBuffer())
 const blob=wavBlob(decoded.getChannelData(0).subarray(0,limit*16000))
 if(blob.size<8001)throw Error('Recording too short. Try again.')
 const audio=await new Promise((resolve,reject)=>{const f=new FileReader();f.onload=()=>resolve(f.result.split(',')[1]);f.onerror=reject;f.readAsDataURL(blob)})
 if(a!==live||a.busy)return
 await a.chain.catch(()=>{})
 a.voice={index,audio};await saveExam(a)
 }catch(e){fail(e)}finally{a.recording=false;if(a===live&&!a.busy)showQuestion(index)}
 }
 rec.start()
 $('[data-action="recordExam"]').textContent='Stop and save'
 const start=Date.now()
 watch=setInterval(()=>{const left=limit-Math.floor((Date.now()-start)/1000);$('#voiceStatus').textContent='Recording · '+examTime(Math.max(0,left));if(left<=0)recordStop()},250)
 }catch(e){stream?.getTracks().forEach(t=>t.stop());a.recording=false;fail(Error('Enable microphone access to record.'))}
}
function practiceReadingReview(r,s){
 const missed=s.items.filter(q=>!q.correct).length
 const blanks=s.items.filter(q=>!q.response?.trim()).length
 const rows=s.items.map((q,j)=>{
  const d=q.discussion
  return `<details class="answerReview" ${q.correct?'data-right':''}><summary><b>${j+1}</b> ${q.correct?'Benar':q.response?.trim()?'Salah':'Kosong'} · ${esc(q.prompt)}</summary>
  <p>Jawabanmu <b>${esc(q.response)||'—'}</b> · Kunci <b>${esc(q.solution)}</b></p>
  <strong>${esc(d.location)}</strong><blockquote>${esc(d.quote)}</blockquote>
  <p><b>Kata kunci</b> · ${esc(d.keywords)}</p><p>${esc(d.reason)}</p></details>`
 }).join('')
 modal('Reading · Pembahasan',`<div class="practiceReview"><p>${esc(r.title)}</p><h2>Skor ${s.score} / ${s.total}</h2><p>${s.score} benar · ${missed-blanks} salah · ${blanks} kosong</p><label><input type="checkbox"> Hanya soal salah dan kosong</label>${rows}${missed?'':'<p class="perfect">Semua jawaban benar.</p>'}</div>`)
}
async function showReport(id){
 const r=await api('mock-report',{id})
 if(r.sections[0]?.items[0]?.discussion)return practiceReadingReview(r,r.sections[0])
 modal('Test review',`<h3>${esc(r.title)}</h3><p>Overall · ${r.overall?.toFixed(1)??'Unassessed'}</p>${r.sections.map(s=>`<h3>${s.skill} ${s.score===null?'':s.score+' / '+s.total}</h3><p>${examTime(s.elapsed)} · ${s.band===null?'No band estimate':'Unofficial estimate '+s.band.toFixed(1)}</p>${s.manual?'<p>Saved for manual checking. No answer key supplied.</p>':s.score===null?'<p>Open submitted responses in My Progress for staff feedback.</p>':`<p>${s.items.filter(x=>!x.response).length} unanswered. ${s.score===s.total?'Try another set.':'Review missed items and compare the evidence with your answer.'}</p>`}<details><summary>Review ${s.total} items</summary>${s.items.map((q,j)=>`<p class="prose"><b>${j+1}. ${esc(q.prompt)}</b><br>${q.correct===null?'':q.correct?'✓':'✗'} ${esc(q.response)||'Unanswered'}${q.solution?`<br>Accepted · ${esc(q.solution)}<br>${esc(q.evidence)}`:''}</p>`).join('')}</details>${s.samples?.map((text,n)=>`<details><summary>Sample response · Task ${n+1}</summary><p class="prose">${esc(text)}</p></details>`).join('')||''}`).join('')}<small>Practice estimates only. Reading and Listening use interpolation between published IELTS average marks. Scores outside the reference range remain unassessed. Shorter passages limit comparability.</small>`)
}
function buildExam(){
 modal('Mock test builder',`<form data-studio="mock" id="builder"><label>Test name<input name="title" maxlength="90" required></label><label>Track<select name="track"><option>Academic</option><option>General Training</option></select></label><div id="parts"></div><button class="primary">Publish test</button></form>`)
 const f=$('#builder')
 const select=(name,label,items)=>`<label>${label}<select name="${name}">${items.map(x=>`<option value="${x.id}">${esc(x.title)}</option>`).join('')}</select></label>`
 const rebuild=()=>{
 const track=f.elements.track.value
 const recordings=[1,2,3,4].map(n=>state.bank.filter(x=>x.track==='Part '+n&&x.audio&&x.items.length===10))
 const choose=(skill,count)=>Array.from({length:count},(_,j)=>select(skill,skill+' '+(j+1),state.prompts.filter(p=>p.skill===skill&&p.part===j+1&&[track,'Both'].includes(p.track)))).join('')
 const option=(key,label,content)=>`<label class="choice"><input type="checkbox" name="${key}">${label}</label>${content}`
 $('#parts').innerHTML=(recordings.every(x=>x.length)?option('L','Listening · 30 min',recordings.map((ls,j)=>select('Listening','Part '+(j+1),ls)).join('')):'<p>To enable Listening, save a recorded set of ten questions for each part in Question builder.</p>')+option('R','Reading · 60 min',state.builder.sets.filter(x=>x.track===track).map(x=>esc(x.title)).join(' · '))+option('W','Writing · 60 min',choose('Writing',2))+option('S','Speaking · 12 min',choose('Speaking',3))
 }
 f.elements.track.onchange=rebuild;rebuild()
 f.onsubmit=async e=>{
 e.preventDefault()
 const data=new FormData(f),track=data.get('track'),b={title:data.get('title'),track}
 if(data.has('R'))b.reading=state.builder.sets.filter(x=>x.track===track).map(x=>x.id)
 for(const skill of ['Listening','Writing','Speaking'])if(data.has(skill[0]))b[skill.toLowerCase()]=data.getAll(skill).map(Number)
 try{await api('mock-build',b);dialog.close();await refresh();toast('Test published')}catch(error){fail(error)}
 }
}
async function examAction(key,id){
 const a=live
 if(a&&(a.busy||a.recording&&key!=='recordExam')){toast('Wait for saving or stop the recording first.');return true}
 switch(key){
 case 'briefExam':instructions(id);break
 case 'startExam':await api('mock-start',{id,consent:!!$('#voiceAgree')?.checked});dialog.close();await refresh();scrollTo(0,0);break
 case 'goExam':clearInterval(prepClock);showQuestion(id);break
 case 'flagExam':{
 const j=a.index;a.flags=a.flags.includes(j)?a.flags.filter(n=>n!==j):a.flags.concat(j)
 $('[data-action="flagExam"]').textContent=a.flags.includes(j)?'⚑ Unflag':'Flag for review'
 updateNav();changed();break}
 case 'inspectExam':$('.examNav').scrollIntoView();break
 case 'recordExam':await recordExam();break
 case 'prepareExam':{
 const button=$('[data-action="prepareExam"]')
 button.disabled=true;let count=60
 prepClock=setInterval(()=>{button.textContent=--count?examTime(count):'Ready to speak';if(!count)clearInterval(prepClock)},1000)
 break}
 case 'playExam':{
 if(playback&&!playback.ended&&!playback.error)return toast('Finish the current recording first.')
 await saveExam(a)
 const data=await api('mock-play',{id:a.id,stage:a.stage,revision:a.revision,index:id})
 a.opened.push(id);playback=new Audio('/'+data.audio);showQuestion(a.index);await playback.play();break}
 case 'finishExam':{
 if(!confirm($('#examProgress').textContent+'. Submit now? You cannot change submitted answers.'))break
 a.busy=true
 $('#examDesk').inert=true
 try{await saveExam(a,true);await afterExam(a.id)}finally{a.busy=false;if($('#examDesk'))$('#examDesk').inert=false}
 break}
 case 'reportExam':await showReport(id);break
 case 'buildExam':buildExam();break
 case 'toggleExam':if(confirm('Change student access to this test?')){await api('mock-build',{toggle:id});await refresh()}break
 default:return false
 }
 return true
}
// Turn the printed groups into answer controls without changing server answer indices.
function readingGroups(sheet){
 const independent=/^1?\d–|^\d+–/m.test(sheet)
 const text=sheet.replace('[[figure:book0p2003]]',[
 'Generating biogas for domestic use in Dunga',
 'First, place water hyacinth together with some 8 … into a digester.',
 '↓','Leave the mixture until the 9 … is completed.',
 '↓','Capture the gas emitted by the digester and use 10 … to transport it to individual homes.',
 '↓','Then use the gas for cooking as well as making water fit for human consumption.'
 ].join('\n')).replace('[[figure:book0p912]]',[
 'Research into sleep and dreaming','Humans','• Humans experience REM sleep and non-REM sleep.',
 '• In REM sleep, the eyes and muscles move.',
 '1 …','• Similar brain patterns were observed when active and sleeping. Comment: indicative of dreaming.',
 'Pigeons','• When sleeping, pigeons displayed activity in parts of the brain that deal with 2 … input. Comment: may have been dreaming of flying.',
 'Whales and dolphins','• Still have 3 … their brain awake when they sleep.',
 '• Don’t experience REM sleep, as this could affect their sensitivity to 4 … .',
 'Comment: their dreams are probably not very 5 … .'
 ].join('\n'))
 const groups=[]
 for(let line of text.split('\n')){
  const m=line.match(independent?/^(\d+)–(\d+)\s+(.+)/:/^Questions? (\d+)(?:(?:-| and )(\d+))?$/)
  if(m)groups.push({from:+m[1],to:+(m[2]||m[1]),lines:m[3]?[m[3]]:[]})
  else groups.at(-1)?.lines.push(line.trim())
 }
 return groups.map(g=>{
  let {lines}=g,body=lines.join('\n')
  g.truth=/TRUE if/.test(body)?['TRUE','FALSE','NOT GIVEN']:/YES if/.test(body)?['YES','NO','NOT GIVEN']:null
  g.mc=/Choose the correct letter/i.test(body)
  g.bank=[]
  if(/summary using the list/.test(body)){
   const start=lines.findIndex(l=>/^A .+ B /.test(l))
   const options=lines.splice(start).join(' ')
    .replace('nearby district dense population','nearby district I dense population')
    .replace('memorable object internet purchase','memorable object I internet purchase')
    .replace('confidentiality approval','confidentiality I approval')
    .replace('migrant workers powerful','migrant workers I powerful')
    .replace('national B agricultural C less wealthy nations governments developments','national governments B agricultural developments C less wealthy nations')
   g.bank=options.split(/ (?=[A-J] )/).map(s=>[s[0],s.slice(2)])
  }else if(independent&&/^A\u00a0/.test(lines[1])){
   g.bank=lines.splice(1,1)[0].split(/\s+\/?\s*(?=[A-Z]\u00a0)/).map(s=>[s[0],s.slice(1).trim()])
  }else if(/best heading/.test(body)){
   g.bank=lines.splice(1,1)[0].split(/\s*\/\s*/).map(s=>s.split(/\u00a0+/))
  }else if(body.includes('List of People')){
   g.bank=lines.splice(lines.indexOf('List of People')).slice(1).map(s=>[s[0],s.slice(2)])
  }else if(/correct ending/.test(body)&&!independent){
   g.bank=lines.splice(lines.findIndex(l=>/^A /.test(l))).map(s=>[s[0],s.slice(2)])
  }else if(/Which (section|paragraph) contains/.test(body))g.bank=[...'ABCDEFG'].map(c=>[c,''])
  else if(/Choose TWO letters/.test(body)){
   g.bank=lines.splice(lines.findIndex(l=>/^A /.test(l))).map(s=>[s[0],s.slice(2)])

  }
  g.kind=g.mc?'One Choice':g.truth?g.truth.join(' / '):
   /Which (section|paragraph) contains/.test(body)?'Matching Information':
   /Choose TWO letters/.test(body)?'Choose Two':
   /Match each statement/.test(body)?'Matching Features':
   /best heading/.test(body)?'Matching Headings':
   /correct ending/.test(body)?'Matching Sentence Endings':
   /flow-chart/.test(body)?'Flow-chart Completion':
   /table below/.test(body)?'Table Completion':
   /summary|list for each gap|account of/.test(body)?'Summary Completion':'Note Completion'
  g.inline=!independent&&lines.some(l=>/\d+ …/.test(l))
  g.lines=lines.filter(l=>!/^Write (?:your answers|the correct letters?.*on your answer sheet)/.test(l))
  return g
 })
}
function readingSheet(g,a){
 const number=n=>'<button type="button" data-flag="'+(n-1)+'" aria-label="Flag question '+n+'" aria-pressed="'+a.flags.includes(n-1)+'" title="Flag for review">'+n+'</button>'
 const attr=n=>' data-num="'+(n-1)+'" aria-label="Answer '+n+'"'
 const field=n=>{
  const v=a.answers[n-1]||''
  return '<span class="rSlot" data-question="'+n+'">'+number(n)+(g.bank.length?
   '<select'+attr(n)+'><option value="">Choose…</option>'+g.bank.map(([k,t])=>'<option value="'+esc(k)+'" '+(v===k?'selected':'')+'>'+esc(k+(t?' · '+t:''))+'</option>').join('')+'</select>':
   '<input autocomplete="off" spellcheck="false" maxlength="120"'+attr(n)+' value="'+esc(v)+'">')+'</span>'
 }
 let html='<h3>Questions '+g.from+(g.to!==g.from?'–'+g.to:'')+'<small>'+g.kind+'</small></h3>'
 const lines=g.lines
 if(g.kind==='Table Completion'&&lines.includes('Research into sleep and dreaming')){
  const [instruction,limit,caption,human,rem,movement,animal,brain,pigeons,sleep,whales,awake,sensitive,dreams]=lines
  const fill=s=>esc(s).replace(/(\d+) …/g,(_,n)=>field(+n))
  const row=(name,findings,comment='')=>'<tr><th scope="row">'+fill(name)+'</th><td>'+fill(findings)+'</td><td>'+fill(comment)+'</td></tr>'
  html+='<p>'+esc(instruction)+'</p><p>'+esc(limit)+'</p><table class="rSleep"><caption>'+esc(caption)+'</caption><thead><tr><th>Subject</th><th>Research findings</th><th>Comment</th></tr></thead><tbody>'
  html+=row(human,rem+'\n'+movement)+row(animal,...brain.split(' Comment: '))+row(pigeons,...sleep.split(' Comment: '))+row(whales,awake+'\n'+sensitive,dreams.replace('Comment: ',''))
  return '<div class="rGroup">'+html+'</tbody></table></div>'
 }
 if(g.kind==='Flow-chart Completion'){
  html+=lines.map((s,i)=>i<2?'<p>'+esc(s)+'</p>':i===2?'<h4>'+esc(s)+'</h4>':s==='↓'?'<div class="rArrow">↓</div>':'<div class="rStep">'+esc(s).replace(/(\d+) …/g,(_,n)=>field(+n))+'</div>').join('')
  return '<div class="rGroup">'+html+'</div>'
 }
 if(g.kind==='Matching Information'||g.kind==='Matching Features'){
  const prompts=[],intro=[]
  for(const line of lines){
   const m=line.match(/^(\d+)\s+(.+)/)
   if(m)prompts.push({n:+m[1],text:m[2]})
   else if(prompts.length)prompts.at(-1).text+=' '+line
   else intro.push(line)
  }
  html+=intro.map(t=>'<p>'+esc(t)+'</p>').join('')
  if(g.kind==='Matching Features')html+='<div class="rPeople">'+g.bank.map(([k,t])=>'<span><b>'+esc(k)+'</b> '+esc(t)+'</span>').join('')+'</div>'
  html+='<table class="rMatrix" aria-label="'+g.kind+'"><thead><tr><th scope="col">Statement</th>'+g.bank.map(([key])=>'<th scope="col">'+key+'</th>').join('')+'</tr></thead><tbody>'
  for(const {n,text} of prompts){
   html+='<tr data-question="'+n+'"><th scope="row">'+number(n)+' '+esc(text)+'</th>'+g.bank.map(([k,t])=>
    '<td><label><span>'+k+'</span><input type="radio" name="rq'+n+'" data-num="'+(n-1)+'" aria-label="Question '+n+', '+esc(k+' '+t)+'" value="'+k+'" '+(a.answers[n-1]===k?'checked':'')+'></label></td>').join('')+'</tr>'
  }
  return '<div class="rGroup">'+html+'</tbody></table></div>'
 }
 if(g.kind==='Choose Two'){
  const values=[a.answers[g.from-1],a.answers[g.to-1]].filter(Boolean)
  html+='<div class="rItem rPair" data-first="'+(g.from-1)+'">'+[g.from,g.to].map(n=>'<span data-question="'+n+'">'+number(n)+'</span>').join(' ')+' <output>'+values.length+' / 2 selected</output><p>'+esc(lines.join(' '))+'</p>'
  for(const [k,t] of g.bank)html+='<label><b>'+k+'</b><input type="checkbox" value="'+k+'" '+(values.includes(k)?'checked':values.length===2?'disabled':'')+'><span>'+esc(t)+'</span></label>'
  return '<div class="rGroup">'+html+'</div></div>'
 }
 for(let i=0;i<lines.length;i++){
  const l=lines[i],m=l.match(/^(\d+)\s+(.+)/)
  if(g.inline){
   html+='<p>'+esc(l).replace(/(\d+) …/g,(_,n)=>field(+n))+'</p>'
  }else if(m){
   const n=+m[1]
   let prompt=m[2]
   if(g.mc||g.truth){
    while(lines[i+1]&&!/^(\d+|[A-D])\s/.test(lines[i+1]))prompt+=' '+lines[++i]
    let options=g.truth?.map(t=>[t,t])||[]
    if(g.mc)while(/^[A-D]\s/.test(lines[i+1])){
     const opt=lines[++i]
     options.push([opt[0],opt.slice(1).trim()])
    }
    html+='<div class="rItem" data-question="'+n+'">'+number(n)+' '+esc(prompt)+options.map(([value,label],k)=>
     '<label><input type="radio" name="rq'+n+'" data-num="'+(n-1)+'"'+' value="'+esc(value)+'" '+(a.answers[n-1]===value?'checked':'')+'><b>'+String.fromCharCode(65+k)+'</b><span>'+esc(label)+'</span></label>').join('')+'</div>'
   }else html+='<p>'+(prompt.includes('…')?esc(prompt).replace('…',field(n)):field(n)+' '+esc(prompt))+'</p>'
  }else html+='<p>'+esc(l)+'</p>'
 }
 if(g.bank.length)html+='<div class="rBank"><small>Drag an option to a blank or select it from the menu.</small>'+g.bank.map(([k,t])=>'<button draggable="true" data-word="'+esc(k)+'"><b>'+esc(k)+'</b> '+esc(t)+'</button>').join('')+'</div>'
 return '<div class="rGroup">'+html+'</div>'
}

function readingDesk(a,j,q,b){
 const desk=$('#examDesk'),first=a.all.findIndex(item=>item.block===q.block)
 const jump=()=>{
  const el=desk.querySelector('[data-question="'+(j+1)+'"]')
  if(el){
   const panel=$('.rQuestions')
   panel.scrollTop+=el.getBoundingClientRect().top-panel.getBoundingClientRect().top-90
   if(el.matches('.rSlot'))el.querySelector('[data-num]')?.focus({preventScroll:true})
  }
 }
 if(desk.dataset.part===String(q.block)){jump();return}
 const parts=b.passage.replace(/^READING PASSAGE \d\n.*\nPassage \d below\.\n/,'').replace('by\nUlbeBosma','by Ulbe Bosma').split('\n')
 const title=parts.shift(),paragraphs=[]
 for(const line of parts){
  if(paragraphs.length&&!/[.!?:"’”)]$/.test(paragraphs.at(-1))&&/^[a-z0-9]/.test(line))paragraphs[paragraphs.length-1]+=' '+line
  else paragraphs.push(line)
 }
 const groups=readingGroups(b.sheet),marked=groups.some(g=>['Matching Information','Matching Headings'].includes(g.kind))
 const html=groups.map(g=>readingSheet(g,a)).join('')
 desk.dataset.part=q.block
 desk.innerHTML='<div class="rPass" tabindex="0"><small>PASSAGE '+(q.block+1)+'</small><h2>'+esc(title)+'</h2>'+paragraphs.map(t=>'<p>'+(marked?esc(t).replace(/^([A-G])\s/,'<strong>$1</strong> '):esc(t))+'</p>').join('')+'</div><div role="separator" tabindex="0" aria-label="Resize passage" aria-orientation="vertical" class="rGrip">↔</div><div class="rQuestions" tabindex="0">'+html+'</div>'
 $('#rParts').innerHTML=a.blocks.map((block,i)=>'<button aria-pressed="'+(i===q.block)+'" data-action="goExam:'+a.all.findIndex(x=>x.block===i)+'">Part '+(i+1)+'</button>').join('')
 $('#rRange').textContent='Read the passage and answer questions '+(first+1)+'–'+(first+b.items.length)+'.'
 const grip=$('.rGrip')
 function resize(v){
  a.split=Math.max(30,Math.min(70,v))
  desk.style.setProperty('--split',a.split+'%')
  grip.setAttribute('aria-valuenow',Math.round(a.split))
 }
 grip.onpointerdown=e=>grip.setPointerCapture(e.pointerId)
 grip.onpointermove=e=>{if(grip.hasPointerCapture(e.pointerId))resize((e.clientX-desk.getBoundingClientRect().left)*100/desk.clientWidth)}
 grip.onkeydown=e=>{if(['ArrowLeft','ArrowRight'].includes(e.key))resize((a.split||50)+(e.key==='ArrowLeft'?-3:3))}
 desk.oninput=e=>{
  if(e.target.type==='checkbox'){
   const pair=e.target.closest('.rPair'),start=+pair.dataset.first
   const chosen=[...pair.querySelectorAll(':checked')].map(el=>el.value)
   if(chosen.length>2){e.target.checked=false;return}
   a.answers[start]=chosen[0]||''
   a.answers[start+1]=chosen[1]||''
   a.index=start+Math.max(0,chosen.length-1)
   pair.querySelector('output').textContent=chosen.length+' / 2 selected'
   pair.querySelectorAll('input').forEach(el=>el.disabled=!el.checked&&chosen.length===2)
   updateNav();changed();return
  }
  if(!e.target.hasAttribute('data-num'))return
  a.index=+e.target.dataset.num
  a.answers[a.index]=e.target.value
  updateNav();changed()
 }
 desk.onfocusin=e=>{
  if(e.target.hasAttribute('data-num')&&a.index!==+e.target.dataset.num){
   a.index=+e.target.dataset.num;updateNav()
  }
 }
 const assign=(select,word)=>{
  select.value=word.dataset.word
  select.dispatchEvent(new Event('input',{bubbles:true}))
  word.setAttribute('aria-pressed','false')
 }
 desk.ondragstart=e=>{
  const word=e.target.closest('[data-word]')
  if(word){a.drag=word;e.dataTransfer.setData('text/plain',word.dataset.word)}
 }
 desk.ondragend=()=>a.drag=null
 desk.ondragover=e=>{if(a.drag&&e.target.closest('select'))e.preventDefault()}
 desk.ondrop=e=>{
  if(!a.drag)return
  e.preventDefault()
  if(e.target.matches('select')&&a.drag.closest('.rGroup')===e.target.closest('.rGroup'))assign(e.target,a.drag)
  a.drag=null
 }
 desk.onpointerdown=e=>{
  if(!e.target.matches('select'))return
  const word=e.target.closest('.rGroup').querySelector('[data-word][aria-pressed=true]')
  if(word){e.preventDefault();assign(e.target,word)}
 }
 desk.onclick=e=>{
  const word=e.target.closest('[data-word]'),flag=e.target.closest('[data-flag]')
  if(word){
   const active=word.getAttribute('aria-pressed')==='true'
   desk.querySelectorAll('[data-word]').forEach(w=>w.setAttribute('aria-pressed','false'))
   word.setAttribute('aria-pressed',!active)
  }
  if(flag){
   const idx=+flag.dataset.flag
   a.flags=a.flags.includes(idx)?a.flags.filter(x=>x!==idx):a.flags.concat(idx)
   flag.setAttribute('aria-pressed',a.flags.includes(idx))
   a.index=idx;updateNav();changed()
  }
 }
 if(j!==first)jump()
}
function readingScreen(a){
 $('header').innerHTML='<div class="rTop"><b>'+esc(a.title)+'</b><strong id="examTime"></strong><span id="sync" role="status">Saved</span>'+btn('Submit','finishExam','primary')+'</div>'
 root.innerHTML='<div class="rTools"><div id="rParts"></div><span id="rRange"></span><button id="rLess" aria-label="Smaller text">A−</button><button id="rMore" aria-label="Larger text">A+</button></div><div id="examDesk" class="rDesk"></div><div class="rFoot"><div class="rInfo"><b id="examProgress"></b><span>Click a question number beside the text to flag it.</span></div><div id="numbers"></div></div>'
 const scale=d=>{a.font=Math.min(24,Math.max(14,(a.font||17)+d));$('#examDesk').style.setProperty('--size',a.font+'px')}
 $('#rLess').onclick=()=>scale(-1)
 $('#rMore').onclick=()=>scale(1)
}
