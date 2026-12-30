export function loadMapLibrary() {
  return import('./mapEngine')
}

// The library is in separate files whose names change with each release, and
// the old files are removed. Loading them early keeps the map working in a tab
// that was opened before a release. It waits for the page, so photos still come
// first. No map data is requested until a map is shown.
export function preloadMapLibrary() {
  const load = () => {
    loadMapLibrary()
      .then(({ prewarm }) => prewarm())
      // The map tries again and explains the failure when it is shown.
      .catch(() => undefined)
  }
  if (document.readyState === 'complete') load()
  else window.addEventListener('load', load, { once: true })
}
