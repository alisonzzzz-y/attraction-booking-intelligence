export function loadMapLibrary() {
  return import('leaflet')
}

// The library is a separate file whose name changes with each release, and the
// old file is removed. Loading it early keeps the map working in a tab that was
// opened before a release. It waits for the page, so photos still come first.
export function preloadMapLibrary() {
  const load = () => {
    // The map tries again and explains the failure when it is shown.
    loadMapLibrary().catch(() => undefined)
  }
  if (document.readyState === 'complete') load()
  else window.addEventListener('load', load, { once: true })
}
