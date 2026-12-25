import { describe, expect, it } from 'vitest'
import { walkingRouteUrl } from '../features/itinerary/walkingRoute'

describe('walkingRouteUrl', () => {
  it('keeps the order of the day', () => {
    const url = new URL(
      walkingRouteUrl(['pantheon', 'capitoline-museums', 'trevi-fountain'])!,
    )
    expect(url.origin + url.pathname).toBe('https://www.google.com/maps/dir/')
    expect(url.searchParams.get('origin')).toBe('Pantheon, Rome')
    expect(url.searchParams.get('waypoints')).toMatch(/^[^|]+, Rome$/)
    expect(url.searchParams.get('waypoint_place_ids')).toMatch(/^ChIJ[^|]+$/)
    expect(url.searchParams.get('destination')).toBe('Trevi Fountain, Rome')
    expect(url.searchParams.get('travelmode')).toBe('walking')
  })

  it('needs at least two known attractions', () => {
    expect(walkingRouteUrl(['pantheon'])).toBeUndefined()
    expect(walkingRouteUrl(['pantheon', 'unknown'])).toBeUndefined()
  })
})
