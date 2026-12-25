import {test,expect,type Page} from '@playwright/test'
import {monitorConsole} from '../console'
import {readFileSync} from 'node:fs'
import {checkGolden,gali1,placeTutorialPlank,skipShuru} from '../browser/reference'
import {dailies,levels} from '../../src/levels'

const canonical='https://jugaad.kishanr7.com'
const epoch=Date.parse(readFileSync('src/progress.ts','utf8').match(/DAILY_EPOCH = '([^']+)'/)![1])
const csp=readFileSync('public/_headers','utf8').match(/Content-Security-Policy: (.+)/)![1]

test('deployed game, headers, reference solution, hashes, share and daily',async({page,browser,browserName,baseURL})=>{
  const prod=new URL(baseURL!).origin===canonical
  const problems:string[]=[]
  const ignored:string[]=[]
  let insights=false
  async function monitor(p:Page){
    p.on('pageerror',e=>problems.push(e.message))
    monitorConsole(p,browserName,problems,ignored)
    p.on('requestfailed',r=>problems.push(r.url()+' '+r.failure()?.errorText))
    p.on('response',r=>{
      if(r.status()>=400)problems.push(r.url()+' '+r.status())
      if(r.ok()&&r.request().method()==='POST'&&new URL(r.url()).pathname.startsWith('/cdn-cgi/rum'))insights=true
    })
    await p.addInitScript(()=>{
      document.addEventListener('securitypolicyviolation',e=>console.error('CSP',e.violatedDirective,e.blockedURI))
      // Capture the real share payload without sending it to another application.
      Object.defineProperty(navigator,'share',{value:async({url}:ShareData)=>{document.documentElement.dataset.shared=url}})
    })
  }
  const capture=async(name:string)=>{
    if(prod&&browserName==='chromium')await page.screenshot({path:'docs/live/'+name+'.png',scale:'css'})
  }
  await monitor(page)
  await skipShuru(page)
  try{
    if(prod&&browserName==='chromium')await page.setViewportSize({width:900,height:520})
    const res=await page.goto('/')
    expect(res?.status()).toBe(200)
    expect(res?.headers()['content-security-policy']).toBe(csp)
    expect(res?.headers()['cache-control']).not.toContain('immutable')
    await expect(page).toHaveTitle(/^Jugaad\b/)
    const play=page.getByRole('button',{name:'Play',exact:true})
    await expect(play).toBeVisible()
    await capture('title')
    for(const [key,path] of [['url','/'],['image','/og.png']]){
      await expect(page.locator('meta[property="og:'+key+'"]')).toHaveAttribute('content',canonical+path)
    }
    const poster=await page.request.get('/og.png')
    expect(poster.status()).toBe(200)
    expect(poster.headers()['content-type']).toContain('image/png')
    expect(poster.headers()['cache-control']).not.toContain('immutable')
    expect((await poster.body()).subarray(0,8).toString('hex')).toBe('89504e470d0a1a0a')
    await checkGolden(page)
    await play.click()
    await page.getByRole('button',{name:/Gali 1,/}).click()
    await page.locator('#stage>canvas').waitFor({state:'visible'})
    await expect(page.locator('.mission')).toContainText(gali1.title)
    await placeTutorialPlank(page)
    await page.getByRole('button',{name:'Chalo!'}).click()
    await expect(page.getByText('JUGAAD!',{exact:true})).toBeVisible({timeout:18000})
    await capture('results')
    await page.getByRole('dialog',{name:'JUGAAD!'}).getByRole('button',{name:'Share link'}).click()
    await expect(page.locator('html')).toHaveAttribute('data-shared',/^https:\/\/jugaad\.kishanr7\.com\/#c=.+/)
    const link=new URL((await page.locator('html').getAttribute('data-shared'))!)
    const fresh=await browser.newContext({baseURL,reducedMotion:'reduce'})
    try{
      const other=await fresh.newPage()
      await monitor(other)
      await other.goto(prod?link.href:'/'+link.hash)
      await other.getByRole('button',{name:'Watch it run'}).click()
      await expect(other.getByText('JUGAAD!',{exact:true})).toBeVisible({timeout:18000})
      await other.goto('/?bad=1#c=!!!')
      await expect(other.getByText('This shared build cannot be opened.')).toBeVisible()
      const n=1+Math.floor((Date.now()-epoch)/86400000)
      await expect(other.getByText('Daily #'+(n+1),{exact:true})).toHaveCount(0)
      await other.getByRole('button',{name:'Daily Jugaad'}).click()
      await other.locator('#stage>canvas').waitFor({state:'visible'})
      await expect(other.locator('.mission b')).toHaveText('Daily #'+n)
      await expect(other.locator('.mission')).toContainText(dailies[(n-1)%dailies.length].title)
      await expect(other.getByText('Daily #'+(n+1),{exact:true})).toHaveCount(0)
      await other.waitForLoadState('networkidle')
    }finally{await fresh.close()}
    if(prod)await expect.poll(()=>insights,{message:'Cloudflare Web Analytics beacon accepted'}).toBe(true)
  }finally{
    console.log(browserName,'ignored console messages',ignored.length,ignored)
    expect.soft([...new Set(problems)]).toEqual([])
  }
})
