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
 const box=video.closest('#reel,#comparison,#rec'),control=box?.querySelector('.toggle')
 let stopped=reduced.matches
 function sync(){
  if(!control)return
  control.firstElementChild.firstElementChild.setAttribute('href',video.paused?'#play':'#pause')
  control.setAttribute('aria-label',(video.paused?'Play ':'Pause ')+label)
 }
 if(control){
  const toggle=()=>{stopped=!video.paused;if(stopped)video.pause();else play(video)}
  video.onclick=control.onclick=toggle
  video.addEventListener('play',()=>{stopped=false;sync()});video.addEventListener('pause',sync)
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
 ['live','The trained policy, running live in the RoboTwin simulator. One person steers at a time, for up to three minutes.']
]
function clip(v,name){v.pause();v.poster=mediaURL('videos/'+name+'.jpg');v.src=mediaURL('videos/'+name+'.mp4');play(v)}
// Trained on 3 lifts：與 Seven tasks 同一套做法，影片無字，標題、次數、兩條進度曲線由網頁疊上
const STEER={"five":{"title":"From three lifts to five","robot":"ROBOTIS 3F","model":"SmolVLA + Progress Token","speed":2,"frames":684,"dur":43.97,"unit":"lift","count":[[0,0],[164,1],[266,2],[373,3],[472,4],[576,5]],"stat":[[0,"Trained on three lifts"],[309,"Finishing the third lift"],[382,"We reset the input to 38%"],[440,"We raise it toward 100%"],[515,"The arm lifts again"],[590,"Five placements complete"]],"mode":[[0,"Estimated input"],[382,"Manual input"]],"est":[[3,10],[25,12],[35,14],[47,16],[58,18],[70,21],[81,23],[93,25],[105,28],[116,31],[128,36],[139,37],[151,41],[162,43],[174,47],[186,49],[198,51],[209,55],[220,59],[232,62],[243,63],[255,67],[266,70],[278,75],[290,76],[301,78],[313,81],[324,86],[336,91],[359,95],[370,97],[382,100],[428,97],[440,94],[451,92],[463,97],[474,98],[486,100],[520,99],[532,96],[543,92],[555,94],[567,97],[578,99],[590,100]],"inp":[[3,10],[25,12],[35,14],[47,16],[58,18],[70,21],[81,23],[93,25],[105,28],[116,31],[128,36],[139,37],[151,41],[162,43],[174,47],[186,49],[198,51],[209,55],[220,59],[232,62],[243,63],[255,67],[266,70],[278,75],[290,76],[301,78],[313,81],[324,86],[336,91],[359,95],[370,97],[382,38],[394,50],[405,56],[417,61],[428,64],[440,68],[451,73],[463,77],[474,80],[486,82],[497,85],[509,86],[520,88],[532,90],[543,92],[555,94],[567,96],[578,98],[590,100]],"manual":382},"four":{"title":"From three lifts to four","robot":"ROBOTIS 3F","model":"SmolVLA + Progress Token","speed":2,"frames":714,"dur":45.93,"unit":"lift","count":[[0,0],[192,1],[306,2],[434,3],[599,4]],"stat":[[0,"Trained on three lifts"],[360,"Finishing the third lift"],[428,"We lower the input to 67%"],[480,"We raise it toward 100%"],[529,"The arm lifts again"],[602,"Four placements complete"]],"mode":[[0,"Estimated input"],[428,"Manual input"]],"est":[[26,10],[48,12],[59,14],[70,16],[82,18],[93,21],[105,23],[116,25],[128,27],[139,30],[151,34],[162,36],[174,38],[185,42],[197,44],[209,48],[220,49],[232,52],[243,54],[255,57],[267,62],[289,66],[301,68],[313,72],[324,75],[347,79],[359,80],[370,83],[382,88],[393,89],[405,92],[417,94],[428,96],[440,100],[451,96],[463,100],[474,99],[486,100],[543,97],[555,92],[567,91],[579,94],[590,96],[602,99],[613,100]],"inp":[[26,10],[48,12],[59,14],[70,16],[82,18],[93,21],[105,23],[116,25],[128,27],[139,30],[151,34],[162,36],[174,38],[185,42],[197,44],[209,48],[220,49],[232,52],[243,54],[255,57],[267,62],[289,66],[301,68],[313,72],[324,75],[347,79],[359,80],[370,83],[382,88],[393,89],[405,92],[417,94],[428,84],[440,69],[451,67],[474,69],[486,73],[497,74],[509,78],[520,81],[532,86],[543,89],[555,91],[567,93],[579,95],[590,98],[602,100]],"manual":428},"one":{"title":"Stopping after one lift","robot":"ROBOTIS 3F","model":"SmolVLA + Progress Token","speed":2,"frames":309,"dur":18.93,"unit":"lift","count":[[0,0],[159,1]],"stat":[[0,"Trained on three lifts"],[90,"First lift"],[167,"We set the input to 100%"],[231,"The arm stops after one"]],"mode":[[0,"Estimated input"],[155,"Manual input"]],"est":[[0,10],[28,13],[40,15],[51,18],[63,19],[74,22],[86,24],[97,27],[109,30],[121,34],[132,36],[144,39],[155,41],[167,45],[178,47],[190,46],[201,47],[213,56],[224,72],[236,89],[248,96],[259,97],[271,99]],"inp":[[0,10],[28,13],[40,15],[51,18],[63,19],[74,22],[86,24],[97,27],[109,30],[121,34],[132,36],[144,39],[155,40],[167,100]],"manual":155},"pick":{"title":"From three lifts to six","robot":"ROBOTIS 3F","model":"SmolVLA + Progress Token","speed":2,"frames":789,"dur":50.93,"unit":"lift","count":[[0,0],[154,1],[252,2],[363,3],[478,4],[574,5],[693,6]],"stat":[[0,"Trained on three lifts"],[285,"Finishing the third lift"],[378,"We reset the input to 19%"],[479,"The arm keeps going"],[701,"Six placements complete"]],"mode":[[0,"Estimated input"],[378,"Manual input"]],"est":[[0,9],[22,12],[32,15],[43,17],[55,19],[66,22],[78,25],[89,28],[101,30],[112,34],[124,37],[135,39],[147,42],[159,46],[170,50],[193,54],[205,58],[217,64],[228,63],[239,68],[251,73],[262,76],[285,78],[297,82],[309,85],[320,88],[332,91],[344,93],[355,96],[366,98],[378,100],[424,98],[436,96],[447,91],[459,94],[471,96],[482,99],[493,100],[528,99],[539,95],[551,92],[562,95],[574,97],[586,100],[632,99],[643,94],[655,93],[666,96],[678,97],[690,100]],"inp":[[0,9],[22,12],[32,15],[43,17],[55,19],[66,22],[78,25],[89,28],[101,30],[112,34],[124,37],[135,39],[147,42],[159,46],[170,50],[193,54],[205,58],[217,64],[228,63],[239,68],[251,73],[262,76],[285,78],[297,82],[309,85],[320,88],[332,91],[344,93],[355,96],[366,98],[378,19],[389,20],[401,22],[412,25],[424,26],[436,27],[447,34],[459,38],[471,46],[482,47],[493,50],[505,54],[516,57],[528,60],[539,63],[551,66],[562,67],[574,69],[586,72],[597,73],[609,75],[620,78],[632,80],[643,84],[655,87],[666,91],[678,94],[690,97],[701,100]],"manual":378},"stir":{"title":"Steering the stir count","robot":"UR10e","model":"π0.5 + Progress Token","speed":1.5,"frames":884,"dur":44.13,"unit":"turn","count":[[0,0],[85,1],[101,2],[115,3],[131,4],[145,5],[160,6],[174,7],[190,8],[204,9],[219,10],[234,11],[248,12],[264,13],[278,14],[294,15],[309,16],[324,17],[339,18],[354,19],[368,20],[384,21],[398,22],[413,23],[428,24],[443,25],[458,26],[473,27],[488,28],[503,29],[517,30],[533,31],[548,32],[563,33],[578,34],[593,35],[608,36],[624,37],[638,38],[653,39],[669,40],[682,41],[698,42],[712,43],[730,44]],"stat":[[0,"The policy reads the estimate"],[204,"We hold the input at 48%"],[309,"Past the longest demo"],[388,"The estimate passes 90%"],[500,"The input stays at 48%"],[664,"We raise the input"],[744,"The robot lifts the ladle"]],"mode":[[0,"Estimated input"],[204,"Manual input"]],"est":[[25,21],[58,23],[71,25],[83,30],[94,33],[105,39],[116,41],[127,45],[142,50],[154,57],[166,61],[177,65],[190,70],[204,73],[217,76],[228,79],[241,82],[267,86],[315,88],[337,90],[350,89],[361,88],[374,90],[388,91],[402,90],[413,91],[464,92],[578,93],[588,92],[602,93],[617,92],[628,93],[678,92],[690,93],[702,92],[716,93],[741,95],[756,96],[769,98],[781,99]],"inp":[[25,21],[58,23],[71,25],[83,30],[94,33],[105,39],[116,41],[127,45],[142,50],[154,57],[166,61],[177,65],[190,70],[204,48],[664,58],[678,70],[690,73],[702,75],[716,80],[729,84],[741,89],[756,91],[769,93],[781,95],[796,100]],"manual":204,"range":"Training range 10–15 turns"},"three":{"title":"Three lifts without steering","robot":"ROBOTIS 3F","model":"SmolVLA + Progress Token","speed":2,"frames":451,"dur":28.43,"unit":"lift","count":[[0,0],[140,1],[237,2],[343,3]],"stat":[[0,"Trained on three lifts"],[140,"Input follows the estimate"],[279,"Third lift"],[343,"Three placements complete"]],"mode":[[0,"Reference · no steering"]],"est":[[0,9],[24,13],[34,16],[45,19],[56,21],[68,24],[80,25],[91,28],[103,32],[114,37],[126,38],[137,41],[149,45],[160,48],[172,49],[184,53],[195,56],[207,61],[219,64],[230,70],[241,72],[253,82],[264,80],[276,81],[288,83],[299,86],[311,89],[322,92],[334,96],[345,98],[357,100]],"inp":[[0,9],[24,13],[34,16],[45,19],[56,21],[68,24],[80,25],[91,28],[103,32],[114,37],[126,38],[137,41],[149,45],[160,48],[172,49],[184,53],[195,56],[207,61],[219,64],[230,70],[241,72],[253,82],[264,80],[276,81],[288,83],[299,86],[311,89],[322,92],[334,96],[345,98],[357,100]]},"two":{"title":"Stopping after two lifts","robot":"ROBOTIS 3F","model":"SmolVLA + Progress Token","speed":2,"frames":369,"dur":22.93,"unit":"lift","count":[[0,0],[159,1],[254,2]],"stat":[[0,"Trained on three lifts"],[195,"Second lift"],[269,"We set the input to 100%"],[303,"The arm stops after two"]],"mode":[[0,"Estimated input"],[269,"Manual input"]],"est":[[6,9],[28,13],[38,16],[49,18],[61,20],[72,23],[84,25],[95,29],[107,31],[118,37],[141,40],[153,42],[165,46],[176,50],[188,52],[199,56],[211,60],[222,65],[245,69],[257,78],[269,77],[280,91],[292,100]],"inp":[[6,9],[28,13],[38,16],[49,18],[61,20],[72,23],[84,25],[95,29],[107,31],[118,37],[141,40],[153,42],[165,46],[176,50],[188,52],[199,56],[211,60],[222,65],[245,69],[257,78],[269,100]],"manual":269}}
const drawPanels=(src,W,H,list)=>{let x=0;for(const [c,part] of list){const w=Math.round(W*part);if(c.width!==w||c.height!==H){c.width=w;c.height=H}c.getContext('2d').drawImage(src,x,0,w,H,0,0,w,H);x+=w}}
const lastOf=(list,f)=>{let r=list[0];for(const p of list){if(p[0]>f)break;r=p}return r[1]}
const setText=(el,t)=>{if(el.textContent!==t)el.textContent=t}
const onFrames=(v,fn)=>{let id=0;const tick=()=>{fn();id=v.paused?0:requestAnimationFrame(tick)};v.addEventListener('play',()=>{if(!id)tick()});v.addEventListener('seeked',fn);v.addEventListener('loadeddata',fn)}
{ // Compare：1、3、6 次並排
 const cs=all('.triple canvas'),n=all('.triple .count'),d=['one','three','pick'].map(k=>STEER[k]),list=cs.map(c=>[c,1/3])
 const label=f=>d.forEach((t,i)=>{const c=lastOf(t.count,f);setText(n[i],c+(c===1?' lift':' lifts'))})
 const still=new Image();still.onload=()=>{if(triple.readyState<2)drawPanels(still,still.naturalWidth,still.naturalHeight,list)};still.src=mediaURL('videos/steer/compare.jpg');label(0)
 onFrames(triple,()=>{if(triple.readyState>1){drawPanels(triple,triple.videoWidth,triple.videoHeight,list);label(Math.floor(triple.currentTime*30+.5));seek.style.setProperty('--p',triple.currentTime/triple.duration*100+'%')}})
}
const steer=(()=>{
 const box=$('#steer'),v=pick,q=s=>box.querySelector(s),cv=all('#steer canvas'),bar=q('input'),btn=q('.toggle'),list=[[cv[0],972/1722],[cv[1],750/1722]]
 let d,last,held=false
 const X=n=>Math.min(100,n/last*100)
 // 比照剪輯版：每約 11.6 格取樣一次，數值沒變的取樣點由後往前補回；同步時藍線上逐點標紅點，手動輸入後改畫紅色階梯線
 const fill=pts=>pts.flatMap(([n,y],i)=>{const o=[[n,y]],nx=pts[i+1]?.[0]??last;for(let m=nx-11.6;m-n>8;m-=11.6)o.splice(1,0,[m,y]);return o})
 const P=([n,y])=>X(n).toFixed(2)+' '+(100-y)
 const at=(pts,n)=>{const i=pts.findLastIndex(p=>p[0]<=n),a=pts[i],b=pts[i+1];return b?a[1]+(b[1]-a[1])*(n-a[0])/(b[0]-a[0]):a[1]}
 function curves(f){
  const cut=S.split,now=Math.min(f,last),e=S.est.filter(p=>p[0]<=now),r=S.inp.filter(p=>p[0]<=now)
  q('.est').setAttribute('d',e.length?'M'+e.map(P).join('L')+'L'+P([now,e.at(-1)[1]]):'')
  const gap=Math.ceil(8.5/(q('.plot').clientWidth*11.6/last))||1   // 圖太窄時隔點標示，藍線才看得到
  q('.dot').setAttribute('d',r.filter((p,i)=>p[0]<cut&&i%gap===0).map(p=>'M'+P(p)+'h.01').join(''))
  const st=now>=cut?[[cut,at(e,cut)],...r.filter(p=>p[0]>=cut)]:[]   // 從真正分開的位置、由估計線上長出來，不與估計線重疊
  q('.inp').setAttribute('d',st.length?'M'+P(st[0])+st.slice(1).map((p,i)=>'L'+P([p[0],st[i][1]])+'L'+P(p)).join('')+'L'+P([now,st.at(-1)[1]]):'')
 }
 let S
 const dots=[q('.d1'),q('.d2')],nums=all('#chosen .legend b')
 function load(k){
  d=STEER[k];last=d.dur/d.speed*30;S={est:fill(d.est),inp:fill(d.inp)};S.split=d.manual?S.inp.find(p=>p[0]>=d.manual&&Math.abs(p[1]-at(S.est,p[0]))>=5)?.[0]??1e9:1e9
  setText(q('.title'),d.title);setText(q('.robot'),d.robot);setText(q('.speed'),d.speed+'×');setText(q('.model'),d.model)
  q('.range').hidden=!d.range;setText(q('.range'),d.range||'')
  box.setAttribute('aria-label',d.title)
  const step=d.dur<24?5:10;q('.ticks').innerHTML=Array.from({length:Math.floor(d.dur/step)+1},(_,i)=>i*step).filter(s=>s<d.dur*.965).map(s=>`<span style="left:${s/d.dur*100}%">${s} s</span>`).join('');q('.vs').innerHTML=Array.from({length:Math.floor(d.dur/step)+1},(_,i)=>`<i style="left:${i*step/d.dur*100}%"></i>`).join('')
  const s=new Image();s.onload=()=>{if(v.readyState<2)drawPanels(s,s.naturalWidth,s.naturalHeight,list)};s.src=mediaURL('videos/steer/steer-'+k+'.jpg')
  text(0);clip(v,'steer/steer-'+k)
 }
 function text(f){
  const c=lastOf(d.count,f),shown=Math.min(f,last)
  setText(q('.sec'),Math.min(f/30*d.speed,d.dur).toFixed(1)+' s')
  setText(q('.count'),c+' '+d.unit+(c===1?'':'s'));setText(q('.stat'),lastOf(d.stat,f))
  const m=lastOf(d.mode,f);setText(q('.mode'),m);q('.mode').classList.toggle('manual',m.startsWith('Manual'))
  ;[d.est,d.inp].forEach((pts,i)=>{
   const on=f>=pts[0][0],y=on?lastOf(pts,f):0
   setText(nums[i],on?y+'%':'–')
   dots[i].hidden=!on;dots[i].style.left=X(shown)+'%';dots[i].style.top=100-y+'%'
  })
  curves(f);q('.now').style.left=X(shown)+'%'
  dots[1].classList.toggle('same',Math.abs(lastOf(d.est,f)-lastOf(d.inp,f))<5)
  const sh=q('.shade');sh.style.left=X(d.manual||0)+'%';sh.style.width=d.manual&&f>=d.manual?X(shown)-X(d.manual)+'%':0
 }
 function draw(){
  if(!d||v.readyState<2)return
  drawPanels(v,v.videoWidth,v.videoHeight,list);text(Math.floor(v.currentTime*30+.5))
  const p=v.currentTime/v.duration;if(!held)bar.value=p*1000
  bar.style.setProperty('--p',bar.value/10+'%');setText(q('.time'),clock(v.currentTime)+' / '+clock(v.duration+.03))
 }
 onFrames(v,draw)
 const sync=()=>{btn.querySelector('use').setAttribute('href',v.paused?'#play':'#pause');btn.setAttribute('aria-label',v.paused?'Play rollout':'Pause rollout')}
 v.addEventListener('play',sync);v.addEventListener('pause',sync)
 btn.onclick=q('.views').onclick=()=>v.paused?play(v):v.pause()
 bar.oninput=()=>{if(v.duration)v.currentTime=bar.value/1000*v.duration}
 bar.onpointerdown=()=>{held=true};addEventListener('pointerup',()=>{held=false})
 q('.plot').onclick=e=>{const r=q('.plot').getBoundingClientRect();if(v.duration)v.currentTime=Math.min(v.duration-.05,Math.max(0,(e.clientX-r.left)/r.width)*last/30)}
 q('.full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(box.requestFullscreen)box.requestFullscreen();else box.classList.toggle('big')}
 return {load}
})()
function choose(i){
 const root=document.documentElement;root.style.overflowAnchor='none';clearTimeout(choose.t);choose.t=setTimeout(()=>{root.style.overflowAnchor=''},400)
 press(picks,i);triple.pause();pick.pause()
 $('#comparison').hidden=i!==0;$('#chosen').hidden=!i||i===8;$('#live').hidden=i!==8
 $('#live').replaceChildren()   // closing the live policy frees the robot for the next visitor
 $('#steerNote').innerHTML=(i===0||i===8?'':i===7?'UR10e · π<sub class="model-sub">0.5</sub> · 1.5× playback. ':'ROBOTIS · SmolVLA · 2× playback. ')+trials[i][1]
 if(i===8)steerLive();else if(i)steer.load(trials[i][0]);else jump(triple,0)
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
// The panel says how tall it is, so its frame never scrolls. style.css holds the height until then.
addEventListener('message',e=>{
 const frame=$('#live iframe'),height=e.data?.steerHeight
 if(frame&&e.source===frame.contentWindow&&e.origin===robot&&height>300&&height<3000)frame.style.height=height+'px'
})
picks.forEach((b,i)=>b.onclick=()=>choose(i))
$('#wokButton').onclick=()=>{
 // 播放器出現在說明面板正上方：先讓面板留在原位，再平順捲到剛好看得到播放器
 const panel=$('.callout'),y=panel.getBoundingClientRect().top
 choose(7)
 scrollBy({top:panel.getBoundingClientRect().top-y,behavior:'instant'})
 $('#chosen').scrollIntoView({block:'nearest',behavior:reduced.matches?'instant':'smooth'})
}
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
// Progress can go backward：無字影片＋網頁字卡，曲線只留一條並連到四個時刻
{const R={"dur":47.1,"stat":[[0,"Move the top block aside"],[177,"We push the block away"],[210,"The robot reaches down"],[269,"The gripper misses"],[307,"Estimated progress falls"],[348,"We return the block"],[401,"Progress fluctuates"],[444,"The gripper backs away"],[474,"The robot tries again"],[543,"The grasp succeeds"],[620,"The robot finishes the swap"]],"mode":[[0,"Autonomous control"],[177,"Human intervention"],[210,"Autonomous control"],[348,"Human intervention"],[401,"Autonomous control"]],"est":[[8,12],[19,18],[30,21],[42,22],[53,25],[65,28],[76,31],[99,38],[111,44],[122,49],[134,50],[145,51],[157,53],[180,57],[192,59],[203,64],[215,66],[226,68],[238,70],[249,72],[261,73],[272,76],[296,86],[307,83],[319,82],[330,77],[342,83],[353,78],[366,76],[376,68],[388,72],[400,69],[411,83],[423,92],[434,70],[446,63],[457,68],[469,67],[480,66],[492,67],[503,75],[515,72],[526,77],[538,83],[549,84],[561,88],[573,87],[584,89],[596,93],[607,94],[618,96],[630,97],[642,100]]},box=$('#rec'),q=s=>box.querySelector(s),cv=all('#rec canvas'),list=[[cv[0],976/1760],[cv[1],784/1760]],last=R.dur/2*30,bar=q('.sbar input')
 const pts=R.est.flatMap(([n,y],i)=>{const o=[[n,y]],nx=R.est[i+1]?.[0]??last;for(let m=nx-11.6;m-n>8;m-=11.6)o.splice(1,0,[m,y]);return o})
 const xy=(n,y)=>(n/last*100).toFixed(2)+' '+(100-y),val=f=>{const i=pts.findLastIndex(p=>p[0]<=f),a=pts[i],b=pts[i+1];return b?a[1]+(b[1]-a[1])*(f-a[0])/(b[0]-a[0]):a[1]}
 q('.ghost').setAttribute('d','M'+pts.map(p=>xy(...p)).join('L')+'L'+xy(last,pts.at(-1)[1]))
 all('.trace .mk').forEach((m,i)=>{const f=+all('.moments button')[i].dataset.t*15;m.style.left=f/last*100+'%';m.style.top=100-val(f)+'%'})
 let cur=-1,tell=()=>{}
 const mks=all('#rec .mk'),at=all('.moments button').map(b=>+b.dataset.t*15)
 q('.ticks').innerHTML=[0,10,20,30,40].map(s=>`<span style="left:${s/R.dur*100}%">${s} s</span>`).join('');q('.vs').innerHTML=[0,10,20,30,40].map(s=>`<i style="left:${s/R.dur*100}%"></i>`).join('')
 const text=f=>{
  const c=at.findLastIndex(t=>t<=f+.2);if(c!==cur){cur=c;mks.forEach((m,i)=>m.classList.toggle('on',i===c));tell()}
  const on=pts.filter(p=>p[0]<=f),now=Math.min(f,last),y=on.length?on.at(-1)[1]:0
  setText(q('.sec'),Math.min(f/15,R.dur).toFixed(1)+' s');setText(q('.stat'),lastOf(R.stat,f))
  const m=lastOf(R.mode,f);setText(q('.mode'),m);q('.mode').classList.toggle('manual',m.startsWith('Human'))
  setText(q('.pct'),on.length?y+'%':'–')
  q('.est').setAttribute('d',on.length?'M'+on.map(p=>xy(...p)).join('L')+'L'+xy(now,y):'')
  q('.d1').hidden=!on.length;q('.d1').style.cssText=`left:${now/last*100}%;top:${100-y}%`;q('.now').style.left=now/last*100+'%'
 }
 const still=new Image();still.onload=()=>{if(retry.readyState<2)drawPanels(still,still.naturalWidth,still.naturalHeight,list)};still.src=mediaURL('videos/recovery.jpg')
 text(0)
 let held=false
 onFrames(retry,()=>{if(retry.readyState<2)return;drawPanels(retry,retry.videoWidth,retry.videoHeight,list);text(Math.floor(retry.currentTime*30+.5));if(!held)bar.value=retry.currentTime/retry.duration*1000;bar.style.setProperty('--p',bar.value/10+'%')})
 bar.oninput=()=>{if(retry.duration)retry.currentTime=bar.value/1000*retry.duration;else jump(retry,bar.value/1000*24.3)}
 bar.onpointerdown=()=>{held=true};addEventListener('pointerup',()=>{held=false})
 q('.trace').onclick=e=>{const r=q('.trace').getBoundingClientRect(),t=Math.max(0,Math.min(1,(e.clientX-r.left)/r.width))*last/30;if(retry.readyState)retry.currentTime=t;else jump(retry,t)}
 q('.full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(box.requestFullscreen)box.requestFullscreen();else box.classList.toggle('big')}
 // 四支短片：只有輪到的那張全亮並循環播放，其他淡化、停在代表畫面；大影片暫停時一起停
 const clips=all('.moments video'),rest=[1.7,1.1,1.7,2.5];let seen=false,was=-1
 const turn=()=>{clips.forEach((c,i)=>{
  if(i===cur){if(was!==cur&&c.readyState)c.currentTime=0;if(seen&&!retry.paused&&!reduced.matches)play(c);else c.pause()}
  else{c.pause();if(i===was)c.currentTime=rest[i]}
 });was=cur}
 tell=turn;retry.addEventListener('play',turn);retry.addEventListener('pause',turn)
 new IntersectionObserver(([e])=>{seen=e.isIntersecting;turn()},{threshold:.2}).observe($('.moments'))
}
chaptersFor(retry,all('.moments button'),2);chaptersFor(overview,all('#chapters button'),1)
// 章節時間軸：每段寬度等於實際長度，並顯示播放進度
{const b=all('#chapters button'),at=b.map(x=>+x.dataset.t).concat(250)
 b.forEach((x,i)=>x.style.flexGrow=at[i+1]-at[i])
 overview.addEventListener('timeupdate',()=>b.forEach((x,i)=>x.style.setProperty('--played',Math.min(100,Math.max(0,(overview.currentTime-at[i])*100/(at[i+1]-at[i])))+'%')))}
// 首頁三組等比例長條：進入畫面時長出一次
new IntersectionObserver((e,o)=>{if(e[0].isIntersecting){$('.highlights').classList.add('seen');o.disconnect()}},{threshold:.35}).observe($('.highlights'))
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
let previewsVisible=false, previewsPaused=reduced.matches
function updatePreviews(){
 const running=previewsVisible&&!previewsPaused&&!document.hidden
 previews.forEach(v=>{if(running)play(v);else v.pause()})
}
reduced.addEventListener('change',()=>{previewsPaused=reduced.matches;updatePreviews()})
new IntersectionObserver(([e])=>{
 previewsVisible=e.isIntersecting
 updatePreviews()
}).observe($('#taskGrid'))
document.addEventListener('visibilitychange',updatePreviews)
updatePreviews()
// Seven tasks：機器人畫面是一支無字影片，標題、次數、狀態、進度都由網頁疊上，放大仍清晰
const CLIPS={"check-drawer":{"title":"Check the drawer","robot":"RoboTwin","speed":1.5,"frames":624,"trials":[{"name":"SmolVLA","dur":30.0,"stat":[[0,"Reaches toward the drawer"],[60,"Backs away"],[180,"The drawer stays closed"]]},{"name":"SmolVLA + Progress Token","dur":19.77,"stat":[[0,"Open the drawer"],[124,"Inspect the inside"],[228,"Close the drawer"],[320,"Drawer closed"]],"label":"Estimated progress","p":[[0,52],[3,53],[6,52],[12,51],[15,49],[18,46],[21,44],[24,40],[27,33],[30,27],[33,22],[36,16],[42,12],[57,13],[60,14],[66,15],[75,16],[84,17],[87,18],[90,17],[96,18],[99,19],[102,20],[111,22],[117,25],[129,26],[132,25],[135,26],[138,27],[144,28],[147,29],[153,30],[156,32],[162,33],[168,34],[171,35],[177,36],[180,37],[186,38],[189,37],[192,40],[198,41],[201,43],[204,44],[210,45],[216,48],[219,47],[222,49],[225,48],[228,51],[234,50],[237,51],[240,52],[243,53],[249,54],[255,55],[258,54],[261,53],[264,54],[267,55],[273,56],[276,58],[282,60],[288,61],[291,62],[300,64],[309,66],[321,67],[324,69],[333,68],[336,70],[348,71],[354,72],[357,73],[366,74],[369,75],[384,76],[387,77],[393,78],[396,80]],"end":"19.8"}]},"pick-place-sim":{"title":"Lift and place three times","robot":"RoboTwin","speed":1,"frames":624,"trials":[{"name":"SmolVLA","dur":20.0,"stat":[[0,"Approach the block"],[150,"Lift and lower the block"],[285,"Keeps lifting past three"],[396,"Holds on without releasing"]],"unit":"lift","count":[[0,0],[210,1],[238,2],[273,3],[333,4],[375,5],[525,6]]},{"name":"SmolVLA + Progress Token","dur":12.3,"stat":[[0,"Approach the block"],[111,"Lift and lower the block"],[246,"Release after three lifts"]],"unit":"lift","count":[[0,0],[164,1],[205,2],[243,3]],"label":"Estimated progress","p":[[0,35],[6,33],[21,32],[24,31],[33,30],[39,28],[42,27],[45,26],[48,25],[51,23],[57,21],[60,20],[63,18],[66,17],[69,16],[72,15],[75,14],[81,13],[96,14],[99,15],[108,16],[111,17],[114,18],[120,19],[123,20],[132,22],[138,23],[141,25],[144,24],[147,26],[150,25],[153,26],[156,27],[159,28],[162,29],[165,30],[168,31],[174,33],[186,36],[189,35],[192,36],[198,40],[204,41],[207,38],[213,40],[219,42],[222,41],[225,42],[231,43],[234,44],[240,45],[243,46],[246,45],[249,46],[255,47],[261,48],[270,49],[273,51],[276,53],[279,54],[282,53],[285,54],[294,55],[300,53],[303,54],[306,56],[312,55],[318,56],[324,58],[330,59],[333,60],[336,62],[339,63],[342,64],[351,65],[354,66],[363,67],[369,68]],"end":"12.3"}]},"swap-blocks-sim":{"title":"Reverse the stack","robot":"RoboTwin","speed":1.5,"frames":624,"trials":[{"name":"SmolVLA","dur":30.0,"stat":[[0,"Grasps the top block"],[104,"Lets go and backs away"],[146,"Grasps it again"],[220,"Backs away again"],[268,"Grasps it a third time"],[340,"Moves the top block aside"],[460,"Never rebuilds the stack"]]},{"name":"SmolVLA + Progress Token","dur":20.67,"stat":[[0,"Move the top block aside"],[212,"Pick up the bottom block"],[324,"Rebuild the stack"],[396,"Order reversed"]],"label":"Estimated progress","p":[[0,9],[39,10],[42,9],[45,10],[48,9],[51,10],[69,11],[72,14],[84,15],[90,17],[93,16],[96,17],[102,18],[108,19],[111,20],[117,21],[120,22],[126,23],[138,25],[141,26],[153,27],[162,30],[168,31],[171,30],[174,31],[177,32],[180,33],[183,34],[192,35],[195,34],[198,35],[201,34],[204,35],[207,36],[213,37],[216,38],[222,39],[225,40],[228,38],[231,43],[234,42],[243,44],[252,46],[261,47],[264,46],[267,47],[270,48],[276,49],[279,50],[291,49],[297,51],[300,50],[303,51],[306,52],[312,51],[315,52],[318,51],[321,56],[324,57],[327,56],[330,57],[333,58],[339,59],[342,58],[345,60],[348,61],[351,62],[354,63],[357,62],[366,63],[369,64],[375,63],[378,65],[381,64],[384,66],[387,65],[390,68],[393,69],[396,68],[408,70],[411,69],[414,70]],"end":"20.7"}]},"pick-place":{"title":"Lift and place three times","robot":"ROBOTIS 3F","speed":2,"frames":451,"trials":[{"name":"SmolVLA","dur":15.9,"stat":[[0,"Pick up the block"],[114,"Holds the block in the air"],[169,"Places it once"],[189,"Goes home after one lift"]],"unit":"lift","count":[[0,0],[169,1]],"end":"15.9"},{"name":"SmolVLA + Progress Token","dur":28.47,"stat":[[0,"Pick up the block"],[75,"Return to the same spot"],[339,"Three placements complete"]],"unit":"lift","count":[[0,0],[137,1],[234,2],[338,3]],"label":"Estimated progress","p":[[0,9],[24,13],[36,16],[45,19],[57,21],[69,24],[81,25],[93,28],[105,32],[114,37],[126,38],[138,41],[150,45],[162,48],[174,49],[186,53],[195,56],[207,61],[219,64],[231,70],[243,72],[255,82],[264,80],[276,81],[288,83],[300,86],[312,89],[324,92],[336,96],[345,98],[357,100]]}]},"swap-blocks":{"title":"Reverse the stack","robot":"ROBOTIS 3F","speed":2,"frames":488,"trials":[{"name":"SmolVLA","dur":24.63,"stat":[[0,"Picks up the top block"],[105,"Hovers with the block"],[306,"Sets it beside the stack"],[324,"Goes home, stack not rebuilt"]],"end":"24.6"},{"name":"SmolVLA + Progress Token","dur":30.9,"stat":[[0,"Move the top block aside"],[203,"Pick up the bottom block"],[315,"Rebuild the stack"],[405,"Order reversed"]],"label":"Estimated progress","p":[[0,10],[24,9],[33,13],[45,17],[57,19],[69,22],[81,23],[93,28],[102,29],[114,36],[126,41],[150,44],[162,48],[174,47],[183,51],[195,52],[207,57],[219,62],[243,63],[255,66],[264,69],[276,70],[288,71],[300,76],[312,83],[324,87],[333,89],[357,91],[369,94],[381,98],[408,99],[420,100]]}]},"swirl-oil":{"title":"Swirl oil into the wok","robot":"UR10e","speed":2,"frames":667,"trials":[{"name":"SmolVLA","dur":42.87,"stat":[[0,"Waits at the start pose"],[233,"Pick up the bottle"],[390,"Pour in a circle"],[503,"Return the bottle"],[593,"Finishes after the time limit"]],"late":[450,"Past the 30 s limit"]},{"name":"SmolVLA + Progress Token","dur":25.3,"stat":[[0,"Pick up the bottle"],[114,"Pour in a circle"],[227,"Return the bottle"],[332,"Bottle back in place"]],"label":"Estimated progress","p":[[0,7],[24,10],[33,12],[42,15],[54,18],[63,23],[72,27],[81,29],[93,32],[99,34],[108,37],[117,39],[126,41],[138,43],[147,45],[153,48],[162,50],[171,52],[180,53],[189,55],[195,57],[204,60],[216,61],[225,67],[234,69],[249,71],[264,74],[273,77],[279,79],[291,80],[300,81],[309,84],[318,85],[327,86],[336,88],[345,91],[354,94],[363,98],[372,100]],"end":"25.3"}]},"stir-wok":{"title":"Stir the wok and lift the ladle","robot":"UR10e","speed":1.5,"frames":657,"trials":[{"name":"Demonstration","dur":18.23,"stat":[[0,"Lower the ladle"],[56,"Stir the rice"],[273,"Lift the ladle"],[303,"Lifted after 15 stirs"]],"unit":"stir","count":[[0,0],[75,1],[91,2],[105,3],[119,4],[132,5],[145,6],[161,7],[173,8],[186,9],[201,10],[215,11],[230,12],[245,13],[259,14],[273,15]],"label":"Progress label","p":[[0,0],[3,1],[6,2],[9,3],[12,4],[18,5],[21,6],[24,7],[30,9],[33,10],[36,11],[39,12],[42,13],[45,14],[48,15],[54,16],[57,17],[60,18],[63,19],[66,20],[69,21],[72,22],[75,23],[78,24],[81,25],[84,26],[90,27],[93,28],[96,29],[99,30],[102,31],[105,32],[108,33],[111,34],[114,35],[117,36],[120,37],[126,38],[129,39],[132,40],[135,41],[138,42],[144,44],[147,45],[150,46],[153,47],[156,48],[162,49],[165,50],[168,51],[171,52],[174,53],[177,54],[180,55],[183,56],[186,57],[189,58],[192,59],[198,60],[201,61],[204,62],[207,63],[210,64],[213,65],[216,66],[219,67],[222,68],[225,69],[228,70],[234,71],[237,72],[240,73],[243,74],[246,75],[249,76],[252,77],[255,78],[258,79],[261,80],[264,81],[270,82],[273,83],[276,84],[279,85],[282,86],[285,87],[288,88],[291,89],[294,90],[297,91],[300,92],[306,93],[309,94],[312,95],[315,96],[318,97],[321,98],[324,99],[327,100]],"end":"18.2"},{"name":"SmolVLA","dur":31.63,"stat":[[0,"Lower the ladle"],[40,"Stir the rice"],[295,"Keeps stirring"],[612,"Still stirring at the end"]],"unit":"stir","count":[[0,0],[66,1],[84,2],[100,3],[116,4],[131,5],[145,6],[161,7],[176,8],[190,9],[206,10],[220,11],[235,12],[251,13],[266,14],[281,15],[295,16],[310,17],[326,18],[341,19],[356,20],[371,21],[385,22],[400,23],[414,24],[429,25],[444,26],[458,27],[472,28],[486,29],[500,30],[514,31],[529,32],[542,33],[555,34],[569,35],[584,36],[599,37],[613,38],[627,39]]},{"name":"SmolVLA + Progress Token","dur":14.27,"stat":[[0,"Lower the ladle"],[26,"Stir the rice"],[210,"Lift the ladle"],[240,"Lifted after 12 stirs"]],"unit":"stir","count":[[0,0],[42,1],[57,2],[73,3],[88,4],[106,5],[120,6],[135,7],[151,8],[165,9],[180,10],[195,11],[210,12]],"label":"Estimated progress","p":[[0,14],[30,17],[45,24],[60,29],[78,35],[93,40],[105,45],[123,51],[135,57],[153,62],[168,68],[183,69],[201,73],[213,82],[231,88],[246,90],[261,96],[276,97]],"end":"14.3"}]}}
const stage=(()=>{
 const box=$('#stage'),v=taskVideo,tiles=$('#stage .tiles'),seek=$('#stage input'),btn=$('#stage .toggle'),time=$('#stage .time'),clockEl=$('#stage .sec')
 let d,ui=[],raf=0,held=false
 const at=(list,f)=>{let r=list[0][1];for(const [n,x] of list){if(n>f)break;r=x}return r}
 const set=(el,t)=>{if(el.textContent!==t)el.textContent=t}
 function load(name){
  d=CLIPS[name];tiles.className='tiles n'+d.trials.length
  $('#stage .title').textContent=d.title;$('#stage .robot').textContent=d.robot;$('#stage .speed').textContent=d.speed+'×'
  tiles.innerHTML=d.trials.map(t=>'<div class="tile'+(t.p?' has':'')+'"><div class="pic"><canvas></canvas>'+(t.count||t.late?'<b class="count'+(t.late?' late':'')+'"></b>':'')+'<span class="end" hidden></span></div><div class="cap"><strong>'+t.name+'</strong><p class="stat"></p></div>'+
   (t.p?'<div class="prog"><span>'+t.label+'</span><b></b></div><div class="plot"><svg viewBox="0 0 100 100" preserveAspectRatio="none"><path class="area"/><path class="line"/></svg><div class="now"></div><i></i></div>':'<div class="plot none"><span>No progress input</span></div>')+'</div>').join('')
  ui=Array.from(tiles.children).map((el,i)=>{const q=s=>el.querySelector(s),t=d.trials[i],last=t.dur/d.speed*30
   return {t,last,c:q('canvas'),count:q('.count'),end:q('.end'),stat:q('.stat'),pct:q('.prog b'),line:q('.line'),area:q('.area'),dot:q('.plot i'),now:q('.plot .now'),pts:t.p&&t.p.filter(([n])=>n<=last)}})
  box.setAttribute('aria-label',d.title)
  seek.value=0
  const still=new Image();still.onload=()=>{if(v.readyState<2)paint(still,still.naturalWidth,still.naturalHeight)}
  still.src=mediaURL('videos/tasks/'+name+'.jpg')
  text(0);clip(v,'tasks/'+name)
 }
 function paint(src,W,H){const w=W/ui.length;ui.forEach((u,i)=>{if(u.c.width!==w){u.c.width=w;u.c.height=H}u.c.getContext('2d').drawImage(src,i*w,0,w,H,0,0,w,H)})}
 function text(f){
  const total=Math.max(...d.trials.map(t=>t.dur)),sec=Math.min(f/30*d.speed,total)
  set(clockEl,sec.toFixed(1)+' s')
  for(const u of ui){const t=u.t
   set(u.stat,at(t.stat,f))
   if(t.count){const n=at(t.count,f);set(u.count,n+' '+t.unit+(n===1?'':'s'))}
   if(t.late){u.count.hidden=f<t.late[0];set(u.count,t.late[1])}
   if(t.end){u.end.hidden=f<Math.floor(u.last);set(u.end,'Ended at '+t.end+' s')}
   if(t.p){
    const p=at(t.p,f),x=n=>Math.min(100,n/u.last*100),now=x(f),pts=u.pts.filter(([n])=>n<=f).map(([n,y])=>x(n).toFixed(2)+' '+(100-y))
    pts.push(now.toFixed(2)+' '+(100-p));set(u.pct,p+'%')
    u.line.setAttribute('d','M'+pts.join('L'));u.area.setAttribute('d','M0 100L'+pts.join('L')+'L'+now.toFixed(2)+' 100Z')
    u.dot.style.left=u.now.style.left=now+'%';u.dot.style.top=100-p+'%'
   }
  }
 }
 function draw(){
  if(!d||v.readyState<2)return
  paint(v,v.videoWidth,v.videoHeight);text(Math.floor(v.currentTime*30+.5))
  if(!held)seek.value=v.currentTime/v.duration*1000
  seek.style.setProperty('--p',seek.value/10+'%')
  set(time,clock(v.currentTime)+' / '+clock(v.duration+.03))
 }
 function tick(){draw();raf=v.paused?0:requestAnimationFrame(tick)}
 function sync(){btn.querySelector('use').setAttribute('href',v.paused?'#play':'#pause');btn.setAttribute('aria-label',v.paused?'Play comparison':'Pause comparison')}
 const toggle=()=>v.paused?play(v):v.pause()
 btn.onclick=tiles.onclick=toggle
 v.addEventListener('play',()=>{sync();if(!raf)tick()});v.addEventListener('pause',sync)
 v.addEventListener('seeked',draw);v.addEventListener('loadeddata',draw)
 seek.oninput=()=>{if(v.duration)v.currentTime=seek.value/1000*v.duration}
 seek.onpointerdown=()=>{held=true};addEventListener('pointerup',()=>{held=false})
 $('#stage .full').onclick=()=>{if(document.fullscreenElement)document.exitFullscreen();else if(box.requestFullscreen)box.requestFullscreen();else box.classList.toggle('big')}
 return {load}
})()

function task(i){
 const [name,platform,,video,demos,rates,desc]=data[i]
 press(taskButtons,i);taskVideo.pause()
 $('#specific').hidden=i===0;$('#overall').hidden=i!==0
 $('#chartTitle').textContent=i?name+' · '+platform:'Average success rate'
 $('#bars').innerHTML=rates.map((n,j)=>'<div class="row '+(j>=3?'ours':'')+'"><span>'+(j===0?'SmolVLA · Vanilla':j===4?'':'SmolVLA + ')+(j===0?'':methods[j])+'</span><b>'+n+'%</b><div class="track"><i style="width:'+n+'%"></i></div></div>').join('')
 if(i){
  $('#specific .note').textContent=demos+' demonstrations · '+(i<=3?50:20)+' trials per method. '+desc
  stage.load(video)
  if(innerWidth<=880)$('.eval').scrollIntoView({block:'start'})
 }
}
task(0)
$('#stirResult').onclick=()=>{task(7);$('.eval').scrollIntoView({block:'center'})}
$('#allRates').innerHTML='<thead><tr><th>Task</th><th>Demos</th><th>Vanilla</th><th>ContextVLA</th><th>SeqVLA</th><th>SmolVLA + PT</th><th>π<sub class="model-sub">0.5</sub> + PT</th></tr></thead><tbody>'+data.map(([name,p,,,n,r],i)=>'<tr><td>'+name+' · '+p+'</td><td>'+(n||'—')+'</td>'+r.map(v=>'<td>'+v+'%</td>').join('')+'</tr>').join('')+'</tbody>'
const pauseOffscreen=new IntersectionObserver(entries=>{for(const e of entries)if(!e.isIntersecting)e.target.pause()})
;[overview].forEach(v=>pauseOffscreen.observe(v))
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
  window.methodFrame?.(elapsed/1000)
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
  window.methodFrame?.(elapsed/1000,running)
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
// 方法大圖左側：目前畫面是影片，歷史三格是「開始、中間、現在」，都跟著大圖的時間走。畫在原圖正上方，讀不到時仍看得到原圖
{const box=$('.flow-figure'),im=all('#pipeline .history image'),cam=$('#pipeline .camera image'),v=document.createElement('video'),s=new Image()
 let sec=0,run=false,on=false
 Object.assign(v,{muted:true,playsInline:true,preload:'auto'})
 const cv=[...im,cam].map(()=>{const c=document.createElement('canvas');c.className='ov';c.hidden=true;c.setAttribute('aria-hidden','true');box.append(c);return c})
 const paint=()=>{const k=Math.min(12,Math.floor(sec)),last=sec>12.9?13:k
  if(v.readyState>1){cv[3].hidden=false;cv[3].getContext('2d').drawImage(v,0,0,cv[3].width,cv[3].height)}
  const key=last+'/'+cv[0].width;if(s.naturalWidth&&key!==paint.key){paint.key=key;[0,Math.round(last/2),last].forEach((n,i)=>{const c=cv[i];c.hidden=false;c.getContext('2d').drawImage(s,n*254,0,254,188,0,0,c.width,c.height)})}}
 const place=()=>{const b=box.getBoundingClientRect(),d=devicePixelRatio;[...im,cam].forEach((e,i)=>{const r=e.getBoundingClientRect(),c=cv[i],w=Math.round(r.width*d),h=Math.round(r.height*d);c.style.cssText=`left:${r.left-b.left}px;top:${r.top-b.top}px;width:${r.width}px;height:${r.height}px`;if(c.width!==w||c.height!==h){c.width=w;c.height=h;paint.key=''}});paint()}
 const go=()=>{if(!on||v.readyState<1)return;const t=Math.min(sec,13.85)
  if(run){if(v.paused&&!v.ended)v.play().catch(()=>{});if(Math.abs(v.currentTime-t)>.15&&!v.seeking)v.currentTime=t}
  else{if(!v.paused)v.pause();if(Math.abs(v.currentTime-t)>.02&&!v.seeking)v.currentTime=t}
  paint()}
 window.methodFrame=(t,r)=>{sec=t;if(r!==undefined)run=r;go()}
 s.onload=paint;v.onseeked=v.onloadeddata=go
 new IntersectionObserver(([e],o)=>{if(e.isIntersecting){o.disconnect();on=true;s.src=mediaURL('videos/method/front.jpg');v.src=mediaURL('videos/method/front.mp4')}},{rootMargin:'700px'}).observe(box)
 new ResizeObserver(place).observe(box);place()}
wireMethodAnimation()

// 看單支影片時，左下說明若還在畫面外，就浮在滑鼠旁跟著走；往下捲到看得見時，飛回左下角原位
if(matchMedia('(hover:hover) and (pointer:fine)').matches){
 const note=$('#steerNote'),zone=$('.dotted'),tabs=$('.steerPick'),chosen=$('#chosen'),tip=document.createElement('div')
 tip.className='floatnote';tip.setAttribute('aria-hidden','true');document.body.append(tip)
 let mx=-1,my=-1,x=0,y=0,state='off',raf=0,held=false,since=0
 const inside=r=>mx>=r.left&&mx<=r.right&&my>=r.top&&my<=r.bottom
 // 滑鼠一靠近播放鍵、滑軌、全螢幕鈕那一列（上下多留 16px）就收起
 const onBar=()=>{const r=$('#steer .sbar').getBoundingClientRect();return mx>=r.left-16&&mx<=r.right+16&&my>=r.top-16&&my<=r.bottom+16}
 const set=s=>{if(s===state)return;state=s;since=performance.now();tip.dataset.state=s;note.classList.toggle('away',s!=='off')}
 function tick(){
  raf=0
  const n=note.getBoundingClientRect(),seen=n.bottom-16<=innerHeight,ok=!chosen.hidden&&!document.fullscreenElement&&!held&&!onBar()&&inside(zone.getBoundingClientRect())
  if(tip.innerHTML!==note.innerHTML)tip.innerHTML=note.innerHTML
  if(chosen.hidden)set('off')
  else if(seen){if(state==='on')set('home')}
  else if(!ok)set('off')
  else if(state!=='on'){
   if(state==='off'){const from=n.top<innerHeight;x=from?n.left:mx+18;y=from?n.top:my+34}
   set('on')
  }
  if(state==='off')return
  let tx=n.left,ty=n.top
  tip.style.width=state==='home'?n.width+'px':''
  if(state==='on'){
   const w=tip.offsetWidth,h=tip.offsetHeight,t=tabs.getBoundingClientRect()
   tx=mx+18+w>innerWidth-14?mx-18-w:mx+18;tx=Math.max(14,tx)
   ty=inside(t)?t.bottom+12:my+22;if(ty+h>innerHeight-14)ty=Math.max(14,my-h-18)
  }
  const k=reduced.matches?1:state==='home'?.2:.24;x+=(tx-x)*k;y+=(ty-y)*k
  const near=Math.hypot(tx-x,ty-y)<.6
  if(near){x=tx;y=ty}
  tip.style.transform=`translate(${x}px,${y}px)`
  if(state==='home'&&(near||performance.now()-since>900))set('off')
  else if(!near)wake()
 }
 function wake(){raf||=requestAnimationFrame(tick)}
 addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;wake()},{passive:true})
 document.documentElement.addEventListener('pointerleave',()=>{mx=my=-1;wake()})
 for(const t of['scroll','resize'])addEventListener(t,wake,{passive:true})
 document.addEventListener('fullscreenchange',wake)
 zone.addEventListener('click',()=>{wake();setTimeout(wake,60)})
 // 拖曳播放條時先收起，不擋操作
 zone.addEventListener('pointerdown',e=>{if(e.target.matches('input')){held=true;wake()}})
 addEventListener('pointerup',()=>{if(held){held=false;wake()}})
}

// From 10–15 stirs to 44：捲到這一段時，標題的 44 與動態圖同步從 0 數上來，數完「stirs」淡出、固定為 44
if(!reduced.matches){
 const card=$('.callout'),to=$('.callout h3 .to')
 new IntersectionObserver(([e])=>{
  to.classList.remove('run')
  if(!e.isIntersecting)return
  void to.offsetWidth;to.classList.add('run')
  const now=document.timeline.currentTime;for(const a of card.getAnimations({subtree:true}))a.startTime=now
 },{threshold:.6}).observe(card)
 to.addEventListener('animationend',e=>{if(e.animationName==='tostirs')to.classList.remove('run')})
}

// 循環播放：單支操控影片與 Seven tasks 看得到就播、播完重來；使用者自己按暫停就維持暫停，直到再按播放
function keepLooping(v,box,surface){
 let stopped=reduced.matches
 v.loop=true
 box.addEventListener('click',e=>{if(e.target.closest('.toggle')||e.target.closest(surface))stopped=!v.paused},true)
 v.addEventListener('play',()=>{stopped=false})
 new IntersectionObserver(([e])=>{
  if(!e.isIntersecting||e.intersectionRatio<.1)v.pause()
  else if(!stopped&&v.getAttribute('src')&&v.paused)play(v)
 },{threshold:[0,.1,.3]}).observe(box)
}
keepLooping(pick,$('#steer'),'.views');keepLooping(taskVideo,$('#stage'),'.tiles')

// Labeling, estimation and tokenization 三格圖版：三格共用同一個時間，進度線畫到哪，估計值與 Progress 數字就到哪。捲到才播
{const r=document.querySelector('.plate3'),$=(s,e)=>e.querySelector(s),label=x=>Math.min(x/.9,1),still=matchMedia('(prefers-reduced-motion:reduce)').matches,us=[...r.querySelectorAll('.u')],svg=$('.est svg',r),reel=$('.reel3',r)
 const put=(e,k,v)=>{if(e['_'+k]!==v){e['_'+k]=v;k==='text'?e.textContent=v:e.style[k]=v}}
 // 中間：照 ReWiND 的架構由上往下。指令與過去的影格 → 兩個編碼器（灰，固定）→ cross-modal transformer → prediction head（藍，訓練）→ 數值
 const slab=(x,y,w,h,c,t='')=>`<g class="${c}"><path d="M${x} ${y}l9 -7h${w}l-9 7z"/><path class="s" d="M${x+w} ${y}l9 -7v${h}l-9 7z"/><path class="f" d="M${x} ${y}h${w}v${h}h${-w}z"/>${t}</g>`
 const xs=[21,72,114,156,198]
 svg.innerHTML=xs.map(x=>`<path class="w" d="M${x} 44V60"/>`).join('')+'<path class="w" d="M21 80V92M135 80V92M110 126V136"/>'+slab(0,64,40,14,'e')+slab(52,64,164,14,'e')+slab(0,94,216,32,'b',`<text x="108" y="115">ReWiND</text>`)+slab(82,138,54,12,'b')+'<path class="ar" d="M109 151V168M104.5 163.5L109 168L113.5 163.5"/>'+xs.map(x=>`<rect class="tk" x="${x-3.5}" y="44" width="7" height="7"/>`).join('')+'<circle class="od" cx="109" cy="152" r="3"/>'
 const G=[...svg.querySelectorAll('g')],tk=[...svg.querySelectorAll('.tk')],od=$('.od',svg)
 const N=4,W=42;reel.innerHTML='<i><b></b></i>'.repeat(N+1);const cells=[...reel.children].map(e=>e.firstChild)
 const arm=(u,stir,lift)=>{const [a,b]=u.querySelectorAll('.arm i');put(a,'visibility',lift==null?'':'hidden');put(b,'visibility',lift==null?'hidden':'visible');if(lift==null)put(a,'backgroundPosition',stir%24/23*100+'% 0');else put(b,'backgroundPosition',Math.min(20,lift)/20*100+'% 0')}
 // 進度線：橫向是時間，高度是進度。x＝畫到哪，f＝目前是示範的哪一刻
 const X=.585,Y=v=>96-v*92,pts=x=>x<=.9?[[0,0],[x,label(x)]]:[[0,0],[.9,1],[x,1]]
 const path=p=>'M'+p.map(([x,v])=>(x*100).toFixed(2)+' '+Y(v).toFixed(2)).join('L'),u0=us[0],gh=$('.gh',u0),dr=$('.dr',u0),dot=$('.ln2 u',u0),lb=$('.bl b',u0),val=$('.val',us[1]),tok=$('.say b',us[2])
 const D=8.4,HOLD=9.7,END=10.9,STEP=1.4   // 一輪：8.4 秒畫完、停一下、1.2 秒把鍋鏟放回鍋裡再接下一輪；每 1.4 秒把新的一格送進模型
 // 剛好攪 7 圈（168 格）停在第 0 格，提起動作才接得上；起步慢慢加速
 const TS=.75*D,stirOf=f=>{const t=Math.min(f*D,TS),a=.5;return Math.floor((t<a?t*t/2/a:t-a/2)*168/(TS-a/2)+1e-6)},liftOf=f=>f>.75?Math.floor((f-.75)/.12*20):null
 const at=t=>Math.min(1,t/D)
 const cell=(c,t)=>{if(t<0){put(c,'visibility','hidden');return}const f=at(t),l=liftOf(f);put(c,'visibility','visible');c.className=l==null?'':'up';put(c,'backgroundPosition',l==null?stirOf(f)%24/23*100+'% 0':Math.min(20,l)/20*100+'% 0')}
 const ease=q=>q<=0?0:q>=1?1:q*q*(3-2*q)
 const fades=[dr,dot,lb,val,tok,...cells]
 const draw=(T,idle)=>{
  // 收尾：鍋鏟放回鍋裡，數值淡出、歸零、淡入
  const b=!idle&&T>HOLD?(T-HOLD)/(END-HOLD):-1,t=b<0?T:b<.5?D:0,fade=b<0?1:b<.5?1-ease(b/.42):ease((b-.58)/.42);fades.forEach(e=>put(e,'opacity',fade.toFixed(3)))
  const f=at(t),l=label(f),n=Math.round(l*100)
  dr.setAttribute('d',path(pts(f)));put(dot,'left',f*100+'%');put(dot,'top',Y(l)+'%');put(lb,'text',n+'')
  put(val,'text',(n/100).toFixed(2));put(tok,'text','Progress: '+n)
  const L=b<0?liftOf(f):Math.round(15*(1-ease(b/.92))),st=b<0?stirOf(f):0;arm(us[0],st,L);arm(us[2],st,L)
  const run=!idle&&b<0&&t<D+STEP,k=Math.floor(Math.min(t,D)/STEP),q=idle||b>=0&&b<.5?9:t-k*STEP
  // 影格往左推一格，右邊補上最新的一格
  cells.forEach((c,i)=>cell(c,(k-N+i)*STEP));put(reel,'transform',`translateX(${-W*ease(q/.4)}px)`)
  const p=ease((q-.35)/.3);tk.forEach((e,i)=>{put(e,'transform',`translateY(${p*13}px)`);put(e,'opacity',run&&q>.35&&q<.68&&(!i||(k-N+i)>=0)?1:0)})
  const on=(e,a,b)=>e.classList.toggle('lit',run&&q>=a&&q<b)
  on(G[0],.62,.9);on(G[1],.62,.9);on(G[2],.8,1.12);on(G[3],1,1.25)
  put(od,'transform',`translateY(${ease((q-1.1)/.28)*14}px)`);put(od,'opacity',run&&q>1.1&&q<1.38?1:0)}
 gh.setAttribute('d',path(pts(1)));still?draw(X*D,true):draw(0,false)
 // 對應的句子（在圖下方）與圖互相標示：靠近哪一格或哪一段，句子出現底色、其他兩格變淡（其他文字不變），動畫照樣同步播
 let on=-1,now=0,last=0,raf=0,seen=false
 const says=[...document.querySelectorAll('#method [data-fig]')]
 const tick=n=>{if(!seen){raf=0;return}now+=Math.min(.1,Math.max(0,(n-last)/1000));last=n;draw(now%END,false);raf=requestAnimationFrame(tick)}
 const set=i=>{if(i===on)return;says.forEach(e=>e.classList.toggle('lit',+e.dataset.fig===i));us.forEach((u,j)=>{u.classList.toggle('near',i===j);u.classList.toggle('dim',i>=0&&i!==j)});on=i}
 if(!still)new IntersectionObserver(([e])=>{seen=e.isIntersecting;if(seen&&!raf){last=performance.now();raf=requestAnimationFrame(tick)}},{rootMargin:'-18% 0px -18% 0px'}).observe(r)
 if(matchMedia('(hover:hover) and (pointer:fine)').matches){
  let mx=-1e4,my=-1e4;const near=()=>{let b=-1,m=7
   // 先看是否在對應的句子上（含行距，換行時不閃），再看是否在圖上
   says.forEach(e=>{for(const q of e.getClientRects()){if(!q.width)continue;const d=Math.hypot(Math.max(q.left-mx,0,mx-q.right),Math.max(q.top-my,0,my-q.bottom));if(d<m){m=d;b=+e.dataset.fig}}});if(b>=0)return set(b)
   us.forEach((u,i)=>{const q=u.getBoundingClientRect();if(q.width&&mx>=q.left&&mx<q.right&&my>=q.top&&my<q.bottom)b=i});set(b)}
  addEventListener('pointermove',e=>{mx=e.clientX;my=e.clientY;near()},{passive:true});addEventListener('scroll',near,{passive:true});document.documentElement.addEventListener('pointerleave',()=>{mx=my=-1e4;near()})
 }else{us.forEach((u,i)=>u.onclick=()=>set(on===i?-1:i));says.forEach(e=>e.onclick=v=>{v.stopPropagation();const i=+e.dataset.fig;set(on===i?-1:i)})}
}

// Seven tasks：卡片平常靜止、滑鼠移到才播；次數改由網頁顯示；點卡片後滑到下方內容
{const ev=document.querySelector('.eval')
 // 有次數的三張：改用無字影片，次數由網頁顯示（原本是燒在影片裡的黃色標籤）
 const at=(l,f)=>{let r=l[0][1];for(const [n,x] of l){if(n>f)break;r=x}return r}
 taskButtons.forEach((b,i)=>{if(!i)return
  b.dataset.k=i<4?'sim':'real';const name=data[i][3],c=CLIPS[name],t=c.trials[c.trials.length-1],v=b.querySelector('video')
  v.dataset.rest=[0,4.4,3.6,4.2,3.4,4.6,3.6,4.2][i]
  if(t.count){
   const n=c.trials.length,w=document.createElement('span'),o=document.createElement('b');w.className='pv';o.className='ct';v.replaceWith(w);w.append(v,o)
   const r=v.dataset.rest*({'pick-place-sim':20.8/9.21,'pick-place':15.03/9.83,'stir-wok':21.9/9.42}[name]);v.dataset.rest=r
   v.src=mediaURL('videos/tasks/'+name+'.mp4');v.style.width=n*100*(name==='stir-wok'?1.12:1.17)+'%';v.style.marginRight=name==='stir-wok'?'-6%':'0'
   v.playbackRate=v.defaultPlaybackRate=v.dataset.rest/[0,0,3.6,0,3.4,0,0,4.2][i]
   const say=()=>{const k=at(t.count,Math.floor(v.currentTime*30+.5));o.textContent=k+' '+t.unit+(k===1?'':'s');if(b.isConnected&&!v.paused)requestAnimationFrame(say)}
   v.addEventListener('play',say);v.addEventListener('seeked',say);say()}
  const rest=()=>{v.pause();v.currentTime=+v.dataset.rest};if(v.readyState)rest();else v.addEventListener('loadedmetadata',rest,{once:true})
  b.addEventListener('pointerenter',e=>{if(e.pointerType!=='touch'&&!previewsPaused){v.currentTime=0;play(v)}});b.addEventListener('pointerleave',rest)
  b.addEventListener('focus',()=>{if(b.matches(':focus-visible')&&!previewsPaused){v.currentTime=0;play(v)}});b.addEventListener('blur',rest)
 })
 // 點卡片後滑到下方：整塊剛好入鏡就停，盡量留著卡片；已經看得到就不動；放不下時對齊頂端
 const head=[...document.querySelectorAll('header')].find(e=>/fixed|sticky/.test(getComputedStyle(e).position))
 const show=()=>{const r=ev.getBoundingClientRect(),top=(head?head.getBoundingClientRect().height:0)+16,bottom=innerHeight-24
  let y=0;if(r.height>bottom-top)y=r.top-top;else if(r.bottom>bottom)y=r.bottom-bottom;else if(r.top<top)y=r.top-top
  if(Math.abs(y)>2)scrollTo({top:scrollY+y,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'instant':'smooth'})}
 taskButtons.forEach((b,i)=>b.onclick=()=>{const s=ev.scrollIntoView;ev.scrollIntoView=()=>{};task(i);ev.scrollIntoView=s;requestAnimationFrame(show)})
 // 平常靜止，滑鼠移到哪張、哪張才播
 updatePreviews=()=>{if(previewsPaused)previews.forEach(v=>v.pause())}
 updatePreviews()
}

// All tasks 卡片：神農氏 logo。滑鼠移上時畫出紅色圓圈，傾斜縮小後變成 logo（沿用 12/24 年度成果影片的動法）
{const b=taskButtons[0],old=b.querySelector('.barsIcon'),box=document.createElement('div');box.innerHTML=`<svg class="mark" viewBox="0 0 241 155" aria-hidden="true"><path class="lg" transform="translate(120.5 77.5) scale(.92 -.92)" d="M-67.975-18.778c-0.183-0.244-0.163-0.579,0.058-0.789c11.334-10.79,40.969-36.752,63.692-36.752 c3.591,0,7.09,0.492,10.158,2.108c6.825,3.596,7.883,11.064,7.931,14.463c0.009,0.654,0.742,1.016,1.274,0.635 c12.633-9.061,27.521-17.206,40.248-17.206c3.591,0,7.012,0.649,10.158,2.108c4.98,2.31,7.854,6.64,8.094,12.193 C74.443-23.359,45.838,6.096,1.989,32.105C-3.68,35.122-4.2,41.461-1.464,44.566C9.401,56.902,46.449,26.283,64.163,8.381 c0.187-0.189,0.498-0.115,0.592,0.134l3.04,8.086c0.035,0.094,0.088,0.18,0.156,0.254l0.943,1.028 c0.221,0.241,0.218,0.606-0.018,0.833C56.322,30.753,17.482,65.071-5.933,54.21c-4.979-2.31-7.853-6.64-8.093-12.193 c-0.039-0.895-0.007-1.815,0.09-2.759c0.044-0.426-0.414-0.708-0.761-0.458c-16.276,11.748-36.42,22.101-50.846,15.41 c-4.979-2.31-7.854-6.64-8.093-12.193c-0.826-19.138,29.29-49.635,75.061-76.122c2.893-1.855,4.607-8.194,0.041-10.462 c-14.702-7.303-47.894,18.299-65.568,36.125c-0.201,0.202-0.538,0.101-0.605-0.176l-2.021-8.396 c-0.025-0.104-0.071-0.202-0.135-0.287L-67.975-18.778z M61.075-44.566c-14.22-7.047-45.711,16.659-63.744,34.318 C-15.228,3.41-34.247,18.239-57.603,32.094c-2.817,1.671-8.139,9.272-3.46,13.16c11.65,9.682,45.698-17.346,63.731-35.006 C15.837-4.073,36.109-19.681,61.034-34.104C63.673-35.751,65.023-42.61,61.075-44.566z M-7.641-18.694 C-26.587-6.578-34.87,0.084-50.586,16.822c-0.134,0.143,0.05,0.362,0.214,0.254C-31.123,4.456-22.838-2.328-7.429-18.437 C-7.293-18.579-7.475-18.8-7.641-18.694z M51.609-18.642C32.663-6.526,24.38,0.136,8.664,16.874 c-0.134,0.143,0.05,0.362,0.214,0.254C28.126,4.508,36.411-2.276,51.821-18.385C51.956-18.527,51.774-18.748,51.609-18.642z"/><ellipse class="ring" cx="120.5" cy="77.5"/></svg>`
 const svg=box.firstChild;old.replaceWith(svg)
 const f=svg.querySelector('.lg'),e=svg.querySelector('.ring'),cl=u=>Math.min(1,Math.max(0,u)),io=u=>(u=cl(u),u<.5?4*u*u*u:1-Math.pow(-2*u+2,3)/2),mix=(a,b,t)=>a+(b-a)*t
 let raf=0
 const rest=()=>{cancelAnimationFrame(raf);b.classList.remove('playing');b.style.removeProperty('--mk');e.style.display='none';f.style.opacity=1;f.style.fill=''}
 const at=t=>{const tr=io(t/.9),mo=io((t-.95)/.7),rx=mix(98,75.7,mo),ry=mix(54,22.6,mo),len=Math.PI*(3*(rx+ry)-Math.sqrt((3*rx+ry)*(rx+3*ry))),k=cl((t-1.7)/.7)
  e.style.display=t<1.85?'':'none';e.setAttribute('rx',rx);e.setAttribute('ry',ry);e.setAttribute('transform','rotate('+mix(3,35,mo)+' 120.5 77.5)')
  e.style.strokeWidth=mix(1.7,8.6,mo);e.style.strokeDasharray=tr>=1?'none':len*tr+' '+len*2;e.style.opacity=1-cl((t-1.55)/.3)
  f.style.opacity=cl((t-1.45)/.35);f.style.fill=`rgb(${mix(218,4,k)},${mix(41,0,k)},${mix(28,0,k)})`
  const j=Math.min(io(t/.5),1-k);b.style.setProperty('--mk',`rgb(${mix(4,218,j)},${mix(0,41,j)},${mix(0,28,j)})`)}   // 標題列：先轉紅，再和 logo 同步回黑
 const run=()=>{if(reduced.matches||previewsPaused)return;cancelAnimationFrame(raf);b.classList.add('playing');const t0=performance.now(),go=n=>{const t=Math.max(0,n-t0)/1000;if(t>=2.4)return rest();at(t);raf=requestAnimationFrame(go)};raf=requestAnimationFrame(go)}
 rest();b.addEventListener('pointerenter',run);b.addEventListener('pointerleave',rest);b.addEventListener('focus',()=>{if(b.matches(':focus-visible'))run()});b.addEventListener('blur',rest)
}

// 開場影片：抬起次數標籤由網頁疊上（換字時間讀自 Chris 剪輯版，單位為影片格數）
{const box=$('.screen'),L=[[[180,2],[201,3]],[[180,2],[207,3],[241,4],[269,5],[304,6]]]
 const tag=L.map((_,i)=>{const b=document.createElement('b');b.className='lifts';b.hidden=true;if(i)b.style.left='calc(50% + var(--gap)/2 + 6px)';box.append(b);return b})
 const show=()=>{const f=Math.floor(film.currentTime*30+.5);tag.forEach((b,i)=>{const n=f>=330?0:L[i].reduce((a,[k,v])=>f>=k?v:a,0);b.hidden=!n;if(n&&b.dataset.n!=n)b.textContent=(b.dataset.n=n)+' lifts'})}
 const tick=()=>{show();if(!film.paused)requestAnimationFrame(tick)};film.addEventListener('play',tick);film.addEventListener('seeked',show);film.addEventListener('timeupdate',show)
 // 沒有播放鈕：每次捲回畫面都重新自動播放（點影片可暫停；系統設定減少動態時不自動播）
 let away=false;new IntersectionObserver(([e])=>{if(e.intersectionRatio<.15)away=true;else if(away&&!reduced.matches){away=false;play(film)}},{threshold:[0,.15,.35]}).observe(film)
}
// 進度線跟著螢幕每一格更新（原本靠 timeupdate，一秒約 4 次，看起來頓頓的）
onFrames(film,showFilm)
onFrames(triple,()=>{seek.value=triple.currentTime})
{const b=all('#chapters button'),at=b.map(x=>+x.dataset.t)
 onFrames(overview,()=>{const e=[...at,overview.duration||1e9];b.forEach((x,i)=>x.style.setProperty('--played',Math.min(100,Math.max(0,(overview.currentTime-e[i])*100/(e[i+1]-e[i])))+'%'))})}
if(seek.step!=='any')seek.step='any'

;(()=>{
window.introReady=true;const R=document.documentElement,$=s=>document.querySelector(s)
// 捲動：逐塊彈入，碰到頁首時淡出。方法大圖不加任何效果
const list=['.hero>*','section .kicker','section h2','section .lead','#ambiguity .split>div:first-child>p','#ambiguity .textlink','.recover>div:first-child>:is(p,small)','#ambiguity .prompt','.dotted','.recover>div','.columns>div','.plateT','.plate3','.plateP>p','.task-intro','#taskGrid','.eval','#results .note','#results details','#cost p','#cost .split>div:last-child,#cost>div:last-child','.theatre>div','#faq details']
const all=[...new Set(list.flatMap(s=>[...document.querySelectorAll(s)]))].filter(e=>!e.closest('.flow-figure')&&!e.querySelector('.flow-figure'))
const pops=all.filter(e=>e.matches('.eval,details')||!all.some(o=>o!==e&&e.contains(o)&&o.matches('.kicker,h2,.lead,p'))).filter((e,_,a)=>!a.some(o=>o!==e&&o.contains(e))).sort((a,b)=>a.compareDocumentPosition(b)&4?-1:1)
let raf=0
function update(){raf=0;const H=innerHeight,top=$('header').offsetHeight,end=scrollY+H>=R.scrollHeight-4,now=performance.now();let last=0   // last：上一塊開始浮的時間；下面的不會比上面先動，才不會疊到
 const m=pops.map(e=>[e,e.getBoundingClientRect(),e.classList.contains('in')])
 for(const[e,r,i]of m){if(!r.width)continue
  if(!i&&(r.top-72<H-24||end)){e.s=r.bottom<top?now:Math.max(now,Math.min(last+70,Math.max(now+210,last)));e.style.setProperty('--d',(e.s-now)/1000+'s');e.classList.add('in');clearTimeout(e.t);e.t=setTimeout(()=>e.classList.add('done'),1400)}
  else if(i&&r.top>H+80)(clearTimeout(e.t),e.classList.remove('in','done'))
  if(e.classList.contains('in'))last=Math.max(last,e.s)
  const x=Math.max(0,Math.min(1,(r.bottom-top)/Math.max(56,Math.min(180,r.height*.45))));e.style.setProperty('--o',(x*x*(3-2*x)).toFixed(3))}}
if(matchMedia('(prefers-reduced-motion:reduce)').matches){R.classList.remove('intro-on');return}
const ask=()=>{raf||=requestAnimationFrame(update)}
pops.forEach(e=>e.classList.add('pop'));R.classList.remove('intro-on');void R.offsetHeight
addEventListener('scroll',ask,{passive:true});addEventListener('resize',ask);new ResizeObserver(ask).observe(document.body)
ask()
})()
