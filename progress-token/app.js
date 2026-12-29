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
 ['live','One person steers at a time, for up to three minutes.']
]
function clip(v,name){v.pause();v.poster=mediaURL('videos/'+name+'.jpg');v.src=mediaURL('videos/'+name+'.mp4');play(v)}
function choose(i){
 press(picks,i);triple.pause();pick.pause()
 $('#comparison').hidden=i!==0;$('#chosen').hidden=!i||i===8;$('#live').hidden=i!==8
 $('#live').replaceChildren()   // closing the live policy frees the robot for the next visitor
 $('#steerNote').innerHTML=(i===0||i===8?'':i===7?'UR10e · π<sub class="model-sub">0.5</sub> · 1.5× playback. ':'ROBOTIS · SmolVLA · 2× playback. ')+trials[i][1]
 if(i===8)steerLive();else if(i)clip(pick,'steer-'+trials[i][0]);else jump(triple,0)
}
// The real policy, live in a simulator. Its address stays the same, but it is not always on, and
// only a running one lets this page read from it. The button is hidden otherwise.
const robot='https://0dd40397ec915e0258.gradio.live'
const robotIsOn=()=>fetch(robot+'/config').then(r=>r.ok,()=>false)
function steerLive(){
 const frame=document.createElement('iframe')
 frame.title='The trained policy in simulation, steered by you'
 frame.setAttribute('sandbox','allow-scripts allow-same-origin')
 frame.src=robot
 $('#live').append(frame)
 robotIsOn().then(on=>{
  if(on||!frame.isConnected)return
  frame.remove()
  $('#steerNote').textContent='The robot has gone offline. Please try again later, or choose one of the recorded trials.'
 })
}
robotIsOn().then(on=>{picks[8].hidden=!on})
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
document.addEventListener('visibilitychange',()=>{if(document.hidden)all('video').forEach(v=>{if(!v.paused){v.dataset.resume='1';v.pause()}});else all('video[data-resume]').forEach(v=>{delete v.dataset.resume;play(v)})})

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
