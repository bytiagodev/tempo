import { practice } from '@/lib/practice'
import { formatTimeOfDay } from '@/lib/time'

function toSchemaDay(weekday) {
  return `https://schema.org/${weekday}`
}

export function buildOpeningHoursSpecifications(
  openingHours = practice.openingHours,
) {
  return openingHours.flatMap(({ weekdays, periods }) =>
    periods.map(({ opens, closes }) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: weekdays.map(toSchemaDay),
      opens: formatTimeOfDay(opens),
      closes: formatTimeOfDay(closes),
    })),
  )
}

export function buildPhysiotherapyJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Physiotherapy',
    name: practice.name,
    url: practice.siteUrl,
    telephone: practice.phone.label,
    address: {
      '@type': 'PostalAddress',
      addressLocality: practice.locality,
      addressRegion: practice.region,
    },
    openingHoursSpecification: buildOpeningHoursSpecifications(),
    areaServed: practice.areasServed.map((name) => ({
      '@type': 'Place',
      name,
    })),
  }
}
