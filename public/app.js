const $=s=>document.querySelector(s), root=$('main'), dialog=$('dialog')
const icons={Listening:'headphones',Reading:'book-open',Writing:'pen-line',Speaking:'mic',Vocabulary:'languages'}
const skills=Object.keys(icons).slice(0,4)
const nav=['Home','Learn','Practice','Mock Tests','Vocabulary','Study Plan','Leaderboard','My Progress']
const symbols=['house','book-open','target','clipboard-list','languages','calendar-days','trophy','chart-no-axes-column','user-round']
const esc=s=>String(s??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt()+';')
const i=(icon,size=19)=>`<i data-lucide="${icon}" width="${size}" height="${size}" aria-hidden="true"></i>`
const btn=(label,a,cls='')=>`<button class="${cls}" data-action="${esc(a)}">${label}</button>`
const badge=s=>`<span class="badge ${s}">${i(icons[s],22)}</span>`
const stamp=d=>new Date(d).toLocaleDateString('sv-SE')
const date=d=>new Date(d+'T00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short',year:'numeric'})
let state,user,done,lessons,days,streak,page,install,active,toastTimer
const complete=l=>done.some(x=>x.lesson===l.id)
const order=ls=>[...ls].sort((a,b)=>Number(complete(a))-Number(complete(b))||Number(b.skill===user?.focus)-Number(a.skill===user?.focus))
const list=ls=>ls.map(l=>btn(`${badge(l.skill)}<span class="grow"><b>${esc(l.title)}</b><small>${l.skill} · ${l.minutes} min</small></span>${complete(l)?i('circle-check',22):i('chevron-right')}`,'lesson:'+l.id,'row '+(complete(l)?'done':''))).join('')||'<p>No lessons published yet.</p>'
const draw=()=>lucide.createIcons({attrs:{'stroke-width':1.9}})
function toast(msg){
 const el=$('#toast');el.textContent=msg;el.hidden=false;clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.hidden=true,4000)
}
function modal(title,html){
 dialog.innerHTML=`<div class="line"><h2>${esc(title)}</h2><button aria-label="Close" data-action="close">${i('x')}</button></div>${html}<p role="alert"></p>`
 draw();if(!dialog.open)dialog.showModal()
}
async function api(action,b){
 const r=await fetch('/api/'+action,b?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(b)}:{})
 const data=await r.json()
 if(r.status===401&&user){dialog.close();await refresh();auth('login')}
 if(!r.ok)throw Error(data.error)
 return data
}
async function refresh(){
 state=await api('state')
 user=state.user;lessons=state.lessons;done=state.done||[]
 days=done.map(d=>stamp(d.completed.replace(' ','T')+'Z'))
 const cursor=new Date()
 if(!days.includes(stamp(cursor)))cursor.setDate(cursor.getDate()-1)
 streak=0
 while(days.includes(stamp(cursor))){streak++;cursor.setDate(cursor.getDate()-1)}
 render()
}
function week(){
 return `<section><div class="line"><h2>This week</h2>${i('calendar-days')}</div><div class="week">${Array.from({length:7},(_,j)=>{
 const d=new Date();d.setDate(d.getDate()-(d.getDay()+6)%7+j)
 return `<div class="${stamp(d)===stamp(new Date())?'today':''}"><small>${'MTWTFSS'[j]}</small><span>${days.includes(stamp(d))?i('check',16):d.getDate()}</span></div>`
 }).join('')}</div><small>${streak?streak+' day streak':'Complete a lesson to start your streak.'}</small></section>`
}
function stats(){
 return `<section class="stats">${[['gauge','Estimated band','Unassessed'],['target','Target band',user?.target?.toFixed(1)||'Set goal'],['flame','Study streak',streak+(streak===1?' day':' days')],['circle-check','Completed',done.length+(done.length===1?' activity':' activities')],['calendar-days','Exam date',user?.exam?date(user.exam):'Set date']].map(([icon,k,v],j)=>btn(`${i(icon,23)}<span><small>${k}</small><b>${v}</b></span>`,[1,4].includes(j)?'profile':'My Progress')).join('')}</section>`
}
function home(){
 const sorted=order(lessons),next=state.plan?recommendation():sorted[0],plan=[]
 let total=0
 for(const l of lessons.filter(l=>!complete(l)||done.some((d,j)=>d.lesson===l.id&&days[j]===stamp(new Date()))).sort((a,b)=>Number(b.skill===user?.focus)-Number(a.skill===user?.focus))){
 if(plan.length<3&&total+l.minutes<=(user?.minutes||30)){plan.push(l);total+=l.minutes}
 }
 if(state.plan){plan.splice(0,plan.length,...scheduleFor(0));total=plan.reduce((n,l)=>n+l.minutes,0)}
 const word=lessons.filter(l=>l.skill==='Vocabulary')
 const w=word[Math.floor(Date.now()/86400000)%word.length]
 return `<section class="hero"><div class="eyebrow">${i('graduation-cap')} ${esc(user?.track||'IELTS Academy')}</div><h1>${user?'Welcome back, '+esc(user.name.split(' ')[0])+'!':'Welcome to English Potato!'}</h1><p>Small Steps. Big Dreams. Your Journey to Band 9.</p>${next?btn((complete(next)?'Review lessons':'Continue learning')+i('arrow-right'),'lesson:'+next.id,'primary'):btn('Study goals','profile','primary')}</section>
 ${stats()}
 <section class="libraryLink"><div class="line"><div><h3>Practice library</h3><small>Choose a collection</small></div><div class="wrap">${btn("Independent Practice","Practice","soft")}${btn("Cambridge IELTS 21","Mock Tests","soft")}</div></div></section>
 <div class="line heading"><h2>Your IELTS skills</h2>${btn('View progress '+i('arrow-right',16),'My Progress','link')}</div>
 <div class="skills">${skills.map(s=>{
 const ls=order(lessons.filter(l=>l.skill===s)),n=ls.filter(complete).length
 return `<section class="${s}"><div class="line">${badge(s)}<span class="grow"><h3>${s}</h3><small>Unassessed</small></span></div><p>${esc(ls[0]?.title||'No active lessons')}</p><progress aria-label="Lesson progress" value="${n}" max="${ls.length||1}"></progress><div class="line"><small>${n}/${ls.length} lessons</small>${ls.length?btn('Practice '+i('arrow-right',16),s==='Writing'?'writingRoom':s==='Speaking'?'speakingRoom':'lesson:'+ls[0].id,'link'):''}</div></section>`
 }).join('')}</div>
 <div class="split"><section><div class="line"><h2>Today’s study plan</h2>${btn(i('sliders-horizontal',16)+' Edit goals','profile','link')}</div><p>${plan.filter(l=>state.plan?didToday(l):complete(l)).length} of ${plan.length} complete · ${total} min</p>${plan.length?(state.plan?planRows(plan,0,false):list(plan)):'All caught up for today.'}</section><div class="stack">${week()}${w?`<section><small>WORD OF THE DAY</small><h2>${esc(w.title)}</h2><p>${esc((w.body.split('—')[1]||w.body).split('.')[0])}.</p>${btn('Explore word '+i('arrow-right',16),'lesson:'+w.id,'link')}</section>`:''}</div></div>
 <section><h2>Study shortcuts</h2><div class="wrap">${['Learn','Mock Tests','Study Plan','Leaderboard'].map(x=>btn(i(symbols[nav.indexOf(x)])+x,x,'soft')).join('')}</div><p>${done.length?'First lesson completed.':'Your first achievement awaits.'} </p></section>`
}
function student(){
 if(page==='Home')return home()
 if(page==='My Progress')return `<h1>My Progress</h1>${stats()}${week()}<section><h2>Completed lessons</h2>${done.length?list(done.map(d=>lessons.find(l=>l.id===d.lesson)).filter(Boolean)):'<p>Finish your first lesson to see it here.</p>'}</section>`
 if(page==='Learn'||page==='Practice'||page==='Vocabulary'){
 let ls=order(lessons.filter(l=>page!=='Vocabulary'||l.skill==='Vocabulary'))
 return `<h1>${page}</h1><section><h2>${page==='Learn'?'Foundation lessons':page==='Practice'?'Quick checks':'Academic vocabulary'}</h2><p>${page==='Practice'?'Use the short passage or example to answer, then review the explanation.':'Choose a lesson to study and check your understanding.'}</p>${list(ls)}</section>`+(page==='Vocabulary'?`<section><h2>Saved words</h2>${list(ls.filter(l=>state.saved?.includes(l.id)))}</section>`:'')
 }
 const info={'Mock Tests':['Test format','Listening takes about 30 minutes, Reading and Writing each take 60 minutes, and Speaking takes 11–14 minutes. Full simulations are planned for Phase 4.'],'Leaderboard':['Learning champions','Opt-in rankings will open in Phase 6. Your learning history stays private.']}[page]
 return `<h1>${page}</h1><section><img width="110" src="/potato.svg" alt="English Potato"><h2>${info[0]}</h2><p>${info[1]}</p>${btn('Browse lessons','Learn','primary')}</section>`
}
function staff(){
 const admin=user.role==='admin',people=state.people
 const students=people.filter(p=>p.role==='student'||!admin),teachers=people.filter(p=>p.role==='teacher')
 return `<h1>${admin?'Admin Studio':'Teacher workspace'}</h1><section><h2>Overview</h2><p>${students.length} students · ${students.reduce((n,p)=>n+p.total,0)} completed activities ${admin?' · '+teachers.length+' teachers · '+state.catalog.filter(l=>l.published).length+' published lessons':''}</p></section>
 <section><h2>${admin?'Student enrolment':'Assigned students'}</h2>${students.map(p=>`<div class="row"><span class="grow">${esc(p.name)} #${p.id}<small>${p.total} completed</small></span>${admin?`<form data-kind="assign"><input type="hidden" name="student" value="${p.id}"><select aria-label="Teacher for student ${p.id}" name="teacher"><option value="0">Unassigned</option>${teachers.map(t=>`<option value="${t.id}" ${state.links.some(x=>x.student===p.id&&x.teacher===t.id)?'selected':''}>${esc(t.name)} #${t.id}</option>`).join('')}</select><button class="soft">Save</button></form>`:''}</div>`).join('')||'<p>No students yet.</p>'}</section>`+(admin?`<section><h2>Curriculum</h2>${state.catalog.map(l=>`<div class="row"><span class="grow">${esc(l.title)}</span>${btn(l.published?'Unpublish':'Publish','publish:'+l.id,'soft')}</div>`).join('')}</section><section><h2>Audit log</h2>${state.events.map(x=>`<p>${x.created} UTC · ${esc(x.event)}</p>`).join('')||'No changes yet.'}</section>`:'')
}
function render(){
 Collins.close()
 if(state.sitting){renderExam(state.sitting);return}
 stopExamUI()
 const isStaff=user&&user.role!=='student'
 page=location.hash.slice(1).replaceAll('%20',' ')||'Home'
 const courseRoute=page.match(/^(Learn|Practice)\/Collins\/([0-2])\/(\d+)$/)
 if(courseRoute)page=courseRoute[1]
 if(!nav.includes(page))page='Home'
 const tabs=(mobile=false)=>(mobile?[...nav.slice(0,4),'Profile']:nav).map((x,j)=>btn((mobile?i(symbols[j===4?8:j]):'')+(mobile&&j===3?'Tests':x),x==='Profile'?'menu':x,x===page?'current':'')).join('')
 $('header').innerHTML=`<div class="bar"><a href="#Home" class="brand"><img src="/potato.svg" alt=""><span>English Potato<small>IELTS ACADEMY</small></span></a>${isStaff?'<b>Staff</b>':`<nav>${tabs()}</nav><nav class="mobile">${tabs(true)}</nav>`}<div class="tools">${install?btn(i('download')+' Install','install','soft'):''}${isStaff?'':`<span class="streak">${i('flame')} ${streak}</span><button aria-label="Notifications" data-action="notifications">${i('bell',21)}</button>`}${user?btn(esc(user.name[0].toUpperCase()),'menu','avatar'):btn('Sign in','login','primary')}</div></div>`
 if(!isStaff&&courseRoute&&Collins.reader(+courseRoute[2],+courseRoute[3])){draw();return}
 let html=planPage(isStaff)
 if(!isStaff&&['Learn','Practice'].includes(page))html=html.replace('</h1>',()=>'</h1>'+Collins.library())
 root.innerHTML=html
 draw()
}
function auth(kind){
 const reset=kind==='reset',register=kind==='register',title=reset?'Reset password':register?'Create account':'Sign in'
 modal(title,`<form data-kind="${kind}">${register?'<label>Display name<input required maxlength="48" name="name" autocomplete="name"></label>':''}
 ${reset?'<p>Contact your academy administrator for a private recovery code after verifying your identity.</p><label>Recovery code<input name="code" required></label>':'<label>Email<input required type="email" name="email" autocomplete="email"></label>'}
 <label>${reset?'New password':'Password'}<input required minlength="12" maxlength="128" type="password" placeholder="At least 12 characters" name="password" autocomplete="${kind==='login'?'current-password':'new-password'}"></label><button class="primary">${title}</button></form><div class="wrap">${kind==='login'?btn('Create account','register','link')+btn('Forgot password?','reset','link'):btn('Sign in','login','link')}</div>`)
}
function profile(){
 if(!user)return auth('register')
 const select=(label,key,values)=>`<label>${label}<select name="${key}">${values.map(v=>`<option value="${v}" ${user[key]==v?'selected':''}>${v||'No preference'}</option>`).join('')}</select></label>`
 modal('Profile & study goals',`<form data-kind="profile"><label>Display name<input name="name" maxlength="48" required value="${esc(user.name)}"></label>${select('Test type','track',['Academic','General Training'])}${select('Focus skill','focus',['',...skills])}${select('Minutes per day','minutes',[15,30,45,60])}<label>Target band<input name="target" type="number" min="1" max="9" step=".5" value="${esc(user.target)}"></label><label>Exam date<input name="exam" type="date" value="${esc(user.exam)}"></label>${goalFields()}<button class="primary">Save goals</button></form>`)
}
function lesson(id){
 const l=active=lessons.find(l=>l.id===id)
 modal(l.title,`<small>${l.skill} · ${l.minutes} min</small>${`<p>${esc(l.body)}</p>`}
 ${l.skill==='Vocabulary'?btn(state.saved?.includes(l.id)?'Remove saved word':'Save word','save','soft'):''}
 <form data-kind="answer"><fieldset><legend>${esc(l.question)}</legend>${l.options.split('|').map((x,j)=>`<label class="choice"><input type="radio" name="answer" required value="${j}">${esc(x)}</label>`).join('')}</fieldset><button class="primary">Check answer</button></form><div id="feedback" aria-live="polite"></div>${user?'':`<p>${btn('Sign in','login','link')} to save progress.</p>`}`)
}
async function act(a){
 const [key,id]=a.split(':')
 if(nav.includes(a)){if(location.hash==='#'+encodeURIComponent(a))render();dialog.close();location.hash=a;scrollTo(0,0);return}
 switch(key){
 case 'close':dialog.close();break
 case 'menu':modal(user?.name||'Student menu',`<div class="stack">${user?btn('Profile & goals','profile','soft')+btn('Sign out','logout','soft'):btn('Sign in','login','primary')+btn('Create account','register','soft')}${(!user||user.role==='student')?nav.slice(4).map(x=>btn(x,x,'soft')).join(''):''}${btn('Installation guide','guide','soft')}</div>`);break
 case 'notifications':modal('Notifications',`<p>${user?.exam?'Exam scheduled for '+date(user.exam)+'.':'You’re all caught up.'}</p>`);break
 case 'register':case 'login':case 'reset':auth(key);break
 case 'logout':await api(key,{});dialog.close();location.hash='Home';await refresh();break
 case 'profile':profile();break
 case 'lesson':lesson(+id);break
 default:if(!await planAction(key,+id)&&!await examAction(key,+id)&&!await responseAction(key,+id))await learningAction(key,+id);break
 case 'save':if(!user)return auth('login')
 await api('save',{id:active.id,save:!state.saved.includes(active.id)});await refresh();lesson(active.id);break
 case 'publish':{
 const published=!state.catalog.find(l=>l.id===+id).published
 if(!published&&!confirm('Remove this lesson from student access?'))return
 await api('publish',{id:+id,published});await refresh();break}
 case 'guide':modal('Install English Potato',(install?btn('Install app','install','primary'):'')+'<p>In Safari on iPhone or iPad, open Share and choose Add to Home Screen. On desktop or Android, open your browser menu and choose Install app or Add to Home Screen if available. Sign-in and lessons need an internet connection.</p>');break
 case 'install':dialog.close();await install.prompt();install=null;render();break
 case 'retry':await refresh();break
 }
}
function fail(e){
 const message=navigator.onLine?e.message:'Offline. Reconnect to save changes.'
 if(dialog.open)$('dialog [role=alert]').textContent=message
 else toast(message)
}
document.addEventListener('click',e=>{
 const b=e.target.closest('[data-action]')
 if(b){e.preventDefault();act(b.dataset.action).catch(fail)}
})
document.addEventListener('submit',async e=>{
 e.preventDefault()
 if(e.target.dataset.studio)return
 const f=e.target,k=f.dataset.kind,b=Object.fromEntries(new FormData(f)),submit=f.querySelector('button')
 if(submit.disabled)return
 submit.disabled=true
 try{
 if(k==='answer'){
 const l=active,result=await api(k,{id:l.id,answer:+b.answer,record:!!user})
 if(!f.isConnected)return
 $('#feedback').innerHTML=`<p><b>${result.correct?'Correct!':'Try again.'}</b> ${esc(result.explanation)}</p>`
 if(!result.correct&&l.skill==='Vocabulary')await refresh();if(result.correct){f.hidden=true;await refresh()
 if(f.isConnected){
 const next=order(lessons.filter(x=>x.id!==l.id&&!complete(x)))[0]
 $('#feedback').innerHTML+=next?btn('Next lesson','lesson:'+next.id,'primary'):btn('Finish','close','primary')
 }}
 return
 }
 if(k==='profile'){if(b.duration){b.duration=Number(b.duration);b.estimate=b.estimate?Number(b.estimate):null;b.restart=!!b.restart}b.minutes=+b.minutes;b.target=b.target?+b.target:null}
 if(k==='assign'){b.student=+b.student;b.teacher=+b.teacher}
 await api(k,b)
 dialog.close()
 await refresh()
 if(k==='register')profile()
 else if(k==='profile'&&user.role==='student'){location.hash='Study%20Plan'}
 else if(k==='reset')auth('login')
 toast(k==='login'?'Signed in':'Changes saved')
 }catch(error){fail(error)}finally{submit.disabled=false}
})
window.addEventListener('hashchange',()=>state&&!state.sitting&&render())
window.addEventListener('beforeinstallprompt',e=>{e.preventDefault();install=e;if(state&&!state.sitting)render()})
window.addEventListener('offline',()=>toast('Offline. Reconnect to continue.'))
window.addEventListener('online',()=>state?.sitting?retryExam():refresh().catch(fail))
if('serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').then(r=>r.addEventListener('updatefound',()=>{
 const worker=r.installing
 worker.onstatechange=()=>{if(worker.state==='installed'&&navigator.serviceWorker.controller)toast('Update ready. Close all academy tabs and reopen.')}
})).catch(()=>toast('Installation unavailable in this browser.'))
window.addEventListener('DOMContentLoaded',()=>refresh().catch(e=>{root.innerHTML='<p>Unable to load the academy.</p>'+btn('Retry','retry','primary');fail(e)}),{once:true})
