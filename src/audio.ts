import type { Impact, WorldName } from './types'

type Cue = Impact['sound'] | 'win' | 'lose' | 'tap' | 'paper'
export class Soundscape {
  private ctx?: AudioContext
  private bus!: GainNode
  private noise!: AudioBuffer
  private fan?: GainNode
  private loop?: number
  private beat = 0
  private place?: WorldName
  muted=false
  unlock() {
    if(!window.AudioContext || this.muted) return
    if(!this.ctx) {
      const c=this.ctx=new AudioContext()
      this.bus=c.createGain()
      this.bus.gain.value=.42
      this.bus.connect(c.destination)
      this.noise=c.createBuffer(1,c.sampleRate*2,c.sampleRate)
      const samples=this.noise.getChannelData(0)
      let seed=147
      for(let i=0;i<samples.length;i++){
        seed=seed*16807%2147483647
        samples[i]=seed/1073741824-1
      }
      this.loop=window.setInterval(()=>this.ambient(),1000)
    }
    if(this.ctx.state==='suspended') void this.ctx.resume()
  }
  mute(value:boolean) {
    this.muted=value
    if(!value) this.unlock()
    if(this.ctx) this.bus.gain.setTargetAtTime(value?0:.42,this.ctx.currentTime,.015)
  }
  world(place?:WorldName) { this.place=place; this.beat=0 }
  private tone(hz:number,duration:number,volume:number,to=hz,delay=0,wave:OscillatorType='sine',attack=.006) {
    const c=this.ctx!, at=c.currentTime+delay
    const o=c.createOscillator(), g=c.createGain()
    o.type=wave
    o.frequency.setValueAtTime(hz,at)
    o.frequency.exponentialRampToValueAtTime(to,at+duration)
    g.gain.setValueAtTime(0,at)
    g.gain.linearRampToValueAtTime(volume,at+attack)
    g.gain.exponentialRampToValueAtTime(.0001,at+duration)
    o.connect(g).connect(this.bus)
    o.start(at); o.stop(at+duration+.01)
  }
  private rustle(hz:number,duration:number,volume:number,delay=0) {
    const c=this.ctx!, at=c.currentTime+delay
    const n=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain()
    n.buffer=this.noise
    f.type='bandpass'; f.frequency.value=hz
    g.gain.setValueAtTime(0,at)
    g.gain.linearRampToValueAtTime(volume,at+duration*.16)
    g.gain.exponentialRampToValueAtTime(.0001,at+duration)
    n.connect(f).connect(g).connect(this.bus)
    n.start(at); n.stop(at+duration)
  }
  blowing(active:boolean) {
    if(!this.ctx) return
    const c=this.ctx
    if(!this.fan && active){
      const n=c.createBufferSource(), f=c.createBiquadFilter()
      const g=this.fan=c.createGain()
      n.buffer=this.noise; n.loop=true; f.frequency.value=380
      g.gain.value=0
      n.connect(f).connect(g).connect(this.bus)
      const o=c.createOscillator()
      o.frequency.value=92; o.connect(g); o.start(); n.start()
    }
    this.fan?.gain.setTargetAtTime(active?.055:0,c.currentTime,.09)
  }
  play(cue:Cue) {
    if(!this.ctx || this.muted) return
    switch(cue){
      case 'clack': this.tone(690,.09,.32,410); this.tone(510,.08,.25,280,.046); break
      case 'tap': this.tone(490,.08,.21,315); this.rustle(2000,.06,.13); break
      case 'thud': this.tone(135,.22,.55,43); this.rustle(440,.14,.6); break
      case 'paper': for(let i=0;i<5;i++) this.rustle(850+i*490,.13,.25,i*.044); break
      case 'whistle': this.rustle(3500,.8,.24); this.tone(995,.64,.16,1880,0,'triangle',.12); break
      case 'bleat': for(let i=0;i<6;i++) this.tone(325+i*8,.13,.085,239,i*.065,'sawtooth'); break
      case 'bell': [784,1577,2391,3360].forEach((f,i)=>this.tone(f,2.1-i*.33,.24/(i+1))); break
      case 'lose': this.tone(349,.24,.23,330); this.tone(294,.44,.26,220,.18); break
      case 'win':
        ;[392,494,587,784,988,1175,1568].forEach((f,i)=>{
          const t=i*.095, d=i===6?.94:.55
          this.tone(f,d,.24,f*.998,t,'triangle',.028)
          this.tone(f*1.003,d,.055,f,t,'sawtooth',.036)
          this.tone(f/2,d,.1,f/2,t)
        })
    }
  }
  private ambient() {
    if(this.muted || !this.place || document.hidden) return
    const n=this.beat++ % 19
    switch(this.place){
      case 'Gali':
        if(n%3===0) this.rustle(155,1.95,.14)
        if(n===6) {this.rustle(3200,1.3,.045); this.tone(1290,1.15,.028,1580,0,'sine',.23)}
        if(n===13) this.tone(349,.5,.035,322,0,'triangle',.14)
        break
      case 'Chhat':
        if(n%5===2) {this.tone(1980,.17,.045,3120); this.tone(2400,.21,.033,1880,.19)}
        if(n===10) {this.tone(660,2.8,.043); this.tone(1326,2.3,.02)}
        break
      case 'Rasoi':
        this.rustle(n%2?1360:2200,.073,.081)
        this.rustle(4700,1.96,.035)
    }
  }
}
