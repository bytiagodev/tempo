export const practice = {
  name: 'Tempo Fisioterapia',
  address: 'Carvalhos, Pedroso, Vila Nova de Gaia',
  phone: { label: '000 000 000', href: 'tel:000000000' },
  openingHours: [
    {
      days: 'Segunda a sexta',
      periods: [
        { opens: '9:00', closes: '13:00' },
        { opens: '14:30', closes: '19:30' },
      ],
    },
    { days: 'Sábado', periods: [{ opens: '9:00', closes: '13:00' }] },
    { days: 'Domingo', periods: [] },
  ],
}

export function formatOpeningPeriods(periods) {
  if (periods.length === 0) return 'Encerrado'
  return periods.map(({ opens, closes }) => `${opens}–${closes}`).join(' e ')
}
