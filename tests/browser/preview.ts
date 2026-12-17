import { build, preview } from 'vite'

export default async function start() {
  const config={mode:'e2e',build:{outDir:'.e2e'},logLevel:'error' as const}
  await build(config)
  const server=await preview({...config,preview:{host:'127.0.0.1',port:0}})
  process.env.JUGAAD_PREVIEW=server.resolvedUrls!.local[0]
  return async()=>{await server.close()}
}
