import { setWorkerUrl } from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import workerUrl from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'

setWorkerUrl(workerUrl)

export {
  LngLatBounds,
  Map,
  Marker,
  NavigationControl,
  prewarm,
} from 'maplibre-gl'
