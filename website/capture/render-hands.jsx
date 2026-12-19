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
  const lesson = lessons[params.get('lesson')]
  const elise = params.get('playthrough') === 'elise'
  const promo = elise || !!lesson || params.get('promo') === '1'
  const look = lesson?.look ?? params.get('look') ?? (promo ? 'Ember' : null)
  const hero = params.get('piece') === 'hero'
  const midiFile = hero || params.get('piece') === 'chopin'
   ? 'chopin-showcase-excerpt.mid' : 'lumina-miniature.mid'
  await loadMidiBytes(elise ? await elisePerformance() : lesson ? lessonMidi(lesson) : new Uint8Array(await(await fetch('/website/public/media/'+midiFile)).arrayBuffer()))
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
    if (elise) { s.noteLabelsOnKeys=false; s.particleSettings.density=82 }
    if (lesson) { s.noteLabelsOnKeys=true; s.noteLabelFormat='name'; s.noteLabelSize=26; s.particleSettings.density=70 }
    Object.assign(s.visualizerSettings,{aspectRatio:'9:16',fitPlayedKeys:true,pianoRoom:true,portraitBottomSpace:lesson ? 20 : promo ? 16 : 12})
   }
  })
  // Let React apply the generated-hand layout before taking the export snapshot.
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))
  const engine=new ExportEngine()
  engine.onProgress(p=>{button.textContent=`Rendering ${Math.round(p.progress*100)}%`})

  await engine.export({outputPath:'/capture/workflow-performance.mp4',includeAudio:true,...(promo ? {quality:elise ? 'high' : 'maximum'} : hero ? {range:{startSeconds:look ? 10 : 3,endSeconds:look ? 15 : 19}} : {})})
  button.textContent='Render complete'
 }catch(error){button.disabled=false;button.textContent=String(error)}
}
document.body.append(button)
