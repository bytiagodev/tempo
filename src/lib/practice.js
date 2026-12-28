export const practice = {
  name: 'Tempo Fisioterapia',
  wordmark: { brandName: 'Tempo', activity: 'Fisioterapia' },
  address: 'Carvalhos, Pedroso, Vila Nova de Gaia',
  description:
    'Clínica de fisioterapia nos Carvalhos, em Vila Nova de Gaia, com marcação online. Clínica fictícia de um projeto de portefólio.',
  locality: 'Vila Nova de Gaia',
  region: 'Porto',
  gettingThere:
    'Rés do chão, sem degraus, nos Carvalhos. Há estacionamento na rua e uma paragem de autocarro perto.',
  phone: { label: '000 000 000', href: 'tel:000000000' },
  siteUrl: 'https://tempo.bytiago.com/',
  areasServed: [
    'Pedroso',
    'Seixezelo',
    'Perosinho',
    'Grijó',
    'Sermonde',
    'Serzedo',
  ],
}

export function formatAreasServed(areas = practice.areasServed) {
  return new Intl.ListFormat('pt-PT', {
    style: 'long',
    type: 'conjunction',
  }).format(areas)
}
