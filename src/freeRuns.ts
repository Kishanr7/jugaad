import './freeRuns.css'
// Round twelve: a run costs nothing, and the board says so. Tries are still counted in the save,
// because the level picker opens the next puzzle after five goes and the daily share counts them,
// but nothing on the bench or the result card reads a run as spent or limited.

export const FREE_TAG = 'free'
export const FREE_TITLE = 'Chalo! Runs are free: try as often as you like.'
/** The result card's line after a miss. */
export const FREE_MISS = 'Runs are free. Tweak it and press Chalo! again.'

/** Mark the bench's Chalo! button as free to press. Its accessible name stays "Chalo!". */
export function markFreeRuns(root: ParentNode) {
  const go = root.querySelector<HTMLButtonElement>('footer [data-do=run]')
  if (!go || go.querySelector('.free')) return
  go.title = FREE_TITLE
  go.setAttribute('aria-description', 'Runs are free.')
  const tag = document.createElement('small')
  tag.className = 'free'
  tag.setAttribute('aria-hidden', 'true')
  tag.textContent = FREE_TAG
  go.append(tag)
}
