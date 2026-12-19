import React from 'react'
import { Midi } from '@tonejs/midi'
import lessons from './lessons.json'

// Mutopia 931, public-domain piano edition by Stelios Samelis.
// https://www.mutopiaproject.org/cgibin/piece-info.cgi?id=931
async function elisePerformance() {
 const midi = new Midi(await (await fetch('/website/capture/fur-elise.mid')).arrayBuffer())
 const ppq = midi.header.ppq
 midi.tracks.forEach((track, hand) => {
  for (const note of track.notes) {
   const beat = note.ticks / ppq
   const lift = Math.sin(beat * Math.PI / 6) * 0.045
   const accent = (note.ticks + ppq) % (ppq * 1.5) === 0 ? 0.07 : 0
   note.velocity = (hand === 0 ? 0.65 : 0.49) + lift + accent
   if (hand === 1 && note.midi < 50) note.durationTicks = Math.max(note.durationTicks, ppq * 0.68)
  }
 })
 return midi.toArray()
}

// Rejected draft. Verify the recording at 2:05 before replacing this passage (CONTENT-PLAN.md).
// Reference: https://pianoletternotes.blogspot.com/2025/11/in-pool-by-kensuke-ushio-chainsaw-man.html
function poolPerformance() {
 const midi = new Midi()
 const melody = midi.addTrack()
 const bass = midi.addTrack()
 const step = 0.168
 const at = i => 0.12 + i * step
 // Pairs are pitch and length in sixteenth notes.
 const phrases = [
  [[72,3],[71,1],[72,1],[71,1],[76,6],[76,3],[71,1],[72,1],[71,1],[76,4],[74,2]],
  [[71,6],[77,6],[79,6],[74,4],[77,2]],
  [[76,6],[76,6],[76,4],[74,2],[76,6]],
  [[76,4],[77,2],[79,12],[76,2],[72,2],[71,2]],
  [[77,2],[72,4],[69,2],[60,2],[67,2],[69,2],[60,2],[67,2],[76,2],[72,2],[71,2]],
  [[77,2],[72,4],[69,2],[60,2],[67,2],[69,2],[60,2],[67,2],[76,2],[69,2],[72,2]],
 ]
 phrases.forEach((phrase,bar) => {
  let tick = bar * 24
  for(const [pitch,length] of phrase) {
   melody.addNote({midi:pitch,time:at(tick),duration:step*length*0.92,velocity:0.67+(length>=4?0.12:0)})
   tick += length
  }
  const root = [48,52,53,53,48,52][bar]
  ;[root,root+7,root,root+7].forEach((pitch,i)=>bass.addNote({
   midi:pitch,time:at(bar*24+i*6),duration:step*5.65,velocity:i%2?0.46:0.56,
  }))
 })
 melody.addNote({midi:72,time:at(144),duration:1.55,velocity:0.7})
 bass.addNote({midi:53,time:at(144),duration:1.55,velocity:0.5})
 return midi.toArray()
}

