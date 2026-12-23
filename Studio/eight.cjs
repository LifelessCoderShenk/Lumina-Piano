const {Midi}=require('@tonejs/midi'),m=new Midi(),fs=require('fs')
m.header.setTempo(156)
m.header.timeSignatures.push({ticks:0,timeSignature:[3,4]})
m.header.update()
const r=m.addTrack(),l=m.addTrack(),q=m.header.ppq
r.name='Right';l.name='Left';l.channel=1
for(let b=0;b<8;b++){
 ;[70,69,70,67].forEach((midi,i)=>r.addNote({midi,ticks:q*(3*b+[0,1,1.5,2][i])+48,durationTicks:Math.round(q*[.91,.42,.43,.95][i]),velocity:[.77,.53,.59,.68][i]}))
 if(b>=4)for(const midi of [[43,46,50],[43,46,51],[43,48,51],[43,46,50]][b-4])l.addNote({midi,ticks:q*b*3+48,durationTicks:Math.round(q*(b===7?2.95:2.84)),velocity:.43})
}
fs.writeFileSync('Studio/Carol-8.mid',m.toArray())
// Move the first attack to 2 seconds at 156 BPM for the opening question.
for (const track of m.tracks) {
  for (const note of track.notes) note.ticks += Math.round(q * 5.2) - 48
}
fs.writeFileSync('Studio/Carol-Guide.mid',m.toArray())
