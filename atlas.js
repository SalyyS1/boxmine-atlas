'use strict';
const $=id=>document.getElementById(id),stage=$('stage'),plane=$('plane'),img=$('picture');
const tones=[['#acedae','#375d60','#10232c'],['#8bdff9','#235d75','#0a1e34'],['#ffab82','#733d39','#231929'],['#e3b8ff','#544568','#201b36']];
const titles=['Toàn cảnh','Cận cảnh','Mặt bằng','Từ Bắc','Từ Đông','Từ Nam','Từ Tây','Mặt dưới'];
const labels=['NPC','Zone','Holo','Khác','Tất cả'];
const translate={
wood_1:'Gỗ',stone_2:'Đá',coal_3:'Than',iron_4:'Sắt',diamond_5:'Kim cương',emerald_6:'Ngọc lục bảo',copper_7:'Đồng',gold_8:'Vàng',
lapis_1:'Lưu Ly Tây',lapis_2:'Lưu Ly Đông',Lapis_Shop1:'Lưu Ly Đông',Lapis_Shop2:'Lưu Ly Tây',book_shop:'Tiệm sách',
CuaHang_Shard:'Cửa hàng Shard',DichChuyen_Nhanh:'Dịch chuyển nhanh',CuaHang_Mau:'Cửa hàng máu',
Robot_Shop:'Cửa hàng robot',Robot_Gear:'Trang bị robot',Robot_Upgrades:'Nâng cấp robot',
koth_pvp:'Đấu trường KOTH',bm_beacon_beacon:'Beacon',nekronos_arena:'Đấu trường Nekronos',
overworld:'Khởi Nguyên',nether:'Địa Ngục',theend:'The End',darkwater:'Huyền Thủy',
deepslate:'Đá phiến sâu',prismarine:'Hải thạch',fossil:'Hóa thạch',decay:'San hô mục',glint:'Lam quang',abyssal:'Lam quang',ice:'Băng nén',
netherrack:'Đá địa ngục',tuff:'Đá tro',quartz:'Thạch anh',nethergold:'Vàng địa ngục',glowstone:'Đá phát sáng',magma:'Dung nham',netherite:'Netherite',
endstone:'Đá End',purpur:'Purpur',amethyst:'Thạch anh tím',shulker:'Shulker',voidstone:'Đá hư không',blacknova:'Blacknova',obsidian:'Hắc diện thạch',
W2_Hunting:'Săn bắn',W3_Hunting:'Săn bắn',W2_Prestige:'Chuyển sinh',well:'Giếng Huyền Thủy',spawn:'Điểm xuất hiện'};
function title(a){
 let id=a.id.replace(/^bm_mine_(mine\d_\d_)?/,'').replace(/^TheEnd_/,'').replace(/_Trade$/,'');
 return translate[id]||translate[id.toLowerCase()]||id.replaceAll('_',' ')
}
const btn=(parent,text,fn,cls='')=>{let b=document.createElement('button');b.textContent=text;b.onclick=fn;b.className=cls;parent.append(b);return b};
const node=(p,tag,value,cls='')=>{let e=document.createElement(tag);e.className=cls;e.textContent=value;p.append(e);return e};
const fold=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replaceAll('đ','d').replaceAll('_',' ');
let wi=0,vi=0,filter=0,active=-1,visible=true,zoom=1,dx=0,dy=0,width=1,height=1,rows=[],timer;
let w=worlds[0];
const short=p=>p.map(n=>Number(n.toFixed(3))).join('  ');
function notify(text){clearTimeout(timer);$('toast').textContent=text;timer=setTimeout(()=>$('toast').textContent='',2200)}
async function copy(value){
 try{await navigator.clipboard.writeText(value);notify('Đã sao chép')}catch{window.prompt('Sao chép nội dung',value)}
}
function updateHash(){
 let params=new URLSearchParams({world:w.world,view:vi,tab:filter})
 if(active>=0)params.set('pin',active)
 history.replaceState(null,'','#'+params)
}
function project(p){
 let [o,a,...d]=w.projections[vi]
 return a.map((v,i)=>v+d.reduce((s,t,j)=>s+t[i]*(p[j]-o[j]),0))
}
function center(p){
 return project(p.end?p.p.map((n,k)=>(n+p.end[k]+1)/2):p.p)
}
function spreadPins(){
 const dots=Array.from($('dots').querySelectorAll('button'))
 if(active>=0||!dots.length||dots.length>45)return
 $('dots').querySelectorAll('i').forEach(e=>e.remove())
 let points=dots.map(b=>{let x=parseFloat(b.style.left)*width/100,y=parseFloat(b.style.top)*height/100;return {x,y,u:x,v:y,b}})
 let gap=window.innerWidth<=800?22:26
 for(let k=0;k<12;k++)for(let i=0;i<points.length;i++)for(let j=i+1;j<points.length;j++){
  let a=points[i],b=points[j],x=b.u-a.u,y=b.v-a.v
  if(!x&&!y)x=.01
  let dist=Math.hypot(x,y);if(dist>=gap)continue
  let f=(gap-dist)*.51/dist;a.u-=x*f;a.v-=y*f;b.u+=x*f;b.v+=y*f
 }
 for(let {x,y,u,v,b} of points){
  let dx=u-x,dy=v-y,d=Math.hypot(dx,dy)
  b.style.marginLeft=dx+'px';b.style.marginTop=dy+'px'
  if(d>gap*.46){
   let line=node($('dots'),'i','')
   Object.assign(line.style,{left:x+'px',top:y+'px',width:d+'px',transform:'rotate('+Math.atan2(dy,dx)+'rad)'})
  }
 }
}
function position(){
 let previous=width,sw=stage.clientWidth,sh=stage.clientHeight,base=Math.min(sw,sh*1.5)
 width=base*zoom;height=width/1.5
 let maxX=width*.52,maxY=height*.52
 dx=Math.max(-maxX,Math.min(maxX,dx));dy=Math.max(-maxY,Math.min(maxY,dy))
 Object.assign(plane.style,{width:width+'px',height:height+'px',left:(sw-width)/2+dx+'px',top:(sh-height)/2+dy+'px'})
 if(previous!==width)spreadPins()
}
function scale(f,x=0,y=0){
 let z=Math.min(12,Math.max(.7,zoom*f));dx=x+(dx-x)*z/zoom;dy=y+(dy-y)*z/zoom;zoom=z;position()
}
function reset(){
 zoom=stage.clientWidth<=550&&wi!==1&&vi===0?1.25:1;dx=dy=0
 if(active>=0){
  zoom=wi===1?3.2:2.35;position()
  let [x,y]=center(w.pins[active]);dx=(.5-x)*width;dy=(.5-y)*height
 }
 position()
}
function bounds(a){
 let points=[]
 for(let i=0;i<8;i++)points.push(project(a.p.map((x,j)=>i&(1<<j)?a.end[j]+1:x)).map((x,j)=>x*(j?1000:1500)).join(','))
 for(let face of [[0,1,5,4],[2,3,7,6],[0,2,3,1],[4,6,7,5],[1,3,7,5],[0,2,6,4]]){
  let s=document.createElementNS('http://www.w3.org/2000/svg','polygon')
  s.setAttribute('points',face.map(i=>points[i]).join(' '));s.setAttribute('vector-effect','non-scaling-stroke');$('bounds').append(s)
 }
}
function drawPins(){
 $('dots').replaceChildren();$('bounds').replaceChildren();$('toggle').setAttribute('aria-pressed',visible)
 if(!visible)return
 rows.forEach((k,n)=>{
  if(active>=0&&k!==active)return
  let a=w.pins[k],[x,y]=center(a)
  if(active<0&&(x<0||x>1||y<0||y>1))return
  let d=btn($('dots'),n+1,()=>select(k),'dot'+(k===active?' selected':''))
  d.style.left=x*100+'%';d.style.top=y*100+'%';d.setAttribute('aria-label',title(a))
  if(k===active&&a.end)bounds(a)
 })
 spreadPins()
}
function listing(){
 let q=fold($('query').value.trim()),list=$('list');list.replaceChildren()
 rows=w.pins.map((a,k)=>k).filter(k=>{
  let a=w.pins[k];return q?fold([a.kind,a.id,title(a),...a.p,...(a.end||[])].join(' ')).includes(q):filter===4||filter===3&&!labels.slice(0,3).includes(a.kind)||a.kind===labels[filter]
 })
 Array.from($('filters').children).forEach((e,i)=>e.classList.toggle('active',!q&&filter===i))
 $('count').textContent=rows.length+' mốc'
 if(!rows.length)node(list,'p','Không tìm thấy vị trí trong thế giới này.')
 rows.forEach((k,n)=>{
  let a=w.pins[k],b=btn(list,'',()=>select(k))
  node(b,'span',String(n+1).padStart(2,'0'),'number')
  let info=node(b,'span','')
  node(info,'b',title(a));node(info,'code',a.kind+'  ·  '+short(a.p)+(a.end?' → '+short(a.end):''))
  b.title=a.id
 })
 drawPins()
}
function select(k){
 if(k<0||!w.pins[k])return
 if(document.body.classList.contains('big'))document.body.classList.remove('big')
 active=k;visible=true
 let a=w.pins[k],panel=$('detail');panel.replaceChildren();panel.hidden=false;$('menu').hidden=$('list').hidden=true
 btn(panel,'← Danh sách',back)
 if(['NPC','Zone'].includes(a.kind)){
  let wrap=node(panel,'div','','photo'),pic=node(wrap,'img','');pic.src='art/'+wi+'-p'+k+'.webp?v=stalls';pic.alt='Khu vực '+title(a)
 }
 node(panel,'small',a.kind+' · '+w.name);node(panel,'h2',title(a));node(panel,'code',a.id)
 if(['NPC','Zone'].includes(a.kind))node(panel,'p','Chấm vàng đánh dấu tâm vị trí. Ảnh cận đã cắt lớp phía trên.')
 for(let [i,v] of [a.p,a.end].entries()){
  if(!v)continue
  let box=node(panel,'div','','coords');node(box,'small',a.end?(i?'Góc lớn nhất':'Góc nhỏ nhất'):'Tọa độ')
  node(box,'code',v.map((x,j)=>'XYZ'[j]+'   '+x).join('\n'))
  btn(panel,'Sao chép X Y Z',()=>copy(v.join(' ')),'copy')
 }
 if(['CuaHang_Mau','DichChuyen_Nhanh','CuaHang_Shard'].includes(a.id)){
  const link=node(panel,'a','Xem dãy lều 360°','tour');link.href='360/#market';link.style.cssText='display:inline-block;margin-top:12px'
 }
 panel.scrollTop=0
 changeView(2)
}
function back(){
 active=-1;$('detail').hidden=true;$('list').hidden=$('menu').hidden=false;changeView(vi)
}
function changeView(j){
 vi=j;img.src='art/'+wi+'-'+j+'.webp?v=stalls';img.alt=w.name+' · '+titles[j]
 $('caption').textContent=titles[j]+(active>=0?' · '+w.pins[active].id:vi===2?' · Bắc ở trên':' · Kéo để di chuyển')
 Array.from($('views').children).forEach((e,i)=>e.classList.toggle('active',j===i))
 reset();drawPins();updateHash()
}
function openWorld(i,start=0,tab=0,k=-1){
 wi=i;w=worlds[i];active=-1;filter=tab;visible=true
 tones[i].forEach((v,n)=>document.documentElement.style.setProperty(['--c','--atmo','--base'][n],v))
 $('world').textContent='0'+(i+1)+' / '+w.world;document.querySelector('h1').textContent=w.name
 $('stats').textContent=w.pins.filter(a=>a.kind==='NPC').length+' NPC   ·   '+w.pins.filter(a=>a.kind==='Zone').length+' zone   ·   '+w.count.toLocaleString('vi')+' block'
 Array.from($('worlds').children).forEach((e,n)=>e.classList.toggle('active',n===i))
 $('views').replaceChildren()
 titles.forEach((t,n)=>{
  let b=btn($('views'),'',()=>changeView(n)),pic=node(b,'img','')
  pic.src='art/'+wi+'-'+n+'.webp?v=stalls';pic.alt='';node(b,'span',t)
 })
 $('query').value='';$('detail').hidden=true;$('menu').hidden=$('list').hidden=false
 listing();$('list').scrollTop=0;$('views').scrollLeft=0
 if(k>=0&&w.pins[k]){if(!rows.includes(k)){filter=4;listing()}select(k)}
 changeView(start)
}
worlds.forEach((a,i)=>btn($('worlds'),a.name,()=>openWorld(i)).style.setProperty('--tone',tones[i][0]))
labels.forEach((s,i)=>btn($('filters'),s,()=>{filter=i;$('query').value='';visible=true;listing();$('list').scrollTop=0;updateHash()}))
$('query').oninput=()=>{visible=true;listing()}
$('toggle').onclick=()=>{visible=!visible;drawPins()}
$('share').onclick=()=>copy(location.href)
$('plus').onclick=()=>scale(1.4);$('minus').onclick=()=>scale(1/1.4);$('reset').onclick=reset
$('wide').onclick=()=>{document.body.classList.toggle('big');reset()}
window.onkeydown=e=>{if(e.key==='Escape'){if(document.body.classList.contains('big'))$('wide').click();else if(active>=0)back()}}
stage.addEventListener('wheel',e=>{e.preventDefault();let r=stage.getBoundingClientRect();scale(Math.exp(-e.deltaY*.0018),e.clientX-r.left-r.width/2,e.clientY-r.top-r.height/2)},{passive:false})
let holds=new Map()
function distance(){let [a,b]=holds.values();return Math.hypot(a[0]-b[0],a[1]-b[1])}
stage.onpointerdown=e=>{
 if(e.target.closest('button'))return
 stage.setPointerCapture(e.pointerId);holds.set(e.pointerId,[e.clientX,e.clientY])
}
stage.onpointermove=e=>{
 if(!holds.has(e.pointerId))return
 let [x,y]=holds.get(e.pointerId),d=holds.size===2?distance():0
 holds.set(e.pointerId,[e.clientX,e.clientY])
 if(d>0)scale(distance()/d)
 else{dx+=e.clientX-x;dy+=e.clientY-y;position()}
}
stage.onpointerup=stage.onpointercancel=stage.onlostpointercapture=e=>holds.delete(e.pointerId)
new ResizeObserver(reset).observe(stage)
function init(){
 const q=new URLSearchParams(location.hash.slice(1)),i=Math.max(0,worlds.findIndex(a=>a.world===q.get('world')))
 openWorld(i,titles[+q.get('view')]?+q.get('view'):0,labels[+q.get('tab')]?+q.get('tab'):0,q.has('pin')?Number(q.get('pin')):-1)
}
window.onhashchange=init;init()
