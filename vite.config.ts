import { defineConfig,loadEnv } from 'vite'

export default defineConfig(({mode})=>{
  const url=(loadEnv(mode,process.cwd()).VITE_SITE_URL || 'https://jugaad.kishanr7.com').replace(/\/+$/,'')
  return {
    plugins:[{name:'site-url',transformIndexHtml:html=>html.replaceAll('__SITE__',url)}],
    // The deterministic Rapier compat package embeds its WASM in one lazy chunk.
    build:{chunkSizeWarningLimit:3500,license:{fileName:'licenses.txt'}}
  }
})
