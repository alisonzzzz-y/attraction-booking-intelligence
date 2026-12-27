import type { LocalAttractionPhoto } from './romeLocalPhotos'

export function PhotoCredit({
  className = '',
  photo,
}: {
  className?: string
  photo: LocalAttractionPhoto
}) {
  return (
    <p className={`photo-credit ${className}`}>
      <a href={photo.sourceUrl} rel="noreferrer" target="_blank">
        {photo.author}
      </a>
      ,{' '}
      <a href={photo.licenseUrl} rel="noreferrer" target="_blank">
        {photo.license}
      </a>
    </p>
  )
}