function lessonMidi(lesson) {
 const midi = new Midi()
 const track = midi.addTrack()
 let time = 0.12
 for (const speed of [1, 0.6, 1]) {
  lesson.notes.forEach((pitch, i) => {
   const beat = lesson.step * lesson.beats[i] / speed
   track.addNote({midi:pitch, time, duration:beat * 0.88, velocity:i % 4 === 0 ? 0.8 : 0.69})
   time += beat
  })
  time += 0.8
 }
 return midi.toArray()
}
import {createRoot} from 'react-dom/client'
import {CanvasArea} from '../../src/components/CanvasArea/CanvasArea'
import {loadMidiBytes} from '../../src/midi/loadMidiProject'
import {useAppStore} from '../../src/store/store'
import {applyVisualStyle, BUILT_IN_VISUAL_STYLE_PRESETS} from '../../src/store/visualStylePresets'
import {ExportEngine} from '../../src/export/ExportEngine'
import {installStub} from '../../src/preload/stub'
installStub()
const write=async(file,data)=>{
 const response=await fetch('/capture-export/write?name='+encodeURIComponent(file.split(/[\\/]/).pop()),{method:'POST',body:new Uint8Array(data)})
 if(!response.ok)throw new Error(await response.text())
}
window.electronFS.mkdir=async()=>{}
window.electronFS.rm=async()=>{}
window.electronFS.writeFile=write
window.electronAPI.export.getTempDir=async()=>'/capture'
window.electronAPI.export.saveFile=async({buffer,outputPath})=>write(outputPath,buffer)
window.electronAPI.ffmpeg.run=async()=>{
 const response=await fetch('/capture-export/combine',{method:'POST'})
 if(!response.ok)throw new Error(await response.text())
}
createRoot(document.getElementById('root')).render(<CanvasArea engine="three" aspectRatioOverride="16:9" keyboardHeightRatio={.22}/>)
const button=document.createElement('button')
button.id='render-capture'
button.textContent='Render revised hands'
Object.assign(button.style,{position:'fixed',top:'8px',right:'12px',padding:'12px',zIndex:1000})
button.onclick=async()=>{
 try {
  button.disabled=true
  const params = new URLSearchParams(location.search)
  const clip = params.get('clip')
  const jobs = import.meta.glob('./jobs/*.json', { import:'default' })
  if (clip && !jobs['./jobs/'+clip+'.json']) throw new Error('Missing capture job: '+clip)
  const job = clip ? await jobs['./jobs/'+clip+'.json']() : null
  const lesson = lessons[params.get('lesson')]
  const elise = params.get('playthrough') === 'elise'
  const pool = params.get('playthrough') === 'pool'
  const study = params.get('study') === '1'
  const promo = !!job || pool || elise || !!lesson || params.get('promo') === '1'
  const look = job?.look ?? lesson?.look ?? params.get('look') ?? (promo ? 'Ember' : null)
  const hero = params.get('piece') === 'hero'
  const midiFile = hero || params.get('piece') === 'chopin'
   ? 'chopin-showcase-excerpt.mid' : 'lumina-miniature.mid'
  async function asset(ext) {
   const response = await fetch('/website/capture/jobs/'+clip+'.'+ext)
   if (!response.ok || response.headers.get('content-type')?.includes('text/html')) throw new Error('Missing asset: '+clip+'.'+ext)
   return response
  }
  const background = job?.background ? URL.createObjectURL(await (await asset('jpg')).blob()) : null
  if (background) { const img=new Image(); img.src=background; await img.decode() }
  await loadMidiBytes(job ? new Uint8Array(await (await asset('mid')).arrayBuffer()) : pool ? poolPerformance() : elise ? await elisePerformance() : lesson ? lessonMidi(lesson) : new Uint8Array(await(await fetch('/website/public/media/'+midiFile)).arrayBuffer()))
  const state=useAppStore.getState()
  state.batchUpdate(s=>{
   applyVisualStyle(s,BUILT_IN_VISUAL_STYLE_PRESETS.find(p=>p.name==='Aurora Glass').style)
   // Showcase treatment: visible crystal interiors, fine lingering wisps,
   // and a restrained glow that retains saturated note colors.
   s.noteGlow=85
   s.backgroundStyle='stage'
   s.lightingIntensity=115
   s.keyboardSaber=true
   s.laneOpacity=0
   s.noteLabelsOnKeys=false
   s.noteLabelsOnNotes=false
   s.particleSettings={...s.particleSettings,enabled:true,density:85,glow:120,lifetime:165,size:75,speed:115,spread:110}
   if (midiFile === 'chopin-showcase-excerpt.mid') {
    s.particleSettings={...s.particleSettings,style:'spark',density:42,glow:85,lifetime:80,size:65,speed:65,spread:55}
    s.noteLabelsOnKeys=true
    s.noteLabelFormat='name'
    s.noteLabelSize=16
    s.noteLabelColor='#FFFFFF'
   }
   s.handVisualization={enabled:true,opacity:78}
   if (hero) {
    s.backgroundStyle='flat'
    s.createNoteColors.mode='pitchClass'
    s.noteGlow=90
    s.lightingIntensity=100
    s.noteLabelsOnKeys=false
    s.handVisualization={enabled:false,opacity:78}
    s.particleSettings={...s.particleSettings,enabled:true,style:'wisp',density:135,glow:110,lifetime:135,size:80,speed:85,spread:80}
   }
   s.visualizerSettings={...s.visualizerSettings,aspectRatio:'16:9',resolution:'1080p',framerate:60}
   if (look) {
    applyVisualStyle(s, BUILT_IN_VISUAL_STYLE_PRESETS.find(p=>p.name===look).style)
    if (pool) {
     s.handVisualization={enabled:true,opacity:85}
     s.noteLabelsOnKeys=false
     s.noteLabelsOnNotes=false
     s.noteStyle='glass'
     s.noteGlow=94
     s.lightingIntensity=78
     Object.assign(s.particleSettings,{style:'spark',density:134,lifetime:165,speed:145,spread:88,glow:123})
     const palette=['#4eaaff','#608fff','#7a90ff','#ad81ff','#ce94ff','#ff96ce','#64dbff','#51ffde','#52cfff','#55eaff','#639cff','#798cff']
     s.createNoteColors={...s.createNoteColors,mode:'pitchClass',pitchClassColors:Object.fromEntries(
       Array.from({length:12},(_,i)=>[i, palette[i]]))}
    }
    if (job) {
     s.handVisualization={enabled:!!job.hands,opacity:85}
     s.backgroundImage=background
     s.noteLabelsOnKeys=!!job.keys
     s.noteLabelsOnNotes=false
     s.noteLabelFormat='name'
     s.noteLabelSize=26
    }
    if (study) {
     s.visualizerSettings.angledNotes=true
     s.visualizerSettings.exportScore=true
     s.handVisualization={enabled:true,opacity:86}
    }
    if (elise) { s.noteLabelsOnKeys=false; s.particleSettings.density=82 }
    if (lesson) { s.noteLabelsOnKeys=true; s.noteLabelFormat='name'; s.noteLabelSize=26; s.particleSettings.density=70 }
    Object.assign(s.visualizerSettings,{aspectRatio:'9:16',fitPlayedKeys:true,pianoRoom:true,portraitBottomSpace:lesson ? 20 : promo ? 16 : 12})
    if (job) Object.assign(s.visualizerSettings,{angledNotes:!!job.angle,exportScore:!!job.score})
   }
  })
  // Let React apply the generated-hand layout before taking the export snapshot.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  if (pool || study || job) await new Promise(resolve => setTimeout(resolve, 500))
  const engine=new ExportEngine()
  engine.onProgress(p=>{button.textContent=`Rendering ${Math.round(p.progress*100)}%`})

  await engine.export({outputPath:'/capture/workflow-performance.mp4',includeAudio:true,...(job ? {quality:'high',range:job.range} : study ? {range:{startSeconds:0,endSeconds:9}} : promo ? {quality:elise ? 'high' : 'maximum'} : hero ? {range:{startSeconds:look ? 10 : 3,endSeconds:look ? 15 : 19}} : {})})
  button.textContent='Render complete'
 }catch(error){button.disabled=false;button.textContent=String(error)}
}
document.body.append(button)
