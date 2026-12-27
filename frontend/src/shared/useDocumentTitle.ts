import { useEffect } from 'react'

const SITE_NAME = 'Attraction Booking Intelligence'

// Every page shares one index.html, so each page names itself for tabs,
// bookmarks and search results.
export function useDocumentTitle(pageTitle: string) {
  useEffect(() => {
    document.title = `${pageTitle} | ${SITE_NAME}`
  }, [pageTitle])
}
