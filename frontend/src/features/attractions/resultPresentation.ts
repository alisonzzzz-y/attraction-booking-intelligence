import type { RomeBookingPriority } from '../../shared/api/romeBookingPriorities'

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
