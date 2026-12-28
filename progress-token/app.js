'use strict';
const $ = s=>document.querySelector(s), all=s=>Array.from(document.querySelectorAll(s))
const clock = seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0')
const reduced=matchMedia('(prefers-reduced-motion: reduce)')
function press(list,selected){list.forEach((el,i)=>el.setAttribute('aria-pressed',i===selected))}
function toggleMenu(open){$('#nav').classList.toggle('open',open);$('.mobile').setAttribute('aria-expanded',open)}
$('.mobile').onclick=()=>toggleMenu(!$('#nav').classList.contains('open'))
document.addEventListener('click',e=>{if(!e.target.closest('.mobile'))toggleMenu(false)})
const links=all('nav a:not(.mobileVideo)')
function updateNav(){
 let a=links.filter(a=>$(a.hash).getBoundingClientRect().top<=120).pop()
 if(window.innerHeight+window.scrollY>=document.documentElement.scrollHeight-4)a=links.at(-1)
 links.forEach(l=>l===a?l.setAttribute('aria-current','location'):l.removeAttribute('aria-current'))
}
addEventListener('scroll',updateNav,{passive:true});updateNav()
const mediaURL=path=>path
const play=video=>video.play().catch(()=>{})
function jump(video,t){
 if(video.readyState===0){video.onloadedmetadata=()=>{video.currentTime=t;video.onloadedmetadata=null}}else video.currentTime=t
 play(video)
}
function autoVideo(video,label,rate=1){
 const box=video.closest('#reel,#comparison'),control=box?.querySelector('.toggle')
 let stopped=reduced.matches
 function sync(){
  if(!control)return
  control.firstElementChild.firstElementChild.setAttribute('href',video.paused?'#play':'#pause')
  control.setAttribute('aria-label',(video.paused?'Play ':'Pause ')+label)
 }
 if(control){
  const toggle=()=>{stopped=!video.paused;if(stopped)video.pause();else play(video)}
  video.onclick=control.onclick=toggle
  video.addEventListener('play',sync);video.addEventListener('pause',sync)
  video.addEventListener('timeupdate',()=>{if(video.duration)box.querySelector('.time').textContent=clock(video.currentTime)+' / '+clock(video.duration+.03)})
 }
 video.defaultPlaybackRate=rate;video.playbackRate=rate
 const observer=new IntersectionObserver(([e])=>{
  if(!e.isIntersecting||e.intersectionRatio<.15){video.pause();return}
  if(!stopped&&!video.ended)play(video)
 },{threshold:[0,.15,.35]})
 observer.observe(video)
}
const film=$('#film'), captions=all('.half'), chapters=all('.chapters button'),cuts=[0,6,11,17]
const scenes=[
 [['Early in the task','Keep stirring'],['After the final cycle','Lift the ladle']],
 [['Autonomous reference','Stop at three'],['Manual steering','Continue to six']],
 [['Robot view','Missed grasp'],['Wrist camera','Block out of reach']],
 [['Robot view','Block returned by hand'],['Wrist camera','Gripper reopens']],
 [['Robot view','Retry the grasp'],['Wrist camera','Finish the swap']]
]
let oldScene=-1
function showFilm(){
 const t=film.currentTime,k=t<6?0:t<11?1:2,s=t<13?k:t<14.6?3:4
 if(s!==oldScene){
  press(chapters,k)
  captions.forEach((el,i)=>{el.querySelector('span').textContent=scenes[s][i][0];el.querySelector('strong').textContent=scenes[s][i][1]})
  oldScene=s
 }
 chapters.forEach((b,i)=>b.style.setProperty('--played',Math.min(100,Math.max(0,(t-cuts[i])*100/(cuts[i+1]-cuts[i])))+'%'))
}
film.ontimeupdate=showFilm
chapters.forEach((b,i)=>b.onclick=()=>jump(film,cuts[i]+.01))
autoVideo(film,'teaser')
const reel=$('#reel')
$('.expand').onclick=async()=>{
 if(document.fullscreenElement)return document.exitFullscreen()
 if(reel.classList.contains('full'))return reel.classList.remove('full')
 try{await reel.requestFullscreen()}catch{reel.classList.add('full')}
}
addEventListener('keydown',e=>{if(e.key==='Escape'){toggleMenu(false);reel.classList.remove('full')}})
const triple=$('.triple video'),seek=$('.transport input'),pick=$('#chosen video'),picks=all('.steerPick button')
const narrow=matchMedia('(max-width:660px)')
function arrangeTriple(){
 const name=narrow.matches?'stack':'triple'
 triple.poster=mediaURL('videos/'+name+'.jpg')
 if(!triple.currentSrc||triple.src!==mediaURL('videos/'+name+'.mp4')){
  const at=triple.currentTime,playing=!triple.paused
  triple.src=mediaURL('videos/'+name+'.mp4')
  if(at)triple.currentTime=at
  if(playing)play(triple)
 }
}
narrow.addEventListener('change',arrangeTriple)
arrangeTriple()
autoVideo(triple,'comparison')
triple.ontimeupdate=()=>seek.value=triple.currentTime
seek.oninput=()=>{if(triple.readyState)triple.currentTime=+seek.value;else jump(triple,+seek.value)}
const trials=[
 ['', $('#steerNote').textContent],
 ['one','After the first placement, the operator raises the input to 100%. The arm stops after one lift.'],
 ['two','After two placements, the operator sets the input to 100% while the estimator still reads 77%.'],
 ['three','The policy follows the estimate throughout. With no intervention, it completes the three lifts it saw in training.'],
 ['four','As the third placement ends, the operator lowers the input from 94% to 67% in stages. The arm performs a fourth lift.'],
 ['five','After three placements, the operator lowers the input from 97% to 38% and then raises it over two more lifts.'],
 ['pick','The operator resets the input to 19% after three placements, then increases it to 100%. The robot completes six lifts.'],
 ['stir','The input stays near 48% for about 23 seconds before rising to 100%. The robot lifts the ladle after 44 stirs.'],
 ['live','The slider sets the progress that the policy receives. Below the green zone the robot keeps going. Inside it, the robot finishes. This is prerecorded footage: your input decides which recorded segment plays next.']
]
function clip(v,name){v.pause();v.poster=mediaURL('videos/'+name+'.jpg');v.src=mediaURL('videos/'+name+'.mp4');play(v)}
function choose(i){
 press(picks,i);triple.pause();pick.pause()
 $('#comparison').hidden=i!==0;$('#chosen').hidden=!i||i===8;$('#live').hidden=i!==8
 live.close()
 $('#steerNote').innerHTML=(i===0||i===8?'':i===7?'UR10e · π<sub class="model-sub">0.5</sub> · 1.5× playback. ':'ROBOTIS · SmolVLA · 2× playback. ')+trials[i][1]
 if(i===8)live.open();else if(i)clip(pick,'steer-'+trials[i][0]);else jump(triple,0)
}
// The visitor's slider re-orders one recorded rollout. At each boundary (a placement or a stir) the
// footage keeps playing, jumps to the recorded finish, or jumps back to repeat recorded cycles.
// Two stacked clips make each jump seamless: the hidden one waits, paused, at the frame to jump to.
function wireLiveSteering(){
 const box=$('#live'),find=s=>box.querySelector(s)
 const stage=find('.stage'),clips=[...box.querySelectorAll('video')],start=find('.start'),status=find('.status')
 const [tally,trained]=find('.tally').children,slider=find('input')
 const applied=find('.applied output'),estimated=find('.estimated output')
 const follow=find('.follow'),pause=find('.pause'),restart=find('.restart'),tasks=[...box.querySelectorAll('.liveTasks button')]
 const words={
  pick:{one:'lift',many:'lifts',trained:'Trained on 3 lifts',low:'the arm lifts again after each placement',high:'the arm stops after this placement',finishing:'The arm returns to rest.',end:'Every demonstration has three.'},
  stir:{one:'stir',many:'stirs',trained:'Trained on 10–15 stirs',low:'the robot keeps stirring',high:'the ladle comes out after this stir',finishing:'The ladle comes out.',end:'The demonstrations have 10 to 15.'}
 }
 const sources={}
 let cuts,spec,name='pick'
 let [front,back]=clips
 let phase='idle'     // idle, loading, running, paused, done, failed
 let manual=false     // false while the input follows the estimate
 let steered=false    // the visitor has dragged the slider during this rollout
 let finishing=false
 let next=0           // index of the boundary the footage is heading for
 let count=0          // completed lifts or stirs
 let cued=null        // time the waiting clip is parked at
 let pending=null     // time to jump to as soon as the waiting clip is ready
 let settled=0        // when the last cross-fade is over and the old clip may be moved
 let shown=0          // displayed estimate, eased between estimator updates
 let away=false       // paused because the stage left the screen or the tab was hidden
 let onScreen=true
 let attempt=0        // counts starts and task changes, so a slow load cannot start a stale rollout
 let frame,before

 function estimateAt(time){
  const trace=spec.estimate
  let i=1
  while(i<trace.length-1&&trace[i][0]<time)i++
  const [t0,e0]=trace[i-1],[t1,e1]=trace[i]
  return e0+(e1-e0)*Math.min(1,Math.max(0,(time-t0)/(t1-t0)))
 }
 // What the policy receives: the slider once the visitor holds it, the estimate otherwise.
 const level=()=>manual?slider.valueAsNumber/100:estimateAt(front.currentTime)
 // Where the footage must continue from at the next boundary, or null to keep playing.
 function destination(stop){
  const last=spec.bounds.length-1
  if(stop)return next===last?null:spec.bounds[last]
  return next===spec.loop.at-1?spec.bounds[spec.loop.to-1]:null
 }
 function message(){
  if(phase==='failed')return 'The footage did not load. Press play to try again.'
  if(phase==='loading'||!spec)return 'Loading the recorded footage…'
  const text=words[name],limit=Math.round(spec.threshold*100)
  if(phase==='idle')return 'Press play, then drag the slider.'
  if(phase==='done')return 'Finished after '+count+' '+(count===1?text.one:text.many)+'. '+text.end+(steered?'':' Run it again and drag the slider.')
  if(finishing)return text.finishing
  if(!manual)return 'The input follows the estimate. Drag the slider to take over.'
  return slider.valueAsNumber>=limit?'Input at '+limit+'% or more: '+text.high+'.':'Input below '+limit+'%: '+text.low+'.'
 }
 const write=(el,text)=>{if(el.textContent!==text)el.textContent=text}
 function paint(){
  const running=phase==='running'||phase==='paused',percent=Math.round(shown*100)+'%'
  if(!manual)slider.value=Math.round(shown*100)
  box.style.setProperty('--steer',slider.valueAsNumber/100)
  box.style.setProperty('--estimate',shown.toFixed(3))
  write(applied,slider.value+'%');write(estimated,percent)
  slider.setAttribute('aria-valuetext',slider.value+'%, estimate '+percent)
  write(tally,count+' '+(count===1?words[name].one:words[name].many));write(status,message())
  box.classList.toggle('manual',manual);stage.classList.toggle('loading',phase==='loading')
  slider.disabled=pause.disabled=!running
  follow.disabled=!running||!manual
  write(pause,phase==='paused'?'Resume':'Pause')
  restart.disabled=!running&&phase!=='done'
  start.hidden=running
  start.setAttribute('aria-label',phase==='done'?'Run the rollout again':'Start the rollout')
 }
 function swap(){
  const old=front
  front=back;back=old
  play(front)
  front.classList.add('front');back.classList.remove('front')
  // The old clip stays underneath, still playing, until the new one has faded in over it.
  settled=performance.now()+220
  setTimeout(()=>{if(back===old)old.pause()},200)
  cued=pending=null
 }
 function tick(now){
  frame=requestAnimationFrame(tick)
  const time=front.currentTime
  shown+=(estimateAt(time)-shown)*Math.min(1,(now-before)/300)
  before=now
  if(finishing&&(front.ended||time>=spec.length-.05)){
   phase='done'
   cancelAnimationFrame(frame)
  }else if(!finishing||pending!==null){
   const stop=level()>=spec.threshold,to=pending??destination(stop)
   // With no jump due, keep the frame for the other outcome waiting, so a late change of input is immediate.
   const wait=to??destination(!stop),free=now>settled&&!back.seeking,ready=to===cued&&free&&back.readyState>1
   if(wait!==null&&wait!==cued&&free){back.currentTime=wait;cued=wait}
   else if(pending!==null&&ready)swap()
   else if(pending===null&&time>=spec.bounds[next]-.03){
    count++
    finishing=stop
    if(to!==null){
     pending=to
     if(ready)swap();else front.pause()   // hold the matching frame until the other clip is ready
    }
    if(!finishing)next=next===spec.loop.at-1?spec.loop.to:next+1
   }
  }
  paint()
 }
 function halt(){cancelAnimationFrame(frame);clips.forEach(v=>v.pause())}
 function resume(){
  cancelAnimationFrame(frame)
  phase='running'
  before=performance.now()
  if(pending===null)front.play().catch(error=>{
   // The browser wants a fresh click before it plays video: offer the play button again.
   if(error.name!=='NotAllowedError')return
   halt();phase='idle';paint()
  })
  frame=requestAnimationFrame(tick)
  paint()
 }
 const loadCuts=()=>cuts?Promise.resolve():fetch(mediaURL('videos/steer-live.json')).then(r=>r.ok?r.json():Promise.reject()).then(json=>{cuts=json})
 function loadClip(task){
  // Holding the whole clip in memory makes every jump immediate. Fall back to streaming it.
  const url=mediaURL('videos/steer-live-'+task+'.mp4')
  sources[task]||=fetch(url).then(r=>r.ok?r.blob():Promise.reject()).then(blob=>URL.createObjectURL(blob)).catch(()=>{delete sources[task];return url})
  return sources[task]
 }
 const loaded=v=>v.readyState?Promise.resolve():new Promise((done,fail)=>{
  v.addEventListener('loadedmetadata',done,{once:true});v.addEventListener('error',fail,{once:true})
 })
 function reset(){
  attempt++
  halt()
  manual=steered=finishing=away=false
  next=count=settled=shown=0
  cued=pending=null
 }
 async function run(){
  reset()
  const mine=attempt
  phase='loading'
  paint()
  try{
   const [url]=await Promise.all([loadClip(name),loadCuts()])
   if(mine!==attempt)return
   clips.forEach(v=>{if(v.dataset.task!==name){v.dataset.task=name;v.preload='auto';v.src=url}})
   await Promise.all(clips.map(loaded))
  }catch{
   if(mine===attempt){clips.forEach(v=>delete v.dataset.task);phase='failed';paint()}
   return
  }
  if(mine!==attempt)return
  spec=cuts[name]
  box.style.setProperty('--limit',spec.threshold)
  find('.finishLabel').textContent='Finishes from '+Math.round(spec.threshold*100)+'%'
  front.classList.remove('front');[front,back]=clips;front.classList.add('front')
  front.currentTime=0
  shown=estimateAt(0)
  resume();watch()
 }
 function select(task){
  name=task
  press(tasks,tasks.findIndex(b=>b.dataset.task===task))
  trained.textContent=words[task].trained
  clips.forEach(v=>{
   if(v.dataset.task===task)return
   delete v.dataset.task
   v.removeAttribute('src');v.poster=mediaURL('videos/steer-live-'+task+'.jpg');v.load()
  })
  run()
 }
 function togglePause(){
  if(phase==='running'){halt();phase='paused';paint()}
  else if(phase==='paused'){away=false;resume()}
 }
 function watch(){
  const visible=onScreen&&!document.hidden
  if(!visible&&phase==='running'){togglePause();away=true}
  else if(visible&&away)togglePause()
 }
 tasks.forEach(b=>b.onclick=()=>select(b.dataset.task))
 start.onclick=()=>{if(phase!=='loading')run()}
 restart.onclick=run
 pause.onclick=togglePause
 clips.forEach(v=>v.onclick=togglePause)
 slider.oninput=()=>{manual=steered=true;paint()}
 follow.onclick=()=>{manual=false;paint()}
 document.addEventListener('visibilitychange',watch)
 new IntersectionObserver(([e])=>{onScreen=e.isIntersecting;watch()}).observe(stage)
 // The footage loads only once the visitor reaches for the button.
 $('.tryit').addEventListener('pointerenter',()=>loadClip(name))
 return {open(){onScreen=true;select(name)},close(){reset();phase='idle'}}
}
const live=wireLiveSteering()
picks.forEach((b,i)=>b.onclick=()=>choose(i))
$('#wokButton').onclick=()=>{choose(7);$('.steerPick').scrollIntoView({block:'start'})}
function chaptersFor(video,buttons,factor){
 buttons.forEach((b,i)=>{
  if(factor===1)b.innerHTML+='<span>'+clock(+b.dataset.t)+'</span>'
  b.onclick=()=>jump(video,+b.dataset.t/factor)
 })
 video.addEventListener('timeupdate',()=>{
  const last=buttons.filter(b=>+b.dataset.t<=video.currentTime*factor+.01).pop()
  buttons.forEach(b=>b.classList.toggle('active',b===last))
 })
}
const retry=$('#retry'),overview=$('#video video')
autoVideo(retry,'recovery')
chaptersFor(retry,all('.moments button'),2);chaptersFor(overview,all('#chapters button'),1)
const data=[
 ['All tasks','Average','','',0,[2.9,15.4,27.7,64.4,80.7],''],
 ['Check drawer','RoboTwin','check-drawer.png','check-drawer',50,[0,68,56,92,90],'Open the drawer, inspect it with the wrist camera, then close it. The open drawer looks similar before and after inspection.'],
 ['Pick and place','RoboTwin','pick-place-repeat-sim.png','pick-place-sim',50,[0,10,6,68,72],'Pick up the red block and return it to the same spot three times. The scene resets after each placement.'],
 ['Swap blocks','RoboTwin','swap-block-sim.png','swap-blocks-sim',50,[0,0,12,46,48],'Reverse the order of two red blocks. The final stack resembles the starting stack.'],
 ['Pick and place','ROBOTIS','pick-place-repeat.jpg','pick-place',30,[0,10,45,60,70],'Lift the block three times. In this trial, vanilla SmolVLA returns home after one lift.'],
 ['Swap blocks','ROBOTIS','swap-block.jpg','swap-blocks',30,[0,5,70,50,90],'Move the top block aside, then place the bottom block on it. SeqVLA leads the SmolVLA methods on this task.'],
 ['Swirl oil','UR10e','swirl-oil.jpg','swirl-oil',20,[15,15,5,55,100],'Pour oil in a circle, then return the bottle. The amount already poured is difficult to judge from a single view.'],
 ['Stir wok','UR10e','stir-wok.jpg','stir-wok',65,[5,0,0,80,95],'Stir the rice, then lift the ladle. In the example, vanilla SmolVLA keeps stirring while the progress-conditioned policy stops after 12 stirs.']
]
const methods=['Vanilla','ContextVLA','SeqVLA','Progress Token','π<sub class="model-sub">0.5</sub> + Progress Token']
const taskVideo=$('#specific video')
const previews=[]
const taskButtons=data.map(([name,platform,,video],i)=>{
 const b=document.createElement('button')
 b.innerHTML=(video?'<video muted playsinline loop preload="metadata" aria-hidden="true" src="'+mediaURL('tiles/'+video+'.mp4')+'"></video>':'<div class="barsIcon" aria-hidden="true">'+[12,27,43,75,98].map(x=>'<i style="height:'+x+'%"></i>').join('')+'</div>')+'<span>'+name+'<small>'+platform+'</small></span>'
 if(video){
  const v=b.querySelector('video')
  v.muted=true
  previews.push(v)
 }
 b.onclick=()=>task(i)
 $('#taskGrid').append(b)
 return b
})
const previewToggle=$('#togglePreviews')
let previewsVisible=false, previewsPaused=reduced.matches
function updatePreviews(){
 const running=previewsVisible&&!previewsPaused&&!document.hidden
 previews.forEach(v=>{if(running)play(v);else v.pause()})
 previewToggle.querySelector('use').setAttribute('href',previewsPaused?'#play':'#pause')
 previewToggle.querySelector('span').textContent=previewsPaused?'Play previews':'Pause previews'
}
previewToggle.onclick=()=>{previewsPaused=!previewsPaused;updatePreviews()}
reduced.addEventListener('change',()=>{previewsPaused=reduced.matches;updatePreviews()})
new IntersectionObserver(([e])=>{
 previewsVisible=e.isIntersecting
 updatePreviews()
}).observe($('#taskGrid'))
document.addEventListener('visibilitychange',updatePreviews)
updatePreviews()
function task(i){
 const [name,platform,,video,demos,rates,desc]=data[i]
 press(taskButtons,i);taskVideo.pause()
 $('#specific').hidden=i===0;$('#overall').hidden=i!==0
 $('#chartTitle').textContent=i?name+' · '+platform:'Average success rate'
 $('#bars').innerHTML=rates.map((n,j)=>'<div class="row '+(j>=3?'ours':'')+'"><span>'+(j===0?'SmolVLA · Vanilla':j===4?'':'SmolVLA + ')+(j===0?'':methods[j])+'</span><b>'+n+'%</b><div class="track"><i style="width:'+n+'%"></i></div></div>').join('')
 if(i){
  $('#specific .note').textContent=demos+' demonstrations · '+(i<=3?50:20)+' trials per method. '+desc
  clip(taskVideo,video)
  if(innerWidth<=880)$('.eval').scrollIntoView({block:'start'})
 }
}
task(0)
$('#stirResult').onclick=()=>{task(7);$('.eval').scrollIntoView({block:'center'})}
$('#allRates').innerHTML='<thead><tr><th>Task</th><th>Demos</th><th>Vanilla</th><th>ContextVLA</th><th>SeqVLA</th><th>SmolVLA + PT</th><th>π<sub class="model-sub">0.5</sub> + PT</th></tr></thead><tbody>'+data.map(([name,p,,,n,r],i)=>'<tr><td>'+name+' · '+p+'</td><td>'+(n||'—')+'</td>'+r.map(v=>'<td>'+v+'%</td>').join('')+'</tr>').join('')+'</tbody>'
const pauseOffscreen=new IntersectionObserver(entries=>{for(const e of entries)if(!e.isIntersecting)e.target.pause()})
;[taskVideo,pick,overview].forEach(v=>pauseOffscreen.observe(v))
document.addEventListener('visibilitychange',()=>{if(document.hidden)all('video').forEach(v=>{if(!v.paused&&!v.closest('#live')){v.dataset.resume='1';v.pause()}});else all('video[data-resume]').forEach(v=>{delete v.dataset.resume;play(v)})})

