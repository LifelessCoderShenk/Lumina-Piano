const {writeFileSync} = require('node:fs')
const {execFileSync} = require('node:child_process')
const lessons = require('../website/capture/lessons.json')
const out = 'website/capture/output/'
const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
const stamp = t => {
  const cs = Math.round(t * 100)
  return '0:00:' + String(Math.floor(cs / 100)).padStart(2,'0') + '.' + String(cs % 100).padStart(2,'0')
}

for (const id of process.argv.slice(2)) {
  const song = lessons[id]
  if (!Object.hasOwn(lessons, id)) throw Error('Unknown lesson')
  const color = {elise:'8ED4FF',bells:'FFED70',joy:'F8BBFF'}[id]
  const lines = [`[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,Segoe UI,56,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,1,0,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`]
  const cue = (start,end,x,y,size,hex,text) => lines.push(
    'Dialogue: 0,'+stamp(start)+','+stamp(end)+',Main,,0,0,0,,{\\pos('+x+','+y+')\\fs'+size+'\\c&H'+hex+'&}'+text)
  // Match the 24-white-key portrait crop used by these beginner lessons.
  // Repaint the small in-app legends at video resolution, above key lighting.
  const sharpBackings = []
  const natural = [0,2,4,5,7,9,11]
  const whiteIndex = pitch => 7*Math.floor(pitch/12) + natural.filter(n=>n<=pitch%12).length-1
  const indices = song.notes.map(whiteIndex)
  const first = (Math.min(...indices)+Math.max(...indices)+1-24)/2
  const keyLabel = (x,y,size,fill,border,text) => lines.push(
    'Dialogue: 1,0:00:00.00,0:00:59.00,Main,,0,0,0,,{\\pos('+x+','+y+')\\fs'+size+'\\bord'+border+'\\3c&H101014&\\c&H'+fill+'&}'+text)
  for (let pitch=21; pitch<=108; pitch++) {
    const black = !natural.includes(pitch%12)
    const x = Math.round((whiteIndex(pitch)-first+(black?1:0.5))*45)
    if (x < 12 || x > 1068) continue
    const name = names[pitch%12]
    if (black) {
      sharpBackings.push('drawbox=x='+(x-10)+':y=1345:w=20:h=47:color=0x101014:t=fill')
      keyLabel(x,1358,24,'FFFFFF',1.7,name[0])
      keyLabel(x,1379,21,'FFFFFF',2,'#')
    } else {
      keyLabel(x,1465,38,'211B16',0,name)
    }
  }
  let time = 0.12
  for (const [pass,speed] of [1,0.6,1].entries()) {
    const start = pass ? time - 0.66 : 0
    const end = time + song.beats.reduce((a,b)=>a+b,0)*song.step/speed + (pass===2 ? 1.5 : 0.14)
    cue(start,end,512,178,82,'FFFFFF',[song.title,'Play slowly','Your turn'][pass])
    cue(start,end,512,262,46,color,[song.hook,song.tip,'Back to full speed'][pass])
    const spacing = Math.min(92, 840/song.notes.length)
    song.notes.forEach((pitch,i) => {
      const x=Math.round(512+(i-(song.notes.length-1)/2)*spacing)
      const next=time+song.step*song.beats[i]/speed
      const name=names[pitch%12]
      cue(start,time,x,333,52,'BBB4AE',name)
      cue(time,next,x,333,64,color,name)
      cue(time,next,x,374,32,color,'•')
      cue(next,end,x,333,52,'888480',name)
      time=next
    })
    time+=0.8
  }
  const file = out+id+'.ass'
  writeFileSync(file,lines.join('\n'))
  execFileSync(require('ffmpeg-static'),['-loglevel','error','-y','-i',out+'lesson-'+id+'.mp4',
    '-vf','drawbox=x=0:y=0:w=iw:h=403:color=black@0.91:t=fill,'+sharpBackings.join(',')+',ass='+file,
    '-c:v','libx264','-crf','15','-preset','fast','-pix_fmt','yuv420p','-af','volume=7dB','-c:a','aac','-b:a','192k',
    '-movflags','+faststart',out+'Lumina-keys-'+id+'.mp4'],{stdio:'inherit'})
}
