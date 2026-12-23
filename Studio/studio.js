import {textLayer,weather,loadType} from './layers.js'
const $=id=>document.getElementById(id), form=$('settings'),field=n=>form.elements.namedItem(n),c=$('bg'),ctx=c.getContext('2d',{willReadFrequently:true,alpha:false}),video=$('movie')
let photo,original,midi,loading=0
const notice=t=>$('status').textContent=t
const data=file=>new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})
async function loadArt(file){
 original=await data(file)
 photo=new Image();photo.src=original;await photo.decode()
 field('scene').value='Imported artwork'
}
for(const id of ['art','midi'])$(id).onchange=async()=>{
 const file=$(id).files[0];loading++
 try{
 if(id==='art'){photo=original=null;if(file)await loadArt(file);else field('scene').value='Winter sky'}
 else {midi=file?await data(file):null;field('title').value=file?file.name.replace(/\.midi?$/i,''):'Carol of the Bells'}
 draw()
 }catch{notice('Cannot read this file. Try another.')}finally{loading--}
}
function settings(){
 const o={}
 for(const el of form.elements)if(el.name)o[el.name]=el.type==='checkbox'?el.checked:['number','range'].includes(el.type)?el.valueAsNumber:el.value
 o.range={startSeconds:o.start,endSeconds:o.start+o.lengthSec}
 o.background=o.scene!=='Base look'
 return o
}
let backgroundData
function draw(){
 const j=settings(),g=ctx;g.reset()
 video.pause();video.hidden=true;c.hidden=false;$('download').hidden=true
 $('caption').textContent=j.background?'Artwork · 9:16':'Using base look · render to view'
 let seed=743
 const rand=()=>((seed=seed*16807%2147483647)/2147483647)
 g.fillStyle='#070c14';g.fillRect(0,0,1080,1920)
 if(!j.background){backgroundData=null;return sample(j)}
 g.save()
 if(j.scene==='Imported artwork')g.filter='blur('+j.blur+'px) saturate('+j.saturation+'%)'
 if(j.scene==='Imported artwork'&&photo){
 const s=Math.max(1080/photo.width,1920/photo.height)*j.zoom/100,w=s*photo.width,h=s*photo.height
 g.drawImage(photo,(1080-w)*j.x/100,(1920-h)*j.y/100,w,h)
 }else{
 g.translate(1080*j.x/100,1920*j.y/100);g.scale(j.zoom/100,j.zoom/100);g.translate(-1080*j.x/100,-1920*j.y/100)
 const sky=g.createLinearGradient(0,0,0,1550)
 ;['#061027','#163560','#5599b3','#edbf96','#102039'].forEach((color,i)=>sky.addColorStop(i/4,color))
 g.fillStyle=sky;g.fillRect(0,0,1080,1920)
 const halo=g.createRadialGradient(765,405,78,765,405,380);halo.addColorStop(0,'#ffebcd99');halo.addColorStop(1,'#ffebcd00')
 g.fillStyle=halo;g.fillRect(0,0,1080,1000)
 g.fillStyle='#fff1d7';g.beginPath();g.arc(765,405,83,0,Math.PI*2);g.fill()
 for(let k=0;k<4;k++){
 g.fillStyle=['#486483','#284463','#142b47','#08162b'][k]
 for(let x=-50;x<1150;x+=14){
 const y=920+152*k+95*Math.sin(x/180+k*4)+rand()*58
 g.fillRect(x,y,16,1920-y)
 const h=(50+rand()*140)*(1+k*.3)
 for(let n=0;n<5;n++){
 g.beginPath();g.moveTo(x,y-h+n*h*.16);g.lineTo(x-h*(.06+n*.032),y-h*.53+n*h*.16);g.lineTo(x+h*(.06+n*.032),y-h*.53+n*h*.16);g.fill()
 }
 }
 }
 }
 g.restore();g.fillStyle='rgba(0,0,0,'+j.dim/100+')';g.fillRect(0,0,1080,1920)
 backgroundData=c.toDataURL('image/jpeg',.96)
 sample(j)
}
function sample(j){
 weather(ctx,j,0);textLayer(ctx,j,0)
 $('caption').textContent='Opening layout · 9:16'
}
loadType().then(draw);form.oninput=draw;$('back').onclick=draw;draw()
async function api(path,payload={}){
 const r=await fetch('/studio-api/'+path,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(payload)})
 const obj=await r.json();if(!r.ok)throw Error(obj);return obj
}
function show(id){
 const src='/Studio/Library/'+id+'/preview.mp4'
 c.hidden=true;video.hidden=false;video.src=src;$('caption').textContent='Rendered take · 9:16'
 $('download').href=src;$('download').hidden=false
}
async function list(){
 const ids=await api('list');$('takes').replaceChildren()
 for(const id of ids){
 const path='/Studio/Library/'+id+'/'
 const job=await fetch(path+'job.json').then(r=>r.json()).catch(()=>null);if(!job)continue
 const b=document.createElement('button')
 b.textContent=job.title+' · '+job.look+' · '+new Date(Number(id.split('-')[1])).toLocaleString()
 b.onclick=async()=>{
 loading++
 try{
 form.reset();field("falling").checked=false;original=photo=null;if(!job.captionStyle){field("captions").checked=false;field("sleeves").checked=false;field("weather").value="None"}
 midi=await data(await (await fetch(path+'source.mid')).blob())
 if(job.scene==='Imported artwork')await loadArt(await (await fetch(path+'artwork')).blob())
 for(const [key,value] of Object.entries(job)){const el=field(key);if(el){if(el.type==='checkbox')el.checked=value;else el.value=value}}
 draw();notice('Loaded '+id+' · MIDI restored from take')
 if((await fetch(path+'ready.txt')).headers.get('content-type')?.includes('text/plain'))show(id)
 }catch(e){notice(e.message)}finally{loading--}
 }
 $('takes').append(b)
 }
}
async function save(action){
 if(!form.reportValidity()||loading)return
 const job=settings()
 if(job.scene==='Imported artwork'&&!photo)return notice('Choose an image to import first.')
 draw();loading++;form.inert=true;$('takes').inert=true
 notice(action==='save'?'Saving…':'Rendering locally. Keep Studio open…')
 try{
 const {id}=await api(action,{job,midi,image:backgroundData,original:job.scene==='Imported artwork'?original:null})
 if(action==='render')show(id)
 notice('Saved in Studio/Library/'+id)
 }catch(e){notice(e.message)}finally{loading--;form.inert=false;$('takes').inert=false;await list()}
}
form.onsubmit=e=>{e.preventDefault();save('render')}
$('save').onclick=()=>save('save')
list().catch(e=>notice(e.message))
