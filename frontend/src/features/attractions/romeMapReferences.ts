import type { RomePlace } from '../../shared/api/romePlaces'

// A place on the map. Address and retrieval time exist only when the data came
// from Google Places in this visit.
export type MapPlace = Omit<RomePlace, 'formattedAddress' | 'retrievedAt'> & {
  formattedAddress: string | null
  retrievedAt: string | null
}

// Positions for the results map, and a fallback when live place data is
// missing. The map uses only these, because Google Places content must not be
// shown on a map from another provider. The coordinates come from Wikidata
// (CC0, read on 2026-12-25), because Google Places addresses and coordinates
// must not be stored long term. Google allows storing place IDs.
export const ROME_MAP_REFERENCES: MapPlace[] = [
  {
    // Wikidata Q99309
    attractionId: 'pantheon',
    componentId: 'pantheon',
    placeId: 'ChIJqUCGZ09gLxMRLM42IPpl0co',
    name: 'Pantheon',
    formattedAddress: null,
    location: { latitude: 41.89861, longitude: 12.47694 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Pantheon%2C%20Rome&query_place_id=ChIJqUCGZ09gLxMRLM42IPpl0co',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q841506
    attractionId: 'borghese-gallery',
    componentId: 'borghese-gallery',
    placeId: 'ChIJq-bXVgRhLxMRv3vgOXaktBs',
    name: 'Galleria Borghese',
    formattedAddress: null,
    location: { latitude: 41.91421, longitude: 12.49214 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Galleria%20Borghese%2C%20Rome&query_place_id=ChIJq-bXVgRhLxMRv3vgOXaktBs',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q10285
    attractionId: 'colosseum-archaeological-park',
    componentId: 'colosseum',
    placeId: 'ChIJrRMgU7ZhLxMRxAOFkC7I8Sg',
    name: 'Colosseum',
    formattedAddress: null,
    location: { latitude: 41.89028, longitude: 12.49222 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Colosseum%2C%20Rome&query_place_id=ChIJrRMgU7ZhLxMRxAOFkC7I8Sg',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q180212
    attractionId: 'colosseum-archaeological-park',
    componentId: 'roman-forum',
    placeId: 'ChIJ782pg7NhLxMR5n3swAdAkfo',
    name: 'Roman Forum',
    formattedAddress: null,
    location: { latitude: 41.8922, longitude: 12.4852 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Roman%20Forum%2C%20Rome&query_place_id=ChIJ782pg7NhLxMR5n3swAdAkfo',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q200642
    attractionId: 'colosseum-archaeological-park',
    componentId: 'palatine-hill',
    placeId: 'ChIJowJff7VhLxMRLmHQKoSniFE',
    name: 'Palatine Hill',
    formattedAddress: null,
    location: { latitude: 41.88833, longitude: 12.48694 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Palatine%20Hill%2C%20Rome&query_place_id=ChIJowJff7VhLxMRLmHQKoSniFE',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q182955
    attractionId: 'vatican-museums-sistine-chapel',
    componentId: 'vatican-museums',
    placeId: 'ChIJKcGbg2NgLxMRthZkUqDs4M8',
    name: 'Vatican Museums',
    formattedAddress: null,
    location: { latitude: 41.90639, longitude: 12.45444 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Vatican%20Museums&query_place_id=ChIJKcGbg2NgLxMRthZkUqDs4M8',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q2943
    attractionId: 'vatican-museums-sistine-chapel',
    componentId: 'sistine-chapel',
    placeId: 'ChIJ268jxWVgLxMRIj61f4fIFqs',
    name: 'Sistine Chapel',
    formattedAddress: null,
    location: { latitude: 41.90306, longitude: 12.45444 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Sistine%20Chapel&query_place_id=ChIJ268jxWVgLxMRIj61f4fIFqs',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q502098
    attractionId: 'baths-of-caracalla',
    componentId: 'baths-of-caracalla',
    placeId: 'ChIJ1YU-M85hLxMR3Jhb6gZAK2o',
    name: 'Baths of Caracalla',
    formattedAddress: null,
    location: { latitude: 41.88026, longitude: 12.49276 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Baths%20of%20Caracalla%2C%20Rome&query_place_id=ChIJ1YU-M85hLxMR3Jhb6gZAK2o',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q333906
    attractionId: 'capitoline-museums',
    componentId: 'capitoline-museums',
    placeId: 'ChIJ8-wGeU9gLxMR--zJtnpGod4',
    name: 'Capitoline Museums',
    formattedAddress: null,
    location: { latitude: 41.89306, longitude: 12.48278 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Capitoline%20Museums%2C%20Rome&query_place_id=ChIJ8-wGeU9gLxMR--zJtnpGod4',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q12512
    attractionId: 'st-peters-basilica',
    componentId: 'st-peters-basilica',
    placeId: 'ChIJWZsUt2FgLxMRg1KHzXfwS3I',
    name: "Saint Peter's Basilica",
    formattedAddress: null,
    location: { latitude: 41.90222, longitude: 12.45342 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Saint%20Peters%20Basilica&query_place_id=ChIJWZsUt2FgLxMRg1KHzXfwS3I',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q486382
    attractionId: 'castel-sant-angelo',
    componentId: 'castel-sant-angelo',
    placeId: 'ChIJ0aTnEYeKJRMRiUF95xwRbDY',
    name: "Castel Sant'Angelo",
    formattedAddress: null,
    location: { latitude: 41.90304, longitude: 12.46631 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Castel%20Sant%20Angelo%2C%20Rome&query_place_id=ChIJ0aTnEYeKJRMRiUF95xwRbDY',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q622438
    attractionId: 'domus-aurea',
    componentId: 'domus-aurea',
    placeId: 'ChIJp-3oaLdhLxMRS_bYIp1GB8w',
    name: 'Domus Aurea',
    formattedAddress: null,
    location: { latitude: 41.89139, longitude: 12.49528 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Domus%20Aurea%2C%20Rome&query_place_id=ChIJp-3oaLdhLxMRS_bYIp1GB8w',
    businessStatus: null,
    retrievedAt: null,
  },
  {
    // Wikidata Q185382
    attractionId: 'trevi-fountain',
    componentId: 'trevi-fountain',
    placeId: 'ChIJ1UCDJ1NgLxMRtrsCzOHxdvY',
    name: 'Trevi Fountain',
    formattedAddress: null,
    location: { latitude: 41.90093, longitude: 12.48331 },
    googleMapsUri:
      'https://www.google.com/maps/search/?api=1&query=Trevi%20Fountain%2C%20Rome&query_place_id=ChIJ1UCDJ1NgLxMRtrsCzOHxdvY',
    businessStatus: null,
    retrievedAt: null,
  },
]

function referenceKey(place: MapPlace) {
  return `${place.attractionId}:${place.componentId}`
}

export function mergeRomeMapPlaces(livePlaces: RomePlace[]): MapPlace[] {
  const merged = new Map<string, MapPlace>(
    ROME_MAP_REFERENCES.map((place) => [referenceKey(place), place]),
  )

  livePlaces.forEach((place) => merged.set(referenceKey(place), place))

  return [...merged.values()]
}
