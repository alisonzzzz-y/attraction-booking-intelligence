import type { Map as LeafletMap, Marker } from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef, useState } from 'react'
import type { MapSelection } from './listMapLink'
import { loadMapLibrary } from './mapLibrary'

type MapState = 'loading' | 'ready' | 'failed'

export type MapPin = {
  attractionId: string
  // Place in the booking order. Empty while the order is unknown.
  label: string
  latitude: number
  longitude: number
  name: string
  needsBooking: boolean
}

type RomeResultsMapProps = {
  onSelect?: (attractionId: string) => void
  pins: MapPin[]
  selection?: MapSelection
}

// The exact address and visible credit are required by the OpenStreetMap tile
// policy: https://operations.osmfoundation.org/policies/tiles/
const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const TILE_ATTRIBUTION =
  '&copy; <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a>'

const SELECTED_PIN_CLASS = 'map-pin-selected'

function pinOrder(pins: MapPin[], index: number) {
  return (pins.length - index) * 1000
}

export function RomeResultsMap({
  onSelect,
  pins,
  selection,
}: RomeResultsMapProps) {
  const mapElementRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<LeafletMap | null>(null)
  const markersRef = useRef<{ marker: Marker; pin: MapPin }[]>([])
  const onSelectRef = useRef(onSelect)
  const [mapState, setMapState] = useState<MapState>('loading')
  // Counts the maps drawn, so a new one shows the current selection too.
  const [drawnMaps, setDrawnMaps] = useState(0)

  useEffect(() => {
    onSelectRef.current = onSelect
  }, [onSelect])

  useEffect(() => {
    if (pins.length === 0) return

    let isActive = true

    loadMapLibrary()
      .then(({ default: L }) => {
        if (!isActive || !mapElementRef.current) return

        const map = L.map(mapElementRef.current, {
          // One finger and the mouse wheel keep scrolling the page.
          dragging: !L.Browser.mobile,
          scrollWheelZoom: false,
          zoomControl: false,
        })
        map.fitBounds(
          pins.map(({ latitude, longitude }) => [latitude, longitude]),
          { maxZoom: 15, padding: [36, 36] },
        )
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

        markersRef.current = pins.map((pin, index) => ({
          marker: L.marker([pin.latitude, pin.longitude], {
            icon: L.divIcon({
              className: `map-pin${pin.needsBooking ? '' : ' map-pin-walk-in'}`,
              html: pin.label,
              iconSize: [36, 36],
            }),
            // The list beside the map does the same, so pins are not tab stops.
            keyboard: false,
            title: pin.name,
            // Earlier bookings stay on top where pins overlap.
            zIndexOffset: pinOrder(pins, index),
          })
            .on('click', () => onSelectRef.current?.(pin.attractionId))
            .addTo(map),
          pin,
        }))
        mapRef.current = map
        setMapState('ready')
        setDrawnMaps((count) => count + 1)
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
  }, [pins])

  useEffect(() => {
    markersRef.current.forEach(({ marker, pin }, index) => {
      const isSelected = pin.attractionId === selection?.attractionId
      marker.getElement()?.classList.toggle(SELECTED_PIN_CLASS, isSelected)
      marker.setZIndexOffset(
        isSelected ? pinOrder(pins, -1) : pinOrder(pins, index),
      )
      if (isSelected && onSelectRef.current) {
        mapRef.current?.panTo(marker.getLatLng())
      }
    })
  }, [drawnMaps, pins, selection])

  return (
    <div className="map-frame">
      <div
        aria-label="Map showing verified Rome attraction locations"
        className="map-canvas"
        ref={mapElementRef}
        role="group"
      />
      {pins.length === 0 ? (
        <div className="map-message" role="status">
          <strong>No verified marker is available.</strong>
          <p>No location conclusion is inferred from this state.</p>
        </div>
      ) : mapState === 'ready' ? null : (
        <div className="map-message" role="status">
          {mapState === 'loading' ? (
            <p>Loading verified locations...</p>
          ) : (
            <>
              <strong>The map could not be loaded.</strong>
              <p>Reload the page to try again.</p>
            </>
          )}
        </div>
      )}
    </div>
  )
}
