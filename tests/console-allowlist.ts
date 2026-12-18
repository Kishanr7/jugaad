// WebKit can reject a third-party Cloudflare analytics beacon on pagehide.
// Analytics still returns HTTP 204 on page loads. Do not widen this exception.
const CLOUDFLARE_BEACON_KEEPALIVE_WEBKIT = /^(Beacon|Fetch) API cannot load (https:\/\/[^\s]+)\. Reached maximum amount of queued data of 64Kb for keepalive requests\.?$/

export function ignoreConsole(browserName:string,type:string,text:string,_locationURL:string):boolean {
  if(browserName!=='webkit'||type!=='error')return false
  // WebKit can report the page URL or no location. Check the actual destination.
  const match=CLOUDFLARE_BEACON_KEEPALIVE_WEBKIT.exec(text)
  if(!match)return false
  try {
    return new URL(match[2]).hostname==='cloudflareinsights.com'
  }catch{
    return false
  }
}
