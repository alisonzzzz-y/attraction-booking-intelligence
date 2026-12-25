import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { deleteTrip } from '../../shared/api/trips'

export function DeleteTrip({
  disabled,
  onDeleted,
  tripId,
}: {
  disabled: boolean
  onDeleted: () => void
  tripId: string
}) {
  const queryClient = useQueryClient()
  const [isConfirming, setIsConfirming] = useState(false)
  const removal = useMutation({
    mutationFn: () => deleteTrip(tripId),
    onSuccess: () => {
      onDeleted()
      queryClient.removeQueries({ queryKey: ['trip', tripId] })
    },
  })

  if (!isConfirming) {
    return (
      <div className="result-delete-trip">
        <button
          className="button"
          disabled={disabled}
          onClick={() => setIsConfirming(true)}
          type="button"
        >
          Delete saved trip
        </button>
      </div>
    )
  }

  return (
    <div
      aria-label="Delete saved trip"
      className="result-delete-trip"
      role="group"
    >
      <p>
        Delete this trip for everyone who has the link? This cannot be undone.
      </p>
      <button
        className="button"
        disabled={disabled || removal.isPending}
        onClick={() => removal.mutate()}
        type="button"
      >
        {removal.isPending ? 'Deleting...' : 'Yes, delete it'}
      </button>
      <button
        className="button"
        disabled={removal.isPending}
        onClick={() => setIsConfirming(false)}
        type="button"
      >
        Keep trip
      </button>
      {removal.error ? <p role="alert">{removal.error.message}</p> : null}
    </div>
  )
}
