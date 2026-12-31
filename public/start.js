// The game's own file can't report that it never arrived, so this small one does. It is a file because the
// content security policy blocks inline scripts, and it goes by the path so a blocked analytics script stays quiet.
addEventListener('error', event => {
  if (event.target.src?.startsWith(location.origin + '/assets/')) document.getElementById('not-loaded')?.removeAttribute('hidden')
}, true)
addEventListener('click', event => { if (event.target.id === 'reload') location.reload() })
