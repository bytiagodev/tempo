const builtFilesPath = '/assets/'

function missingFile() {
  return new Response('Not found', {
    status: 404,
    headers: {
      'Cache-Control': 'no-store',
      'Content-Type': 'text/plain; charset=utf-8',
      'X-Robots-Tag': 'noindex',
    },
  })
}

// Runs only for requests that match no file, and never for a browser opening a page.
export default {
  fetch(request, { ASSETS: assets }) {
    const { pathname } = new URL(request.url)

    return pathname.startsWith(builtFilesPath)
      ? missingFile()
      : assets.fetch(request)
  },
}
