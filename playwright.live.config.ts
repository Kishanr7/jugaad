import { defineConfig } from '@playwright/test'
import local, { browserProjects } from './playwright.config'

const baseURL=process.env.PLAYWRIGHT_BASE_URL
if(!baseURL || new URL(baseURL).protocol!=='https:')throw Error('Set PLAYWRIGHT_BASE_URL to the HTTPS deployment URL')

export default defineConfig({
  testDir:'tests/live', outputDir:'test-results/live', workers:1, retries:0, timeout:90000, reporter:'list',
  use:{...local.use,baseURL},
  projects:browserProjects
})
