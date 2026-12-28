// Router state that marks a link from the results list, so "Back to all ten"
// can return to the same place in it.
export const fromResults = { fromResults: true }

export function cameFromResults(state: unknown) {
  return (
    typeof state === 'object' &&
    state !== null &&
    (state as { fromResults?: unknown }).fromResults === true
  )
}

export function detailLinkId(attractionId: string) {
  return `details-${attractionId}`
}
