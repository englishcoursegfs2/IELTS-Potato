let round
function wordRound(mode,index=0){
 if(!index){
 const entries=cards().filter(l=>l.body.includes('—')&&l.body.toLowerCase().split('—').slice(1).join('—').includes(l.title.toLowerCase()))
 round={words:entries.slice(0,5),mode,score:0,all:entries}
 }
 const {words,score,all}=round,l=words[index]
 if(!l)return modal('Review complete',`<h2>${score} / ${words.length} correct</h2><p>${user?'Your next reviews are scheduled.':'Sign in before your next round to save progress.'}</p>${btn('Another round',mode,'primary')}`)
 const body=l.body.slice(l.body.indexOf('—')+1).trim()
 const example=body.slice(body.indexOf('.')+1)
 const start=example.toLowerCase().indexOf(l.title.toLowerCase())
 const cue=mode==='gap'&&start>=0?example.slice(0,start)+' _____ '+example.slice(start+l.title.length):body.split('.')[0]
 const pool=[l,...all.filter(x=>x!==l).slice(0,3)]
 for(let j=pool.length-1;j>0;j--){const k=Math.floor(Math.random()*(j+1));[pool[k],pool[j]]=[pool[j],pool[k]]}
 modal(({spell:'Spell the word',gap:'Fill the gap',match:'Match the definition'})[mode],`<small>${index+1} of ${words.length} · ${esc(l.chapter)}</small><h3>${esc(cue)}</h3><form data-studio="word"><label>Your answer${mode==='match'?`<select name="word" required><option value="">Choose a word</option>${pool.map(x=>`<option>${esc(x.title)}</option>`).join('')}</select>`:`<input name="word" autocomplete="off" autocapitalize="off" spellcheck="false" maxlength="90" required placeholder="${l.title.length} letters">`}</label><button class="primary">Check answer</button></form><div id="feedback" aria-live="polite"></div>`)
 const form=$('dialog form')
 form.onsubmit=async e=>{
 e.preventDefault()
 const b=form.querySelector('button')
 b.disabled=true
 try{
 const r=await api('recall',{id:l.id,word:form.elements.word.value,record:!!user})
 if(!form.isConnected)return
 if(r.correct)round.score++
 form.hidden=true
 $('#feedback').innerHTML=`<p><b>${r.correct?'Correct!':'Answer'} · ${esc(l.title)}</b><br>${esc(body)}</p>${btn(index===words.length-1?'See score':'Next word','nextWord:'+(index+1),'primary')}`
 if(user)await refresh()
 }catch(e){b.disabled=false;fail(e)}
 }
}
function wavBlob(samples){
 const data=new ArrayBuffer(44+samples.length*2),v=new DataView(data)
 const tag=(n,s)=>[...s].forEach((c,j)=>v.setUint8(n+j,c.charCodeAt(0)))
 tag(0,'RIFF');tag(8,'WAVEfmt ');tag(36,'data')
 for(const [k,n] of [[4,data.byteLength-8],[16,16],[24,16000],[28,32000],[40,data.byteLength-44]])v.setUint32(k,n,true)
 for(const [k,n] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(k,n,true)
 samples.forEach((s,j)=>v.setInt16(44+j*2,Math.round(Math.max(-1,Math.min(1,s))*32767),true))
 return new File([data],'lesson.wav',{type:'audio/wav'})
}
function attachRecorder(form,seconds){
 const input=form.elements.audio
 input.parentElement.insertAdjacentHTML('afterend',`<details><summary>Record a listening track</summary><p>Use only voices you have permission to publish. Microphone access begins when you press Record. Preview stays on this device until you save. Saved audio is public by URL, even in drafts.</p><button type="button" class="soft" id="capture">Record</button><small role="status" id="recordState"></small><audio controls hidden id="preview"></audio></details>`)
 if(seconds){
 const details=input.parentElement.nextElementSibling
 details.open=true
 details.querySelector('summary').textContent='Record your answer'
 details.querySelector('p').textContent='Press Record to use your microphone for up to '+seconds+' seconds. Review your recording before sending. Closing discards the local take.'
 }
 const button=$('#capture'),preview=$('#preview'),msg=$('#recordState'),save=form.querySelector('.primary')
 let recorder,stream,timer,url
 const stop=()=>{clearInterval(timer);stream?.getTracks().forEach(t=>t.stop())}
 dialog.addEventListener('close',()=>{stop();if(url)URL.revokeObjectURL(url)},{once:true})
 input.onchange=()=>{
 if(url)URL.revokeObjectURL(url)
 preview.hidden=!input.files.length
 if(!preview.hidden)preview.src=url=URL.createObjectURL(input.files[0])
 msg.textContent=input.files[0]?.name||''
 }
 button.onclick=async()=>{
 if(recorder?.state==='recording'){button.disabled=true;recorder.stop();return}
 const reset=()=>{stop();button.disabled=save.disabled=input.disabled=false;button.textContent='Record'}
 button.disabled=save.disabled=input.disabled=true
 try{
 stream=await navigator.mediaDevices.getUserMedia({audio:true})
 if(!dialog.open||!form.isConnected)return stop()
 recorder=new MediaRecorder(stream)
 const chunks=[],t=Date.now()
 recorder.ondataavailable=e=>chunks.push(e.data)
 recorder.onstop=async()=>{
 stop()
 try{
 if(!form.isConnected||!dialog.open)return
 const decoder=new OfflineAudioContext(1,1,16000)
 const data=await decoder.decodeAudioData(await new Blob(chunks).arrayBuffer())
 const files=new DataTransfer()
 files.items.add(wavBlob(data.getChannelData(0).subarray(0,16000*(seconds||230))))
 input.files=files.files;input.onchange()
 msg.textContent='Ready to preview · '+Math.ceil(data.duration)+' seconds'
 }catch{msg.textContent='Recording could not be converted. Choose a PCM WAV file.'}finally{reset()}
 }
 recorder.start();button.disabled=false;button.textContent='Stop recording'
 msg.textContent='Recording…'
 timer=setInterval(()=>{const s=Math.floor((Date.now()-t)/1000);msg.textContent='Recording · '+s+' / '+(seconds||230)+' seconds';if(s>=(seconds||230)&&recorder.state==='recording')recorder.stop()},500)
 }catch{reset();msg.textContent='Microphone unavailable. Check browser permissions or choose a WAV file.'}
 }
}
document.addEventListener('input',e=>{
 if(!e.target.matches('.bankSearch'))return
 const term=e.target.value.trim().toLowerCase()
 for(const b of e.target.parentElement.querySelectorAll('button.row'))b.hidden=!b.textContent.toLowerCase().includes(term)
})
