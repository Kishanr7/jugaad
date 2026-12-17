import { defineConfig } from '@playwright/test'
import { webkit } from '@playwright/test'
import { existsSync } from 'node:fs'

const browsers=['chromium',...(existsSync(webkit.executablePath())?['webkit']:[])] as const
export default defineConfig({
  testDir:'tests/browser',
  workers:1,
  retries:0,
  timeout:60000,
  reporter:'list',
  use:{viewport:{width:1200,height:700},reducedMotion:'reduce'},
  projects:browsers.map(name=>({name,use:{browserName:name as 'chromium'|'webkit'}})),
  globalSetup:'./tests/browser/preview.ts'
})
