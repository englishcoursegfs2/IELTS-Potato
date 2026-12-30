let chosenDay=0
function goalFields(){
 if(!state.plan)return ''
 const g=state.plan.goal
 const select=(label,name,values)=>`<label>${label}<select name="${name}">${['',...values].map(x=>`<option value="${x}" ${g[name]===x?'selected':''}>${x||'Not specified'}</option>`).join('')}</select></label>`
 return `<details ${g.student?'':'open'}><summary>Personalise your plan</summary>${select('Current English level','level',['Beginner','Intermediate','Advanced'])}<label>Current band · self-estimate<input type="number" name="estimate" step=".5" min="0" max="9" value="${esc(g.estimate)}"></label>${select('Strongest skill','strongest',skills)}${select('Reason for studying','reason',['University admission','Scholarship','Immigration','Professional registration','Career','Personal achievement'])}<label>Plan length · days<input list="durations" type="number" required name="duration" min="1" max="730" value="${g.duration}"><datalist id="durations">${[30,60,90,180].map(n=>`<option value="${n}"></option>`).join('')}</datalist></label><small>Choose 30, 60, 90, 180 or enter your own duration.</small>${g.student?'<label class="choice"><input type="checkbox" name="restart">Restart the plan today</label>':''}</details>`
}
const shiftDay=n=>new Date(Date.parse(state.plan.today)+86400000*n).toISOString().slice(0,10)
const dayDiff=(d,start)=>Math.round((Date.parse(d)-Date.parse(start))/86400000)
function remaining(){
 const {today,goal}=state.plan
 return Math.max(0,Math.min(goal.duration-dayDiff(today,goal.start),user.exam?dayDiff(user.exam,today):730))
}
const didToday=l=>state.plan.log.some(r=>r.lesson===l.id&&r.day===state.plan.today&&r.correct)
function priorities(){
 const p=state.plan
 return skills.map(skill=>{
 const evidence=[]
 const diag=p.history[0]?.result.filter(r=>r.skill===skill)
 if(diag?.length)evidence.push([1-diag.filter(x=>x.correct).length/diag.length,'diagnostic'])
 const recent=p.log.filter(r=>r.skill===skill).slice(0,8)
 if(recent.length)evidence.push([1-recent.filter(x=>x.correct).length/recent.length,'recent checks'])
 const test=[...p.scores,...state.results].find(x=>x.skill===skill&&x.total)
 if(test)evidence.push([1-test.score/test.total,'test accuracy'])
 const rated=p.ratings.find(x=>x.skill===skill&&JSON.parse(x.ratings).every(Number.isFinite))
 if(rated)evidence.push([1-JSON.parse(rated.ratings).reduce((n,v)=>n+v,0)/(4*(user.target||9)),'teacher review'])
 const focus=skill===user.focus
 const weight=(focus?0.4:0)-(skill===p.goal.strongest?.trim()?0.15:0)+evidence.reduce((n,x)=>n+x[0],0)/Math.max(1,evidence.length)
 return {skill,weight,why:[...(focus?['your focus']:[]),...evidence.map(x=>x[1])].join(', ')||'balanced practice'}
 }).sort((a,b)=>b.weight-a.weight)
}
function scheduleFor(offset){
 if(offset>=remaining())return []
 const p=state.plan,day=shiftDay(offset),rank=priorities(),used=[],g=p.goal
 const focus=rank[offset%3===0?0:offset%4].skill
 const level=g.level==='Advanced'||g.estimate>=6.5?'Advanced':g.level==='Intermediate'||g.estimate>=5?'Development':'Foundation'
 const boost=l=>{
 const card=state.cards.find(c=>c.lesson===l.id)
 if(card&&card.due<=Date.now()+offset*86400000)return 150
 return (complete(l)?0:40)+(l.skill===focus?25:0)+(l.pathway===level?12:0)+(l.skill==='Vocabulary'?5:0)+(l.id*offset%11)
 }
 const available=lessons.filter(l=>!p.changes.some(c=>c.lesson===l.id&&(c.day===day||c.day<=day&&c.destination>day)))
 const add=(l,force=false)=>{
 if(!used.includes(l)&&(force||used.reduce((n,x)=>n+x.minutes,0)+l.minutes<=user.minutes))used.push(l)
 }
 if(!offset)available.filter(didToday).forEach(l=>add(l,true))
 available.filter(l=>p.changes.some(c=>c.lesson===l.id&&c.destination===day)).forEach(l=>add(l,true))
 const pool=available.sort((a,b)=>boost(b)-boost(a)||a.id-b.id)
 for(const l of pool)if(!used.some(x=>x.skill===l.skill))add(l)
 for(const l of pool)if(used.length<5)add(l)
 return used
}
function recommendation(){
 return scheduleFor(0).find(l=>!didToday(l))||order(lessons)[0]
}
function planRows(ls,n,editable=true){
 return ls.map(l=>`<div class="planRow">${btn(`${badge(l.skill)}<span class="grow"><b>${esc(l.title)}</b><small>${l.skill} · ${l.minutes} min ${!n&&didToday(l)?'· Done':complete(l)?'· Review':''}</small></span>${i(!n&&didToday(l)?'circle-check':'chevron-right')}`,'lesson:'+l.id,'row')}${editable&&(n||!didToday(l))?btn('Edit','moveTask:'+l.id,'soft'):''}</div>`).join('')
}
function studyPage(){
 if(!state.plan)return `<h1>Study Plan</h1><section><h2>Build a daily routine</h2><p>Sign in to set a deadline, take the strategy check and schedule lessons.</p>${btn('Sign in','login','primary')}</section>`
 const p=state.plan,g=p.goal,daysLeft=remaining(),top=priorities()[0],quiz=p.history[0]
 if(chosenDay>=daysLeft)chosenDay=0
 const n=chosenDay,day=shiftDay(n),ls=scheduleFor(n)
 const total=ls.reduce((a,l)=>a+l.minutes,0)
 const changed=p.changes.filter(c=>c.day===day)
 return `<div class="line"><h1>Study Plan</h1>${btn(i('sliders-horizontal')+' Goals','profile','soft')}</div>
 <section class="mockIntro"><small>${esc(user.track)} · ${g.duration}-day plan ${user.target?'· Target '+user.target.toFixed(1):''}</small><h2>${daysLeft?daysLeft+' study days left':'Plan finished'}</h2><p>${daysLeft?'Study through '+date(shiftDay(daysLeft-1))+' · '+user.minutes+' minutes a day.':'Edit your goals to start a new plan or update the exam date.'} ${esc(g.reason)}</p></section>
 <div class="split"><section><div class="line"><h2>${n?date(day):'Today’s plan'}</h2><small>${total} min</small></div>
 <div id="planDays">${Array.from({length:Math.min(7,daysLeft)},(_,j)=>btn(`${new Date(shiftDay(j)+'T12:00').toLocaleDateString('en-GB',{weekday:'short'})}<b>${Number(shiftDay(j).slice(-2))}</b>`,'planDay:'+j,j===n?'primary':'soft')).join('')}</div>
 ${daysLeft?`<label>View another day<input type="date" id="planDate" min="${p.today}" max="${shiftDay(daysLeft-1)}" value="${day}"></label>`:''}
 ${total>user.minutes?'<p>Added tasks take you over your daily goal.</p>':''}${planRows(ls,n)||'<p>No activities scheduled.</p>'}
 ${changed.map(c=>`<div class="line"><small>${esc(lessons.find(l=>l.id===c.lesson)?.title)} · ${c.destination?'Moved to '+date(c.destination):'Skipped'}</small>${btn('Undo','restoreTask:'+c.lesson,'link')}</div>`).join('')}</section>
 <div class="stack"><section><small>RECOMMENDED FOCUS</small><h2>${top.skill}</h2><p>Based on ${top.why}. Recommendations change as you practise.</p>${btn('Browse lessons','Learn','link')}</section>
 <section><h2>Strategy check</h2><p>${quiz?'Last result · '+quiz.result.filter(x=>x.correct).length+'/8':'Eight questions to guide your study priorities.'} This checks strategies using text examples. It does not predict a band.</p><div class="wrap">${btn(quiz?'Retake':'Start diagnostic','diagnose','primary')}${quiz?btn('Review','diagReview','soft'):''}</div></section>
 <section><h2>Next milestones</h2><p>Practise on ${Math.min(5,daysLeft)} of the next ${Math.min(7,daysLeft)} days. ${daysLeft?'Review your progress on '+date(shiftDay(Math.min(29,daysLeft-1)))+'.':''}</p>${daysLeft?`<p>Suggested mock · ${date(shiftDay(Math.min(6,daysLeft-1)))}</p>${btn('Choose mock test','Mock Tests','soft')}`:''}</section></div></div>`
}
function insights(){
 const p=state.plan
 function period(n){
 const log=p.log.filter(x=>x.day>=shiftDay(1-n))
 return `<section><h3>Last ${n} days</h3><p>${new Set(log.map(x=>x.day)).size} active lesson days · ${log.length} answers</p>${[...skills,'Vocabulary'].map(skill=>{
 const ls=log.filter(x=>x.skill===skill),v=ls.filter(x=>x.correct).length
 return `<div class="${skill}"><div class="line"><small>${skill}</small><b>${ls.length?v+'/'+ls.length+' · '+Math.round(v*100/ls.length)+'%':'—'}</b></div><progress aria-label="${skill} accuracy" max="${ls.length||1}" value="${v}"></progress></div>`
 }).join('')}</section>`
 }
 return `<section><div class="line"><h2>Learning insights</h2>${btn('Study Plan','Study Plan','link')}</div><p>Lesson and vocabulary answers since tracking began, including retries. A dash means no data.</p><div class="responseGrid">${period(7)}${period(30)}</div></section>`
}
function planPage(staff){
 if(staff)return examPage(staff)
 if(page==='Study Plan')return studyPage()
 const html=examPage(false)
 return page==='My Progress'&&state.plan?html.replace('</h1>','</h1>'+insights()):html
}
function diagReview(){
 const result=state.plan.history[0].result
 modal('Strategy check',`<h3>${result.filter(x=>x.correct).length} of 8 correct</h3><p>Text-based check · no band estimate</p>${result.map((r,j)=>{
 const q=state.plan.quiz[j],choices=q.options.split('|')
 return `<details><summary>${r.correct?'✓':'✗'} ${r.skill} · ${j+1}</summary><p>${esc(q.question)}</p><b>Your answer · ${esc(choices[r.selected])}</b><p>Correct · ${esc(choices[r.answer])}<br>${esc(r.reason)}</p></details>`
 }).join('')}${btn('Return to plan','close','primary')}`)
 dialog.scrollTop=0
}
async function planAction(key,id){
 const p=state.plan
 switch(key){
 case 'planDay':chosenDay=id;render();break
 case 'moveTask':{
 const day=shiftDay(chosenDay)
 modal(lessons.find(l=>l.id===id).title,`<p>Adjust the activity for ${date(day)}.</p>${chosenDay+1<remaining()?`<label>Move to<input type="date" id="moveDate" min="${shiftDay(chosenDay+1)}" max="${shiftDay(remaining()-1)}" value="${shiftDay(chosenDay+1)}"></label>${btn('Reschedule','confirmMove:'+id,'primary')}`:''}${btn('Skip this day','skipTask:'+id,'link')}`)
 break}
 case 'skipTask':case 'confirmMove':case 'restoreTask':{
 const destination=$('#moveDate')?.value
 if(key==='confirmMove'&&(!destination||!$('#moveDate').reportValidity()))throw Error('Choose a later study day.')
 await api('schedule',{day:shiftDay(chosenDay),lesson:id,destination,action:key==='skipTask'?'skip':key==='restoreTask'?'undo':'move'})
 dialog.close();await refresh();toast('Plan updated');break}
 case 'diagnose':{
 modal('Strategy check',`<form data-studio="diagnostic" id="diagnostic">${p.quiz.map((q,j)=>`<fieldset><legend>${j+1}. ${esc(q.question)}</legend>${q.options.split('|').map((x,k)=>`<label class="choice"><input type="radio" name="q${j}" value="${k}" required>${esc(x)}</label>`).join('')}</fieldset>`).join('')}<button class="primary">Submit answers</button></form>`)
 $('#diagnostic').onsubmit=async e=>{
 e.preventDefault()
 const form=e.target,data=new FormData(form),button=form.querySelector('button')
 button.disabled=true
 try{await api('diagnostic',{answers:p.quiz.map((_,j)=>Number(data.get('q'+j)))});await refresh();if(form.isConnected&&dialog.open)diagReview()}
 catch(error){fail(error);button.disabled=false}
 }
 break}
 case 'diagReview':diagReview();break
 default:return false
 }
 return true
}
document.addEventListener('change',e=>{
 if(e.target.id==='planDate'&&e.target.value&&e.target.checkValidity()){
 chosenDay=dayDiff(e.target.value,state.plan.today);render()
 }
})