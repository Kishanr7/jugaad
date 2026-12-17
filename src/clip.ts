import type {Frame} from './types'

const type=typeof MediaRecorder!=='undefined' && 'captureStream' in HTMLCanvasElement.prototype
  ? ['video/webm;codecs=vp8','video/webm','video/mp4'].find(m=>MediaRecorder.isTypeSupported(m))
  : undefined
export const canRecord=!!type

// Capture an on-demand replay. No capture stream or encoder runs during normal play.
export async function recordClip(canvas:HTMLCanvasElement, draw:(stepCount:number)=>Frame, signal:AbortSignal) {
  if(!type) return
  const stream=canvas.captureStream(30)
  try {
    const recorder=new MediaRecorder(stream,{mimeType:type,videoBitsPerSecond:2200000})
    const chunks:Blob[]=[]
    recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
    const stopped=new Promise<void>(resolve=>recorder.onstop=()=>resolve())
    recorder.start()
    let previous=performance.now(),debt=0
    while(!signal.aborted && recorder.state==='recording'){
      const now=await new Promise<number>(resolve=>requestAnimationFrame(resolve))
      if(signal.aborted)break
      debt=Math.min(4,debt+(now-previous)*.06)
      previous=now
      const steps=Math.floor(debt)
      debt-=steps
      const f=draw(steps)
      if(f.step>=360 || f.status!=='running') break
    }
    if(recorder.state!=='inactive')recorder.stop()
    await stopped
    if(signal.aborted)return
    if(!chunks.length)throw Error('Empty clip')
    const ext=type.includes('mp4')?'mp4':'webm'
    return new File(chunks,'jugaad.'+ext,{type:recorder.mimeType})
  } finally {
    stream.getTracks().forEach(t=>t.stop())
  }
}
