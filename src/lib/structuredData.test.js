import { describe, expect, it } from 'vitest'
import { toOpeningHours } from '@/lib/openingHours'
import { demoHours } from '@/lib/openingHours.fixture'
import {
  buildOpeningHoursSpecifications,
  buildPhysiotherapyJsonLd,
} from '@/lib/structuredData'

const weekdaysFromMondayToFriday = [
  'https://schema.org/Monday',
  'https://schema.org/Tuesday',
  'https://schema.org/Wednesday',
  'https://schema.org/Thursday',
  'https://schema.org/Friday',
]

describe('buildOpeningHoursSpecifications', () => {
  it('writes one entry per open period, with padded times', () => {
    const specifications = buildOpeningHoursSpecifications(demoHours)

    expect(specifications).toEqual([
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: weekdaysFromMondayToFriday,
        opens: '09:00',
        closes: '13:00',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: weekdaysFromMondayToFriday,
        opens: '14:30',
        closes: '19:30',
      },
      {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['https://schema.org/Saturday'],
        opens: '09:00',
        closes: '13:00',
      },
    ])
  })

  it('leaves out days without periods', () => {
    const specifications = buildOpeningHoursSpecifications(demoHours)

    expect(JSON.stringify(specifications)).not.toContain('Sunday')
  })

  it('writes no entry for a clinic that is closed every day', () => {
    expect(buildOpeningHoursSpecifications(toOpeningHours([]))).toEqual([])
  })
})

describe('buildPhysiotherapyJsonLd', () => {
  it('describes the practice as a Physiotherapy with its name, url and telephone', () => {
    const data = JSON.parse(JSON.stringify(buildPhysiotherapyJsonLd()))

    expect(data['@context']).toBe('https://schema.org')
    expect(data['@type']).toBe('Physiotherapy')
    expect(data.name).toBe('Tempo Fisioterapia')
    expect(data.url).toBe('https://tempo.bytiago.com/')
    expect(data.telephone).toBe('000 000 000')
  })

  it('gives only the locality and the region as the address', () => {
    const { address } = buildPhysiotherapyJsonLd()

    expect(address).toEqual({
      '@type': 'PostalAddress',
      addressLocality: 'Vila Nova de Gaia',
      addressRegion: 'Porto',
    })
  })

  it('lists the areas served by name', () => {
    const { areaServed } = buildPhysiotherapyJsonLd()

    expect(areaServed.map(({ name }) => name)).toEqual([
      'Pedroso',
      'Seixezelo',
      'Perosinho',
      'Grijó',
      'Sermonde',
      'Serzedo',
    ])
  })

  it('says in its description that the clinic is fictitious', () => {
    const { description } = buildPhysiotherapyJsonLd()

    expect(description).toContain('Clínica fictícia')
    expect(description).toContain('projeto de portefólio')
  })

  it('offers the online booking as the action, with the booking address', () => {
    const { potentialAction } = JSON.parse(
      JSON.stringify(buildPhysiotherapyJsonLd()),
    )

    expect(potentialAction['@type']).toBe('ReserveAction')
    expect(potentialAction.target.urlTemplate).toBe(
      'https://tempo.bytiago.com/marcar',
    )
  })

  it('leaves the opening hours out when they are not known', () => {
    expect(buildPhysiotherapyJsonLd()).not.toHaveProperty(
      'openingHoursSpecification',
    )
  })

  it('has no person, image, rating, coordinates or insurer', () => {
    const keys = Object.keys(buildPhysiotherapyJsonLd(demoHours))

    expect(keys).toEqual([
      '@context',
      '@type',
      'name',
      'description',
      'url',
      'telephone',
      'address',
      'openingHoursSpecification',
      'areaServed',
      'potentialAction',
    ])
  })
})
