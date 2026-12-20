const paths = {
  track:'M3 9V4H8 M16 4H21V9 M21 15V20H16 M8 20H3V15 M12 8A4 4 0 1 0 12 16A4 4 0 0 0 12 8',
  bulb:'M9 17C9 12 5 13 5 8A7 7 0 0 1 19 8C19 13 15 12 15 17Z M10 21H14 M12 16V10',
  pause:'M8 5V19 M16 5V19',
  rewind:'M11 5 3 12 11 19Z M21 5 13 12 21 19Z',
  play:'M7 4 20 12 7 20Z',
  daily:'M4 5H20V21H4Z M8 3V7 M16 3V7 M4 10H20 M9 15L11 17L15 13',
  sandbox:'M3 11H21L19 20H5Z M6 10Q10 1 15 10 M15 11L19 3 22 5 20 7 18 6',
  sound:'M3 9H7L12 5V19L7 15H3Z M16 8Q20 12 16 16 M19 5Q26 12 19 19',
  mute:'M3 9H7L12 5V19L7 15H3Z M16 9L22 15 M22 9L16 15',
  info:'M12 21A9 9 0 1 0 12 3A9 9 0 0 0 12 21 M11 11H12V16 M12 7V7.5',
  back:'M11 5 4 12 11 19 M5 12H21',
  undo:'M10 5 4 11 10 17 M5 11H14Q21 11 21 19',
  redo:'M14 5 20 11 14 17 M19 11H10Q3 11 3 19',
  share:'M9 12L16 7 M9 13L16 17 M5 15A3 3 0 1 1 5 9A3 3 0 0 1 5 15 M18 9A3 3 0 1 1 18 3A3 3 0 0 1 18 9 M18 21A3 3 0 1 1 18 15A3 3 0 0 1 18 21',
  reset:'M5 4V10H11 M5 10A8 8 0 1 1 5 16',
  flip:'M12 3V5 M12 10V14 M12 19V21 M8 5 2 18H8Z M16 5 22 18H16Z',
  rotate:'M19 3V9H13 M19 9A8 8 0 1 0 19 16',
  rotateBack:'M5 3V9H11 M5 9A8 8 0 1 1 5 16',
  card:'M5 3H19V21H5Z M9 8H15 M9 12H15 M9 16H12',
  trash:'M3 6H21 M9 6V3H15V6 M6 6L7 21H17L18 6 M10 10V17 M14 10V17',
  close:'M5 5 19 19 M19 5 5 19',
  fit:'M4 9V4H9 M15 4H20V9 M4 15V20H9 M15 20H20V15',
  more:'M5 11V13 M12 11V13 M19 11V13',
  lock:'M5 10H19V21H5Z M8 10V7A4 4 0 0 1 16 7V10 M12 15V17',
  wind:'M3 8H13C19 8 16 0 12 4 M5 12H18C24 12 21 5 19 7 M3 16H13C19 16 16 24 12 20',
  rain:'M7 15A5 5 0 1 1 8 5Q16 0 18 7C24 8 22 15 18 15Z M7 19L6 21 M13 19L12 21 M19 19L18 21',
  link:'M10 14L14 10 M10 8 14 4A4 4 0 0 1 20 10L16 14 M8 10 4 14A4 4 0 0 0 10 20L14 16',
  help:'M7 8C7 0 20 2 16 10L12 13V15 M12 19V20',
  next:'M6 12H20 M13 5 20 12 13 19'
}
export type Icon=keyof typeof paths
export function icon(k:Icon) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" fill="${k==='play'?'currentColor':'none'}" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[k]}"/></svg>`
}
export const btn=(action:string,label:string,k?:Icon,style='',onlyIcon=false)=>
  `<button type="button" data-do="${action}" class="cut ${style}${onlyIcon?' square':''}" aria-label="${label}" title="${label}">${k?icon(k):''}${onlyIcon?'':`<span>${label}</span>`}</button>`
export const tool=(action:string,label:string,k:Icon,style='')=>btn(action,label,k,style,true)
