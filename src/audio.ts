import type { Impact, WorldName } from './types'

type Cue = Impact['sound'] | 'win' | 'lose' | 'tap' | 'paper' | 'start' | 'nail' | 'rope'
export class Soundscape {
  private ctx?: AudioContext
  private bus!: GainNode
  private out!: AudioNode
  private channels:StereoPannerNode[]=[]
  private strike=0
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
      this.out=this.bus
      if(c.createStereoPanner){
        for(let i=-3;i<=3;i++){
          const pan=c.createStereoPanner()
          pan.pan.value=i*.18
          pan.connect(this.bus)
          this.channels.push(pan)
        }
      }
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
    o.connect(g).connect(this.out)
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
    n.connect(f).connect(g).connect(this.out)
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
  impact(hit:Impact){
    if(!this.ctx || this.muted) return
    this.out=this.channels[Math.max(0,Math.min(6,Math.round(hit.x/200)))]||this.bus
    this.play(hit.sound)
    this.out=this.bus
  }
  private pluck(hz:number,delay:number,level:number){
    this.tone(hz*1.03,.42,level,hz,delay,'triangle',.004)
    this.tone(hz*2.004,.28,level*.37,hz*2,delay)
    this.tone(hz*3.014,.14,level*.12,hz*3,delay)
  }
  play(cue:Cue) {
    if(!this.ctx || this.muted) return
    switch(cue){
      case 'start':
        this.tone(174,.18,.36,82)
        this.rustle(780,.115,.35)
        this.pluck(392,0,.18);this.pluck(587,.065,.19);break
      case 'nail':
        this.tone(218,.09,.37,102)
        this.tone(1479,.25,.15,1443,.018)
        this.tone(2941,.09,.06,2811,.022)
        this.rustle(2280,.07,.26);break
      case 'rope':
        this.tone(185,.14,.23,415,0,'triangle')
        this.pluck(330,.085,.17);break
      case 'clack': {
        const pitch=[607,690,574,631][this.strike++%4]
        this.tone(pitch,.09,.3,410);this.tone(pitch*.73,.08,.21,280,.039)
        this.rustle(1860,.056,.17);break
      }
      case 'tap': this.tone(490,.08,.21,315); this.rustle(2000,.06,.13); break
      case 'thud': {
        const pitch=[143,121,156,129,146][this.strike++%5]
        this.tone(pitch,.18,.46,53)
        this.tone(pitch*2.3,.11,.17,185)
        this.rustle(570,.115,.46)
        break
      }
      case 'paper': for(let i=0;i<5;i++) this.rustle(850+i*490,.13,.25,i*.044); break
      case 'whistle': this.rustle(3500,.8,.24); this.tone(995,.64,.16,1880,0,'triangle',.12); break
      case 'bleat': for(let i=0;i<6;i++) this.tone(325+i*8,.13,.085,239,i*.065,'sawtooth'); break
      case 'bell': [784,1577,2391,3360].forEach((f,i)=>this.tone(f,2.1-i*.33,.24/(i+1))); break
      case 'lose': this.pluck(349,0,.19);this.pluck(294,.125,.15);this.pluck(262,.27,.19);break
      case 'win':
        this.tone(161,.32,.31,82)
        this.tone(285,.18,.22,210,.21)
        this.tone(168,.42,.32,89,.48)
        ;[392,494,587,784,880,1175].forEach((f,i)=>this.pluck(f,i*.096,.22))
        this.tone(784,1.05,.16,784,.48)
        this.tone(1569,.77,.08,1568,.48)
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
