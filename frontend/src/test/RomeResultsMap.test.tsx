import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RomeResultsMap } from '../features/attractions/RomeResultsMap'
import { mapPins } from '../features/attractions/mapPins'
import { romeCatalogueIds } from '../features/attractions/romeAttractionOverviews'

// These tests run the real map library. jsdom does not download the images.
afterEach(cleanup)

const pins = mapPins(romeCatalogueIds, new Map())
const pantheonOnly = pins.filter((pin) => pin.attractionId === 'pantheon')

function tiles(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLImageElement>('img.leaflet-tile')]
}

describe('RomeResultsMap', () => {
  it('shows one pin for each attraction and credits OpenStreetMap', async () => {
    const { container } = render(<RomeResultsMap pins={pins} />)

    expect(await screen.findByTitle('Pantheon')).toBeInTheDocument()
    expect(container.querySelectorAll('.map-pin')).toHaveLength(10)
    expect(
      screen.getByRole('link', { name: 'OpenStreetMap contributors' }),
    ).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
    expect(tiles(container)[0].src).toMatch(
      /^https:\/\/tile\.openstreetmap\.org\/\d+\/\d+\/\d+\.png$/,
    )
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

  it('explains a map failure and recovers when images load', async () => {
    const { container } = render(<RomeResultsMap pins={pantheonOnly} />)
    await screen.findByTitle('Pantheon')

    fireEvent.error(tiles(container)[0])
    expect(
      await screen.findByText('The map could not be loaded.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText('Reload the page to try again.'),
    ).toBeInTheDocument()

    fireEvent.load(tiles(container)[0])
    await vi.waitFor(() =>
      expect(
        screen.queryByText('The map could not be loaded.'),
      ).not.toBeInTheDocument(),
    )
  })

  it('says when there is no location to show', () => {
    render(<RomeResultsMap pins={[]} />)

    expect(
      screen.getByText('No verified marker is available.'),
    ).toBeInTheDocument()
  })
})
