const { readFileSync, writeFileSync } = require('node:fs')
const { execFileSync } = require('node:child_process')
const { Midi } = require('@tonejs/midi')
const out = 'website/capture/output/'
const midi = new Midi(readFileSync('website/capture/fur-elise.mid'))
const names = ['C','C#','D','D#','E','F','F#','G','G#','A','A#','B']
const keys = Array.from({length:88}, (_,i)=>i+21)
const whites = keys.filter(p=>names[p%12].length===1)
const index = pitch => whites.filter(p=>p<=pitch).length-1
const played = midi.tracks.flatMap(t=>t.notes.map(n=>index(n.midi)))
const left = Math.min(...played)-3
const right = Math.max(...played)+4
const width = Math.round(1080*52/Math.min(52, Math.max(24,right-left)))
const offset = Math.round(Math.max(0, Math.min(width-1080,(left+right)*width/104-540)))
const height = Math.round(width/(52*0.0235/0.15))
const top = 1920-Math.round(1920*0.16)-height
const lines = [`[Script Info]
ScriptType: v4.00+
PlayResX: 1080
PlayResY: 1920
[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Main,Segoe UI,23,&H00FFFFFF,&H00FFFFFF,&H00000000,&H00000000,-1,0,0,0,100,100,0,0,1,0,0,5,0,0,0,1
[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text`]
function label(x,y,style,text,end='0:03:00.00') {
  lines.push('Dialogue: 0,0:00:00.00,'+end+',Main,,0,0,0,,{\\pos('+Math.round(x)+','+Math.round(y)+')'+style+'}'+text)
}
for(const pitch of keys) {
  const name=names[pitch%12]
  const black=name.length>1
  const x=(index(pitch)+(black?1:0.5))*width/52-offset
  if(x<8 || x>1072) continue
  if(black) {
    label(x,top+height*0.33,'\\fs15\\bord0.8',name[0])
    label(x,top+height*0.43,'\\fs14\\bord0.8','#')
  } else label(x,top+height*0.80,'\\c&H281C12&',name)
}
label(540,1692,'\\fnGeorgia\\b0\\fs69\\c&HC6E3FC&\\fad(0,650)','Für Elise','0:00:04.00')
writeFileSync(out+'playthrough.ass',lines.join('\n'))
execFileSync(require('ffmpeg-static'),['-loglevel','error','-y','-i',out+'elise-master.mp4',
  '-vf','ass='+out+'playthrough.ass','-c:v','libx264','-preset','veryfast','-crf','15',
  '-pix_fmt','yuv420p','-c:a','copy','-movflags','+faststart',out+'Fur-Elise-Playthrough.mp4'],{stdio:'inherit'})
