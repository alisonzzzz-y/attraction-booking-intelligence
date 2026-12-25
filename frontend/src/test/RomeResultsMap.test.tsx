import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { RomeResultsMap } from '../features/attractions/RomeResultsMap'
import {
  ROME_MAP_REFERENCES,
  type MapPlace,
} from '../features/attractions/romeMapReferences'

// These tests run the real map library. jsdom does not download the images.
afterEach(cleanup)

const pantheonOnly = ROME_MAP_REFERENCES.filter(
  (place) => place.attractionId === 'pantheon',
)

function tiles(container: HTMLElement) {
  return [...container.querySelectorAll<HTMLImageElement>('img.leaflet-tile')]
}

describe('RomeResultsMap', () => {
  it('shows one marker for each verified location and credits OpenStreetMap', async () => {
    const { container } = render(
      <RomeResultsMap places={ROME_MAP_REFERENCES} />,
    )

    expect(await screen.findByTitle('Pantheon')).toBeInTheDocument()
    expect(container.querySelectorAll('.results-map-pin')).toHaveLength(13)
    expect(
      screen.getByRole('link', { name: 'OpenStreetMap contributors' }),
    ).toHaveAttribute('href', 'https://www.openstreetmap.org/copyright')
    expect(tiles(container)[0].src).toMatch(
      /^https:\/\/tile\.openstreetmap\.org\/13\/\d+\/\d+\.png$/,
    )
  })

  it('highlights every location of the selected attraction only', async () => {
    const { container, rerender } = render(
      <RomeResultsMap places={ROME_MAP_REFERENCES} />,
    )
    await screen.findByTitle('Pantheon')
    const selected = () =>
      [...container.querySelectorAll('.results-map-pin-selected')].map((pin) =>
        pin.getAttribute('title'),
      )
    expect(selected()).toEqual([])

    rerender(
      <RomeResultsMap
        places={ROME_MAP_REFERENCES}
        selectedAttractionId="colosseum-archaeological-park"
      />,
    )
    expect(selected()).toEqual(['Colosseum', 'Roman Forum', 'Palatine Hill'])
    expect(screen.getByLabelText('Selected map location')).toHaveTextContent(
      'Colosseum · Roman Forum · Palatine Hill',
    )

    rerender(
      <RomeResultsMap
        places={ROME_MAP_REFERENCES}
        selectedAttractionId="pantheon"
      />,
    )
    expect(selected()).toEqual(['Pantheon'])
  })

  it('explains a map failure and recovers when images load', async () => {
    const { container } = render(<RomeResultsMap places={pantheonOnly} />)
    await screen.findByTitle('Pantheon')

    fireEvent.error(tiles(container)[0])
    expect(
      await screen.findByText('The map could not be loaded.'),
    ).toBeInTheDocument()
    expect(
      screen.getByText(
        'The verified location facts remain available in the list.',
      ),
    ).toBeInTheDocument()

    fireEvent.load(tiles(container)[0])
    await vi.waitFor(() =>
      expect(
        screen.queryByText('The map could not be loaded.'),
      ).not.toBeInTheDocument(),
    )
  })

  it('says when there is no location to show', () => {
    const none: MapPlace[] = []
    render(<RomeResultsMap places={none} />)

    expect(
      screen.getByText('No verified marker is available.'),
    ).toBeInTheDocument()
  })
})
