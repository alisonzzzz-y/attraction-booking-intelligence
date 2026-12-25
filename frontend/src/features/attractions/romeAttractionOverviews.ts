// General descriptions from the checked official catalogue. No cached booking rules.
// 来自已核对官方目录的一般介绍，不缓存预约规则。
const overviews: Record<
  string,
  { name: string; text: string; sourceUrl: string }
> = {
  'colosseum-archaeological-park': {
    name: 'Colosseum, Roman Forum and Palatine Hill',
    text: "Ancient Rome's largest amphitheatre, part of the archaeological park with the Roman Forum and Palatine Hill.",
    sourceUrl: 'https://colosseo.it/en/tickets/colosseum-roman-forum-palatine/',
  },
  'borghese-gallery': {
    name: 'Borghese Gallery',
    text: 'An art museum in Villa Borghese.',
    sourceUrl:
      'https://galleriaborghese.beniculturali.it/en/wp-content/uploads/Guidelines-on-the-new-procedures-for-visits.pdf',
  },
  'domus-aurea': {
    name: 'Domus Aurea',
    text: "Nero's archaeological palace complex.",
    sourceUrl: 'https://colosseo.it/en/tickets/domus-aurea/',
  },
  'capitoline-museums': {
    name: 'Capitoline Museums',
    text: "Rome's civic museum collection on Capitoline Hill.",
    sourceUrl: 'https://www.museicapitolini.org/en/node/1011298',
  },
  'st-peters-basilica': {
    name: "St. Peter's Basilica",
    text: 'The principal basilica of Vatican City.',
    sourceUrl:
      'https://www.basilicasanpietro.va/en/faq/is-it-possible-to-book-entrance-to-st-peter-s-basilica',
  },
  'baths-of-caracalla': {
    name: 'Baths of Caracalla',
    text: 'A large Roman imperial bath complex open as an archaeological site.',
    sourceUrl: 'https://cultura.gov.it/luogo/terme-di-caracalla',
  },
  'trevi-fountain': {
    name: 'Trevi Fountain',
    text: "Rome's monumental Baroque fountain.",
    sourceUrl:
      'https://www.comune.roma.it/web/it/notizia/biglietto-dingresso-fontana-di-trevi.page',
  },
  'vatican-museums-sistine-chapel': {
    name: 'Vatican Museums and Sistine Chapel',
    text: 'The Vatican art collections, including the Sistine Chapel.',
    sourceUrl: 'https://www.museivaticani.va/content/museivaticani/en.html',
  },
  pantheon: {
    name: 'Pantheon',
    text: 'A preserved ancient Roman monument.',
    sourceUrl: 'https://direzionemuseiroma.cultura.gov.it/en/pantheon/',
  },
  'castel-sant-angelo': {
    name: "Castel Sant'Angelo",
    text: 'A historic fortress and national museum beside the River Tiber.',
    sourceUrl:
      'https://direzionemuseiroma.cultura.gov.it/en/museo-nazionale-di-castel-santangelo/',
  },
}

export function romeAttractionOverview(attractionId?: string) {
  return attractionId ? overviews[attractionId] : undefined
}

// Same order as the backend catalogue, so ties resolve the same way before and
// after official priorities arrive.
// 与后端目录顺序一致，避免优先级返回后卡片跳动。
export const romeCatalogueIds = Object.keys(overviews)
