import type { Map as MapLibreMap, Marker } from 'maplibre-gl'
import { useEffect, useRef, useState } from 'react'
import type { MapSelection } from './listMapLink'
import { loadMapLibrary } from './mapLibrary'
import { mapStyle } from './mapStyle'
import { PIN_PATH, PIN_VIEW_BOX } from './pinPath'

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

const SELECTED_PIN_CLASS = 'map-pin-selected'

function pinElement(pin: MapPin, onClick: () => void) {
  const element = document.createElement('div')
  element.className = `map-pin${pin.needsBooking ? '' : ' map-pin-walk-in'}`
  element.innerHTML = `<div class="pin-shape"><svg aria-hidden="true" viewBox="${PIN_VIEW_BOX}"><path d="${PIN_PATH}"/></svg><span></span></div>`
  element.querySelector('span')!.textContent = pin.label
  element.title = pin.name
  element.addEventListener('click', onClick)
  return element
}

export function RomeResultsMap({
  onSelect,
  pins,
  selection,
}: RomeResultsMapProps) {
  const mapElementRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<MapLibreMap | null>(null)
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
      .then(({ LngLatBounds, Map, Marker, NavigationControl }) => {
        if (!isActive || !mapElementRef.current) return

        const bounds = new LngLatBounds()
        pins.forEach(({ latitude, longitude }) =>
          bounds.extend([longitude, latitude]),
        )
        const map = new Map({
          // The credit of the map data must stay visible at every size.
          attributionControl: { compact: false },
          bounds,
          container: mapElementRef.current,
          // One finger and the mouse wheel keep scrolling the page.
          cooperativeGestures: matchMedia('(pointer: coarse)').matches,
          dragRotate: false,
          // A pin stands above its place, so it needs more room at the top.
          fitBoundsOptions: {
            maxZoom: 15,
            padding: { bottom: 40, left: 40, right: 40, top: 72 },
          },
          maxPitch: 0,
          scrollZoom: false,
          style: mapStyle,
        })
        map.touchZoomRotate.disableRotation()
        map.keyboard.disableRotation()
        map.addControl(
          new NavigationControl({ showCompass: false }),
          'bottom-left',
        )

        let hasTile = false
        map.on('sourcedata', ({ tile }) => {
          if (!tile || hasTile) return
          hasTile = true
          setMapState('ready')
        })
        map.on('error', () => {
          if (!hasTile) setMapState('failed')
        })

        markersRef.current = pins.map((pin) => ({
          marker: new Marker({
            anchor: 'bottom',
            element: pinElement(pin, () =>
              onSelectRef.current?.(pin.attractionId),
            ),
          })
            .setLngLat([pin.longitude, pin.latitude])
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
      const element = marker.getElement()
      element.classList.toggle(SELECTED_PIN_CLASS, isSelected)
      // Earlier bookings stay on top where pins overlap.
      element.style.zIndex = String(
        isSelected ? pins.length + 1 : pins.length - index,
      )
      if (isSelected && onSelectRef.current) {
        mapRef.current?.panTo(marker.getLngLat())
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
