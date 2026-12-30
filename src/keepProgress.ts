// The Options buttons that save the player's progress to a file and load it back.
import { btn } from './icons'
import { addProgress, MAX_BYTES, merge, progressName, progressText, readProgress, tally, UNREADABLE } from './progressFile'
import { save, type RecordBook } from './progress'
import { dialog, panel } from './views'

export const keepButtons = `${btn('save-progress', 'Save progress to a file')}${btn('load-progress', 'Load progress from a file')}
  <input type="file" id="progress-file" accept=".json,application/json" aria-label="Progress file" hidden>`

const gotIt = btn('close', 'Got it', 'play', 'yellow')
// The focused button reads the message out, since these often replace a dialog that is already open.
function tell(title: string, body: string, buttons = gotIt) {
  dialog(title, `<div id="progress-note">${body}</div><div class="actions">${buttons}</div>`)
  const first = panel.querySelector<HTMLButtonElement>('.actions button')!
  first.setAttribute('aria-describedby', 'progress-note')
  first.focus()
}

export async function saveProgress(book: RecordBook, download: (file: File) => void) {
  const stored = save(book)
  const file = new File([progressText(book)], progressName(), { type: 'application/json' })
  let where = `Look for <strong>${file.name}</strong> in your downloads.`
  // On a phone the share sheet can put the file in Files, a cloud drive or a message.
  // Chrome says it can share JSON, then refuses, so any refusal falls back to a download.
  const files = [file]
  let shared = false
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files })) {
    try { await navigator.share({ files }); shared = true } catch (err) { if ((err as Error).name === 'AbortError') return }
  }
  if (shared) where = `Check that <strong>${file.name}</strong> is where you sent it.`
  else download(file)
  tell('Progress file', `<p>${where}</p>${stored ? '' : '<p>This browser is not storing your progress, so this file is the only copy.</p>'}
    <p>To bring it back here or on another device, open any puzzle and use Options → Load progress from a file.</p>`)
}

let picked: RecordBook | undefined
export async function readPicked(book: RecordBook, file: File) {
  picked = undefined
  const read = file.size > MAX_BYTES ? UNREADABLE : await file.text().then(readProgress, () => UNREADABLE)
  if (typeof read === 'string') return tell('Not loaded', `<p>${read}</p><p>Nothing on this device changed.</p>`)
  picked = read
  tell('Load progress', `<p>This file: ${tally(read)}.<br>This device: ${tally(book)}.<br>Together: ${tally(merge(structuredClone(book), read))}.</p>
    <p>The better result stands on each puzzle, so you can’t lose a star. Unfinished builds on this device stay.</p>`,
    btn('add-progress', 'Add to this device', 'play', 'yellow') + btn('close', 'Cancel'))
}

/** Add the picked file. Returns what to say once it is stored, or nothing after saying why it isn't. */
export async function addPicked(book: RecordBook) {
  if (!picked) return
  const file = picked
  picked = undefined
  const add = () => addProgress(book, file)
  // The same lock as every other save, so two tabs can't write over each other.
  if (navigator.locks ? await navigator.locks.request('jugaad-save', add).catch(add) : add()) return `Progress loaded: ${tally(book)}`
  tell('Not loaded', '<p>This browser would not store it. Its storage is blocked or full.</p><p>Nothing on this device changed.</p>')
}
