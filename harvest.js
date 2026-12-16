let autoHarvest=false,newbieGlasses=false,worker=null,autoTimer,workId=0
const AUTO_HARVEST_PAUSE_MS=680
const fruitPasswords=new Map([
 ['1d791b765844ea36113623c3238d5ceccc16dc042e28659aaae0b81fad2962c9','auto'],
 ['c69fefc925f0b0b921a58f4699bec6121d543c21a423887d954412101c910782','newbie']
])
function glasses(g){
 g.fillStyle='#19182b';g.fillRect(1,7,14,1)
 for(const x of [2,9]){
  g.fillRect(x,8,5,2);g.fillRect(x+1,10,3,1)
  g.fillStyle='#9dcfea';g.fillRect(x+1,8,1,1);g.fillStyle='#19182b'
 }
}
function beginnerBadge(g){
 g.beginPath()
 g.moveTo(5.8,4.2)
 g.quadraticCurveTo(5.8,3.72,6.27,3.96)
 g.lineTo(8,5.12)
 g.lineTo(9.73,3.96)
 g.quadraticCurveTo(10.2,3.72,10.2,4.2)
 g.lineTo(10.2,5.52)
 g.quadraticCurveTo(10.2,5.91,9.9,6.16)
 g.lineTo(8,7.5)
 g.lineTo(6.1,6.16)
 g.quadraticCurveTo(5.8,5.91,5.8,5.52)
 g.closePath()
 g.fillStyle='#f5cf59';g.fill()
 g.save();g.clip()
 g.fillStyle='#469756';g.fillRect(8,3.7,2.5,4)
 g.restore()
 g.strokeStyle='#573b28';g.lineWidth=.38;g.lineJoin='round';g.stroke()
}
function toggleFruit(){
 if(autoHarvest||newbieGlasses){
  autoHarvest=newbieGlasses=false;stopHarvest();updateFruit();tone([550,350]);return
 }
 $('unlock').hidden=!$('unlock').hidden;$('phrase').value='';$('unlockNote').textContent=''
 if(!$('unlock').hidden)$('phrase').focus({preventScroll:true})
}
async function unlockFruit(){
 const input=$('phrase'),bytes=new TextEncoder().encode(input.value.trim().normalize('NFC'))
 input.value=''
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('')
 if($('unlock').hidden||phase!=='home')return
 const mode=fruitPasswords.get(digest)
 if(!mode){
  $('unlockNote').textContent='암호가 맞지 않아요.';input.focus();return
 }
 autoHarvest=mode==='auto';newbieGlasses=mode==='newbie'
 $('unlock').hidden=true;updateFruit();tone([523,659,784])
}
function updateFruit(){
 $('mascot').setAttribute('aria-pressed',String(autoHarvest||newbieGlasses))
 $('autoNote').hidden=!autoHarvest
 $('newbieNote').hidden=!newbieGlasses
 $('best').textContent=bestLabel()+best()+'점'
 document.querySelectorAll('.fruit').forEach(c=>apple(c,true))
}
function stopHarvest(){
 workId++;clearTimeout(autoTimer);worker?.terminate();worker=null
}
function planHarvest(remaining=[]){
 if(!autoHarvest||phase!=='play')return
 const id=++workId
 const choose=path=>{
  if(id!==workId||phase!=='play'||!autoHarvest)return
  if(path.length===0){const r=find(cells);if(!r)return finishRound();path=[r]}
  const [r,...rest]=path
  if(inspect(cells,r).sum!==10)return planHarvest()
  const distance=Math.max(r[2]-r[0],r[3]-r[1],1)
  for(let step=0;step<=distance;step++){
   setTimeout(()=>{
    if(id!==workId||phase!=='play'||!autoHarvest)return
    tip=[r[0],r[1],r[0]+Math.round((r[2]-r[0])*step/distance),r[1]+Math.round((r[3]-r[1])*step/distance)]
    render();if(online())previewDrag(tip)
   },Math.round(210*step/distance))
  }
  $('info').textContent='자동 수확 · '+inspect(cells,r).ids.length+'개 선택'
  autoTimer=setTimeout(()=>{
   if(id!==workId||phase!=='play'||!autoHarvest)return
   tip=null;if(online())previewDrag(null)
   harvest(r)
   if(phase==='play')autoTimer=setTimeout(()=>planHarvest(rest),AUTO_HARVEST_PAUSE_MS)
  },320)
 }
 try{
  worker??=new Worker('solver.js?v=11')
  worker.onmessage=e=>{
   if(id!==workId)return
   clearTimeout(autoTimer)
   // Every move removes a sum of ten, but the number of apples differs.
   function value(path){
    const a=cells.slice();let n=0
    for(const r of path){let {sum,ids}=inspect(a,r);if(sum!==10)return -1;for(const i of ids)a[i]=0;n+=ids.length}
    return n
   }
   choose(value(e.data)>=value(remaining)?e.data:remaining)
  }
  const fallback=()=>{if(id===workId){clearTimeout(autoTimer);worker?.terminate();worker=null;choose(remaining)}}
  worker.onerror=fallback
  autoTimer=setTimeout(fallback,1200)
  worker.postMessage({grid:cells,ms:remaining.length?105:320})
 }catch{choose(remaining)}
}

