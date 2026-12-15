let peer,watchdog,grace,room='',generation=0,me=0,host=false,players=[],links=new Map(),countTimer,due=0,queue=0
const prefix='khm-apple-eight-v3-'
const apples=['새콤한','달콤한','신나는','빠른','싱싱한','행복한','졸린','통통한','빛나는','날쌘','춤추는','웃는']
const nouns=['사과','자두','망고','체리','복숭아','수달','참새','토끼','고양이','딸기','고래','여우']
const choose=a=>a[randomSeed()%a.length]
const nickname=()=>choose(apples)+choose(nouns)+String(randomSeed()%90+10)
const cleanName=n=>typeof n==='string'?n.replace(/[^가-힣ㄱ-ㅎㅏ-ㅣa-zA-Z0-9 _-]/g,'').trim().slice(0,10):''
function saturate(n){
 n=Math.max(0,Math.min(200,Number(n)));if(!Number.isFinite(n))n=100
 $('sat').value=n;$('percent').textContent=n+'%'
 document.documentElement.style.setProperty('--fruit',n+'%')
 try{localStorage.setItem('appleColor',String(n))}catch{}
}
function shutdown(flush=false){
 generation++;clearTimeout(watchdog);clearTimeout(grace);clearInterval(countTimer);due=0
 const old=peer;peer=null;links=new Map()
 if(old){if(flush)setTimeout(()=>old.destroy(),1500);else old.destroy()}
}
function join(){let code=$('code').value.trim();if(!/^\d{6}$/.test(code)){$('warning').textContent='방 코드 여섯 자리를 입력해 주세요.';return}connect('guest',code)}
function copyRoom(){copyText(location.href.split('#')[0]+'#room='+room,'url','copied')}
function failed(text){
 if(phase==='result'||phase==='home')return
 if(phase!=='wait'){result('방장 연결이 끊겼어요');return}
 shutdown();$('queueTime').hidden=true;$('status').textContent=text;$('invite').hidden=$('launch').hidden=$('identity').hidden=true;$('waitTitle').textContent='연결 안내';$('seats').replaceChildren();$('size').textContent=''
}
function packet(c,m){if(c?.open)try{c.send(m)}catch{}}
function broadcast(m,except=-1){for(let [id,c] of links)if(id!==except)packet(c,m)}
function roster(){return players.map(p=>({id:p.id,name:p.name}))}
function validList(a){return Array.isArray(a)&&a.length>=1&&a.length<=8&&a.every(p=>p&&Number.isInteger(p.id)&&p.id>=0&&p.id<8&&cleanName(p.name))&&new Set(a.map(p=>p.id)).size===a.length}
function uniqueName(n,id){
 let name=cleanName(n)||nickname()
 if(players.some(p=>p.id!==id&&p.name===name)){let i=2,root=name.slice(0,7);while(players.some(p=>p.name===root+i))i++;name=root+i}
 return name
}
function renamePlayer(){
 const n=cleanName($('nick').value)
 if(!n){$('nick').value=players.find(p=>p.id===me)?.name||nickname();return}
 $('nick').value=n
 if(host&&players.length){players[0].name=uniqueName(n,0);$('nick').value=players[0].name;sync()}
 else packet(links.get(0),{type:'name',name:n})
}
function rollName(){$('nick').value=nickname();renamePlayer()}
function addKickControl(card,p){
 if(kind!=='host'||!host||me!==0||p.id===0)return
 const connection=links.get(p.id)
 if(!connection?.open)return
 const kick=document.createElement('button'),actions=document.createElement('span')
 const yes=document.createElement('button'),no=document.createElement('button')
 kick.className='kick';kick.textContent='추방';kick.setAttribute('aria-label',p.name+' 추방')
 actions.className='kickActions';actions.hidden=true
 yes.textContent='추방 확인';no.textContent='취소'
 actions.append(yes,no);card.append(kick,actions)
 kick.onclick=()=>{kick.hidden=true;actions.hidden=false;no.focus({preventScroll:true})}
 no.onclick=()=>{actions.hidden=true;kick.hidden=false;kick.focus({preventScroll:true})}
 yes.onclick=()=>{
  if(!card.isConnected||kind!=='host'||!host||me!==0||!players.includes(p)||links.get(p.id)!==connection)return
  links.delete(p.id)
  packet(connection,{type:'kicked'})
  setTimeout(()=>connection.close(),800)
  if(phase==='wait'){
   players=players.filter(x=>x!==p);sync()
  }else{
   broadcast({type:'removed',id:p.id,n:seed})
   removeFromRound(p.id)
  }
 }
}
function removeFromRound(id){
 const p=players.find(x=>x.id===id)
 if(!p||id===0||id===me)return
 clearTimeout(p.fade);p.canvas.parentElement.remove()
 players=players.filter(x=>x!==p)
 $('watch').className=players.length<=3?'few':'many'
 updateRank();checkEnd()
}
function paintSeats(){
 $('size').textContent=players.length+' / 8명'
 $('seats').replaceChildren()
 for(let i=0;i<8;i++){
  const p=players.find(x=>x.id===i),el=document.createElement('div')
  el.className='seat'+(p?' taken':'')+(i===me&&p?' self':'')
  let icon=document.createElement('canvas');icon.className='fruit';el.append(icon);apple(icon,true)
  let name=document.createElement('b'),type=document.createElement('small')
  name.textContent=p?p.name:'빈자리';type.textContent=p?[i===me?'나':'',i===0&&kind!=='random'?'방장':''].filter(Boolean).join(' · ')||'참가자':(i+1)+'번'
  el.append(icon,name,type);if(p)addKickControl(el,p);$('seats').append(el)
 }
 $('launch').hidden=!(host&&kind==='host'&&players.length);$('launch').disabled=players.length<2
 if(players.length)countLabel()
}
function countLabel(){
 if(phase!=='wait'||!players.length)return
 if(kind!=='random'){
  $('status').textContent=host?(players.length<2?'2명부터 시작할 수 있어요.':'경기가 끝나도 이 방에서 다시 시작할 수 있어요.'):'방장이 시작할 때까지 기다려 주세요.'
  return
 }
 const ms=due?Math.max(0,due-Date.now()):30000
 $('remain').textContent='00:'+String(Math.ceil(ms/1000)).padStart(2,'0')
 $('remainingBar').style.width=Math.min(100,ms/(players.length===8?50:300))+'%'
 $('queueLabel').textContent=due?'자동 시작까지':'2명부터 자동 시작'
 $('status').textContent=due?'입장이 끝나면 3초 동안 준비해요.':'다른 플레이어를 기다리고 있어요.'
}
function sync(){
 if(kind==='random'){
  if(players.length<2)due=0
  else if(!due)due=Date.now()+30000
  if(players.length===8)due=Math.min(due,Date.now()+5000)
 }
 for(let [id,c] of links)packet(c,{type:'seats',id,list:roster(),left:due?Math.max(1,due-Date.now()):0})
 paintSeats()
}
function launch(){
 if(!host||phase!=='wait'||players.length<2)return
 clearInterval(countTimer)
 const n=randomSeed()
 for(let [id,c] of links)packet(c,{type:'start',n,id,list:roster(),delay:3000-(c.lag||0)})
 start(n,Date.now()+3000);if(kind==='random')peer.disconnect()
}
function connect(type,code=''){
 shutdown();phase='wait';kind=type;room=code||String(100000+randomSeed()%900000);queue=0
 $('previous').hidden=true;$('launch').textContent='게임 시작'
 $('leaveRoom').textContent=type==='host'?'방 닫기':type==='guest'?'방 나가기':'로비로 돌아가기'
 $('queueTime').hidden=kind!=='random';view('wait');window.scrollTo(0,0);$('invite').hidden=$('url').hidden=$('launch').hidden=true;$('identity').hidden=false;$('copied').textContent=''
 $('nick').value=nickname()
 $('waitTitle').textContent=type==='random'?'랜덤 매치':type==='guest'?'친구 대전':'친구 초대'
 if(!window.Peer)return failed('대전 모듈을 불러오지 못했어요. 새로고침해 주세요.')
 openPeer(type!=='guest')
}
function retry(next=false){
 if(next)queue++
 shutdown();watchdog=setTimeout(()=>openPeer(true),250+randomSeed()%450)
}
function openPeer(isHost){
 shutdown();const token=generation
 $('remain').textContent='00:30';$('queueLabel').textContent='2명부터 자동 시작';$('remainingBar').style.width='100%';host=isHost;players=[];me=host?0:-1;paintSeats();$('status').textContent='연결 중…'
 const id=prefix+(kind==='random'?'queue-'+queue:room)
 const p=peer=new Peer(host?id:undefined,{debug:0})
 watchdog=setTimeout(()=>failed('연결 시간이 초과됐어요. 다시 시도해 주세요.'),16000)
 countTimer=setInterval(()=>{countLabel();if(host&&phase==='wait'&&due&&Date.now()>=due)launch()},250)
 p.on('error',e=>{
  if(token!==generation)return
  if(e.type==='unavailable-id'&&host){if(kind==='random')return openPeer(false);return connect('host')}
  if(host&&players.length&&['webrtc','peer-unavailable','network'].includes(e.type))return
  if(e.type==='peer-unavailable'&&kind==='random'&&phase==='wait')return retry()
  failed(e.type==='peer-unavailable'?'열린 방이 없어요. 방 코드를 확인해 주세요.':'대전 연결에 실패했어요. 네트워크를 확인해 주세요.')
 })
 p.on('disconnected',()=>{if(token===generation&&phase==='wait'&&host)failed('서버 연결이 끊겼어요. 다시 시도해 주세요.')})
 p.on('open',()=>{
  if(token!==generation)return
  if(host){
   clearTimeout(watchdog);players=[{id:0,name:cleanName($('nick').value)||nickname()}];sync()
   if(kind==='host'){$('invite').hidden=false;$('number').textContent=room}
  }else bind(p.connect(id,{reliable:true}))
 })
 p.on('connection',c=>{if(host&&token===generation)bind(c);else c.close()})
 function bind(c){
  let slot=host?-1:0
  function lost(){
   if(token!==generation||slot<0||links.get(slot)!==c)return
   links.delete(slot)
   if(!host){if(kind==='random'&&phase==='wait')return retry();return failed('방장 연결이 종료됐어요.')}
   if(phase==='wait'){players=players.filter(x=>x.id!==slot);sync()}
   else if(!players.find(x=>x.id===slot)?.done){broadcast({type:'left',id:slot,n:seed});applyEvent(slot,'left')}
  }
  c.on('close',lost);c.on('error',lost)
  c.on('open',()=>{
   if(token!==generation)return c.close()
   if(!host){links.set(0,c);packet(c,{type:'join',name:$('nick').value})}
   else setTimeout(()=>{if(slot<0)c.close()},7000)
  })
  c.on('data',m=>{
   if(token!==generation||!m||typeof m!=='object')return
   if(host&&slot<0){
    if(m.type!=='join')return
    if(phase!=='wait'||players.length>=8){packet(c,{type:phase==='wait'||kind==='random'?'full':'busy'});setTimeout(()=>c.close(),500);return}
    slot=[1,2,3,4,5,6,7].find(i=>!links.has(i));links.set(slot,c)
    players.push({id:slot,name:uniqueName(m.name,slot)});sync();c.pingAt=Date.now();packet(c,{type:'ping'});return
   }
   if(links.get(slot)!==c)return
   if(kind==='guest'&&!host&&slot===0&&m.type==='kicked'){
    home();$('code').value='';$('warning').textContent='방장이 회원님을 방에서 내보냈어요.';return
   }
   if(phase==='wait'){
    if(host){
     if(m.type==='name'){players.find(x=>x.id===slot).name=uniqueName(m.name,slot);sync()}
     if(m.type==='pong')c.lag=Math.min(600,(Date.now()-c.pingAt)/2)
     return
    }
    if(m.type==='ping')return packet(c,{type:'pong'})
    if(m.type==='busy')return failed('지금 경기 중이에요. 경기가 끝나면 같은 코드로 참여해 주세요.')
    if(m.type==='full'){if(kind==='random')return retry(true);return failed('이미 8명이 모두 모였어요.')}
    if(!validList(m.list)||!m.list.some(x=>x.id===m.id))return
    players=m.list.map(x=>({id:x.id,name:cleanName(x.name)}));me=m.id
    if(m.type==='seats'){
     clearTimeout(watchdog);due=m.left?Date.now()+Math.min(30000,m.left):0
     if(document.activeElement!==$('nick'))$('nick').value=players.find(p=>p.id===me).name
     paintSeats()
    }
    if(m.type==='start'&&Number.isInteger(m.n)&&m.delay>=2000&&m.delay<=3000){clearInterval(countTimer);start(m.n,Date.now()+m.delay)}
    return
   }
   if(!['play','finished','count'].includes(phase))return
   if(kind==='guest'&&m.type==='roundEnd'&&m.n===seed&&typeof m.summary==='string'){
    return returnToRoom(m.summary.slice(0,600))
   }
   if(kind!=='random'&&m.n!==seed)return
   if(kind==='guest'&&!host&&slot===0&&m.type==='removed')return removeFromRound(m.id)
   const from=host?slot:m.id
   if(from===me||!['move','drag','done','left'].includes(m.type)||(host&&m.type==='left'))return
   if(applyEvent(from,m.type,m.r)&&host)broadcast({type:m.type,id:from,r:m.r,n:seed},slot)
  })
 }
}
function publish(type,r){
 const event={type,id:me,r,n:seed}
 if(host)broadcast(event);else packet(links.get(0),event)
 const p=players.find(p=>p.id===me)
 if(p){p.score=score;if(type==='done'){p.done=true;p.finishMs=r};if(type==='move')updateRank()}
}
let lastDrag=''
function previewDrag(r){
 const key=r?r.join(','):''
 if(key!==lastDrag){lastDrag=key;publish('drag',r)}
}
function validRect(r){return Array.isArray(r)&&r.length===4&&r.every(Number.isInteger)&&r[0]>=0&&r[1]>=0&&r[2]<17&&r[3]<10&&r[0]<=r[2]&&r[1]<=r[3]}
function applyEvent(id,type,r){
 const p=players.find(v=>v.id===id)
 if(!p||p.done)return false
 if(type==='move'||type==='drag'){
  if(!(type==='drag'&&r===null)&&!validRect(r))return false
  if(type==='move'){
   const {sum,ids}=inspect(p.grid,r)
   if(sum!==10)return false
   ids.forEach(i=>p.grid[i]=0);p.score+=ids.length;p.flash=ids;p.drag=null
   clearTimeout(p.fade);p.fade=setTimeout(()=>{p.flash=null;mini(p)},560)
  }else p.drag=r
 }else{
  p.done=true;p.left=type==='left';p.drag=null
  p.finishMs=!p.left&&Number.isInteger(r)&&r>=0&&r<=120000&&!find(p.grid)?r:null
  queueMicrotask(checkEnd)
 }
 mini(p);if(type!=='drag')updateRank()
 return true
}
function watchPlayers(){
 lastDrag='';$('watch').replaceChildren()
 for(const p of players){
  p.score=0;p.finishMs=null;p.grid=cells.slice();p.done=p.left=false
  if(p.id===me)continue
  const box=document.createElement('article'),head=document.createElement('div')
  p.canvas=document.createElement('canvas');p.canvas.width=340;p.canvas.height=200
  p.title=document.createElement('span');p.title.textContent=p.name
  p.points=document.createElement('b');head.append(p.title,p.points);box.append(head,p.canvas);addKickControl(box,p);$('watch').append(box);mini(p)
 }
 $('watch').className=players.length<=3?'few':'many'
 updateRank()
}
function mini(p){
 if(!p.canvas)return
 const g=p.canvas.getContext('2d');g.imageSmoothingEnabled=false;g.clearRect(0,0,340,200)
 g.font='bold 13px Arial';g.textAlign='center';g.textBaseline='middle'
 p.grid.forEach((v,i)=>{
  const x=i%17*20,y=Math.floor(i/17)*20
  if(v){g.drawImage(fruit,x,y,20,20);g.fillStyle=digit;g.fillText(v,x+10,y+12)}
  else if(p.flash?.includes(i)){g.fillStyle='#f6ad22';g.fillRect(x+2,y+8,16,4);g.fillRect(x+8,y+2,4,16)}
 })
 if(p.drag){
  const [x,y,a,b]=p.drag
  g.fillStyle='#9deaad70';g.strokeStyle='#164930';g.lineWidth=3
  g.fillRect(x*20,y*20,(a-x+1)*20,(b-y+1)*20);g.strokeRect(x*20+1.5,y*20+1.5,(a-x+1)*20-3,(b-y+1)*20-3)
 }
 p.points.textContent=p.left?'나감':p.score+'점'+(p.finishMs!=null?' · 다 땄어요!':'')
 p.canvas.parentElement.classList.toggle('gone',!!p.left)
}
function compareRank(a,b){
 return b.score-a.score||(a.finishMs??Infinity)-(b.finishMs??Infinity)||0
}
function running(){return players.filter(x=>!x.left).sort((a,b)=>compareRank(a,b)||a.id-b.id)}
function place(p){return 1+running().filter(x=>compareRank(x,p)<0).length}
function updateRank(){
 const mine=players.find(x=>x.id===me),all=running()
 $('other').textContent=place(mine)+'위 / '+all.length+'명'
 if(phase==='finished'&&!leaving){
  const left=all.filter(p=>!p.done).length
  $('info').textContent=Date.now()>=endAt?'점수 집계 중':left?left+'명 수확 중 · 기다리는 중':'모두 완료 · 2분이 되면 결과를 공개해요'
 }
}
function rankTitle(){
 const mine=players.find(x=>x.id===me)
 return (running().filter(x=>compareRank(x,mine)===0).length>1?'공동 ':'')+place(mine)+'위!'
}
function ranking(viewer=me){
 return running().map(x=>place(x)+'위  '+x.name+(x.id===viewer?' (나)':'')+'  '+x.score+'점'+(x.finishMs!=null?' · '+(x.finishMs/1000).toFixed(3)+'초':'')).join('\n')
}
function copyPrevious(){
 copyText('🍎 사과 수확단 · 친구 대전\n'+$('previousScores').textContent+'\n'+location.href.split('#')[0],'previousText','previousNotice')
}
function returnToRoom(summary){
 stopHarvest();clearInterval(loop);clearTimeout(grace);drag=tip=null;leaving=false
 for(const p of players)clearTimeout(p.fade)
 if(host){
  for(const [id,c] of links)packet(c,{type:'roundEnd',n:seed,summary:ranking(id)})
  for(const [id,c] of links)if(!c.open)links.delete(id)
 }
 players=roster().filter(p=>!host||p.id===0||links.has(p.id))
 phase='wait';view('wait');tone([523,660,784,1046])
 $('previousScores').textContent=summary
 showReview($('previous'))
 $('previousNotice').textContent=$('copied').textContent=''
 $('previousText').hidden=$('url').hidden=true
 $('previous').hidden=false;$('previous').open=true
 $('launch').textContent='다시 시작'
 $('invite').hidden=false;$('number').textContent=room
 $('waitTitle').textContent='친구 대전'
 if(host)sync();else paintSeats()
 window.scrollTo(0,0)
}
function checkEnd(){
 if(phase!=='finished'||Date.now()<endAt)return
 clearInterval(loop)
 $('time').textContent='00:00';$('bar').style.width='0%'
 $('info').textContent='점수 집계 중'
 if(kind==='guest'){
  clearTimeout(grace)
  grace=setTimeout(()=>{if(phase==='finished')result('방장 응답 없음')},15000)
  return
 }
 if(players.every(p=>p.done))return result()
 clearTimeout(grace)
 grace=setTimeout(()=>{if(phase==='finished')result('일부 참가자 응답 없음')},5000)
}
try{setShade(localStorage.getItem('appleShade')||'#ee5844')}catch{setShade('#ee5844')}
try{saturate(localStorage.getItem('appleColor')??100)}catch{saturate(100)}
landscape()
if(/^#room=\d{6}$/.test(location.hash)){
 $('code').value=location.hash.slice(6);$('warning').textContent='초대 코드가 입력됐어요. 참여를 눌러 주세요.';$('best').textContent='나의 최고 기록  '+best()+'점'
}else home()


