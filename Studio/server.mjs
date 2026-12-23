import {createServer} from 'vite'
import {execFile} from 'node:child_process'
import {promisify} from 'node:util'
import {randomUUID} from 'node:crypto'
import {mkdir,writeFile,readFile,copyFile,readdir,stat} from 'node:fs/promises'
import ffmpeg from 'ffmpeg-static'
import electron from 'electron'
import config from '../website/capture/vite.config.mjs'
const run=promisify(execFile),origin='http://127.0.0.1:5176',root='Studio/Library', output='website/capture/output'
await mkdir(root,{recursive:true})
let busy=false
const studio={
 name:'private-studio',enforce:'pre',
 transform(code,id){
  if(id.endsWith('/src/export/ExportEngine.ts'))return "import {composite as studioOverlay} from '/Studio/layers.js';\n"+code
    .replace('activeRenderer.renderFrame(tick, {','window.fallingLabels=[];activeRenderer.renderFrame(tick, {')
    .replace('const videoFrame = new VideoFrame(composeTrialFrame()', 'studioOverlay(crop,frameTimeSeconds,cropX??0); const videoFrame = new VideoFrame(composeTrialFrame()')
    .replace('activeRenderer.resize(renderWidth,', 'window.artCrop=[renderWidth/jobSettings.resolution.width,(framing?.offset??0)/jobSettings.resolution.width];activeRenderer.resize(renderWidth,')
  if(id.endsWith('/src/renderer/ThreeRenderer.ts'))return code
   .replace('const labelText = formatMidiNoteName(pitch, state.noteLabelFormat)',`
     if(window.studioJob?.falling && !window.studioJob.angle)window.fallingLabels?.push({...rect,pitch})
     const labelText = window.studioJob?.flats ? ['C','Db','D','Eb','E','F','Gb','G','Ab','A','Bb','B'][pitch%12] : formatMidiNoteName(pitch,state.noteLabelFormat)`)
   .replace('700 54px Arial','500 54px StudioInter, Arial')
   .replace('private buildKeyboardLabels(keyboardGroup: Group): void {','private buildKeyboardLabels(keyboardGroup: Group): void { window.studioKeys=[];')
   .replace('const topDownY = keyboardY + (keyHeight * KEYBOARD_LABEL_VERTICAL_POSITION)', 'window.studioKeys.push({pitch,black:blackKey,x:bounds.x+bounds.width/2,w:bounds.width,top:keyboardY,h:keyHeight});continue;const topDownY=keyboardY')
   .replace('backgroundAspect: { value: 1 },','artCrop:{value:new Vector2(1,0)},backgroundAspect: { value: 1 },')
   .replace('this.backgroundUniforms.backgroundAspect.value =','this.backgroundUniforms.artCrop.value.set(...(window.artCrop||[1,0]));this.backgroundUniforms.backgroundAspect.value =')
   .replace('uniform float backgroundAspect;', 'uniform vec2 artCrop; uniform float backgroundAspect;')
   .replace(/vec2 imageUv = uv;[^]*?vec2 blurStep =/, 'vec2 imageUv=vec2(uv.x*artCrop.x-artCrop.y,uv.y); vec2 blurStep =')
  if(id.endsWith('/src/renderer/AnatomicalHandsLayer.ts')){
   if(!code.includes('vec3(0.62,0.39,0.26)'))throw Error('Review hand shader integration')
   code=code.replace("material.uniforms.viewport.value.set(", "if(window.studioJob){material.uniforms.studioColor.value.set(window.studioJob.tone);material.uniforms.studioInk.value=window.studioJob.ink?1:0;} material.uniforms.viewport.value.set(")
   code=code.replace('for (const material of actor.materials) {',`
        const wrist=actor.root.getObjectByName('wrist')?.matrixWorld.elements
        const unit=layout.viewportWidth/KEYBOARD_METERS
        if(wrist)(window.studioWrist??={})[hand]={x:layout.viewportWidth*.5+wrist[12]*unit,y:layout.keyboardY+layout.keyboardHeight+(wrist[14]-wrist[13]*.3)*unit,unit}
        for (const material of actor.materials) {`)
   return code.replace('uniform float ghostOpacity;', 'uniform float ghostOpacity; uniform vec3 studioColor; uniform float studioInk;')
   .replace('ghostOpacity: { value: 0.65 },',`ghostOpacity: { value: 0.65 },
    studioColor:{value: new Color(window.studioJob?.tone || '#cea88b')},
    studioInk:{value:window.studioJob?.ink?1:0},`)
   .replace('vec3(0.62,0.39,0.26) * (0.65 + 0.5 * light)', 'studioColor * mix(0.65 + 0.5 * light, 0.45 + 0.32 * floor(light * 2.99),studioInk)')
  }
  if(id.endsWith('/website/capture/render-hands.jsx')){
   if(!code.includes('s.backgroundImage=background'))throw Error('Review capture integration')
   return code.replace(/const jobs = import.meta.glob[^]*?const lesson = lessons/, `await (await import("/Studio/layers.js")).loadType(); const job = window.studioJob = await (await fetch('/Studio/Library/'+clip+'/job.json')).json()
  const lesson = lessons`)
   .replace("'/website/capture/jobs/'+clip+'.'+ext","'/Studio/Library/'+clip+'/source.'+ext")
   .replace('s.noteLabelSize=26','s.noteLabelSize=29;s.noteLabelsOnNotes=!!(job.falling&&job.angle);s.noteLabelColor="#ffffff"')
   .replace('s.backgroundImage=background',`s.backgroundImage=background
     if(job.guide)s.fallSpeed=330
     s.handVisualization.opacity=job.opacity
     if(job.material) s.noteStyle=job.material
     if(job.tint) s.createNoteColors={...s.createNoteColors,mode:'single',singleColor:job.color}
     if(job.effect) Object.assign(s.particleSettings,{enabled:job.effect!=='off',style:job.effect==='off'?'spark':job.effect,density:job.density,layered:job.layers})
     if(background) s.backgroundImageTreatment={blur:0,dim:0,saturation:100,vignette:0}`)
  }
 },
 configureServer(server){
  server.middlewares.use('/studio-api',async(req,res)=>{
   const send=(data,status=200)=>{res.writeHead(status,{'Content-Type':'application/json'});res.end(JSON.stringify(data))}
   if(req.method!=='POST'||req.headers.origin!==origin||req.headers['content-type']!=='application/json')return send('Forbidden',403)
   if(busy)return send('Rendering another take',409)
   busy=true
   try{
    if(req.url==='/list')return send((await readdir(root)).filter(x=>/^take-\d+-[a-f0-9]+$/.test(x)).sort().reverse())
    const chunks=[];let n=0
    for await(const c of req){if((n+=c.length)>32*1024*1024)throw Error('Job exceeds 32 MB');chunks.push(c)}
    const {job,midi,image,original}=JSON.parse(Buffer.concat(chunks))
    const id='take-'+Date.now()+'-'+randomUUID().slice(0,6), dir=root+'/'+id
    await mkdir(dir)
    const decode=s=>Buffer.from(s.split(',')[1],'base64')
    if(midi)await writeFile(dir+'/source.mid',decode(midi))
    else await copyFile('Studio/carol.mid',dir+'/source.mid')
    if(image)await writeFile(dir+'/source.jpg',decode(image))
    if(original)await writeFile(dir+'/artwork',decode(original))
    await writeFile(dir+'/job.json',JSON.stringify(job,null,2))
    if(req.url==='/save')return send({id})
    await run(electron,['scripts/capture-hero.cjs'],{env:{...process.env,LUMINA_CLIP:id},timeout:660000})
    await run(ffmpeg,['-nostdin','-loglevel','error','-i',output+'/export.webm','-i',output+'/export-audio.wav','-map','0:v','-map','1:a','-vf','setpts=N/(60*TB)','-r','60','-c:v','libx264','-preset','veryfast','-crf','15','-pix_fmt','yuv420p','-c:a','aac','-b:a','192k','-movflags','+faststart',dir+'/preview.mp4'])
    await writeFile(dir+'/ready.txt','ready')
    send({id})
   }catch(e){console.error(e);send(String(e.stderr||e.message).slice(-600),500)}finally{busy=false}
  })
 }
}
const server=await createServer({...config,configFile:false,plugins:[studio,...config.plugins],server:{host:'127.0.0.1',port:5176,strictPort:true,hmr:false,watch:null,cors:false,open:process.env.NO_OPEN?false:'/Studio/'}})
await server.listen()
console.log(origin+'/Studio/')
