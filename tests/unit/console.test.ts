import {expect,test} from 'vitest'
import {ignoreConsole} from '../console-allowlist'

const url='https://cloudflareinsights.com/cdn-cgi/rum'
const beacon='Beacon API cannot load '+url+'. Reached maximum amount of queued data of 64Kb for keepalive requests'
const page='https://jugaad.kishanr7.com/'
const webkit=(text:string)=>ignoreConsole('webkit','error',text,page)

test('WebKit beacon accepts empty or page location',()=>{
  expect(ignoreConsole('webkit','error',beacon,'')).toBe(true)
  expect(webkit(beacon)).toBe(true)
})
test('WebKit Fetch wording with terminal period',()=>{
  expect(webkit(beacon.replace('Beacon','Fetch')+'.')).toBe(true)
})
test('Chromium reports the same message',()=>{
  expect(ignoreConsole('chromium','error',beacon,url)).toBe(false)
})
test('only console errors qualify',()=>{
  expect(ignoreConsole('webkit','warning',beacon,url)).toBe(false)
})
test('game errors remain visible',()=>{
  expect(webkit('Error: Rapier world step failed')).toBe(false)
})
test('other Cloudflare messages remain visible',()=>{
  expect(webkit('Failed to load '+url)).toBe(false)
  expect(webkit(beacon+' extra')).toBe(false)
})
test('look-alike destination cannot use a trusted location',()=>{
  expect(ignoreConsole('webkit','error',beacon.replace('cloudflare','evilcloudflare'),url)).toBe(false)
})
test('malformed destinations fail closed',()=>{
  expect(webkit(beacon.replace(url,'https://['))).toBe(false)
})
