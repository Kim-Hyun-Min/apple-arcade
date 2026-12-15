// Each candidate is the tight bounding box of the nonempty cells in a sum-10 rectangle.
function moves(a){
 const out=[],sums=new Uint16Array(17)
 for(let top=0;top<10;top++){
  sums.fill(0)
  for(let bottom=top;bottom<10;bottom++){
   let left=0,sum=0
   for(let x=0;x<17;x++){
    sums[x]+=a[bottom*17+x];sum+=sums[x]
    if(!sums[x])continue
    while(left<=x&&(sum>10||!sums[left]))sum-=sums[left++]
    if(sum!==10)continue
    let first=false,last=false
    for(let i=left;i<=x;i++){first ||= a[top*17+i];last ||= a[bottom*17+i]}
    if(!first||!last)continue
    const ids=[]
    for(let y=top;y<=bottom;y++)for(let i=left;i<=x;i++)if(a[y*17+i])ids.push(y*17+i)
    out.push({r:[left,top,x,bottom],ids})
   }
  }
 }
 return out
}
function removeCells(grid,m){for(const i of m.ids)grid[i]=0}
function solve(grid,budget){
 const limit=performance.now()+budget
 let best=[],high=-1
 function rollout(node){
  const a=node.grid.slice(),path=node.path.slice()
  let opts=node.opts,score=node.score
  while(opts.length){
   // Bias toward freeing crowded areas while exploring alternate removal orders.
   let winner,value=-Infinity
   for(const m of opts){
    const v=Math.random()*5+m.ids.length*.4
    if(v>value){value=v;winner=m}
   }
   removeCells(a,winner);path.push(winner.r);score+=winner.ids.length;opts=moves(a)
  }
  if(score>high){high=score;best=path}
 }
 const root={grid,opts:moves(grid),path:[],score:0}
 if(!root.opts.length)return []
 rollout(root)
 let beam=[root]
 while(beam.length&&performance.now()<limit){
  const next=[],seen=new Set()
  for(const node of beam){
   for(const m of node.opts){
    const a=node.grid.slice();removeCells(a,m)
    const key=String.fromCharCode(...a)
    if(seen.has(key))continue
    seen.add(key)
    const opts=moves(a),score=node.score+m.ids.length
    next.push({grid:a,opts,score,path:node.path.concat([m.r]),value:score+.65*opts.length+Math.random()*3})
   }
  }
  next.sort((a,b)=>b.value-a.value)
  beam=next.slice(0,10)
  for(const node of beam){if(performance.now()>=limit)break;rollout(node)}
 }
 return best
}
onmessage=e=>postMessage(solve(Uint8Array.from(e.data.grid),e.data.ms))
