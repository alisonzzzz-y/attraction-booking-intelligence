import type { Map as LeafletMap, Marker } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import type { MapPlace } from './romeMapReferences'

type MapState = 'loading' | 'ready' | 'failed'

type RomeResultsMapProps = {
  places: MapPlace[]
  selectedAttractionId?: string
}

type ResultsMapMarker = { attractionId: string; marker: Marker }

// The exact address and visible credit are required by the OpenStreetMap tile
// policy: https://operations.osmfoundation.org/policies/tiles/
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>'

const SELECTED_PIN_CLASS = 'results-map-pin-selected'

function centreOf(places: MapPlace[]): [number, number] {
  const total = places.reduce(
    (sum, { location }) => [
      sum[0] + location.latitude,
      sum[1] + location.longitude,
    ],
    [0, 0],
  )
  return [total[0] / places.length, total[1] / places.length]
}

export function RomeResultsMap({
  places,
  selectedAttractionId,
}: RomeResultsMapProps) {
  const mapElementRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markersRef = useRef<ResultsMapMarker[]>([])
  const [mapState, setMapState] = useState<MapState>('loading')
  const selectedPlaces = places.filter(
    (place) => place.attractionId === selectedAttractionId,
  )

  useEffect(() => {
    if (places.length === 0) return

    let isActive = true

    import('leaflet')
      .then(({ default: L }) => {
        if (!isActive || !mapElementRef.current) return

        const map = L.map(mapElementRef.current, {
          center: centreOf(places),
          // One finger and the mouse wheel keep scrolling the page.
          dragging: !L.Browser.mobile,
          scrollWheelZoom: false,
          zoom: 13,
          zoomControl: false,
        })
        map.attributionControl.setPrefix(false)
        L.control.zoom({ position: 'bottomleft' }).addTo(map)

        let hasTile = false
        L.tileLayer(TILE_URL, { attribution: TILE_ATTRIBUTION, maxZoom: 19 })
          .on('tileload', () => {
            hasTile = true
            setMapState('ready')
          })
          .on('tileerror', () => {
            if (!hasTile) setMapState('failed')
          })
          .addTo(map)

        markersRef.current = places.map((place) => ({
          attractionId: place.attractionId,
          marker: L.marker(
            [place.location.latitude, place.location.longitude],
            {
              icon: L.divIcon({
                className: 'results-map-pin',
                html: '<svg viewBox="0 0 24 34" aria-hidden="true"><path d="M12 0a12 12 0 0 0-12 12c0 9 12 22 12 22s12-13 12-22A12 12 0 0 0 12 0Z"/><circle cx="12" cy="12" r="4.5"/></svg>',
                iconAnchor: [12, 34],
                iconSize: [24, 34],
              }),
              // Markers have no action of their own, so they are not tab stops.
              keyboard: false,
              title: place.name,
            },
          ).addTo(map),
        }))
        mapRef.current = map
        setMapState('ready')
      })
      .catch(() => {
        if (isActive) setMapState('failed')
      })

    return () => {
      isActive = false
      mapRef.current?.remove()
      mapRef.current = null
      markersRef.current = []
    }
  }, [places])

  useEffect(() => {
    if (mapState !== 'ready') return

    markersRef.current.forEach(({ attractionId, marker }) => {
      const isSelected = attractionId === selectedAttractionId
      marker.getElement()?.classList.toggle(SELECTED_PIN_CLASS, isSelected)
      marker.setZIndexOffset(isSelected ? 1000 : 0)
    })

    const placesToFocus = places.filter(
      (place) => place.attractionId === selectedAttractionId,
    )
    if (placesToFocus.length > 0) {
      mapRef.current?.panTo(centreOf(placesToFocus))
    }
  }, [mapState, places, selectedAttractionId])

  return (
    <aside className="results-map-panel" aria-label="Rome location map">
      <div className="results-map-frame">
        {selectedPlaces.length > 0 ? (
          <p
            aria-label="Selected map location"
            className="results-map-selection"
          >
            {selectedPlaces.map((place) => place.name).join(' · ')}
          </p>
        ) : null}
        <div
          aria-label="Map showing verified Rome attraction locations"
          className="results-map-canvas"
          ref={mapElementRef}
          role="group"
        />
        {places.length === 0 ? (
          <div className="map-fallback results-map-fallback" role="status">
            <div>
              <strong>No verified marker is available.</strong>
              <p>No location conclusion is inferred from this state.</p>
            </div>
          </div>
        ) : mapState === 'ready' ? null : (
          <div className="map-fallback results-map-fallback" role="status">
            {mapState === 'loading' ? (
              <p>Loading verified locations...</p>
            ) : (
              <div>
                <strong>The map could not be loaded.</strong>
                <p>The verified location facts remain available in the list.</p>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  )
}
