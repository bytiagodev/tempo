import { practice } from '@/lib/practice'
import { bookingPage } from '@/lib/publicPages'
import { formatTimeOfDay } from '@/lib/time'

function toSchemaDay(weekday) {
  return `https://schema.org/${weekday}`
}

export function buildOpeningHoursSpecifications(openingHours) {
  return openingHours.flatMap(({ weekdays, periods }) =>
    periods.map(({ opens, closes }) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: weekdays.map(toSchemaDay),
      opens: formatTimeOfDay(opens),
      closes: formatTimeOfDay(closes),
    })),
  )
}

function buildReserveAction() {
  return {
    '@type': 'ReserveAction',
    name: 'Marcar consulta',
    target: {
      '@type': 'EntryPoint',
      urlTemplate: new URL(bookingPage.path, practice.siteUrl).href,
      actionPlatform: [
        'https://schema.org/DesktopWebPlatform',
        'https://schema.org/MobileWebPlatform',
      ],
    },
  }
}

export function buildPhysiotherapyJsonLd(openingHours) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Physiotherapy',
    name: practice.name,
    description: practice.description,
    url: practice.siteUrl,
    telephone: practice.phone.label,
    address: {
      '@type': 'PostalAddress',
      addressLocality: practice.locality,
      addressRegion: practice.region,
    },
    ...(openingHours && {
      openingHoursSpecification: buildOpeningHoursSpecifications(openingHours),
    }),
    areaServed: practice.areasServed.map((name) => ({
      '@type': 'Place',
      name,
    })),
    potentialAction: buildReserveAction(),
  }
}
