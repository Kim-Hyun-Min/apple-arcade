const $=id=>document.getElementById(id),board=$('board'),ctx=board.getContext('2d')
let skin='#ee5844',shadow='#c94135',digit='#fff'
const sprite=['         dd     ','       kdgggd   ','       kdgdd    ','   kkkkdk kkk   ','  krrrrrkrrrrk  ',' krrwwrrrrrrrrk ',' krwwrrrrrrrrrk ',' krwrrrrrrrrrrk ',' krrrrrrrrrrrrk ',' krrrrrrrrrrrsk ',' krrrrrrrrrrssk ','  krrrrrrrrssk  ','  krrrrrrrsssk  ','   krrrsssssk   ','    kkkk kkk    ','                ']
function apple(c,face=false){
 const localFace=face&&(!c.closest('.seat')||c.closest('.self.taken'))
 const scale=localFace&&newbieGlasses?3:1
 c.width=c.height=16*scale
 const g=c.getContext('2d')
 if(scale>1)g.scale(scale,scale)
 sprite.forEach((row,y)=>[...row].forEach((v,x)=>{if(v!=' '){g.fillStyle=({k:'#763c2b',d:'#416139',g:'#94c550',w:'#fff2ca',r:skin,s:shadow})[v];g.fillRect(x,y,1,1)}}))
 if(face){g.fillStyle='#422d33';for(let x of [5,10])g.fillRect(x,8,1,2);g.fillRect(7,10,2,1);g.fillStyle='#ffa796';g.fillRect(3,10,2,1);g.fillRect(11,10,2,1)}
 if(localFace){
  if(autoHarvest)glasses(g)
  if(newbieGlasses)beginnerBadge(g)
 }
}
document.querySelectorAll('.fruit').forEach(c=>apple(c,true))
const fruit=document.createElement('canvas');apple(fruit)
function landscape(){
 const c=$('land'),w=c.width=Math.ceil(innerWidth/4),h=c.height=Math.ceil(innerHeight/4),g=c.getContext('2d')
 function box(x,y,a,b,col){g.fillStyle=col;g.fillRect(Math.round(x),Math.round(y),a,b)}
 function oval(x,y,a,b,col){for(let j=-b;j<=b;j++){let k=Math.round(a*Math.sqrt(1-j*j/b/b));box(x-k,y+j,2*k+1,1,col)}}
 box(0,0,w,h,'#fff1ce')
 for(let x=0;x<w;x+=2)for(let y=0;y<h;y+=2)box(x,y,1,1,'#ffebc2')
 for(let i=0;i<9;i++){let x=i*83%(w+40)-20,y=12+i*37%Math.floor(h*.6+1);oval(x,y,17,3,'#fffae6');oval(x+3,y-2,7,5,'#fffae6');oval(x-6,y-2,5,3,'#fffae6')}
 for(let n=0;n<3;n++)for(let x=0;x<w;x+=2){let y=h*(.76+n*.075)+Math.sin(x*.04+n*3)*6;box(x,y,2,h,['#d3df9e','#b7d68a','#94be6f'][n])}
 for(let x=0;x<w;x+=11){box(x,h-13,12,2,'#fff3c9');box(x,h-18,3,13,'#fff9db');box(x+1,h-19,1,1,'#fff9db')}
 for(let side of [0,1]){let x=side?w-7:7;box(x-3,h-40,7,40,'#996644');for(let i=0;i<6;i++){let a=x+(i%3-1)*10,b=h-32-Math.floor(i/3)*12;oval(a,b,13,12,'#558255');oval(a,b-3,12,10,'#78a754');oval(a,b-7,9,5,'#97bf58')}for(let i=0;i<7;i++)g.drawImage(fruit,x+(i*13%33)-19,h-54+i*7%28,7,7)}
 for(let x=2;x<w;x+=5){let y=h-2-(x*3%7);box(x,y-3,1,4,'#54824b');box(x-1,y-4,3,2,x%3?'#fff7c1':'#ff967a')}
}
let sound=true,audio
function tone(notes){if(!sound)return;try{audio??=new AudioContext();audio.resume();notes.forEach((f,i)=>{let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+i*.065;o.frequency.value=f;o.type='triangle';g.gain.setValueAtTime(.12,t);g.gain.exponentialRampToValueAtTime(.001,t+.19);o.connect(g).connect(audio.destination);o.start(t);o.stop(t+.2)})}catch{}}
function toggle(){sound=!sound;$('sound').textContent='♫ 소리 '+(sound?'켜짐':'꺼짐');tone([660])}
function guide(){$('help').hidden=!$('help').hidden;if(!$('help').hidden)$('help').scrollIntoView({block:'nearest'})}
function closeColors(){
 document.body.classList.remove('colorsOpen');$('colorsToggle').setAttribute('aria-expanded','false')
}
function view(id){closeColors();$('review').hidden=true;$('unlock').hidden=true;$('phrase').value='';for(let x of ['lobby','game','result','wait','help'])$(x).hidden=x!==id;document.body.classList.toggle('playing',id==='game');$('color').hidden=!['lobby','game','wait'].includes(id)}
const day=()=>new Date(Date.now()+32400000).toISOString().slice(0,10)
const randomSeed=()=>crypto.getRandomValues(new Uint32Array(1))[0]
function generate(seed){const a=[];for(let i=0;i<170;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;a.push(1+Math.floor(seed*9/4294967296))}return a}
function rect(a,b){return [Math.min(a%17,b%17),Math.min(Math.floor(a/17),Math.floor(b/17)),Math.max(a%17,b%17),Math.max(Math.floor(a/17),Math.floor(b/17))]}
function inspect(grid,r){let sum=0,ids=[];for(let y=r[1];y<=r[3];y++)for(let x=r[0];x<=r[2];x++){let i=y*17+x;if(grid[i]){sum+=grid[i];ids.push(i)}}return {sum,ids}}
function* rectangles(grid){
 for(let y=0;y<10;y++)for(let x=0;x<17;x++){
  let cols=Array(17).fill(0)
  for(let b=y;b<10;b++){let sum=0;for(let a=x;a<17;a++){
   cols[a]+=grid[b*17+a];sum+=cols[a]
   if(sum===10)yield [x,y,a,b]
   if(sum>10)break
  }}
 }return null
}
function find(grid){return rectangles(grid).next().value||null}

