import { defineConfig } from '@playwright/test'
import { webkit } from '@playwright/test'
import { existsSync, readdirSync } from 'node:fs'

const browsers:('chromium'|'webkit')[]=['chromium']
if(existsSync(webkit.executablePath()))browsers.push('webkit')
export const browserProjects=browsers.map(browserName=>({name:browserName,use:{browserName}}))

// On Windows, long-lived WebKit workers closed pages partway through loading
// boards across unrelated specs. Each file gets a fresh worker, with the same
// public project name and no retries. Keep default discovery for other files.
const specs=readdirSync(new URL('./tests/browser/',import.meta.url))
  .filter(file=>file.endsWith('.spec.ts')).map(file=>'**/browser/'+file)
const projects=browserProjects.flatMap(project=>
  project.name==='webkit'&&process.platform==='win32'
    ? [...specs.map(testMatch=>({...project,testMatch})),{...project,testIgnore:specs}]
    : [project])
export default defineConfig({
  testDir:'tests/browser',
  workers:1,
  retries:0,
  timeout:60000,
  reporter:'list',
  use:{viewport:{width:1200,height:700},reducedMotion:'reduce'},
  projects,
  globalSetup:'./tests/browser/preview.ts'
})
