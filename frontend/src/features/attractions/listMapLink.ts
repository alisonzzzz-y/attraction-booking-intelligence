// A new object for each choice, so choosing the same attraction again moves the
// map back to it.
export type MapSelection = { attractionId: string }

// Connects the results list with the map beside it.
export type ListMapLink = {
  onSelect: (attractionId: string) => void
  onShowOnMap: (attractionId: string) => void
  pinLabel: (attractionId: string) => string
  selectedAttractionId?: string
}

export const RESULTS_MAP_ID = 'results-map'

export function resultRowId(attractionId: string) {
  return `result-${attractionId}`
}

// Shared by both lists. A click on a link or button in the row keeps its own
// meaning. Keyboard users have the "Map" button instead.
export function resultRowProps(attractionId: string, map: ListMapLink) {
  return {
    'data-on-map': map.selectedAttractionId === attractionId || undefined,
    id: resultRowId(attractionId),
    onClick: ({ target }: { target: EventTarget }) => {
      if (target instanceof Element && !target.closest('a, button')) {
        map.onSelect(attractionId)
      }
    },
  }
}

// "nearest" moves the page only as far as needed, so the list and the map stay
// on the screen together where they are side by side.
export function scrollToResult(attractionId: string) {
  document
    .getElementById(resultRowId(attractionId))
    ?.scrollIntoView({ block: 'nearest' })
}

// On a phone the map is above the list and often out of view.
export function scrollToMap() {
  document.getElementById(RESULTS_MAP_ID)?.scrollIntoView({ block: 'nearest' })
}

export function mapIsPartlyVisible() {
  const map = document.getElementById(RESULTS_MAP_ID)?.getBoundingClientRect()
  return Boolean(map && map.bottom > 0 && map.top < window.innerHeight)
}