// Empty borders can produce several rectangles containing the same apples.
function remainingMoves(grid){
 const seen=new Set(),moves=[]
 for(const r of rectangles(grid)){
  const {ids}=inspect(grid,r),key=ids.join(',')
  if(seen.has(key))continue
  seen.add(key)
  const xs=ids.map(i=>i%17),ys=ids.map(i=>Math.floor(i/17))
  moves.push({ids,box:[Math.min(...xs),Math.min(...ys),Math.max(...xs),Math.max(...ys)]})
 }
 return moves.sort((a,b)=>b.ids.length-a.ids.length)
}
function showReview(anchor){
 const review=$('review'),grid=cells.slice(),moves=remainingMoves(grid)
 review.hidden=!moves.length
 if(!moves.length)return
 anchor.after(review);review.open=true
 $('moveCount').textContent=moves.length+'개'
 const canvas=$('lastBoard'),g=canvas.getContext('2d'),u=56,vertical=portrait
 const xy=i=>vertical?[Math.floor(i/17),i%17]:[i%17,Math.floor(i/17)]
 canvas.width=(vertical?10:17)*u;canvas.height=(vertical?17:10)*u
 canvas.classList.toggle('tall',vertical)
 let index=0
 function draw(step){
  index=(index+step+moves.length)%moves.length
  const {ids,box}=moves[index],numbers=ids.map(i=>grid[i])
  const [x,y]=xy(box[1]*17+box[0]),[a,b]=xy(box[3]*17+box[2])
  $('moveIndex').textContent=(index+1)+' / '+moves.length+' · 사과 '+ids.length+'개'
  $('equation').textContent=numbers.join(' + ')+' = 10'
  canvas.setAttribute('aria-label','내 마지막 판에서 '+(y+1)+'행 '+(x+1)+'열부터 '+(b+1)+'행 '+(a+1)+'열까지')
  g.clearRect(0,0,canvas.width,canvas.height);g.imageSmoothingEnabled=false
  g.fillStyle='#ceefa4';g.fillRect(x*u,y*u,(a-x+1)*u,(b-y+1)*u)
  g.font='bold 30px Arial';g.textAlign='center';g.textBaseline='middle'
  grid.forEach((v,i)=>{
   const [col,row]=xy(i),cx=(col+.5)*u,cy=(row+.5)*u
   if(!v){g.fillStyle='#dfcfa6';g.fillRect(cx-2,cy-2,4,4);return}
   g.globalAlpha=ids.includes(i)?1:.42
   g.drawImage(fruit,col*u,row*u,u,u);g.fillStyle=digit;g.fillText(v,cx,cy+5)
   g.globalAlpha=1
  })
  g.strokeStyle='#20643b';g.lineWidth=5;g.strokeRect(x*u+2.5,y*u+2.5,(a-x+1)*u-5,(b-y+1)*u-5)
 }
 $('prevMove').hidden=$('nextMove').hidden=moves.length===1
 $('prevMove').onclick=()=>draw(-1);$('nextMove').onclick=()=>draw(1)
 draw(0)
}
let cells=[],score=0,kind='',seed,phase='home',endAt,startAt,loop,drag,tip,portrait,unit,particles=[],anim=0,leaving=false
function fit(){
 if(drag&&online())previewDrag(null)
 landscape();if($('game').hidden)return
 portrait=matchMedia('(max-width:620px) and (orientation:portrait)').matches
 const d=Math.min(devicePixelRatio,3)
 board.width=Math.round(board.clientWidth*d);board.height=Math.round(board.clientHeight*d);unit=board.width/(portrait?10:17);drag=null;render()
}
const phone=matchMedia('(pointer:coarse) and (max-width:620px), (pointer:coarse) and (max-height:520px) and (orientation:landscape)')
function resizeGame(){
 if(phone.matches&&!$('game').hidden&&portrait===matchMedia('(max-width:620px) and (orientation:portrait)').matches){
  const d=Math.min(devicePixelRatio,3)
  if(board.width===Math.round(board.clientWidth*d)&&board.height===Math.round(board.clientHeight*d))return
 }
 fit()
}
window.addEventListener('resize',resizeGame)
if(window.ResizeObserver)new ResizeObserver(()=>{if(phone.matches&&!$('game').hidden)resizeGame()}).observe(board)
function blockBoardGesture(e){
 if(phone.matches&&e.cancelable)e.preventDefault()
}
board.addEventListener('touchmove',blockBoardGesture,{passive:false})
board.addEventListener('contextmenu',blockBoardGesture)
function coords(i){let x=i%17,y=Math.floor(i/17);return portrait?[y,x]:[x,y]}
let guideBoxes=[]
function refreshGuideBoxes(){
 guideBoxes=newbieGlasses?remainingMoves(cells).map(move=>move.box):[]
}
function drawGuideBoxes(g,u){
 if(!newbieGlasses||phase!=='play')return
 const palette=['#076f6dcc','#204da4c4','#6b3599c4','#9a4c12cc']
 g.save()
 g.lineWidth=Math.max(1,u*.062)
 g.setLineDash([u*.16,u*.08])
 for(const [left,top,right,bottom] of guideBoxes){
  const [x,y]=coords(top*17+left),[a,b]=coords(bottom*17+right)
  const color=((right-left)*3+bottom-top+left+top)%palette.length
  const inset=Math.max(1,u*(.07+color*.045))
  g.strokeStyle=palette[color]
  g.strokeRect(x*u+inset,y*u+inset,(a-x+1)*u-inset*2,(b-y+1)*u-inset*2)
 }
 g.restore()
}
function render(){
 const g=ctx,u=unit;g.clearRect(0,0,board.width,board.height);g.imageSmoothingEnabled=false
 const r=drag?rect(drag.a,drag.b):tip,good=r&&inspect(cells,r).sum===10
 for(let i=0;i<cells.length;i++){
  let [x,y]=coords(i),cx=(x+.5)*u,cy=(y+.5)*u
  if(!cells[i]){g.fillStyle='#e0d3ae';g.fillRect(cx-u*.04,cy-u*.04,u*.08,u*.08);continue}
  g.drawImage(fruit,Math.round(x*u),Math.round(y*u),Math.round(u),Math.round(u))
  g.font='bold '+Math.round(u*.53)+'px Arial';g.fillStyle=digit;g.textAlign='center';g.textBaseline='middle';g.fillText(cells[i],cx,cy+u*.09)
 }
 drawGuideBoxes(g,u)
 if(r){let [x,y]=coords(r[1]*17+r[0]),[a,b]=coords(r[3]*17+r[2])
 g.fillStyle=good?'#75fa8544':'#ffe47059';g.strokeStyle=good?'#226e3f':'#7f5525';g.lineWidth=u*.065
 g.fillRect(x*u,y*u,(a-x+1)*u,(b-y+1)*u);g.strokeRect(x*u+2,y*u+2,(a-x+1)*u-4,(b-y+1)*u-4)}
 const now=performance.now();particles=particles.filter(p=>now-p.t<420)
 for(let p of particles){let t=(now-p.t)/420,[x,y]=coords(p.i);g.fillStyle=p.col;let size=u*.15*(1-t);g.fillRect((x+.5+p.dx*t)*u,(y+.5+p.dy*t+t*t)*u,size,size)}
 if(particles.length&&!anim)anim=requestAnimationFrame(()=>{anim=0;render()})
}
function at(e){let r=board.getBoundingClientRect(),x=Math.max(0,Math.min(.99999,(e.clientX-r.left)/r.width)),y=Math.max(0,Math.min(.99999,(e.clientY-r.top)/r.height));return portrait?Math.floor(y*17)+17*Math.floor(x*10):Math.floor(x*17)+17*Math.floor(y*10)}
function move(e){if(!drag||e.pointerId!==drag.id)return;drag.b=at(e);if(online())previewDrag(rect(drag.a,drag.b));let n=inspect(cells,rect(drag.a,drag.b)).sum;$('info').textContent='합계 '+n+(n===10?' · 수확!':'');render()}
board.onpointerdown=e=>{if(autoHarvest||phase!=='play'||drag||e.button!==0||Date.now()>=endAt)return;if(e.pointerType==='touch'){e.preventDefault();closeColors()}tip=null;leaving=false;$('exit').textContent='나가기';board.setPointerCapture(e.pointerId);drag={a:at(e),id:e.pointerId};move(e)}
board.onpointermove=move
board.onlostpointercapture=board.onpointercancel=e=>{if(!drag||drag.id!==e.pointerId)return;if(online())previewDrag(null);drag=null;render()}
board.onpointerup=e=>{
 if(!drag||drag.id!==e.pointerId)return
 let r=rect(drag.a,at(e));drag=null;if(online())previewDrag(null)
 harvest(r)
}
function harvest(r){
 const {sum,ids}=inspect(cells,r)
 if(phase!=='play'||Date.now()>=endAt)return render()
 if(sum===10){
  for(let i of ids){cells[i]=0;if(!matchMedia('(prefers-reduced-motion:reduce)').matches)for(let j=0;j<7;j++)particles.push({i,t:performance.now(),dx:Math.random()*1.9-.95,dy:-Math.random()*2.2,col:['#de5343','#fab83e','#70ac50'][j%3]})}
  refreshGuideBoxes()
  score+=ids.length;$('score').textContent=score;$('info').textContent='수확 성공! +'+ids.length+'점';tone([550,740,990]);if(online())publish('move',r)
  if(!find(cells))finishRound()
 }else{$('info').textContent='합계 '+sum+' · 10을 만드세요';tone([240])}
 render()
}
function online(){return kind==='host'||kind==='guest'||kind==='random'}
function solo(daily=false){kind=daily?'daily':'solo';start(daily?Number(day().replaceAll('-','')):randomSeed(),Date.now()+3000)}
function start(n,when){
 seed=n;startAt=when;endAt=when+120000;phase='count';cells=generate(n);score=0;particles=[];drag=tip=null;leaving=false
 refreshGuideBoxes()
 $('count').classList.remove('waiting');view('game');$('mode').textContent=kind==='daily'?'오늘의 퍼즐':online()?(kind==='random'?'랜덤 매치':'친구 대전'):'혼자 하기'
 $('rival').hidden=!online();if(autoHarvest)$('mode').textContent+=' · 자동';if(newbieGlasses)$('mode').textContent+=' · 뉴비';$('score').textContent=$('other').textContent=0;$('exit').textContent='나가기';$('info').textContent='합이 10이 되도록 드래그하세요';$('count').hidden=false
 $('game').classList.toggle('multi',online());$('watch').hidden=!online();if(online())watchPlayers();window.scrollTo(0,0);fit();clearInterval(loop);loop=setInterval(tick,100);tick()
}
function tick(){
 const now=Date.now()
 if(now<startAt){const text=String(Math.ceil((startAt-now)/1000));if($('count').textContent!==text){$('count').textContent=text;tone([360])}$('time').textContent='02:00';$('bar').style.width='100%';return}
 if(phase==='count'){phase='play';$('count').hidden=true;tone([660,880]);if(autoHarvest)planHarvest();if(newbieGlasses)render()}
 let left=Math.max(0,Math.ceil((endAt-now)/1000))
 $('time').textContent=String(Math.floor(left/60)).padStart(2,'0')+':'+String(left%60).padStart(2,'0');$('bar').style.width=left/1.2+'%'
 if(!left){clearInterval(loop);if(phase==='finished')checkEnd();else finishRound(false)}
}
function bestKey(){return autoHarvest?'appleAutoBest':newbieGlasses?'appleNewbieBest':'appleBest'}
function bestLabel(){return autoHarvest?'자동 최고 기록  ':newbieGlasses?'뉴비안경 최고 기록  ':'나의 최고 기록  '}
function best(){try{return Number(localStorage.getItem(bestKey()))||0}catch{return 0}}
function finishRound(completed=true){
 if(phase!=='play')return
 stopHarvest();drag=tip=null
 if(!online()){result();return}
 phase='finished'
 const ms=completed?Math.min(120000,Math.max(0,Date.now()-startAt)):null
 $('count').classList.add('waiting')
 $('count').hidden=false
 $('count').textContent=completed?'다 땄어요!':'시간 종료'
 publish('done',ms)
 updateRank()
 checkEnd()
}
function result(reason=''){
 if(phase==='result')return
 if(kind==='host'&&peer&&(!reason||reason==='일부 참가자 응답 없음'))return returnToRoom(ranking())
 stopHarvest();phase='result';clearInterval(loop);clearTimeout(grace);view('result');tone([523,660,784,1046])
 $('outcome').textContent=reason||(online()?rankTitle():score>best()?'최고 기록!':'수확 완료!')
 if(!reason||reason==='일부 참가자 응답 없음')showReview($('detail'))
 if(!online()&&!$('review').hidden&&score<=best())$('outcome').textContent='시간 종료!'
 $('total').textContent=score+'점';$('detail').textContent=online()?ranking():(kind==='daily'?day()+' · ':'')+'사과 '+score+'개 수확'
 if(!online())try{localStorage.setItem(bestKey(),Math.max(score,best()))}catch{}
 $('again').textContent=online()?'새 대전 찾기':'한 판 더';$('notice').textContent='';$('summary').hidden=true;shutdown(true)
}
function again(){if(online())connect(kind==='random'?'random':'host');else solo(kind==='daily')}
async function copyText(t,field,msg){let display=$(field);display.hidden=false;display.value=t;display.onclick=()=>display.select();try{await navigator.clipboard.writeText(t);$(msg).textContent='복사했어요! 공유할 내용을 직접 선택해도 돼요.'}catch{let f=$(field);f.hidden=false;f.value=t;f.select();$(msg).textContent='선택한 내용을 복사해 주세요.'}}
function copyScore(){copyText('🍎 사과 수확단 · '+$('mode').textContent+'\n'+$('detail').textContent+'\n'+location.href.split('#')[0],'summary','notice')}
function leave(){if(['play','count','finished'].includes(phase)&&!leaving){leaving=true;$('info').textContent='한 번 더 누르면 종료해요';$('exit').textContent='종료';return}home()}
function home(){stopHarvest();phase='home';clearInterval(loop);shutdown();kind='';view('lobby');$('best').textContent=bestLabel()+best()+'점';$('warning').textContent='';if(location.hash)history.replaceState(null,'',location.href.split('#')[0]);landscape()}


function setShade(value){
 if(value==='custom'){
  value=$('customColor').value
  if($('customColor').showPicker)try{$('customColor').showPicker()}catch{}
  else $('customColor').click()
 }
 if(!/^#[0-9a-f]{6}$/i.test(value))value='#ee5844'
 skin=value.toLowerCase()
 const rgb=skin.slice(1).match(/../g).map(v=>parseInt(v,16))
 shadow=skin==='#ee5844'?'#c94135':'rgb('+rgb.map(v=>Math.round(v*.72)).join(',')+')'
 digit=rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722>139?'#242526':'#fff'
 $('customColor').value=skin
 $('shade').value=Array.from($('shade').options).some(o=>o.value===skin)?skin:'custom'
 document.querySelectorAll('.fruit').forEach(c=>apple(c,true))
 apple(fruit);landscape()
 if(!$('game').hidden){render();if(online())players.filter(p=>p.id!==me).forEach(mini)}
 try{localStorage.setItem('appleShade',skin)}catch{}
}
