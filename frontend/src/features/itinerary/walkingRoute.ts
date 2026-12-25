import { ROME_MAP_REFERENCES } from '../attractions/romeMapReferences'

// A Google Maps link needs no key or billing. Google works out the route and
// the travel time on its own site: https://developers.google.com/maps/documentation/urls/get-started
export function walkingRouteUrl(attractionIds: string[]) {
  const stops = attractionIds.flatMap(
    (id) =>
      ROME_MAP_REFERENCES.find((place) => place.attractionId === id) ?? [],
  )
  if (stops.length < 2 || stops.length !== attractionIds.length) {
    return undefined
  }

  const names = stops.map((stop) => `${stop.name}, Rome`)
  const placeIds = stops.map((stop) => stop.placeId)
  const query = new URLSearchParams({
    api: '1',
    travelmode: 'walking',
    origin: names[0],
    origin_place_id: placeIds[0],
    destination: names.at(-1)!,
    destination_place_id: placeIds.at(-1)!,
  })
  if (stops.length > 2) {
    query.set('waypoints', names.slice(1, -1).join('|'))
    query.set('waypoint_place_ids', placeIds.slice(1, -1).join('|'))
  }
  return `https://www.google.com/maps/dir/?${query}`
}
