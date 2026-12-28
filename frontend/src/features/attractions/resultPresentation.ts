import type { RomeAttraction } from '../../shared/api/romeAttractions'
import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'
import type { MapPlace } from './romeMapReferences'
import { romeAttractionOverview } from './romeAttractionOverviews'

export function formatPrice(attraction: RomeAttraction) {
  const price = attraction.prices[0]
  if (!price) return null

  const amount = new Intl.NumberFormat('en-IE', {
    style: 'currency',
    currency: price.currency,
  }).format(price.amount)

  return `${price.kind === 'FROM' ? 'From ' : ''}${amount}`
}

export function formatRetrievedAt(value: string) {
  return new Intl.DateTimeFormat('en-GB', {
    dateStyle: 'medium',
    timeStyle: 'short',
    timeZone: 'UTC',
  }).format(new Date(value))
}

export function flexibleDateCopy(
  travelMonth: string | undefined,
  tripLengthDays: number | undefined,
  lengthFlexDays: number | undefined,
) {
  if (!travelMonth || !tripLengthDays || lengthFlexDays === undefined) {
    return null
  }

  const month = new Intl.DateTimeFormat('en-GB', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${travelMonth}-01T00:00:00Z`))
  const flexibility =
    lengthFlexDays === 0
      ? 'exact trip length'
      : `trip length flexible by ±${lengthFlexDays} day${lengthFlexDays === 1 ? '' : 's'}`

  return `Around ${tripLengthDays} days in ${month}, ${flexibility}`
}

export function walkInCopy(
  policy: RomeBookingPriority['officialEvidence']['policy'],
) {
  switch (policy) {
    case 'FREE_GENERAL_ENTRY':
      return 'Free entry'
    case 'OPTIONAL_PAID_AREA':
      return 'Free from outside'
    default:
      return 'No advance booking needed'
  }
}

export function availabilityCopy(status: RomeAttraction['availabilityStatus']) {
  switch (status) {
    case 'SCHEDULED':
      return {
        title: 'Published schedule found',
        detail:
          'The provider returned scheduled dates. This is not a live inventory guarantee.',
      }
    case 'UNAVAILABLE':
      return {
        title: 'No provider schedule found',
        detail: 'The provider did not return a schedule for these stay dates.',
      }
    case 'REQUEST_FAILED':
      return {
        title: 'Provider request failed',
        detail: 'No availability conclusion can be drawn from this request.',
      }
    default:
      return {
        title: 'Schedule unknown',
        detail: 'The available evidence is not enough to describe scheduling.',
      }
  }
}

export function offeringTypeCopy(type: RomeAttraction['offeringType']) {
  if (type === 'GUIDED_TOUR') {
    return {
      label: 'Guided tour',
      detail:
        'This affiliate product is a guided experience. It is not the official basic admission ticket.',
    }
  }
  if (type === 'TICKET_PRODUCT') {
    return {
      label: 'Affiliate ticket product',
      detail:
        'The available options must be checked on the provider page before booking.',
    }
  }
  if (type === 'TICKET_WITH_AUDIO_GUIDE') {
    return {
      label: 'Ticket with audio guide',
      detail:
        'This affiliate bundle includes admission and a digital audio guide. It is not the official basic admission ticket.',
    }
  }
  return {
    label: 'Product type not classified',
    detail: 'No product type is inferred from incomplete evidence.',
  }
}

export function attractionName(
  attraction: RomeAttraction | undefined,
  places: MapPlace[],
  priority: RomeBookingPriority | undefined,
) {
  return (
    priority?.attractionName ??
    romeAttractionOverview(attraction?.id ?? places[0]?.attractionId)?.name ??
    attraction?.name ??
    places[0]?.name ??
    'Verified Rome attraction'
  )
}
