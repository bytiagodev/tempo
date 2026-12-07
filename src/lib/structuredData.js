import { practice } from '@/lib/practice'

function toSchemaDay(weekday) {
  return `https://schema.org/${weekday}`
}

function toSchemaTime(time) {
  return time.padStart(5, '0')
}

export function buildOpeningHoursSpecifications(
  openingHours = practice.openingHours,
) {
  return openingHours.flatMap(({ weekdays, periods }) =>
    periods.map(({ opens, closes }) => ({
      '@type': 'OpeningHoursSpecification',
      dayOfWeek: weekdays.map(toSchemaDay),
      opens: toSchemaTime(opens),
      closes: toSchemaTime(closes),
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
