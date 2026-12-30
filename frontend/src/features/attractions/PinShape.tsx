import { PIN_PATH, PIN_VIEW_BOX } from './pinPath'

// The pin of an attraction, as it looks on the map.
export function PinShape({ label }: { label: string }) {
  return (
    <span className="pin-shape">
      <svg aria-hidden="true" viewBox={PIN_VIEW_BOX}>
        <path d={PIN_PATH} />
      </svg>
      <span>{label}</span>
    </span>
  )
}
