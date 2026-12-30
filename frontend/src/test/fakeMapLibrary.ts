// jsdom cannot draw the map, so unit tests use this small stand-in for
// maplibre-gl. The browser tests run the real library.
type Listener = (event: { tile?: object }) => void

export const drawnMaps: Map[] = []

export class LngLatBounds {
  extend() {
    return this
  }
}

export class NavigationControl {}

export class Map {
  container: HTMLElement
  keyboard = { disableRotation() {} }
  listeners: Record<string, Listener[]> = {}
  options: { attributionControl: object; container: HTMLElement }
  touchZoomRotate = { disableRotation() {} }

  constructor(options: Map['options']) {
    this.options = options
    this.container = options.container
    drawnMaps.push(this)
  }

  addControl() {}

  fire(type: string, event: { tile?: object } = {}) {
    this.listeners[type]?.forEach((listener) => listener(event))
  }

  on(type: string, listener: Listener) {
    ;(this.listeners[type] ??= []).push(listener)
  }

  panTo() {}

  remove() {
    this.container.replaceChildren()
  }
}

export class Marker {
  element: HTMLElement

  constructor({ element }: { element: HTMLElement }) {
    this.element = element
  }

  addTo(map: Map) {
    map.container.append(this.element)
    return this
  }

  getElement() {
    return this.element
  }

  getLngLat() {}

  setLngLat() {
    return this
  }
}

export function prewarm() {}

export function setWorkerUrl() {}
