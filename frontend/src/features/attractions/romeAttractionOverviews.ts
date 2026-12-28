// General descriptions from the checked official catalogue. No cached booking rules.
// 来自已核对官方目录的一般介绍，不缓存预约规则。
const overviews: Record<
  string,
  { name: string; shortName?: string; text: string; sourceUrl: string }
> = {
  'colosseum-archaeological-park': {
    name: 'Colosseum, Roman Forum and Palatine Hill',
    shortName: 'Colosseum',
    text: "Ancient Rome's largest amphitheatre, part of the archaeological park with the Roman Forum and Palatine Hill.",
    sourceUrl: 'https://colosseo.it/en/opening-times-and-tickets/',
  },
  'borghese-gallery': {
    name: 'Borghese Gallery',
    text: 'An art museum in Villa Borghese.',
    sourceUrl: 'https://galleriaborghese.cultura.gov.it/en/visita/',
  },
  'domus-aurea': {
    name: 'Domus Aurea',
    text: "Nero's archaeological palace complex.",
    sourceUrl: 'https://colosseo.it/en/opening-times-and-tickets/',
  },
  'capitoline-museums': {
    name: 'Capitoline Museums',
    text: "Rome's civic museum collection on Capitoline Hill.",
    sourceUrl:
      'https://www.museicapitolini.org/en/biglietti-e-prenotazioni/tickets-and-videoguides',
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
    sourceUrl:
      'https://soprintendenzaspecialeroma.it/luoghi/terme-di-caracalla/',
  },
  'trevi-fountain': {
    name: 'Trevi Fountain',
    text: "Rome's monumental Baroque fountain.",
    sourceUrl: 'https://fontanaditrevi.roma.it/',
  },
  'vatican-museums-sistine-chapel': {
    name: 'Vatican Museums and Sistine Chapel',
    shortName: 'Vatican Museums',
    text: 'The Vatican art collections, including the Sistine Chapel.',
    sourceUrl: 'https://www.museivaticani.va/content/museivaticani/en.html',
  },
  'castel-sant-angelo': {
    name: "Castel Sant'Angelo",
    text: 'A historic fortress and national museum beside the River Tiber.',
    sourceUrl:
      'https://direzionemuseiroma.cultura.gov.it/museo-nazionale-di-castel-santangelo/',
  },
  pantheon: {
    name: 'Pantheon',
    text: 'A preserved ancient Roman monument.',
    sourceUrl: 'https://direzionemuseiroma.cultura.gov.it/en/pantheon/',
  },
}

export function romeAttractionOverview(attractionId?: string) {
  return attractionId ? overviews[attractionId] : undefined
}

// For tables, maps and other narrow places.
export function shortAttractionName(attractionId: string, fullName: string) {
  return overviews[attractionId]?.shortName ?? fullName
}

const namesWithoutArticle = ['castel-sant-angelo', 'st-peters-basilica']

// "the Colosseum", but "Castel Sant'Angelo", for use in a sentence.
export function nameInSentence(attractionId: string, fullName: string) {
  const name = shortAttractionName(attractionId, fullName)
  return namesWithoutArticle.includes(attractionId) ? name : `the ${name}`
}

// Same tie order as the backend result, so cards stay put when official
// priorities arrive. RomeBookingPriorityServiceTests covers the backend side.
// 与后端结果的先后顺序一致，避免优先级返回后卡片跳动。
export const romeCatalogueIds = Object.keys(overviews)
