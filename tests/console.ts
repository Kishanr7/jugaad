import {test as base,expect,type Page} from '@playwright/test'
import {ignoreConsole} from './console-allowlist'

export function monitorConsole(page:Page,browserName:string,problems:string[],ignored:string[]){
  page.on('console',msg=>{
    if(msg.type()!=='error')return
    if(ignoreConsole(browserName,msg.type(),msg.text(),msg.location().url))ignored.push(msg.text())
    else problems.push(msg.text())
  })
}

export const test=base.extend<{watchConsole:(page:Page)=>void}>({
  watchConsole:async({browserName},use)=>{
    const problems:string[]=[]
    await use(page=>monitorConsole(page,browserName,problems,[]))
    expect.soft(problems).toEqual([])
  },
  page:async({page,watchConsole},use)=>{
    watchConsole(page)
    await use(page)
  }
})
export {expect,type Page}
