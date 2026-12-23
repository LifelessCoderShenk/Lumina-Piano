export async function loadType(){
 const face=new FontFace('StudioInter','url(/Studio/inter.woff2)',{weight:'100 900'})
 document.fonts.add(await face.load())
}
export function textLayer(g,j,t){
 if(!j.captions)return
 const hook=j.hook?.trim() && t<j.hookSeconds
 const line=hook?j.hook.trim():j.title.trim(), sub=j.subtitle.trim()
 const y=1920*Math.max(j.score?32:6,j.textY)/100
 g.save()
 g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
 const style=j.captionStyle
 function label(text,y,size,color){
  if(!text)return
  const font=()=>g.font=(style==='Classic'?'bold '+size+'px Georgia':'900 '+size+'px StudioInter, sans-serif')
  font();size=Math.min(size,size*900/Math.max(1,g.measureText(text).width));font()
  const w=g.measureText(text).width
  if(style==='Box'){
   g.fillStyle='rgba(8,13,26,.88)';g.beginPath();g.roundRect(516-w/2,y-size*.67,w+48,size*1.39,14);g.fill()
  }
  g.shadowColor='#050818';g.shadowBlur=14;g.shadowOffsetY=5
  g.strokeStyle='#090e1b';g.lineWidth=Math.max(4,size*.109)
  if(style!=='Box')g.strokeText(text,540,y)
  g.fillStyle=color;g.fillText(text,540,y)
  g.shadowBlur=0;g.shadowOffsetY=0
 }
 label(line,y,j.fontSize,j.titleColor)
 if(!j.guide||!hook)label(sub,y+j.fontSize*.89+7,Math.min(42,j.fontSize*.49),j.accent)
 if(j.guide&&!hook){
  const bar=Math.floor((t-2)*156/180)
  const left=bar>=4
  const notes=left?['G   B♭   D','G   B♭   E♭','G   C   E♭','G   B♭   D'][Math.min(3,bar-4)]:'B♭   A   B♭   G'
  const cy=y+j.fontSize*.89+97
  g.shadowColor='#061030';g.shadowBlur=9;g.shadowOffsetY=2
  g.font='500 40px StudioInter, sans-serif';g.fillStyle='#fff'
  g.fillText(left?'Left hand':'Right hand',540,cy-10)
  g.font='600 57px StudioInter, sans-serif'
  g.fillText(notes,540,cy+55)
 }
 g.restore()
}
const noise=i=>{const x=Math.sin(i*143.32+17.16)*19283;return x-Math.floor(x)}
export function weather(g,j,t,limit=1360){
 if(!j.weather||j.weather==='None')return
 g.save()
 for(let i=0;i<j.snow;i++){
  const d=noise(i+12),r=1.6+d*d*5
  const y=((noise(i)*1600+t*(45+95*d)*(j.weather==='Rain'?6:1))%1600)-60
  if(y>limit)continue
  const x=noise(i+550)*1160-40+Math.sin(i+t*(.45+d))*(12+30*d)
  g.globalAlpha=(.27+.54*d)*Math.min(1,(limit-y)/160)
  g.fillStyle='#faffff';g.beginPath()
  if(j.weather==='Rain'){g.strokeStyle='#bfdfff';g.lineWidth=1+d;g.moveTo(x,y);g.lineTo(x-6,y+r*6);g.stroke();continue}
  if(j.weather==='Petals'){g.fillStyle='#ffc0d9';g.ellipse(x,y,r*1.7,r*.7,i+t,0,Math.PI*2)}
  else g.arc(x,y,r,0,Math.PI*2)
  g.fill()
 }
 g.restore()
}
function sleeve(g,w,j,side,offset){
 if(!w||!j.hands||!j.sleeves)return
 g.save()
 g.translate(w.x-offset,w.y);g.scale(w.unit,w.unit)
 g.rotate(side*.085)
 const cloth=g.createLinearGradient(-.04,0,.04,0)
 cloth.addColorStop(0,'#180e22');cloth.addColorStop(.22,j.fabric);cloth.addColorStop(.7,j.fabric);cloth.addColorStop(1,'#220f22')
 g.fillStyle=cloth;g.beginPath();g.moveTo(-.034,0);g.lineTo(.034,0);g.lineTo(.055,.4);g.lineTo(-.055,.4);g.fill()
 g.fillStyle=j.trim;g.beginPath();g.roundRect(-.039,-.014,.078,.032,.009);g.fill()
 g.lineWidth=.001;g.strokeStyle='#24172b30'
 for(let i=-32;i<=32;i+=4){g.beginPath();g.moveTo(i/1000,-.011);g.lineTo(i/1000,.016);g.stroke()}
 if(j.bracelet){
  g.fillStyle='#d99c34';g.beginPath();g.roundRect(-.036,-.018,.072,.005,.002);g.fill()
  g.fillStyle='#ffeab3';g.beginPath();g.arc(0,-.016,.005,0,Math.PI*2);g.fill()
 }
 g.restore()
}
export function composite(g,t,offset){
 const j=window.studioJob
 if(!j||!g)return
 const ratio=g.canvas.width/1080
 g.save();g.scale(ratio,ratio)
 weather(g,j,t,(window.studioKeys?.[0]?.top??1300*ratio)/ratio)
 if(j.falling&&!j.angle){
  g.save();g.textAlign='center';g.textBaseline='middle';g.fillStyle='#fff'
  g.shadowColor='rgba(37,16,2,.92)';g.shadowBlur=4;g.shadowOffsetY=1
  const names=j.flats?['C','D♭','D','E♭','E','F','G♭','G','A♭','A','B♭','B']:['C','C♯','D','D♯','E','F','F♯','G','G♯','A','A♯','B']
  for(const k of window.fallingLabels||[]){
   const h=k.h/ratio,w=k.w/ratio
   if(h<14||w<10)continue
   const label=names[k.pitch%12],x=(k.x+k.w/2-offset)/ratio
   const size=Math.min(24,h*.76,w*(label.length===1?.85:.79))
   const y=(k.y+k.h)/ratio-Math.min(h/2,size*.86)
   g.font='550 '+size+'px StudioInter, sans-serif'
   g.globalAlpha=Math.min(1,(h-14)/9)
   g.fillText(label,x,y,w*.94)
  }
  g.restore()
 }
 textLayer(g,j,t)
 g.restore()
 for(const side of ['left','right'])sleeve(g,window.studioWrist?.[side],j,side==='left'?1:-1,offset)
 if(!j.keys)return
 g.save();g.textAlign='center';g.textBaseline='middle';g.lineJoin='round'
 for(const k of window.studioKeys||[]){
  const x=k.x-offset
  if(x<8||x>g.canvas.width-8)continue
  const y=k.top+k.h*(k.black?.78:.85)
  const name=(j.flats?['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B']:['C','C#','D','D#','E','F','F#','G','G#','A','A#','B'])[k.pitch%12]
  g.font='850 '+Math.min(k.w*(k.black?.74:.67),k.h*.19)+'px StudioInter,sans-serif'
  g.fillStyle=k.black?'#ffffff':'#131827';g.strokeStyle=k.black?'#101527':'#fffaf0'
  g.lineWidth=k.black?3:5
  g.strokeText(name,x,y,k.w*.92);g.fillText(name,x,y,k.w*.92)
 }
 g.restore()
}
