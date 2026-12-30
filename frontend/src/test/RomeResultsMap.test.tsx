import { act, cleanup, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RomeResultsMap } from '../features/attractions/RomeResultsMap'
import { mapPins } from '../features/attractions/mapPins'
import { romeCatalogueIds } from '../features/attractions/romeAttractionOverviews'
import { drawnMaps, LngLatBounds } from './fakeMapLibrary'

afterEach(() => {
  cleanup()
  vi.restoreAllMocks()
})

const pins = mapPins(romeCatalogueIds, new Map())
const pantheonOnly = pins.filter((pin) => pin.attractionId === 'pantheon')

function fire(type: string, event?: { tile?: object }) {
  act(() => drawnMaps.at(-1)!.fire(type, event))
}

describe('RomeResultsMap', () => {
  it('shows one pin for each attraction with the first booking on top', async () => {
    const { container } = render(<RomeResultsMap pins={pins} />)

    expect(await screen.findByTitle('Pantheon')).toBeInTheDocument()
    const layers = () =>
      [...container.querySelectorAll<HTMLElement>('.map-pin')].map((pin) =>
        Number(pin.style.zIndex),
      )
    await vi.waitFor(() =>
      expect(layers()).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]),
    )
  })

  it('never folds away the credit of the map data', async () => {
    render(<RomeResultsMap pins={pins} />)
    await screen.findByTitle('Pantheon')

    expect(drawnMaps.at(-1)!.options.attributionControl).toEqual({
      compact: false,
    })
  })

  it('selects an attraction when its pin is clicked', async () => {
    const onSelect = vi.fn()
    render(<RomeResultsMap onSelect={onSelect} pins={pins} />)

    ;(await screen.findByTitle('Pantheon')).click()
    expect(onSelect).toHaveBeenCalledExactlyOnceWith('pantheon')
  })

  it('highlights the selected attraction only', async () => {
    const { container, rerender } = render(<RomeResultsMap pins={pins} />)
    await screen.findByTitle('Pantheon')
    const selected = () =>
      [...container.querySelectorAll('.map-pin-selected')].map((pin) =>
        pin.getAttribute('title'),
      )
    expect(selected()).toEqual([])

    rerender(
      <RomeResultsMap
        pins={pins}
        selection={{ attractionId: 'colosseum-archaeological-park' }}
      />,
    )
    expect(selected()).toEqual(['Colosseum'])

    rerender(
      <RomeResultsMap pins={pins} selection={{ attractionId: 'pantheon' }} />,
    )
    expect(selected()).toEqual(['Pantheon'])
  })

  it('keeps the selection when the booking order changes the pins', async () => {
    const selection = { attractionId: 'pantheon' }
    const { container, rerender } = render(
      <RomeResultsMap pins={pins} selection={selection} />,
    )
    await screen.findByTitle('Pantheon')

    rerender(
      <RomeResultsMap pins={[...pins].reverse()} selection={selection} />,
    )
    await vi.waitFor(() =>
      expect(container.querySelector('.map-pin-selected')).toHaveAttribute(
        'title',
        'Pantheon',
      ),
    )
    expect(container.querySelectorAll('.map-pin-selected')).toHaveLength(1)
  })

  it('explains a map failure and recovers when map data loads', async () => {
    render(<RomeResultsMap pins={pantheonOnly} />)
    await screen.findByTitle('Pantheon')

    fire('error')
    expect(screen.getByText('The map could not be loaded.')).toBeInTheDocument()
    expect(
      screen.getByText('Reload the page to try again.'),
    ).toBeInTheDocument()

    fire('sourcedata')
    expect(screen.getByText('The map could not be loaded.')).toBeInTheDocument()
    fire('sourcedata', { tile: {} })
    expect(
      screen.queryByText('The map could not be loaded.'),
    ).not.toBeInTheDocument()

    // One missing piece does not hide a map that already works.
    fire('error')
    expect(
      screen.queryByText('The map could not be loaded.'),
    ).not.toBeInTheDocument()
  })

  it('explains a browser that cannot draw the map', async () => {
    vi.spyOn(LngLatBounds.prototype, 'extend').mockImplementation(() => {
      throw new Error('Failed to initialize WebGL')
    })
    render(<RomeResultsMap pins={pantheonOnly} />)

    expect(
      await screen.findByText('The map could not be loaded.'),
    ).toBeInTheDocument()
  })

  it('says when there is no location to show', () => {
    render(<RomeResultsMap pins={[]} />)

    expect(
      screen.getByText('No verified marker is available.'),
    ).toBeInTheDocument()
  })
})
