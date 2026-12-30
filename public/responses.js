const promptFor=id=>state.prompts.find(p=>p.id===id)
const workLabel=p=>`${p.skill} · ${p.track==='Both'?'':p.track+' · '}${p.skill==='Writing'?'Task':'Part'} ${p.part}`
const criteriaFor=p=>p.skill==='Speaking'?['Fluency and coherence','Lexical resource','Grammar','Pronunciation']:[p.part===1?'Task achievement':'Task response','Coherence and cohesion','Lexical resource','Grammar']
const average=ratings=>ratings?.length===4&&ratings.every(Number.isFinite)?Math.round(ratings.reduce((a,b)=>a+b,0)/2)/2:null
function responsePage(staffMode){
 const original=learningPage(staffMode)
 const inbox=`<section><div class="line"><h2>${staffMode?'Submission inbox':'My submissions'}</h2>${i('inbox')}</div>
 ${state.inbox.length?`<input class="bankSearch" type="search" placeholder="Filter by task, name or status" aria-label="Search submissions">${state.inbox.map(r=>{
 const p=promptFor(r.prompt)
 return btn(`${badge(p.skill)}<span class="grow">${staffMode?esc(r.name)+' · ':''}${esc(p.title)}<small>${workLabel(p)} · ${r.created} UTC</small></span><span class="statusTag">${r.status}</span>`,'submission:'+r.id,'row')
 }).join('')}`:'<p>No submissions yet.</p>'}</section>`
 if(staffMode)return original.replace('</h1>', '</h1>'+inbox)
 if(page==='My Progress')return original.replace('</h1>','</h1>'+inbox+`<section><h2>Writing · ${esc(user?.track||'Academic')}</h2><p>${state.writingEstimate==null?'Unassessed. Complete both tasks and receive all four teacher ratings on each.':'Unofficial estimate · '+state.writingEstimate.toFixed(1)+' based on the latest fully rated, returned responses. Task 2 counts twice.'}</p></section>`)
 if(page!=='Practice')return original
 return original.replace('</h1>',`</h1><div class="responseGrid">${['Writing','Speaking'].map(s=>`<section class="${s}"><div class="line">${badge(s)}<h2 class="grow">${s} studio</h2></div><p>${s==='Writing'?'Plan, draft and submit your response.':'Practise all three parts and review your recording.'}</p>${btn('Choose a '+(s==='Writing'?'task':'topic')+i('arrow-right'),s==='Writing'?'writingRoom':'speakingRoom','primary')}</section>`).join('')}</div>${user?inbox:''}`)
}
function promptPanel(p){
 return `<div class="taskInfo"><small>${workLabel(p)}</small><h3>${esc(p.title)}</h3><p>${esc(p.task)}</p>${p.visual?.startsWith('[[figure:')?bookContent(p.visual):p.visual?`<table>${p.visual.split('\n').map((row,j)=>'<tr>'+row.split('|').map(x=>j?`<td>${esc(x)}</td>`:`<th>${esc(x)}</th>`).join('')+'</tr>').join('')}</table>`:''}</div>`
}
function chooseRoom(skill){
 const tasks=state.prompts.filter(p=>p.skill===skill).sort((a,b)=>Number(b.track===user?.track)-Number(a.track===user?.track))
 modal(skill+' studio',`<p>${user?'Select an original practice prompt.':'Preview the prompts or sign in to submit work.'}</p>${tasks.map(p=>btn(`<span class="grow">${esc(p.title)}<small>${workLabel(p)} · ${p.seconds/60} min ${state.writing.some(d=>d.prompt===p.id)?'· Resume draft':''}</small></span>${i('chevron-right')}`,'compose:'+p.id,'row')).join('')}`)
}
function countdown(el,seconds){
 const end=Date.now()+seconds*1000
 const tick=()=>{
 const n=Math.max(0,Math.ceil((end-Date.now())/1000))
 el.textContent=n?[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':'):'Time up · review your work'
 if(!n||!el.isConnected)clearInterval(timer)
 }
 const timer=setInterval(tick,500);tick()
 dialog.addEventListener('close',()=>clearInterval(timer),{once:true})
}
function compose(p,revision){
 if(!user)return modal(p.title,promptPanel(p)+btn('Sign in to start','login','primary'))
 const speak=p.skill==='Speaking',draft=state.writing.find(d=>d.prompt===p.id)
 if(draft&&revision!==undefined&&!confirm('Replace the current draft with this submission?'))return
 const initial=revision??draft?.body??''
 modal(speak?'Speaking practice':'Writing practice',`<form data-studio="response" id="composer" class="responseGrid">
 <div>${promptPanel(p)}<details><summary>Strategy tip</summary><p>${esc(p.tip)}</p></details>${speak?`<button type="button" class="soft" id="readTask">Listen to question</button>${p.part===2?'<label>Preparation notes · private to this window<textarea></textarea></label><button id="prep" type="button" class="soft">Start 1 minute preparation</button><b id="timer"></b>':''}`:`<p>Write at least ${p.minimum} words. The practice timer does not submit your work.</p>`}</div>
 <div>${speak?`<div hidden><input type="file" name="audio"></div><label>Optional transcript<textarea name="body" maxlength="16000" placeholder="Type what you said for text feedback.">${esc(initial)}</textarea></label><label class="choice"><input type="checkbox" required name="consent">I agree to store this recording for review by assigned teachers and administrators.</label>`:`<div class="line"><b id="words"></b><b id="timer"></b></div><label>Your response<textarea name="body" maxlength="16000" class="essay" placeholder="Start writing here…">${esc(initial)}</textarea></label><div class="line"><small id="draftStatus" role="status"></small><button type="button" id="saveNow" class="soft">Save draft</button></div>`}
 <button class="primary">Submit for review</button><small>View feedback in My Progress.</small></div></form>`)
 const f=$('#composer'),body=f.elements.body,submit=f.querySelector('.primary'),request=crypto.randomUUID()
 let version=draft?.version||0,timer,saving=Promise.resolve(),dirty=false,submitting=false
 const status=$('#draftStatus')
 function save(){
 clearTimeout(timer)
 const text=body.value
 saving=saving.catch(()=>{}).then(async()=>{
 const r=await api('write',{id:p.id,version,body:text})
 version=r.version
 if(user){
 state.writing=state.writing.filter(x=>x.prompt!==p.id).concat({prompt:p.id,version,body:text})
 }
 if(body.value===text){dirty=false;status.textContent='Draft saved'}
 }).catch(e=>{status.textContent=e.message;throw e})
 return saving
 }
 if(speak){
 attachRecorder(f,p.seconds)
 const read=$('#readTask')
 read.hidden=!('speechSynthesis' in window)
 read.onclick=()=>{speechSynthesis.cancel();const utterance=new SpeechSynthesisUtterance(p.task);utterance.lang='en-GB';utterance.onerror=()=>toast('Question audio unavailable.');speechSynthesis.speak(utterance)}
 if($('#prep'))$('#prep').onclick=e=>{e.target.disabled=true;countdown($('#timer'),60)}
 }else{
 countdown($('#timer'),p.seconds)
 const count=()=>$('#words').textContent=(body.value.trim().match(/\S+/g)||[]).length+' / '+p.minimum+' words'
 count();status.textContent=draft?'Saved draft':'Autosave on'
 body.oninput=()=>{dirty=true;count();status.textContent='Unsaved';clearTimeout(timer);timer=setTimeout(()=>save().catch(()=>{}),650)}
 if(revision!==undefined)body.oninput()
 $('#saveNow').onclick=()=>save().catch(()=>{})
 }
 const guard=e=>{
 if(submitting||(dirty||speak&&f.elements.audio.files.length)&&!confirm('Discard unsaved changes?'))e.preventDefault()
 }
 const leave=e=>{if(dirty||submitting||speak&&f.elements.audio.files.length){e.preventDefault();e.returnValue=true}}
 window.addEventListener('beforeunload',leave)
 const close=dialog.querySelector('[data-action=close]')
 close.onclick=e=>{guard(e);if(e.defaultPrevented)e.stopPropagation()}
 dialog.addEventListener('cancel',guard)
 dialog.addEventListener('close',()=>{window.removeEventListener('beforeunload',leave);clearTimeout(timer);dialog.removeEventListener('cancel',guard);window.speechSynthesis?.cancel()},{once:true})
 f.onsubmit=async e=>{
 e.preventDefault()
 if(submitting)return
 const file=speak&&f.elements.audio.files[0]
 if(speak&&!file)return fail(Error('Record an answer first.'))
 if(!speak&&!body.value.trim())return fail(Error('Write your answer first.'))
 if(!confirm('Send this response to your academy for review?'))return
 submitting=true;submit.disabled=body.readOnly=true
 if(speak)$('#capture').disabled=true
 else $('#saveNow').disabled=true
 try{
 clearTimeout(timer)
 if(!speak&&dirty)await save()
 else await saving
 const b={id:p.id,body:body.value,version,request,consent:speak&&f.elements.consent.checked}
 if(file)b.audio=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result.split(',')[1]);reader.onerror=()=>reject(Error('Could not read audio.'));reader.readAsDataURL(file)})
 const r=await api('submit',b)
 dialog.close();await refresh();await showResponse(r.id)
 }catch(e){fail(e)}finally{submitting=false;submit.disabled=body.readOnly=false;if(f.isConnected)(speak?$('#capture'):$('#saveNow')).disabled=false}
 }
}
function ratingsView(names,values){
 const band=average(values)
 return `<div class="rubric">${names.map((n,j)=>`<div>${esc(n)}<b>${values[j]??'—'}</b></div>`).join('')}</div>${band!==null?`<p>Unofficial task estimate · ${band.toFixed(1)}</p>`:''}`
}
async function showResponse(id){
 const r=await api('response',{id}),p=promptFor(r.prompt),f=r.feedback,staffMode=user.role!=='student',a=r.ai
 modal(r.status+' · '+p.title,`<div class="responseGrid review">
 <div>${promptPanel(p)}<h3>Original ${r.audio?'recording':'response'}</h3>${r.audio?'<audio id="privateAudio" controls></audio>':''}<p class="prose">${esc(r.body)}</p></div>
 <div><h3>Teacher feedback</h3>${f?ratingsView(criteriaFor(p),f.ratings)+`<p class="prose">${esc(f.comments)}</p>`:'<p>Awaiting review.</p>'}
 ${staffMode?`<form data-studio="review" id="markWork"><div class="rubric">${criteriaFor(p).map((n,j)=>`<label>${n}<input name="rating" type="number" min="0" max="9" step=".5" placeholder="Optional" value="${f?.ratings[j]??''}"></label>`).join('')}</div><label>Feedback<textarea maxlength="6000" required name="comments">${esc(f?.comments)}</textarea></label><label>Decision<select name="decision"><option value="Returned">Return feedback</option><option value="Revise">Request revision</option></select></label><button class="primary">Send feedback</button></form>`:`<div class="wrap">${btn(r.audio?'Try again':'Revise response','reviseWork:'+id,'soft')}${btn('Delete submission','withdrawWork:'+id,'link')}</div>`}
 <hr><h3>AI feedback · unofficial</h3>
 ${a?ratingsView(a.criteria,a.ratings)+['strengths','improvements','correction','revision','exercise'].map(k=>`<b>${k[0].toUpperCase()+k.slice(1)}</b><p class="prose">${esc(a[k])}</p>`).join(''):staffMode?'<p>No AI review requested.</p>':!state.provider?'<p>AI service is not configured. Teacher review remains available.</p>':r.body.trim().length<20?'<p>AI review requires at least 20 characters of response text.</p>':`<p>Send only the assignment and your text to ${esc(state.provider)}. Remove personal details before submitting. ${r.audio?'Transcript only. No audio, pronunciation or fluency scoring.':''}</p>${btn('Consent and request AI review','aiWork:'+id,'soft')}`}
 </div></div>`)
 if(r.audio){
 const url=URL.createObjectURL(new Blob([Uint8Array.from(atob(r.audio),c=>c.charCodeAt(0))],{type:'audio/wav'}))
 $('#privateAudio').src=url
 dialog.addEventListener('close',()=>URL.revokeObjectURL(url),{once:true})
 }
 const form=$('#markWork')
 if(form)form.onsubmit=async e=>{
 e.preventDefault()
 const button=form.querySelector('button')
 button.disabled=true
 try{
 const data=new FormData(form)
 await api('review',{id,ratings:data.getAll('rating').map(x=>x===''?null:Number(x)),comments:data.get('comments'),status:data.get('decision')})
 dialog.close();await refresh();toast('Feedback returned')
 }catch(error){fail(error)}finally{button.disabled=false}
 }
}
async function responseAction(key,id){
 switch(key){
 case 'writingRoom':chooseRoom('Writing');break
 case 'speakingRoom':chooseRoom('Speaking');break
 case 'compose':compose(promptFor(id));break
 case 'submission':await showResponse(id);break
 case 'reviseWork':{
 const r=await api('response',{id})
 dialog.close();await new Promise(resolve=>setTimeout(resolve,50))
 compose(promptFor(r.prompt),r.audio?undefined:r.body);break}
 case 'withdrawWork':if(confirm('Permanently delete this submission, audio and feedback?')){await api('withdraw',{id});dialog.close();await refresh()}break
 case 'aiWork':{
 const button=dialog.querySelector('[data-action="aiWork:'+id+'"]')
 button.disabled=true;button.textContent='Reviewing…'
 try{await api('assess',{id,consent:true});if(button.isConnected&&dialog.open)await showResponse(id)}
 finally{button.disabled=false;button.textContent='Consent and request AI review'}
 break}
 default:return false
 }
 return true
}