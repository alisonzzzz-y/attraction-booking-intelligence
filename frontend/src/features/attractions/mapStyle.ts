import type {
  ExpressionSpecification,
  FilterSpecification,
  LayerSpecification,
  StyleSpecification,
} from 'maplibre-gl'

// A quiet city map: pale land, grey-blue roads, light green parks and clear
// blue water, so the numbered pins stand out. The data is OpenStreetMap in the
// OpenMapTiles layout, served by OpenFreeMap without a key.
export const MAP_DATA_URL = 'https://tiles.openfreemap.org/planet'

const SOURCE = 'openmaptiles'

const color = {
  land: '#f5f4f3',
  building: '#e8e8ec',
  square: '#eceef1',
  park: '#d0f0db',
  wood: '#c3ead0',
  water: '#93daee',
  path: '#dde3ea',
  street: '#dce3ea',
  road: '#ccd7e2',
  mainRoad: '#b3c5d6',
  motorway: '#93aec7',
  rail: '#c5ccd4',
  halo: '#ffffff',
  placeText: '#3a4252',
  areaText: '#6a7280',
  roadText: '#5c6b7c',
  parkText: '#25794a',
  stationText: '#4a68a8',
  waterText: '#1f7f9c',
  sightText: '#157582',
}

// The site is in English, so an English name comes first where there is one.
const name: ExpressionSpecification = [
  'coalesce',
  ['get', 'name_en'],
  ['get', 'name'],
]

function classIs(...classes: string[]): ExpressionSpecification {
  return ['match', ['get', 'class'], classes, true, false]
}

const isLine: ExpressionSpecification = [
  'match',
  ['geometry-type'],
  ['LineString', 'MultiLineString'],
  true,
  false,
]

function fill(
  id: string,
  sourceLayer: string,
  fillColor: string,
  filter?: FilterSpecification,
  minzoom = 0,
): LayerSpecification {
  return {
    id,
    type: 'fill',
    source: SOURCE,
    'source-layer': sourceLayer,
    minzoom,
    ...(filter ? { filter } : {}),
    paint: { 'fill-color': fillColor },
  }
}

// Widths are in pixels at zoom 11, 14 and 18.
function road(
  id: string,
  classes: string[],
  lineColor: string,
  widths: [number, number, number],
  minzoom = 0,
): LayerSpecification {
  return {
    id,
    type: 'line',
    source: SOURCE,
    'source-layer': 'transportation',
    minzoom,
    filter: ['all', isLine, classIs(...classes)],
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': lineColor,
      // Tunnels are fainter than roads in the open.
      'line-opacity': ['match', ['get', 'brunnel'], 'tunnel', 0.45, 1],
      'line-width': [
        'interpolate',
        ['exponential', 1.4],
        ['zoom'],
        11,
        widths[0],
        14,
        widths[1],
        18,
        widths[2],
      ],
    },
  }
}

function label(
  id: string,
  sourceLayer: string,
  textColor: string,
  textSize: number | ExpressionSpecification,
  {
    alongLine = false,
    filter,
    isBold = false,
    maxzoom = 24,
    minzoom = 0,
  }: {
    alongLine?: boolean
    filter?: FilterSpecification
    isBold?: boolean
    maxzoom?: number
    minzoom?: number
  },
): LayerSpecification {
  return {
    id,
    type: 'symbol',
    source: SOURCE,
    'source-layer': sourceLayer,
    maxzoom,
    minzoom,
    ...(filter ? { filter } : {}),
    layout: {
      'symbol-placement': alongLine ? 'line' : 'point',
      'symbol-spacing': 320,
      'text-field': name,
      'text-font': [isBold ? 'Noto Sans Bold' : 'Noto Sans Regular'],
      'text-max-width': 8,
      'text-padding': 6,
      'text-size': textSize,
    },
    paint: {
      'text-color': textColor,
      'text-halo-color': color.halo,
      'text-halo-width': 1.4,
    },
  }
}

export const mapStyle: StyleSpecification = {
  version: 8,
  glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
  sources: { [SOURCE]: { type: 'vector', url: MAP_DATA_URL } },
  layers: [
    {
      id: 'land',
      type: 'background',
      paint: { 'background-color': color.land },
    },
    fill('grass', 'landcover', color.park, classIs('grass')),
    fill('wood', 'landcover', color.wood, classIs('wood')),
    fill('cemetery', 'landuse', color.park, classIs('cemetery')),
    fill('water', 'water', color.water, ['!=', ['get', 'brunnel'], 'tunnel']),
    {
      id: 'stream',
      type: 'line',
      source: SOURCE,
      'source-layer': 'waterway',
      minzoom: 12,
      filter: ['!=', ['get', 'brunnel'], 'tunnel'],
      paint: { 'line-color': color.water, 'line-width': 1.2 },
    },
    fill(
      'square',
      'transportation',
      color.square,
      ['all', ['!', isLine], ['!', classIs('pier')]],
      13,
    ),
    fill('building', 'building', color.building, undefined, 15),
    {
      id: 'rail',
      type: 'line',
      source: SOURCE,
      'source-layer': 'transportation',
      minzoom: 12,
      filter: [
        'all',
        isLine,
        classIs('rail'),
        ['!=', ['get', 'brunnel'], 'tunnel'],
      ],
      paint: { 'line-color': color.rail, 'line-width': 1 },
    },
    road('path', ['path'], color.path, [0, 0.8, 3], 14),
    road('street', ['minor', 'service'], color.street, [0.3, 2, 13], 12),
    road('road', ['secondary', 'tertiary'], color.road, [0.8, 3.4, 18]),
    road('main-road', ['primary', 'trunk'], color.mainRoad, [1.4, 4.4, 21]),
    road('motorway', ['motorway'], color.motorway, [2, 5, 23]),
    label('street-name', 'transportation_name', color.roadText, 11, {
      alongLine: true,
      filter: classIs('minor'),
      minzoom: 15,
    }),
    label('road-name', 'transportation_name', color.roadText, 11.5, {
      alongLine: true,
      filter: classIs('primary', 'secondary', 'tertiary', 'trunk'),
      minzoom: 12,
    }),
    label('river-name', 'waterway', color.waterText, 12.5, {
      alongLine: true,
      filter: classIs('river'),
      minzoom: 11,
    }),
    label('station-name', 'poi', color.stationText, 11.5, {
      filter: [
        'all',
        ['match', ['get', 'subclass'], ['station', 'subway'], true, false],
        ['<=', ['get', 'rank'], 2],
      ],
      minzoom: 12.5,
    }),
    label('sight-name', 'poi', color.sightText, 12, {
      filter: [
        'all',
        classIs('attraction', 'castle', 'monument', 'museum', 'art_gallery'),
        ['<=', ['get', 'rank'], 12],
      ],
      minzoom: 14.5,
    }),
    label('park-name', 'poi', color.parkText, 12, {
      filter: ['all', classIs('park'), ['<=', ['get', 'rank'], 12]],
      minzoom: 13,
    }),
    label('area-name', 'place', color.areaText, 12, {
      filter: classIs('suburb', 'quarter', 'neighbourhood'),
      minzoom: 11,
    }),
    label('town-name', 'place', color.placeText, 13, {
      filter: classIs('town', 'village'),
      minzoom: 8,
    }),
    // Closer in, the pins would cover the name of the city.
    label('city-name', 'place', color.placeText, 20, {
      filter: classIs('city'),
      isBold: true,
      maxzoom: 11.5,
    }),
  ],
}
