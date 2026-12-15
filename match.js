let peer,channel,watchdog,grace,remoteDone=false,room='',generation=0
const prefix='khm-apple-arcade-v1-'
function shutdown(flush=false){
 generation++;clearTimeout(watchdog);clearTimeout(grace)
 const old=peer;peer=channel=null;if(old){if(flush)setTimeout(()=>old.destroy(),1200);else old.destroy()}
}
function send(data){if(channel?.open)channel.send(data)}
function failed(text){
 if(phase==='result'||phase==='home')return
 if(phase!=='wait'){result('연결이 끊겼어요');return}
 shutdown();$('status').textContent=text;$('invite').hidden=true;$('waitTitle').textContent='연결 안내'
}
function join(){let code=$('code').value.trim();if(!/^\d{6}$/.test(code)){$('warning').textContent='방 코드 여섯 자리를 입력해 주세요.';return}connect('guest',code)}
function copyRoom(){copyText(location.href.split('#')[0]+'#room='+room,'url','copied')}
function connect(type,code=''){
 shutdown();phase='wait';kind=type;remoteDone=false;room=code||String(100000+randomSeed()%900000)
 view('wait');window.scrollTo(0,0);$('invite').hidden=$('url').hidden=true;$('copied').textContent=''
 $('waitTitle').textContent=type==='random'?'랜덤 매치':type==='guest'?'방 참여':'친구 초대'
 $('status').textContent='연결 중…'
 if(!window.Peer)return failed('대전 모듈을 불러오지 못했어요. 새로고침해 주세요.')
 const id=prefix+(type==='random'?'queue':room)
 function openPeer(host){
  shutdown();const token=generation
  const p=peer=new Peer(host?id:undefined,{debug:0})
  watchdog=setTimeout(()=>failed('연결 시간이 초과됐어요. 다시 시도해 주세요.'),15000)
  p.on('error',e=>{
   if(token!==generation)return
   if(e.type==='unavailable-id'&&host){if(type==='random')return openPeer(false);return connect('host')}
   if(e.type==='peer-unavailable'&&type==='random'&&phase==='wait'){shutdown();watchdog=setTimeout(()=>openPeer(true),400+randomSeed()%1500);return}
   failed(e.type==='peer-unavailable'?'열린 방이 없어요. 방 코드를 확인해 주세요.':'대전 연결에 실패했어요. 네트워크를 확인해 주세요.')
  })
  p.on('disconnected',()=>{if(token===generation&&!channel?.open)failed('서버 연결이 끊겼어요. 다시 시도해 주세요.')})
  p.on('open',()=>{
   if(token!==generation)return
   if(host){
    clearTimeout(watchdog)
    $('status').textContent=type==='random'?'다른 플레이어를 기다리고 있어요.':'친구가 참여하면 바로 시작해요.'
    if(type==='host'){$('invite').hidden=false;$('number').textContent=room}
   }else bind(p.connect(id,{reliable:true}))
  })
  p.on('connection',c=>{if(!host||channel||token!==generation){c.close();return}bind(c)})
  function bind(c){
   channel=c;clearTimeout(watchdog);$('status').textContent='상대와 연결 중…'
   watchdog=setTimeout(()=>failed('상대와 연결할 수 없어요. 방을 다시 만들어 주세요.'),16000)
   c.on('close',()=>{if(token===generation)failed('상대가 나갔어요.')})
   c.on('error',()=>{if(token===generation)failed('연결에 실패했어요.')})
   c.on('open',()=>{
    if(token!==generation)return
    if(host){p.disconnect();send({type:'hello',t:Date.now()})}
   })
   c.on('data',m=>{
    if(token!==generation||!m||typeof m!=='object')return
    if(phase==='wait'){
     if(m.type==='hello'&&!host)send({type:'ready',t:m.t})
     if(m.type==='ready'&&host&&Number.isFinite(m.t)){
      clearTimeout(watchdog);const n=randomSeed(),lag=Math.min(800,Math.max(0,(Date.now()-m.t)/2))
      send({type:'start',n,delay:3000-lag});start(n,Date.now()+3000)
     }
     if(m.type==='start'&&!host&&Number.isInteger(m.n)&&m.delay>=2000&&m.delay<=3000){clearTimeout(watchdog);start(m.n,Date.now()+m.delay)}
     return
    }
    if(m.type==='move'&&!remoteDone){
     const r=m.r
     if(!Array.isArray(r)||r.length!==4||!r.every(Number.isInteger)||r[0]<0||r[1]<0||r[2]>=17||r[3]>=10||r[0]>r[2]||r[1]>r[3])return
     let {sum,ids}=inspect(opCells,r)
     if(sum===10){ids.forEach(i=>opCells[i]=0);other+=ids.length;$('other').textContent=other}
    }
    if(m.type==='done'){remoteDone=true;if(phase==='finished')result()}
   })
  }
 }
 openPeer(type!=='guest')
}
landscape()
if(/^#room=\d{6}$/.test(location.hash)){
 $('code').value=location.hash.slice(6);$('warning').textContent='초대 코드가 입력됐어요. 참여를 눌러 주세요.';$('best').textContent='나의 최고 기록  '+best()+'점'
}else home()
