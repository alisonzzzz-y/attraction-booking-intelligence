export function SaveButton({
  isSaved,
  name,
  onToggle,
}: {
  isSaved: boolean
  name: string
  onToggle: () => void
}) {
  return (
    <button
      aria-label={`${isSaved ? 'Remove' : 'Save'} ${name}`}
      aria-pressed={isSaved}
      className="save-button"
      onClick={onToggle}
      type="button"
    >
      <svg aria-hidden="true" viewBox="0 0 24 24">
        <path d="M6 3.5h12v17l-6-4.6-6 4.6z" />
      </svg>
      {isSaved ? 'Saved' : 'Save'}
    </button>
  )
}
