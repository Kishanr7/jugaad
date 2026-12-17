import { readdirSync, readFileSync } from 'node:fs'
import { gzipSync } from 'node:zlib'
import { join } from 'node:path'

function bytes(dir){
  return readdirSync(dir,{withFileTypes:true}).reduce((sum,item)=>{
    const path=join(dir,item.name)
    return sum+(item.isDirectory()?bytes(path):gzipSync(readFileSync(path)).length)
  },0)
}
const total=bytes('dist')
console.log(`Gzipped dist including WASM and OG image = ${total.toLocaleString('en-US')} B / 2,500,000 B`)
if(total>=2500000) process.exitCode=1
