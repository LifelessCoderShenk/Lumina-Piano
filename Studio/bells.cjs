const {Midi}=require('@tonejs/midi'),m=new Midi()
m.header.setTempo(156)
m.header.timeSignatures.push({ticks:0,timeSignature:[3,4]})
m.header.update()
const r=m.addTrack(),l=m.addTrack()
r.name='Bells';l.name='Bass';l.channel=1
function note(t,midi,at,len,velocity){t.addNote({midi,time:.09+at*60/156,duration:len*60/156,velocity})}
;[43,43,39,41,43,39,41,38].forEach((bass,b)=>{
 ;[70,69,70,67].forEach((n,i)=>note(r,n,b*3+[0,1,1.5,2][i],[.91,.42,.43,.9][i],.62+b*.026-[0,.16,.12,.04][i]))
 note(l,bass,3*b,2.82,.42+b*.025)
 if(b>0)note(l,bass+7,3*b+1,1.8,.4)
 if(b>3)note(l,bass+12,3*b+2,.86,.52)
})
for(const n of [43,50,55,67,70,74])note(n<60?l:r,n,24,4,.62)
require('fs').writeFileSync('Studio/carol.mid',m.toArray())
