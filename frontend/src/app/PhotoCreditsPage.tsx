import { ROME_LOCAL_PHOTOS } from '../features/attractions/romeLocalPhotos'
import { useDocumentTitle } from '../shared/useDocumentTitle'

export function PhotoCreditsPage() {
  useDocumentTitle('Photo credits')

  return (
    <article className="page-section text-page">
      <h1>Photo credits</h1>
      <p className="intro">
        All photos come from Wikimedia Commons. We made them smaller, and some
        pages show only a part of a photo.
      </p>
      <ul className="credit-list">
        {ROME_LOCAL_PHOTOS.map((photo) => (
          <li key={photo.src}>
            <a href={photo.sourceUrl} rel="noreferrer" target="_blank">
              {photo.alt}
            </a>
            <span>
              {photo.author},{' '}
              <a href={photo.licenseUrl} rel="noreferrer" target="_blank">
                {photo.license}
              </a>
            </span>
          </li>
        ))}
      </ul>
    </article>
  )
}
