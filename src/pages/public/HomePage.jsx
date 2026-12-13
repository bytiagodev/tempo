import { useLoaderData } from 'react-router'
import { PageMetadata } from '@/components/PageMetadata'
import { PhysiotherapyJsonLd } from '@/components/PhysiotherapyJsonLd'
import { usePromiseValue } from '@/hooks/usePromiseValue'
import { homeDataUnavailable } from '@/lib/firstVisit'
import { ClinicSection } from '@/pages/public/home/ClinicSection'
import { FirstVisitSection } from '@/pages/public/home/FirstVisitSection'
import { HomeHero } from '@/pages/public/home/HomeHero'
import { PainAreaSection } from '@/pages/public/home/PainAreaSection'
import { TreatmentRoutes } from '@/pages/public/home/TreatmentRoutes'

export function HomePage() {
  const { homeData } = useLoaderData()
  const { services, firstVisit } = usePromiseValue(
    homeData,
    homeDataUnavailable,
  )

  return (
    <>
      <PageMetadata
        title="Tempo Fisioterapia · Fisioterapia nos Carvalhos"
        description="Fisioterapia nos Carvalhos, Vila Nova de Gaia. Escolha onde dói, veja como é a primeira consulta e marque online."
      />
      <PhysiotherapyJsonLd />
      <HomeHero firstVisit={firstVisit} />
      <PainAreaSection firstVisit={firstVisit} />
      <FirstVisitSection />
      <TreatmentRoutes />
      <ClinicSection services={services} />
    </>
  )
}
