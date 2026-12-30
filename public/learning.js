const paths=['Foundation','Development','Advanced','Excellence']
let lane=0,practice,clock,saveTimer,queue=Promise.resolve(),deck=0
const vocab=()=>lessons.filter(l=>l.skill==='Vocabulary')
const record=l=>state.cards?.find(x=>x.lesson===l.id)
const cards=()=>vocab().sort((a,b)=>(record(a)?.due||0)-(record(b)?.due||0))
function learningPage(staffMode){
 clearInterval(clock)
 if(staffMode)return staff()+`<section><h2>Curriculum studio</h2><div class="wrap">${btn('New lesson','course:0','primary')}${btn('New practice set','bank:0','soft')}</div><p>Edit your materials below. Record a track or upload a licensed PCM WAV for Listening.</p>${state.templates.length?`<details><summary>Listening scripts · create a copy</summary>${state.templates.map(d=>btn(esc(d.track+' · '+d.title),'template:'+d.id,'row')).join('')}</details>`:''}${['bank','editor'].map(k=>`<details><summary>${k==='bank'?'Question bank':'Lessons'} · ${state[k].length}</summary><input type="search" class="bankSearch" aria-label="Search materials" placeholder="Search by title, topic or status">${state[k].map(l=>btn(`<span class="grow">${esc(l.title)}<small>${esc(l.track||l.chapter)} · ${l.published?'Published':'Draft'}</small></span>${i('pencil')}`,(k==='bank'?'bank':'course')+':'+l.id,'row')).join('')}</details>`).join('')}</section>`
 if(page==='Learn'){
 const ls=lessons.filter(l=>l.pathway===paths[lane]&&l.skill!=='Vocabulary')
 return `<h1>Learn</h1><section><small>YOUR LEARNING PATH</small><div class="wrap">${paths.map((x,j)=>btn(x,'lane:'+j,j===lane?'primary':'soft')).join('')}</div><p>${ls.filter(complete).length} of ${ls.length} lessons completed · ${['Build familiarity with the test and core strategies.','Refine grammar and recognise corrections.','Evaluate evidence and develop nuanced answers.','Practise precision under exam constraints.'][lane]}</p>${[...new Set(ls.map(l=>l.chapter))].map((c,j)=>`<h3>Chapter ${j+1} · ${esc(c)}</h3>${list(ls.filter(l=>l.chapter===c))}`).join('')||'No chapters available.'}</section>${btn('Explore academic vocabulary','Vocabulary','soft')}`
 }
 if(page==='Practice')return `<h1>Practice</h1><div class="split">${['Reading','Listening'].map(skill=>`<section><div class="line">${badge(skill)}<h2 class="grow">${skill}</h2></div><p>${skill==='Reading'?'Read, annotate and check your evidence.':'Play the recording, flag questions and compare the transcript.'}</p>${state.drills.filter(d=>d.skill===skill).map(d=>btn(`<span class="grow">${esc(d.title)}<small>${d.track} · ${d.items.length} questions ${state.drafts?.some(x=>x.drill===d.id)?'· Resume':''}</small></span>${i('arrow-right')}`,'drill:'+d.id,'row')).join('')||'<p>No published recordings. Try the transcript exercises below.</p>'}${skill==='Listening'?list(lessons.filter(l=>l.skill===skill)):''}</section>`).join('')}</div><section><h2>Quick checks</h2>${list(order(lessons.filter(l=>!['Vocabulary','Listening'].includes(l.skill))))}</section>`
 if(page==='Vocabulary'){
 const due=cards().filter(l=>!record(l)||record(l).due<=Date.now())
 return `<h1>Vocabulary</h1><section><small>SPACED REVIEW</small><h2>${due.length} new or due</h2><p>Check your recall. Missed words return in 10 minutes. Successful reviews increase the interval up to 60 days.</p>${cards().length?btn('Study flashcards','card:0','primary'):''}</section><section><h2>Word workout</h2><p>Practise five words at a time. New and overdue cards come first.</p><div class="wrap">${btn('Spelling','spell','soft')}${btn('Fill the gap','gap','soft')}${btn('Match meanings','match','soft')}</div></section><section><h2>My collection</h2>${list(vocab().filter(l=>state.saved?.includes(l.id)))}</section><section><h2>Topic library</h2>${cards().map(l=>btn(`${badge('Vocabulary')}<span class="grow">${esc(l.title)}<small>${esc(l.chapter)} · ${record(l)?'Review '+new Date(record(l).due).toLocaleString():'New'}</small></span>${i('chevron-right')}`,'lesson:'+l.id,'row')).join('')}</section>`
 }
 if(page==='My Progress'){
 const rs=state.results||[],sum=k=>rs.reduce((n,r)=>n+r[k],0)
 return student()+`<section><h2>Practice history</h2><p>${rs.length?`${Math.round(sum('score')*100/sum('total'))}% accuracy across ${rs.length} recent sets`:'Complete a practice set while signed in to see your results.'}</p>${rs.map(r=>btn(`<span class="grow">${esc(r.title)}<small>${r.created} UTC</small></span>${r.score}/${r.total}`,'history:'+r.id,'row')).join('')}</section>`
 }
 return student()
}
function results(report,score){
 root.innerHTML=`<h1>Practice review · ${score}/${report.length}</h1><section><p>Practice score only. These short sets cannot estimate a band.</p>${report.map((q,j)=>`<h3>${q.correct?'✓':'✗'} ${j+1}. ${esc(q.prompt)}</h3><p>Your answer · ${esc(q.response)||'Skipped'}<br>Accepted · ${esc(q.solution)}<br>${esc(q.evidence)}</p>`).join('')}${btn('Back to practice','Practice','primary')}</section>`
 scrollTo(0,0)
}
function startSet(id){
 const d=state.drills.find(x=>x.id===id)
 const saved=JSON.parse(state.drafts?.find(x=>x.drill===id&&x.revision===d.revision)?.content||'{}')
 const a=practice={id,rev:d.revision,answers:d.items.map((_,j)=>saved.answers?.[j]||''),notes:saved.notes||'',flags:saved.flags||[],marks:saved.marks||[],record:!!user}
 const listening=d.skill==='Listening'
 root.innerHTML=`<div class="line"><h2>${esc(d.title)}</h2><b id="timer">00:00</b></div><div class="line"><span id="count"></span><small id="status">${user?'Autosave on':'Guest · unsaved'}</small></div>
 <div class="wrap">${d.items.map((q,j)=>btn(j+1,'jump:'+j,'soft')).join('')}${btn('Text size','size','soft')}</div>
 <div class="readerTools"><label>Panel width<input type="range" min="32" max="66" value="50" id="width"></label><div class="wrap">${btn('Passage / audio','passage','soft')}${btn('Questions','questions','soft')}</div></div><div class="workspace"><section id="textpanel">${listening?`<audio controls src="/${d.audio}"></audio><details><summary>Transcript</summary><p>${esc(d.passage)}</p></details>`:`<h3>${d.track} Reading</h3><p>Tap a paragraph to highlight it.</p>${d.passage.split('\n').filter(Boolean).map((p,j)=>btn(esc(p),'mark:'+j,'para '+(a.marks.includes(j)?'marked':''))).join('')}`}
 <label>Personal notes<textarea maxlength="1500" id="notes">${esc(a.notes)}</textarea></label></section>
 <section id="questions">${d.items.map((q,j)=>`<div id="q${j}"><label>${j+1}. ${esc(q.prompt)}${q.choices?`<select data-q="${j}"><option value="">Choose answer</option>${q.choices.split('|').map(c=>`<option ${a.answers[j]===c?'selected':''}>${esc(c)}</option>`).join('')}</select>`:`<input data-q="${j}" maxlength="250" value="${esc(a.answers[j])}">`}</label>${btn(a.flags.includes(j)?'Unflag':'Flag for review','flag:'+j,'link')}</div>`).join('')}${btn('Submit answers','grade','primary')}</section></div>`
 $('#width').oninput=e=>$('.workspace').style.gridTemplateColumns=e.target.value+'fr '+(100-e.target.value)+'fr'
 const t=Date.now()
 clock=setInterval(()=>{const s=Math.floor((Date.now()-t)/1000);if($('#timer'))$('#timer').textContent=[Math.floor(s/60),s%60].map(n=>String(n).padStart(2,'0')).join(':')},1000)
 $('.workspace').oninput=e=>{if(e.target.id==='notes')a.notes=e.target.value;else a.answers[e.target.dataset.q]=e.target.value;update(true)}
 update(false);scrollTo(0,0)
}
function update(save){
 const a=practice
 $('#count').textContent=a.answers.filter(x=>x.trim()).length+' / '+a.answers.length+' answered · '+a.flags.length+' flagged'
 a.answers.forEach((x,j)=>{const b=$('[data-action="jump:'+j+'"]');b.textContent=(j+1)+(a.flags.includes(j)?' ⚑':x?' ✓':'')})
 if(!save||!a.record)return
 $('#status').textContent='Saving…'
 state.drafts=state.drafts.filter(x=>x.drill!==a.id).concat({drill:a.id,revision:a.rev,content:JSON.stringify(a)})
 clearTimeout(saveTimer)
 saveTimer=setTimeout(()=>{queue=queue.then(()=>api('draft',a)).then(()=>{if($('#status'))$('#status').textContent='Saved'}).catch(()=>toast('Draft not saved. Check your connection.'))},350)
}
async function learningAction(key,id){
 if(['gap','match','spell'].includes(key))return wordRound(key)
 if(key==='nextWord')return wordRound(round.mode,id)
 if(key==='template')return studio('bank',0,state.templates.find(d=>d.id===id))
 if(key==='lane'){lane=id;render()}
 if(key==='card'){
 const l=cards()[id%cards().length];deck=id
 modal(l.title,`<p>${esc(l.chapter)} · Recall its meaning before revealing.</p><details><summary>Reveal definition</summary><p>${esc(l.body)}</p></details><div class="wrap">${btn('Test recall','lesson:'+l.id,'primary')}${btn('Next card','card:'+(id+1),'soft')}</div>`)
 }
 if(key==='drill')startSet(id)
 if(key==='passage'||key==='questions')$(key==='passage'?'#textpanel':'#questions').scrollIntoView()
 if(key==='jump')$('#q'+id).scrollIntoView({block:'center'})
 if(key==='size')$('.workspace').classList.toggle('large')
 if(key==='flag'||key==='mark'){
 const v=key==='flag'?'flags':'marks',a=practice
 a[v]=a[v].includes(id)?a[v].filter(x=>x!==id):a[v].concat(id)
 const b=$('[data-action="'+key+':'+id+'"]')
 if(v==='flags')b.textContent=a[v].includes(id)?'Unflag':'Flag for review'
 else b.classList.toggle('marked')
 update(true)
 }
 if(key==='grade'&&confirm('Submit this set, including unanswered questions?')){
 const submit=$('[data-action="grade"]');submit.disabled=true
 try{clearTimeout(saveTimer);await queue;const r=await api('grade',practice);await refresh();results(r.report,r.score)}finally{submit.disabled=false}
 }
 if(key==='history'){const r=state.results.find(x=>x.id===id);results(JSON.parse(r.review),r.score)}
 if(key==='bank'||key==='course')studio(key,id)
 if(key==='add')$('#items').insertAdjacentHTML('beforeend',item({}))
 if(key==='remove'&&confirm('Remove this question from the editor?'))$('#items').children[id]?.remove()
}
function field(label,name,val='',long=false){
 return `<label>${label}${long?`<textarea rows="5" name="${name}">${esc(val)}</textarea>`:`<input name="${name}" value="${esc(val)}">`}</label>`
}
function item(q){
 return `<fieldset class="question"><legend>Question</legend>${field('Prompt','prompt',q.prompt)}${field('Choices separated by | or blank for text','choices',q.choices)}${field('Correct text or accepted variants separated by |','solution',q.solution)}${field('Explanation and evidence','evidence',q.evidence)}<div class="wrap">${['Move up','Duplicate','Remove'].map(x=>`<button type="button" class="soft" data-op="${x}">${x}</button>`).join('')}</div></fieldset>`
}
function studio(k,id,source){
 const course=k==='course',l=source||state[course?'editor':'bank'].find(x=>x.id===id)||{}
 const select=(name,arr)=>`<label>${name}<select name="${name}">${arr.map(x=>`<option ${l[name]===x?'selected':''}>${x}</option>`).join('')}</select></label>`
 modal(course?'Lesson editor':'Question builder',`<form data-studio="${k}">${field('Title','title',l.title)}
 ${course?select('pathway',paths)+select('skill',[...skills,'Vocabulary'])+field('Chapter or topic','chapter',l.chapter)+field('Explanation and example','body',l.body,true)+field('Check question','question',l.question)+field('Choices separated by |','options',l.options)+field('Correct choice number, starting at 1','answer',(l.answer||0)+1)+field('Feedback','explanation',l.explanation):select('track',['Academic','General Training','Part 1','Part 2','Part 3','Part 4'])+field('Reading passage or listening transcript','passage',l.passage,true)+`<label>Public, licensed PCM WAV · 8 MB max<input type="file" accept=".wav" name="audio"></label>${l.audio?`<audio controls src="/${l.audio}"></audio>`:''}<div id="items">${(l.items||[{}]).map(item).join('')}</div>${btn('Add question','add','soft')}`}
 <label class="choice"><input type="checkbox" name="published" ${l.published?'checked':''}>Publish to students</label><button class="primary">Save changes</button></form>`)
 const form=$('form[data-studio]')
 if(!course)attachRecorder(form)
 form.onclick=e=>{
 const op=e.target.dataset.op,f=e.target.closest('fieldset')
 if(op==='Remove'&&confirm('Remove question?'))f.remove()
 if(op==='Move up'&&f.previousElementSibling)f.previousElementSibling.before(f)
 if(op==='Duplicate')f.after(f.cloneNode(true))
 }
 form.onsubmit=async e=>{
 e.preventDefault()
 const b={id,...Object.fromEntries(new FormData(form)),published:form.elements.published.checked}
 const submit=form.querySelector('.primary')
 submit.disabled=true
 try{
 if(l.published&&!b.published&&!confirm('Unpublish this material?'))return
 if(course)b.answer=Number(b.answer)-1
 else{
 b.items=[...form.querySelectorAll('fieldset')].map(f=>Object.fromEntries([...f.querySelectorAll('input')].map(x=>[x.name,x.value.trim()])))
 if(b.audio.size){
 if(b.audio.size>8000000)throw Error('Maximum 8 MB')
 b.file=await new Promise((resolve,reject)=>{const r=new FileReader();r.onload=()=>resolve(r.result.split(',')[1]);r.onerror=()=>reject(Error('File read failed'));r.readAsDataURL(b.audio)})
 }
 delete b.audio
 }
 await api(k,b);dialog.close();await refresh();toast('Saved')
 }catch(error){fail(error)}finally{submit.disabled=false}
 }
}