// Responsive original method figure. Its trace uses a normalized exponential
// transform. The clock is illustrative, independent of the real rollout videos.
function wireMethodAnimation(){
 const svg=$('#pipeline'),slider=$('#flow-seek'),button=$('#flow-play')
 const layout=matchMedia('(max-width:840px)')
 function resize(){svg.setAttribute('viewBox',layout.matches?'0 0 740 1390':'0 0 1828 694')}
 resize();layout.addEventListener('change',resize)
 const dot=$('#pipeline .token circle'),clipRect=$('#progress-window rect')
 const estimate=$('#decimal'),prompt=$('#pipeline .readout'),action=$('#action-description'),value=$('#flow-value')
 const motionTime=12000,loopTime=motionTime+1900
 let elapsed=reduced.matches?motionTime*.68:0, frame=0, lastTime=0,visible=false,paused=reduced.matches
 function render(){
  const p=Math.min(1,elapsed/motionTime)
  const y=Math.expm1(2*p)/Math.expm1(2)
  const num=p===1?100:Math.min(99,Math.round(y*100))
  const job=p===1?'Lift up the ladle':'Stirring cycle '+(1+Math.floor(p*12))
  dot.setAttribute('cx',190*p)
  dot.setAttribute('cy',48*(1-y))
  clipRect.setAttribute('width',2+190*p)
  estimate.textContent=(num/100).toFixed(2)
  prompt.textContent=value.textContent='Progress: '+num
  action.textContent=job
  slider.value=Math.round(1000*p)
  slider.setAttribute('aria-valuetext','Progress '+num+', '+job)
 }
 function tick(now){
  if(lastTime)elapsed=(elapsed+Math.min(now-lastTime,100))%loopTime
  lastTime=now
  render()
  frame=requestAnimationFrame(tick)
 }
 function update(){
  const running=visible&&!paused&&!document.hidden
  svg.classList.toggle('paused',!running)
  button.setAttribute('aria-label',paused?'Play animation':'Pause animation')
  button.firstElementChild.firstElementChild.setAttribute('href',paused?'#play':'#pause')
  if(frame)cancelAnimationFrame(frame)
  frame=0;lastTime=0
  if(running)frame=requestAnimationFrame(tick)
 }
 button.onclick=()=>{paused=!paused;update()}
 slider.oninput=()=>{paused=true;elapsed=motionTime*Number(slider.value)/1000;render();update()}
 $('#flow-restart').onclick=()=>{elapsed=0;paused=false;render();update()}
 render();update()
 new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()}).observe(svg)
 document.addEventListener('visibilitychange',update)
}
wireMethodAnimation()
