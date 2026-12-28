import type { MapPin } from './RomeResultsMap'

const EARTH_RADIUS_KM = 6371

function distanceInKm(from: MapPin, to: MapPin) {
  const radians = (degrees: number) => (degrees * Math.PI) / 180
  const latitude = radians(to.latitude - from.latitude)
  const longitude = radians(to.longitude - from.longitude)
  const a =
    Math.sin(latitude / 2) ** 2 +
    Math.cos(radians(from.latitude)) *
      Math.cos(radians(to.latitude)) *
      Math.sin(longitude / 2) ** 2
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a))
}

export function nearestPins(pins: MapPin[], attractionId: string, count = 2) {
  const from = pins.find((pin) => pin.attractionId === attractionId)
  if (!from) return []
  return pins
    .filter((pin) => pin !== from)
    .map((pin) => ({ distance: distanceInKm(from, pin), pin }))
    .sort((left, right) => left.distance - right.distance)
    .slice(0, count)
}
